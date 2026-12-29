(()=>{
'use strict';
const $=id=>document.getElementById(id);
const art={
home:'<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
book:'<path d="M3 20V5m0 9h18v6M7 14V9h11q3 0 3 3v2M3 18h18"/><circle cx="5" cy="11.5" r="2"/>',
bell:'<path d="M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 2v1"/>',
sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5"/>',
pay:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>',
mail:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
warn:'<path d="M10 4 2 18q-1 2 2 2h16q3 0 2-2L14 4q-2-3-4 0zM12 9v4m0 3v.2"/>',
ok:'<circle cx="12" cy="12" r="9.5"/><path d="m8 12 3 3 5-6"/>',
lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
close:'<path d="m6 6 12 12M18 6 6 18"/>',
settings:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>'
};
const ico=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art[k]+'</svg>';
const logo = '<img src="seasondeals-icon.png" width="180" height="180" alt="">';
$('brandmark').innerHTML=logo;$('settings').innerHTML=ico('settings');

const core=window.AdminCore, data=window.AdminOfferData, esc=core.escapeHtml;
art.grid='<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>';
const issueLabels={CHECKOUT_TEST:'Technische testmelding',CHECKOUT_NETWORK:'Verbinding met de boekingsservice mislukt',CHECKOUT_HTTP:'Boekingsservice heeft de aanvraag afgewezen',CHECKOUT_RESPONSE:'Onverwacht antwoord van de boekingsservice',CHECKOUT_LINK:'Betaallink of sessiestatus afgewezen',CHECKOUT_PRICE:'Bedrag wijkt af van getoonde prijs',CHECKOUT_UNKNOWN:'Checkoutfout',OFFER_NOT_FOUND:'Afgesproken aanbod ontbreekt na herstelpoging',SUPPLIER_TIMEOUT:'Leverancier reageerde niet op tijd',SUPPLIER_RESPONSE:'Leveranciersantwoord niet bruikbaar',MARGIN_BLOCKED:'Inkoopprijs past niet binnen minimummarge',MAPPING_INVALID:'Aanbodgegevens onvolledig',PRICING_INVALID:'Kosteninstellingen onvolledig',STAY_EXPIRED:'Verblijfsdatum verstreken',NOT_APPROVED:'Deal niet goedgekeurd'};
const dealLabel=d=>({active:'Actief',draft:'Concept',approved:'Goedgekeurd',rejected:'Afgewezen',inactive:'Inactief',paused:'Gepauzeerd',pending:'In behandeling',pending_approval:'Ter beoordeling',pending_review:'Ter beoordeling',submitted:'Ingediend',expired:'Verlopen',archived:'Gearchiveerd'})[d.status]||core.label(d.status);
const titles={checkout:'Betaalpagina aangemaakt',paid:'Betaling ontvangen',confirmed:'Hotel bevestigd',problem:'Boeking controleren',cancelled:'Boeking geannuleerd',signup:'Weekendalert aangemeld',idle:'Nog niet betaald'};
const icons={checkout:'pay',paid:'pay',confirmed:'ok',problem:'warn',cancelled:'close',signup:'mail',idle:'pay'};
const colors={checkout:'blue',paid:'',confirmed:'',problem:'red',cancelled:'red',signup:'blue',idle:'orange'};
const kinds=Object.keys(titles).filter(k=>k!=='idle');
const memberLabels={active:'Bevestigd',pending:'Nog niet bevestigd',unsubscribed:'Afgemeld'};
const labels={ads:'Google Ads',tip:'Weekendtip',home:'Vandaag',book:'Boekingen',bell:'Meldingen',manage:'Beheer',members:'Weekendalert',deals:'Deals',insights:'Boekingsinzichten',errors:'Foutmeldingen',find:'Zoeken',partners:'Partners',cash:'Financiën',tasks:'Actieoverzicht',vouchers:'Vouchers',margins:'Marges',payouts:'Uitbetalingen',campaign:'Weekendalert',journey:'Boekingsverloop'};
const main=$('main'),nav=$('nav'),sheet=$('sheet'),audio=$('sound'),zone='Europe/Amsterdam';
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const how='<p class="sm note install">Open deze pagina in Safari. Tik op <b>Deel</b> en daarna op <b>Zet op beginscherm</b>. Laat ‘Open als webapp’ aan als je die optie ziet. Open daarna de S op je beginscherm.</p>';
const read=(k,d='')=>{try{return localStorage.getItem(k)??d;}catch{return d;}};
const save=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};
const fmt=(v,opt)=>{const d=new Date(/^\d+$/.test(String(v))?+v:v);return !v||isNaN(d)?'—':d.toLocaleString('nl-NL',{timeZone:zone,...opt});};
const day=v=>fmt(v,{day:'2-digit',month:'2-digit',year:'numeric'});
const short=v=>fmt(v,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const time=v=>fmt(v,{hour:'2-digit',minute:'2-digit'});
const money=(n,c='EUR')=>{if(n==null||n===''||!Number.isFinite(+n))return '—';try{return Number(n).toLocaleString('nl-NL',{style:'currency',currency:c||'EUR'});}catch{return '—';}};

const btn=(a,t,cl='smallaction',icon='')=>'<button class="'+cl+'" data-act="'+esc(a)+'">'+(icon?ico(icon):'')+esc(t)+'</button>';
const row=(a,icon,title,sub='',right='',c='')=>'<button class="row" data-act="'+esc(a)+'"><span class="icon '+c+'">'+ico(icon)+'</span><span class="txt"><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span>'+(right?'<b class="amount">'+esc(right)+'</b>':'')+'</button>';
const group=(html,msg='Nog geen activiteit.')=>html?'<div class="group">'+html+'</div>':'<p class="sm note">'+esc(msg)+'</p>';
const pairs=rows=>'<div class="group meta">'+rows.map(([k,v])=>'<div class="line"><span>'+esc(k)+'</span><b>'+esc(v==null||v===''?'—':v)+'</b></div>').join('')+'</div>';
const tabs=(prefix,values,val)=>'<div class="tabs">'+Object.entries(values).map(([v,t])=>'<button data-act="'+prefix+':'+esc(v)+'" aria-pressed="'+(v===val)+'">'+esc(t)+'</button>').join('')+'</div>';
const search=(val,placeholder)=>'<form class="search" id="search"><input type="search" name="term" value="'+esc(val)+'" maxlength="96" placeholder="'+esc(placeholder)+'" aria-label="'+esc(placeholder)+'"><button class="primary">Zoek</button></form>';
const paged=(p,max)=>max>1?'<div class="line">'+(p>1?btn('page:'+(p-1),'‹ Vorige','see'):'<span></span>')+'<span class="sm">'+p+' van '+max+'</span>'+(p<max?btn('page:'+(p+1),'Volgende ›','see'):'<span></span>')+'</div>':'';
const intro=()=>'<div class="intro"><h1>'+labels[page]+'</h1>'+(page==='home'?'<span class="sm">'+esc(fmt(feed?.now||Date.now(),{weekday:'short',day:'numeric',month:'long'}))+'</span>':btn('refresh','Vernieuw','see'))+'</div>';
const header=()=>((['home','book','bell'].includes(page))?'':btn(page==='manage'?'home':'manage',page==='manage'?'‹ Overzicht':'‹ Beheer','see'))+intro();
let admin=null,feed=null,failed=false,page='home',p=1,query='',mode='all',list=[],seq=0,generation=0,dialog=0,lastFocus,snackTimer,refreshing=null,swReg=null,dev=null,pushBusy=false;
let play=read('sd.mobile.tone')==='on',clicked='',lastSeen=0;
function snack(text){clearTimeout(snackTimer);$('snack').textContent=text;$('snack').hidden=false;snackTimer=setTimeout(()=>$('snack').hidden=true,4100);}
function hide(){
  dialog++;$('veil').hidden=true;sheet.replaceChildren();$('chrome').inert=false;
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null;
}
function show(title,html){
  if($('veil').hidden)lastFocus=document.activeElement;
  sheet.innerHTML='<div class="top"><h2 id="modalTitle">'+esc(title)+'</h2><button class="round" data-act="close" aria-label="Sluiten">'+ico('close')+'</button></div>'+html;
  $('chrome').inert=true;$('veil').hidden=false;sheet.scrollTop=0;sheet.querySelector('button').focus({preventScroll:true});return ++dialog;
}
function login(msg=''){
  generation++;seq++;resetSuite();core.clearSession();admin=dev=feed=refreshing=null;list=[];p=1;mode='all';query='';lastSeen=0;failed=false;page='home';
  hide();nav.hidden=$('settings').hidden=$('snack').hidden=true;nav.replaceChildren();audio.pause();
  main.innerHTML='<section class="hero"><span class="label">SeasonDeals</span><h1>Welkom terug</h1><span class="fig">'+ico('lock')+'Beveiligde omgeving</span></section>'+
    '<h2 class="formhead">Inloggen</h2><p class="sm">Gebruik je account van het adminportaal.</p><form id="login" method="post"><label class="field" for="email">E-mailadres</label><input id="email" name="email" required type="email" inputmode="email" autocomplete="username" autocapitalize="none"><label class="field" for="password">Wachtwoord</label><input id="password" name="password" required type="password" autocomplete="current-password"><p role="alert" id="loginError" class="sm error sub">'+esc(msg)+'</p><button class="primary">Inloggen</button></form>'+(installed()?'':how);
  if(window.MobileLock?.has()){
    $('login').insertAdjacentHTML('beforebegin',btn('unlock','Ontgrendel met Face ID of toestelcode','primary','lock')+note('Alleen voor deze vergrendelde sessie.'));
  }
  main.scrollTop=0;
}
async function request(path,opts={}){
  const g=generation,ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),24000);
  try{
    const r=await core.request(path,{...opts,cache:'no-store',signal:ctrl.signal});
    if(g!==generation)throw Error('session');return r;
  }catch(e){if(g===generation&&path!=='/auth/login'&&(e.status===401||(path==='/auth/me'&&e.status===403)))login('Log opnieuw in met een actief beheerdersaccount.');throw e;}
  finally{clearTimeout(timer);}
}
async function mobile(action,payload={}){
  const r=await request('/admin-mobile',{method:'POST',body:JSON.stringify({action,payload})});
  if(!r||r.ok!==true)throw Error('mobile');return r;
}
async function start(){
  if(!sessionStorage.getItem(core.config.tokenKey))return login();
  try{
    const r=await request('/auth/me'),u=r.admin||r.data||r;
    if(!u||!['superadmin','platform_admin','admin'].includes(u.role)||u.is_active===false)return login('Dit account heeft geen toegang tot beheer.');
    admin=u;sessionStorage.setItem(core.config.userKey,JSON.stringify(u));
    lastSeen=Number(read('sd.mobile.seen.'+u.id))||0;
    nav.hidden=$('settings').hidden=false;go(launchPage());registerWorker();
  }catch{if(!admin&&sessionStorage.getItem(core.config.tokenKey))login('De administratie is tijdelijk niet bereikbaar. Probeer opnieuw.');}
}
document.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target;
  if(f.id==='login'){
    const b=f.querySelector('button');b.disabled=true;b.textContent='Inloggen…';$('loginError').textContent='';
    try{
      const r=await request('/auth/login',{method:'POST',body:JSON.stringify({email:f.elements.email.value.trim(),password:f.elements.password.value})});
      const token=r.auth_token||r.authToken||r.token;
      if(typeof token!=='string'||!token)throw Error('login');
      window.MobileLock?.clear();f.reset();sessionStorage.setItem(core.config.tokenKey,token);await start();
    }catch(err){if($('loginError'))$('loginError').textContent=err.status?'Controleer je inloggegevens en je beheerrechten.':'Inloggen is niet gelukt. Controleer je verbinding.';}
    finally{b.disabled=false;b.textContent='Inloggen';}
  }else if(f.id==='search'&&admin){query=f.elements.term.value.trim();p=1;reload(false);}
});
function navBar(){
  if(!admin)return;
  const n=feed&&lastSeen?feed.items.filter(e=>e.type!=='idle'&&e.at>lastSeen).length:0;
  nav.innerHTML=[['home','Overzicht'],['book','Boekingen'],['bell','Meldingen']].map(([k,t])=>'<button data-act="'+k+'" '+((k===page||k==='home'&&!['book','bell'].includes(page))?'aria-current="page"':'')+'>'+ico(k)+t+(k==='bell'&&n?'<span>'+Math.min(n,99)+(n>99?'+':'')+'</span>':'')+'</button>').join('');
}
function seen(){if(!feed||!admin)return;lastSeen=feed.now;save('sd.mobile.seen.'+admin.id,String(lastSeen));}
async function tone(){
  try{audio.currentTime=0;await audio.play();return true;}catch{snack('Tik op ‘Beluister kassageluid’ om geluid toe te staan.');return false;}
}
function refresh(){
  if(!admin)return;if(refreshing)return refreshing;
  const g=generation;
  refreshing=(async()=>{
    try{
      const result=await mobile('feed');
      if(!Array.isArray(result.items)||!(+result.now>0))throw Error('feed');
      if(g!==generation||!admin)return;
      const prev=feed;
      feed={now:+result.now,items:result.items.filter(e=>Object.hasOwn(titles,e.type)&&+e.id>0&&+e.at>0)};
      failed=false;
      if(prev&&!document.hidden&&feed.items.some(e=>e.type==='paid'&&!e.refunded&&e.at>prev.now&&!prev.items.some(a=>a.key===e.key))){
        snack('Nieuwe betaling ontvangen');if(play)tone();
      }
      if(!lastSeen||page==='bell'&&mode==='all'&&p===1)seen();
      if(['home','bell'].includes(page))renderFeed();if(page==='cash')cashView();
      navBar();if(clicked&&!busyWrite&&!pushBusy){const dest=clicked;clicked='';openNotice(dest);}
    }catch{if(g===generation&&admin){failed=true;if(['home','bell'].includes(page))renderFeed();if(page==='cash')cashView();}}
    finally{if(g===generation)refreshing=null;}
  })();
  return refreshing;
}
function eventRow(e){
  const name=e.refunded?'Betaling terugbetaald':titles[e.type];
  return row('event:'+e.key,icons[e.type],name,[e.detail,short(e.at)].filter(Boolean).join(' · '),e.type==='paid'?money(e.amount,e.currency):'',colors[e.type]);
}
function renderFeed(){
  let html=header();
  if(failed)html+='<p class="sm note error">Vernieuwen mislukt. '+(feed?'Laatste gegevens van '+short(feed.now)+'.':'Geen actuele cijfers beschikbaar.')+'</p>'+btn('refresh','Opnieuw proberen');
  if(!feed){main.innerHTML=html+(failed?'':'<p class="sm">Activiteit ophalen…</p>');return;}
  const recent=feed.items.filter(e=>e.type!=='idle');
  if(page==='home'){
    const payments=[...new Map(feed.items.filter(e=>e.type==='paid'&&!e.refunded&&day(e.at)===day(feed.now)).map(e=>[e.id,e])).values()];
    const valid=payments.every(e=>e.amount!=null&&e.amount!==''&&Number.isFinite(+e.amount)&&String(e.currency||'EUR').toUpperCase()==='EUR');
    const total=valid?money(payments.reduce((a,e)=>a+Math.round(+e.amount*100),0)/100):'—';
    html+='<button class="hero '+(total.length>=10?'large':'')+'" data-act="today"><span class="label">Online ontvangen</span><strong>'+esc(total)+'</strong><span class="fig">'+ico('pay')+payments.length+(payments.length===1?' betaling':' betalingen')+'</span></button>';
    if(!valid)html+='<p class="sm error">Geen betrouwbaar totaal in euro beschikbaar.</p>';
    html+=group(row('ads','chart','Google Ads','Kosten, betaalpagina’s en boekingen','','orange'));
    html+=btn('manage','Beheer','primary','grid')+'<div class="quick">'+btn('find','Zoeken','quickBtn','find')+btn('tasks','Acties','quickBtn','ok')+btn('cash','Omzet','quickBtn','chart')+'</div>'+btn('listen','Beluister kassageluid','tone','sound');
    html+='<div class="line"><h2>Laatste activiteit</h2>'+btn('bell','Bekijk alles','see')+'</div>'+group(recent.slice(0,4).map(eventRow).join(''),'Nog geen betalingen, boekingsmeldingen of aanmeldingen in de afgelopen 30 dagen.');
    html+='<div class="line"><span class="sm">Bijgewerkt om '+time(feed.now)+'</span>'+btn('refresh','Vernieuw','see')+'</div>';
    if(!installed()&&iphone)html+=how;
  }else{
    const filtered=mode==='all'?recent:feed.items.filter(e=>mode==='attention'?['problem','cancelled'].includes(e.type):e.type===mode);
    html+=tabs('mode',{all:'Alle meldingen',checkout:'Betaalpagina’s',paid:'Betaald',confirmed:'Bevestigd',attention:'Aandacht',signup:'Weekendalert',idle:'Niet betaald'},mode);
    html+='<p class="sm">Afgelopen 30 dagen · '+filtered.length+' '+(filtered.length===1?'melding':'meldingen')+'</p>';
    if(mode==='signup')html+=row('members','mail','Alle aanmeldingen','Testadressen staan apart en geven geen klantmelding.','','blue');
    html+=mode==='idle'?'<p class="sm sub">Minimaal 30 minuten zonder betaling. Deze pogingen geven geen pushmelding.</p>':'';
    html+='<div class="sub">'+group(filtered.slice((p-1)*25,p*25).map(eventRow).join(''),'Geen meldingen in deze selectie.')+'</div>'+paged(p,Math.ceil(filtered.length/25))+btn('settings','Meldingen instellen');
  }
  main.innerHTML=html;
}

