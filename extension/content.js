// Inspect form structure only. Never read password, OTP, input values or cookies.
(async()=>{
  if(location.origin==='http://127.0.0.1:4381'&&location.pathname!=='/lab')return;
  const {analyze,injectionClasses,pageTextClasses}=await import(chrome.runtime.getURL('engine.js'));
  let permissions=[],timer;const allowed=new WeakSet();
  const forms=()=>[...document.forms].slice(0,20).map(f=>({hasPassword:!!f.querySelector('input[type="password"]'),hasOtp:!!f.querySelector('input[autocomplete="one-time-code"]'),hasCard:!!f.querySelector('input[autocomplete="cc-number"],input[name*="card" i][inputmode="numeric"]'),action:f.action}));
  // Agent-injection probe: only text that already looks like instructions to an AI is ever sent; ordinary page text never leaves the page.
  const concealed=el=>{for(let n=el,i=0;n&&n.nodeType===1&&i<6;n=n.parentElement,i++){const s=getComputedStyle(n);if(n.hidden||n.getAttribute('aria-hidden')==='true'||s.display==='none'||s.visibility==='hidden'||parseFloat(s.opacity)<0.05||parseFloat(s.fontSize)<3||s.color===s.backgroundColor)return true;const r=n.getBoundingClientRect();if(r.width&&(r.right<0||r.bottom<0||r.left>innerWidth+2000))return true;}return false;};
  const probe=()=>{const hidden=[],visible=[];if(!document.body)return {hidden,visible};const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let n=w.nextNode(),i=0;n&&i<800&&(hidden.length+visible.length)<4;n=w.nextNode(),i++){const t=n.nodeValue.trim();if(t.length<12||!injectionClasses(t).length)continue;(concealed(n.parentElement)?hidden:visible).push(t.slice(0,300));}return {hidden,visible};};
  // Scam-lure classes are classified in the browser; only the class names are sent, never the page's words.
  let lureAt=0,lureCache=[];const lures=()=>{if(Date.now()-lureAt>3000){lureAt=Date.now();lureCache=pageTextClasses((document.body?.innerText||'').slice(0,15000));}return lureCache;};
  const collect=()=>{const p=probe();return {url:location.href,text:(document.title+' '+(document.querySelector('h1')?.textContent||'')+' '+p.visible.join(' ')).slice(0,900),hiddenText:p.hidden.join(' ').slice(0,900),lures:lures(),forms:forms(),permissions};};
  const scan=()=>chrome.runtime.sendMessage({type:'SCAN',data:collect()}).catch(()=>{});
  // The popup asks for this tab's verdict as it is right now. Page words stay here; only the result and form shapes go back.
  chrome.runtime.onMessage.addListener((message,sender,respond)=>{
    if(message?.type!=='PAGE_CHECK'||sender.id!==chrome.runtime.id)return;
    const data=collect();respond({result:analyze(data),snapshot:{forms:data.forms}});
  });
  scan();
  new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(scan,1200);}).observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener('message',event=>{
    const d=event.data;if(event.source!==window||d?.namespace!=='heliora-nexus'||d.kind!=='permission'||!['camera','microphone','screen'].includes(d.permission))return;
    permissions=[...permissions.slice(-8),{kind:d.permission,userGesture:d.userGesture===true}];scan();
  });
  document.addEventListener('submit',event=>{
    const form=event.target;if(!(form instanceof HTMLFormElement))return;
    if(allowed.has(form)){allowed.delete(form);return;}
    if(!form.querySelector('input[type="password"],input[autocomplete="one-time-code"]'))return;
    const result=analyze(collect());if(result.score<35)return;
    event.preventDefault();event.stopImmediatePropagation();scan();
    if(document.getElementById('heliora-nexus-guard'))return;
    const host=document.createElement('div');host.id='heliora-nexus-guard';
    const root=host.attachShadow({mode:'closed'});
    const style=document.createElement('style');style.textContent=':host{--bg:#fbfbf9;--ink:#17181a;--muted:#5f636b;--line:#e4e4df;--warn:#b3261e;position:fixed!important;inset:0!important;z-index:2147483647!important;display:grid!important;place-items:center!important;background:#000b!important;font-family:system-ui,sans-serif!important}@media(prefers-color-scheme:dark){:host{--bg:#1c1e21;--ink:#ececea;--muted:#9ea2aa;--line:#2d3034;--warn:#ff8a80}}article{box-sizing:border-box;width:min(440px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:24px;font-size:14px;line-height:1.5;text-align:left}small{color:var(--muted)}h2{color:var(--warn);font-size:21px;margin:6px 0 14px}ul{margin:0 0 18px;padding:0;list-style:none}li{border-top:1px solid var(--line);padding:9px 0;overflow-wrap:anywhere}li b{display:block}li span{color:var(--muted)}button{padding:10px 18px;border:1px solid var(--ink);border-radius:8px;font:600 14px system-ui,sans-serif;cursor:pointer;margin:0 8px 0 0;background:var(--ink);color:var(--bg)}.secondary{background:transparent;color:var(--ink);border-color:var(--line)}';
    const card=document.createElement('article');card.setAttribute('role','alertdialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label','HelioRa credential guard');
    const tag=document.createElement('small');tag.textContent='HelioRa Nexus held this form';
    const heading=document.createElement('h2');heading.textContent='Check where this goes before you sign in';
    const detail=document.createElement('ul');detail.append(...[...result.evidence].sort((a,b)=>b.weight-a.weight).map(e=>{const li=document.createElement('li'),name=document.createElement('b'),why=document.createElement('span');name.textContent=e.title;why.textContent=e.detail;li.append(name,why);return li;}));
    const leave=document.createElement('button');leave.textContent='Leave this page';leave.onclick=()=>location.replace('about:blank');
    const proceed=document.createElement('button');proceed.className='secondary';proceed.textContent='Continue once';proceed.onclick=()=>{host.remove();allowed.add(form);try{form.requestSubmit(event.submitter || undefined);}catch{allowed.delete(form);}};
    card.append(tag,heading,detail,leave,proceed);root.append(style,card);document.documentElement.append(host);leave.focus();
  },true);
})();
