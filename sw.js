/* Nova offline support. Bump VERSION whenever index.html changes so phones pick up the new game. */
const VERSION='nova-v11';
const CORE=['./','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// some hosts send /index.html on to /, and a forwarded copy can't be shown offline, so keep a plain copy
const plain=res=>res.redirected?res.blob().then(b=>new Response(b,{status:res.status,statusText:res.statusText,headers:res.headers})):Promise.resolve(res);
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  // the leaderboard and Mel's names page always come fresh from the server, and are never saved
  if(u.origin===location.origin&&(u.pathname.startsWith('/api/')||u.pathname==='/admin'))return;
  // the game page: try the network first so updates arrive, fall back to the saved copy offline
  if(r.mode==='navigate'){e.respondWith(fetch(r).then(plain).then(res=>{if(res.ok){const c=res.clone();caches.open(VERSION).then(x=>x.put('./',c))}return res}).catch(()=>caches.match('./')));return}
  // everything else (icons, fonts): saved copy first, then the network, saving what comes back
  if(u.origin===location.origin||u.hostname.endsWith('fonts.googleapis.com')||u.hostname.endsWith('fonts.gstatic.com')){
    e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(VERSION).then(x=>x.put(r,c))}return res})))}
});
