import {defineLayoutSlot,fillLayoutSlot,addSlideNumber} from '/Users/anshulsaxena/.codex/plugins/cache/openai-primary-runtime/presentations/26.1205.10035/skills/presentations/container_tools/native_layout_slots.mjs';
import {makeSpeakerNotesParagraphs} from '/Users/anshulsaxena/.codex/plugins/cache/openai-primary-runtime/presentations/26.1205.10035/skills/presentations/container_tools/artifact_tool_utils.mjs';
const C={paper:'#F0ECE2',ink:'#3D3D65',muted:'#525579',lime:'#A8BEDD',line:'#D7D5CE',dark:'#333333',gray:'#D6D7EC',white:'#FFFFFF',lav:'#CFD0E9',coral:'#EDB49F'};
const FONT='Arial';
const DISPLAY='Arial Black';
const ROOT='/Users/anshulsaxena/Documents/ChatGPT/Avanya/heliora-nexus';
const SOURCE='https://github.com/AnshulAlgoS/HelioRa';
const MODEL='https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b';
const NOLINE={style:'solid',fill:'none',width:0};
function shape(s,x,y,w,h,fill=C.paper,line='none',radius=0,name='Editable shape',geometry='rect'){
 return s.shapes.add({name,geometry,position:{left:x,top:y,width:w,height:h},fill,line:line==='none'?NOLINE:{style:'solid',fill:line,width:1.5},...(radius&&['rect','textbox','roundRect'].includes(geometry)?{borderRadius:radius}:{})});
}
function text(s,t,x,y,w,h,size=18,color=C.ink,bold=false,name='Body',align='left'){
 const a=shape(s,x,y,w,h,'none','none',0,name,'textbox');a.text=t;a.text.style={typeface:name==='Title'||name==='Panel heading'?DISPLAY:FONT,fontSize:size+'pt',color,bold,alignment:align,verticalAlignment:'top',insets:0,autoFit:'none',wrap:'square'};return a;
}
function line(s,x,y,w,h=0,color=C.line,width=1){return s.shapes.add({geometry:'line',name:'Editable line',position:{left:x,top:y,width:w,height:h},fill:'none',line:{style:'solid',fill:color,width}});}
function connect(s,a,b,from='right',to='left',color=C.ink){const edge=s.shapes.connect(a,b,{kind:'elbow',fromSide:from,toSide:to,line:{style:'solid',fill:color,width:2},tail:{type:'triangle',width:'sm',length:'sm'}});edge.bringToFront();return edge;}
function node(s,title,body,x,y,w,h,fill=C.paper,color=C.ink){const a=shape(s,x,y,w,h,fill,color,10,'Diagram node');text(s,title,x+17,y+16,w-34,37,15,color,true,'Panel heading');if(body)text(s,body,x+17,y+58,w-34,h-64,13.5,color);return a;}
function notes(s,cue,sources=[SOURCE]){s.speakerNotes.text=makeSpeakerNotesParagraphs({cues:[cue],sources});}
function bulletBlock(s,title,body,x,y,w,accent=C.lime){shape(s,x+10,y+44,w-10,125,C.muted);shape(s,x,y+54,w-10,125,accent);text(s,title,x+14,y,w-28,45,22,C.ink,true,'Panel heading');text(s,body,x+16,y+72,w-50,99,17,C.ink);}
function shot(s,file,x,y,w,h,alt){s.images.add({path:ROOT+'/artifacts/screenshots/'+file,position:{left:x,top:y,width:w,height:h},fit:'contain',alt});}
const TOPICS={'Risk appears inside a convincing browser page':'Problem Statement','Pause risky sign-ins before credentials leave':'Proposed Solution','One extension, one investigation workspace':'Product Experience','Start with campus users and small teams':'Product-Market Fit','Local protection, optional cloud reasoning':'System Architecture','A suspicious form becomes an inspectable case':'Design Flow','Nemotron explains evidence without changing the score':'AI Engine','Design patterns keep responsibilities explicit':'Design Patterns','The guard makes a risky action visible':'Credential Guard','Keep sensitive data outside the analysis pipeline':'Tech Stack','Scale by keeping enforcement inside the browser':'Security & Scalability','Test the protection before claiming accuracy':'Implementation Plan','Every observation has an inspectable record':'Evidence Vault','A focused browser defense proposal':'Why HelioRa?','HelioRa':'Team AtenRise'};
function ring(s,x,y,size=88){shape(s,x+5,y+6,size,size,'#111111','none',0,'Cyber radar shadow','ellipse');shape(s,x,y,size,size,C.lav,'#111111',0,'Cyber radar sticker','ellipse');shape(s,x+size*.18,y+size*.18,size*.64,size*.64,'none',C.ink,0,'Cyber radar inner circle','ellipse');line(s,x+size*.5,y+9,0,size-18,C.ink,2);line(s,x+9,y+size*.5,size-18,0,C.ink,2);line(s,x+size*.5,y+size*.5,size*.3,size*.22,C.ink,4);shape(s,x+size*.68,y+size*.67,9,9,C.white,'#111111',0,'Cyber radar signal','ellipse');}
function burst(s,x,y,size=110){shape(s,x+6,y+7,size,size,'#111111','none',0,'Cyber shield shadow','pentagon').position={left:x+6,top:y+7,width:size,height:size,rotation:180};shape(s,x,y,size,size,C.lime,'#111111',0,'Cyber shield sticker','pentagon').position={left:x,top:y,width:size,height:size,rotation:180};shape(s,x+size*.4,y+size*.32,size*.2,size*.2,C.ink,'none',0,'Cyber shield keyhole','ellipse');shape(s,x+size*.46,y+size*.48,size*.08,size*.2,C.ink,'none',0,'Cyber shield keyhole stem');}
function cross(s,x,y,size=100){shape(s,x+size*.23,y,size*.55,size*.68,C.ink,'#111111',0,'Cyber lock shackle','ellipse');shape(s,x+size*.34,y+size*.1,size*.33,size*.48,C.paper,'#111111',0,'Cyber lock opening','ellipse');shape(s,x+size*.06+6,y+size*.38+7,size*.9,size*.66,'#111111','none',8,'Cyber lock shadow');shape(s,x+size*.06,y+size*.38,size*.9,size*.66,C.lime,'#111111',8,'Cyber lock body');shape(s,x+size*.43,y+size*.58,size*.16,size*.16,C.ink,'none',0,'Cyber keyhole','ellipse');shape(s,x+size*.475,y+size*.69,size*.07,size*.16,C.ink,'none',0,'Cyber keyhole stem');}
function slide(p,input,title,subtitle='',dark=false){
 const s=p.slides.add({width:1280,height:720,layoutId:dark?input.darkId:input.lightId});s.background.fill=dark?C.dark:C.paper;
 const ly=p.layouts.getById(dark?input.darkId:input.lightId);
 fillLayoutSlot(s,ly.placeholders.items.find(a=>a.placeholderIndex===0),TOPICS[title]||title);
 if(subtitle)fillLayoutSlot(s,ly.placeholders.items.find(a=>a.placeholderIndex===1),subtitle);
 if(p.slides.items.length%3===0)ring(s,30,176,65);else if(p.slides.items.length%3===1)burst(s,1112,560,91);else cross(s,1131,558,75);
 return s;
}
function footerMaster(p,name,dark=false){
 const master=p.masters.add(name);const col=dark?C.paper:C.ink;
 for(let x=0;x<=1280;x+=74)line(master,x,0,0,720,C.line,2.5);
 for(let y=24;y<=720;y+=74)line(master,0,y,1280,0,C.line,2.5);
 shape(master,1070,49,150,49,C.dark,'none',24,'Page capsule');text(master,'Page',1090,58,90,34,20,C.white,true,'Page label');shape(master,1175,43,63,63,C.ink,'none',0,'Page number disk','ellipse');
 addSlideNumber(master,{position:{left:1181,top:56,width:50,height:37},style:{typeface:DISPLAY,fontSize:'24pt',bold:true,color:C.white,insets:0,alignment:'center'}});
 return master;
}
export async function cover({presentation:p}){
 const master=footerMaster(p,'AtenRise light');const dm=footerMaster(p,'AtenRise dark',true);
 const layouts=[];
 for(const [name,parent,dark] of [['AtenRise Light',master,false],['AtenRise Dark',dm,true]]){
  const l=p.layouts.add(name);l.setParentLayoutId(parent.id);
  defineLayoutSlot(l,{name:'Title',type:'title',index:0,position:{left:38,top:26,width:1000,height:111},style:{typeface:DISPLAY,fontSize:'52pt',bold:true,color:dark?C.paper:C.ink,insets:0}});
  defineLayoutSlot(l,{name:'Subtitle',type:'subtitle',index:1,position:{left:44,top:151,width:1135,height:58},style:{typeface:FONT,fontSize:'17pt',color:dark?C.paper:C.muted,insets:0}});layouts.push(l.id);
 }
 const s=p.slides.add({width:1280,height:720});s.background.fill=C.paper;
 for(let x=0;x<=1280;x+=74)line(s,x,0,0,720,C.line,3);
 for(let y=24;y<=720;y+=74)line(s,0,y,1280,0,C.line,3);
 text(s,'Team AtenRise',72,58,500,44,23,C.ink,true,'Team name');
 shape(s,1070,49,150,49,C.dark,'none',24);text(s,'Page',1090,58,90,34,20,C.white,true);shape(s,1175,43,63,63,C.ink,'none',0,'Page number disk','ellipse');text(s,'01',1180,55,52,37,24,C.white,true,'Page numeral','center');
 ring(s,27,135,94);
 text(s,'HELIORA',74,165,1130,210,150,C.ink,true,'Title');
 text(s,'AI-Powered Browser Security & Threat Intelligence',219,387,980,50,23,C.ink,false,'Subtitle');
 const banner=shape(s,232,485,826,91,C.dark,'none',45,'Track banner');banner.position={left:232,top:485,width:826,height:91,rotation:-5};banner.text='Hackathon Theme: Cybersecurity';banner.text.style={typeface:FONT,fontSize:'29pt',color:C.white,alignment:'center',verticalAlignment:'middle',insets:8};
 cross(s,1091,339,112);
 text(s,'An AI security companion for risky browser interactions',100,643,1115,51,21,C.ink,false,'Cover statement');
 notes(s,'Open with the moment a user submits credentials on a convincing page. Introduce HelioRa as a browser extension with a local companion workspace. The NVIDIA model is a remote API service. This deck presents the proposed product and the current implementation, without claiming measured detection accuracy.',[SOURCE,MODEL]);
 return {lightId:layouts[0],darkId:layouts[1]};
}
export async function batch1({presentation:p,input:i}){
 let s=slide(p,i,'Risk appears inside a convincing browser page','Problem statement: users need context at the moment a page asks for trust');
 bulletBlock(s,'Credential collection','A familiar logo can hide an unfamiliar domain or a form that sends credentials elsewhere.',60,230,548);
 bulletBlock(s,'Permission pressure','Camera and microphone requests often arrive with little explanation of the page’s intent.',60,431,548,C.lav);
 shape(s,700,225,520,360,C.dark,'none',15);text(s,'THE MOMENT THAT MATTERS',729,252,450,32,12,C.lime,true,'Panel heading');
 text(s,'“Verify your account”',729,316,435,68,28,C.paper,true,'Problem example');
 text(s,'Recognizable branding\nUnfamiliar destination\nA password or OTP request',729,407,430,145,20,C.paper);
 text(s,'A persuasive page can make a risky action feel routine',701,608,520,40,15,C.muted);
 notes(s,'Explain these as threat scenarios rather than prevalence statistics. The focus is credential-form destinations, domain identity and permission intent. Cross-origin authentication can be legitimate, so the user needs evidence rather than an absolute accusation.');
 s=slide(p,i,'Pause risky sign-ins before credentials leave','Proposed solution: connect local detection to a clear explanation and an inspectable record');
 const labels=[['Observe','Inspect the URL, form destination and permission requests.'],['Pause','Interrupt a risky credential-form submission.'],['Explain','Ask Nemotron to explain the recorded findings.'],['Record','Keep the case and AI brief in a linked evidence ledger.']];
 const nodes=labels.map(([t,b],n)=>node(s,t,b,60+n*296,246,270,229,n===1?C.lime:n===2?C.lav:C.white));
 for(let n=0;n<3;n++)connect(s,nodes[n],nodes[n+1]);
 text(s,'The user can leave the page or explicitly continue once',62,531,1140,53,24,C.ink,true,'Panel heading');
 text(s,'Native browser permissions stay with Chrome. HelioRa adds context and a guard around supported form submissions.',62,600,1110,45,16.5,C.muted);
 notes(s,'Walk through the four operations. Local rules determine the risk score. The model explains the evidence and supplies defensive next steps. The current form guard is best effort and does not cover every JavaScript exfiltration method.');
 s=slide(p,i,'One extension, one investigation workspace','Current project screens from the local HelioRa Nexus implementation');
 shot(s,'dashboard.png',58,215,860,410,'Actual HelioRa local investigation dashboard with labelled lab data');
 shape(s,954,220,266,336,C.dark,'none',13);text(s,'IN THE BROWSER',975,245,226,28,11,C.lime,true,'Panel heading');
 text(s,'Page monitoring\nCredential guard\nRisk badge\nPairing controls',975,298,220,189,22,C.paper);
 text(s,'Local engine remains available when the AI service is unavailable',955,585,260,60,15,C.muted);
 notes(s,'This screenshot comes from the running project, not an image-generation tool. Lab cases are explicitly synthetic. The dashboard is a local companion, not a public deployment. Explain the browser extension and dashboard as two parts of the same product.');
}
export async function batch2({presentation:p,input:i}){
 let s=slide(p,i,'Start with campus users and small teams','Product-market fit: a focused pilot before a wider rollout');
 bulletBlock(s,'Initial users','Students, early-career professionals and small-team staff who handle sign-ins and unfamiliar links.',60,231,530);
 bulletBlock(s,'Pilot partners','College IT cells and small organizations that need explainable incident context without a full security operations center.',60,432,530,C.lav);
 shape(s,680,222,540,409,C.dark,'none',12);text(s,'VALUE AND BUSINESS HYPOTHESIS',710,252,475,31,12,C.lime,true,'Panel heading');
 text(s,'Free personal protection',710,309,475,42,24,C.paper,true,'Panel heading');text(s,'Local checks, credential guard and individual investigations.',710,362,466,68,18,C.paper);
 text(s,'Managed team workspace',710,461,475,40,24,C.paper,true,'Panel heading');text(s,'Potential paid tier for policy administration, access control and incident review.',710,512,465,82,18,C.paper);
 notes(s,'Product-market fit and monetization are hypotheses. Do not claim customers, revenue or a validated market size. Proposed discovery: interview college IT staff and small-team administrators, then measure warning comprehension and repeated use. Team management is a future product phase.');
 s=slide(p,i,'Local protection, optional cloud reasoning','System architecture: browser enforcement stays local while AI requests cross a defined boundary');
 const ext=shape(s,60,222,465,370,'#E2E8DA',C.line,12);text(s,'USER’S BROWSER',82,240,410,30,13,C.ink,true,'Panel heading');
 const content=node(s,'Content script','URL and form structure\nPermission intent',84,294,211,146,C.white);
 const rules=node(s,'Rule engine','Evidence and score\nCredential guard',319,294,184,146,C.lime);
 connect(s,content,rules);
 const worker=node(s,'Service worker','Pairing token and local telemetry',84,476,419,87,C.white);connect(s,rules,worker,'bottom','right');
 const api=node(s,'Local API','127.0.0.1\nValidated requests',580,294,241,146,C.dark,C.paper);
 const vault=node(s,'Evidence ledger','Hash-linked local records',580,476,241,110,C.white);connect(s,worker,api);connect(s,api,vault,'bottom','top');
 const ai=node(s,'NVIDIA NIM','Nemotron 3.5 Super VL\nEvidence explanation',896,294,325,146,C.lav);connect(s,api,ai);
 text(s,'REMOTE AI SERVICE',902,244,313,28,12,C.muted,true,'Panel heading');
 text(s,'Hostname + structured findings only',870,467,350,67,17,C.ink,true,'Panel heading');
 text(s,'No public deployment required for the local prototype',60,618,1130,32,16.5,C.muted);
 notes(s,'Trace three trust boundaries: page to extension, extension to localhost API, and server to NVIDIA. Keys remain on the server. The extension requires host access for its browser role and a separate pairing token to write browser telemetry. Production managed hosting would require a separate authentication and tenancy design.',[SOURCE,MODEL,'Current implementation: shared/engine.js, extension/worker.js, server/index.js, server/ai.js']);
 s=slide(p,i,'A suspicious form becomes an inspectable case','Design flow: local rules protect the interaction before the optional AI brief');
 const a=node(s,'User opens page','Content script collects structural signals',60,231,300,125,C.white);
 const b=node(s,'Evaluate evidence','Compute score and inspect form destination',490,231,300,125,C.lime);
 const c=node(s,'Risky submission?','Pause supported credential forms',920,231,300,125,C.coral);
 connect(s,a,b);connect(s,b,c);
 const d=node(s,'User chooses','Leave the page or continue once',920,462,300,130,C.white);
 const e=node(s,'Record case','Save findings in the local ledger',490,462,300,130,C.white);
 const f=node(s,'Generate brief','Nemotron explains the saved evidence',60,462,300,130,C.lav);
 connect(s,c,d,'bottom','top');connect(s,d,e,'left','right');connect(s,e,f,'left','right');
 text(s,'The cloud request follows the saved case and a deliberate user action',60,620,1140,34,16.5,C.muted);
 notes(s,'The flow reads left to right across the top, then returns across the bottom. A normal case still produces an observation. The AI request is user initiated, and it cannot change the deterministic rule verdict. The user can explicitly continue once after a guard warning.');
}
export async function batch3({presentation:p,input:i}){
 let s=slide(p,i,'Nemotron explains evidence without changing the score','Technical approach: constrain the model to observations the product can inspect');
 shape(s,60,222,1160,78,C.dark,'none',7);text(s,'NVIDIA NIM',83,245,214,32,17,C.lime,true,'Panel heading');text(s,'nvidia/nemotron-3.5-super-vl-120b-a12b',314,247,875,33,19,C.paper,false,'Selected AI model');
 const input=node(s,'1. Minimize input','Hostname, rule IDs, findings and analysis scope',60,354,335,177,C.white);
 const model=node(s,'2. Explain findings','A concise summary and defensive next steps',472,354,335,177,C.lav);
 const output=node(s,'3. Validate output','Check JSON structure and evidence references',885,354,335,177,C.lime);connect(s,input,model);connect(s,model,output);
 text(s,'Current AI input is structured text. Screenshot reasoning is a potential later extension.',60,581,1140,53,17,C.muted);
 notes(s,'Use the exact user-selected model ID. This model supports multimodal inputs, but the current implementation sends text findings only. Do not present screenshot reasoning as implemented. The output validator rejects unknown evidence IDs and invalid JSON. The cloud model is an explanation layer, not a calibrated phishing classifier.',[MODEL,'Current implementation: server/ai.js']);
 s=slide(p,i,'Design patterns keep responsibilities explicit','System design and justification');
 const values=[['Pattern','Where it applies','Why it helps'],['Observer','Page changes and permission events','Update observations when page behavior changes'],['Strategy','Separate rule checks and score weights','Extend detection without rewriting the UI'],['Adapter','NVIDIA through the AI SDK provider','Keep model access outside browser code'],['Repository','Local evidence-store interface','Separate persistence from request handling'],['Layered design','Extension, API and analyst module','Keep enforcement independent of AI availability']];
 const table=s.tables.add({rows:6,columns:3,left:60,top:227,width:1160,height:363,columnWidths:[205,450,505],values});
 table.borders.assign({style:'solid',fill:C.line,width:1});
 for(let r=0;r<6;r++)for(let c=0;c<3;c++){const cell=table.getCell(r,c);cell.fill=r===0?C.dark:r%2?C.white:'#E8ECE3';cell.text.style={typeface:FONT,fontSize:r===0?'17pt':'15.5pt',bold:r===0||c===0,color:r===0?C.paper:C.ink,insets:12,verticalAlignment:'middle'};}
 text(s,'These patterns describe the proposed architecture and implementation boundaries',60,619,1140,32,16,C.muted);
 notes(s,'Use Strategy as the rule-set organization, rather than claiming a class hierarchy that does not exist. Explain the Repository boundary through createStore and the provider adapter through the AI SDK compatible client. Pattern labels should explain a design decision rather than serve as a feature list.');
 s=slide(p,i,'The guard makes a risky action visible','Current project image: synthetic cross-origin credential form');
 shot(s,'credential-guard.png',60,209,1160,420,'Real screenshot of HelioRa credential guard in the controlled local attack lab');
 notes(s,'This is a real screenshot from the running browser extension on the local controlled test page. The lab uses synthetic input and a .test destination. The page also has a backup Content Security Policy so it cannot submit data externally. This is a software integration demonstration, not evidence of general detection accuracy.');
}
export async function batch4({presentation:p,input:i}){
 let s=slide(p,i,'Keep sensitive data outside the analysis pipeline','Technology stack and security controls');
 const items=[['Browser','Chrome Manifest V3\nJavaScript content scripts\nLocal deterministic engine'],['Application','Node.js HTTP API\nJavaScript workspace\nZod input validation'],['AI and evidence','Vercel AI SDK\nNVIDIA NIM\nSHA-256 linked local records']];
 items.forEach(([title,body],n)=>{text(s,title,60+n*402,226,355,45,24,C.ink,true,'Panel heading');line(s,60+n*402,282,355);text(s,body,60+n*402,308,355,160,20,C.muted);});
 shape(s,60,507,1160,117,C.dark,'none',8);text(s,'Security controls',83,531,300,41,21,C.lime,true,'Panel heading');text(s,'Local pairing, origin checks and request limits\nServer-side model key, URL redaction and bounded AI output',410,530,775,77,18,C.paper);
 notes(s,'The current app uses native JavaScript and a Node HTTP server, not React or FastAPI. Avoid copying the technology stack from the healthcare reference. Hash linking detects modification relative to the chain but does not provide external anchoring. The local prototype is not a multi-tenant enterprise deployment.');
 s=slide(p,i,'Scale by keeping enforcement inside the browser','Scalability strategy: local decisions avoid a cloud dependency on every page action');
 bulletBlock(s,'Prototype deployment','One user runs the local workspace and pairs the Chrome extension. Rule checks run independently of the AI endpoint.',60,230,550);
 bulletBlock(s,'Managed deployment path','Add authenticated organization workspaces, retention policies and a durable event database before team rollout.',60,438,550,C.lav);
 shape(s,700,226,520,400,C.dark,'none',12);text(s,'CAPACITY AND FAILURE HANDLING',730,255,455,35,12,C.lime,true,'Panel heading');
 text(s,'Local rules remain available',730,315,450,43,23,C.paper,true,'Panel heading');text(s,'AI runs on demand with a timeout and concurrency limit.',730,370,447,65,18,C.paper);
 text(s,'Measure before expanding',730,473,450,44,23,C.paper,true,'Panel heading');text(s,'Benchmark page overhead, false positives and analyst latency.',730,528,447,65,18,C.paper);
 notes(s,'Separate implemented local controls from the proposed managed service. The prototype serializes AI requests and rate limits analysis writes. Horizontal scale, tenant isolation, queues and a managed database are future work, not achieved capabilities.');
 s=slide(p,i,'Test the protection before claiming accuracy','Implementation strategy and evaluation plan');
 const stages=[['01','Build the local loop','Extension, rule engine and workspace'],['02','Verify supported flows','Credential guard, pairing and evidence export'],['03','Evaluate on unseen cases','Benign SSO, lookalikes and permission prompts'],['04','Run a focused pilot','Warning comprehension and repeated use']];
 stages.forEach(([num,title,body],n)=>{const y=226+n*97;text(s,num,60,y,95,58,34,n===0?C.ink:C.muted,true,'Phase number');text(s,title,176,y+2,590,41,23,C.ink,true,'Panel heading');text(s,body,176,y+47,660,34,16.5,C.muted);line(s,176,y+83,1025);});
 text(s,'Measures',960,230,235,38,19,C.ink,true,'Panel heading');text(s,'False-positive rate\nPrecision and recall\nLocal rule latency\nAI response time',960,295,240,205,17,C.muted);
 notes(s,'Do not claim benchmark percentages before evaluating a labelled held-out set. The implementation strategy prioritizes a complete user story, then evaluation and pilot learning. Round 2 evidence should include tests, reproducible lab scenarios and a demonstration video.');
}
export async function batch5({presentation:p,input:i}){
 let s=slide(p,i,'Every observation has an inspectable record','Current project image: local evidence vault and verification');
 shot(s,'evidence.png',60,215,1160,410,'Real HelioRa evidence vault screen showing local investigation records');
 notes(s,'Explain the ledger as a local chain of recorded scan and AI-brief entries. The user can export the JSON bundle and verify hashes. A person with full filesystem control can rewrite an unanchored chain, so avoid tamper-proof or forensic certification claims.');
 s=slide(p,i,'A focused browser defense proposal','Innovation and submission fit');
 bulletBlock(s,'Context at the risky moment','Connect domain identity and form behavior to a visible user decision, supported by an AI explanation.',60,228,560);
 bulletBlock(s,'Evidence the user can inspect','Keep rule findings and analyst explanations together, with explicit scope and labelled simulations.',60,430,560,C.lav);
 shape(s,710,229,510,391,C.dark,'none',12);text(s,'TRACK ALIGNMENT',738,258,450,35,12,C.lime,true,'Panel heading');text(s,'ActTrident',738,318,450,45,26,C.paper,true,'Panel heading');text(s,'AI-Powered Cybersecurity\nOpen Innovation is an alternative',738,375,450,78,18,C.paper);text(s,'Hackrush 2026',738,486,450,45,26,C.paper,true,'Panel heading');text(s,'Cyber Security & Digital Safety',738,543,450,45,18,C.paper);
 notes(s,'The same core project aligns technically with the cybersecurity tracks in both events. Publicly visible rules do not explicitly settle cross-submission of the same original project. Disclose reused HelioRa source and the new work accurately. Do not label this browser defense project as Secure SDLC without development-lifecycle features.',[SOURCE,'https://unstop.com/hackathons/acttrident-ai-hackathon-2026-trident-shield-2026-acttrident-1830923','https://unstop.com/hackathons/hackrush-2026-igdtuw-delhi-1799179']);
 s=slide(p,i,'HelioRa','AI-powered browser defense by AtenRise',true);
 text(s,'Make the risky\nmoment understandable',60,239,1080,201,57,C.paper,true,'Closing statement');
 shape(s,60,499,1160,91,C.lime,'none',6);text(s,'CHROME EXTENSION',83,529,404,39,22,C.ink,true,'Panel heading');text(s,'LOCAL INVESTIGATION WORKSPACE',524,532,660,39,18,C.ink,true,'Panel heading');
 text(s,'Built on Anshul Saxena’s HelioRa source under the MIT license',60,622,1120,31,14,'#B3C6B1');
 notes(s,'Close by returning to the original problem: a convincing browser page asks for trust. AtenRise proposes a clear interruption, an explanation and a record. Acknowledge the original HelioRa source and identify new implementation work accurately.');
 return {slides:p.slides.items.length};
}

