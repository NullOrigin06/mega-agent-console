import {freezeClock,advanceClock} from '../src/components/auth/review/capture-clock.mjs';
import {launch,delay} from './auth-review-cdp.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const phase=process.argv[2]||'before',out='node_modules/.cache/p4-lock';await mkdir(out,{recursive:true});const b=await launch({name:'p0-'+phase});
try {
 b.onEvent(async m=>{if(m.method==='Fetch.requestPaused'){const p=m.params;await b.cdp(p.request.url.startsWith('http://127.0.0.1:5454')?'Fetch.continueRequest':'Fetch.failRequest',{requestId:p.requestId,...(p.request.url.startsWith('http://127.0.0.1:5454')?{}:{errorReason:'BlockedByClient'})}).catch(()=>{});}});
 await b.cdp('Fetch.enable',{patterns:[{urlPattern:'http*'}]});
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:freezeClock+`;localStorage.clear();sessionStorage.clear();let seed=1234;Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);Date.now=()=>1800000000000;`});
 await b.viewport(1440,900,false);await b.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 for(const [name,path] of [['login','/?signin=1&still=1'],['signup','/?signin=signup&still=1'],['landing','/landing-next/index.html?view=still']]){
 await b.navigate('http://127.0.0.1:5454'+path);await delay(2500);if(name==='landing')await b.until('!!document.querySelector(".masthead")');await b.evaluate('document.fonts.ready');await b.viewport(1439,900,false);await delay(100);await b.viewport(1440,900,false);await delay(100);for(let frame=0;frame<8;frame++){await b.evaluate(advanceClock(frame*100));await delay(30);}await b.evaluate('document.activeElement?.blur()');await b.evaluate('document.getAnimations().forEach(a=>{a.pause();a.currentTime=10000;})');await writeFile(`${out}/${name}-${phase}.png`,await b.shot());console.log(name,await b.evaluate('window.__qaRenderer'));
 }
}finally{b.close();}
