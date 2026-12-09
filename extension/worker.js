import {analyze,sanitizeUrl,redact} from './engine.js';
const BASE='http://127.0.0.1:4381';
async function post(path,payload){const {pairToken}=await chrome.storage.local.get('pairToken');if(!pairToken)throw new Error('Pair the extension first.');const res=await fetch(BASE+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+pairToken},body:JSON.stringify(payload)});if(!res.ok)throw new Error('Workspace unavailable or pairing token invalid.');return res.json();}
chrome.runtime.onInstalled.addListener(()=>chrome.alarms.create('heartbeat',{periodInMinutes:1}));
chrome.runtime.onStartup.addListener(()=>{chrome.alarms.create('heartbeat',{periodInMinutes:1});post('/api/heartbeat',{}).catch(()=>{});});
chrome.alarms.onAlarm.addListener(()=>post('/api/heartbeat',{}).catch(()=>{}));
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  (async()=>{
    if(message.type==='PAIR'){
      if(sender.url!==chrome.runtime.getURL('popup.html'))throw new Error('Pair from the extension popup.');
      await chrome.storage.local.set({pairToken:String(message.token).trim()});await post('/api/heartbeat',{});return {ok:true};
    }
    if(message.type==='SCAN'){
      if(!sender.tab || !['http:','https:'].includes(new URL(sender.url).protocol))throw new Error('Page source required.');
      const data={...message.data,url:sender.url,source:'browser',text:redact(message.data?.text),hiddenText:redact(message.data?.hiddenText)};
      const clean=sanitizeUrl(data.url);data.url=clean.url;data.hadUserInfo=clean.hadUserInfo;
      const result=analyze(data);await chrome.storage.local.set({lastScan:{...result,timestamp:new Date().toISOString()}});
      await chrome.action.setBadgeText({tabId:sender.tab.id,text:result.score?String(result.score):''});
      await chrome.action.setBadgeBackgroundColor({tabId:sender.tab.id,color:result.score>=65?'#f36e73':result.score>=35?'#e4b56c':'#25998b'});
      let synced=false;try{await post('/api/analyze',data);synced=true;}catch{}
      return {ok:true,result,synced};
    }
    if(message.type==='TRACKERS'){
      if(sender.url!==chrome.runtime.getURL('popup.html'))throw new Error('Use the popup.');
      await chrome.declarativeNetRequest.updateEnabledRulesets(message.enabled?{enableRulesetIds:['heliora_trackers']}:{disableRulesetIds:['heliora_trackers']});return {ok:true};
    }
    throw new Error('Unknown request.');
  })().then(respond).catch(e=>respond({ok:false,error:e.message}));
  return true;
});
