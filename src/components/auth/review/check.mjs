import {launch} from './cdp.mjs';
import assert from 'node:assert/strict';
const b=await launch({name:'interactions'});
try{
 await b.cdp('Network.setBlockedURLs',{urls:['https://*']});await b.viewport(375,812,true);
 await b.navigate('http://127.0.0.1:5390/?signin=1&still=1');await b.until("document.querySelector('#scene')?.dataset.ready==='1'",400);
 assert.equal(await b.evaluate("document.querySelector('.plate-foot').textContent.includes('·')"),false);
 await b.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Create an account').click()");await b.until("document.querySelector('h1').textContent==='Create account'");
 assert.equal(await b.evaluate("!!document.querySelector('#confirm')"),true);
 await b.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Back to sign in').click()");
 await b.until("document.querySelector('h1').textContent==='Sign in'");
 await b.evaluate("window.loss=__contexts[0].getExtension('WEBGL_lose_context');loss.loseContext()");await b.until("!!document.querySelector('.dossier-sheet')");
 await b.evaluate("loss.restoreContext()");await b.until("document.querySelector('#scene')?.dataset.ready==='1'",400);
 await b.media(true);await b.navigate('http://127.0.0.1:5390/?signin=1&still=1');await b.until("!!document.querySelector('.dossier-sheet')");
 assert.equal(await b.evaluate('__contexts.length'),0);
 console.log('PASS mobile signup/back, punctuation, context loss/restore, reduced motion without WebGL');
}finally{b.close()}
