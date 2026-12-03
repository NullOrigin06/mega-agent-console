import assert from 'node:assert/strict';
import {launch,delay,BASE} from './auth-review-cdp.mjs';
import {writeFile} from 'node:fs/promises';
const b=await launch({name:'auth-review'});
try {
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`const realFetch=window.fetch;window.fetch=(input,init)=>{const url=new URL(typeof input==='string'?input:input.url,location.href);if(url.origin!==location.origin)throw new Error('Off-origin request blocked');return realFetch(input,init)};`});
 await b.viewport(1366,768);await b.navigate('?signin');await b.until('Boolean(document.querySelector(".plate-title"))');await delay(10000);
 console.log(JSON.stringify({title:await b.evaluate('document.querySelector(".plate-title").textContent'),canvas:await b.evaluate('getComputedStyle(document.querySelector("#scene")).opacity'),issues:b.issues,external:b.requests.filter(u=>/^https?:/.test(u)&&new URL(u).origin!==new URL(BASE).origin)}));
 await writeFile('.qa/auth-desktop.png',await b.shot());
 await b.media(true);await b.viewport(375,812,true);await b.navigate('?signin=signup');await b.until('Boolean(document.querySelector("#confirm"))');await delay(800);await writeFile('.qa/auth-mobile.png',await b.shot());
 assert.equal(await b.evaluate('document.documentElement.scrollWidth>innerWidth'),false);
 assert.equal(await b.evaluate('window.__contexts.length'),0);
 await b.media(false);await b.navigate('?signin&qaNoGl');await b.until('Boolean(document.querySelector("#password"))');await delay(500);assert.equal(await b.evaluate('window.__contexts.length'),0);
 console.log('PASS: mobile overflow, reduced-motion zero WebGL, no-WebGL form');
} catch(e) {console.log(String(e),JSON.stringify({url:await b.evaluate('location.href'),body:await b.evaluate('document.body.innerText.slice(0,1000)'),requests:b.requests.filter(u=>/^https?:/.test(u)),issues:b.issues}));process.exitCode=1;} finally {b.close();}

