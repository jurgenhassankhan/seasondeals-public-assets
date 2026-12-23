(() => {
  'use strict';
  // Beheerscherm voor boekingsinzichten.
  const core=window.AdminCore,esc=core.escapeHtml,$=id=>document.getElementById(id);
  const names={repeat:'Herhaalde poging · bestaande boeking',checked:'Bestaande betaalpoging gecontroleerd',linked:'Doorverwezen naar dezelfde betaalpagina',pending:'Betaalstatus wordt gecontroleerd',started:'Gestart · uitkomst onbekend',redirect:'Doorsturen gestart',unpaid:'Betaalpagina klaar · niet betaald',failed:'Technische fout gemeld',cancelled:'Bezoeker ging terug',changed:'Aanbod opnieuw controleren',paid:'Betaald · hotel nog niet bevestigd',booked:'Hotel bevestigd',refunded:'Terugbetaald'};
  const causes={CHECKOUT_NETWORK:'Verbinding of antwoord bleef uit',CHECKOUT_RESPONSE:'Antwoord kon niet worden verwerkt',CHECKOUT_HTTP:'Checkoutaanvraag afgewezen',CHECKOUT_LINK:'Betaallink kon niet worden bevestigd',CHECKOUT_PRICE:'Prijscontrole niet geslaagd',CHECKOUT_UNKNOWN:'Oorzaak nog niet vastgesteld'};
  let rows=[],cursor=0,more=false,busy=false,days=7,failed=false;
  init();
  async function init(){try{const admin=await core.requireAuth();if(!admin)return;core.mountShell({active:'booking-insights',title:'Boekingsinzichten',subtitle:'Van boekklik naar betaling en bevestigde hotelboeking.'},admin);$('journey-refresh').onclick=()=>load(true);$('journey-days').onchange=()=>load(true);$('journey-tests').onchange=render;$('journey-filter').onchange=render;$('journey-search').oninput=render;$('journey-more').onclick=()=>load(false);
    const selected=location.hash.match(/^#order-([1-9]\d*)$/)?.[1];
    if(selected){$('journey-days').value='30';$('journey-search').value='#'+selected;}
    await load(true);
    while(selected && more && !failed && !rows.some(r=>String(r.order_id)===selected))await load(false);}catch(e){$('journey-status').textContent='Het overzicht kon niet worden geladen. Probeer opnieuw.';}}
  async function load(reset){if(busy)return;busy=true;failed=false;$('journey-refresh').disabled=true;$('journey-days').disabled=true;$('journey-more').disabled=true;if(reset){rows=[];cursor=0;more=false;days=Number($('journey-days').value);$('journey-cards').innerHTML='';$('journey-list').textContent='Gegevens laden…';}$('journey-status').textContent='Boekingsinzichten laden…';try{let pages=0;do{const d=await core.request(`/booking-insights?days=${days}&after_id=${cursor}`);if(!Array.isArray(d.items)||typeof d.has_more!=='boolean')throw Error('Unexpected response');const next=Number(d.next_cursor);if(d.has_more&&(!Number.isSafeInteger(next)||next<=cursor))throw Error('Invalid page');rows.push(...d.items);cursor=next||cursor;more=d.has_more;}while(more&&++pages<10);render();}catch(e){failed=true;$('journey-status').textContent='Niet volledig geladen. Vernieuw het overzicht om opnieuw te proberen.';$('journey-cards').innerHTML='';$('journey-list').textContent='De cijfers zijn tijdelijk niet beschikbaar.';$('journey-more').hidden=true;}finally{busy=false;$('journey-refresh').disabled=false;$('journey-days').disabled=false;$('journey-more').disabled=false;}}
  function attemptStatuses(rows) {
    const redirects = new Map();
    for (const row of rows) {
      if (!row.order_id || row.stage !== 'redirect') continue;
      const previous = redirects.get(row.order_id);
      if (!previous || row.created_at < previous.created_at ||
          (row.created_at === previous.created_at && row.id < previous.id)) redirects.set(row.order_id, row);
    }
    return rows.map(row => {
      if (!row.order_id || !['paid','booked','refunded'].includes(row.status)) return row;
      const first = redirects.get(row.order_id);
      let status = row.stage;
      if (status === 'redirect') status = first === row ? row.status : 'linked';
      if (status === 'pending') {
        status = row.booking_confirmed && first && first.created_at < row.created_at ? 'repeat' : 'checked';
      }
      return {...row, status: names[status] ? status : 'started'};
    });
  }
  function render(){if(failed)return;const mode=$('journey-tests').value;const data=rows.filter(r=>mode==='all'||(mode==='tests'?r.is_test:!r.is_test));const unique=fn=>new Set(data.filter(fn).map(r=>r.order_id).filter(Boolean)).size;const cards=[['Boekpogingen',data.length,'Geregistreerde boekklikken',''],['Betaalpagina klaar',unique(r=>r.checkout_created),'Unieke orders met Stripe-checkout',''],['Technische fouten',data.filter(r=>r.technical_error).length,'Pogingen met een foutsignaal','is-error'],['Betaald',unique(r=>r.payment_confirmed),'Betaling bevestigd in backend',''],['Hotel bevestigd',unique(r=>r.booking_confirmed),'Betaling én reservering bevestigd','is-success']];$('journey-cards').innerHTML=cards.map(([label,n,note,cls])=>`<div class="journey-card ${cls}"><span>${label}</span><strong>${more?'≥ ':''}${n}</strong><small>${note}</small></div>`).join('');$('journey-status').textContent=more?'Gedeeltelijk overzicht: er zijn meer registraties. Laad alles voor volledige aantallen.':`${data.length} pogingen in de gekozen periode · bijgewerkt om ${new Date().toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Amsterdam'})}${mode==='customers'?' · gemarkeerde tests uitgesloten':''}`;$('journey-more').hidden=!more;const q=$('journey-search').value.trim().toLowerCase(),status=$('journey-filter').value;const visible=attemptStatuses(rows).filter(r=>mode==='all'||(mode==='tests'?r.is_test:!r.is_test)).filter(r=>(status==='all'||r.status===status)&&(q.startsWith('#')?'#'+r.order_id===q:[r.hotel_name,r.campaign,r.source].join(' ').toLowerCase().includes(q))).sort((a,b)=>b.created_at-a.created_at);if(!visible.length){$('journey-list').className='empty-state';$('journey-list').textContent=rows.length?'Geen pogingen voor deze selectie.':'Nog geen boekpogingen gemeten sinds de nieuwe registratie actief is.';return;}$('journey-list').className='table-wrap';$('journey-list').innerHTML=`<table class="data-table"><thead><tr><th>Wanneer / hotel</th><th>Laatst bekende stap</th><th>Herkomst</th><th>Order</th></tr></thead><tbody>${visible.map(r=>`<tr><td><strong>${esc(r.hotel_name)}</strong> ${r.is_test?'<span class="journey-test">TEST</span>':''}<br><small>${esc(core.date(r.created_at,true))}</small></td><td><span class="journey-badge ${esc(r.status)}">${esc(names[r.status]||'Uitkomst onbekend')}</span>${r.technical_error?`<br><small>${esc(causes[r.code]||'Controleer de opgeslagen foutmelding')}${r.http_status?' · HTTP '+esc(r.http_status):''}</small>`:''}</td><td>${esc(r.campaign||'Campagne onbekend')}<br><small>${esc([r.source,r.medium].filter(Boolean).join(' / ')||'Geen herkomst meegestuurd')}</small></td><td>${r.order_id?`<a href="checkout-recovery.html?order=${encodeURIComponent(r.order_id)}&environment=production">#${esc(r.order_id)} →</a><br>${esc(core.money(r.amount))}`:'Nog geen gekoppelde order'}</td></tr>`).join('')}</tbody></table>`;}
})();
