import {launch} from './cdp.mjs';
const b=await launch({name:'signedin-entry'});
try{
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('mega-agent-console:auth-session',JSON.stringify({userId:'offline',apiKey:'offline-fixture-only',email:'engineer@example.test',expiresAt:Date.now()+60000}));sessionStorage.setItem('mega:landing-handoff',JSON.stringify({v:1,t:Date.now(),w:640,h:400,jpeg:'data:image/jpeg;base64,YQ=='}));`});
 b.onEvent(async m=>{if(m.method!=='Fetch.requestPaused')return;const p=m.params,path=new URL(p.request.url).pathname;const body=path==='/runtime-config.json'?{apiBaseUrl:'http://127.0.0.1:5400'}:path.startsWith('/api/')?(path.endsWith('/me')?{isAdmin:false}:[]):undefined;
 await b.cdp(body===undefined?'Fetch.continueRequest':'Fetch.fulfillRequest',body===undefined?{requestId:p.requestId}:{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(body)).toString('base64')});});await b.cdp('Fetch.enable',{patterns:[{urlPattern:'http*'}]});
 for(const entry of ['direct','landing']){
 await b.navigate(`http://127.0.0.1:5400/${entry==='landing'?'landing-next/':'?signin=1'}`);
 if(entry==='landing'){await b.until(`!!document.querySelector('a[href="/?signin=1"]')`);await b.evaluate(`document.querySelector('a[href="/?signin=1"]').click()`);}
 await b.until(`!!document.querySelector('.main-content')`);
 const clean=await b.evaluate(`!document.getElementById('handoff-bootstrap')&&!document.getElementById('handoff')&&sessionStorage.getItem('mega:landing-handoff')===null`);
 if(!clean)throw Error('Signed-in handoff retained: '+entry);console.log('PASS signed-in entry',entry);
 }
}finally{b.close();}
