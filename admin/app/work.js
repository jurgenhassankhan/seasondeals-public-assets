(()=>{
 'use strict';
 const c=window.AdminCore, $=id=>document.getElementById(id);
 const icons=['<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>','<path d="M3 20V5m0 9h18v6M7 14V9h11q3 0 3 3v2M3 18h18"/><circle cx="5" cy="11.5" r="2"/>','<path d="M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 2v1"/>'];
 const base=c.request,amount=c.money;
 c.money=v=>v==null||v===''||!Number.isFinite(+v)?'—':amount(v);
 let dirty=false,committing=false;
 function leave(route,force=false){
  if(!force&&(dirty||committing)&&!confirm(committing?'Er loopt nog een aanvraag. Controleer het resultaat voordat je het opnieuw probeert. Doorgaan?':'Wijzigingen verlaten? Controleer of je alles hebt opgeslagen.'))return;
  location.assign('./'+route);
 }
 c.request=async(path,opts={})=>{
  const write=opts.method==='PATCH'||path.endsWith('/commit');
  try{
   if(write)committing=true;
   const r=await base(path,{...opts,cache:'no-store'});
   if(write&&path.endsWith('/workflow')&&JSON.parse(opts.body).action==='save_content')dirty=false;
   if(path.startsWith('/supplier-deals/')&&r?.supplier_deal?.environment==='sandbox')throw Error('Alleen productieaanbod in de mobiele app.');
   if(path.startsWith('/deals/')&&window.AdminOfferData.isTest(r?.deal||r))throw Error('Testdeal buiten het mobiele overzicht.');
   if(path.startsWith('/deals/')&&r){
    const deal=r.deal||r;
    if(deal.description&&!deal.long_description)deal.long_description=deal.description;
   }
   if(path==='/supplier-import/search'&&Array.isArray(r?.items)){
    const filters=JSON.parse(opts.body).filters;
    r.items=r.items.map(t=>({...t,adults:Number(t.adults)||Number(filters.adults),city:t.city||filters.city}));
   }
   return r;
  }catch(e){if(e.status===401){c.clearSession();location.replace('./');}throw e;}
  finally{if(write)committing=false;}
 };
 c.requireAuth=async()=>{
  if(!sessionStorage.getItem(c.config.tokenKey)){location.replace('./');return null;}
  try{
   const r=await c.request('/auth/me'),u=r.admin||r.data||r;
   if(!u||!['superadmin','platform_admin','admin'].includes(u.role)||u.is_active===false)throw Error('auth');
   return u;
  }catch{location.replace('./');return null;}
 };
 c.mountShell=()=>{
  $('admin-page').hidden=false;
  $('nav').innerHTML=['Overzicht','Boekingen','Meldingen'].map((t,i)=>'<button data-go="'+['','#book','#bell'][i]+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[i]+'</svg>'+t+'</button>').join('');
  $('nav').hidden=false;
 };
 document.addEventListener('input',e=>{if($('deal-detail')&&e.target.closest('form'))dirty=true;});
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-go]');if(b){e.preventDefault();leave(b.dataset.go);return;}
  if(e.target.closest('#commit-selection')&&!confirm('De geselecteerde tarieven opnieuw controleren en als concept importeren?')){e.preventDefault();e.stopImmediatePropagation();}
  const a=e.target.closest('a');if(!a)return;
  const href=a.getAttribute('href')||'';
  if(!/^deal-detail\.html\?id=[1-9]\d*$/.test(href)&&!/^https:\/\/www\.seasondeals\.nl\/deals\/[a-z0-9-]+$/.test(href))e.preventDefault();
 },true);
 const target=$('deal-detail');
 if(target){
  const clean=()=>{
   for(const p of target.querySelectorAll('.notice'))if(p.textContent.endsWith('Boeken blijft tot de livegang gesloten.'))p.textContent='Na goedkeuring wordt de deal zichtbaar. De actuele beschikbaarheid wordt afzonderlijk gecontroleerd.';
   for(const b of target.querySelectorAll('.hotel-line'))if(b.textContent.trim().endsWith('·'))b.textContent=b.textContent.trim().slice(0,-1).trim();
   target.querySelectorAll('a[href^="../"]').forEach(a=>{const box=a.closest('.panel');if(box&&box.querySelector('a[href^="../deal-preview"]'))box.remove();else a.remove();});};
  new MutationObserver(clean).observe(target,{subtree:true,childList:true});
 }
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
 navigator.serviceWorker?.addEventListener('message',e=>{
  if(e.data?.open&&/^(test|(?:paid|confirmed|signup|problem|cancelled)-[1-9]\d*)$/.test(e.data.open))leave('#notice-'+e.data.open);
 });
})();
