import {launch,delay} from '../../scripts/auth-review-cdp.mjs';
import {writeFile} from 'node:fs/promises';
const b=await launch({name:'p2-final-artifacts'});
try{
 b.onEvent(async m=>{if(m.method==='Fetch.requestPaused'){const p=m.params,ok=p.request.url.startsWith('http://127.0.0.1:5452');await b.cdp(ok?'Fetch.continueRequest':'Fetch.failRequest',{requestId:p.requestId,...(ok?{}:{errorReason:'BlockedByClient'})});}});await b.cdp('Fetch.enable',{patterns:[{urlPattern:'http*'}]});
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('mega-agent-console:auth-session',JSON.stringify({userId:'p2-review',apiKey:'synthetic-review-only',email:'review@example.test',expiresAt:Date.now()+3600000}));localStorage.setItem('mega.ambient.motion','off');`});
 for(const theme of ['dark','light']){await b.viewport(1920,1080);await b.navigate('http://127.0.0.1:5452/?signin=1');await b.until('!!document.querySelector(".app-cc-ambient")');await b.evaluate(`localStorage.setItem('mega:app-theme','${theme}')`);await b.navigate('http://127.0.0.1:5452/?signin=1');await b.until('!!document.querySelector(".app-cc-ambient")');await delay(1000);await writeFile(`docs/redesign-p2/command-${theme}-1920.png`,await b.shot());}
 await b.viewport(1440,900);await b.evaluate(`document.querySelector('.app-cc-twin-trigger').click()`);await delay(1500);await b.evaluate(`([...document.querySelectorAll('.twin-switcher button')].find(e=>e.textContent==='Site Tank')).click()`);await delay(1600);await b.evaluate(`document.querySelector('.app-cc-twin').scrollIntoView()`);await delay(600);await writeFile('docs/redesign-p2/twin-site-light.png',await b.shot());
 console.log('Final captures saved');
}finally{b.close();}
