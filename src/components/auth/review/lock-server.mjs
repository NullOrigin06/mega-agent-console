// Review-only state fixtures. Never imported by the application or build.
import {createServer} from '../../../../node_modules/vite/dist/node/index.js';
const server=await createServer({envDir:false,plugins:[{name:'offline-lock-fixtures',enforce:'pre',transform(source,id){
 if(id.endsWith('/AuthScreen.tsx')){
  source=`const q = new URLSearchParams(location.search).get('state') || 'signin';\nconst fixtureScreen = ({signin:'login',forgot:'forgot-password',reset:'reset-password', 'session-expired':'login','signed-out':'login','rate-limited':'login','auth-failed':'login',authenticating:'login'} as Record<string,string>)[q] || q;\n`+source;
  source=source.replace('token?.mode ?? requestedAuthMode()', 'fixtureScreen as Screen');
  source=source.replace('const [email, setEmail] = useState(() => granted ? getAuthSession()?.email || "" : "")',`const [email, setEmail] = useState(({pending:'pending@example.test',revoked:'revoked@example.test','verify-sent':'unverified@example.test','verify-failed':'unverified@example.test','rate-limited':'limited@example.test',authenticating:'engineer@example.test','auth-failed':'engineer@example.test'} as Record<string,string>)[q] || (granted?'engineer@example.test':''))`);
  source=source.replace('const [busy, setBusy] = useState(false)',`const [busy, setBusy] = useState(q==='authenticating')`);
  source=source.replace('const [error, setError] = useState("")',`const [error, setError] = useState(q==='auth-failed'?'That email and password did not match. Check both and try again.':'')`);
  source=source.replace('const [reason] = useState(authReason)',`const [reason] = useState(q==='session-expired'?'expired':q==='signed-out'?'signed-out':null)`);
  source=source.replace('Math.max(0, Math.ceil((deadline - now) / 1000))',`new URLSearchParams(location.search).has('still') ? ({'verify-sent':27,'forgot-sent':54,'rate-limited':41} as Record<string,number>)[q] || 0 : Math.max(0, Math.ceil((deadline - now) / 1000))`);
  source=source.replace('const [limited, setLimited] = useState(false)',`const [limited, setLimited] = useState(q==='rate-limited')`);
  return source;
 }
 if(id.endsWith('/App.tsx')) return source.replace('window.setTimeout(skip, 1100)', 'window.setTimeout(skip, 3600000)');
 if(id.endsWith('/AuthBackdrop.tsx')) return source.replace('scene.current = s;', 'scene.current = s;').replace('ready(); } });',`ready(); const q=new URLSearchParams(location.search).get('captureState');if(q==='success'||q==='success-late')s.setSuccess(q==='success'?.3:.75); } });`).replace('if (!success || reduced) return;', 'if (!success || reduced || still) return;');
 if(id.endsWith('/api/index.ts')) return source.replace(/export async function (login|signup|rotateApiKey)\(/g,'async function unused_$1(')+`\nexport async function login(){return {userId:'review-only',email:'engineer@example.test',apiKey:'offline-fixture-only'};}\nexport const signup=login;export async function rotateApiKey(){return {apiKey:'offline-rotated-fixture-only'};}`;
 }}],server:{host:'127.0.0.1',port:5390,strictPort:true,watch:{ignored:['**/review/.qa/**','**/docs/lock-match/**']}}});
await server.listen();console.log('Offline lock review on 5390');