function go(target){
  if(!admin||!Object.hasOwn(labels,target))return;resetSuite();
  hide();page=target;query='';p=1;mode='all';list=[];navBar();reload(true);
}
// SD-WEEKENDTIP-20261224. Public reads never carry an admin token.
function weekendData() {
  const base='https://xgrq-dkge-tace.n7e.xano.io/api:seasondeals-public';
  async function read(path,body) {
    const response=await fetch(base+path,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(20000),
      ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
    if(!response.ok)throw Error('Geen gegevens ontvangen.');
    return response.json();
  }
  const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Amsterdam'});
  const validDay=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  const nights=t=>(Date.parse(t.checkout)-Date.parse(t.checkin))/86400000;
  const same=(a,b)=>a.checkin===b.checkin&&a.checkout===b.checkout;
  const money=n=>'€'+n.toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2});
  function stays(d) {
    const p=d?.stay_policy;
    if(d?.source!=='provider_sync'||d.status!=='active'||d.is_active===false||d.deleted_at||
       !p?.enabled||p.mode!=='fixed-options'||p.guests!==2||!Array.isArray(p.options))return [];
    const now=today();
    return p.options.filter(o=>validDay(o?.checkin)&&validDay(o.checkout)&&o.checkin>=now&&nights(o)>0)
      .sort((a,b)=>a.checkin.localeCompare(b.checkin)||a.checkout.localeCompare(b.checkout));
  }
  function photos(d) {
    return (Array.isArray(d.images)?d.images:[]).slice(0,5).map((src,i)=>({src,i}))
      .filter(p=>typeof p.src==='string'&&/^https:\/\/static\.cupid\.travel\/[a-z0-9._/-]+$/i.test(p.src));
  }
  function dates(t) {
    const a=new Date(t.checkin), b=new Date(t.checkout), day=(d,opt)=>d.toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',timeZone:'UTC',...opt}).replace(/\./g,'');
    const start=day(a,t.checkin.slice(0,7)===t.checkout.slice(0,7)?{}:{month:'short',...(t.checkin.slice(0,4)!==t.checkout.slice(0,4)?{year:'numeric'}:{})});
    return start[0].toUpperCase()+start.slice(1)+' – '+day(b,{month:'long',year:'numeric'});
  }
  async function quote(t) {
    const r=await read('/supplier/production/stay-options',{deal_id:t.deal_id,stay:{checkin:t.checkin,checkout:t.checkout,guests:2,calendar:true}});
    const now=Date.now(),o=r?.options?.[0],checked=r?.price_checked_at??r?.checked_at;
    if(r?.status!=='available'||r.deal_id!==t.deal_id||!same(r,t)||r.nights!==nights(t)||r.guests!==2||
       r.currency!=='EUR'||r.can_book!==false||!Number.isFinite(r.valid_until)||!Number.isFinite(r.checked_at)||
       !Number.isFinite(checked)||checked>now+5000||checked<now-300000||r.checked_at>now+5000||
       r.valid_until<=now+1000||r.valid_until<=r.checked_at||r.valid_until-r.checked_at>60000||
       !Array.isArray(r.options)||!Number.isFinite(o?.price)||o.price<=0||
       ![o.board,o.cancellation,o.room].every(s=>typeof s==='string'&&s.trim())||
       !Array.isArray(o.local_fees)||o.local_fees.some(f=>f?.currency!=='EUR'||!Number.isFinite(f.amount)||f.amount<0))return null;
    const local=o.local_fees.reduce((sum,f)=>sum+Math.round(f.amount*100),0)/100;
    return {price:o.price,local,board:o.board,cancellation:o.cancellation,until:Math.min(r.valid_until,checked+300000)};
  }
  return {read,stays,same,dates,money,quote,photos,nights};
}

async function weekendEditor(s){
  if(!core.canReview(admin))throw Error('Beheerrechten vereist.');
  const api=weekendData(),active=()=>seq===s&&page==='tip'&&core.canReview(admin);
  const [stored,items]=await Promise.all([api.read('/weekendtip'),api.read('/deals').catch(()=>[])]);
  if(!active())return;
  const title=d=>(d.city||'')+' · '+(d.hotel_name||d.title);
  const deals=(Array.isArray(items)?items:items?.items||[]).filter(d=>api.stays(d).length&&api.photos(d).length).sort((a,b)=>title(a).localeCompare(title(b),'nl'));
  const current=deals.find(d=>d.id===stored.deal_id);
  const existing=current&&api.stays(current).some(o=>api.same(o,stored));
  main.innerHTML=header()+note(stored.enabled?(existing?'Ingeschakeld · '+title(current)+' · '+api.dates(stored):'Ingeschakeld, maar het opgeslagen verblijf is niet gevonden. Kies een nieuw verblijf of zet de tip uit.'):'Uitgeschakeld. Kies een verblijf om de tip weer te tonen.')+
    '<div id="tipEditor"><label>Hotel<select id="tipHotel"></select></label><label>Verblijf voor twee<select id="tipStay"></select></label>'+
    '<label>Kop op de homepage<input id="tipTitle" type="text" maxlength="100" required></label>'+
    '<fieldset><legend>Eerste foto</legend><div id="tipImages"></div></fieldset>'+
    '<p class="sm note" id="tipPrice" role="status"></p><button id="tipCheck" class="smallaction">Prijs opnieuw bekijken</button>'+
    '<button id="tipSave" class="primary" disabled>Opslaan en tonen</button></div>'+
    (stored.enabled?'<button id="tipOff" class="smallaction">Weekendtip uitschakelen</button>':'');
  function confirmTip(t,summary,expires){
    if(!active()||busyWrite)return;
    actionBox(t.enabled?'Weekendtip publiceren?':'Weekendtip uitzetten?',note(summary),()=>{
      if(!active())return;
      if(t.enabled&&Date.now()>=expires){hide();snack('Controleer de prijs opnieuw.');check();return;}
      writeOnce(async()=>{
        const latest=await api.read('/weekendtip');
        if(!active()||Object.keys(stored).some(k=>stored[k]!==latest[k]))throw Error('Vernieuw de tip.');
        const result=await send('/weekendtip',t);
        if(!result||Object.keys(t).some(k=>result[k]!==t[k]))throw Error('Niet bevestigd.');
        return result;
      },t.enabled?'Weekendtip opgeslagen':'Weekendtip uitgezet');
    },t.enabled?'Publiceren':'Uitzetten');
  }
  if($('tipOff'))$('tipOff').onclick=()=>confirmTip({...stored,enabled:false},'De tip verdwijnt van de homepage. De hoteldeal blijft gewoon beschikbaar.');
  if(!deals.length){$('tipEditor').innerHTML=note('Geen hotelverblijven geladen. Probeer het later opnieuw.',true);return;}
  const hotel=$('tipHotel'),stay=$('tipStay'),headline=$('tipTitle'),images=$('tipImages'),price=$('tipPrice'),saveButton=$('tipSave'),retry=$('tipCheck');
  deals.forEach(d=>hotel.add(new Option(title(d),d.id)));
  if(current)hotel.value=current.id;
  let d,options,version=0,quote=null;
  function select(){
    d=deals[hotel.selectedIndex];options=api.stays(d);
    const original=d.id===stored.deal_id;
    stay.replaceChildren(...options.map((o,i)=>new Option(api.dates(o)+' · '+api.nights(o)+(api.nights(o)===1?' nacht':' nachten'),i)));
    if(original&&existing)stay.selectedIndex=options.findIndex(o=>api.same(o,stored));
    headline.value=original?stored.headline:('Samen een nachtje naar '+(d.city||d.hotel_name)+'?').slice(0,100);
    const photos=api.photos(d),first=(original&&photos.find(p=>p.i===stored.photo))||photos[0];
    images.innerHTML=photos.map(p=>'<label><input type="radio" name="tipPhoto" value="'+p.i+'" aria-label="Foto '+(p.i+1)+'" '+(first===p?'checked':'')+'><img alt="" referrerpolicy="no-referrer" src="'+esc(p.src)+'"></label>').join('');
    check();
  }
  function selection(){
    const o=options[stay.selectedIndex];
    return {enabled:true,deal_id:d.id,checkin:o.checkin,checkout:o.checkout,headline:headline.value.trim(),photo:Number(images.querySelector(':checked').value)};
  }
  async function check(){
    const v=++version;
    quote=null;saveButton.disabled=retry.disabled=true;
    price.textContent='Prijs en beschikbaarheid controleren…';
    const result=await api.quote(selection()).catch(()=>null);
    if(!active()||v!==version)return;
    retry.disabled=false;quote=result;
    if(!quote){price.textContent='Geen actuele prijs bevestigd. Kies een andere datum of probeer het opnieuw.';return;}
    price.textContent=api.money(quote.price)+' online voor twee'+(quote.local?' + '+api.money(quote.local)+' ter plaatse':'')+'. De homepage werkt de prijs automatisch bij.';
    saveButton.disabled=false;
  }
  hotel.onchange=select;stay.onchange=check;retry.onclick=check;
  saveButton.onclick=()=>{
    if(!active()||!headline.reportValidity())return;
    if(!headline.value.trim()){headline.focus();snack('Vul de kop in.');return;}
    if(!quote||quote.until<=Date.now()){check();snack('De prijs wordt vernieuwd. Controleer deze en sla opnieuw op.');return;}
    const t=selection();
    confirmTip(t,title(d)+' · '+api.dates(t)+' · '+t.headline+' · '+price.textContent,quote.until);
  };
  select();
}

