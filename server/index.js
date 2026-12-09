import http from 'node:http';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname,extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {analyze,sanitizeUrl,redact,SCENARIOS,ENGINE_VERSION} from '../shared/engine.js';
import {createStore} from './store.js';
import {explain,aiConfig} from './ai.js';
import {loadSigner} from './signing.js';
import {engineHash,verdictDigest,replayEntry} from './replay.js';
import {correlate,campaignFor} from './campaigns.js';
import {createDevices} from './devices.js';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export function createApp({dir=join(ROOT,'data'),port=4381,generate}={}){
  mkdirSync(dir,{recursive:true,mode:0o700});
  const pairFile=join(dir,'pair-token');
  if(!existsSync(pairFile))writeFileSync(pairFile,randomBytes(32).toString('hex'),{mode:0o600});
  const pairToken=readFileSync(pairFile,'utf8').trim(),session=randomBytes(32).toString('hex'),signer=loadSigner(dir),store=createStore(dir,{signer}),devices=createDevices(dir,pairToken);
  let lastExtensionSeen=null, aiBusy=false;
  const rates=new Map();
  const inputSchema=z.object({url:z.string().min(1).max(2048),text:z.string().max(5000).optional(),hiddenText:z.string().max(2000).optional(),lures:z.array(z.enum(['clickfix','tech-support-scam','wallet-drainer'])).max(3).optional(),source:z.enum(['manual','browser']).default('manual'),hadUserInfo:z.boolean().optional(),forms:z.array(z.object({hasPassword:z.boolean().optional(),hasOtp:z.boolean().optional(),hasCard:z.boolean().optional(),action:z.string().max(2048).optional()})).max(20).optional(),permissions:z.array(z.object({kind:z.enum(['camera','microphone','screen']),userGesture:z.boolean()})).max(10).optional()});
  const equal=(a,b)=>typeof a==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
  const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  async function body(req){let bytes=0,chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>32768)throw Object.assign(new Error('Request is too large.'),{status:413});chunks.push(chunk);}try{return JSON.parse(Buffer.concat(chunks).toString());}catch{throw Object.assign(new Error('Send a JSON request.'),{status:400});}}
  const app=http.createServer(async(req,res)=>{
    const expectedHosts=new Set(['127.0.0.1:'+port,'localhost:'+port]);
    const origin=req.headers.origin;
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    if(!expectedHosts.has(req.headers.host))return json(res,403,{error:'Unexpected host.'});
    const path=new URL(req.url,'http://127.0.0.1:'+port).pathname;
    const deviceId=devices.authenticate(String(req.headers.authorization||'').replace(/^Bearer /,'')),bearer=Boolean(deviceId);
    const cookie=(req.headers.cookie || '').split(';').map(s=>s.trim()).includes('nexus_session='+session);
    const sameOrigin=!origin || origin==='http://'+req.headers.host;
    if(path.startsWith('/api/')){
      if(!bearer&&(!cookie||!sameOrigin))return json(res,401,{error:'Open the local workspace or pair the extension.'});
      if(req.method!=='GET'&&!bearer&&origin!=='http://'+req.headers.host)return json(res,403,{error:'Origin check failed.'});
      if(req.method!=='GET'&&!String(req.headers['content-type']||'').startsWith('application/json'))return json(res,415,{error:'Use application/json.'});
      const now=Date.now(),bucket=rates.get(bearer?'device:'+deviceId:'workspace')||[];const recent=bucket.filter(t=>now-t<60000);rates.set(bearer?'device:'+deviceId:'workspace',recent);
      if(req.method==='POST'){if(recent.length>=60)return json(res,429,{error:'Please wait before scanning again.'});recent.push(now);}
    }
    try{
      if(req.method==='GET'&&path==='/api/health'){const {provider,model,ready}=aiConfig();return json(res,200,{status:'ready',engine:'nexus-1.0',ai:{provider,model,ready},lastExtensionSeen,integrity:store.verify(),caseCount:store.cases().length,campaignCount:correlate(store.cases()).length,deviceCount:devices.list().filter(d=>!d.revokedAt).length,ledgerEntries:store.size(),signing:{algorithm:'ed25519',keyId:signer.keyId},engineHash:engineHash()});}
      if(req.method==='GET'&&path==='/api/campaigns')return json(res,200,{campaigns:correlate(store.cases())});
      const replayRoute=path.match(/^\/api\/cases\/([a-f0-9-]+)\/replay$/);
      if(req.method==='GET'&&replayRoute){const entry=store.get(replayRoute[1]);if(!entry)return json(res,404,{error:'Case not found.'});return json(res,200,{replay:replayEntry(entry)});}
      if(req.method==='GET'&&path==='/api/pair'){if(bearer)return json(res,403,{error:'Pairing is available only in the workspace.'});return json(res,200,{token:pairToken,url:'http://127.0.0.1:'+port});}
      if(req.method==='POST'&&path==='/api/heartbeat'){if(!bearer)return json(res,403,{error:'Extension token required.'});lastExtensionSeen=new Date().toISOString();devices.seen(deviceId);return json(res,200,{ok:true});}
      if(path==='/api/devices'||/^\/api\/devices\/[\w-]+\/revoke$/.test(path)){
        if(bearer)return json(res,403,{error:'Device management is available only in the workspace.'});
        if(req.method==='GET'&&path==='/api/devices'){const counts={};for(const c of store.cases())counts[c.deviceId||'primary']=(counts[c.deviceId||'primary']||0)+1;return json(res,200,{devices:devices.list().map(d=>({...d,scans:counts[d.id]||0}))});}
        if(req.method==='POST'&&path==='/api/devices'){const b=await body(req);const d=devices.enroll(b.name);return json(res,201,{device:{id:d.id},token:d.token,note:'Shown once. Paste it into that browser\'s extension popup.'});}
        const rv=path.match(/^\/api\/devices\/([\w-]+)\/revoke$/);if(req.method==='POST'&&rv)return devices.revoke(rv[1])?json(res,200,{ok:true}):json(res,404,{error:'Device not found or already revoked.'});
      }
      if(req.method==='GET'&&path==='/api/cases')return json(res,200,{signedIds:Object.keys(store.signatures()),cases:store.cases(),briefs:store.all().filter(e=>e.type==='brief').map(e=>e.payload)});
      if(req.method==='POST'&&path==='/api/analyze'){
        const raw=await body(req);let input;
        if(raw.scenarioId){const scenario=SCENARIOS.find(s=>s.id===raw.scenarioId);if(!scenario)return json(res,400,{error:'Unknown lab scenario.'});input={...scenario,source:'simulation'};}
        else {input=inputSchema.parse(raw);if(input.source==='browser'&&!bearer)return json(res,403,{error:'Browser telemetry requires an extension token.'});}
        const clean=sanitizeUrl(input.url);input={...input,hadUserInfo:input.hadUserInfo || clean.hadUserInfo,url:clean.url,text:redact(input.text),hiddenText:redact(input.hiddenText)};
        input.forms=input.forms?.map(f=>({...f,action:f.action?sanitizeUrl(new URL(f.action,input.url).href).url:''}));
        const result=analyze(input);
        // Store the exact (already redacted) input so any verdict can be replayed and re-verified later.
        const snapshot={url:input.url,text:input.text,hiddenText:input.hiddenText,lures:input.lures||[],hadUserInfo:Boolean(input.hadUserInfo),forms:input.forms||[],permissions:input.permissions||[]};
        const entry=store.append('scan',{...result,source:input.source,deviceId:bearer?deviceId:'workspace',snapshot,engineHash:engineHash(),verdictDigest:verdictDigest(result)});
        if(bearer){lastExtensionSeen=new Date().toISOString();devices.seen(deviceId);}
        const campaign=campaignFor(correlate(store.cases()),entry.id);
        return json(res,201,{case:{...entry.payload,id:entry.id,timestamp:entry.timestamp,hash:entry.hash},campaign});
      }
      const briefRoute=path.match(/^\/api\/cases\/([a-f0-9-]+)\/brief$/);
      if(req.method==='POST'&&briefRoute){
        const entry=store.get(briefRoute[1]);if(!entry)return json(res,404,{error:'Case not found.'});
        if(aiBusy)return json(res,429,{error:'An AI investigation is already running.'});aiBusy=true;
        try {const ai=await explain(entry.payload,aiConfig(),generate);store.append('brief',{caseId:entry.id,...ai});return json(res,200,{ai});}
        finally{aiBusy=false;}
      }
      if(req.method==='GET'&&path==='/api/evidence/export'){res.setHeader('Content-Disposition','attachment; filename="nexus-evidence.json"');return json(res,200,{format:'heliora-nexus-evidence-v2',exportedAt:new Date().toISOString(),integrity:store.verify(),engineVersion:ENGINE_VERSION,engineHash:engineHash(),signing:{algorithm:'ed25519',keyId:signer.keyId,publicKey:signer.publicKeyPem,note:'Signatures cover each entry hash. The key is held by this workspace; it is not externally anchored.'},signatures:store.signatures(),campaigns:correlate(store.cases()),entries:store.all()});}
      if(path.startsWith('/api/'))return json(res,404,{error:'Endpoint not found.'});
      if(req.method!=='GET')return json(res,405,{error:'Method not allowed.'});
      const files={'/':'web/index.html','/app.js':'web/app.js','/style.css':'web/style.css','/shared/engine.js':'shared/engine.js','/lab':'web/lab.html','/lab.js':'web/lab.js','/favicon.svg':'web/favicon.svg','/extension.zip':'dist/heliora-nexus-extension.zip'};
      const file=files[path];if(!file || !existsSync(join(ROOT,file)))return json(res,404,{error:'File not found. Run npm run build for the extension download.'});
      if(path==='/')res.setHeader('Set-Cookie','nexus_session='+session+'; HttpOnly; SameSite=Strict; Path=/');
      const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.zip':'application/zip'};
      res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(readFileSync(join(ROOT,file)));
    }catch(error){const status=error instanceof z.ZodError?400:error.status||500;json(res,status,{error:status===500?'The operation failed. No AI verdict was substituted.':error.message});}
  });
  return {app,store,pairToken};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||4381);if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid PORT');
  const {app}=createApp({port});app.listen(port,'127.0.0.1',()=>console.log('HelioRa Nexus → http://127.0.0.1:'+port));
}
