import {webcrypto as wc, randomBytes,createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const enc=new TextEncoder()
const list=readFileSync('index.html','utf8')
const field=k=>JSON.parse(list.match(new RegExp('const '+k+'=(.*)'))[1])
const ids=field('allIds')
const icons=field('icons')
const map=new Map(ids.map(n=>[createHash('sha1').update(Buffer.from(icons[n][1].split(',')[1],'base64')).digest('hex'),n]))
function need(x){if(!x)throw Error('Relevé refusé')}
export function extract(xml){
 const states=new Map()
 for(const [,c,hash] of xml.matchAll(/<achievement\s+closed="([01])">\s*<iconClosed>[^\n]*?\/([a-f0-9]{40})\.jpg/g)){
  if(map.has(hash))states.set(map.get(hash),c==='1')
 }
 need(states.size===115)
 const mask=Array(Math.ceil(ids.length/4)).fill(0)
 ids.forEach((n,i)=>{if(states.get(n))mask[i>>2]|=1<<(i%4)})
 return mask.map(x=>x.toString(16)).join('')
}
export async function getWeb(user){
 need(/^\d{17}$/.test(user))
 const r=await fetch('https://steamcommunity.com/profiles/'+user+'/stats/323190/?xml=1',{signal:AbortSignal.timeout(20000),redirect:'error'})
 need(r.ok)
 return extract(await r.text())
}
export async function keyFrom(secret){
 need(/^[a-f0-9]{64}$/.test(secret))
 return wc.subtle.importKey('raw',Buffer.from(secret,'hex'),'AES-GCM',false,['encrypt','decrypt'])
}
export async function seal(key,data){
 const iv=randomBytes(12)
 const encrypted=await wc.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(data))
 return Buffer.concat([iv,Buffer.from(encrypted)]).toString('base64')
}
export async function open(key,payload){
 const bytes=Buffer.from(payload,'base64')
 const clear=await wc.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},key,bytes.subarray(12))
 const mask=new TextDecoder().decode(clear)
 need(/^[a-f0-9]{29}$/.test(mask))
 return mask
}
export function merge(old,current){
 need(/^[a-f0-9]{29}$/.test(current))
 return [...current].map((v,i)=>(parseInt(v,16)|parseInt(old[i],16)).toString(16)).join('')
}
async function main(){
 const {STEAM_PROFILE,ESCALES_KEY,GITHUB_TOKEN,GITHUB_REPOSITORY}=process.env
 const key=await keyFrom(ESCALES_KEY)
 const current=await getWeb(STEAM_PROFILE)
 const url='https://api.github.com/repos/'+GITHUB_REPOSITORY+'/contents/progress.txt'
 const headers={Authorization:'Bearer '+GITHUB_TOKEN,Accept:'application/vnd.github+json'}
 const r=await fetch(url+'?ref=releves',{headers})
 need(r.ok||r.status===404)
 let sha,value=current
 if(r.ok){
  const prev=await r.json()
  sha=prev.sha
  const old=await open(key,Buffer.from(prev.content,'base64').toString('utf8'))
  value=merge(old,current)
  if(value===old){console.log('Relevé à jour.');return}
 }
 const content=Buffer.from(await seal(key,value)).toString('base64')
 const result=await fetch(url,{method:'PUT',headers,body:JSON.stringify({branch:'releves',message:'Actualiser le relevé chiffré',content,sha})})
 need(result.ok)
 console.log('Relevé chiffré actualisé.')
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 try{await main()}catch{console.error('Échec de lecture ou de mise à jour. Le dernier relevé est conservé.');process.exitCode=1}
}
