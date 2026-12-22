const CACHE="classess-v3";
const FILES=["./","./index.html","./app.js","./manifest.webmanifest","./icon.svg","./icons/icon-192.png","./icons/icon-512.png"];
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(async cache=>{
    await Promise.all(FILES.map(async file=>{
      try { await cache.add(file); } catch(error) { console.warn("Could not cache",file,error); }
    }));
  }).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))
  .then(()=>self.clients.claim())
));
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET") return;
  event.respondWith(caches.match(event.request).then(response=>response||fetch(event.request)));
});