// Reproducible throughput numbers:  npm run bench   (writes site-src/bench.json, used by the site)
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir,cpus,platform,arch} from 'node:os';
import {join} from 'node:path';
import {analyze,SCENARIOS} from '../shared/engine.js';
import {createStore,verify} from '../server/store.js';
import {loadSigner} from '../server/signing.js';
import {correlate} from '../server/campaigns.js';
const time=(fn)=>{const t=process.hrtime.bigint();const r=fn();return {ms:Number(process.hrtime.bigint()-t)/1e6,r};};
const inputs=[...SCENARIOS,{url:'https://a.b.c.d.e.example.com/x',text:'Verify you are human. Press Win+R then Ctrl+V and Enter.',forms:[{hasPassword:true,action:'https://c.test/s'}]},{url:'https://example.com/'}];
for(let i=0;i<20000;i++)analyze(inputs[i%inputs.length]); // warm-up
const N=200000, a=time(()=>{for(let i=0;i<N;i++)analyze(inputs[i%inputs.length]);});
const dir=mkdtempSync(join(tmpdir(),'nexus-bench-')), signer=loadSigner(dir), store=createStore(dir,{signer}), L=5000;
const l=time(()=>{for(let i=0;i<L;i++)store.append('scan',{host:'h'+i+'.test',score:i%100,evidence:[]});});
const v=time(()=>verify(store.all()));
const C=20000, cases=Array.from({length:C},(_,i)=>({id:'c'+i,host:'h'+i+'.test',source:'browser',timestamp:new Date(2026,0,1,0,0,i).toISOString(),score:60,evidence:[{id:'brand-paypal',category:'Identity'}],snapshot:{url:'https://h'+i+'.test/',forms:[{hasPassword:true,action:'https://c'+(i%2000)+'.test/s'}]}}));
const c=time(()=>correlate(cases));
rmSync(dir,{recursive:true,force:true});
const out={measuredAt:new Date().toISOString(),node:process.version,machine:cpus()[0].model.trim(),platform:platform()+'/'+arch(),
  engineScansPerSec:Math.round(N/(a.ms/1000)),engineMicrosPerScan:+(a.ms*1000/N).toFixed(2),
  ledgerSignedAppendsPerSec:Math.round(L/(l.ms/1000)),ledgerVerifyEntriesPerSec:Math.round(L/(v.ms/1000)),
  correlationCases:C,correlationMs:Math.round(c.ms),campaignsFound:c.r.length};
writeFileSync(new URL('../site-src/bench.json',import.meta.url),JSON.stringify(out,null,2)+'\n');
console.log(out);
