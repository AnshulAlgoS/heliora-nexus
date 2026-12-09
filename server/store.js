import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync, renameSync, existsSync } from 'node:fs';
import { join } from 'node:path';
// Append-only JSONL ledger: one O(1) append per entry (the previous design rewrote the whole file each time).
// Entries keep the exact shape the hash chain and the web verifier expect. Legacy ledger.json / signatures.json
// are migrated once and kept as .migrated backups.
function readLines(file) {
  const raw = readFileSync(file, 'utf8').split('\n').filter(Boolean), out = [];
  for (let i = 0; i < raw.length; i++) {
    try { out.push(JSON.parse(raw[i])); }
    catch { if (i === raw.length - 1) break; throw new Error('Ledger line ' + (i + 1) + ' is corrupt; refusing to continue.'); } // a torn final write is dropped, anything else is fatal
  }
  return out;
}
export function createStore(dir, { signer } = {}) {
  mkdirSync(dir,{recursive:true,mode:0o700});
  const file=join(dir,'ledger.jsonl'), sigFile=join(dir,'signatures.jsonl'), legacy=join(dir,'ledger.json'), legacySig=join(dir,'signatures.json');
  let entries=[], signatures={}, sigKeys={};
  if(existsSync(file)) entries=readLines(file);
  else if(existsSync(legacy)){
    try { entries=JSON.parse(readFileSync(legacy,'utf8')); } catch { throw new Error('Evidence ledger cannot be read; refusing to overwrite it.'); }
    if(!verify(entries)) throw new Error('Evidence ledger integrity check failed.');
    writeFileSync(file,entries.map(e=>JSON.stringify(e)).join('\n')+(entries.length?'\n':''),{mode:0o600}); renameSync(legacy,legacy+'.migrated');
  }
  if(existsSync(sigFile)) for(const {id,sig,keyId} of readLines(sigFile)){signatures[id]=sig;if(keyId)sigKeys[id]=keyId;}
  else if(existsSync(legacySig)){
    try { signatures=JSON.parse(readFileSync(legacySig,'utf8')); } catch { throw new Error('Signature file cannot be read; refusing to overwrite it.'); }
    writeFileSync(sigFile,Object.entries(signatures).map(([id,sig])=>JSON.stringify({id,sig})).join('\n')+'\n',{mode:0o600}); renameSync(legacySig,legacySig+'.migrated');
  }
  if(!verify(entries)) throw new Error('Evidence ledger integrity check failed.');
  const byId=new Map(entries.map(e=>[e.id,e]));
  function append(type,payload){
    const body={id:randomUUID(),timestamp:new Date().toISOString(),type,payload,previousHash:entries.at(-1)?.hash || 'GENESIS'};
    const entry={...body,hash:digest(body)};
    appendFileSync(file,JSON.stringify(entry)+'\n',{mode:0o600});
    entries.push(entry); byId.set(entry.id,entry);
    if(signer){const sig=signer.sign(entry.hash),keyId=signer.keyId;signatures[entry.id]=sig;sigKeys[entry.id]=keyId;appendFileSync(sigFile,JSON.stringify({id:entry.id,sig,keyId})+'\n',{mode:0o600});}
    return entry;
  }
  return {append,all:()=>structuredClone(entries),signatures:()=>({...signatures}),signatureKeys:()=>({...sigKeys}),cases:()=>{const out=[];for(let i=entries.length-1;i>=0;i--){const e=entries[i];if(e.type==='scan')out.push({...e.payload,id:e.id,timestamp:e.timestamp,hash:e.hash});}return out;},get:id=>{const e=byId.get(id);return e&&e.type==='scan'?e:undefined;},verify:()=>verify(entries),size:()=>entries.length};
}
export function digest(value){return createHash('sha256').update(JSON.stringify(value)).digest('hex');}
export function verify(entries){
  if(!Array.isArray(entries)) return false;
  let previous='GENESIS';
  for(const entry of entries){const {hash,...body}=entry;if(body.previousHash!==previous||digest(body)!==hash)return false;previous=hash;}
  return true;
}
