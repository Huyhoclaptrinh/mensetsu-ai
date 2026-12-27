
const base="/mensetsu-ai/"
const prefix='mensetsu-shell-'+(base==='/'?'':base)
const name=prefix+'2f462ae9-dfba-47d9-a73a-a3edf08968a3'
const assets=["/mensetsu-ai/","/mensetsu-ai/manifest.webmanifest","/mensetsu-ai/icon.svg","/mensetsu-ai/touch.png","/mensetsu-ai/credits.html","/mensetsu-ai/benchmark-e5.json","/mensetsu-ai/assets/index-C6xHUsg2.js","/mensetsu-ai/assets/index-DN1Pleeq.js","/mensetsu-ai/assets/index-xfgmaLmn.css","/mensetsu-ai/assets/pdf-CC9fL_u4.js","/mensetsu-ai/assets/pdf.worker.min-CIqJB0yW.mjs","/mensetsu-ai/assets/pdf.worker.min-CvTtBBCM.js","/mensetsu-ai/ocr/jpn.traineddata.gz","/mensetsu-ai/ocr/tesseract-core-lstm.wasm.js","/mensetsu-ai/ocr/worker.min.js","/mensetsu-ai/listening/first.mp3","/mensetsu-ai/listening/interview.mp3","/mensetsu-ai/listening/offer.mp3","/mensetsu-ai/listening/rush.mp3","/mensetsu-ai/listening/schedule.mp3","/mensetsu-ai/listening/study-0-F3.mp3","/mensetsu-ai/listening/study-0-M2.mp3","/mensetsu-ai/listening/study-0-M3.mp3","/mensetsu-ai/listening/study-1-F3.mp3","/mensetsu-ai/listening/study-1-M2.mp3","/mensetsu-ai/listening/study-1-M3.mp3","/mensetsu-ai/listening/study-2-F3.mp3","/mensetsu-ai/listening/study-2-M2.mp3","/mensetsu-ai/listening/study-2-M3.mp3","/mensetsu-ai/listening/study-3-F1.mp3","/mensetsu-ai/listening/study-4-F1.mp3","/mensetsu-ai/listening/study-4-M1.mp3"]
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(assets.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin||!url.pathname.startsWith(base))return
 if(req.mode==='navigate'){
 e.respondWith(fetch(req,{cache:'no-store'}).catch(()=>caches.open(name).then(c=>c.match(base))))
 return
 }
 const path=url.pathname
 if(!assets.includes(path))return
 e.respondWith((async()=>{
 const response=await (await caches.open(name)).match(path)
 if(!response)return fetch(req)
 const range=req.headers.get('Range')
 if(!range)return response
 const match=/^bytes=([0-9]+)-([0-9]*)$/.exec(range)
 if(!match)return fetch(req)
 const data=await response.blob(),start=Number(match[1]),end=match[2]?Math.min(Number(match[2]),data.size-1):data.size-1
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.size}})
 return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':data.type,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+data.size}})
 })())
}