export async function refreshGraphics({presentation:p}){
 const data=await p.inspect({select:'$.slides[*]',include:['id','elements.id','elements.name','elements.kind','elements.text']});
 for(let n=0;n<data.records.length;n++){
  const record=data.records[n],s=p.slides.getItem(n);
  const old=(record.elements||[]).filter(e=>/^(Ring shadow|Editable ring sticker|Cross shadow|Editable cross sticker|Starburst shadow|Editable starburst sticker)$/.test(e.name||''));
  for(const e of old)p.delete(e.id);
  if(old.length){if(n===0){ring(s,27,135,94);cross(s,1091,339,112);}else if((n+1)%3===0)ring(s,30,176,65);else if((n+1)%3===1)burst(s,1112,560,91);else cross(s,1131,558,75);}
 }
 // Product images deliberately show the original HelioRa extension UI.
 const product=p.slides.getItem(3);
 const prodRecord=data.records[3];
 for(const e of (prodRecord.elements||[]))if(e.kind==='image')p.delete(e.id);
 shot(product,'original-heliora.png',72,216,378,425,'Original HelioRa browser extension interface');
 shot(product,'original-settings.png',482,216,378,425,'Original HelioRa configuration interface');
 for(const e of(prodRecord.elements||[]))if(e.name==='Subtitle')p.resolve(e.id).text='Original HelioRa interface retained for the upgraded browser extension';
 return {count:p.slides.items.length};
}

