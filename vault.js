(()=>{
 const game=window.lifeBridge
 let frozen=false,user=null,rev=0,timer,writing=false,dirty=false,blocked=false,status="訪客 · 本機自動存檔"
 const tell=s=>{
  status=s
  for(const el of document.querySelectorAll("#saveHelp,[data-life-status]"))el.textContent=s
 }
 async function pack(text){
  const blob=await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).blob()
  if(blob.size>1125000)throw Error("進度超出同步容量，請保留本機資料。")
  return new Promise((resolve,reject)=>{
   const f=new FileReader()
   f.onload=()=>resolve(f.result.split(",")[1]);f.onerror=reject;f.readAsDataURL(blob)
  })
 }
 async function unpack(body){
  const bytes=Uint8Array.from(atob(body),x=>x.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))
  const data=JSON.parse(await new Response(stream).text(),(k,v)=>{
   if(["__proto__","prototype","constructor"].includes(k))throw Error()
   return v
  })
  if(!game.valid(data))throw Error("雲端存檔異常，未覆蓋本機。")
  return data
 }
 async function call(v,op,args={}){
  const res=await fetch("https://fusheng-renjian.fusheng-iris.workers.dev/v1",{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(15000),body:JSON.stringify({op,token:v.token,...args})})
  if(!res.ok)throw Object.assign(Error((await res.json().catch(()=>({}))).error||"連線失敗"),{status:res.status})
  const r=await res.json()
  if(!Number.isSafeInteger(r.rev)||r.rev<0||(op==="loadLife"&&!!r.rev!==!!r.body)||(op==="saveLife"&&r.rev!==args.rev+1))throw Error()
  return r
 }
 function modal(){
  const d=document.createElement("dialog")
  d.style.cssText="width:min(85vw,390px);box-sizing:border-box;background:#fbf3df;color:#453627;border:1px solid #ae9065;border-radius:13px;padding:22px;font:16px/1.7 serif"
  document.body.append(d);d.oncancel=e=>e.preventDefault();d.showModal()
  return d
 }
 function describe(o){
  return !o?"尚無紀錄":(o.save?o.save.name+" · "+o.save.age+" 歲 · "+o.save.money+" 兩":"歷世收藏")+" · 輪迴 "+(o.meta?.pts||0)+" 點"
 }
 function choose(d,a,b){
  return new Promise(resolve=>{
   const button=(label,fn)=>{
    const el=document.createElement("button")
    el.textContent=label;el.style.cssText="display:block;width:100%;padding:12px;margin-top:10px;background:#345650;color:white;border:0;border-radius:8px;font:inherit"
    el.onclick=fn;d.append(el)
   }
   function show(side){
    d.innerHTML="<h3>留哪一卷？</h3><p></p><p></p><small>已有雲端進度時，僅可接續雲端或取消登入。角色、輪迴點、成就與結局一併替換，無法合併或復原。</small>"
    const p=d.querySelectorAll("p")
    p[0].textContent="本機　"+describe(a);p[1].textContent="雲端　"+describe(b)
    if(!b)d.querySelector("small").textContent="這個 Google 帳號尚無進度，是否將目前的訪客存檔轉入？"
    if(!b&&a?.gifts?.tradeSeal)d.querySelector("small").textContent="這份存檔已參與市集，請用原 Google 帳號接續，或取消登入繼續訪客遊玩。"
    if(side){
     button(side==="up"?(b?"確認用本機覆蓋雲端":"確認轉入 Google"):(a?"確認用雲端覆蓋本機":"確認接續雲端"),()=>resolve(side))
     button("返回比對",()=>show())
    }else{
     if(a&&!b&&!a.gifts?.tradeSeal)button("將訪客進度轉入 Google",()=>show("up"))
     if(b)button(a?"雲端覆蓋本機":"接續雲端進度",()=>show("down"))
    }
    button("取消登入",()=>resolve(null))
    d.oncancel=e=>{e.preventDefault();resolve(null)}
   }
   show()
  })
 }
 function stop(){
  const base=baseline()
  if(user&&base?.id===user.id&&base.pending)remember(user,base.revision,base.hash)
  clearTimeout(timer);user=null;dirty=false;blocked=false;tell("訪客 · 本機自動存檔")
 }
 function error(e){
  return e.status===409?"雲端已有新進度，請重新登入比對。":e.status===401?"登入逾期，請重新登入。":e.message?.includes("進度")||e.message?.includes("存檔")?e.message:"未能同步，請保留本機資料並重試。"
 }
 // One local slot. Track only its account, acknowledged revision and progress digest.
 const marker="fsl.sync.v1"
 function baseline(){
  try{return JSON.parse(localStorage.getItem(marker))}catch{return null}
 }
 function remember(v,revision,hash,pending=false){
  if(!v?.id||frozen)return
  try{localStorage.setItem(marker,JSON.stringify({id:v.id,revision,hash,pending}))}
  catch{try{localStorage.removeItem(marker)}catch{}}
 }
 async function digest(data){
  if(!data)return null
  const {edition,t,...progress}=data
  progress.save=game.canonicalLife(progress.save)
  const text=JSON.stringify(progress,(_,x)=>x&&typeof x==="object"&&!Array.isArray(x)
    ?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,"0")).join("")
 }
 async function acknowledge(data){
  const hash=await digest(data)
  remember(user,rev,hash,dirty)
 }
 async function connect(v){
  if(writing||!game.cover())throw Error("請回到封面再登入。")
  const d=modal()
  try{
   d.textContent="正在接續 Google 進度…"
   const a=game.read(),local=JSON.stringify(a),base=baseline()
   const r=await call(v,"loadLife"),b=r.rev?await unpack(r.body):null
   const migrated=game.retireShop(b?.meta)
   const [here,there]=await Promise.all([digest(a),digest(b)])
   const sameAccount=v.id&&base?.id===v.id
   const check=()=>{
    if(frozen||!game.cover()||local!==JSON.stringify(game.read()))throw Error("本機進度已變，請重新登入。")
   }
   check()
   let side="same",revision=r.rev
   if(here!==there){
    if(!a)side="down"
    else if(sameAccount&&here===base.hash&&b&&revision>=base.revision)side="down"
    else if(sameAccount&&base.pending&&base.revision===revision&&base.hash===there&&
            a.gifts?.tradeSeal===b?.gifts?.tradeSeal)side="up"
    else side=await choose(d,a,b)
    if(!side)return false
    check()
   }
   if(side==="up"||migrated){
    const body=await pack(side==="up"?local:JSON.stringify(b))
    check()
    revision=(await call(v,"saveLife",{rev:revision,body,importGuest:!revision&&side==="up"&&!sameAccount})).rev
    check()
   }
   if(side==="down"){
    if((await call(v,"loadLife")).rev!==revision)throw {status:409}
    check()
    if(!game.replace(b))throw Error("本機存檔未替換，請確認可用空間。")
   }
   rev=revision;user=v;blocked=dirty=false
   remember(v,rev,side==="up"?here:there)
   tell("Google · 已同步")
   return true
  }catch(e){alert(error(e));return false}finally{d.close();d.remove()}
 }
 async function flush(){
  clearTimeout(timer);timer=null
  if(!dirty||writing||!user||blocked)return
  writing=true;dirty=false
  try{
   const data=game.read()
   if(!data)throw Error("本機存檔為空，已停止同步。")
   const text=JSON.stringify(data),body=await pack(text)
   if(blocked)return
   rev=(await call(user,"saveLife",{rev,body})).rev
   await acknowledge(JSON.parse(text))
   if(!blocked&&dirty&&!timer)timer=setTimeout(flush,1000)
  }catch(e){
   dirty=true;blocked=!!e.status&&e.status<500
   tell(error(e))
  }finally{
   writing=false
   if(!dirty&&!blocked)tell("Google · 已同步")
   if(dirty&&!blocked&&!timer)timer=setTimeout(flush,30000)
  }
 }
 function change(){
  if(!user||blocked)return
  if(!dirty){
   const base=baseline()
   if(base?.id===user.id&&base.revision===rev)remember(user,rev,base.hash,true)
  }
  dirty=true;tell("Google · 待同步")
  if(!timer)timer=setTimeout(flush,6000)
 }
 addEventListener("storage",e=>{
  if(!frozen&&(e.key===null||game.keys.includes(e.key))){
   frozen=true
   blocked=true;clearTimeout(timer)
   const d=modal()
   d.textContent="另有分頁變更了進度，請重新載入。"
   const b=document.createElement("button");b.textContent="重新載入";b.onclick=()=>location.reload();d.append(b)
   game.freeze()
  }
 })
 addEventListener("online",flush)
 document.addEventListener("visibilitychange",()=>{if(document.hidden)queueMicrotask(flush)})
 async function collect(reward,due){
  await flush()
  if(!game.cover())throw Error("請回到封面開啟莊園領點。")
  if(dirty||writing||!user||blocked||!rev)throw Error("請先確認登入及存檔同步。")
  writing=true
  try{
   const data=game.read()
   if(!data)throw Error("請先開始一世人生。")
   const before=JSON.stringify(data)
   data.meta??={}
   if(reward==="coupon")data.meta.pairTickets=(data.meta.pairTickets||0)+1;else data.meta.pts=(data.meta.pts||0)+due
   const body=await pack(JSON.stringify(data))
   if(blocked)throw Error("請重新比對存檔。")
   rev=(await call(user,"saveLife",{rev,body,reward,due})).rev
   if(blocked||before!==JSON.stringify(game.read())||!game.replace(data)){
    blocked=true
    throw Error("點數已入雲端，請重新登入並接續雲端。")
   }
   await acknowledge(data)
  }catch(e){
   blocked=true;tell("請重新登入比對進度。")
   throw Error("請重新登入並核對雲端點數後再試。")
  }finally{writing=false}
 }
 async function cross(prepare){
  const gate=modal();gate.textContent="正在核對兩地名冊…"
  try{
   await flush()
   if(!user||blocked||dirty||writing)throw Error("請先登入並確認同步完成。")
   const original=game.read()||{app:"fsl",v:1,save:null,meta:null}
   const before=JSON.stringify(original),data=JSON.parse(before)
   const payload=await prepare(data),body=await pack(JSON.stringify(data))
   if(blocked||dirty||writing||before!==JSON.stringify(game.read()||original)||!game.valid(data))throw Error("進度有變，請再試一次。")
   writing=true
   try{
    rev=(await call(user,"world",{...payload,rev,body})).rev
    if(frozen||!game.applyCross(data,payload.act==="birth"))throw Error()
    await acknowledge(data)
    tell("Google · 已同步")
   }catch(e){
    blocked=true;tell("請重新登入比對。")
    throw Error("請先重新登入核對雲端進度，勿重複操作。")
   }finally{writing=false}
  }finally{gate.close();gate.remove()}
 }
 async function revise(profile,hallRev,pts){
  await flush()
  if(!user||writing||dirty||blocked||frozen||game.read()?.meta?.pts!==pts)throw Error("請先同步進度再修訂。")
  writing=true
  try{
   const paid=JSON.parse(JSON.stringify(game.read()))
   paid.meta.pts=pts-50
   const r=await call(user,"hallWrite",{profile,rev:hallRev,lifeRev:rev,fee:50})
   if(r.lifeRev!==rev+1||r.pts!==pts-50||!game.payHall(pts))throw Error()
   rev=r.lifeRev;await acknowledge(paid)
  }catch(e){
   if(e.status===400)throw Error("名籍或點數不符，未扣點。")
   blocked=true;tell("請重新登入並接續雲端。")
   throw Error("請重新登入核對雲端名籍與點數，勿重複送出。")
  }finally{writing=false}
 }
 async function market(payload,expected,tea=false){
  await flush()
  if(!user||dirty||writing||blocked||frozen||(!tea&&rev!==expected))throw Error(tea?'請先確認雲端同步完成。':'請刷新市集並確認雲端進度。')
  const before=JSON.stringify(game.read())
  writing=true
  try{
   const r=await call(user,'world',{...payload,act:tea?(payload.task?'garden':'teaClaim'):'market',rev})
   const next=await unpack(r.body)
   if(blocked||frozen||dirty||r.rev!==rev+1||before!==JSON.stringify(game.read())||!game.applyCross(next,false))throw Error()
   rev=r.rev;await acknowledge(next);tell("Google · 已同步")
  }catch(e){
   if(e.status===400)throw e
   blocked=true;tell('請重新登入並接續雲端。')
   throw Error('進度需核對，請重新登入並接續雲端，勿重複送出。')
  }finally{writing=false}
 }
 window.fslVault={silk:payload=>market(payload,null,true),tea:invite=>market({invite},null,true),market,revise,cross,collect,connect,stop,change,flush,status:()=>status,busy:()=>writing,pending:()=>dirty}
})()
