'use strict';
// Deliberately no fetch handler. Never cache API responses or account details.
const captions={checkout:'Betaalpagina aangemaakt',paid:'Betaling ontvangen',confirmed:'Hotel bevestigd',problem:'Boeking controleren',cancelled:'Boeking geannuleerd',signup:'Nieuwe Weekendalert-aanmelding',test:'Proefmelding ontvangen'};
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
const appWindows=async()=> (await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.url.startsWith(self.registration.scope));
self.addEventListener('push',event=>{
  let msg={};try{msg=event.data.json()||{};}catch{}
  const type=Object.hasOwn(captions,msg.type)?msg.type:'';
  const key=type==='test'?'test':type&&Number.isSafeInteger(msg.id)&&msg.id>0?type+'-'+msg.id:'';
  event.waitUntil((async()=>{
    await self.registration.showNotification('SeasonDeals',{
      body:captions[type]||'Bekijk je meldingen in de app.',icon:'./seasondeals-icon.png',
      tag:key||'seasondeals',data:{key}
    });
    for(const c of await appWindows())c.postMessage({update:true});
  })());
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const key=String(event.notification.data?.key||'');
  event.waitUntil((async()=>{
    const [existing]=await appWindows();
    if(existing){await existing.focus();existing.postMessage({open:key});return;}
    const url=new URL(self.registration.scope);
    if(key)url.hash='notice-'+encodeURIComponent(key);
    await self.clients.openWindow(url.href);
  })());
});
