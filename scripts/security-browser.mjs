import {launch,delay} from './auth-review-cdp.mjs';
import {writeFile,readFile,readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='http://localhost:5350';
const b=await launch({name:'security-release'});
const api=[]; const violations=[];
try {
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.pathname==='/landing-next/'){localStorage.clear();sessionStorage.clear();} window.__csp=[];addEventListener('securitypolicyviolation',e=>__csp.push({directive:e.effectiveDirective,blocked:e.blockedURI})); document.addEventListener('load',e=>{if(e.target.id==='handoff')window.__handoffLoaded=e.target.naturalWidth>0;},true);`});
 await b.cdp('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 b.onEvent(msg=>{if(msg.method!=='Fetch.requestPaused')return; const p=msg.params; const u=new URL(p.request.url);
 if(u.origin===base || !/^https?:/.test(u.protocol)) {void b.cdp('Fetch.continueRequest',{requestId:p.requestId});return;}
 api.push(u.pathname);
 const data=u.pathname.endsWith('/auth/login')?{userId:'offline-review',apiKey:'offline-fixture',email:'review@example.test'}:u.pathname.endsWith('/auth/me')?{userId:'offline-review',email:'review@example.test'}:[];
 void b.cdp('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/json'},{name:'Access-Control-Allow-Origin',value:base},{name:'Access-Control-Allow-Headers',value:'Content-Type,X-Api-Key,X-Mega-Auth-Contract'},{name:'Access-Control-Allow-Methods',value:'GET,POST,OPTIONS'}],body:Buffer.from(JSON.stringify(data)).toString('base64')});
 });
 await b.navigate(base+'/landing-next/');await b.until('document.readyState==="complete"');await b.until("document.documentElement.dataset.mode==='live'");await delay(2500);
 await b.evaluate('window.scrollTo(0,innerHeight*1.5)');await delay(2000);
 const landing=await b.evaluate(`({title:document.title,mode:document.documentElement.dataset.mode,canvases:document.querySelectorAll('canvas').length,fonts:document.fonts.status})`);violations.push(...await b.evaluate('__csp'));
 const jpeg=await b.evaluate(`(()=>{let c=document.createElement('canvas');c.width=c.height=16;c.getContext('2d').fillRect(0,0,16,16);return c.toDataURL('image/jpeg')})()`);
 await b.evaluate(`sessionStorage.setItem('mega:landing-handoff',JSON.stringify({v:1,t:Date.now(),w:16,h:16,jpeg:${JSON.stringify(jpeg)}}))`);
 await b.navigate(base+'/?signin');await b.until('!!document.querySelector("#email")');await b.until('document.querySelector("#scene")?.style.opacity === "1"');await delay(1000);
 const login=await b.evaluate(`({scene:document.querySelector('#scene').style.opacity,handoffLoaded:!!window.__handoffLoaded,consumed:!sessionStorage.getItem('mega:landing-handoff'),fonts:document.fonts.status})`);violations.push(...await b.evaluate('__csp'));
 assert.equal(login.handoffLoaded,true);assert.equal(login.consumed,true);
 await b.evaluate(`(()=>{const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;for(const [id,v] of [['email','review@example.test'],['password','offline-fixture']]){let e=document.getElementById(id);set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}));} })()`);
 await b.evaluate(`window.__arrivalStart=null;new MutationObserver(()=>{const plate=document.querySelector('.arrival-stamp');if(plate&&__arrivalStart===null)__arrivalStart=performance.now();else if(!plate&&__arrivalStart!==null&&window.__arrivalMs===undefined)window.__arrivalMs=performance.now()-__arrivalStart;}).observe(document.body,{childList:true,subtree:true});document.querySelector('form').requestSubmit()`);
 await b.until('!!document.querySelector(".arrival-stamp")');
 const transition=await b.evaluate(`({staticPlate:document.querySelector('.arrival-plate')?.textContent.includes('Your workspace is ready.'),interactive:getComputedStyle(document.querySelector('.auth-stage')).pointerEvents})`);
 await b.until('!document.querySelector(".arrival-stamp")');transition.elapsedMs=await b.evaluate('window.__arrivalMs');assert(transition.elapsedMs<1200);await delay(1500);
 const app=await b.evaluate(`({text:document.querySelector('main')?.textContent.slice(0,160),fonts:document.fonts.status})`);violations.push(...await b.evaluate('__csp'));
 const report={landing,login,transition,app,api,violations,issues:b.issues};
 await writeFile('docs/auth-review/security-release.json',JSON.stringify(report,null,2));
 await writeFile('docs/auth-review/security-app.png',await b.shot());
 console.log(JSON.stringify(report,null,2));assert.equal(violations.length,0);assert.equal(b.issues.filter(i=>i.kind!=='warning').length,0);assert(api.some(p=>p.endsWith('/auth/login')));assert(api.some(p=>p.endsWith('/jobs')));
 for(const file of await readdir('dist/assets')) if(file.endsWith('.js')) assert(!(await readFile('dist/assets/'+file,'utf8')).includes('PUBLIC_BUILD_KEY_SENTINEL_MUST_NOT_SHIP'));
} finally { b.close(); }

