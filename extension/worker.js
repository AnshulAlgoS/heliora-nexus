import {analyze,sanitizeUrl,redact} from './engine.js';
import {newTabVerdict,redirectVerdict} from './popup-policy.js';
const BASE='http://127.0.0.1:4381';
async function post(path,payload){const {pairToken}=await chrome.storage.local.get('pairToken');if(!pairToken)throw new Error('Pair the extension first.');const res=await fetch(BASE+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+pairToken},body:JSON.stringify(payload)});if(!res.ok)throw new Error('Workspace unavailable or pairing token invalid.');return res.json();}
// The local workspace is optional: nothing is sent to it, and no timer runs, until the user pairs.
const beat=()=>chrome.storage.local.get('pairToken').then(({pairToken})=>{if(!pairToken)return chrome.alarms.clear('heartbeat');chrome.alarms.create('heartbeat',{periodInMinutes:1});return post('/api/heartbeat',{});}).catch(()=>{});
chrome.runtime.onInstalled.addListener(beat);
chrome.runtime.onStartup.addListener(beat);
chrome.alarms.onAlarm.addListener(beat);
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  (async()=>{
    if(message.type==='PAIR'){
      if(sender.url!==chrome.runtime.getURL('popup.html'))throw new Error('Pair from the extension popup.');
      await chrome.storage.local.set({pairToken:String(message.token).trim()});await post('/api/heartbeat',{});chrome.alarms.create('heartbeat',{periodInMinutes:1});return {ok:true};
    }
    if(message.type==='SCAN'){
      if(!sender.tab || !['http:','https:'].includes(new URL(sender.url).protocol))throw new Error('Page source required.');
      const data={...message.data,url:sender.url,source:'browser',text:redact(message.data?.text),hiddenText:redact(message.data?.hiddenText)};
      const clean=sanitizeUrl(data.url);data.url=clean.url;data.hadUserInfo=clean.hadUserInfo;
      const result=analyze(data);await chrome.storage.local.set({lastScan:{...result,timestamp:new Date().toISOString()}});
      await chrome.action.setBadgeText({tabId:sender.tab.id,text:result.score?String(result.score):''});
      await chrome.action.setBadgeBackgroundColor({tabId:sender.tab.id,color:result.score>=65?'#b3261e':result.score>=35?'#8a5300':'#2b5c8a'});
      let synced=false;try{await post('/api/analyze',data);synced=true;}catch{}
      return {ok:true,result,synced};
    }
    if(message.type==='BLOCKER'){
      if(sender.url!==chrome.runtime.getURL('popup.html'))throw new Error('Use the popup.');
      const {blocker={}}=await chrome.storage.local.get('blocker');const next={...blocker,[message.kind]:Boolean(message.enabled)};await chrome.storage.local.set({blocker:next});
      if(message.kind==='ads'||message.kind==='trackers'||message.kind==='popups'){const id='heliora_'+message.kind;await chrome.declarativeNetRequest.updateEnabledRulesets(message.enabled?{enableRulesetIds:[id]}:{disableRulesetIds:[id]});}
      return {ok:true};
    }
    if(message.type==='COOKIE_HIT'){await bump('cookies');return {ok:true};}
    if(message.type==='POPUP_HIT'){if(!sender.tab)throw new Error('Content script only.');await bump('popups');return {ok:true};}
    throw new Error('Unknown request.');
  })().then(respond).catch(e=>respond({ok:false,error:e.message}));
  return true;
});

// Counters for what the content scripts handle. Network blocks are counted per tab by the popup, via activeTab.
async function bump(kind){const {blockStats={}}=await chrome.storage.local.get('blockStats');const day=new Date().toISOString().slice(0,10);if(blockStats.day!==day){blockStats.today={ads:0,trackers:0,cookies:0,popups:0};blockStats.day=day;}blockStats.total=blockStats.total||{ads:0,trackers:0,cookies:0};blockStats.today=blockStats.today||{ads:0,trackers:0,cookies:0};blockStats.total[kind]=(blockStats.total[kind]||0)+1;blockStats.today[kind]=(blockStats.today[kind]||0)+1;await chrome.storage.local.set({blockStats});}

// New tabs a page opens by itself. A tab the user asked for (clicked link, right-click "open in new tab") is allowed;
// the rest are closed, and a tab that later redirects to another site is closed too.
const born=new Map();
chrome.webNavigation.onCreatedNavigationTarget.addListener(async d=>{
  try{
    const {blocker={}}=await chrome.storage.local.get('blocker');if(blocker.popups===false)return;
    const src=await chrome.tabs.get(d.sourceTabId);let intent=null;
    try{intent=await chrome.tabs.sendMessage(d.sourceTabId,{type:'INTENT_QUERY'},{frameId:0});}catch{}
    const v=newTabVerdict({url:d.url,sourceUrl:src.url,intent});
    if(v==='close'){await chrome.tabs.remove(d.tabId);await bump('popups');return;}
    if(v==='watch'){born.set(d.tabId,{sourceUrl:src.url});setTimeout(()=>born.delete(d.tabId),30000);}
  }catch{}
});
chrome.webNavigation.onBeforeNavigate.addListener(async d=>{
  if(d.frameId!==0)return;const b=born.get(d.tabId);if(!b)return;
  if(redirectVerdict({url:d.url,sourceUrl:b.sourceUrl})==='close'){born.delete(d.tabId);try{await chrome.tabs.remove(d.tabId);await bump('popups');}catch{}}
});
