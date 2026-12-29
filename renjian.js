(()=>{
const api="https://fusheng-renjian.fusheng-iris.workers.dev/v1",store="fsl.renjian.1"
const names=["聽雨客","採薇人","松間客","遠行舟","望月人","折柳客","一蓑煙雨","雲中鶴","枕書人","溪上客","踏雪客","山中人"]
const paths=["寄情山水","行醫濟世","金榜題名","富甲一方","江湖行俠","田園歸隱","巧手匠心","兒女繞膝"]
const greetings=["盼得一知己，共話此生。","春來無事，來信說說故鄉吧。","我有一壺茶，等故人來。","江湖路遠，願君平安。","願這一世，少些遺憾。"]
const letters=["見字如晤。讀君名帖，甚覺投緣。","謝君寄書，展信時正逢花開。","今夜月色很好，你那裡也看得見嗎？","近日可好？願君衣暖，三餐有味。","山水有相逢，來年再會。","若有一日金榜題名，莫忘寄信報喜。"]
const button=(label,fn)=>{let b=document.createElement("button");b.textContent=label;b.onclick=fn;return b}
const name=r=>names[r.alias]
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
 </style><header>舊版短箋</header><nav></nav><main aria-live="polite"></main>`
 document.body.append(d);d.onclose=()=>d.remove();d.showModal()
 const nav=d.querySelector("nav"),view=d.querySelector("main")
 let seq=0
 function add(el,txt,type="div"){let x=document.createElement(type);x.textContent=txt;el.append(x);return x}
 const run=async(i,fn)=>{
 const turn=++seq
 ;[...nav.children].forEach((x,k)=>x.setAttribute("aria-current",String(i===k)))
 view.textContent="展卷中…"
 try{const data=await fn();if(turn!==seq||!d.open)return;view.replaceChildren();d.scrollTop=0;return data}
 catch(e){if(turn===seq)view.textContent=/^[\u3400-\u9fff]/.test(e.message)?e.message:"驛站暫歇，請稍後再試。遊戲和存檔不受影響。"}
 }
 async function show(i){
 const data=await run(i,()=>request(i===2?"mine":"list"));if(!data)return
 if(!data.rows?.length){view.textContent=i===2?"尚無來信。":"還沒有人掛上名帖。";return}
 for(let r of data.rows){
 let row=add(view,"","article")
 add(row,name(r),"strong")
 add(row,i===2?letters[r.msg]:i===1?"茶客說，那位"+names[r.alias]+"曾在簷下許願，盼此生能「"+paths[r.path]+"」。":paths[r.path]+"　｜　"+greetings[r.greeting])
 if(i===2)add(row,new Date(r.stamp).toLocaleDateString("zh-TW"),"small")
 }
 }
 nav.append(button("返回",()=>d.close()))
 show(2)
}
window.oldNotes=()=>open()
})()
