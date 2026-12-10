const $=id=>document.getElementById(id);
const {lastScan,pairToken,blocker={},blockStats}=await chrome.storage.local.get(['lastScan','pairToken','blocker','blockStats']);
if(lastScan){$('score').textContent=lastScan.score+'/100';$('verdict').textContent=lastScan.label;$('host').textContent=lastScan.host;}
if(pairToken)$('token').value=pairToken;
$('pair').onclick=async()=>{const r=await chrome.runtime.sendMessage({type:'PAIR',token:$('token').value});$('status').textContent=r.ok?'Connected to local workspace.':r.error;};
const on=await chrome.declarativeNetRequest.getEnabledRulesets();
$('ads').checked=on.includes('heliora_ads');$('trackers').checked=on.includes('heliora_trackers');$('popups').checked=on.includes('heliora_popups')&&blocker.popups!==false;$('cookies').checked=blocker.cookies!==false;
for(const k of ['ads','trackers','popups','cookies'])$(k).onchange=async()=>{const r=await chrome.runtime.sendMessage({type:'BLOCKER',kind:k,enabled:$(k).checked});$('status').textContent=r.ok?'Blocker updated.':r.error;};
const t=blockStats?.total||{},d=blockStats?.today||{};
for(const k of ['ads','trackers','popups','cookies'])$('n-'+k).textContent=(t[k]||0).toLocaleString();
$('today').textContent=blockStats?`Today: ${d.ads||0} ads, ${d.trackers||0} trackers, ${d.cookies||0} banners, ${d.popups||0} pop-ups. Counters need the extension loaded unpacked.`:'Counters start once pages load.';
