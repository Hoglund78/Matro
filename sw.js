const prefix='matro:'+self.registration.scope+'@'
const name=prefix+'db3436a37e1ae5'
const files=["./", "fraunces.woff2", "feedback.js", "style.css", "shopping.js", "nutrition.js", "single.js", "garden.svg", "navigation.js", "profile.js", "scanner.js", "manifest.webmanifest", "catalog.js", "icons.js", "dm-sans.woff2", "tomat.svg", "icon-192.png", "icon-180.png", "recipes.json", "zxing.min.js", "lunch.js", "budget.js", "overview.js", "app.js", "icon-512.png"]
const urls=files.map(f=>new URL(f,self.registration.scope).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(name)
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  url.search=''
  url.hash=''
  if(url.href===self.registration.scope+'index.html')url.pathname=url.pathname.slice(0,-10)
  if(event.request.method!=='GET'||!urls.includes(url.href))return
  event.respondWith(caches.open(name).then(async cache=>await cache.match(url.href)||fetch(event.request)))
})
