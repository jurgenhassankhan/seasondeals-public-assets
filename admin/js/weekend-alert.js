(() => {
  'use strict';
  const core=window.AdminCore, $=id=>document.getElementById(id), esc=core.escapeHtml;
  const labels={active:'Bevestigd',pending:'Nog niet bevestigd',unsubscribed:'Afgemeld'};
  const states={paid:'Betaald',refunded:'Terugbetaald',cancelled:'Geannuleerd',confirmed:'Hotel bevestigd'};
  const city=c=>c==='alle'?'Alle steden':c==='den-haag'?'Den Haag':c?String(c).replace(/^./,x=>x.toUpperCase()):'Onbekend';
  const date=t=>t?core.date(t,true):'—';
  let members=[], ready=false, busy=false, page=0, version=0, overview=null;
  const limit=25;
  init();
  async function init(){
    try{
      const admin=await core.requireAuth();
      if(!admin)return;
      core.mountShell({active:'weekend-alert',title:'Weekendalert',subtitle:'Aanmeldingen, bevestigingen en verzonden hoteldeals.'},admin);
      $('alert-refresh').onclick=refresh;
      $('alert-cards').onclick=e=>{
        const card=e.target.closest('button[data-state]');
        if(card)openList(card.dataset.state);
      };
      $('alert-search').oninput=$('alert-filter').onchange=()=>{page=0;render();};
      $('alert-before').onclick=()=>{page--;render();};
      $('alert-next').onclick=()=>{page++;render();};
      $('alert-list').onclick=e=>{
        const id=e.target.closest('button[data-id]')?.dataset.id;
        if(id)showMember(Number(id));
      };
      $('alert-close').onclick=()=>$('alert-detail').close();
      $('alert-detail').onclose=()=>{version++;$('alert-person').replaceChildren();$('alert-history').replaceChildren();};
      $('alert-export').onclick=exportList;
      window.addEventListener('hashchange',followLink);
      await refresh();
    }catch{ $('alert-status').textContent='Overzicht niet beschikbaar. Meld je opnieuw aan.'; }
  }
  async function refresh(){
    if(busy)return;
    $('alert-refresh').disabled=busy=true;
    reset();
    $('alert-status').textContent='Cijfers ophalen…';
    try {
      const d=await core.request('/weekend-alert-insights',{cache:'no-store'});
      const t=d.totals;
      const count=v=>{if(!Number.isSafeInteger(v)||v<0)throw Error();return v;};
      const cards=[
        ['all','Aanmeldingen',t.total,'Alle inschrijvingen bekijken'],
        ['active','Bevestigd',t.active,'Actieve ontvangers'],
        ['pending','Nog niet bevestigd',t.pending,'Ontvangen geen weekendalerts'],
        ['unsubscribed','Afgemeld',t.unsubscribed,'Uitgesloten van verzending'],
        ['recent','Nieuw deze week',t.new_7d,'Afgelopen zeven dagen'],
        ['sent','Weekendmails verzonden',t.sent,'Bekijk ontvangers']
      ];
      $('alert-cards').innerHTML=cards.map(([key,label,n,note])=>`<button type="button" class="journey-card" data-state="${key}" aria-controls="alert-directory" aria-pressed="false"><span>${label}</span><strong>${count(n)}</strong><small>${note} →</small></button>`).join('');
      $('alert-cities').innerHTML='<table class="data-table"><thead><tr><th>Voorkeur</th><th>Aangemeld</th><th>Bevestigd</th><th>Afgemeld</th></tr></thead><tbody>'+d.cities.map(c=>`<tr><td>${esc(city(c.city))}</td><td>${count(c.total)}</td><td>${count(c.active)}</td><td>${count(c.unsubscribed)}</td></tr>`).join('')+'</tbody></table>';
      $('alert-delivery').textContent=`Inschrijving ${d.public_enabled?'actief':'in testfase'} · automatische verzending ${d.weekly_enabled?'actief':'uit'} · ${count(t.queued)} in afwachting van verzendbevestiging. Laatste weekendmail op ${date(d.last_sent_at)}.`;
      $('alert-tests').textContent=`Apart gehouden tests · ${count(d.tests.total)} adressen, ${count(d.tests.active)} actief, ${count(d.tests.unsubscribed)} afgemeld en ${count(d.tests.sent)} weekendmails verzonden.`;
      $('alert-status').textContent='Bijgewerkt op '+date(d.updated_at)+' · kies een kaart om de inschrijvingen te bekijken.';
      overview=d;
    } catch {
      overview=null;
      for(const id of ['alert-cards','alert-cities','alert-delivery','alert-tests'])$(id).replaceChildren();
      $('alert-status').textContent='Cijfers tijdelijk niet beschikbaar. Klik op Vernieuwen om het opnieuw te proberen.';
    } finally {busy=false;$('alert-refresh').disabled=false;}
    if(overview) {
      if(location.hash.match(/^#member-\d+$/))await followLink();
      else if(!$('alert-directory').hidden)await openList($('alert-filter').value,false);
    }
  }
  function reset(){
    members=[];ready=false;page=0;version++;
    $('alert-detail').close();
    $('alert-list').replaceChildren();
    $('alert-count').textContent='';
    $('alert-pages').hidden=true;
    $('alert-export').disabled=true;
  }
  async function fetchMembers(){
    const contacts=[], ids=new Set();
    let before=0;
    do{
      const res=await core.request('/admin-activity?view=members&before_id='+before,{cache:'no-store'});
      if(!Array.isArray(res.items)||!Number.isSafeInteger(res.next)||res.next<0||(before&&res.next>=before))throw Error();
      for(const m of res.items){
        if(!Number.isSafeInteger(m.id)||m.id<=0||ids.has(m.id)||!Object.hasOwn(labels,m.status)||typeof m.email!=='string')throw Error();
        ids.add(m.id);contacts.push(m);
      }
      before=res.next;
    }while(before);
    return contacts;
  }
  async function followLink(){
    const id=Number(location.hash.match(/^#member-(\d+)$/)?.[1]);
    if(!id)return;
    await openList('all');
    if(ready)showMember(id);
    history.replaceState(null,'',location.pathname+location.search);
  }
  async function openList(state,focus=true){
    if(busy||!overview)return;
    $('alert-filter').value=state;
    $('alert-directory').hidden=false;
    if(focus){
      $('alert-search').value='';
      $('alert-directory').scrollIntoView({block:'start'});
      $('alert-search').focus({preventScroll:true});
    }
    page=0;
    if(!ready){
      busy=true;$('alert-refresh').disabled=true;
      $('alert-count').textContent='Inschrijvingen ophalen…';
      try{
        members=await fetchMembers();ready=true;
      }catch{
        reset();
        $('alert-count').textContent='Details konden niet worden opgehaald. Klik op Vernieuwen of meld je opnieuw aan.';
        return;
      }finally{busy=false;$('alert-refresh').disabled=false;}
    }
    render();
  }
  function selection(list){
    const state=$('alert-filter').value,q=$('alert-search').value.trim().toLowerCase();
    return list.filter(m=>(state==='all'||state===m.status||(state==='recent'&&m.created>=overview.updated_at-7*86400000)||(state==='sent'&&m.sent>0))&&
      [m.email,m.name,city(m.city)].join(' ').toLowerCase().includes(q));
  }
  function render(){
    if(!ready)return;
    const rows=selection(members);
    page=Math.min(Math.max(0,page),Math.max(0,Math.ceil(rows.length/limit)-1));
    document.querySelectorAll('#alert-cards button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.state===$('alert-filter').value)));
    $('alert-count').textContent=rows.length+' van '+members.length+' inschrijvingen'+(members.length===overview.totals.total?'':' · De lijst is gewijzigd. Vernieuw voor de actuele telling.');
    $('alert-list').innerHTML=rows.length?`<table class="data-table"><thead><tr><th>E-mailadres</th><th>Status</th><th>Voorkeur</th><th>Aangemeld</th><th></th></tr></thead><tbody>${rows.slice(page*limit,(page+1)*limit).map(m=>`<tr>
      <td><button type="button" class="text-link" data-id="${m.id}">${esc(m.email)}</button></td>
      <td><span class="sd-state ${m.status}">${labels[m.status]}</span></td><td>${esc(city(m.city))}</td><td>${esc(date(m.created))}</td>
      <td><button type="button" class="secondary-button" data-id="${m.id}">Details →</button></td></tr>`).join('')}</tbody></table>`:'<p class="sd-note">Geen inschrijvingen voor deze selectie.</p>';
    $('alert-pages').hidden=rows.length<=limit;
    $('alert-before').disabled=page===0;
    $('alert-next').disabled=(page+1)*limit>=rows.length;
    $('alert-page').textContent='Pagina '+(page+1)+' van '+Math.ceil(rows.length/limit);
    const n=rows.filter(m=>m.consent&&m.status==='active').length;
    $('alert-export').textContent='Excel · '+n+' bevestigd';
    $('alert-export').disabled=!n||busy;
  }
  async function exportList(){
    if(!ready||busy)return;
    busy=true;
    const controls=['alert-export','alert-refresh','alert-filter','alert-search'];
    controls.forEach(k=>$(k).disabled=true);
    try{
      const allowed=new Set(selection(members).filter(m=>m.consent&&m.status==='active').map(m=>m.id));
      members=await fetchMembers();
      const verified=selection(members).filter(m=>allowed.has(m.id)&&m.status==='active'&&m.consent&&m.confirmed);
      const rows=verified.map(m=>[m.email,m.name,city(m.city),date(m.created),date(m.confirmed),'Bevestigd']);
      if(rows.length)window.downloadAlertContacts([['E-mailadres','Naam','Voorkeursstad','Aangemeld','Bevestigd op','Status'],...rows]);
      $('alert-export-status').textContent=rows.length?'Excel-bestand gemaakt met '+rows.length+' bevestigde adressen.':'Geen bevestigde adressen meer in deze selectie.';
    }catch{$('alert-export-status').textContent='De actuele toestemming kon niet worden gecontroleerd. Geen export gemaakt.';}
    finally{busy=false;controls.forEach(k=>$(k).disabled=false);render();}
  }
  async function showMember(id){
    const m=members.find(x=>x.id===id);
    if(!m){$('alert-count').textContent='Deze inschrijving is niet gevonden.';return;}
    const v=++version;
    $('alert-person').innerHTML=`<h3>${esc(m.email)}</h3><span class="sd-state ${m.status}">${labels[m.status]}</span>
      <dl>${[['Naam',m.name||'Niet opgegeven'],['Voorkeursstad',city(m.city)],['Eerste aanmelding',date(m.created)],['Laatste aanvraag',date(m.requested)],['Bevestigd op',date(m.confirmed)],['Laatste afmelding',date(m.stopped)],['Herkomst',m.source||'Niet vastgelegd'],['Weekendmails',String(m.sent)],['Laatste verzending',date(m.last)]].map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
    const historyPanel=$('alert-history');
    historyPanel.textContent='Boekingen ophalen…';
    $('alert-detail').showModal();
    try{
      const response=await core.request('/admin-activity?view=history&member_id='+id,{cache:'no-store'});
      if(v!==version)return;
      if(!Array.isArray(response.items))throw Error();
      historyPanel.innerHTML=response.items.length?response.items.map(o=>`<p><strong>#${esc(o.id)} · ${esc(o.title)}</strong><br>${esc(states[o.state]||'Status onbekend')} · ${esc(o.checkin||'—')} – ${esc(o.checkout||'—')}</p>`).join(''):'Geen eerdere betaalde boekingen met dit e-mailadres gevonden.';
    }catch{if(v===version)historyPanel.textContent='Boekingen tijdelijk niet beschikbaar.';}
  }
})();
