import {launch,delay} from './auth-review-cdp.mjs';
import {writeFile} from 'node:fs/promises';
const b=await launch({name:'post-review-states'}),results=[];
try{
await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.clear();localStorage.setItem('mega-agent-console:auth-session',JSON.stringify({userId:'review',email:'review@example.test',apiKey:'synthetic',expiresAt:Date.now()+3600000}));localStorage.setItem('mega.ambient.motion','off');window.violations=[];document.addEventListener('securitypolicyviolation',e=>violations.push(e.effectiveDirective));`});
await b.navigate('http://127.0.0.1:5454/?signin=1');await b.until('!!document.querySelector(".app-command-center")');await delay(1000);
await b.evaluate(`(()=>{let root=document.getElementById('root');let f=root[Object.keys(root).find(k=>k.startsWith('__reactContainer'))];const seen=new Set();function walk(f){if(!f||seen.has(f))return;seen.add(f);if(f.memoizedProps?.client?.getQueryCache){window.client=f.memoizedProps.client;return true}return walk(f.child)||walk(f.sibling)||walk(f.alternate)}walk(f);window.query=client.getQueryCache().find({queryKey:['jobs']});window.original={...query.state};query.setOptions({...query.options,enabled:false});})()`);
for(const theme of ['dark','light']){
await b.evaluate(`document.querySelector('.mega-app').dataset.theme!== '${theme}' && document.querySelector('.app-theme-toggle').click()`);
for(const page of ['command','jobs']){
await b.evaluate(`[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='${page==='command'?'Command Center':'Jobs Dashboard'}')?.click()`);
for(const state of ['loading','empty','offline','stale','error']){
await b.evaluate(`query.setState({...original,data:${state==='loading'||state==='error'?'undefined':state==='empty'?'[]':'original.data'},status:'${state==='loading'?'pending':state==='error'||state==='stale'?'error':'success'}',fetchStatus:'${state==='offline'?'paused':'idle'}',error:${state==='error'||state==='stale'?"new Error('Review refresh failed')":'null'},errorUpdatedAt:${state==='error'||state==='stale'?'Date.now()':'0'}})`);await delay(150);
for(const [w,h] of [[1440,900],[1366,657]]){await b.viewport(w,h);await delay(100);const name=`review-${page}-${state}-${theme}-${w}x${h}`;results.push({name,...await b.evaluate(`({overflow:document.documentElement.scrollWidth>innerWidth,chip:[...document.querySelectorAll('.p0-chip')].map(e=>e.textContent),violations:window.violations})`)});await writeFile(`node_modules/.cache/${name}.png`,await b.shot());}
}
await b.evaluate('query.setState(original)');
}}
await writeFile('docs/redesign-p4/post-review-states.json',JSON.stringify(results,null,2));
}finally{b.close()}
