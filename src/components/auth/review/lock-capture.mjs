import {freezeClock,advanceClock} from './capture-clock.mjs';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {launch,delay} from './cdp.mjs';
const b=await launch({name:'lock-match'}),out=new URL('./.qa/lock/',import.meta.url);
await mkdir(out,{recursive:true});const only=process.argv[2];const rows=only?JSON.parse(await readFile(new URL('captures.json',out))):[];
try{
 b.onEvent(async m=>{if(m.method!=='Fetch.requestPaused')return;const p=m.params,u=new URL(p.request.url);await b.cdp(u.origin==='http://127.0.0.1:5402'?'Fetch.continueRequest':'Fetch.failRequest',u.origin==='http://127.0.0.1:5402'?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'});});
 await b.cdp('Fetch.enable',{patterns:[{urlPattern:'http*',requestStage:'Request'}]});
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.clear();sessionStorage.clear();'});
 const states=['signin','signup','forgot','forgot-sent','reset','reset-done','verify-sent','verify-ok','verify-failed','pending','revoked','rate-limited','session-expired','signed-out','auth-failed','authenticating','rotate-key','rotate-key-confirm','success','success-late','command'];
 const click=async text=>b.evaluate(`(()=>{const e=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===${JSON.stringify(text)});if(!e)throw Error('Missing '+${JSON.stringify(text)});e.click()})()`);
 for(const [w,h] of [[1440,900],[375,812],[768,1024],[1366,768],[1920,1080]])for(const state of w===1440?states:['signin','signup','pending','success']){
  if(only && !state.startsWith(only))continue;
  const app=['rotate-key','rotate-key-confirm','success','success-late','command'].includes(state);
  await b.viewport(w,h,w<768);await b.navigate(`http://127.0.0.1:5402/?signin=1&still=1&state=${app?'signin':state}&captureState=${state}`);
  await b.until("document.querySelector('#scene')?.dataset.ready==='1'",400);await b.evaluate('document.fonts.ready');await delay(400);
  if(app){
   await b.evaluate(`(()=>{for(const el of document.querySelectorAll('input')){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,el.type==='email'?'engineer@example.test':'offline-password');el.dispatchEvent(new Event('input',{bubbles:true}));}})()`);
   if(state.startsWith('success'))await b.evaluate(freezeClock);
   await b.evaluate('document.querySelector("form").requestSubmit()');await b.until('!!document.querySelector(".is-opening")');
   if(state.startsWith('success')){for(let i=0;i<4;i++){await b.evaluate(advanceClock(0));await delay(50);}}
   if(state.startsWith('success')){
    await b.evaluate(`history.replaceState({},'', '?signin=1&still=1&state=${state}&captureState=${state}')`);
    for(let i=0;i<4;i++){await b.evaluate(advanceClock(120+950*(state==='success'?.3:.75)));await delay(50);}
   }else{await b.evaluate('document.querySelector(".auth-stage").remove()');await delay(700);}
   if(state.startsWith('rotate-key')){await click('Rotate Key');await b.until('!!document.querySelector("#rotate-password")');if(state==='rotate-key'){await b.evaluate(`(()=>{const e=document.querySelector('#rotate-password');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'offline-password');e.dispatchEvent(new Event('input',{bubbles:true}));})()`);await b.evaluate('document.querySelector("[role=dialog] form").requestSubmit()');await b.until('!!document.querySelector(".confirm-copy")');}}
  }
  if(state.startsWith('success'))await b.until("document.querySelector('#scene')?.dataset.ready==='1'",400);
  await b.evaluate('document.activeElement?.blur()');await delay(500);
  const file=`${w}x${h}-${state}.png`;await writeFile(new URL(file,out),await b.shot());
  const data=await b.evaluate(`(()=>{const p=document.querySelector('.plate');const r=p?.getBoundingClientRect();return {renderer:window.__qaRenderer,plate:r?{x:r.x,y:r.y,width:r.width,height:r.height}:null,text:document.body.innerText}})()`);
  const old=rows.findIndex(r=>r.file===file);if(old>=0)rows.splice(old,1);
  if(!/Intel.*Direct3D11/.test(data.renderer || ""))throw Error("Hardware GPU unavailable: "+data.renderer);
  rows.push({state,width:w,height:h,file,...data});await writeFile(new URL('captures.json',out),JSON.stringify(rows,null,2));console.log(file);
 }
 if(rows.length!==37)throw Error('Expected 37 captures, got '+rows.length);
}finally{b.close();}
