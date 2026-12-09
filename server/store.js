import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
export function createStore(dir, { signer } = {}) {
  mkdirSync(dir,{recursive:true,mode:0o700});
  const file=join(dir,'ledger.json'), sigFile=join(dir,'signatures.json');
  let entries=[], signatures={};
  try { entries=JSON.parse(readFileSync(file,'utf8')); } catch(e) {if(e.code!=='ENOENT') throw new Error('Evidence ledger cannot be read; refusing to overwrite it.');}
  try { signatures=JSON.parse(readFileSync(sigFile,'utf8')); } catch(e) {if(e.code!=='ENOENT') throw new Error('Signature file cannot be read; refusing to overwrite it.');}
  if(!verify(entries)) throw new Error('Evidence ledger integrity check failed.');
  function append(type,payload){
    const body={id:randomUUID(),timestamp:new Date().toISOString(),type,payload,previousHash:entries.at(-1)?.hash || 'GENESIS'};
    const entry={...body,hash:digest(body)};
    const next=[...entries,entry];
    writeFileSync(file+'.tmp',JSON.stringify(next,null,2),{mode:0o600});renameSync(file+'.tmp',file);entries=next;
    if(signer){signatures={...signatures,[entry.id]:signer.sign(entry.hash)};writeFileSync(sigFile+'.tmp',JSON.stringify(signatures,null,2),{mode:0o600});renameSync(sigFile+'.tmp',sigFile);}
    return entry;
  }
  return {append,all:()=>structuredClone(entries),signatures:()=>({...signatures}),cases:()=>entries.filter(e=>e.type==='scan').map(e=>({...e.payload,id:e.id,timestamp:e.timestamp,hash:e.hash})).reverse(),get:id=>entries.find(e=>e.id===id&&e.type==='scan'),verify:()=>verify(entries)};
}
export function digest(value){return createHash('sha256').update(JSON.stringify(value)).digest('hex');}
export function verify(entries){
  if(!Array.isArray(entries)) return false;
  let previous='GENESIS';
  for(const entry of entries){const {hash,...body}=entry;if(body.previousHash!==previous||digest(body)!==hash)return false;previous=hash;}
  return true;
}
