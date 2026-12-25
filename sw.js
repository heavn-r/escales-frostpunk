const name='escales-frostpunk-mobile-v2'
const url=new URL('./',self.location.href).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 await c.addAll(['./','./icon.png','./manifest.webmanifest'])
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('escales-frostpunk-mobile-')&&k!==name)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(url))return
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