function manage(){
 const item=(a,i,t,c='',k='')=>row(a,i,t,c,'',k);
 return group(item('find','find','Zoeken','Order, gast, voucher, hotel of deal')+item('tasks','ok','Actieoverzicht','Wat vraagt je aandacht?','',''))+
 '<h2 class="sub">Aanbod</h2>'+group((core.canReview(admin)?item('tip','grid','Weekendtip','Hotel, datum, tekst en foto op de homepage','orange'):'')+item('deals','book','Deals beheren','Bewerken, pauzeren en goedkeuren')+item('import','plus','Nuitée','Zoek hotels, vergelijk prijzen en importeer','orange')+item('partners','home','Partners','Gegevens, accounts en goedkeuring'))+
 '<h2 class="sub">Klanten</h2>'+group(item('book','book','Boekingen','Bestellingen en afhandeling')+item('vouchers','ticket','Vouchers','Aanmaken, controleren en inwisselen','orange')+item('members','mail','Weekendalert','Aanmeldingen en boekingsgeschiedenis','blue')+item('campaign','bell','Campagne','Planning en verzendingen','blue'))+
 '<h2 class="sub">Resultaten</h2>'+group(item('ads','chart','Google Ads','Campagneresultaten en boekingen','orange')+item('cash','chart','Financiën','Omzet, marges en uitbetalingen')+item('insights','pay','Boekingsinzichten','Van boekklik tot hotelbevestiging')+item('errors','warn','Foutmeldingen','Onderzoeken en afhandelen','red')+item('settings','settings','Instellingen','Meldingen, geluid en account','orange'));
}
async function orders(term='',nr=1,paid=true){
  const q=new URLSearchParams({scope:'production',date_from:'0',date_to:'4102444799999',page:String(nr),per_page:'25'});
  if(term)q.set('search',term.replace(/^#/,''));
  if(paid)q.set('status',paid===true?'paid':paid);
  const r=data.normalize(await request('/orders?'+q)),items=data.normalize(r.items),meta=data.normalize(r.pagination)||r;
  const pages=Number(meta.total_pages??meta.pageTotal);
  if(r.scope!=='production'||!Array.isArray(items)||!Number.isSafeInteger(pages)||pages<0)throw Error('orders');
  return {items:items.filter(i=>!data.isTest(i)&&(!paid||i.payment_status===(paid===true?'paid':paid))),pages:Math.max(1,pages)};
}
async function pages(type,g,days=7){
  let cursor=0;const rows=[];
  for(let i=0;i<100;i++){
    const members=type==='members';
    const path=members?'/admin-activity?view=members&before_id=':type==='insights'?'/booking-insights?days='+days+'&after_id=':'/supplier-checkout-incidents?environment=production&after_id=';
    const r=await request(path+cursor);
    if(!Array.isArray(r.items)||type==='incidents'&&r.environment!=='production'||!members&&typeof r.has_more!=='boolean'||members&&r.next==null)throw Error('response');
    if(g!==generation)throw Error('session');
    rows.push(...r.items.filter(x=>!data.isTest(x)));
    const next=Number(members?r.next:r.next_cursor);
    if(members?next===0:!r.has_more)return rows;
    if(!Number.isSafeInteger(next)||next<=0||(members?cursor&&next>=cursor:next<=cursor))throw Error('cursor');
    cursor=next;
  }
  throw Error('partial');
}
const orderRow=o=>row('order:'+o.id,'book',o.hotel_name||o.deal_title||'Order #'+o.id,'#'+o.id+' · '+(o.customer_name||'Gast')+' · '+day(o.checkin),money(o.total_amount,o.currency));
function orderDetail(o){
  const events=(feed?.items||[]).filter(e=>e.id===o.id&&e.type!=='signup').map(e=>e.type);
  const booking=events.includes('cancelled')||['cancelled','canceled'].includes(o.status)?'Geannuleerd':events.includes('problem')?'Controle nodig':events.includes('confirmed')?'Bevestigd':'Geen bevestiging in het activiteitsoverzicht';
  const paid=({paid:'Betaald',refunded:'Terugbetaald',pending_payment:'Nog niet betaald',pending:'In afwachting'})[o.payment_status]||o.payment_status;
  show('Order #'+o.id,'<h3>'+esc(o.hotel_name||o.deal_title||'Verblijf')+'</h3><div class="big">'+esc(money(o.total_amount,o.currency))+'</div>'+pairs([['Betaling',paid],['Betaald op',short(o.paid_at)],['Hotel',booking],['Aankomst',day(o.checkin)],['Vertrek',day(o.checkout)],['Gasten',o.guests],['Naam',o.customer_name],['E-mailadres',o.customer_email],['Telefoon',o.customer_phone],['Deal',o.deal_title]])+
    btn('recovery:'+o.id,'Boeking afhandelen','primary')+btn('timeline:'+o.id,'Boekingsverloop')+btn('voucher:'+o.id,'Voucher controleren')+(o.deal_id?btn('edit:'+o.deal_id,'Deal bekijken'):''));
}
async function memberDetail(m){
  models.member=m;
  const body='<h3>'+esc(m.name||m.email)+'</h3>'+pairs([['E-mailadres',m.email],['Status',memberLabels[m.status]],['Plaats',m.city],['Aanmelding',short(m.created)],['Bevestigd',short(m.confirmed)],['Afgemeld',short(m.stopped)],['Verzonden',m.sent],['Laatste verzending',short(m.last)]])+'<div class="line"><h2>Boekingen</h2></div>';
  const id=show('Weekendalert',body+'<p class="sm" id="history">Boekingen ophalen…</p>');
  try{
    const r=await request('/admin-activity?view=history&member_id='+Number(m.id));
    if(id!==dialog)return;
    $('history').outerHTML=group(r.items.map(o=>row('lookup:'+o.id,'book',o.title||'Order #'+o.id,day(o.checkin)+' · '+({refunded:'Terugbetaald',confirmed:'Bevestigd',cancelled:'Geannuleerd',paid:'Betaald'})[o.state])).join(''),'Geen betaalde boekingen gevonden.')+btn('members','Alle aanmeldingen')+(m.status!=='unsubscribed'&&core.canReview(admin)?btn('unsub:'+Number(m.id),'Aanmelding stopzetten','smallaction danger'):'');
  }catch{if(id===dialog)$('history').textContent='Boekingen konden niet worden opgehaald.';}
}
async function lookup(id,member=false){
  const d=show(member?'Aanmelding':'Boeking','<p class="sm">Gegevens ophalen…</p>');
  try{
    const rows=member?await pages('members',generation):(await orders(String(id),1,false)).items;
    if(d!==dialog)return;
    const record=rows.find(x=>+x.id===+id);
    if(record)return member?memberDetail(record):orderDetail(record);
    show('Geen gegevens','<p class="sm">Het gekoppelde record is niet meer beschikbaar in dit overzicht.</p>'+(member?btn('members','Naar aanmeldingen'):btn('timeline:'+id,'Bekijk boekingsverloop')));
  }catch{if(d===dialog)show('Laden mislukt',btn((member?'subscriber:':'lookup:')+id,'Opnieuw proberen'));}
}
function openNotice(k){
  if(k==='test'){snack('Proefmelding geopend');return;}
  if(!/^(checkout|paid|confirmed|signup|cancelled|problem|idle)-[1-9]\d*$/.test(k))return;
  const [type,id]=k.split('-');
  if(type==='signup')return lookup(id,true);
  if(type==='checkout')return show('Betaalpagina aangemaakt',note('Stripe heeft een betaalpagina aangemaakt voor order #'+id+'. Bekijk de order voor de actuele betaalstatus.')+btn('lookup:'+id,'Open order','primary')+btn('timeline:'+id,'Bekijk boekingsverloop'));
  if(type==='idle')return show('Niet betaald','<p class="sm">Voor order #'+id+' was na 30 minuten nog geen betaling geregistreerd.</p>'+btn('timeline:'+id,'Bekijk boekingsverloop'));
  lookup(id);
}
function dealDetail(d){
  show('Deal #'+d.id,'<h3>'+esc(d.title||d.hotel_name||'Verblijf')+'</h3>'+pairs([['Hotel',d.hotel_name||d.hotel?.name],['Status',dealLabel(d)],['Bron',d.source==='provider_sync'?'Leverancier':'Partner'],['Actief',d.is_active?'Ja':'Nee'],['Prijs in beheer',money(d.price,d.currency)]])+'<p class="sm">Controleer de actuele prijs en beschikbaarheid in de deal.</p>'+btn('edit:'+d.id,'Openen en bewerken','primary')+dealActions(d));
}
// Keep test statistics separate from customer records, actions and exports.
const testSlot='<div id="alertTests" role="status"><p class="sm sub">Testaanmeldingen ophalen…</p></div>';
function testSummary({tests}){
  const {total,active,pending,unsubscribed}=tests;
  if(![total,active,pending,unsubscribed].every(n=>Number.isSafeInteger(n)&&n>=0)||active+pending+unsubscribed!==total)throw Error('counts');
  if(!total)return '';
  const status=total===1?(active?'Bevestigd':pending?'Nog niet bevestigd':'Afgemeld'):
    active+' bevestigd · '+pending+' in afwachting · '+unsubscribed+' afgemeld';
  return '<p class="sm note"><b>'+total+(total===1?' testaanmelding':' testaanmeldingen')+' · '+status+'</b><br>Testadressen tellen niet mee bij klanten en geven geen klantmelding.</p>';
}
async function showTests(slot,renew){
  if(renew||!models.alertTests)models.alertTests=request('/weekend-alert-insights').then(testSummary)
    .catch(()=>note('Testaanmeldingen tijdelijk niet beschikbaar. Tik op Vernieuw om opnieuw te proberen.',true));
  const html=await models.alertTests;
  if(slot.isConnected)slot.innerHTML=html;
}
function directory(){
  const m=page==='members', needle=query.toLocaleLowerCase('nl').replace(/^#/,'');
  const filtered=list.filter(d=>{
    const f=m?d.status:d.is_active&&d.status==='active'?'active':'other';
    return (mode==='all'||mode===f||(!m&&mode===d.status))&&[d.id,d.email,d.name,d.city,d.title,d.hotel_name,d.hotel?.name].filter(Boolean).join(' ').toLocaleLowerCase('nl').includes(needle);
  });
  const result=filtered.slice((p-1)*25,p*25).map(d=>m?row('member:'+d.id,'mail',d.name||d.email,[d.name&&d.email,memberLabels[d.status],short(d.created)].filter(Boolean).join(' · '),'',d.status==='active'?'':'blue'):
    row('deal:'+d.id,'book',d.title||d.hotel_name||'Deal #'+d.id,'#'+d.id+' · '+dealLabel(d)+' · '+(d.source==='provider_sync'?'Leverancier':'Partner'),'',d.is_active?'':'orange')).join('');
  return (m?testSlot+btn('campaign','Campagne en export'):('<div class="duo">'+btn('import','Nuitée','smallaction','find')+(core.canReview(admin)?btn('newDeal','Nieuwe deal','smallaction','plus'):'')+'</div><p class="sm">Veeg naar links om te pauzeren of naar rechts om te beoordelen.</p>'))+search(query,m?'Naam, e-mail of plaats':'Hotel, titel of nummer')+tabs('mode',m?{all:'Alle',active:'Bevestigd',pending:'In afwachting',unsubscribed:'Afgemeld'}:{all:'Alle',active:'Actief',draft:'Concept',pending_approval:'Te beoordelen',other:'Overige'},mode)+
    '<p class="sm">'+filtered.length+' van '+list.length+(m?(list.length===1?' klantaanmelding':' klantaanmeldingen'):' deals in beheer')+'</p><div class="sub">'+group(result,'Geen resultaten gevonden.')+'</div>'+paged(p,Math.ceil(filtered.length/25));
}
// Ads is a separate view of the existing order IDs. No tracking identifiers are stored on this device.
const jakCampaign='hotel_jakarta_jan2027';
const isAds=r=>/^google$/i.test(String(r.source||'').trim())&&/^(cpc|ppc|paid_search)$/i.test(String(r.medium||'').trim());
const jakGroups=new Map([['198431015170','Hotel Jakarta'],['201853822726','Wellness en samen weg']]);
function adGroupKey(r){
 const [name,id,...extra]=String(r.campaign||'').trim().split('|');
 return isAds(r)&&+r.deal_id===281&&name===jakCampaign&&!extra.length&&jakGroups.has(id)?id:'';
}
const campaignKey=r=>adGroupKey(r)?jakCampaign:String(r.campaign||'').trim()||'Zonder campagnenaam';
function adGroups(rows){
 const groups=new Map([...jakGroups,['','Niet toegewezen']].map(([id,label])=>[id,{label,rows:[]}]));
 const owner=new Map();
 for(const r of rows){
   const key=adGroupKey(r),id=+r.order_id;
   if(!key||!validID(id))continue;
   owner.set(id,owner.has(id)&&owner.get(id)!==key?'':key);
 }
 for(const r of rows)groups.get(owner.get(+r.order_id)??adGroupKey(r)).rows.push(r);
 return [...groups.values()].map(g=>({label:g.label,attempts:g.rows.length,...adOrders(g.rows)}));
}
function byChannel(rows){
 const owner=new Map();
 for(const r of rows)if(validID(r.order_id)&&isAds(r)&&!owner.has(+r.order_id))owner.set(+r.order_id,campaignKey(r));
 return r=>owner.get(+r.order_id)||(isAds(r)?campaignKey(r):'');
}
function adOrders(rows){
 const orders=new Map();
 for(const r of rows){
   if(!validID(r.order_id))continue;
   const id=+r.order_id,o=orders.get(id)||{id};
   o.ready ||= !!r.checkout_created;
   o.paid ||= !!r.payment_confirmed;
   o.confirmed ||= !!r.booking_confirmed;
   o.refund ||= r.status==='refunded';
   if(r.payment_confirmed&&r.amount!=null&&r.amount!==''&&Number.isFinite(+r.amount))o.cents=Math.round(+r.amount*100);
   orders.set(id,o);
 }
 const unique=[...orders.values()],paid=unique.filter(o=>o.paid&&!o.refund);
 return {unique,ready:unique.filter(o=>o.ready),paid,booked:paid.filter(o=>o.confirmed),refunds:unique.filter(o=>o.refund)};
}
async function adMargin(booked,s){
 if(!booked.length)return {total:0,estimate:false};
 const ids=new Set(booked.map(o=>o.id)),found=new Map();
 for(let n=1;n<=100;n++){
   const q=new URLSearchParams({page:String(n),per_page:'25',provider_slug:' ',environment:'production',booking_status:' ',search:' '});
   const r=data.normalize(await request('/supplier-bookings?'+q));
   if(seq!==s)throw Error('session');
   const x=data.normalize(r.data),y=data.normalize(r.result);
   const rows=[r,data.normalize(r.items),x,data.normalize(x?.items),y,data.normalize(y?.items)].find(Array.isArray);
   if(!rows)throw Error('margins');
   for(const b of rows){
     if(!ids.has(+b.order_id)||b.environment!=='production'||data.isTest(b)||b.booking_status!=='confirmed')continue;
     if(found.has(+b.order_id)||b.seasondeals_margin==null||b.seasondeals_margin===''||!Number.isFinite(+b.seasondeals_margin)||String(b.currency||'EUR').toUpperCase()!=='EUR')return null;
     found.set(+b.order_id,b);
   }
   if(n>=Number(r.total_pages||r.pageTotal||1))break;
 }
 if(found.size!==ids.size)return null;
 const matches=[...found.values()];
 return {total:matches.reduce((v,r)=>v+Math.round(+r.seasondeals_margin*100),0),estimate:matches.some(b=>!settled(b))};
}
async function adsView(s){
 const [rows,mobileData]=await Promise.all([pages('insights',generation,30),mobile('feed').catch(()=>null)]);
 if(seq!==s)return '';
 const channel=byChannel(rows),keys=[jakCampaign,...new Set(rows.map(channel).filter(k=>k&&k!==jakCampaign))];
 const name=keys.includes(models.adKey)?models.adKey:jakCampaign;
 models.adKeys=keys;
 const primary=name===jakCampaign;
 const selected=rows.filter(r=>channel(r)===name).sort((a,b)=>+b.created_at-+a.created_at);
 const a=adOrders(selected),stats=mobileData?.ads;
 const ad=stats?.campaign===name&&Number.isSafeInteger(stats.cents)&&stats.cents>=0&&stats.at>0?stats:null;
 const margin=await adMargin(a.booked,s).catch(()=>null);
 if(seq!==s)return '';
 const now=mobileData?.now||Date.now(),ended=now>=Date.parse('2027-01-08T00:00:00+01:00');
 const covers=primary&&now>=Date.parse('2026-12-29T00:00:00+01:00')&&now-Date.parse('2026-12-29T00:00:00+01:00')<=30*86400000;
 const stale=ad&&now-ad.at>7*3600000&&(!ended||ad.at<Date.parse('2027-01-07T18:00:00+01:00'));
 const result=ad&&covers&&margin&&!a.refunds.length&&a.paid.length===a.booked.length&&!stale?margin.total-ad.cents:null;
 const revenue=a.paid.every(o=>Number.isSafeInteger(o.cents))?a.paid.reduce((sum,o)=>sum+o.cents,0):null;
 const amount=v=>v==null?'—':euro(v);
 const number=v=>Number.isInteger(v)?v.toLocaleString('nl-NL'):'—';
 const stat=(label,value)=>'<div><span>'+esc(label)+'</span><b>'+esc(value)+'</b></div>';
 const title=k=>k===jakCampaign?'Hotel Jakarta Amsterdam':k;
 let html='<div class="adsPane">';
 if(keys.length>1)html+='<label class="field">Campagne<select id="adsPick">'+keys.map((k,i)=>'<option value="'+i+'" '+(name===k?'selected':'')+'>'+esc(title(k))+'</option>').join('')+'</select></label>';
 html+='<div class="adsCard"><div class="adsCaption">'+(primary?'29 dec 2026 – 7 jan 2027':'Afgelopen 30 dagen')+'</div><h2>'+esc(title(name))+'</h2>'+
   '<div class="adNumbers">'+stat('Advertentiekosten',amount(ad?.cents))+stat(margin?.estimate?'Geschat resultaat':'Na advertentiekosten',amount(result))+'</div>';
 if(primary&&ad)html+='<progress aria-label="Besteed van €150" value="'+ad.cents+'" max="15000"></progress><div class="adsCaption">'+esc(euro(15000-ad.cents))+' over van €150</div>';
 html+='</div><div class="adsGrid">'+stat('Vertoningen',number(ad?.impressions))+stat('Klikken',number(ad?.clicks))+stat('Bezoekers¹',number(ad?.visitors))+stat('Per klik',ad?.clicks?euro(ad.cents/ad.clicks):'—')+'</div>';
 html+=ad?'<p class="sm sub">Google Ads · gemeten op '+esc(short(ad.at))+(stale?' · verouderd':'')+'</p>':note('Nog geen advertentiecijfers beschikbaar.');
 html+='<p class="sm sub">¹ Unieke bezoekers met een meting in Analytics. Een streepje betekent dat het cijfer ontbreekt.</p>';
 html+=section('Van boekpoging tot verblijf','<p class="sm">SeasonDeals · laatste 30 dagen · '+esc(time(now))+'</p>'+pairs([
 ['Boekpogingen',selected.length],['Betaalpagina klaar',a.ready.length],['Nog niet betaald',a.ready.filter(o=>!o.paid&&!o.refund).length],
 ['Betaald',a.paid.length],['Hotel bevestigd',a.booked.length],['Terugbetaald',a.refunds.length],['Pogingen met fouten',selected.filter(r=>r.technical_error).length]
 ]));
 if(primary)html+=section('Per advertentiegroep',adGroups(selected).map(g=>
   '<h3>'+esc(g.label)+'</h3>'+pairs([['Boekpogingen',g.attempts],['Betaalpagina klaar',g.ready.length],['Betaald en bevestigd',g.booked.length]])
 ).join('')+'<p class="sm sub">Bij een ontbrekend of tegenstrijdig groepslabel blijft de boeking zonder toewijzing.</p>');
 html+=section('Opbrengst',pairs([['Betaalde omzet',amount(revenue)],['Marge van bevestigde orders',amount(margin?.total)],['Kosten per bevestiging',ad&&covers&&a.booked.length?euro(ad.cents/a.booked.length):'—']]));
 html+=note('Per order één telling. Resultaat is de bevestigde marge min de gemeten advertentiekosten, vóór vaste lasten en belasting.'+
 (margin?.estimate?' De betaalkosten zijn nog geschat.':'')+(result==null?' Geen resultaat bij ontbrekende of verouderde cijfers, afwijkende perioden, terugbetalingen of openstaande bevestigingen.':''));
 const status={unpaid:'Nog niet betaald',booked:'Hotel bevestigd',paid:'Betaald',refunded:'Terugbetaald',failed:'Fout',cancelled:'Teruggekeerd',started:'Gestart',changed:'Aanbod gewijzigd',redirect:'Doorverwezen'};
 list=selected;
 html+=section('Recente boekpogingen',sliceRows(selected,r=>row('attempt:'+selected.indexOf(r),r.technical_error?'warn':'book',r.hotel_name||'Hotel',short(r.created_at)+(r.order_id?' · #'+r.order_id:''),status[r.status]||'In behandeling'),'Nog geen boekpogingen met dit campagnelabel.'));
 return html+btn('settings','Pushmeldingen instellen','smallaction','bell')+'</div>';
}
main.addEventListener('change',e=>{
 if(e.target.id!=='adsPick'||page!=='ads')return;
 models.adKey=models.adKeys[Number(e.target.value)];p=1;reload(true);
});


function insights(rows){
  list=rows;
  const distinct=k=>new Set(rows.filter(r=>r[k]&&r.order_id).map(r=>r.order_id)).size;
  return tabs('mode',{all:'7 dagen',today:'1 dag',month:'30 dagen'},mode)+
    pairs([['Boekpogingen',rows.length],['Betaalpagina klaar',distinct('checkout_created')],['Betaalde orders',distinct('payment_confirmed')],['Hotel bevestigd',distinct('booking_confirmed')],['Pogingen met fouten',rows.filter(r=>r.technical_error).length]])+
    '<p class="sm note">Je ziet unieke orders per stap en het totale aantal pogingen. Gemarkeerde tests tellen niet mee.</p>'+conversion(rows)+attempts(rows);
}

async function reload(fetchList=true){
  const s=++seq;main.scrollTop=0;
  if(page==='home'||page==='bell'){
    if(page==='bell'&&mode==='all'&&p===1)seen();navBar();renderFeed();if(fetchList)refresh();return;
  }
  main.innerHTML=header()+'<p class="sm" role="status">Gegevens ophalen…</p>';
  try{
    let body;
    if(page==='tip'){await weekendEditor(s);return;}
    if(page==='manage')body=manage();
    if(page==='cash'){cashView();if(fetchList)refresh();return;}
    if(['find','tasks','partners','vouchers','margins','payouts','errors','campaign','journey'].includes(page))body=await suiteView(s,fetchList);
    if(page==='book'){
      const r=await orders(query,p,mode==='all'?true:mode==='refund'?'refunded':false);if(s!==seq)return;list=r.items;
      body=search(query,'Naam, e-mail of ordernummer')+tabs('mode',{all:'Betaald',refund:'Terugbetaald',any:'Alle orders'},mode)+'<p class="sm">Klantorders · productie</p><div class="sub">'+group(list.map(orderRow).join(''),'Geen boekingen voor deze selectie.')+'</div>'+paged(p,r.pages)+btn('cash','Omzet en marges');
    }
    if(['members','deals'].includes(page)){
      if(fetchList){
        const all=page==='members'?await pages('members',generation):(await data.all('/deals')).filter(r=>!data.isTest(r));
        if(s!==seq)return;list=all;
      }
      body=directory();
    }
    if(page==='ads')body=await adsView(s);
    if(page==='insights'){
      const records=await pages('insights',generation,mode==='today'?1:mode==='month'?30:7);
      if(seq!==s)return;
      const channel=byChannel(records);
      body=tabs('channel',{other:'Overige kanalen',all:'Alle kanalen'},models.channel||'other')+
       (models.channel==='all'?'':btn('ads','Naar Google Ads','see'))+insights(models.channel==='all'?records:records.filter(r=>!channel(r)));
    }
    
    if(seq===s){
      main.innerHTML=header()+body;
      if(page==='find'&&!query)main.querySelector('input')?.focus();
      if(page==='members'||page==='campaign')showTests($('alertTests'),fetchList);
    }
  }catch(e){
    if(s!==seq)return;
    if(e.status===401)return login('Log opnieuw in met je beheeraccount.');
    main.innerHTML=header()+'<p class="sm error note">Dit overzicht kon niet volledig worden opgehaald.</p>'+btn('refresh','Opnieuw proberen')+btn('manage','Terug naar beheer');
  }
}

let workerPromise=null;
function registerWorker(){
  if(!('serviceWorker' in navigator))return Promise.resolve(null);
  if(!workerPromise)workerPromise=navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    .then(()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,fail)=>setTimeout(()=>fail(Error('worker timeout')),6000))])).then(reg=>{if(reg.scope!==new URL('./',location.href).href)throw Error('scope');swReg=reg;return reg;})
    .catch(()=>{workerPromise=null;return null;});
  return workerPromise;
}
const switches=(a,value,text)=>'<label class="row"><span class="txt"><b>'+esc(text)+'</b></span><input type="checkbox" class="switch" role="switch" name="'+a+'" '+(value?'checked':'')+'></label>';
const personal=()=>lockOptions()+'<h3 class="sub">Kassageluid</h3><p class="sm">Alleen bij een nieuwe betaling terwijl de app open is. Tik na het openen op ‘Beluister kassageluid’ als je iPhone het geluid blokkeert.</p><div class="group">'+switches('play',play,'Geluid bij betaling')+'</div>'+btn('listen','Beluister kassageluid','tone','sound')+
  '<p class="sm">Ingelogd als '+esc(admin.name||admin.email||'beheerder')+'. Bij uitloggen wordt dit toestel afgemeld voor meldingen.</p>'+btn('logout','Uitloggen','smallaction danger');
