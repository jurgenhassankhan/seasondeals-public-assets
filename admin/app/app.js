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
const dealLabel=d=>({active:'Actief',draft:'Concept',approved:'Goedgekeurd',rejected:'Afgewezen',inactive:'Inactief',paused:'Gepauzeerd',pending:'In behandeling',pending_review:'Ter beoordeling',submitted:'Ingediend',expired:'Verlopen',archived:'Gearchiveerd'})[d.status]||core.label(d.status);
const titles={paid:'Betaling ontvangen',confirmed:'Hotel bevestigd',problem:'Boeking controleren',cancelled:'Boeking geannuleerd',signup:'Weekendalert aangemeld',idle:'Nog niet betaald'};
const icons={paid:'pay',confirmed:'ok',problem:'warn',cancelled:'close',signup:'mail',idle:'pay'};
const colors={paid:'',confirmed:'',problem:'red',cancelled:'red',signup:'blue',idle:'orange'};
const kinds=Object.keys(titles).filter(k=>k!=='idle');
const memberLabels={active:'Bevestigd',pending:'Nog niet bevestigd',unsubscribed:'Afgemeld'};
const labels={home:'Vandaag',book:'Boekingen',bell:'Meldingen',manage:'Beheer',members:'Weekendalert',deals:'Deals',insights:'Boekingsinzichten',errors:'Foutmeldingen'};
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
const link=(path,label)=>'<a class="smallaction" href="../'+esc(path)+'">'+esc(label)+' →</a>';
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
  generation++;seq++;core.clearSession();admin=dev=feed=refreshing=null;list=[];p=1;mode='all';query='';lastSeen=0;failed=false;page='home';
  hide();nav.hidden=$('settings').hidden=$('snack').hidden=true;nav.replaceChildren();audio.pause();
  main.innerHTML='<section class="hero"><span class="label">SeasonDeals</span><h1>Welkom terug</h1><span class="fig">'+ico('lock')+'Beveiligde omgeving</span></section>'+
    '<h2 class="formhead">Inloggen</h2><p class="sm">Gebruik je account van het adminportaal.</p><form id="login" method="post"><label class="field" for="email">E-mailadres</label><input id="email" name="email" required type="email" inputmode="email" autocomplete="username" autocapitalize="none"><label class="field" for="password">Wachtwoord</label><input id="password" name="password" required type="password" autocomplete="current-password"><p role="alert" id="loginError" class="sm error sub">'+esc(msg)+'</p><button class="primary">Inloggen</button></form>'+(installed()?'':how);
  main.scrollTop=0;
}
async function request(path,opts={}){
  const g=generation,ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),24000);
  try{
    const r=await core.request(path,{...opts,cache:'no-store',signal:ctrl.signal});
    if(g!==generation)throw Error('session');return r;
  }catch(e){if(g===generation&&path!=='/auth/login'&&(e.status===401||e.status===403))login('Log opnieuw in met een actief beheerdersaccount.');throw e;}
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
    nav.hidden=$('settings').hidden=false;go('home');registerWorker();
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
      f.reset();sessionStorage.setItem(core.config.tokenKey,token);await start();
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
      if(['home','bell'].includes(page))renderFeed();
      navBar();if(clicked){const dest=clicked;clicked='';openNotice(dest);}
    }catch{if(g===generation&&admin){failed=true;if(['home','bell'].includes(page))renderFeed();}}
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
    html+=btn('manage','Beheer','primary','grid')+btn('listen','Beluister kassageluid','tone','sound');
    html+='<div class="line"><h2>Laatste activiteit</h2>'+btn('bell','Bekijk alles','see')+'</div>'+group(recent.slice(0,4).map(eventRow).join(''),'Nog geen betalingen, boekingsmeldingen of aanmeldingen in de afgelopen 30 dagen.');
    html+='<div class="line"><span class="sm">Bijgewerkt om '+time(feed.now)+'</span>'+btn('refresh','Vernieuw','see')+'</div>';
    if(!installed()&&iphone)html+=how;
  }else{
    const filtered=mode==='all'?recent:feed.items.filter(e=>mode==='attention'?['problem','cancelled'].includes(e.type):e.type===mode);
    html+=tabs('mode',{all:'Alle meldingen',paid:'Betaald',confirmed:'Bevestigd',attention:'Aandacht',signup:'Weekendalert',idle:'Niet betaald'},mode);
    html+='<p class="sm">Afgelopen 30 dagen · '+filtered.length+' '+(filtered.length===1?'melding':'meldingen')+'</p>';
    html+=mode==='idle'?'<p class="sm sub">Minimaal 30 minuten zonder betaling. Deze pogingen geven geen pushmelding.</p>':'';
    html+='<div class="sub">'+group(filtered.slice((p-1)*25,p*25).map(eventRow).join(''),'Geen meldingen in deze selectie.')+'</div>'+paged(p,Math.ceil(filtered.length/25))+btn('settings','Meldingen instellen');
  }
  main.innerHTML=html;
}

