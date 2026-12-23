// A platform passkey can reopen only an existing, encrypted session in this tab.
// No saved passwords or replacement tokens. Xano validates the session after every unlock.
(()=>{
 'use strict';
 const vault='sd.mobile.sealed.v1',idKey='sd.mobile.device.v1';
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 const bytes=a=>new Uint8Array(a);
 const pack=a=>btoa(String.fromCharCode(...bytes(a)));
 const unpack=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
 const tag=new TextEncoder().encode(location.origin+'/seasondeals-public-assets/admin/app/v1');
 const supported=()=>!!(isSecureContext&&crypto.subtle&&window.PublicKeyCredential&&navigator.credentials);
 const has=()=>!!sessionStorage.getItem(vault);
 const clear=()=>sessionStorage.removeItem(vault);
 const forget=()=>{clear();localStorage.removeItem(idKey);};
 async function setup(){
  if(!supported())throw Error('unsupported');
  if(PublicKeyCredential.getClientCapabilities){
   const caps=await PublicKeyCredential.getClientCapabilities();
   if(caps['extension:prf']===false)throw Error('unsupported');
  }
  const c=await navigator.credentials.create({publicKey:{
    rp:{name:'SeasonDeals Beheer'},user:{id:random(32),name:'Mobiele sessie',displayName:'SeasonDeals · Appslot'},
    challenge:random(32),pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
    authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',userVerification:'required'},
    attestation:'none',timeout:60000,extensions:{prf:{}}
  }});
  if(!c?.getClientExtensionResults()?.prf?.enabled)throw Error('unsupported');
  localStorage.setItem(idKey,pack(c.rawId));
 }
 async function deviceKey(id,salt){
  const c=await navigator.credentials.get({publicKey:{challenge:random(32),timeout:60000,userVerification:'required',
    allowCredentials:[{type:'public-key',id:unpack(id),transports:['internal']}],
    extensions:{prf:{eval:{first:salt}}}}});
  const material=c?.getClientExtensionResults()?.prf?.results?.first;
  if(!material||pack(c.rawId)!==id)throw Error('unlock');
  return crypto.subtle.importKey('raw',material,'AES-GCM',false,['encrypt','decrypt']);
 }
 async function lock(){
  const id=localStorage.getItem(idKey),iv=random(12),salt=random(32);
  if(!id)throw Error('setup');
  const key=await deviceKey(id,salt);
  const token=sessionStorage.getItem(AdminCore.config.tokenKey);
  if(!token)throw Error('expired');
  const data=new TextEncoder().encode(JSON.stringify({token,until:Date.now()+3600000}));
  const payload=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:tag},key,data);
  sessionStorage.setItem(vault,JSON.stringify({id,iv:pack(iv),salt:pack(salt),payload:pack(payload)}));
  AdminCore.clearSession();
  location.replace('./');
 }
 async function unlock(){
  const raw=sessionStorage.getItem(vault),o=JSON.parse(raw);
  if(!o||o.id!==localStorage.getItem(idKey))throw Error('device');
  const key=await deviceKey(o.id,unpack(o.salt));
  const decrypted=await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(o.iv),additionalData:tag},key,unpack(o.payload));
  const payload=JSON.parse(new TextDecoder().decode(decrypted));
  if(!payload.token||!(payload.until>Date.now())||raw!==sessionStorage.getItem(vault)){clear();throw Error('expired');}
  sessionStorage.setItem(AdminCore.config.tokenKey,payload.token);clear();
 }
 window.MobileLock={setup,lock,unlock,has,clear,forget,supported,ready:()=>!!localStorage.getItem(idKey)};
})();
