import {writeFile,mkdir} from 'node:fs/promises';
import {launch} from './cdp.mjs';
const kind=process.argv[2];
const b=await launch({name:kind});
const dir=new URL('./.qa/',import.meta.url);await mkdir(dir,{recursive:true});
try {
 await b.cdp('Network.setBlockedURLs',{urls:['https://*','http://localhost:*','http://127.0.0.1:80/*']});
 for(const [w,h] of [[1440,900],[1920,1080],[1366,768],[768,1024],[375,812]]) {
  await b.viewport(w,h,w<768);await b.navigate('http://127.0.0.1:5390/?signin=1&state=signin&still=1');
  await b.until(kind==='prototype'?"window.__auth?.state.sceneReady":"document.querySelector('#scene')?.dataset.ready === '1'",400);
  await b.evaluate('document.fonts.ready');await new Promise(r=>setTimeout(r,1500));
  const data=await b.evaluate(`(() => {const p=document.querySelector('.plate').getBoundingClientRect();return {renderer:window.__qaRenderer,plate:{x:p.x,y:p.y,width:p.width,height:p.height},tier:window.__auth?.state.tier};})()`);
  await writeFile(new URL(`${kind}-${w}x${h}.png`,dir),await b.shot());
  // Capture the raw scene too: comparisons exclude DOM annotations and text.
  await writeFile(new URL(`${kind}-scene-${w}x${h}.png`,dir),Buffer.from(await b.evaluate("document.querySelector('#scene').toDataURL('image/png').split(',')[1]"),'base64'));
  await writeFile(new URL(`${kind}-${w}x${h}.json`,dir),JSON.stringify(data));console.log(w,h,data);
 }
 console.log('issues',b.issues);
}finally{b.close();}
