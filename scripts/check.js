import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
function walk(p){for(const e of readdirSync(p,{withFileTypes:true})){const f=join(p,e.name);if(e.isDirectory())walk(f);else if(f.endsWith('.js'))execFileSync(process.execPath,['--check',f]);}}
for(const p of ['server','shared','web','extension','scripts'])walk(p);
console.log('JavaScript syntax checks passed.');
