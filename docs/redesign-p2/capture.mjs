import {launch,delay} from '../../scripts/auth-review-cdp.mjs';
import {writeFile} from 'node:fs/promises';
const b=await launch({name:'p2-command-center'}),out='docs/redesign-p2';
try{
 b.onEvent(async m=>{if(m.method==='Fetch.requestPaused'){const p=m.params,ok=p.request.url.startsWith('http://127.0.0.1:5452');await b.cdp(ok?'Fetch.continueRequest':'Fetch.failRequest',{requestId:p.requestId,...(ok?{}:{errorReason:'BlockedByClient'})});}});
 await b.cdp('Fetch.enable',{patterns:[{urlPattern:'http*'}]});
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`if(!sessionStorage.getItem('p2initialized')){localStorage.clear();sessionStorage.clear();sessionStorage.setItem('p2initialized','yes');localStorage.setItem('mega-agent-console:auth-session',JSON.stringify({userId:'p2-review',apiKey:'synthetic-review-only',email:'review@example.test',expiresAt:Date.now()+3600000}));localStorage.setItem('mega:app-theme','dark');}window.__longTasks=[];new PerformanceObserver(l=>__longTasks.push(...l.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({type:'longtask',buffered:true});`});
 await b.viewport(1366,768);await b.media(false);await b.navigate('http://127.0.0.1:5452/?signin=1');await b.until('!!document.querySelector(".app-cc-ambient")');await delay(2500);await b.evaluate('document.fonts.ready');
 const stats=()=>b.evaluate('document.querySelector(".app-cc-ambient").ambientStats()');
 const measurement={};
 for(const mode of ['auto','on']){await b.evaluate(`import('/src/components/ambient/ambientBus.ts').then(m=>m.ambientBus.setMotionPref('${mode}'))`);await delay(1200);const a=await stats(),start=await b.evaluate('performance.now()');await delay(8000);const z=await stats();measurement[mode]={frames:z.frames-a.frames,cpuMsPerFrame:(z.cpuMs-a.cpuMs)/(z.frames-a.frames),maxCpuMs:z.maxCpuMs,renderer:z.renderer,tier:z.tier,longTasks:await b.evaluate(`__longTasks.filter(e=>e.start>${start})`),stats:z};}
 await writeFile(`${out}/command-dark-1366.png`,await b.shot());
 const layout=await b.evaluate(`({actions:[...document.querySelectorAll('.app-module-copy>button')].map(e=>({label:e.textContent,bottom:e.getBoundingClientRect().bottom})),overflow:document.documentElement.scrollWidth>innerWidth})`);
 await b.evaluate(`window.dispatchEvent(new CustomEvent('mega:viewer-active',{detail:{active:true}}))`);const a=await stats();await delay(2000);const z=await stats();measurement.viewerPausedFrames=z.frames-a.frames;
 await b.evaluate(`window.dispatchEvent(new CustomEvent('mega:viewer-active',{detail:{active:false}}));document.querySelector('.app-cc-twin').scrollIntoView()`);await delay(500);const offA=await stats();await delay(2000);const offZ=await stats();measurement.offscreenPausedFrames=offZ.frames-offA.frames;
 await b.evaluate(`scrollTo(0,0);document.querySelector('.main-content').scrollTo(0,0);import('/src/theme/context.ts').then(()=>{});localStorage.setItem('mega:app-theme','light')`);
 await b.navigate('http://127.0.0.1:5452/?signin=1');await b.until('!!document.querySelector(".app-cc-ambient")');await delay(1500);await writeFile(`${out}/command-light-1366.png`,await b.shot());
 const responsive=[];
 for(const theme of ['dark','light']){await b.evaluate(`localStorage.setItem('mega:app-theme','${theme}')`);await b.navigate('http://127.0.0.1:5452/?signin=1');await b.until('!!document.querySelector(".app-cc-ambient")');for(const [w,h] of [[1920,1080],[1440,900],[1366,768],[1024,768],[768,1024],[390,844]]){await b.viewport(w,h);await delay(500);await writeFile(`${out}/command-${theme}-${w}.png`,await b.shot());responsive.push(await b.evaluate(`({theme:'${theme}',width:innerWidth,cardActions:[...document.querySelectorAll('.app-module-copy>button')].map(e=>e.getBoundingClientRect().bottom),componentOverflow:document.querySelector('.app-command-center').scrollWidth>document.querySelector('.app-command-center').clientWidth})`));}}
 await writeFile(`${out}/responsive.json`,JSON.stringify(responsive,null,2));
 await b.viewport(1440,900);await b.evaluate(`document.querySelector('.app-cc-twin-trigger').click()`);await delay(1800);
 const twins=[];
 for(const name of ['Heat Exchanger','Heat Exchanger (detailed)','General Arrangement','Shop Tank','Site Tank']){
 await b.evaluate(`([...document.querySelectorAll('.twin-switcher button')].find(e=>e.textContent==='${name}')).click()`);await delay(name.includes('detailed')?3500:1200);
 twins.push(await b.evaluate(`({name:'${name}',source:document.querySelector('.app-cc-model-source').textContent,controls:[...document.querySelectorAll('.vessel-actions button')].map(e=>e.textContent)})`));
 for(const label of ['Cutaway view','Hide labels','Assemble','X-ray view','Pause rotation','Reset view']){await b.evaluate(`([...document.querySelectorAll('.vessel-actions button')].find(e=>e.textContent==='${label}'))?.click()`);}
 }
 await b.evaluate(`document.querySelector('.app-cc-twin').scrollIntoView()`);await delay(500);await writeFile(`${out}/twin-site-light.png`,await b.shot());
 await writeFile(`${out}/twin-controls.json`,JSON.stringify(twins,null,2));
 const contrast=await b.evaluate(`(()=>{const c=getComputedStyle(document.querySelector('.app-command-center'));return Object.fromEntries(['--app-ink','--app-text','--app-muted','--app-plate','--app-inset','--app-raised'].map(k=>[k,c.getPropertyValue(k).trim()]));})()`);
 await writeFile(`${out}/contrast-tokens.json`,JSON.stringify(contrast,null,2));
 await writeFile(`${out}/measurements.json`,JSON.stringify({measurement,layout,issues:b.issues},null,2));console.log(JSON.stringify({auto:measurement.auto.cpuMsPerFrame,on:measurement.on.cpuMsPerFrame,layout,paused:measurement.viewerPausedFrames,offscreen:measurement.offscreenPausedFrames,issues:b.issues},null,2));
}finally{b.close();}
