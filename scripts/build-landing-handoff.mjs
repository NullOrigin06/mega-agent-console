// Execute with the landing worktree as cwd. All output stays in the console.
import {build} from 'vite';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {cp,rm} from 'node:fs/promises';
const consoleRoot=fileURLToPath(new URL('../',import.meta.url));
const landingRoot=process.cwd();
if(!landingRoot.endsWith('landing-handoff')) throw Error('Run from the landing-handoff worktree');
const output=resolve(consoleRoot,'.landing-build');
await build({configFile:resolve(landingRoot,'slice/vite.config.build.js'),configLoader:'native',root:resolve(landingRoot,'slice'),envDir:false,build:{outDir:output,emptyOutDir:true,assetsInlineLimit:0}});
const target=resolve(consoleRoot,'public/landing-next');
if(!target.startsWith(consoleRoot)) throw Error('Output escaped console');
await rm(target,{recursive:true,force:true});await cp(output,target,{recursive:true});await rm(output,{recursive:true});
