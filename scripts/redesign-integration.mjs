import {launch,delay} from './auth-review-cdp.mjs';
import {writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:5454',out='docs/redesign-p4',b=await launch({name:'p4-production'}),report={responsive:[],dialogs:[],violations:[]};
const click=async text=>b.evaluate(`[...document.querySelectorAll('button,[role="menuitem"]')].find(e=>e.textContent.trim()===${JSON.stringify(text)})?.click()`);
const pointer=async selector=>{const r=await b.evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);await b.cdp('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...r});await b.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...r});await delay(150)};
const shot=async name=>{await delay(200);await writeFile(`${out}/${name}.png`,await b.shot())};
try{
 b.onEvent(async m=>{if(m.method==='Fetch.requestPaused'){const p=m.params,ok=p.request.url.startsWith(base);await b.cdp(ok?'Fetch.continueRequest':'Fetch.failRequest',{requestId:p.requestId,...(ok?{}:{errorReason:'BlockedByClient'})});}});await b.cdp('Fetch.enable',{patterns:[{urlPattern:'http*'}]});
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`if(!sessionStorage.getItem('p4-init')){localStorage.clear();sessionStorage.clear();sessionStorage.setItem('p4-init','1');localStorage.setItem('mega-agent-console:auth-session',JSON.stringify({userId:'p4-review',apiKey:'synthetic-review-only',email:'review@example.test',expiresAt:Date.now()+3600000}));localStorage.setItem('mega.ambient.motion','off');localStorage.setItem('mega:app-theme','dark');}window.p4Csp=[];document.addEventListener('securitypolicyviolation',e=>p4Csp.push({directive:e.effectiveDirective,blocked:e.blockedURI}));`});
 await b.viewport(1440,900);await b.media(true);await b.navigate(base+'/?signin=1');await b.until('!!document.querySelector(".app-command-center")');await delay(1600);await b.evaluate('document.fonts.ready');
 report.renderer=await b.evaluate(`(()=>{const gl=document.createElement('canvas').getContext('webgl2');const x=gl?.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'unavailable'})()`);
 for(const theme of ['dark','light']){
  if(await b.evaluate(`document.querySelector('.mega-app').dataset.theme!==${JSON.stringify(theme)}`))await b.evaluate(`document.querySelector('.app-theme-toggle').click()`);
  for(const page of ['command','jobs']){
   await click(page==='command'?'Command Center':'Jobs Dashboard');await delay(300);
   for(const [w,h] of [[1920,1080],[1440,900],[1366,768],[1024,768],[768,1024],[390,844]]){
    await b.viewport(w,h);await delay(250);await shot(`${page}-${theme}-${w}x${h}`);
    report.responsive.push(await b.evaluate(`({page:'${page}',theme:'${theme}',w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,canvas:document.querySelectorAll('canvas').length,actions:[...document.querySelectorAll('.app-module-copy>button')].map(e=>e.getBoundingClientRect().bottom)})`));
   }
   await b.viewport(1440,900);
  }
  await b.evaluate(`document.querySelector('.app-palette-trigger').click()`);await shot('palette-'+theme);await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await pointer('.app-account-trigger');await shot('account-'+theme);await click('Preferences');await shot('preferences-'+theme);await click('Done');
  await pointer('.app-account-trigger');await click('Rotate API key');await shot('rotate-'+theme);await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await b.evaluate(`document.querySelector('.app-jobs-actions button:nth-child(3)')?.click()`);await shot('delete-'+theme);await click('Keep job');
  await b.evaluate(`document.querySelector('.app-jobs-actions button')?.click()`);await delay(800);
  for(const tab of await b.evaluate(`[...document.querySelectorAll('.detail-tab-btn')].map(e=>e.textContent.trim())`)){await click(tab);await shot('detail-'+tab.replace(/\W+/g,'-')+'-'+theme)}
  for(const module of ['Heat Exchanger','Shop Tank','Site Tank']){await click(module);await delay(450);await shot('workspace-'+module.replaceAll(' ','-')+'-'+theme)}
  await click('Command Center');await b.evaluate(`document.querySelector('.app-cc-twin-trigger')?.click()`);await shot('twin-'+theme);
  report.violations.push(...await b.evaluate('p4Csp'));
 }
 report.issues=b.issues;report.external=b.requests.filter(u=>u.startsWith('http')&&!u.startsWith(base));
 await writeFile(`${out}/browser.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{b.close()}
