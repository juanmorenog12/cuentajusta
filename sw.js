// Cache only this app's public, same-origin static assets. Never cache receipts or user input.
const PREFIX = 'cuenta-justa:' + self.registration.scope + ':';
const CACHE = PREFIX + 'v0.11.1';
const ASSETS = ['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)));});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim();})());});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!ASSETS.includes(req.url))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(req.mode==='navigate'){
   try{const response=await fetch(req);if(response.ok)await cache.put(req,response.clone());return response;}catch{const saved=await cache.match(req)||await cache.match(ASSETS[1]);return saved||Response.error();}
  }
  return await cache.match(req)||fetch(req);
 })());
});
