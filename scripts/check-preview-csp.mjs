import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {launch,delay} from '../src/components/auth/review/cdp.mjs';
const config=JSON.parse(await readFile('vercel.json','utf8'));
const root=resolve('public');
const policy=config.headers.find(h=>h.source==='/auth-preview/:path*').headers;
const server=http.createServer(async(req,res)=>{
 try {const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));if(!path.startsWith(root))throw Error('path');
 const body=await readFile(path);for(const h of policy)res.setHeader(h.key,h.value);
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.woff2':'font/woff2','.svg':'image/svg+xml'})[extname(path)]||'application/octet-stream');res.end(body);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(5401,'127.0.0.1',r));let b;
try {
 b=await launch({name:'preview-csp'});
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`window.violations=[];addEventListener('securitypolicyviolation',e=>window.violations.push({directive:e.violatedDirective,blocked:e.blockedURI}));`});
 await b.navigate('http://127.0.0.1:5401/auth-preview/');await b.evaluate('document.fonts.ready');await delay(3000);
 const result=await b.evaluate(`({violations:window.violations,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status})),scene:document.documentElement.dataset.scene,concept:document.documentElement.dataset.concept})`);
 console.log(JSON.stringify(result));console.log(JSON.stringify(b.issues));
 if(result.violations.length||result.fonts.some(f=>f.status==='error')||result.scene!=='live'||!['IBM Plex Sans','JetBrains Mono','Instrument Serif'].every(name=>result.fonts.some(f=>f.family===name&&f.status==='loaded')))throw Error('Preview validation failed');
} finally {b?.close();server.close();}

