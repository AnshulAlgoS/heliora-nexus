const $=id=>document.getElementById(id);
const {lastScan,pairToken}=await chrome.storage.local.get(['lastScan','pairToken']);
if(lastScan){$('score').textContent=lastScan.score+'/100';$('verdict').textContent=lastScan.label;$('host').textContent=lastScan.host;}
if(pairToken)$('token').value=pairToken;
$('pair').onclick=async()=>{const r=await chrome.runtime.sendMessage({type:'PAIR',token:$('token').value});$('status').textContent=r.ok?'Connected to local workspace.':r.error;};
$('trackers').checked=(await chrome.declarativeNetRequest.getEnabledRulesets()).includes('heliora_trackers');
$('trackers').onchange=async()=>{const r=await chrome.runtime.sendMessage({type:'TRACKERS',enabled:$('trackers').checked});$('status').textContent=r.ok?'Tracker policy updated.':r.error;};
