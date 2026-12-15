// Only cache public app-shell assets; never store receipt inputs or URL queries.
const PREFIX='cuenta-justa:'+self.registration.scope+':';
const CACHE=PREFIX+'v0.16';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'].map(p=>new URL(p,self.registration.scope).href);
function appNavigation(req){
 if(req.method!=='GET'||req.mode!=='navigate')return null;
 const url=new URL(req.url);url.search='';url.hash='';
 return ASSETS.slice(0,2).includes(url.href)?url.href:null;
}
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
 const req=event.request,nav=appNavigation(req);
 if(req.method!=='GET'||(!nav&&!ASSETS.includes(req.url)))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(nav){
   try{
    const response=await fetch(nav,{cache:'no-cache',credentials:'same-origin'});
    if(response.ok&&!response.redirected){await cache.put(ASSETS[0],response.clone());await cache.put(ASSETS[1],response.clone());}
    return response;
   }catch{return await cache.match(nav)||await cache.match(ASSETS[1])||Response.error();}
  }
  return await cache.match(req)||fetch(req);
 })());
});
