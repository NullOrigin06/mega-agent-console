import {readFile,readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
// Ban the source reference as well as checking a synthetic sentinel, never reading keys.
assert(!(await readFile('src/api/realApi.ts','utf8')).includes('VITE_API_KEY'),'Build-time API key reference is forbidden');
for(const file of await readdir('dist/assets')) if(file.endsWith('.js')) assert(!(await readFile('dist/assets/'+file,'utf8')).includes('PUBLIC_BUILD_KEY_SENTINEL_MUST_NOT_SHIP'),'Synthetic API key leaked into bundle');
console.log('Production API key guard passed (no key values inspected).');
