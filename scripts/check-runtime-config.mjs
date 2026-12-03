import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
const main=JSON.parse(execFileSync('git',['show','origin/main:public/runtime-config.json'],{encoding:'utf8'}));
const branch=JSON.parse(readFileSync('public/runtime-config.json','utf8'));
if(!isDeepStrictEqual(main,branch)) {console.error('runtime-config differs from origin/main. Preserve the latest host-managed main value at merge time.');process.exit(1);}
console.log('runtime-config matches local origin/main; fetch origin main immediately before the merge-time check.');
