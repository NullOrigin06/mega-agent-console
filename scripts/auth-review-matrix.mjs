import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {launch,delay,BASE} from './auth-review-cdp.mjs';
const server=spawn('cmd.exe',['/d','/s','/c','npx vite --port 5350 --strictPort'],{env:{...process.env,VITE_API_MODE:'mock',VITE_LANDING:'off'},windowsHide:true,stdio:'ignore'});
await delay(2500);
const b=await launch({name:'matrix'});const refresh=process.env.AUTH_REVIEW_REFRESH==='1';let entries=refresh?JSON.parse(await readFile(new URL('../docs/auth-review/report.json',import.meta.url))).entries:[];const checks={};const out=new URL('../docs/auth-review/',import.meta.url);await mkdir(out,{recursive:true});
try{
const original=await fetch(BASE+'src/api/index.ts').then(r=>r.text());
let source=original.replace(/export async function (login|signup|verifyEmail|resetPassword|forgotPassword|resendVerification)\(/g,'async function original_$1(');
source+='\nimport {AuthHttpError as QAError} from "/src/api/authContract.ts";\n';
for(const name of ['login','signup','verifyEmail','resetPassword','forgotPassword','resendVerification'])source+=`export async function ${name}(...args){const q=globalThis.__reviewOutcome;if(q==='busy')await new Promise(()=>{});if(q==='pending')throw new QAError(403,'Pending approval');if(q==='revoked')throw new QAError(403,'Access restricted');if(q==='rate-limited')throw new QAError(429,'Wait','45');if(q==='auth-failed')throw new QAError(401,'Invalid credentials');if(q==='verify-failed')throw new QAError(410,'Expired');return original_${name}(...args);}\n`;
let holdScene=false;
b.onEvent(async msg=>{if(msg.method!=='Fetch.requestPaused')return;const p=msg.params;try{if(p.request.url.includes('/src/api/index.ts'))await b.cdp('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/javascript'}],body:Buffer.from(source).toString('base64')});else if(/^https?:/.test(p.request.url)&&new URL(p.request.url).origin!==new URL(BASE).origin)await b.cdp('Fetch.failRequest',{requestId:p.requestId,errorReason:'BlockedByClient'});else {if(holdScene&&p.request.url.includes('/auth/scene/index.js'))await delay(3000);await b.cdp('Fetch.continueRequest',{requestId:p.requestId});}}catch(e){console.error(e.message)}});
await b.cdp('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
const ev=s=>b.evaluate(s);const click=text=>ev(`(()=>{const el=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(text)});if(!el)throw Error('Missing '+${JSON.stringify(text)});el.click()})()`);
const fill=()=>ev(`(()=>{for(const el of document.querySelectorAll('input')){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,el.type==='email'?'review@example.test':'local-review-passphrase');el.dispatchEvent(new Event('input',{bubbles:true}))}})()`);
async function submit(){await fill();await ev('document.querySelector("form").requestSubmit()')}
let init;
async function capture(state,w=1440,h=900,extra=''){
 if(init)await b.cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:init});
 init=(await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.clear();sessionStorage.clear();${state==='session-expired'?"sessionStorage.setItem('mega:auth-reason','expired');":''}globalThis.__reviewOutcome=${JSON.stringify(['pending','revoked','rate-limited','auth-failed','verify-failed'].includes(state)?state:state==='authenticating'||state==='verifying'?'busy':null)};`})).identifier;
 await b.viewport(w,h,w<768);await b.media(state==='reduced-motion');
 let query=state==='signup'?'?signin=signup':state.startsWith('reset')?'?resetToken=local-review':state.startsWith('verify-')||state==='verifying'?'?verifyToken=local-review':'?signin';
 if(state==='verify-sent')query='?signin';if(state==='fallback')query+='&fallback';
 await b.navigate(query+extra);await b.until('Boolean(document.querySelector(".plate-title"))');await delay(1800);
 if(['forgot','forgot-sent'].includes(state))await click('Forgot password?');
 if(state==='verify-sent')await click('Resend verification');
 if(['pending','revoked','rate-limited','auth-failed','authenticating','forgot-sent','reset-done'].includes(state)){await submit();await delay(800)}
 if(['success','command','success-late','rotate-key','rotate-key-confirm'].includes(state)){await submit();await b.until('Boolean(document.querySelector(".is-opening"))');if(state==='success')await delay(270);else await delay(1300)}
 if(state.startsWith('rotate-key')){await click('Rotate Key');await b.until('Boolean(document.querySelector("#rotate-password"))');if(state==='rotate-key'){await fill();await ev('document.querySelector("[role=dialog] form").requestSubmit()');await delay(800)}}
 const folder=`${w}x${h}`;await mkdir(new URL(folder+'/',out),{recursive:true});const file=`${folder}/${state}.png`;await writeFile(new URL(file,out),await b.shot());
 entries.push({file,state,w,h,title:await ev('document.querySelector(".plate-title")?.textContent'),renderer:await ev('window.__qaRenderer??null'),overflow:await ev('document.documentElement.scrollWidth>innerWidth')});console.log(file);
}
if(!refresh){
for(const s of ['signin','signup','authenticating','auth-failed','session-expired','signed-out','verify-sent','verify-ok','verify-failed','verifying','forgot','forgot-sent','reset','reset-done','pending','revoked','rate-limited','success','success-late','command','rotate-key','rotate-key-confirm'])await capture(s);
for(const [w,h]of [[375,812],[768,1024],[1366,768],[1920,1080]])for(const s of ['signin','signup','pending','success','session-expired'])await capture(s,w,h);
await capture('no-webgl',1440,900,'&qaNoGl');await capture('fallback',1440,900,'&fallback');await capture('reduced-motion',375,812);
}
if(refresh){await capture("rotate-key");await capture("rotate-key-confirm");}
if(refresh)for(const [w,h]of [[1440,900],[375,812],[768,1024],[1366,768],[1920,1080]])await capture("success",w,h);
// Hold the dynamic scene module while interacting with the DOM form.
holdScene=true;await b.media(false);await b.navigate('?signin&form-before-scene');await b.until('Boolean(document.querySelector("#email"))');
await fill();checks.formBeforeScene=await ev('document.querySelector("#email").value === "review@example.test" && !document.querySelector("#email").readOnly && getComputedStyle(document.querySelector("#scene")).opacity === "0"');assert(checks.formBeforeScene);holdScene=false;await delay(3200);
// Keyboard, password-manager and transition checks against the real DOM.
await capture('signin');
checks.autocomplete=await ev('[...document.querySelectorAll("input")].map(e=>[e.name,e.autocomplete])');
assert.deepEqual(checks.autocomplete,[['username','username'],['password','current-password']]);
checks.live=await ev('Boolean(document.querySelector("[aria-live=polite]"))');assert(checks.live);
await ev('document.querySelector(".plate-title").focus()');checks.tab=[];
for(let i=0;i<6;i++){await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await b.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});checks.tab.push(await ev('document.activeElement.id||document.activeElement.textContent.trim()'));}
assert.equal(checks.tab[0],'email');assert.equal(checks.tab[1],'password');
await ev(`window.__transition={};new MutationObserver(()=>{const showing=Boolean(document.querySelector('.is-opening'));if(showing&&!__transition.start)__transition.start=performance.now();if(!showing&&__transition.start&&!__transition.end)__transition.end=performance.now()}).observe(document.body,{childList:true,subtree:true,attributes:true});`);
await submit();await b.until('Boolean(window.__transition.end)');checks.transition=await ev('__transition.end-__transition.start');assert(checks.transition<1200);
await capture('signin');await submit();await b.until('Boolean(document.querySelector(".is-opening"))');await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await delay(50);checks.skip=await ev('!document.querySelector(".is-opening")');assert(checks.skip);
await capture('reduced-motion',375,812);checks.reducedContexts=await ev('__contexts.length');assert.equal(checks.reducedContexts,0);
await capture('fallback');checks.fallbackContexts=await ev('__contexts.length');assert.equal(checks.fallbackContexts,0);
// A valid, actual rendered JPEG frame supplied before the next document loads.
await capture('signin');const jpeg=(await b.cdp('Page.captureScreenshot',{format:'jpeg',quality:75})).data;
await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`sessionStorage.setItem('mega:landing-handoff',JSON.stringify({v:1,t:Date.now(),w:1440,h:900,jpeg:'data:image/jpeg;base64,${jpeg}'}));`});
await b.navigate('?signin');await b.until('Boolean(document.querySelector("#handoff"))');await writeFile(new URL('handoff.png',out),await b.shot());entries.push({file:'handoff.png',state:'Valid landing handoff',w:1440,h:900});
await b.cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:init});
entries=[...new Map(entries.map(e=>[e.file,e])).values()];
await writeFile(new URL('report.json',out),JSON.stringify({checks,entries,issues:b.issues,external:b.requests.filter(u=>/^https?:/.test(u)&&new URL(u).origin!==new URL(BASE).origin)},null,2));
await writeFile(new URL('index.html',out),'<!doctype html><meta charset="utf-8"><title>Auth review</title><style>body{background:#111;color:#eee;font:16px system-ui;margin:32px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:24px}img{width:100%}figure{margin:0}figcaption{padding:10px}</style><h1>Offline auth review</h1><p>Real Chrome / ANGLE D3D11. Browser-only API outcome injection; no production calls.</p><main>'+entries.map(e=>`<figure><a href="${e.file}"><img loading="lazy" src="${e.file}"></a><figcaption>${e.state} · ${e.w} × ${e.h}</figcaption></figure>`).join('')+'</main>');
assert(entries.every(e=>!e.overflow));console.log('CAPTURES',entries.length,JSON.stringify(b.issues));
}finally{b.close();spawn('taskkill',['/pid',String(server.pid),'/t','/f'],{windowsHide:true});}
