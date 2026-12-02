import { createServer } from '../../../../node_modules/vite/dist/node/index.js';
const prototype = process.argv.includes('--prototype');
const server = await createServer({configFile:prototype?false:undefined,envDir:false,root:prototype?'C:/Users/PARTH/source/repos/mega-auth-prototype':process.cwd(),cacheDir:process.cwd()+'/node_modules/.vite-review'+(prototype?'-proto':''),server:{host:'127.0.0.1',port:5390,strictPort:true,watch:{ignored:['**/review/.qa/**']}}});
await server.listen();console.log('review server ready');