export async function repairFinal({presentation:p}){
 let info=await p.inspect({select:'$.slides[*]',include:['id','elements.id','elements.name','elements.kind','elements.text','elements.position']});
 for(let n=1;n<info.records.length;n++){
  const s=p.slides.getItem(n),rec=info.records[n];
  for(const e of rec.elements||[])if((e.name||'').startsWith('Cyber '))p.delete(e.id);
  if(n%3===0)ring(s,15,165,55);else if(n%3===1)cross(s,1190,640,48);else burst(s,1190,638,48);
  // Prevent wide display labels from wrapping into a node's body.
  for(const e of rec.elements||[])if(e.name==='Panel heading'&&e.position?.height===37&&e.position?.width<400)p.resolve(e.id).text.fontSize=20;
 }
 const product=p.slides.getItem(3),pr=info.records[3];
 for(const e of pr.elements||[])if(e.kind==='image')p.delete(e.id);
 shot(product,'original-heliora.png',80,216,368,424,'Real original HelioRa security panel on the local test page');
 shot(product,'original-settings.png',480,216,405,424,'Real original HelioRa configuration controls');
 for(const e of pr.elements||[]){
  if(e.text==='Page monitoring\nCredential guard\nRisk badge\nPairing controls')p.resolve(e.id).text='Threat timeline\nPrivacy controls\nDomain firewall\nTracker blocking';
  if(e.text==='Local engine remains available when the AI service is unavailable')p.delete(e.id);
 }
 notes(product,'These are actual screenshots of the original black-and-yellow HelioRa UI. The page under analysis is a controlled local HTTP fixture. The original interface remains the visual base for the upgrade. New backend and evidence features are described separately as the upgraded architecture.');
 const timeline=p.slides.getItem(9),tr=info.records[9];
 for(const e of tr.elements||[]){if(e.kind==='image')p.delete(e.id);if(e.name==='Title')p.resolve(e.id).text='Threat Timeline';if(e.name==='Subtitle')p.resolve(e.id).text='Original HelioRa interface showing observations from a controlled local test';}
 shot(timeline,'original-timeline.png',75,255,590,280,'Actual HelioRa threat timeline from the local lab page');
 shape(timeline,726,230,480,371,C.dark,'none',16);
 text(timeline,'WHY THE PAGE WAS FLAGGED',752,260,426,58,17,C.lime,true,'Panel heading');
 text(timeline,'Local test destination\nUnencrypted HTTP\nRecorded risk assessment',752,350,418,170,23,C.paper);
 notes(timeline,'This image comes from the original extension running against a local HTTP lab fixture. It shows observed rule output and event timestamps. It does not demonstrate clinical, statistical or calibrated threat-detection accuracy.');
 const scale=info.records[11];
 for(const e of scale.elements||[]){if(e.name==='Title')p.resolve(e.id).text='Security & Scale';if(e.text==='Local rules remain available')p.resolve(e.id).text='Local checks stay active';}
 const ev=p.slides.getItem(13),er=info.records[13];
 for(const e of er.elements||[]){if(e.kind==='image')p.delete(e.id);if(e.name==='Subtitle')p.resolve(e.id).text='Evidence workflow for the upgraded extension and local companion service';}
 const a=node(ev,'Capture case','URL identity, rule findings and observation scope',60,267,335,185,C.white);
 const b=node(ev,'Attach AI brief','Validated explanation with references to rule IDs',472,267,335,185,C.lav);
 const c=node(ev,'Export evidence','Hash-linked entries in an inspectable JSON bundle',885,267,335,185,C.lime);connect(ev,a,b);connect(ev,b,c);
 text(ev,'Each entry links to the previous hash',61,514,1110,51,26,C.ink,true,'Panel heading');
 text(ev,'The local chain supports integrity checks. External anchoring and organization controls belong to a later rollout.',61,583,1090,66,17,C.muted);
 notes(ev,'This is an editable architecture diagram rather than a screenshot of the experimental dashboard. The local ledger implementation supports hash linking, export and verification. It is not externally anchored and should not be described as tamper-proof.');
 const end=p.slides.getItem(15),en=info.records[15];end.background.fill=C.paper;
 for(const e of en.elements||[])if(e.kind==='textbox'||e.text){const a=p.resolve(e.id);if(e.name==='Title'||e.name==='Subtitle'||e.name==='Closing statement')a.text.color=C.ink;if(e.text?.startsWith('Built on'))a.text.color=C.muted;}
 return {slides:p.slides.items.length,updatedScreens:[4,10,14]};
}

