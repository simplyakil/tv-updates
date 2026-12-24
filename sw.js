// Hands over what load.js has kept: the game, its icon and its name. Everything else comes from the network,
// with the last copy of the locked page kept for when there is no connection.
const STORE='tv',HERE=new URL('./',location),KEPT=['play','app.webmanifest','icon-192.png','icon-512.png'],DOOR=['./','load.js'];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(STORE).then(c=>c.addAll(DOOR)))});
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=='GET'||!u.pathname.startsWith(HERE.pathname))return;
 const name=u.pathname.slice(HERE.pathname.length);
 if(KEPT.includes(name))e.respondWith(caches.open(STORE).then(c=>c.match(name)).then(r=>r||(e.request.mode==='navigate'?Response.redirect(HERE.href):new Response('',{status:404}))));
 else if(!name||name==='load.js')e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();e.waitUntil(caches.open(STORE).then(c=>c.put(name||'./',copy)))}return r}).catch(()=>caches.open(STORE).then(c=>c.match(name||'./')).then(r=>r||Response.error())))
});
