const CACHE = 'sol-ui-demo-v5';
const assets = ['./','./?pwa','./demo.js','./demo.css','./manifest.webmanifest','./icon-192.png','./icon-512.png','../kit/sol-ui.css','../kit/sol-accents.css','../kit/sol-ui.js']
  .map(path=>new URL(path,self.location.href).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(assets))));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('sol-ui-demo-') && key!==CACHE).map(key=>caches.delete(key))))
));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET' || !assets.includes(event.request.url)) return;
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(event.request)) ?? fetch(event.request)));
});