function go(target){
  if(!admin||!Object.hasOwn(labels,target))return;
  hide();page=target;query='';p=1;mode='all';list=[];navBar();reload(true);
}
function manage(){
  return group(row('deals','book','Deals beheren','Zoeken, status bekijken en bewerken')+
    row('members','mail','Weekendalert','Aanmeldingen en boekingsgeschiedenis','','blue')+
    row('insights','pay','Boekingsinzichten','Van boekklik tot hotelbevestiging')+
    row('errors','warn','Foutmeldingen','Technische fouten en boekingsproblemen','','red')+
    row('settings','settings','Instellingen','Pushmeldingen, geluid en account','','orange'))+
    link('index.html','Volledig adminportaal');
}
async function orders(term='',nr=1,paid=true){
  const q=new URLSearchParams({scope:'production',date_from:'0',date_to:'4102444799999',page:String(nr),per_page:'25'});
  if(term)q.set('search',term.replace(/^#/,''));
  if(paid)q.set('status','paid');
  const r=data.normalize(await request('/orders?'+q)),items=data.normalize(r.items),meta=data.normalize(r.pagination)||r;
  const pages=Number(meta.total_pages??meta.pageTotal);
  if(r.scope!=='production'||!Array.isArray(items)||!Number.isSafeInteger(pages)||pages<0)throw Error('orders');
  return {items:items.filter(i=>!data.isTest(i)&&(!paid||i.payment_status==='paid')),pages:Math.max(1,pages)};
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
    link('booking-insights.html#order-'+Number(o.id),'Bekijk boekingsverloop')+(events.includes('problem')?link('checkout-incidents.html#order-'+Number(o.id),'Boeking controleren'):''));
}
async function memberDetail(m){
  const body='<h3>'+esc(m.name||m.email)+'</h3>'+pairs([['E-mailadres',m.email],['Status',memberLabels[m.status]],['Plaats',m.city],['Aanmelding',short(m.created)],['Bevestigd',short(m.confirmed)],['Afgemeld',short(m.stopped)],['Verzonden',m.sent],['Laatste verzending',short(m.last)]])+'<div class="line"><h2>Boekingen</h2></div>';
  const id=show('Weekendalert',body+'<p class="sm" id="history">Boekingen ophalen…</p>');
  try{
    const r=await request('/admin-activity?view=history&member_id='+Number(m.id));
    if(id!==dialog)return;
    $('history').outerHTML=group(r.items.map(o=>row('lookup:'+o.id,'book',o.title||'Order #'+o.id,day(o.checkin)+' · '+({refunded:'Terugbetaald',confirmed:'Bevestigd',cancelled:'Geannuleerd',paid:'Betaald'})[o.state])).join(''),'Geen betaalde boekingen gevonden.')+link('weekend-alert.html#member-'+Number(m.id),'Volledig profiel');
  }catch{if(id===dialog)$('history').textContent='Boekingen konden niet worden opgehaald.';}
}
async function lookup(id,member=false){
  const d=show(member?'Aanmelding':'Boeking','<p class="sm">Gegevens ophalen…</p>');
  try{
    const rows=member?await pages('members',generation):(await orders(String(id),1,false)).items;
    if(d!==dialog)return;
    const record=rows.find(x=>+x.id===+id);
    if(record)return member?memberDetail(record):orderDetail(record);
    show('Geen gegevens','<p class="sm">Het gekoppelde record is niet meer beschikbaar in dit overzicht.</p>'+link(member?'weekend-alert.html#member-'+id:'booking-insights.html#order-'+id,'Bekijk het portaal'));
  }catch{if(d===dialog)show('Laden mislukt',btn((member?'subscriber:':'lookup:')+id,'Opnieuw proberen'));}
}
function openNotice(k){
  if(k==='test'){snack('Proefmelding geopend');return;}
  if(!/^(paid|confirmed|signup|cancelled|problem|idle)-[1-9]\d*$/.test(k))return;
  const [type,id]=k.split('-');
  if(type==='signup')return lookup(id,true);
  if(type==='idle')return show('Niet betaald','<p class="sm">Voor order #'+id+' was na 30 minuten nog geen betaling geregistreerd.</p>'+link('booking-insights.html#order-'+id,'Bekijk boekingsverloop'));
  lookup(id);
}
function dealDetail(d){
  show('Deal #'+d.id,'<h3>'+esc(d.title||d.hotel_name||'Verblijf')+'</h3>'+pairs([['Hotel',d.hotel_name||d.hotel?.name],['Status',dealLabel(d)],['Bron',d.source==='provider_sync'?'Leverancier':'Partner'],['Actief',d.is_active?'Ja':'Nee'],['Prijs in beheer',money(d.price,d.currency)]])+'<p class="sm">Controleer de actuele prijs en beschikbaarheid in de deal.</p>'+link('deal-detail.html?id='+Number(d.id),'Openen en bewerken'));
}
function directory(){
  const m=page==='members', needle=query.toLocaleLowerCase('nl').replace(/^#/,'');
  const filtered=list.filter(d=>{
    const f=m?d.status:d.is_active&&d.status==='active'?'active':'other';
    return (mode==='all'||mode===f)&&[d.id,d.email,d.name,d.city,d.title,d.hotel_name,d.hotel?.name].filter(Boolean).join(' ').toLocaleLowerCase('nl').includes(needle);
  });
  const result=filtered.slice((p-1)*25,p*25).map(d=>m?row('member:'+d.id,'mail',d.name||d.email,[d.name&&d.email,memberLabels[d.status],short(d.created)].filter(Boolean).join(' · '),'',d.status==='active'?'':'blue'):
    row('deal:'+d.id,'book',d.title||d.hotel_name||'Deal #'+d.id,'#'+d.id+' · '+dealLabel(d)+' · '+(d.source==='provider_sync'?'Leverancier':'Partner'),'',d.is_active?'':'orange')).join('');
  return search(query,m?'Naam, e-mail of plaats':'Hotel, titel of nummer')+tabs('mode',m?{all:'Alle',active:'Bevestigd',pending:'In afwachting',unsubscribed:'Afgemeld'}:{all:'Alle',active:'Actief',other:'Overige'},mode)+
    '<p class="sm">'+filtered.length+' van '+list.length+(m?' aanmeldingen':' deals in beheer')+'</p><div class="sub">'+group(result,'Geen resultaten gevonden.')+'</div>'+paged(p,Math.ceil(filtered.length/25))+link(m?'weekend-alert.html':'deals.html',m?'Weekendalert beheren':'Volledig dealbeheer');
}
function insights(rows){
  const distinct=k=>new Set(rows.filter(r=>r[k]&&r.order_id).map(r=>r.order_id)).size;
  return tabs('mode',{all:'7 dagen',today:'1 dag',month:'30 dagen'},mode)+
    pairs([['Boekpogingen',rows.length],['Betaalpagina klaar',distinct('checkout_created')],['Betaalde orders',distinct('payment_confirmed')],['Hotel bevestigd',distinct('booking_confirmed')],['Pogingen met fouten',rows.filter(r=>r.technical_error).length]])+
    '<p class="sm note">Je ziet unieke orders per stap en het totale aantal pogingen. Gemarkeerde tests tellen niet mee.</p>'+link('booking-insights.html','Alle boekingspogingen');
}
async function errors(){
  const [r,issues]=await Promise.all([request('/checkout-errors'),pages('incidents',generation)]);
  if(!Array.isArray(r.items))throw Error('missing');
  const open=r.items.filter(i=>!data.isTest(i)&&i.code!=='CHECKOUT_TEST'&&i.state!=='resolved');
  return '<h2 class="sub">Boekingen met aandacht</h2><div class="sub">'+group(issues.map(i=>row('lookup:'+i.order_id,'warn',i.hotel_name||'Boeking','Order #'+i.order_id+' · '+day(i.checkin),'','red')).join(''),'Geen openstaande boekingsproblemen.')+'</div>'+
    '<h2 class="sub">Open technische fouten</h2><div class="sub">'+group(open.map(e=>row('error:'+e.deal_id,'warn',issueLabels[e.code]||e.code||'Fout bij afrekenen','Deal #'+e.deal_id+' · '+short(e.last_seen_at||e.created_at),'','orange')).join(''),'Geen openstaande technische fouten.')+'</div>'+link('checkout-incidents.html','Fouten onderzoeken');
}
async function reload(fetchList=true){
  const s=++seq;main.scrollTop=0;
  if(page==='home'||page==='bell'){
    if(page==='bell'&&mode==='all'&&p===1)seen();navBar();renderFeed();if(fetchList)refresh();return;
  }
  main.innerHTML=header()+'<p class="sm" role="status">Gegevens ophalen…</p>';
  try{
    let body;
    if(page==='manage')body=manage();
    if(page==='book'){
      const r=await orders(query,p);if(s!==seq)return;list=r.items;
      body=search(query,'Naam, e-mail of ordernummer')+'<p class="sm">Betaalde orders · productie</p><div class="sub">'+group(list.map(orderRow).join(''),query?'Geen betaalde boekingen gevonden.':'Er zijn nog geen betaalde boekingen.')+'</div>'+paged(p,r.pages)+link('orders.html','Omzet en orders');
    }
    if(['members','deals'].includes(page)){
      if(fetchList){
        const all=page==='members'?await pages('members',generation):(await data.all('/deals')).filter(r=>!data.isTest(r));
        if(s!==seq)return;list=all;
      }
      body=directory();
    }
    if(page==='insights')body=insights(await pages('insights',generation,mode==='today'?1:mode==='month'?30:7));
    if(page==='errors')body=await errors();
    if(seq===s)main.innerHTML=header()+body;
  }catch(e){
    if(s!==seq)return;
    if([401,403].includes(e.status))return login('Log opnieuw in met je beheeraccount.');
    main.innerHTML=header()+'<p class="sm error note">Dit overzicht kon niet volledig worden opgehaald.</p>'+btn('refresh','Opnieuw proberen')+link('index.html','Open adminportaal');
  }
}

let workerPromise=null;
function registerWorker(){
  if(!('serviceWorker' in navigator))return Promise.resolve(null);
  if(!workerPromise)workerPromise=navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    .then(()=>navigator.serviceWorker.ready).then(reg=>{if(reg.scope!==new URL('./',location.href).href)throw Error('scope');swReg=reg;return reg;})
    .catch(()=>{workerPromise=null;return null;});
  return workerPromise;
}
const switches=(a,value,text)=>'<label class="row"><span class="txt"><b>'+esc(text)+'</b></span><input type="checkbox" class="switch" role="switch" name="'+a+'" '+(value?'checked':'')+'></label>';
const personal=()=>'<h3 class="sub">Kassageluid</h3><p class="sm">Alleen bij een nieuwe betaling terwijl de app open is. Tik na het openen op ‘Beluister kassageluid’ als je iPhone het geluid blokkeert.</p><div class="group">'+switches('play',play,'Geluid bij betaling')+'</div>'+btn('listen','Beluister kassageluid','tone','sound')+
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
      '<p class="sm">Controle elke minuut. Op het toegangsscherm zie je alleen het soort melding. iOS bepaalt het geluid en houdt rekening met Focus en de stille modus.</p>'+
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
      const r=await mobile('link',{subscription:sub.toJSON(),prefs});if(!r.linked)throw Error('link');
      snack('Meldingen ingesteld voor dit toestel.');
    }
    if(d===dialog&&admin)await settings();
  }catch{if(d===dialog)snack(action==='test'?'Proefmelding mislukt. Wacht 15 seconden en probeer opnieuw.':'Opslaan mislukt. Controleer je verbinding en probeer opnieuw.');}
  finally{pushBusy=false;buttons.forEach(b=>b.disabled=false);}
}
async function logout(){
  if(pushBusy)return;pushBusy=true;seq++;generation++;admin=null;list=[];feed=null;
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
  if(e.target===$('veil')&&!pushBusy)return hide();
  const a=e.target.closest('button[data-act]')?.dataset.act;if(!a||!admin||pushBusy)return;
  const [cmd,arg]=a.split(':');const item=()=>list.find(x=>+x.id===+arg);
  if(Object.hasOwn(labels,cmd))return go(cmd);
  switch(cmd){
    case 'refresh':return reload(true);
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
    case 'error':return show('Technische fout',link('checkout-incidents.html','Fouten onderzoeken')+(+arg>0?link('deal-detail.html?id='+(+arg),'Open deal'):''));
    case 'today':return show('Vandaag ontvangen','<p class="sm">Online betaald sinds middernacht in Nederland. Terugbetaalde orders en lokale toeslagen tellen niet mee.</p>'+group(feed.items.filter(e=>e.type==='paid'&&!e.refunded&&day(e.at)===day(feed.now)).map(eventRow).join(''),'Vandaag nog geen betalingen.')+btn('book','Alle boekingen'));
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pushBusy)hide();});
function onNotice(){
  const m=location.hash.match(/^#notice-(test|(?:paid|confirmed|signup|problem|cancelled)-[1-9]\d*)$/);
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
onNotice();start();
})();
