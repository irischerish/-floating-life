(()=>{
const api="https://fusheng-renjian.fusheng-iris.workers.dev/v1",store="fsl.renjian.1"
const names=["聽雨客","採薇人","松間客","遠行舟","望月人","折柳客","一蓑煙雨","雲中鶴","枕書人","溪上客","踏雪客","山中人"]
const paths=["寄情山水","行醫濟世","金榜題名","富甲一方","江湖行俠","田園歸隱","巧手匠心","兒女繞膝"]
const greetings=["盼得一知己，共話此生。","春來無事，來信說說故鄉吧。","我有一壺茶，等故人來。","江湖路遠，願君平安。","願這一世，少些遺憾。"]
const letters=["見字如晤。讀君名帖，甚覺投緣。","謝君寄書，展信時正逢花開。","今夜月色很好，你那裡也看得見嗎？","近日可好？願君衣暖，三餐有味。","山水有相逢，來年再會。","若有一日金榜題名，莫忘寄信報喜。"]
const button=(label,fn)=>{let b=document.createElement("button");b.textContent=label;b.onclick=fn;return b}
const name=r=>names[r.alias]+" · "+r.id.slice(0,5)
async function request(op,fields={}){
 const token=op==="list"?undefined:window.fslAuth?.token()
 let key=token||op==="list"?undefined:localStorage.getItem(store)
 if(!key&&!token&&op==="save"){key=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");localStorage.setItem(store,key)}
 if(!key&&!token&&op!=="list")return {missing:true}
 let response=await fetch(api,{method:"POST",body:JSON.stringify({op,key,token,...fields}),credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(8000)})
 const data=await response.json()
 if(data.error)throw new Error(data.error)
 if(!response.ok)throw Error()
 return data
}
function open(){
 if(document.querySelector("#rj"))return
 const d=document.createElement("dialog")
 d.id="rj"
 d.innerHTML=`<style>
 #rj{margin:auto;width:min(93vw,490px);max-height:88dvh;overflow:auto;padding:0;border:1px solid #b99e71;border-radius:14px;background:#faf4e5;color:#3d3427;font:16px/1.8 "Noto Serif CJK TC",serif}
 #rj::backdrop{background:#191a18bd}
 #rj header{padding:22px;background:radial-gradient(circle at 82% 63%,#f6e4ae 0 21px,transparent 22px),linear-gradient(145deg,#153833,#587168);color:#fff3d4;font-size:25px;letter-spacing:.25em}
 #rj button,#rj select{cursor:pointer;font:inherit;min-height:44px;color:#34584c;background:#fffcf2;border:1px solid #baa17188;border-radius:7px;padding:6px 10px;margin:3px}
 #rj [aria-current=true],#rj button.primary{background:#34584c;color:#fff6df}
 #rj nav{padding:6px;display:flex;flex-wrap:wrap}
 #rj nav button{flex:auto;padding:5px;font-size:15px}
 #rj article{background:#fffaf0;border:1px solid #bfa47a66;border-top:2px solid #b59664;padding:14px;margin:0 0 12px}
 #rj select{display:block;width:100%;margin:6px 0 12px}#rj main{padding:0 16px 15px}#rj small{display:block;color:#715b42;font-size:14px}
 </style><header>人間相逢</header><nav></nav><main aria-live="polite"></main>`
 document.body.append(d);d.onclose=()=>d.remove();d.showModal()
 const nav=d.querySelector("nav"),view=d.querySelector("main")
 let seq=0
 function add(el,txt,type="div"){let x=document.createElement(type);x.textContent=txt;el.append(x);return x}
 function choose(options,val=0){let s=add(view,"","select");options.forEach(t=>add(s,t,"option"));s.selectedIndex=val;return s}
 const run=async(i,fn)=>{
 const turn=++seq
 ;[...nav.children].forEach((x,k)=>x.setAttribute("aria-current",String(i===k)))
 view.textContent="展卷中…"
 try{const data=await fn();if(turn!==seq||!d.open)return;view.replaceChildren();d.scrollTop=0;return data}
 catch(e){if(turn===seq)view.textContent=/^[\u3400-\u9fff]/.test(e.message)?e.message:"驛站暫歇，請稍後再試。遊戲和存檔不受影響。"}
 }
 async function write(r){
 const a=await run(2,()=>request("mine"));if(!a)return
 if(!a.me){view.textContent="先落一張名帖，讓對方知道如何回信。";view.append(button("寫名帖",profile));return}
 if(r.id===a.me.id){view.textContent="這是自己的名帖。";return}
 add(view,"寄給 "+name(r),"strong")
 const s=choose(letters)
 view.append(button("寄出短箋",async()=>{const res=await run(2,()=>request("send",{to:r.id,msg:s.selectedIndex}));if(res)view.textContent=res.ok?"信已交給驛使。":"請先立名帖。"}))
 add(view,"每日最多五封，同一人每天一封。每日臺灣時間早上八點重算。","small")
 }
 async function show(i){
 const data=await run(i,()=>request(i===2?"mine":"list"));if(!data)return
 if(!data.rows?.length){view.textContent=i===2?"尚無來信。":"還沒有人掛上名帖。";view.append(button("我的名帖",profile));return}
 for(let r of data.rows){
 let row=add(view,"","article")
 add(row,name(r),"strong")
 add(row,i===2?letters[r.msg]:i===1?"茶客說，那位"+names[r.alias]+"曾在簷下許願，盼此生能「"+paths[r.path]+"」。":paths[r.path]+"　｜　"+greetings[r.greeting])
 if(i===2)add(row,new Date(r.stamp).toLocaleDateString("zh-TW"),"small")
 if(r.receive)row.append(button(i===2?"回信":"寄箋",()=>write(r)))
 else add(row,"暫不收信","small")
 }
 }
 async function profile(){
 const data=await run(3,()=>request("mine"));if(!data)return
 const m=data.me
 add(view,m?name(m):"取一個雅號","strong")
 const a=choose(names,m?.alias),p=choose(paths,m?.path),g=choose(greetings,m?.greeting),r=choose(["暫不收信","願收短箋"],m?.receive??1)
 add(view,"公開雅號、識別碼、心願、招呼語與收信狀態。傳聞依心願撰寫。來信保留三十日。訪客名帖僅限本機，登入名帖跟隨帳戶。全程不傳存檔。","small")
 const save=button(m?"更新名帖":"同意並公開名帖",async()=>{if(await run(3,()=>request("save",{alias:a.selectedIndex,path:p.selectedIndex,greeting:g.selectedIndex,receive:r.selectedIndex})))show(0)})
 save.className="primary";view.append(save)
 if(m)view.append(button("撤帖",()=>{if(confirm("撤下名帖並刪除所有往來短箋？"))run(3,()=>request("remove")).then(ok=>{if(ok){if(!window.fslAuth?.token())localStorage.removeItem(store);view.textContent="名帖已撤下。"}})}))
 }
 nav.append(button("相逢",()=>show(0)),button("傳聞",()=>show(1)),button("書信",()=>show(2)),button("名帖",profile),button("返回",()=>d.close()))
 show(0)
}
function install(){
 for(const anchor of document.querySelectorAll("#stoneCover,#sMine")){
 if(anchor.parentNode.querySelector(".rjOpen"))continue
 let b=button("人間相逢",open);b.className="rjOpen";anchor.after(b)
 }
}
new MutationObserver(batch=>{if(batch.some(e=>[...e.addedNodes].some(n=>n.nodeType===1&&(n.matches("#stoneCover,#sMine")||n.querySelector("#stoneCover,#sMine")))))install()}).observe(document.body,{childList:true,subtree:true});install()
})()
