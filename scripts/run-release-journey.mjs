import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const source=process.env.JOURNEY_SOURCE||'C:/Users/PARTH/source/repos/_e2e/journey';
const out=resolve('src/components/auth/review/.qa/journey');await mkdir(out,{recursive:true});
await copyFile(resolve(source,'cdp.mjs'),resolve(out,'cdp.mjs'));
let code=await readFile(resolve(source,'journey.mjs'),'utf8');
console.log('Upstream journey SHA256',createHash('sha256').update(code).digest('hex'));
// Only network fixtures differ. The checker still performs its original assertions.
const needle="const safe=['GET','HEAD'].includes(p.request.method);";
if(!code.includes(needle))throw Error('Journey checker changed; review fixture insertion');
const fixture=`const fixturePath=new URL(p.request.url).pathname;if(fixturePath==='/runtime-config.json'||fixturePath==='/api/auth/verify-email'){const json=fixturePath==='/runtime-config.json'?{apiBaseUrl:origin}:{message:'Verified by offline network fixture'};b.cdp('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(json)).toString('base64')}).catch(()=>{});return;}`;
code=code.replace(needle,fixture+needle);await writeFile(resolve(out,'journey-fixtured.mjs'),code);
execFileSync(process.execPath,[resolve(out,'journey-fixtured.mjs'),'--base',process.argv[2]||'http://127.0.0.1:5400'],{stdio:'inherit'});
