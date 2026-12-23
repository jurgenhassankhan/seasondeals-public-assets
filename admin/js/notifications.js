(() => {
  'use strict';
  const labels = {
    signup: 'Nieuwe aanmelding Weekendalert', paid: 'Betaling ontvangen',
    problem: 'Hotelboeking controleren', cancelled: 'Boeking geannuleerd',
    idle: 'Mogelijk afgehaakt'
  };
  const hints = {
    signup: 'Bekijk de inschrijving en de bevestigingsstatus.',
    paid: 'Betaling bevestigd. Bekijk de order voor de boekingsgegevens.',
    problem: 'Wel betaald. De hotelbevestiging ontbreekt of geeft een fout.',
    cancelled: 'Controleer de reservering en eventuele terugbetaling.',
    idle: 'Minstens 30 minuten na doorsturen nog onbetaald.'
  };
  const keyPattern = /^(signup|paid|problem|cancelled|idle)-[1-9]\d*$/;
  function target(e) {
    if (e.type === 'signup') return 'weekend-alert.html#member-' + e.id;
    if (e.type === 'problem') return 'checkout-incidents.html#order-' + e.id;
    if (e.type === 'paid') return 'orders.html#order-' + e.id;
    return 'booking-insights.html#order-' + e.id;
  }
  function mount(core, admin, shell) {
    if (!admin || !['admin','superadmin','platform_admin'].includes(admin.role)) return;
    const container = document.createElement('div');
    container.className = 'sd-notices';
    container.innerHTML = `
      <button type="button" class="sd-bell" aria-controls="sd-tray" aria-expanded="false" aria-label="Meldingen">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 6-2 6-2 8h16c0-2-2-2-2-8M10 20a2.4 2.4 0 0 0 4 0M12 2v1"/></svg>
        <span hidden></span>
      </button>
      <section id="sd-tray" aria-label="Meldingen" hidden>
        <header><h2>Meldingen</h2><button type="button" data-close aria-label="Meldingen sluiten">×</button></header>
        <div class="sd-filters"><button type="button" data-unread aria-pressed="false">Ongelezen</button><button type="button" data-all>Alles als gelezen</button></div>
        <p role="status"></p><div class="sd-items"></div>
        <footer><span>Afgelopen 30 dagen</span><button type="button" data-refresh>Vernieuwen</button></footer>
      </section>`;
    shell.querySelector('.admin-account-wrap').before(container);
    const get = s => container.querySelector(s), bell=get('.sd-bell'), tray=get('#sd-tray'), badge=get('.sd-bell span');
    const storage = 'sd.admin.read.v1.'+(admin.id||admin.admin_id||'session');
    function saved() {
      try { return new Set(JSON.parse(localStorage.getItem(storage)||'[]').filter(k=>keyPattern.test(k))); }
      catch { return new Set(); }
    }
    let entries=[], read=saved(), loading=false, onlyNew=false, error='', loaded=false, lastFetch=0, size=20;
    const wanted = location.hash.match(/^#notice-([a-z]+-\d+)$/)?.[1];
    let focusEvent=keyPattern.test(wanted)?wanted:'';
    function mark(keys) {
      read = new Set([...saved(), ...read, ...keys]);
      try { localStorage.setItem(storage, JSON.stringify([...read].slice(-5000))); } catch {}
    }
    function draw() {
      const count=entries.filter(e=>!read.has(e.key)).length;
      badge.hidden=!count&&!error;
      badge.textContent=error?'!':(count>99?'99+':count);
      bell.setAttribute('aria-label',error?'Meldingen tijdelijk niet beschikbaar':'Meldingen, '+count+' ongelezen');
      if (tray.hidden) return;
      const visible=entries.filter(e=>!onlyNew||!read.has(e.key));
      get('[data-unread]').setAttribute('aria-pressed',String(onlyNew));
      get('[data-all]').disabled=!count;
      get('[role=status]').textContent=error||(loading&&!loaded?'Meldingen ophalen…':
        !visible.length?(onlyNew?'Alles gelezen.':'Nog geen meldingen.'):
        count+' ongelezen · gelezen status op dit apparaat');
      const esc=core.escapeHtml;
      get('.sd-items').innerHTML=visible.slice(0,size).map(e=>
        `<a href="${target(e)}" data-key="${e.key}" class="sd-item ${e.type} ${read.has(e.key)?'':'new'}">
          <strong>${labels[e.type]}${e.type==='signup'?'':' · #'+e.id}</strong>
          ${e.detail?'<span>'+esc(e.detail)+'</span>':''}<small>${hints[e.type]}</small>
          <time>${esc(core.date(e.at,true))}</time></a>`).join('')+
        (visible.length>size?'<button data-more type="button">Meer bekijken</button>':'');
      if (focusEvent && loaded) {
        const match=get('[data-key="'+focusEvent+'"]');
        if(match) match.focus(); else get('[role=status]').textContent='De melding is niet meer actueel.';
        focusEvent='';
      }
    }
    async function refresh() {
      if (loading || document.hidden) return;
      loading=true;get('[data-refresh]').disabled=true;
      if (!loaded) draw();
      try {
        const res=await core.request('/admin-activity?view=feed',{cache:'no-store',signal:AbortSignal.timeout(20000)});
        if (!Array.isArray(res.items)) throw Error();
        entries=res.items.filter(e=>Number.isSafeInteger(e.id)&&e.id>0&&keyPattern.test(e.key)&&e.key===e.type+'-'+e.id&&Number.isFinite(e.at));
        loaded=true;error='';lastFetch=Date.now();
        if (focusEvent) size=Math.max(size,1+entries.findIndex(e=>e.key===focusEvent));
      } catch(e) {
        if ([401,403].includes(e.status)) {entries=[];core.clearSession();core.redirectToLogin();return;}
        error=loaded?'Vernieuwen mislukt. Je ziet de vorige stand.':'Meldingen tijdelijk niet beschikbaar. Probeer opnieuw.';
      } finally { loading=false;get('[data-refresh]').disabled=false;draw(); }
    }
    function toggle(open) {
      tray.hidden=!open; bell.setAttribute('aria-expanded',String(open));
      if(open){draw();if(Date.now()-lastFetch>30000)refresh();}
    }
    bell.onclick=()=>toggle(tray.hidden);
    get('[data-close]').onclick=()=>{toggle(false);bell.focus();};
    get('[data-unread]').onclick=()=>{onlyNew=!onlyNew;size=20;draw();};
    get('[data-all]').onclick=()=>{mark(entries.map(e=>e.key));draw();};
    get('[data-refresh]').onclick=refresh;
    get('.sd-items').onclick=ev=>{
      const a=ev.target.closest('a[data-key]');
      if(a) {mark([a.dataset.key]);a.classList.remove('new');}
      if(ev.target.closest('[data-more]')){size+=20;draw();}
    };
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!tray.hidden){toggle(false);bell.focus();}});
    // Drawing the next page replaces the clicked button before the event reaches document.
    document.addEventListener('click',e=>{if(!e.composedPath().includes(container))toggle(false);});
    window.addEventListener('storage',e=>{if(e.key===storage){read=saved();draw();}});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastFetch>60000)refresh();});
    window.setInterval(refresh,120000);
    if(focusEvent)toggle(true);else refresh();
  }
  window.SeasonDealsNotices = {mount};
})();