const supported=()=>('PushManager' in window&&'Notification' in window&&'serviceWorker' in navigator&&(!iphone||installed()));
async function settings(){
  if(!supported())return show('Instellingen','<h3>Pushmeldingen</h3><p class="sm">Op iPhone heb je iOS 16.4 of hoger en de webapp op je beginscherm nodig.</p>'+how+personal());
  const d=show('Instellingen','<p class="sm">Meldingsinstellingen ophalen…</p>'+personal());
  try{
    const reg=await registerWorker();if(!reg)throw Error('worker');
    const sub=await reg.pushManager.getSubscription();
    const res=await mobile('state',sub?{subscription:sub.toJSON()}:{});
    if(d!==dialog)return;
    dev={...res,sub};
    const active=dev.linked&&sub&&Notification.permission==='granted';
    const prefs=active?res.prefs:kinds;
    const hint=Notification.permission==='denied'?'<p class="note sm error">Sta meldingen voor SeasonDeals toe in de instellingen van dit toestel.</p>':'';
    show('Instellingen','<h3>Pushmeldingen · '+(active?'aan':'uit')+'</h3>'+hint+
      '<p class="sm">Controle elke minuut. Betaalpagina aangemaakt geldt voor alle kanalen, ook Google Ads. Op het toegangsscherm zie je alleen het soort melding. iOS bepaalt het geluid en houdt rekening met Focus en de stille modus.</p>'+
      '<div class="group" id="prefs">'+kinds.map(k=>switches(k,prefs.includes(k),titles[k])).join('')+'</div>'+
      btn('enable',active?'Voorkeuren opslaan':'Meldingen aanzetten','primary','bell')+
      (active?btn('test','Proefmelding sturen'):'')+(sub?btn('disable','Meldingen uitzetten','reset'):'')+
      '<p class="sm">Deze koppeling geldt 90 dagen vanaf het opslaan. Alleen nieuwe gebeurtenissen worden gemeld.</p>'+personal());
  }catch{if(d===dialog)show('Instellingen','<p class="sm error">De meldingsinstellingen zijn niet bereikbaar.</p>'+btn('settings','Opnieuw proberen')+personal());}
}
function keyBytes(key){
  const b=key.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(b+'='.repeat((4-b.length%4)%4)),c=>c.charCodeAt(0));
}
async function detach(){
  const reg=swReg||await registerWorker();
  if(!reg)return !supported();
  const sub=await reg.pushManager.getSubscription();
  if(!sub)return true;
  let ok=false;
  try{const res=await mobile('unlink',{subscription:sub.toJSON()});ok=res.linked===false;}catch{}
  try{ok=await sub.unsubscribe()||ok;}catch{}
  return ok;
}
async function pushAction(action){
  if(pushBusy)return;
  pushBusy=true;const d=dialog;
  const buttons=sheet.querySelectorAll('button,input');buttons.forEach(b=>b.disabled=true);
  try{
    if(action==='test'){
      await mobile('test',{subscription:dev.sub.toJSON()});snack('Proefmelding aangeboden. Controleer je meldingen.');return;
    }
    if(action==='disable'){
      if(!await detach())throw Error('unlink');
      snack('Meldingen voor dit toestel staan uit.');
    }else{
      const prefs=[...$('prefs').querySelectorAll('input:checked')].map(e=>e.name);
      if(!prefs.length)return snack('Kies minstens één melding of zet meldingen uit.');
      if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')return snack('Geen toestemming voor meldingen op dit toestel.');
      const sub=dev.sub||await swReg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(dev.publicKey)});
      const r=await mobile('link',{subscription:sub.toJSON(),prefs});if(!r.linked||prefs.some(k=>!r.prefs?.includes(k)))throw Error('link');
      snack('Meldingen ingesteld voor dit toestel.');
    }
    if(d===dialog&&admin)await settings();
  }catch{if(d===dialog)snack(action==='test'?'Proefmelding mislukt. Wacht 15 seconden en probeer opnieuw.':'Opslaan mislukt. Controleer je verbinding en probeer opnieuw.');}
  finally{pushBusy=false;buttons.forEach(b=>b.disabled=false);}
}
async function logout(){
  if(pushBusy)return;window.MobileLock?.clear();pushBusy=true;seq++;generation++;admin=null;list=[];feed=null;
  const done=detach().catch(()=>false);
  main.replaceChildren();hide();nav.hidden=$('settings').hidden=true;
  const ok=await Promise.race([done,new Promise(resolve=>setTimeout(()=>resolve(false),7000))]);
  pushBusy=false;login(ok?'':'Je bent uitgelogd. Controleer in de instellingen van je toestel of meldingen uitstaan.');
}
document.addEventListener('change',async e=>{
  if(e.target.name!=='play')return;
  play=e.target.checked;save('sd.mobile.tone',play?'on':'off');
  if(play)await tone();else audio.pause();
});
document.addEventListener('click',e=>{
  if(e.target===$('veil')&&!pushBusy&&!busyWrite)return hide();
  const a=e.target.closest('button[data-act]')?.dataset.act;if(a==='unlock'&&!admin&&!busyWrite)return lockAction('unlock');
  if(!a||!admin||pushBusy)return;
  const [cmd,arg]=a.split(':');const item=()=>list.find(x=>+x.id===+arg);
  if(busyWrite)return; if(Object.hasOwn(labels,cmd))return go(cmd);
  if(suiteClick(cmd,arg,item))return;
  switch(cmd){
    case 'refresh':return reload(true);
    case 'channel':models.channel=arg;p=1;query='';return reload(true);
    case 'mode':mode=arg;p=1;return reload(false);
    case 'page':p=+arg;return reload(false);
    case 'settings':return settings();
    case 'enable':case 'disable':case 'test':return pushAction(cmd);
    case 'close':return hide();
    case 'logout':return logout();
    case 'listen':return tone();
    case 'order':return orderDetail(item());
    case 'member':return memberDetail(item());
    case 'deal':return dealDetail(item());
    case 'lookup':return lookup(arg);
    case 'subscriber':return lookup(arg,true);
    case 'event':return openNotice(arg);
    
    case 'today':return show('Vandaag ontvangen','<p class="sm">Online betaald sinds middernacht in Nederland. Terugbetaalde orders en lokale toeslagen tellen niet mee.</p>'+group(feed.items.filter(e=>e.type==='paid'&&!e.refunded&&day(e.at)===day(feed.now)).map(eventRow).join(''),'Vandaag nog geen betalingen.')+btn('book','Alle boekingen'));
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pushBusy&&!busyWrite)hide();});
function onNotice(){
  const m=location.hash.match(/^#notice-(test|(?:checkout|paid|confirmed|signup|problem|cancelled)-[1-9]\d*)$/);
  if(m){clicked=m[1];history.replaceState(null,'',location.pathname);if(admin)refresh();}
}
window.addEventListener('hashchange',onNotice);
navigator.serviceWorker?.addEventListener('message',e=>{
  if(e.data?.open)clicked=String(e.data.open);
  if(admin&&!document.hidden)refresh();
});
document.addEventListener('visibilitychange',()=>{if(admin&&!document.hidden)refresh();});
window.addEventListener('pageshow',e=>{if(e.persisted){if(!sessionStorage.getItem(core.config.tokenKey))login();else location.reload();}});
window.addEventListener('online',()=>{if(admin)refresh();});
setInterval(()=>{if(admin&&!document.hidden)refresh();},60000);

// Mobile operations. Sensitive data only lives in this session's active view.
Object.assign(art,{
 find:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
 chart:'<path d="M3 3v18h18M8 16v-5m5 5V5m5 11V8"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 ticket:'<path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 5v3m0 3v2m0 3v3"/>'
});
const incidentLabels={REFUND_FAILED:'Terugbetaling mislukt',PAYMENT_DISPUTED:'Betaling betwist',REFUND_HOTEL_REVIEW:'Terugbetaling uitgevoerd; hotelstatus controleren',RECOVERY_PENDING:'Herstelopdracht nog niet afgerond',REFUND_PENDING:'Terugbetaling nog in behandeling',ORDER_MISSING:'Order ontbreekt',MANUAL_REVIEW:'Handmatige controle nodig',BOOKING_ERROR:'Fout bij leveranciersboeking',PAID_WITHOUT_BOOKING:'Betaald, geen leveranciersboeking',PAID_UNCONFIRMED:'Betaald, hotel niet bevestigd',BOOKING_REFERENCE_MISMATCH:'Boekingsreferenties komen niet overeen',CANCELLED_VOUCHER_ACTIVE:'Geannuleerd, voucher nog actief',REFUNDED_BOOKING_CONFIRMED:'Terugbetaald, hotel nog bevestigd',VOUCHER_MISSING:'Bevestigd, voucher ontbreekt',MAIL_NOT_SENT:'Bevestigd, e-mail niet verzonden',PAYMENT_REVIEW:'Verwerking vastgelopen; betaling controleren'};
let busyWrite=false,models={},chosen=-1,groups=[],focusOrder=0;
function resetSuite(){models={};chosen=-1;groups=[];focusOrder=0;}
function launchPage(){
 const route=location.hash.slice(1);
 if(['ads','manage','tip','deals','book','bell','partners','tasks'].includes(route)){history.replaceState(null,'',location.pathname);return route;}
 return 'home';
}
const note=(s,err=false)=>'<p class="sm note'+(err?' error':'')+'">'+esc(s)+'</p>';
const section=(t,body)=>'<h2 class="sub">'+esc(t)+'</h2><div class="sub">'+body+'</div>';
const validID=x=>Number.isSafeInteger(+x)&&+x>0;
const op=async(action,params={})=>{
 const r=await request('/admin-operations',{method:'POST',body:JSON.stringify({action,...params})});
 if(!r?.ok)throw Error('operations');return r;
};
const send=(path,payload,method='POST')=>request(path,{method,body:JSON.stringify(payload)});
const allReal=async path=>(await data.all(path)).filter(d=>!data.isTest(d)&&!d.deleted_at);
const hotelStatus=h=>({active:'Actief',pending:'In afwachting',suspended:'Geschorst'})[h.legal_status]||'Onbekend';
const voucherState=v=>({active:'Actief',redeemed:'Ingewisseld',expired:'Verlopen',refunded:'Terugbetaald',cancelled:'Geannuleerd'})[v]||v||'Geen voucher';
const personRow=m=>row('subscriber:'+m.id,'mail',m.name||m.email,memberLabels[m.status]+' · '+(m.city||'Alle plaatsen'),'','blue');
const dealRow=d=>row('edit:'+d.id,'book',d.title||d.hotel_name,'#'+d.id+' · '+dealLabel(d));
const hotelRow=h=>row('hotel:'+h.id,'home',h.name,hotelStatus(h)+' · '+(h.email||''));
const includesTerm=(d,q)=>[d.id,d.email,d.title,d.name,d.hotel_name,d.hotel?.name,d.city,d.phone,d.address].some(v=>v!=null&&String(v).toLocaleLowerCase('nl').includes(q));
const euro=c=>Number.isFinite(c)?money(c/100):'—';
function sliceRows(rows,render,empty){
 return group(rows.slice((p-1)*25,p*25).map(render).join(''),empty)+paged(p,Math.ceil(rows.length/25));
}
function cashView(){
 const ymd=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(+t));
 const hourly=mode==='hours',n=hourly?24:mode==='month'?30:7;
 let html=header()+tabs('period',{hours:'Vandaag',all:'7 dagen',month:'30 dagen'},mode);
 if(failed)html+=note(feed?'Vernieuwen mislukt. Gegevens van '+short(feed.now)+'.':'Geen actuele omzet beschikbaar.',true);
 if(feed){
  const today=ymd(feed.now),anchor=Date.parse(today+'T12:00:00Z');
  groups=Array.from({length:n},(_,i)=>{
   const at=anchor-86400000*(n-i-1);
   return {id:hourly?i:ymd(at),title:hourly?String(i).padStart(2,'0')+':00':fmt(at,{day:'numeric',month:'short'}),total:0,payments:[]};
  });
  const seenIDs=new Set();
  for(const e of feed.items){
   if(e.type!=='paid'||e.refunded||seenIDs.has(e.id))continue;
   seenIDs.add(e.id);
   const id=hourly?(ymd(e.at)===today?Number(fmt(e.at,{hour:'2-digit',hourCycle:'h23'}).slice(0,2)):-1):ymd(e.at);
   const g=groups.find(g=>g.id===id);if(!g)continue;
   g.payments.push(e);g.total+=e.amount!=null&&e.amount!==''&&String(e.currency||'EUR').toUpperCase()==='EUR'?Math.round(+e.amount*100):NaN;
  }
  const total=groups.reduce((a,g)=>a+g.total,0),max=Math.max(1,...groups.map(g=>g.total));
  if(chosen<0)chosen=hourly?+fmt(feed.now,{hour:'2-digit',hourCycle:'h23'}).slice(0,2):n-1;
  const g=groups[chosen]||groups[n-1];
  html+='<div class="graph"><p class="sm">Online ontvangen</p><h1>'+esc(euro(total))+'</h1>'+
   (Number.isFinite(total)?'<div class="bars">'+groups.map((d,i)=>'<button data-act="bar:'+i+'" aria-pressed="'+(i===chosen)+'" aria-label="'+esc(d.title+' · '+euro(d.total))+'"><svg viewBox="0 0 16 110" preserveAspectRatio="none" aria-hidden="true"><rect x="1" width="14" y="'+(108-Math.max(2,d.total*103/max))+'" height="'+Math.max(2,d.total*103/max)+'" rx="2"/></svg></button>').join('')+'</div><div class="line sm"><span>'+groups[0].title+'</span><span>'+groups[n-1].title+'</span></div>':note('Het totaal is onvolledig.',true))+
   '<input aria-label="Kies een periode" type="range" min="0" max="'+(n-1)+'" value="'+chosen+'" id="periodSlider"><div id="barInfo"></div></div>'+
   '<p class="sm sub">Nederlandse tijd · '+time(feed.now)+'. Terugbetaalde orders en lokale toeslagen zijn uitgesloten. Dit is geen nettowinst.</p>';
 }
 main.innerHTML=html+section('Uitsplitsing',group(row('margins','chart','Inkoop en marge','Per leveranciersboeking')+(core.canReview(admin)?row('payouts','pay','Stripe-uitbetalingen','Bedrag, verwachte aankomstdatum en status','','blue'):'')+row('book','book','Alle boekingen')));
 drawBar();
}
function drawBar(){
 const g=groups[chosen],info=$('barInfo');if(!g||!info)return;
 $('periodSlider').value=chosen;
 main.querySelectorAll('.bars button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===chosen)));
 info.innerHTML='<div class="line"><b>'+g.title+'</b><b>'+esc(euro(g.total))+'</b></div>'+group(g.payments.map(eventRow).join(''),'Geen betalingen in deze periode.');
}
main.addEventListener('input',e=>{if(e.target.id==='periodSlider'){chosen=+e.target.value;drawBar();}});
function conversion(rows){
 const ready=new Set(rows.filter(r=>r.checkout_created&&r.order_id).map(r=>String(r.order_id)));
 const count=key=>new Set(rows.filter(r=>r[key]&&ready.has(String(r.order_id))).map(r=>String(r.order_id))).size;
 if(!ready.size)return note('Nog geen betaalpagina’s met ordernummer om de conversie te berekenen.');
 return '<div class="funnel"><b>Vanaf de betaalpagina</b>'+[['Betaald',count('payment_confirmed')],['Hotel bevestigd',count('booking_confirmed')]].map(([t,n])=>'<div class="line"><span>'+t+'</span><b>'+n+' / '+ready.size+' · '+(100*n/ready.size).toLocaleString('nl-NL',{maximumFractionDigits:1})+'%</b></div><meter aria-label="'+t+'" value="'+n+'" max="'+ready.size+'"></meter>').join('')+'</div>';
}
function attempts(rows){
 const names={paid:'Betaald',booked:'Hotel bevestigd',started:'Gestart',unpaid:'Nog niet betaald',changed:'Aanbod gewijzigd',failed:'Fout',redirect:'Doorverwezen',cancelled:'Teruggekeerd',refunded:'Terugbetaald',repeat:'Herhaalde poging'};
 const q=query.toLowerCase().replace(/^#/,'');
 const filtered=rows.filter(r=>(!focusOrder||+r.order_id===focusOrder)&&(!q||[r.hotel_name,r.order_id,r.campaign,r.source].some(t=>String(t||'').toLowerCase().includes(q))));
 return (focusOrder?btn('recovery:'+focusOrder,'Boeking afhandelen')+btn('insights','Alle boekingspogingen'):search(query,'Hotel, order, bron of campagne'))+
 section('Boekingspogingen',sliceRows(filtered,r=>row('attempt:'+rows.indexOf(r),r.technical_error?'warn':'chart',r.hotel_name||'Poging zonder hotel',[(names[r.status]||r.status||'Onbekend'),short(r.created_at),r.order_id?'#'+r.order_id:''].filter(Boolean).join(' · '),'',r.technical_error?'red':''),'Geen pogingen in deze periode.'));
}
async function suiteView(s,fetchList){
 const q=query.trim().toLocaleLowerCase('nl').replace(/^#/,'');
 const active=()=>s===seq&&!!admin;
 if(page==='find'){
  const box=search(query,'Gast, order, voucher, hotel of deal');
  if(!q)return box+note('Zoek op naam, e-mail, vouchercode of nummer. Gebruik # voor een ordernummer.');
  const results=await Promise.allSettled([orders(query,1,false),allReal('/deals'),allReal('/hotels'),pages('members',generation),pages('insights',generation,30)]);
  if(!active())return '';
  const [o,d,h,m,j]=results.map(r=>r.value);
  models.hotels=h||[];models.attempts=j||[];
  const draw=(name,rows,fn)=>section(name,rows?group(rows.slice(0,20).map(fn).join(''),'Geen treffers.')+(rows.length>20?note('Eerste 20 resultaten. Verfijn je zoekopdracht.'):''):note('Niet bereikbaar.',true));
  return box+draw('Orders en vouchers',o?.items,r=>row('lookup:'+r.id,'book','#'+r.id+' · '+(r.hotel_name||r.customer_name||'Order'),r.voucher_code||r.deal_title||short(r.created_at)))+
  draw('Deals',d?.filter(x=>includesTerm(x,q)),dealRow)+draw('Partners',h?.filter(x=>includesTerm(x,q)),hotelRow)+draw('Weekendalert',m?.filter(x=>includesTerm(x,q)),personRow)+
  draw('Campagnes en pogingen',j?.filter(x=>[x.campaign,x.source,x.hotel_name,x.order_id].some(v=>String(v||'').toLowerCase().includes(q))),r=>row('attempt:'+j.indexOf(r),'chart',r.campaign||r.hotel_name||'Boekpoging',short(r.created_at)));
 }
 if(page==='journey'){
  const r=await pages('insights',generation,30);if(!active())return '';list=r;
  return note('Order #'+focusOrder+' · afgelopen 30 dagen')+attempts(r);
 }
 if(page==='partners'){
  if(fetchList){const r=await allReal('/hotels');if(!active())return '';models.hotels=r;}
  const hs=models.hotels.filter(h=>includesTerm(h,q)&&(mode==='all'||h.legal_status===mode));
  return (core.canReview(admin)?btn('partnerAdd','Partner toevoegen','primary','plus'):'')+search(query,'Naam, adres of e-mailadres')+tabs('mode',{all:'Alle',active:'Actief',pending:'In afwachting',suspended:'Geschorst'},mode)+sliceRows(hs,hotelRow,'Geen partners voor deze selectie.');
 }
 if(page==='vouchers'){
  const o=await orders(query,p,mode==='all'?true:false);if(!active())return '';
  return search(query,'Vouchercode, order of klant')+tabs('mode',{all:'Betaalde orders',any:'Alle orders'},mode)+note('Open een order om de voucher te controleren of een ontbrekende voucher aan te maken.')+
   group(o.items.map(r=>row('voucher:'+r.id,'ticket',r.voucher_code||'Order #'+r.id,'#'+r.id+' · '+(r.hotel_name||r.deal_title||'Verblijf')+' · '+voucherState(r.voucher_status))).join(''),'Geen orders gevonden.')+paged(p,o.pages);
 }
 if(page==='margins'){
  const args=new URLSearchParams({page:String(p),per_page:'25',provider_slug:' ',environment:'production',booking_status:' ',search:query||' '});
  const r=data.normalize(await request('/supplier-bookings?'+args));if(!active())return '';
  const x=data.normalize(r.data),y=data.normalize(r.result);const rows=[r,data.normalize(r.items),x,data.normalize(x?.items),y,data.normalize(y?.items)].find(Array.isArray);if(!Array.isArray(rows))throw Error('booking');
  models.margins=rows.filter(r=>r.environment==='production'&&!data.isTest(r));
  const summary=data.normalize(r.summary);
  return btn('cash','‹ Financiën','see')+search(query,'Hotel of referentie')+
   (summary?.total_seasondeals_margin!=null&&Number(summary.sandbox_count)===0?pairs([['Marge incl. ramingen',money(summary.total_seasondeals_margin)]]):'')+note('Leveranciersboekingen inclusief historie. Alleen afgestemde Stripe-kosten gelden als definitief.')+
   group(models.margins.map((r,i)=>row('margin:'+i,'chart',r.hotel_name||r.deal_title||'Order #'+r.order_id,'#'+r.order_id+' · '+(settled(r)?'Afgestemd':'Schatting'),money(r.seasondeals_margin,r.currency))).join(''),'Nog geen leveranciersboekingen.')+paged(p,Number(r.total_pages)||1);
 }
 if(page==='payouts'){
  const r=await op('payouts');if(!Array.isArray(r.items))throw Error('payouts');
  const status={pending:'In afwachting',in_transit:'Onderweg',paid:'Uitbetaald',failed:'Mislukt',canceled:'Geannuleerd'};
  return btn('cash','‹ Financiën','see')+note('Van Stripe naar je bankrekening. De datum is de verwachte aankomstdatum.'+(r.more?' Laatste 25 uitbetalingen.':''))+
   group(r.items.map(i=>'<div class="row"><span class="icon">'+ico('pay')+'</span><span class="txt"><b>'+esc(status[i.status]||i.status)+'</b><small>'+esc(day(i.arrival_date*1000))+'</small></span><b>'+esc(money(i.amount/100,i.currency))+'</b></div>').join(''),'Geen uitbetalingen gevonden.');
 }
 if(page==='campaign'){
  const [r,contacts]=await Promise.all([core.canReview(admin)?op('campaign'):null,pages('members',generation)]);if(!active())return '';
  models.contacts=contacts.filter(m=>m.status==='active'&&m.consent===true);
  const city={};for(const m of models.contacts){const key=m.city||'Alle plaatsen';city[key]=(city[key]||0)+1;}
  return pairs([['Wekelijkse verzending',r?r.enabled?'Aan':'Uit':'Beperkte rechten'],['Bevestigd met toestemming',models.contacts.length],['Nog te bevestigen',contacts.filter(m=>m.status==='pending').length],['Afgemeld',contacts.filter(m=>m.status==='unsubscribed').length],['Verzonden',contacts.reduce((a,m)=>a+Number(m.sent||0),0)],['Laatste verzending',short(Math.max(0,...contacts.map(m=>+m.last||0)))]])+
   testSlot+note('Elke donderdag om 09.00 UTC. Alleen bevestigde ontvangers met passend aanbod. Een pauze stopt volgende rondes, geen lopende verzending.')+
   (r?.enabled?btn('pause','Campagne pauzeren'):r?.canResume?btn('resume','Campagne hervatten'):'')+btn('members','Aanmeldingen beheren')+(models.contacts.length?btn('export','Bevestigde adressen naar Excel'):'')+section('Voorkeursplaatsen',Object.keys(city).length?pairs(Object.entries(city)):note('Nog geen voorkeuren.'));
 }
 const tasks=page==='tasks';
 const [errs,issues,deals]=await Promise.all([request('/checkout-errors'),pages('incidents',generation),tasks?allReal('/deals'):[]]);
 if(!active())return '';if(!Array.isArray(errs.items))throw Error('errors');
 models.errs=errs.items.filter(x=>!data.isTest(x)&&x.code!=='CHECKOUT_TEST'&&(mode==='closed'?x.state==='resolved':x.state!=='resolved'));
 models.issues=issues;
 const pending=deals.filter(d=>d.status==='pending_approval');
 return (tasks?'':tabs('mode',{all:'Open',closed:'Afgehandeld'},mode))+
 (mode==='closed'?'':section('Boekingen met aandacht',group(issues.map((i,k)=>row('incident:'+k,'warn',i.hotel_name||'Boeking','Order #'+i.order_id+' · '+day(i.checkin),'','red')).join(''),'Geen openstaande boekingsproblemen.')))+
 section(mode==='closed'?'Opgeloste fouten':'Open technische fouten',group(models.errs.map((e,k)=>row('failure:'+k,'warn',issueLabels[e.code]||e.code||'Checkoutfout','Deal #'+e.deal_id+' · '+short(e.last_seen_at||e.created_at),'','orange')).join(''),'Geen openstaande technische fouten.'))+
 (tasks?section('Te beoordelen deals',group(pending.map(dealRow).join(''),'Geen deals in afwachting.'))+section('Nieuwe meldingen',group((feed?.items||[]).filter(e=>['problem','cancelled','signup'].includes(e.type)&&e.at>feed.now-86400000).map(eventRow).join(''),feed&&!failed?'Geen meldingen in de laatste 24 uur.':'Meldingen niet beschikbaar.')):'');
}
function settled(r){return (r.financial_reconciliation||r.financial_reconciliation_status)==='reconciled'&&r.stripe_fee!=null;}


const field=(name,label,value='',type='text',extra='required maxlength="140"')=>'<label class="field">'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value??'')+'" '+extra+'></label>';
const sendForm=(id,fields,label)=>'<form id="'+id+'">'+fields+'<button class="primary">'+esc(label)+'</button></form>';
function actionBox(title,body,cb,label='Bevestigen'){
 const d=show(title,body+btn('approveAction',label,'primary')+btn('close','Annuleren'));
 models.action={d,cb};
}
async function writeOnce(cb,success,after){
 if(busyWrite||!admin)return;
 const g=generation,d=dialog;busyWrite=true;
 const buttons=[...sheet.querySelectorAll('button,input,select')];buttons.forEach(b=>b.disabled=true);
 try{
  const result=await cb();
  if(g!==generation||!admin||d!==dialog)return;
  if(result?.ok===false||result?.success===false)throw Error('rejected');
  hide();snack(success);
  if(after)after(result);else reload(true);
 }catch(e){if(g===generation&&admin&&d===dialog){
  const msg=e.status&&e.status<500?'De aanvraag is geweigerd. Controleer je rechten, de gegevens en de actuele status.':'De uitkomst is niet bevestigd. Controleer de actuele status voordat je opnieuw probeert.';
  show('Controle nodig',note(msg,true)+btn('close','Sluiten'));
 }}finally{busyWrite=false;buttons.forEach(b=>b.disabled=false);}
}
async function loadSheet(title,cb){
 const d=show(title,note('Gegevens ophalen…'));
 try{const action=await cb();if(d===dialog&&admin)action();}
 catch(e){if(d===dialog&&admin)show(title,note('Gegevens niet beschikbaar. Controleer je verbinding en toegangsrechten.',true)+btn('close','Sluiten'));}
}
function dealActions(d){
 if(!core.canReview(admin))return '';
 return (d.status==='active'?btn('pauseDeal:'+d.id,'Deal pauzeren'):['pending_approval','paused','draft'].includes(d.status)?btn('activate:'+d.id,d.status==='draft'?'Voorbereiden voor beoordeling':'Activatie controleren'):'')+
 (d.source!=='provider_sync'&&!d.integration_id?btn('changeDeal:'+d.id,'Prijs, titel en voorraad bewerken'):'');
}
function adjustDeal(id,cmd){
 if(!core.canReview(admin)||!validID(id))return;
 loadSheet('Deal controleren',async()=>{
  const [detail,source]=await Promise.all([request('/deals/'+id),request('/supplier-deals/'+id)]);
  const d=detail.deal||detail,s=source?.supplier_deal;
  if(+d.id!==+id||d.deleted_at||data.isTest(d)||(s&&(+s.deal_id!==+id||s.environment!=='production'))||(!s&&d.source==='provider_sync'))throw Error('source');
  return ()=>{
   const edit=btn('edit:'+id,'Openen en bewerken','primary');
   if(cmd==='changeDeal'){
    if(s||d.integration_id||d.hotel_integration_id||d.status==='active')return show('Deal bewerken',note('Bewerk leveranciersafspraken in het dealscherm. Pauzeer een actieve partnerdeal eerst.')+edit+(d.status==='active'?btn('pauseDeal:'+id,'Deal pauzeren'):''));
    return dealForm(d);
   }
   if(cmd==='activate'&&s)return show('Activeren',note(d.status==='pending_approval'?'Controleer beschikbaarheid en voorwaarden. Keur de deal daarna goed in het dealscherm.':'Controleer het concept, dien het in en keur het daarna goed.')+edit);
   const pause=cmd==='pauseDeal',status=pause?'paused':d.status==='draft'?'pending_approval':'active';
   if((pause&&d.status!=='active')||(!pause&&!['paused','pending_approval','draft'].includes(d.status)))return show('Actuele status',note(dealLabel(d))+edit);
   const info=pause?(s?'De deal gaat offline en terug naar concept. Opnieuw publiceren vereist beoordeling.':'De deal gaat offline.'):status==='active'?'Deze partnerdeal komt direct op de website.':'Deze deal wordt ter beoordeling ingediend.';
   const title=pause?'Pauzeren':status==='active'?'Live zetten':'Indienen';
   actionBox(title,'<h3>'+esc(d.title)+'</h3>'+note(info),()=>writeOnce(()=>send(s?'/supplier-deals/'+id+'/workflow':'/deals/'+id+'/status',s?{action:'draft'}:{status},'PATCH'),'Wijziging opgeslagen.',()=>go('deals')),title);
  };
 });
}
function dealForm(d,hotels=[]){
 models.draft=d||null;
 if(!d&&!hotels.length)return show('Nieuwe deal',note('Je hebt eerst een actieve partner nodig.')+btn('partners','Partners beheren'));
 const fields=(d?'':'<label class="field">Partner<select name="hotel_id" required><option value="">Kies een partner</option>'+hotels.map(h=>'<option value="'+Number(h.id)+'">'+esc(h.name)+'</option>').join('')+'</select></label>')+
 field('title','Titel',d?.title)+(d?'':field('description','Omschrijving','','text','required maxlength="2000"'))+field('price','Prijs in euro',d?.price,'number','min="0.01" step="0.01" required')+field('inventory','Voorraad',d?.inventory,'number','min="0" step="1" required');
 show(d?'Partnerdeal wijzigen':'Nieuwe partnerdeal',sendForm('dealForm',fields,d?'Wijzigingen opslaan':'Inactief aanmaken')+note('Controleer de deal voor publicatie.')+(d?'':btn('import','Liever zoeken bij Nuitée')));
}
function hotelInfo(h){
 if(!h)return;
 models.hotel=h;
 show('Partner #'+Number(h.id),'<h3>'+esc(h.name)+'</h3>'+pairs([['Status',hotelStatus(h)],['E-mail',h.email],['Telefoon',h.phone],['Adres',h.address],['Commissie',h.commission_percentage==null?'—':h.commission_percentage+'%']])+
  (core.canReview(admin)?btn('hotelEdit','Gegevens wijzigen')+Object.entries({active:'Goedkeuren en activeren',pending:'In afwachting zetten',suspended:'Partner schorsen'}).filter(([k])=>k!==h.legal_status).map(([k,t])=>btn('hotelStatus:'+k,t,k==='suspended'?'smallaction danger':'smallaction')).join(''):''));
}
document.addEventListener('submit',e=>{
 const f=e.target;if(!['hotelForm','partnerForm','dealForm'].includes(f.id))return;
 e.preventDefault();if(!admin||!core.canReview(admin)||busyWrite||!f.reportValidity())return;
 const values=Object.fromEntries(new FormData(f));for(const k in values)if(k!=='user_password')values[k]=values[k].trim();
 if(f.id==='hotelForm'){
  const h=models.hotel;
  if(confirm('Contactgegevens van '+h.name+' bijwerken? Dit wijzigt geen inlogaccount.'))writeOnce(()=>op('hotel',{...values,record_id:+h.id,expected:JSON.stringify([h.name,h.email,h.phone||'',h.address||'']),confirmed:true}),'Partner bijgewerkt.',()=>go('partners'));
 }else if(f.id==='partnerForm'){
  if(confirm('Maak de partner en het beheerdersaccount voor '+values.user_email+' aan?'))writeOnce(()=>send('/partners/create',values),'Partner en beheerder aangemaakt.',()=>go('partners'));
 }else{
  const d=models.draft;values.inventory=Number(values.inventory);values.price=Number(values.price);
  if(!d){values.hotel_id=+values.hotel_id;values.is_active=false;}
  if(confirm(d?'Deze partnerdeal wijzigen?':'Deze partnerdeal inactief aanmaken?'))writeOnce(()=>send(d?'/deals/'+d.id:'/deals',values,d?'PATCH':'POST'),'Partnerdeal opgeslagen.',()=>go('deals'));
 }
});
function voucher(id){
 if(!validID(id))return;
 loadSheet('Voucher',async()=>{
  const o=(await orders(id,1,false)).items.find(x=>+x.id===+id);if(!o)throw Error('order');
  return ()=>{
   const exists=!!o.voucher_code,paid=o.payment_status==='paid'&&!/cancel|refund/.test(o.status||'');
   const allowed=paid&&core.canReview(admin)&&(!exists||o.voucher_status==='active');
   const verb=exists?'Inwisselen':'Voucher aanmaken';
   const body=pairs([['Order','#'+o.id],['Hotel',o.hotel_name||o.deal_title],['Gast',o.customer_name],['Verblijf',day(o.checkin)+' – '+day(o.checkout)],['Code',o.voucher_code],['Status',voucherState(o.voucher_status)],['Betaling',o.payment_status==='paid'?'Betaald':o.payment_status]])+
    note(exists?'Controleer de code en de gast. Inwisselen registreert het gebruik definitief.':'Alleen voor een aantoonbaar betaalde order zonder voucher. Er wordt geen e-mail verstuurd.')+btn('lookup:'+o.id,'Order bekijken');
   if(!allowed)return show('Voucher',body);
   show('Voucher',body+btn('checkVoucher',verb,'primary'));
   models.voucher={d:dialog,run:()=>actionBox(verb,note('Order #'+o.id+' · '+(exists?'Code '+o.voucher_code+' definitief inwisselen?':'De ontbrekende voucher aanmaken?')),()=>writeOnce(()=>op(exists?'redeem':'issue',{record_id:+id,expected:o.voucher_code||String(o.id),confirmed:true}),'Voucher verwerkt.',()=>{if(page==='vouchers')reload(true);voucher(id);}),verb)};
  };
 });
}
function recovery(id){
 if(!validID(id))return;
 loadSheet('Boeking afhandelen',async()=>{
  const r=await send('/supplier-checkout-recovery',{order_id:+id,environment:'production',action:'inspect'});
  return ()=>recoveryView(r,id);
 });
}
function recoveryView(r,id){
 if(!r?.valid||r.read_only!==true||r.evidence_source!=='stored_records'||r.environment!=='production'||+r.order_id!==+id)return show('Order #'+Number(id),note('Geen eenduidige leveranciersboeking. Controleer de order en eventuele voucher.')+btn('lookup:'+id,'Order bekijken')+btn('voucher:'+id,'Voucher'));
 const choices={sync_refunds:'Refundstatus bijwerken',retry_mail:'Ontbrekende bevestiging opnieuw versturen'};
 const actions=Object.entries(choices).filter(([k])=>r.allowed?.includes(k)&&validID(r.intent_id)&&(k!=='retry_mail'||r.mail_enabled&&r.mail_status!=='sent'));
 show('Order #'+Number(id),pairs([['Betaling',r.payment_status],['Bedrag',money(r.amount,r.currency)],['Hotel',r.supplier_status],['Referentie',r.booking_id],['Interne referentie',r.client_reference],['Pogingen',r.booking_attempts],['E-mail',r.mail_status==='sent'?'Verzonden':'Niet bevestigd'],['Terugbetaald',euro(r.refund?.refunded_minor)],['In behandeling',euro(r.refund?.pending_minor)],['Betaalreferentie',r.payment_intent_id]])+note('Controleer eerst de hotelstatus bij Nuitée en openstaande terugbetalingen bij Stripe. Een terugbetaling annuleert geen reservering. Dit scherm start geen terugbetaling of hotelannulering.')+
 actions.map(([k,t])=>btn('recoverDo:'+k,t)).join('')+btn('voucher:'+id,'Voucher')+btn('lookup:'+id,'Klant en verblijf'));
 models.recovery={r,actions,d:dialog};
}
function suiteClick(cmd,arg,item){
 const n=Number(arg),h=models.hotel;
 switch(cmd){
  case 'lock':case 'setup':case 'forget':lockAction(cmd);break;
  case 'period':mode=arg;chosen=-1;cashView();break;
  case 'bar':chosen=n;drawBar();break;
  case 'edit':if(validID(n))location.assign('./deal-detail.html?id='+n);break;
  case 'import':location.assign('./supplier-import.html');break;
  case 'approveAction':if(models.action?.d===dialog)models.action.cb();break;
  case 'newDeal':loadSheet('Nieuwe partnerdeal',async()=>{const hotels=(await allReal('/hotels')).filter(h=>h.legal_status==='active');return ()=>dealForm(null,hotels);});break;
  case 'pauseDeal':case 'activate':case 'changeDeal':adjustDeal(arg,cmd);break;
  case 'hotel':hotelInfo(models.hotels?.find(h=>+h.id===n));break;
  case 'hotelEdit':show('Partner bewerken',sendForm('hotelForm',field('name','Hotelnaam',h.name)+field('email','Zakelijk e-mailadres',h.email,'email','required maxlength="254"')+field('phone','Telefoon',h.phone,'tel','maxlength="40"')+field('address','Adres',h.address,'text','maxlength="350"'),'Opslaan'));break;
  case 'hotelStatus':if(h&&['pending','active','suspended'].includes(arg))actionBox('Partnerstatus',note(h.name+' wijzigen naar '+hotelStatus({legal_status:arg})+'?'),()=>writeOnce(()=>send('/hotels/'+h.id+'/status',{status:arg},'PATCH'),'Partnerstatus opgeslagen.',()=>go('partners')));break;
  case 'partnerAdd':show('Partner toevoegen',sendForm('partnerForm',field('hotel_name','Hotelnaam')+field('hotel_email','Hotelmail','','email')+field('user_name','Naam beheerder')+field('user_email','E-mailadres beheerder','','email')+field('user_password','Tijdelijk wachtwoord','','password','required autocomplete="new-password" minlength="12" maxlength="128"')+note('Gebruik minimaal 12 tekens en deel de toegang veilig.'),'Partner en beheerder aanmaken'));break;
  case 'voucher':voucher(arg);break;
  case 'checkVoucher':if(models.voucher?.d===dialog)models.voucher.run();break;
  case 'recovery':recovery(arg);break;
  case 'recoverDo':{
   const ev=models.recovery,a=ev?.actions.find(([k])=>k===arg);if(!a||ev.d!==dialog)break;
   const r=ev.r;
   actionBox(a[1],note('Order #'+r.order_id+' · '+a[1]+'?'),()=>writeOnce(()=>send('/supplier-checkout-recovery',{intent_id:r.intent_id,order_id:r.order_id,environment:'production',action:arg}),'Status opnieuw opgehaald.',result=>recoveryView(result,r.order_id)));break;
  }
  case 'unsub':{
   const m=models.member;if(!m||+m.id!==n)break;
   actionBox('Afmelden',note(m.email+' afmelden? Opnieuw aanmelden vereist toestemming van de ontvanger.'),()=>writeOnce(()=>op('unsubscribe',{record_id:n,expected:m.email,confirmed:true}),'Afgemeld.',()=>go('members')),'Afmelden');break;
  }
  case 'pause':case 'resume':actionBox(cmd==='pause'?'Pauzeren':'Hervatten',note(cmd==='pause'?'Volgende wekelijkse verzendingen pauzeren?':'Vanaf de volgende geplande ronde weer versturen aan bevestigde ontvangers?'),()=>writeOnce(()=>op(cmd,{confirmed:true}),'Campagne bijgewerkt.'));break;
  case 'export':if(models.contacts?.length&&confirm('Bevestigde contacten opslaan in een Excel-bestand op dit toestel?'))window.downloadAlertContacts([['E-mailadres','Naam','Voorkeursstad','Aangemeld','Bevestigd op','Status'],...models.contacts.map(m=>[m.email,m.name,m.city,short(m.created),short(m.confirmed),'Bevestigd'])]);break;
  case 'timeline':if(validID(n)){resetSuite();hide();page='journey';p=1;mode='all';query='';focusOrder=n;navBar();reload(true);}break;
  case 'attempt':{
   const r=(models.attempts||list)[n];if(!r)break;
   show('Boekingspoging',pairs([['Hotel',r.hotel_name],['Tijdstip',short(r.created_at)],['Bron',r.source],['Campagne',adGroupKey(r)?jakCampaign:r.campaign],...(adGroupKey(r)?[['Advertentiegroep',jakGroups.get(adGroupKey(r))]]:[]),['Stap',r.status],['Bedrag',money(r.amount)],['Technische fout',r.technical_error?issueLabels[r.code]||r.code||'Ja':'Nee']])+(r.order_id?btn('lookup:'+r.order_id,'Open order')+btn('recovery:'+r.order_id,'Afhandelen'):'')+(r.deal_id?btn('edit:'+r.deal_id,'Deal controleren'):''));break;
  }
  case 'margin':{
   const r=models.margins[n];if(!r)break;
   show(settled(r)?'Afgestemde marge':'Geschatte marge',pairs([['Hotel',r.hotel_name],['Status',r.booking_status],['Verkoop',money(r.selling_price,r.currency)],['Inkoop',money(r.supplier_amount,r.currency)],['Verwerking',money(r.processing_fee,r.currency)],['Stripe',money(settled(r)?r.stripe_fee:r.stripe_fee_estimated,r.currency)],['Marge',money(r.seasondeals_margin,r.currency)]])+(r.order_id?btn('lookup:'+r.order_id,'Order bekijken'):''));break;
  }
  case 'incident':{
   const r=models.issues[n];if(!r)break;
   show('Order #'+Number(r.order_id),pairs([['Hotel',r.hotel_name],['Aandacht',r.reasons?.map(c=>incidentLabels[c]||c).join(' · ')],['Bedrag',money(r.amount,r.currency)],['Referentie',r.booking_reference||r.client_reference]])+note(r.next_action||'Controleer de status van de betaling en het hotel.')+btn('recovery:'+r.order_id,'Afhandelen','primary')+btn('lookup:'+r.order_id,'Order bekijken'));break;
  }
  case 'failure':{
   const e=models.errs[n];if(!e)break;
   show('Technische fout',note(issueLabels[e.code]||e.code||'Fout bij afrekenen',true)+pairs([['Hotel',e.hotel_name],['Deal',e.deal_id],['Laatst gezien',short(e.last_seen_at||e.created_at)],['Aantal',e.count],['Status',e.state==='resolved'?'Opgelost':'Open']])+(validID(e.deal_id)?btn('edit:'+e.deal_id,'Deal controleren'):'')+
    (e.state!=='resolved'&&validID(e.id)?btn('resolve:'+n,'Markeer als opgelost'):''));break;
  }
  case 'resolve':{
   const e=models.errs[n];if(!e||!validID(e.id)||e.state==='resolved')break;
   actionBox('Herstel bevestigen',note('Ik heb de oorzaak gecontroleerd en het herstel bevestigd. Dit wijzigt alleen de foutstatus.'),()=>writeOnce(async()=>{const r=await send('/checkout-errors/resolve',{event_id:+e.id,confirmed:true});if(r.resolved!==true)throw Error('verify');},'Fout afgemeld.'),'Herstel bevestigd');break;
  }
  default:return false;
 }
 return true;
}
let gesture=null;
main.addEventListener('pointerdown',e=>{
 const el=e.target.closest('button[data-act^="deal:"]');
 gesture=el&&page==='deals'&&e.isPrimary&&!busyWrite?{el,x:e.clientX,y:e.clientY,id:e.pointerId}:null;
});
main.addEventListener('pointercancel',()=>gesture=null);
main.addEventListener('pointerup',e=>{
 const a=gesture;gesture=null;if(!a||a.id!==e.pointerId||!a.el.isConnected||Math.abs(e.clientY-a.y)>36||Math.abs(e.clientX-a.x)<64)return;
 const d=list.find(r=>+r.id===+a.el.dataset.act.split(':')[1]);if(!d)return;
 const stop=evt=>{if(a.el.contains(evt.target)){evt.preventDefault();evt.stopImmediatePropagation();}};
 document.addEventListener('click',stop,true);setTimeout(()=>document.removeEventListener('click',stop,true),420);
 if(!core.canReview(admin))return dealDetail(d);
 if(e.clientX<a.x&&d.status==='active')adjustDeal(d.id,'pauseDeal');
 else if(e.clientX>a.x&&['draft','paused','pending_approval'].includes(d.status))adjustDeal(d.id,'activate');
 else dealDetail(d);
});



function lockOptions(){
 const m=window.MobileLock;
 if(!m?.supported())return note('Gebruik op iPhone de functie Vul automatisch in om met een opgeslagen wachtwoord in te loggen.');
 return '<h3 class="sub">Appslot</h3>'+note('Vergrendel je huidige sessie tot één uur met een toegangssleutel. Je iPhone kiest Face ID of de toestelcode. Bij verlopen toegang log je opnieuw in.')+
  (m.ready()?btn('lock','Nu vergrendelen','smallaction','lock')+btn('forget','Appslot loskoppelen','see'):btn('setup','Face ID of toestelcode instellen','smallaction','lock'));
}
async function lockAction(a){
 if(busyWrite)return;
 const m=window.MobileLock;
 if(!m)return;
 busyWrite=true;
 try{
  if(a==='forget'){m.forget();snack('Losgekoppeld. De toegangssleutel kun je verwijderen bij Wachtwoorden.');}
  if(a==='setup'){await m.setup();snack('Appslot ingesteld. Kies Nu vergrendelen om je sessie te sluiten.');}
  if(a==='lock'){await m.lock();return;}
  if(a==='unlock'){await m.unlock();await start();return;}
  if(admin)settings();
 }catch(e){
  if(e.message==='expired')return login('Je sessie is verlopen. Log opnieuw in.');
  if(e.name!=='NotAllowedError')snack('Appslot niet beschikbaar. Gebruik je beheerlogin of automatisch invullen.');
  else snack('Verificatie geannuleerd. Er is niets gewijzigd.');
 }finally{busyWrite=false;}
}
onNotice();start();
})();
