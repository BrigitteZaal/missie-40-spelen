(function(){
'use strict';
const CFG = window.MISSIE40 || {datums:[]};
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
const KEY = 'missie40-v2';

/* ---------- toestand ---------- */
const def = {version:2,login:false,intro:false,digits:{},done:{},finale:'dicht',datums:[]};
let S;
try{
  const m=location.hash.match(/^#p=(.+)$/);
  const raw=m?decodeURIComponent(escape(atob(m[1]))):null;
  const saved=JSON.parse(raw||'{}');
  S = {...def,done:{},digits:{},datums:[]};
  if(saved?.version===2){
    for(const k of ['login','intro','kwon']) S[k]=saved[k]===true;
    for(const k of 'VRHKPTS') if(saved.done?.[k]===true) S.done[k]=true;
    for(const [k,v] of Object.entries({V:8,H:5,P:4})) if(S.done[k]) S.digits[k]=v;
    if(saved.finale==='klaar') S.finale='klaar';
    if(Array.isArray(saved.datums)) S.datums=[...(CFG.datums||[]),'later'].filter(d=>saved.datums.includes(d));
    if(Number.isSafeInteger(saved.cardRound)&&saved.cardRound>=0) S.cardRound=saved.cardRound;
    if(Array.isArray(saved.cakeNames)) S.cakeNames=saved.cakeNames.slice(0,4).map(v=>typeof v==='string'&&/^[0-3]$/.test(v)?v:'');
    if(Array.isArray(saved.servetGevonden)) S.servetGevonden=[...new Set(saved.servetGevonden.filter(n=>Number.isSafeInteger(n)&&n>=0&&n<5))];
  }
}catch(e){ S = Object.assign({},def); }
if(location.hash==='#reset'){ S=Object.assign({},def); try{history.replaceState(null,'',location.pathname)}catch(e){} }
function save(){
  const j=JSON.stringify(S);
  try{ history.replaceState(null,'','#p='+btoa(unescape(encodeURIComponent(j)))); }catch(e){}
}

const ANSWER = {V:8,H:5,P:4};
const ORDER  = ['V','R','H','K','P','T','S'];
const WISH={R:'Van zwemles met de kinderen naar een tafel voor vier. Wat zijn we blij dat we jou daar zijn tegengekomen.',K:'Sanne van Erp mag dan bijna elke hand winnen, met jou aan tafel hebben we altijd een goede avond.',T:'Een lepeltje voor jou, eentje voor ons. Met jou erbij blijven we graag nog even natafelen.',S:'Sanne is eindelijk 40 jaar, hieperdepiep hoera!'};

/* ---------- hulpjes ---------- */
function toast(t){ const el=$('#toast'); el.textContent=t; el.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('show'),2600); }
function shake(el){ el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
function esc(s){ return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function confetti(n=70){
  const cols=['#c9a24b','#e8cf8a','#7b2140','#e86a92','#12b4c8','#f4a261','#fff3d6'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; if(reduce) return;
  for(let i=0;i<n;i++){
    const d=document.createElement('i'); d.className='confetti'; d.style.background=cols[i%cols.length];
    document.body.appendChild(d);
    const x0=innerWidth/2+(Math.random()-.5)*160, y0=innerHeight*.45;
    const dx=(Math.random()-.5)*innerWidth*.9, dy=-(120+Math.random()*320);
    const a=d.animate([
      {transform:`translate(${x0}px,${y0}px) rotate(0deg)`,opacity:1},
      {transform:`translate(${x0+dx*.6}px,${y0+dy}px) rotate(${Math.random()*540}deg)`,opacity:1,offset:.45},
      {transform:`translate(${x0+dx}px,${y0+dy+innerHeight*.9}px) rotate(${Math.random()*900}deg)`,opacity:0}
    ],{duration:1800+Math.random()*1200,easing:'cubic-bezier(.2,.6,.4,1)'});
    a.onfinish=()=>d.remove();
  }
}

/* ---------- cijferkaart ---------- */
function renderPill(){
  const p=$('#pill');
  p.innerHTML = ORDER.map(k=>{
    const v=S.digits[k];
    return `<div class="slot ${v!=null?'filled':''}" data-k="${k}"><div class="well">${v!=null?v:'?'}</div><small>${k}</small></div>`;
  }).join('');
}
function allDone(){ return ORDER.every(k=>S.done[k]); }

/* ---------- tafel ---------- */
const SONGS = [
  {id:'A',t:'Take My Breath Away',a:'Berlin',d:'1986-10-25',c:['#5b2a86','#c04f9a']},
  {id:'B',t:'Nikita',a:'Elton John',d:'1986-01-04',c:['#b3202f','#f08a3c']},
  {id:'C',t:'Walk Like an Egyptian',a:'The Bangles',d:'1986-12-06',c:['#0d7a8f','#2a4ea0']},
  {id:'D',t:'Holiday Rap',a:'MC Miker G & DJ Sven',d:'1986-08-02',c:['#1c7c54','#7ab648']},
  {id:'E',t:"Don't Leave Me This Way",a:'The Communards',d:'1986-11-01',c:['#8a1c63','#d9487a']},
  {id:'F',t:'The Promise You Made',a:'Cock Robin',d:'1986-03-22',c:['#9a5a12','#d8a23a']}
];
const SONG_ORDER = SONGS.slice().sort((a,b)=>a.d.localeCompare(b.d)).map(s=>s.id); // B F D A E C
const note = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 18V6l10-2v12.2a3 3 0 1 1-2-2.8V7.3L11 8.5V18a3 3 0 1 1-2-2.8z"/></svg>';

function buildTable(){
  const row=$('#hitster-row');
  const rot=[-4,3,-2,4,-3,2];
  const tableOrder=['D','A','C','F','E','B'];
  row.innerHTML = tableOrder.map((id,i)=>{
    const s=SONGS.find(x=>x.id===id);
    const left = 6.2 + i*14.4;
    return `<button class="hcard" data-open="H" aria-label="Hitster-kaartje ${id}" style="left:${left}%;--r:${rot[i]}deg;transform:rotate(${rot[i]}deg);background:linear-gradient(145deg,${s.c[0]},${s.c[1]});animation-delay:${-i*0.7}s"><span>${id}</span>${note}</button>`;
  }).join('');
  $('#hot-V').dataset.open='V'; $('#hot-R').dataset.open='R'; $('#hot-K').dataset.open='K';
  $$('[data-open]').forEach(b=>b.addEventListener('click',()=>openStation(b.dataset.open)));
  $('#finale').addEventListener('click',openVideo);
  refreshTable();
}
function refreshTable(){
  ['V','R','K','S','T','P'].forEach(k=>{
    const el=$('#hot-'+k); const done=Boolean(S.done[k]);
    el.classList.toggle('done',done);
    let b=$('.badge',el);
    if(done && !b){ b=document.createElement('span'); b.className='badge'; el.appendChild(b); }
    if(b) b.textContent=S.digits[k]??'✓';
  });
  const hrow=$('#hitster-row'); const hd=S.digits.H!=null;
  $$('.hcard',hrow).forEach(c=>c.classList.toggle('done',hd));
  let hb=$('.badge',hrow); if(hd&&!hb){ hb=document.createElement('span'); hb.className='badge'; hb.style.cssText='left:3%;top:-14px'; hrow.appendChild(hb); }
  if(hb) hb.textContent=S.digits.H;
  const f=$('#finale');
  if(allDone()){
    f.hidden=false;
    f.setAttribute('aria-label','Ben aan tafel, bekijk zijn boodschap');
    f.innerHTML='<div class="polaroid-btn"><img src="assets/ben-aan-tafel.jpg" alt="Ben aan tafel"></div>';
  } else f.hidden=true;
}

/* ---------- modal ---------- */
let onClose=null;
function openPanel(html,cls=''){
  const m=$('#modal'), p=$('#panel');
  p.className='panel '+cls;
  p.innerHTML='<button class="x" aria-label="Sluiten">&#10005;</button>'+html;
  m.hidden=false; p.scrollTop=0;
  $('.x',p).onclick=closePanel;
  $('.modal-back',m).onclick=closePanel;
  return p;
}
function closePanel(){
  const m=$('#modal'); const v=$('video',m); if(v) v.pause();
  m.hidden=true; $('#panel').innerHTML='';
  const cb=onClose; onClose=null; if(cb) cb();
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !$('#modal').hidden) closePanel(); });

function reveal(key,title){
  const first=!S.done[key];
  S.done[key]=true;
  if(key in ANSWER) S.digits[key]=ANSWER[key];
  save();
  const p=openPanel(`<p class="eyebrow">Aan tafel gevonden</p><h2>${esc(title)}</h2>${key in ANSWER?`<div class="coin">${ANSWER[key]}</div>`:`<p class="wish">${WISH[key]}</p>`}<button class="btn gold" id="back">Naar de tafel</button>`);
  confetti();
  if(first && allDone()) $('#back',p).textContent='Bekijk Bens boodschap';
  $('#back',p).onclick=closePanel;
  onClose=()=>{ refreshTable(); const sl=$('.slot[data-k="'+key+'"]'); if(sl){ sl.classList.remove('filled'); void sl.offsetWidth; sl.classList.add('filled'); }
    if(first && allDone()) openVideo(); };
}
function openStation(k){
  if(S.digits[k]!=null){ const p=openPanel(`<div class="coin">${S.digits[k]}</div><button class="btn" id="back">Terug naar de tafel</button>`); $('#back',p).onclick=closePanel; return; }
  if(S.done[k]){reveal(k,({R:'De overkant',T:'Nog een lepeltje',S:'De servetbrief',K:'Gewonnen'})[k]);return;}
  ({V:openVaas,R:openRivier,H:openHitster,K:openKaarten,P:openPastry,S:openNapkin,T:openDessert})[k]();
}

/* ---------- V: de kerstbal ---------- */
function openVaas(){
  const p=openPanel(`
    
    <h2>Een ronde zaak</h2><p class="lead">Niet alles in je tas laat zich bij daglicht lezen.</p>
        <input type="number" id="ans" inputmode="numeric" min="0" max="9" aria-label="Antwoord">
    <button class="btn" id="go">Controleer</button>`);
  const inp=$('#ans',p); setTimeout(()=>inp.focus(),250);
  const go=()=>{ if(parseInt(inp.value,10)===ANSWER.V) reveal('V','De kerstbal'); else { shake(inp); inp.select(); } };
  $('#go',p).onclick=go; inp.onkeydown=e=>{ if(e.key==='Enter') go(); };
}

/* ---------- H: hitster ---------- */
function openHitster(){
  const slots=Array(6).fill(null); const tray=['D','A','C','F','E','B']; let sel=null; let phase='sort';
  const p=openPanel('', 'wide'); p.style.maxWidth='720px';
  const col=id=>{const s=SONGS.find(x=>x.id===id);return `background:linear-gradient(145deg,${s.c[0]},${s.c[1]})`};
  function paint(){
    if(phase==='quiz'){
      p.innerHTML='<button class="x" aria-label="Sluiten">&#10005;</button>'+`
        <h2>Goed gedaan</h2>
        <p class="lead">Hoeveel weken stond The Communards op nummer 1?</p>
        <input type="number" id="ans" inputmode="numeric" min="0" max="9" aria-label="Aantal weken">
        <button class="btn" id="go">Controleer</button>`;
      $('.x',p).onclick=closePanel;
      const inp=$('#ans',p); setTimeout(()=>inp.focus(),200);
      const go=()=>{ if(parseInt(inp.value,10)===ANSWER.H) reveal('H','Hitster'); else { shake(inp); inp.select(); } };
      $('#go',p).onclick=go; inp.onkeydown=e=>{ if(e.key==='Enter') go(); };
      return;
    }
    const full=slots.every(Boolean);
    p.innerHTML='<button class="x" aria-label="Sluiten">&#10005;</button>'+`
      <h2>Hitster</h2>
      <p class="lead">Leg de zes hits in de volgorde waarin ze in 1986 op nummer 1 kwamen.</p>
      <div class="axis"><span>Januari</span><span>December</span></div><div class="axis-line"></div>
      <div class="timeline">${slots.map((id,i)=>`<button class="tslot ${sel&&!id?'hl':''}" data-i="${i}" aria-label="Plek ${i+1}">${id?`<span class="tcard" style="${col(id)}"><span>${id}</span></span>`:i+1}</button>`).join('')}</div>
      <div class="tray-wrap"><div class="tray">${tray.map(id=>`<button class="tcard ${sel===id?'sel':''}" data-t="${id}" style="${col(id)}" aria-label="Kaartje ${id}"><span>${id}</span></button>`).join('')}</div></div>
      <div class="fb" id="fb"></div>
      <button class="btn" id="chk" ${full?'':'disabled'}>Controleer</button>`;
    $('.x',p).onclick=closePanel;
    $$('[data-t]',p).forEach(b=>b.onclick=()=>{ sel = sel===b.dataset.t?null:b.dataset.t; paint(); });
    $$('.tslot',p).forEach(b=>b.onclick=()=>{
      const i=+b.dataset.i;
      if(sel){ const old=slots[i]; slots[i]=sel; tray.splice(tray.indexOf(sel),1); if(old) tray.push(old); sel=null; }
      else if(slots[i]){ tray.push(slots[i]); sel=slots[i]; slots[i]=null; tray.splice(tray.indexOf(sel),1); tray.push(sel); }
      paint();
    });
    $('#chk',p).onclick=()=>{
      const good=slots.filter((id,i)=>id===SONG_ORDER[i]).length;
      if(good===6){ phase='quiz'; confetti(30); paint(); }
      else { shake($('.timeline',p)); $('#fb').textContent=good+' van 6 staan goed'; }
    };
  }
  paint();
}

/* ---------- R: rivier ---------- */
function kidSVG(bg,skin,hair,style){
  const hairShape = style===1
    ? `<path d="M22 50 Q22 18 50 18 Q78 18 78 50 Q70 34 50 34 Q30 34 22 50Z" fill="${hair}"/><circle cx="24" cy="54" r="9" fill="${hair}"/><circle cx="76" cy="54" r="9" fill="${hair}"/>`
    : style===2
    ? `<path d="M20 52 Q18 16 50 16 Q82 16 80 52 L76 76 Q70 38 50 38 Q30 38 24 76Z" fill="${hair}"/>`
    : style===3
    ? `<path d="M23 48 Q26 20 50 20 Q76 20 77 48 Q64 36 50 38 Q36 36 23 48Z" fill="${hair}"/>`
    : `<path d="M22 50 Q20 17 50 17 Q80 17 78 50 Q72 30 58 32 Q50 24 40 32 Q27 32 22 50Z" fill="${hair}"/>`;
  return `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/><path d="M14 100 Q16 74 50 74 Q84 74 86 100Z" fill="#fff" opacity=".9"/><circle cx="50" cy="52" r="26" fill="${skin}"/>${hairShape}<circle cx="41" cy="54" r="3" fill="#2b1a1f"/><circle cx="59" cy="54" r="3" fill="#2b1a1f"/><path d="M42 64 Q50 71 58 64" stroke="#8a3a3a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="35" cy="62" r="4" fill="#f09a8a" opacity=".5"/><circle cx="65" cy="62" r="4" fill="#f09a8a" opacity=".5"/></svg>`;
}
const CHAR = {
  sanne:{n:'Sanne',h:'<img src="assets/sanne-face.jpg" alt="Sanne">'},
  ben:{n:'Ben',h:'<img src="assets/ben-face.jpg" alt="Ben">'},
  dax:{n:'Dax',h:kidSVG('#bfe3f2','#f3c9a5','#5a3a22',4)},
  wiep:{n:'Wiep',h:kidSVG('#f9d6e0','#f6d3b3','#d7a24a',1)},
  lana:{n:'Lana',h:kidSVG('#e3d9f5','#f1c7a2','#3b2418',2)},
  finn:{n:'Finn',h:kidSVG('#d7efd2','#f4cdaa','#8a5a2b',3)}
};
const tokHTML=(id,cls='')=>`<button class="tok ${cls}" data-id="${id}" aria-label="${CHAR[id].n}"><span class="av">${CHAR[id].h}</span><b>${CHAR[id].n}</b></button>`;
const BOAT_SVG = `<svg class="hull" viewBox="0 0 300 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#f2a93b"/></linearGradient></defs><rect x="6" y="14" width="288" height="124" rx="62" fill="url(#bg1)"/><rect x="40" y="38" width="220" height="76" rx="38" fill="#7fd6e6" opacity=".85"/><rect x="6" y="14" width="288" height="124" rx="62" fill="none" stroke="#fff4c8" stroke-width="3" opacity=".7"/><ellipse cx="80" cy="30" rx="40" ry="6" fill="#fff" opacity=".5"/></svg>`;

function openRivier(){
  const kids=['dax','wiep','lana','finn'];
  const bank={ben:'L',dax:'L',wiep:'L',lana:'L',finn:'L'};
  let boat='L', aboard=[], n=0, busy=false;
  const p=openPanel('', 'wide');
  function paint(){
    const left=Object.keys(bank).filter(k=>bank[k]==='L'&&!aboard.includes(k));
    const right=Object.keys(bank).filter(k=>bank[k]==='R'&&!aboard.includes(k));
    const seats=[...aboard.map(k=>tokHTML(k)),...Array(2-aboard.length).fill('<span class="seat"></span>')];
    p.innerHTML='<button class="x" aria-label="Sluiten">&#10005;</button>'+`
      <h2>Naar de overkant</h2>
      <p class="rule">Sanne vaart mee en neemt maximaal twee passagiers. Ben mag nooit zonder Sanne alleen bij de kinderen blijven.</p>
      <div class="scene">
        <div class="count">Oversteken: ${n}</div>
        <div class="bank L">${left.map(k=>tokHTML(k)).join('')}</div>
        <div class="bank R">${right.map(k=>tokHTML(k)).join('')}</div>
        <div class="boat ${boat}" id="boat">${BOAT_SVG}<div class="crew"><span class="tok static"><span class="av">${CHAR.sanne.h}</span><b>Sanne</b></span>${seats.join('')}</div></div>
        <button class="btn gold vaar" id="vaar" ${busy?'disabled':''}>Vaar</button>
      </div>
      <div class="msg" id="msg"></div>
      <button class="btn ghost" id="again">Opnieuw beginnen</button>`;
    $('.x',p).onclick=closePanel;
    $$('.bank .tok',p).forEach(b=>b.onclick=()=>{
      if(busy) return; const id=b.dataset.id;
      if(bank[id]!==boat) return shake($('#boat',p));
      if(aboard.length>=2) return toast('De boot zit vol');
      aboard.push(id); paint();
    });
    $$('.crew .tok[data-id]',p).forEach(b=>b.onclick=()=>{ if(busy) return; aboard=aboard.filter(x=>x!==b.dataset.id); paint(); });
    $('#again',p).onclick=()=>{ Object.keys(bank).forEach(k=>bank[k]='L'); boat='L'; aboard=[]; n=0; busy=false; paint(); };
    $('#vaar',p).onclick=cross;
    $('#boat',p).addEventListener('click',e=>{ if(!e.target.closest('.tok')) cross(); });
  }
  function cross(){
    if(busy) return;
    const stay=Object.keys(bank).filter(k=>bank[k]===boat&&!aboard.includes(k));
    if(stay.includes('ben') && stay.some(k=>kids.includes(k))){
      shake($('#boat',p)); $('#msg',p).textContent='Ben blijft dan alleen achter bij de kinderen.'; return;
    }
    busy=true; n++;
    const to = boat==='L'?'R':'L';
    const b=$('#boat',p); b.classList.remove('L','R'); b.classList.add(to);
    $('#vaar',p).disabled=true; $('.count',p).textContent='Oversteken: '+n;
    setTimeout(()=>{
      aboard.forEach(k=>bank[k]=to); aboard=[]; boat=to; busy=false;
      const all=Object.keys(bank).every(k=>bank[k]==='R');
      paint();
      if(all){
        if(n===7){ reveal('R','De overkant'); }
        else { $('#msg',p).textContent='Gelukt, maar het kan met minder oversteken.'; }
      }
    },1250);
  }
  paint();
}

/* ---------- K: eenentwintigen ---------- */
function openKaarten(){
  const SUIT={h:['&hearts;',true],d:['&diams;',true],s:['&spades;',false],c:['&clubs;',false]};
  const val=r=>r==='A'?11:(['K','Q','J'].includes(r)?10:+r);
  // Drie keer voor Van Erp, de vierde hand voor de jarige.
  const ROUNDS=[
    {p:[['10','s'],['6','h']],d:[['K','d'],['9','c']]},
    {p:[['9','h'],['7','s']],d:[['Q','s'],['J','d']]},
    {p:[['K','c'],['5','d']],d:[['10','h'],['9','s']]},
    {p:[['10','s'],['9','h']],d:[['J','d'],['7','c']]}
  ];
  const BUST=['9','d'];
  let round=Math.min(ROUNDS.length-1,S.cardRound||0), pH, dealer, phase='play';
  const p=openPanel('','felt wide'); p.style.maxWidth='720px';
  const timers=[];const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
  onClose=()=>timers.forEach(clearTimeout);
  if(S.kwon){ ask(); return; }
  const total=h=>h.reduce((a,c)=>a+val(c[0]),0);
  const cardHTML=(c,down,extra='')=>{ const [r,s]=c; const [g,red]=SUIT[s]; return `<div class="pc ${down?'down':''} ${extra}"><div class="in"><div class="f ${red?'red':''}"><span>${r}</span><span class="s">${g}</span><span class="r2">${r}</span></div><div class="b"></div></div></div>`; };
  const SvE = `<span class="av"><svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#8a2f6e"/><text x="50" y="62" text-anchor="middle" font-family="Fraunces,serif" font-size="34" font-weight="700" fill="#f8efd0">vE</text></svg></span>`;
  function deal(){ pH=[...ROUNDS[round].p]; dealer=ROUNDS[round].d; phase='play'; }
  deal();
  function paint(msg='',newest=-1){
    const dTot = (phase==='play'||phase==='reveal') ? val(dealer[0][0])+'+?' : total(dealer);
    p.innerHTML='<button class="x" aria-label="Sluiten">&#10005;</button>'+`
      <h2>Eenentwintigen</h2>
      <div class="bj">
        <div class="seat-row"><div class="who">${SvE}<span>Sanne van Erp</span><span class="tot">${dTot}</span></div>
          <div class="hand" id="dh">${cardHTML(dealer[0],false)}${cardHTML(dealer[1],phase==='play')}</div></div>
        <div class="bj-msg" id="bm">${msg}</div>
        <div class="seat-row"><div class="hand" id="ph">${pH.map((c,i)=>cardHTML(c,false,i===newest?'deal':'')).join('')}</div>
          <div class="who"><span class="av">${CHAR.sanne.h}</span><span>Sanne de Rond</span><span class="tot">${total(pH)}</span></div></div>
        <div class="row" id="ctl"></div>
      </div>`;
    $('.x',p).onclick=closePanel;
    const ctl=$('#ctl',p);
    if(phase==='play') ctl.innerHTML='<button class="btn gold" id="hit">Nog een kaart</button><button class="btn" id="stand">Blijf staan</button>';
    if(phase==='lost') ctl.innerHTML='<button class="btn gold" id="retry">Nog een keer</button>';
    if(phase==='play'){ $('#hit',p).onclick=hit; $('#stand',p).onclick=stand; }
    if(phase==='lost') $('#retry',p).onclick=()=>{ deal(); paint(); };
  }
  function hit(){
    if(round===ROUNDS.length-1){pH.push(['2','d']);phase='won';paint('Eenentwintig. Deze hand is voor jou.',pH.length-1);S.kwon=true;save();later(ask,1000);return;}
    pH.push(BUST);
    phase='lost';
    round++;S.cardRound=round;save();paint('Boven de 21. Sanne van Erp lacht.',pH.length-1);
  }
  function stand(){
    $('#ctl',p).innerHTML='';
    $('#bm',p).textContent='Sanne van Erp draait haar kaart om...';
    later(()=>{
      phase='reveal'; paint('Sanne van Erp draait haar kaart om...');
      const dc=$('#dh .pc:nth-child(2)',p); dc.classList.add('down'); void dc.offsetWidth;
      later(()=>{ dc.classList.remove('down');
        $('.tot',$('.seat-row',p)).textContent=total(dealer);
        later(()=>{
          const pt=total(pH), dt=total(dealer);
          if(pt>dt){ $('#bm',p).textContent='Gewonnen: '+pt+' tegen '+dt; confetti(40); S.kwon=true;save();later(ask,1300); }
          else { phase='lost'; round++;S.cardRound=round;save();paint('Sanne van Erp wint met '+dt+'.'); }
        },1100);
      },1500);
    },900);
  }
  function ask(){
    reveal('K','Gewonnen');
  }
  paint();
}

function openPastry(){
  const names=['Brigitte','Deborah','Sanne de Rond','Sanne van Erp'];
  const cakes=['Chocolade','Worteltaartje','Red velvet','Citroenbloem'];
  const key=[2,0,1,3];
  const clues=['Tussen het taartje van de jarige en dat van Deborah staat precies één ander taartje.',
    'Brigittes taartje staat links van dat van Sanne van Erp.',
    'Brigitte kiest niet een van de twee buitenste taartjes.',
    'De taartjes van Deborah en Sanne van Erp staan naast elkaar.'];
  const p=openPanel(`<p class="eyebrow">Petit patisserie</p><h2>Van wie is welk taartje?</h2><p>Zo staan ze in de vitrine, van links naar rechts. Welk taartje is voor wie?</p>
    <ol class="cake-tray" aria-label="De volgorde van de taartjes">${cakes.map((c,i)=>`<li><img src="assets/taartje-${i+1}.webp" alt=""><span>${i+1}. ${c}</span></li>`).join('')}</ol>
    <ol class="logic-clues">${clues.map(c=>'<li>'+c+'</li>').join('')}</ol>
    <div class="order-slip">${cakes.map((c,i)=>`<label><span>${i+1}. ${c}</span><select data-entry="${i}"><option value="">Wie?</option>${names.map((n,j)=>'<option value="'+j+'">'+n+'</option>').join('')}</select></label>`).join('')}</div>
    <p id="feedback" role="status"></p><button class="btn" id="check">Serveer</button>`,'logic');
  const fields=$$('select',p);
  fields.forEach((f,i)=>{f.value=S.cakeNames?.[i]??'';f.onchange=()=>{S.cakeNames=fields.map(s=>s.value);save();$('#feedback',p).textContent='';};});
  $('#check',p).onclick=()=>{const order=fields.map(s=>s.value);
    if(order.every((v,i)=>v===String(key[i]))) reveal('P','Petit patisserie');
    else $('#feedback',p).textContent=order.includes('')?'De bon is nog niet compleet.':'Er klopt iets niet. Past elke bestelling bij alle aanwijzingen?';};
}
function openDessert(){
  const layers=['Koffie','Cacao','Mascarpone','Lange vingers'];
  const correct=[3,0,2,1], picked=[];
  const p=openPanel('<p class="eyebrow">Tiramisu</p><h2>Nog een lepeltje</h2><p class="lead">Bouw het glas van onder naar boven. De bodem drinkt de koffie, de room draagt het poeder.</p><div class="layer-stack"></div><div class="picks"></div><div class="row"><button id="undo" class="btn ghost">Stap terug</button><button id="serve" class="btn">Proeven</button></div><p id="feedback" role="status"></p>');
  function draw(){
    $('.layer-stack',p).innerHTML=[...picked].reverse().map(i=>'<div class="layer l'+i+'">'+layers[i]+'</div>').join('')||'Leeg glas';
    $('.picks',p).innerHTML=layers.map((l,i)=>`<button data-layer="${i}" ${picked.includes(i)?'disabled':''}>${l}</button>`).join('');
    $$('[data-layer]',p).forEach(b=>b.onclick=()=>{picked.push(+b.dataset.layer);draw()});
    $('#undo',p).disabled=!picked.length;$('#serve',p).disabled=picked.length!==4;$('#feedback',p).textContent='';
  }
  $('#undo',p).onclick=()=>{picked.pop();draw()};$('#serve',p).onclick=()=>{if(picked.join()===correct.join()) reveal('T','Nog een lepeltje');else $('#feedback',p).textContent='Kijk nog eens naar de bodem en de bovenkant.'};draw();
}
function openNapkin(){
  const p=openPanel('<p class="eyebrow">Aan een puntje trekken</p><h2>De servetbrief</h2><button class="btn" id="fold">Vouw het servet open</button>');
  $('#fold',p).onclick=()=>{
    const words=['DEBORAH','SANNE','VANERP','BRIGITTE','ZWEMLES'];
    const msg=WISH.S.toUpperCase().replace(/[^A-Z0-9]/g,'').split('');
    const starts=[49,38,23,8,9],steps=[-7,-9,7,8,9];
    const paths=words.map((w,n)=>Array.from(w,(_,j)=>starts[n]+j*steps[n]));
    const rows=Array(72).fill('');
    paths.forEach((path,n)=>path.forEach((i,j)=>rows[i]=words[n][j]));
    rows.forEach((v,i)=>{if(!v)rows[i]=msg.shift();});
    let first=null;const found=new Set(S.servetGevonden||[]);
    p.innerHTML='<button class="x" aria-label="Sluiten">×</button><h2>De servetbrief</h2><p>Zoek in alle richtingen, ook schuin en terug. Tik de twee uiteinden van elk woord aan.</p><div class="wordlist"></div><div class="embroidery"></div><p id="feedback" role="status"></p><button hidden class="btn" id="readnote">Lees de brief</button>';
    $('.x',p).onclick=closePanel;
    function paint(){
      $('.wordlist',p).innerHTML=words.map((w,i)=>found.has(i)?'<del>'+w+'</del>':w).join(' · ');
      $('.embroidery',p).innerHTML=rows.map((ch,i)=>`<button data-cell="${i}" aria-label="Rij ${1+Math.floor(i/8)}, kolom ${1+i%8}: ${ch}" class="${i===first?'mark':''}" ${paths.some((path,n)=>found.has(n)&&path.includes(i))?'disabled':''}>${ch}</button>`).join('');
      $$('[data-cell]',p).forEach(b=>b.onclick=()=>{const i=+b.dataset.cell;
        if(first===null)first=i;else{const n=paths.findIndex(path=>{const a=path[0],z=path[path.length-1];return (a===first&&z===i)||(a===i&&z===first);});first=null;
          if(n>=0){found.add(n);S.servetGevonden=[...found];save();$('#feedback',p).textContent=found.size===words.length?'Lees de overgebleven tekens van links naar rechts, rij voor rij.':'';}else $('#feedback',p).textContent='Probeer een ander begin- of eindpunt.'}
        paint();});
      $('#readnote',p).hidden=found.size!==5;
    }
    $('#readnote',p).onclick=()=>reveal('S','De servetbrief');paint();
  };
}
/* ---------- finale ---------- */
function openFinale(){
  const p=openPanel(`
    <p class="eyebrow">Laatste opdracht</p>
    <h2>Loop als een Egyptenaar</h2>
    <p class="lead">Stuur een foto of filmpje in de groep Escape room / kruidvat.</p>
    <div class="row"><button class="btn gold" id="ok">Verstuurd</button><button class="btn ghost" id="no">Liever niet</button></div>`);
  $('#ok',p).onclick=finish;
  $('#no',p).onclick=()=>{
    p.innerHTML='<button class="x" aria-label="Sluiten">&#10005;</button><h2>Een andere vraag</h2><p class="lead">Hoeveel jaar kennen jullie elkaar al?</p><input type="number" id="ans" inputmode="numeric" aria-label="Aantal jaar" style="width:130px"><button class="btn" id="go">Controleer</button>';
    $('.x',p).onclick=closePanel;
    const inp=$('#ans',p); inp.focus();
    const go=()=>{ if(parseInt(inp.value,10)===10) finish(); else { shake(inp); inp.select(); } };
    $('#go',p).onclick=go; inp.onkeydown=e=>{ if(e.key==='Enter') go(); };
  };
}
function finish(){
  S.finale='klaar'; save(); confetti(60); closePanel(); refreshTable();openKistje();
}

/* ---------- video + cadeau ---------- */
function openVideo(){
  const p=openPanel(`<div class="cinema-frame"><video id="v" src="assets/ben-tafelscene.mp4" poster="assets/table.jpg" muted playsinline preload="auto" tabindex="0" role="button" aria-label="Bens boodschap pauzeren"></video><button class="film-play" id="filmplay" aria-label="Bens boodschap afspelen" hidden>▶</button></div>
    <div class="row"><button class="btn ghost" id="relight" hidden>Bekijk de hint nog eens</button><button class="btn gold" id="next">Verder</button></div>`,'cinema');
  document.body.classList.add('camera-turn');
  const v=$('#v',p),play=$('#filmplay',p);
  const voice=new Audio('assets/ben-tafelstem.mp3');voice.preload='auto';voice.volume=1;
  let closed=false,native=false;
  try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}
  function nativeVoice(){
    if(closed||native)return;
    native=true;voice.pause();const t=v.currentTime;
    v.src='assets/ben-aan-tafel-met-stem.mp4';v.defaultMuted=false;v.muted=false;v.volume=1;
    if(t>0)v.currentTime=t;
    v.play().catch(()=>{if(!closed)play.hidden=false;});
  }
  function sync(){if(closed||native||!voice.seekable.length)return;const t=v.currentTime;
    if(t>voice.seekable.start(0)&&t<voice.seekable.end(voice.seekable.length-1)&&Math.abs(voice.currentTime-t)>.55)voice.currentTime=t;}
  function sound(){if(!native&&!closed&&v.currentTime<11)voice.play().catch(e=>{if(e.name!=='AbortError')nativeVoice();});}
  const resume=()=>{sound();v.play().catch(e=>{if(e.name!=='AbortError'&&!closed&&v.paused){voice.pause();play.hidden=false;}});};
  v.onplaying=()=>{sync(true);if(voice.paused)sound();play.hidden=true;v.setAttribute('aria-label','Bens boodschap pauzeren');};
  v.onwaiting=()=>{if(!native)voice.pause();};
  v.onpause=()=>{voice.pause();play.hidden=false;v.setAttribute('aria-label','Bens boodschap afspelen');};
  v.onseeked=()=>{sync(true);if(!v.paused&&voice.paused)sound();};
  v.onratechange=()=>{voice.playbackRate=v.playbackRate;};
  voice.onerror=nativeVoice;
  const toggle=()=>{if(v.paused)resume();else v.pause();};
  v.onclick=toggle;play.onclick=resume;
  v.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle();}};
  const clean=()=>{closed=true;voice.onerror=null;voice.pause();voice.removeAttribute('src');voice.load();v.ontimeupdate=v.onended=v.onpause=v.onwaiting=v.onplaying=v.onseeked=null;document.body.classList.remove('camera-turn');};
  onClose=clean;
  function pan(t){
    const ratio=(v.clientWidth/v.clientHeight)/(4/3),stops=[[0,.5],[1.8,.40],[2.8,.52],[11.3,.52],[11.9,.18],[13.2,.18],[13.8,.285],[14.8,.285],[15.35,.82],[16.65,.82],[17.5,.52]];
    let c=stops.at(-1)[1];
    for(let i=1;i<stops.length;i++){if(t<=stops[i][0]){const [a,x]=stops[i-1],[b,y]=stops[i];let u=Math.max(0,(t-a)/(b-a));u=u*u*(3-2*u);c=x+(y-x)*u;break;}}
    v.style.objectPosition=(ratio<1?100*Math.max(0,Math.min(1,(c-ratio/2)/(1-ratio))):50)+'% 52%';
  }
  v.ontimeupdate=()=>{pan(v.currentTime);if(v.currentTime>=11)$('#relight',p).hidden=false;};
  v.onended=()=>{voice.pause();$('#relight',p).hidden=false;};
  $('#relight',p).onclick=()=>{voice.pause();v.currentTime=11;resume();};
  $('#next',p).onclick=()=>{v.pause();closePanel();S.finale==='klaar'?openKistje():openFinale();};
  // Keep play() on the same trusted click as opening the finale, before any await or timer.
  resume();
}
function openKistje(){
  const p=openPanel(`<p class="eyebrow">Het kistje</p><h2>Nog één woord</h2><p class="lead">Open het kistje met je drie cijfers. Welk woord staat er achter op je cadeaukaart?</p><form id="kaartform"><label for="kaartwoord">Wachtwoord van de kaart</label><input id="kaartwoord" required autocomplete="off" autocapitalize="none" spellcheck="false"><p id="kaartfeedback" role="status"></p><button class="btn gold" type="submit">Open de laatste pagina</button></form>`);
  const form=$('#kaartform',p),input=$('#kaartwoord',p),feedback=$('#kaartfeedback',p);
  form.onsubmit=async e=>{
    e.preventDefault();
    const word=input.value.trim().toLowerCase();
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(word));
    if(!form.isConnected)return;
    if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')==='9a678eec124a7a276ffcf570eaa667e21cfbb846985852ed677e75767a55b868'){
      openGift();return;
    }
    feedback.textContent='Dat is niet het woord op de kaart. Kijk nog eens op de achterkant.';input.select();
  };
}
function fmtDate(iso){
  const d=new Date(iso+'T12:00:00');
  const dag=['zo','ma','di','wo','do','vr','za'][d.getDay()];
  const mnd=['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'][d.getMonth()];
  return {dag,num:d.getDate(),mnd,lang:`${dag} ${d.getDate()} ${mnd}`};
}
function openGift(){
  const allowed=[...(CFG.datums||[]),'later'];
  S.datums=S.datums.filter(d=>allowed.includes(d));
  const photos=[['springkasteel','Het roze springkasteel',-4],['ballenbad','Het blauwe ballenbad',3],['grijpautomaten','De roze grijpautomaten',-2],['glijbaan','In een bad vol gekleurde balletjes',4],['bubbels','Een kamer vol glanzende bubbels',-3]];
  const chips=(CFG.datums||[]).map(d=>{const f=fmtDate(d);return `<button class="chip ${S.datums.includes(d)?'on':''}" data-d="${d}"><small>${f.dag}</small><b>${f.num}</b><small>${f.mnd}</small></button>`}).join('');
  const p=openPanel(`
    <p class="eyebrow">Ons cadeau voor jou</p>
    <h2>WONDR Experience Amsterdam</h2>
    <img class="vriendinnenportret" src="assets/vier-vriendinnen.webp" width="900" height="525" alt="Jullie vieren als vrolijke animatiefiguren, net als op het kaartje uit het kistje.">
    <div class="photos">${photos.map(([n,alt,r])=>`<figure style="--r:${r}deg"><img src="assets/wondr/${n}.webp" alt="${alt} bij WONDR Amsterdam"></figure>`).join('')}</div>
    <p class="lead">Wanneer kun jij in 2027?</p>
    <div class="dates">${chips}<button class="chip ${S.datums.includes('later')?'on':''}" data-d="later">Of later…</button></div>
    <div id="wa-draft" class="wa-draft" hidden><label for="wa-text">Jouw bericht aan escaperoom / kruidvat</label><textarea id="wa-text" rows="4"></textarea><p>Kies in WhatsApp de groep <b>escaperoom / kruidvat</b> en tik zelf op versturen.</p><button class="btn" id="share">Open WhatsApp</button></div>
    <p class="place"><a href="${esc(CFG.wondrLink)}" target="_blank" rel="noopener">Meeuwenlaan 88, Amsterdam</a> · <a href="https://wondrexperience.com/ams/wondr-experience/" target="_blank" rel="noopener">Foto’s: WONDR</a></p>`);
  const share=$('#share',p),draft=$('#wa-draft',p),message=$('#wa-text',p);
  function prepare(){
    draft.hidden=!S.datums.length;
    const dates=S.datums.filter(d=>d!=='later').map(d=>new Intl.DateTimeFormat('nl-NL',{weekday:'long',day:'numeric',month:'long'}).format(new Date(d+'T12:00:00')));
    const when=dates.length?'Voor WONDR kan ik op '+new Intl.ListFormat('nl-NL').format(dates)+'.'+(S.datums.includes('later')?' Een latere datum kan ook.':''):'Zullen we voor WONDR een latere datum prikken?';
    message.value='Lieve meiden, wat een leuk cadeau! '+when+' Liefs, Sanne';
    share.disabled=false;
  }
  prepare();
  message.oninput=()=>{share.disabled=!message.value.trim();};
  $$('.chip',p).forEach(c=>c.onclick=()=>{
    const d=c.dataset.d; const i=S.datums.indexOf(d);
    if(i>=0) S.datums.splice(i,1); else S.datums.push(d);
    S.datums.sort(); save(); c.classList.toggle('on'); prepare();
  });
  share.onclick=()=>{
    window.open('https://wa.me/?text='+encodeURIComponent(message.value.trim()),'_blank','noopener');
  };
}

/* ---------- start ---------- */
function enter(first){
  const login=$('#login');
  const show=()=>{
    $('#stage').hidden=false; buildTable();
    if(!S.intro){
      setTimeout(()=>{
        const p=openPanel(`<p class="eyebrow">Missie 40</p><h2>Schuif maar aan</h2><p class="lead">Zeven dingen op tafel hebben iets voor je in petto. Kijk ook tussen de spulletjes in je tas.</p><button class="btn gold" id="go">Begin</button>`);
        $('#go',p).onclick=closePanel; onClose=()=>{ S.intro=true; save(); };
      },700);
    }
  };
  if(first){ login.classList.add('leave'); setTimeout(()=>login.remove(),800); show(); }
  else { login.remove(); show(); }
}
if(S.login) enter(false);
else{
  const f=$('#login-form'), i=$('#login-input');
  f.addEventListener('submit',e=>{
    e.preventDefault();
    const v=i.value.toLowerCase().replace(/[^a-z]/g,'');
    if(['vandijk','dijk','sannevandijk'].includes(v)){ S.login=true; save(); enter(true); }
    else{ shake(f); i.select(); }
  });
  setTimeout(()=>i.focus(),400);
}
})();
