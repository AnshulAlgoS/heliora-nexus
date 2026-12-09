// Reworked from HelioRa's fraud_detector and surveillance protection.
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
    const style=document.createElement('style');style.textContent=':host{position:fixed!important;inset:0!important;z-index:2147483647!important;display:grid!important;place-items:center!important;background:#080808de!important;backdrop-filter:blur(10px)!important;font-family:system-ui!important}article{max-width:460px;margin:20px;background:#1c1c1c;border:1px solid #424242;border-radius:20px;padding:32px;color:#f3f3f3;box-shadow:0 30px 100px #00000088}small{color:#fcc12c;letter-spacing:3px}h2{font-size:28px;margin:20px 0 12px}p{color:#c0c0c0;line-height:1.7}button{padding:12px 20px;border:0;border-radius:8px;font-weight:700;cursor:pointer;margin:10px 8px 0 0;background:#fcc230;color:#161616}.secondary{background:#323232;color:#c5c5c5}';
    const card=document.createElement('article');card.setAttribute('role','alertdialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label','HelioRa credential guard');
    const tag=document.createElement('small');tag.textContent='HELIORA NEXUS / CREDENTIAL GUARD';
    const heading=document.createElement('h2');heading.textContent='Pause. Check the destination.';
    const detail=document.createElement('p');detail.textContent=result.evidence.map(e=>e.detail).join(' ');
    const leave=document.createElement('button');leave.textContent='Leave this page';leave.onclick=()=>location.replace('about:blank');
    const proceed=document.createElement('button');proceed.className='secondary';proceed.textContent='Continue once';proceed.onclick=()=>{host.remove();allowed.add(form);try{form.requestSubmit(event.submitter || undefined);}catch{allowed.delete(form);}};
    card.append(tag,heading,detail,leave,proceed);root.append(style,card);document.documentElement.append(host);leave.focus();
  },true);
})();
