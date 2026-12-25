const name='escales-frostpunk-mobile-v6'
const photos=["https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/323190/ss_2fc6ed1e46755d6ad6091d8c1f75d94b912d1144.600x338.jpg?t=1796730944", "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/323190/ss_4257ced5cb8e2409547363316611c4cd4d718578.600x338.jpg?t=1796730944", "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/323190/ss_a14917814ab134f26326aca4b97dadf1c9db060b.600x338.jpg?t=1796730944", "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1146960/ss_c29051ea057799d0ebebe28dfef8eb9a5c82444c.600x338.jpg?t=1793891797", "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1147010/ss_f9be6c85b7490c7345382330ea15056a7891604f.600x338.jpg?t=1793891741", "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/323190/ss_6462337ad7ec4e705a501e7121aa1de7d9013dcb.600x338.jpg?t=1796730944", "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/323190/ss_3bc7fec657def7156a22aae79e303492015c2b0e.600x338.jpg?t=1796730944", "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1125020/ss_e4df27d976f39a856f9d7b5ebbe9b971d8a5482b.600x338.jpg?t=1793891862", "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1125020/ss_c848fefaaef06b6cc0617a1ed6fe298cb809f816.600x338.jpg?t=1793891862"]
const url=new URL('./',self.location.href).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 await c.addAll(['./','./icon.png','./manifest.webmanifest'])
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('escales-frostpunk-mobile-')&&k!==name)await caches.delete(k)
 await self.clients.claim()
 await Promise.allSettled(photos.map(file=>photoRequest(new Request(file,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'}))))
})()))
async function photoRequest(req){
 const c=await caches.open(name)
 const cached=await c.match(req.url)
 if(cached)return cached
 const r=await fetch(req,{signal:AbortSignal.timeout(10000)})
 if(r.ok&&r.headers.get('content-type')?.startsWith('image/'))await c.put(req.url,r.clone()).catch(()=>{})
 return r
}
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET')return
 if(photos.includes(req.url)){e.respondWith(photoRequest(req));return}
 if(!req.url.startsWith(url))return
 const file=req.url.slice(url.length).split('?')[0]
 if(!['','index.html','manifest.webmanifest','icon.png'].includes(file))return
 e.respondWith((async()=>{
  const c=await caches.open(name)
  const key=file==='index.html'?url:url+file
  try{
   const res=await fetch(req)
   if(res.ok)await c.put(key,res.clone())
   if(res.ok)return res
   return (await c.match(key))||res
  }catch{return (await c.match(key))||Response.error()}
 })())
})
