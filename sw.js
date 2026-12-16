const cacheName='crux-v7'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','app.mjs','engine.mjs','style.css','app.webmanifest','ridge.svg','icon-192.png','icon-512.png'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(Promise.all([caches.delete('crux-v5'),caches.delete('crux-v6'),self.clients.claim()]))
self.onfetch=e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(fetch(e.request).catch(()=>caches.open(cacheName).then(c=>c.match(e.request))))
}
