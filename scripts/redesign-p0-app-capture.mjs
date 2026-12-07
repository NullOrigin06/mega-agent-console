import {launch,delay} from './auth-review-cdp.mjs';
import {writeFile} from 'node:fs/promises';
const phase=process.argv[2]||'after',b=await launch({name:'p0-app-'+phase}),out='docs/redesign-p0';
try{
 b.onEvent(async m=>{if(m.method==='Fetch.requestPaused'){const p=m.params;await b.cdp(p.request.url.startsWith('http://127.0.0.1:5450')?'Fetch.continueRequest':'Fetch.failRequest',{requestId:p.requestId,...(p.request.url.startsWith('http://127.0.0.1:5450')?{}:{errorReason:'BlockedByClient'})});}});await b.cdp('Fetch.enable',{patterns:[{urlPattern:'http*'}]});
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.clear();sessionStorage.clear();localStorage.setItem('mega-agent-console:auth-session',JSON.stringify({userId:'p0-review',apiKey:'synthetic-review-only',email:'review@example.test',expiresAt:Date.now()+3600000}));localStorage.setItem('mega.ambient.motion','off');localStorage.setItem('mega:app-theme','dark');`});
 await b.viewport(1440,900);await b.media(true);
 await b.navigate('http://127.0.0.1:5450/?signin=1');await b.until('!!document.querySelector(".app-shell")');await delay(1800);await b.evaluate('document.fonts.ready');await writeFile(`${out}/app-${phase}.png`,await b.shot());
 const renderer=await b.evaluate(`(()=>{const gl=document.createElement('canvas').getContext('webgl2');if(!gl)return null;const ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);})()`);if(!/Intel|NVIDIA|AMD/.test(renderer)||/SwiftShader/i.test(renderer))throw Error('Hardware GPU unavailable: '+renderer);
 if(phase==='after'){await b.navigate('http://127.0.0.1:5450/?signin=1&ui-gallery');await b.until('!!document.querySelector(".p0-gallery")');await delay(1000);await writeFile(`${out}/gallery.png`,await b.shot());await b.evaluate('scrollTo(0,650)');await writeFile(`${out}/gallery-lower.png`,await b.shot());}
 await writeFile(`${out}/browser-${phase}.json`,JSON.stringify({renderer,issues:b.issues,externalRequests:b.requests.filter(u=>/^http/.test(u)&&!u.startsWith('http://127.0.0.1:5450'))},null,2));console.log(renderer);
}finally{b.close();}
