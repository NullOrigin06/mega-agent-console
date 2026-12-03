import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
export async function releaseServer(port=5401){
 const root=resolve('dist'),config=JSON.parse(await readFile('vercel.json','utf8'));
 const server=createServer(async(req,res)=>{try{let pathname=new URL(req.url,'http://localhost').pathname;let path=resolve(root,'.'+pathname.replace(/\/$/,'/index.html'));if(!path.startsWith(root))throw Error('path');let body;try{body=await readFile(path);}catch{path=resolve(root,'index.html');body=await readFile(path);}
 const headers=new Map(config.headers[0].headers.map(h=>[h.key,h.value]));if(pathname.startsWith('/auth-preview/'))for(const h of config.headers[1].headers)headers.set(h.key,h.value);for(const [k,v] of headers)res.setHeader(k,v);
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.glb':'model/gltf-binary','.svg':'image/svg+xml','.json':'application/json'})[extname(path)]||'application/octet-stream');res.end(body);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(port,'127.0.0.1',r));return server;
}