function desktop(s,x,y,w,h){
 shape(s,x+8,y+8,w,h-32,'#111111','none',14,'Desktop shadow');shape(s,x,y,w,h-32,C.ink,'#111111',14,'Editable desktop monitor');
 shape(s,x+13,y+13,w-26,h-66,C.white,'none',6,'Browser window');shape(s,x+13,y+13,w-26,40,'#D4D4E9','none',6,'Browser toolbar');
 for(let n=0;n<3;n++)shape(s,x+28+n*15,y+28,7,7,['#F0AC9B','#D7C085','#91AA94'][n],'none',0,'Window control','ellipse');
 shape(s,x+95,y+23,w-170,22,C.white,'none',7,'Address bar');text(s,'127.0.0.1  /  controlled test',x+106,y+27,w-190,18,9,C.ink);
 shape(s,x+w-59,y+24,20,20,'#FDB813',C.ink,4,'Extension toolbar button');text(s,'H',x+w-55,y+26,14,17,9,'#111111',true);
 text(s,'HelioRa in your browser',x+35,y+85,w-240,66,21,C.ink,true,'Panel heading');text(s,'Browse normally.\nOpen the toolbar panel\nto inspect page risk.',x+35,y+167,w-244,127,15,C.muted);
 shot(s,'original-heliora.png',x+w-231,y+57,210,h-113,'Real original HelioRa popup inside an editable desktop illustration');
 shape(s,x+w*.42,y+h-32,w*.16,28,C.ink);shape(s,x+w*.30,y+h-7,w*.4,12,C.ink,'none',6,'Monitor stand');
}
export async function compactEight({presentation:p}){
 const inspected=await p.inspect({select:'$.slides[*]',include:['id','elements.id','elements.kind','elements.name','elements.text','elements.position']});
 const keep=[0,1,4,7,5,6,8,10];const records=keep.map(n=>inspected.records[n]);
 const ids=records.map(r=>r.id);for(const r of inspected.records)if(!ids.includes(r.id))p.delete(r.id);p.slides.reorder(ids);
 // Delete stray old check strokes and decorative stickers before adding new motifs.
 for(let n=1;n<records.length;n++)for(const e of records[n].elements||[])if((e.name||'').startsWith('Cyber ')||e.name==='Editable line')p.delete(e.id);
 function clearBody(n,title,sub){const s=p.slides.getItem(n);for(const e of records[n].elements||[]){if(e.name==='Title')p.resolve(e.id).text=title;else if(e.name==='Subtitle')p.resolve(e.id).text=sub;else if(!((e.name||'').startsWith('Cyber ')||e.name==='Editable line'))p.delete(e.id);}return s;}
 let s=clearBody(1,'Problem & Solution','Explain risky browser interactions before the user shares credentials');
 text(s,'The problem',59,226,625,47,27,C.ink,true,'Panel heading');
 text(s,'Convincing login pages can hide a different domain, a cross-origin form or intrusive permission requests.',60,289,611,92,20,C.ink);
 shape(s,65,410,620,198,C.muted);shape(s,52,423,620,198,C.lav);
 text(s,'HelioRa’s response',73,446,568,41,24,C.ink,true,'Panel heading');
 text(s,'Inspect page signals locally. Pause supported risky submissions. Use Nemotron to explain findings and retain a clear record.',73,505,565,100,19,C.ink);
 desktop(s,731,222,487,402);ring(s,19,182,55);
 const link=text(s,'Existing prototype: github.com/AnshulAlgoS/HelioRa',61,654,1080,30,14,C.ink,true,'Prototype source link');link.hyperlink={uri:SOURCE,isExternal:true};
 notes(s,'The desktop is an editable illustration containing a real screenshot of the unchanged black-and-yellow HelioRa interface. The screenshot shows the local test page. The source link opens the existing HelioRa repository, not a hosted live demo. Proposed improvements add the paired local API and evidence-bound Nemotron explanations.',[SOURCE,MODEL]);
 s=clearBody(2,'Product-Market Fit','Market insights, target audience, business model and expected impact');
 const market=[['Existing solutions','Chrome Safe Browsing warns about risky sites. Enterprise browsers add policies and centralized reporting.'],['Opportunity to validate','A lightweight, local workflow that explains form-level risk and records the user’s decision.'],['Target audience','Campus users and small teams. Pilot partners: college IT cells and small-business administrators.']];
 market.forEach(([t,b],n)=>{const yy=226+n*132;text(s,t,60,yy,604,37,21,C.ink,true,'Panel heading');text(s,b,60,yy+47,607,80,17,C.muted);});
 shape(s,719,225,501,403,C.dark,'none',15);text(s,'BUSINESS HYPOTHESIS',746,254,451,37,15,C.lime,true,'Panel heading');text(s,'Free personal extension',746,309,445,45,22,C.paper,true,'Panel heading');text(s,'Potential paid team tier for policy administration and incident review.',746,366,440,80,18,C.paper);text(s,'Expected impact',746,468,440,40,23,C.lime,true,'Panel heading');text(s,'Clearer security decisions for users and better incident context for small teams.',746,525,440,83,18,C.paper);
 notes(s,'Google documents both consumer Safe Browsing and enterprise browser reporting. HelioRa does not claim those products lack phishing protection or AI. Its positioning and business model are hypotheses to validate through interviews and a pilot. No adoption, revenue or accuracy figures are claimed.',[SOURCE,'https://support.google.com/chrome/answer/9890866?hl=en','https://chromeenterprise.google/article/secure-enterprise-browsing/']);
 s=clearBody(3,'Technical Approach','A bounded AI pipeline and a phased implementation strategy');
 shape(s,59,223,1161,67,C.dark,'none',8);text(s,'NVIDIA NIM',82,244,210,31,16,C.lime,true,'Panel heading');text(s,'nvidia/nemotron-3.5-super-vl-120b-a12b',307,246,880,31,18,C.paper);
 bulletBlock(s,'Analysis pipeline','Local rules score URL and form signals. Nemotron explains the saved findings. JSON validation rejects unsupported references.',60,326,550,C.lav);
 bulletBlock(s,'Implementation strategy','Build the extension and local API. Verify pairing and guards. Evaluate unseen cases before a campus pilot.',664,326,550,C.lime);
 text(s,'Feasibility and future scope',63,559,1130,43,24,C.ink,true,'Panel heading');text(s,'Build on the existing HelioRa code. Validate false positives and latency first. Add managed policies and optional visual analysis after the core workflow is reliable.',63,614,1100,67,17,C.muted);
 notes(s,'The AI is a remote NVIDIA API service. Rules determine risk, while the model explains evidence. The selected model supports multimodal input, but screenshot analysis is future scope. The current new-core integration has produced a real Nemotron brief, while the final original-style extension integration remains development work. Claims about precision, recall, scale and impact require evaluation.',[SOURCE,MODEL]);
 // Architectural detail and the flow diagram retain their editable nodes/connectors.
 for(const n of [4,5]){const ss=p.slides.getItem(n);cross(ss,1194,641,46);}
 const patterns=p.slides.getItem(6);ring(patterns,17,177,53);
 s=clearBody(7,'Tech Stack & Security','Technology choices, privacy controls and a practical scalability path');
 const columns=[['Tech stack','Chrome Manifest V3\nJavaScript rule engine\nNode.js local API\nAI SDK and NVIDIA NIM\nZod and SHA-256'],['Security','Server-side AI key\nPaired extension token\nInput and origin checks\nRedacted URLs\nBounded AI responses'],['Scalability','Local rule execution\nAI analysis on demand\nTimeout and rate limits\nFuture: tenant access\nFuture: durable event store']];
 columns.forEach(([t,b],n)=>{const xx=60+n*399;shape(s,xx+9,277,368,284,C.muted);shape(s,xx,289,368,284,n===1?C.lav:C.lime);text(s,t,xx,225,367,47,26,C.ink,true,'Panel heading');text(s,b,xx+20,318,329,240,19,C.ink);});
 shape(s,60,611,1160,57,C.dark,'none',10);text(s,'Local prototype now. Authenticated organization workspaces are a later rollout.',78,629,1115,31,17,C.paper);
 notes(s,'The local prototype does not need a public website deployment. Model calls still require an internet connection and the NVIDIA API key on the server. The implementation separates local enforcement from optional AI explanations. Managed tenancy, retention controls and a durable database are future scope. The rule detector has not yet been benchmarked as a general phishing classifier.');
 return {slides:p.slides.items.length,coverage:['Cover','Problem and solution','Market and audience','Technical approach and implementation','System architecture','Design flow','Design patterns','Technology, security and scale']};
}
