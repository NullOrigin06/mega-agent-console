import assert from 'node:assert/strict';
import {releaseServer} from '../../../../scripts/release-static-server.mjs';
import {launch,delay} from './cdp.mjs';
import {freezeClock,advanceClock} from './capture-clock.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const server=await releaseServer();const b=await launch({name:'production-transition'});const out=new URL('./.qa/transition/',import.meta.url);await mkdir(out,{recursive:true});
try{
 b.onEvent(async m=>{if(m.method!=='Fetch.requestPaused')return;const p=m.params,u=new URL(p.request.url);let body;
 if(u.pathname==='/runtime-config.json')body={apiBaseUrl:'http://localhost:5299'};
 else if(u.pathname.startsWith('/api/'))body=u.pathname.includes('/auth/login')?{userId:'review',apiKey:'offline-fixture-only',email:'engineer@example.test'}:u.pathname.endsWith('/me')?{isAdmin:false}:[];
 if(body!==undefined)await b.cdp('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/json'},{name:'Access-Control-Allow-Origin',value:'*'},{name:'Access-Control-Allow-Headers',value:'content-type,x-api-key'},{name:'Access-Control-Allow-Methods',value:'GET,POST,OPTIONS'}],body:Buffer.from(JSON.stringify(body)).toString('base64')});else await b.cdp('Fetch.continueRequest',{requestId:p.requestId});});
 await b.cdp('Fetch.enable',{patterns:[{urlPattern:'http*'}]});await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.clear();sessionStorage.clear();'});await b.viewport(1440,900);
 for(const u of [.1,.3,.5,.7,.9]){
  await b.navigate(`http://127.0.0.1:5401/auth-preview/?state=success&still=1&t=${u}`);await b.until(`document.documentElement?.dataset.scene==='live'`);await b.evaluate('document.fonts.ready');await delay(300);await writeFile(new URL(`reference-${u}.png`,out),await b.shot());
  await b.evaluate(`document.querySelector('#command').style.opacity='0';document.body.style.background='#05070b'`);
  await writeFile(new URL(`reference-overlay-${u}.png`,out),await b.shot());
  await b.navigate('http://127.0.0.1:5400/?signin=1&still=1');await b.until(`document.querySelector('#scene')?.dataset.ready==='1'`);await b.evaluate('document.fonts.ready');await delay(300);
  await b.evaluate(`(()=>{for(const el of document.querySelectorAll('input')){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,el.type==='email'?'engineer@example.test':'offline-password');el.dispatchEvent(new Event('input',{bubbles:true}));}})()`);
  await b.evaluate(freezeClock);await b.evaluate('document.querySelector("form").requestSubmit()');await b.until('!!document.querySelector(".is-opening")');
   for(let i=0;i<4;i++){await b.evaluate(advanceClock(0));await delay(50);}
  for(let i=0;i<5;i++){await b.evaluate(advanceClock(120+950*u));await delay(25);}
  assert.equal(await b.evaluate("getComputedStyle(document.querySelector('.auth-stage')).backgroundColor"),'rgba(0, 0, 0, 0)','success stage must expose the real workspace');
  await b.evaluate('document.activeElement?.blur()');await writeFile(new URL(`console-${u}.png`,out),await b.shot());await b.evaluate(`(()=>{const stage=document.querySelector('.auth-stage');for(const el of stage.parentElement.children)if(el!==stage)el.style.opacity='0';document.body.style.background='#05070b';document.querySelector('#root').style.background='transparent';})()`);
  await writeFile(new URL(`console-overlay-${u}.png`,out),await b.shot());console.log('production normalized frame',u);
 }
}finally{b.close();server.close();}
