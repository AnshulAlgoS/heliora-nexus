// Independent verifier for an exported evidence bundle:
//   node scripts/verify-bundle.js nexus-evidence.json
// Checks (1) the SHA-256 chain, (2) Ed25519 signatures, (3) that every recorded verdict can be re-derived by replaying the engine.
import {readFileSync} from 'node:fs';
import {verify as chainOk} from '../server/store.js';
import {verifySignature} from '../server/signing.js';
import {replayEntry} from '../server/replay.js';
const file=process.argv[2];if(!file){console.error('Usage: node scripts/verify-bundle.js <nexus-evidence.json>');process.exit(2);}
const b=JSON.parse(readFileSync(file,'utf8'));
const chain=chainOk(b.entries);
let signed=0,unsigned=0,badSig=0;
for(const e of b.entries){const sig=b.signatures?.[e.id];if(!sig){unsigned++;continue;}if(verifySignature((b.signing?.keys||[]).find(k=>k.keyId===(b.signatureKeys?.[e.id]||b.signing?.keyId))?.publicKey||b.signing?.publicKey,e.hash,sig))signed++;else badSig++;}
const replays=(()=>{const pol=Object.fromEntries(b.entries.filter(e=>e.type==='policy').map(e=>[e.payload.bundle.digest,e.payload.bundle]));return b.entries.filter(e=>e.type==='scan').map(e=>replayEntry(e,undefined,d=>pol[d]||null));})();
const count=s=>replays.filter(r=>r.status===s).length;
console.log(`Hash chain:   ${chain?'VALID':'BROKEN'} (${b.entries.length} entries)`);
console.log(`Signatures:   ${signed} valid, ${badSig} invalid, ${unsigned} unsigned (key ${b.signing?.keyId||'n/a'})`);
console.log(`Replay:       ${count('reproduced')} reproduced, ${count('MISMATCH')} mismatched, ${count('engine-changed')} engine-changed, ${count('legacy')} legacy`);
process.exit(chain&&!badSig&&!count('MISMATCH')?0:1);
