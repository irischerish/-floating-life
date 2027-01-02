(()=>{
 // Native confirmations can be suppressed by in-app browsers.
 window.fslConfirm=message=>new Promise(resolve=>{
  const panel=document.createElement('dialog')
  panel.setAttribute('aria-label','確認辦理')
  panel.style.cssText='width:min(86vw,360px);box-sizing:border-box;padding:22px;background:#fff8e7;color:#402f24;border:4px double #ac905c;border-radius:10px;line-height:1.8;box-shadow:0 8px 45px #18120d66'
  const note=document.createElement('p')
  note.textContent=message
  panel.append(note)
  for(const [label,value] of [['取消','no'],['確認辦理','yes']]){
   const button=document.createElement('button')
   button.type='button';button.textContent=label
   button.style.cssText='width:46%;margin:2%;padding:12px 0;font:inherit;border:1px solid #a68a55;border-radius:6px;'+(value==='yes'?'color:white;background:#31574e':'color:#443425;background:#fffaf1')
   button.onclick=()=>panel.close(value)
   panel.append(button)
  }
  panel.onclose=()=>{panel.remove();resolve(panel.returnValue==='yes')}
  document.body.append(panel);panel.showModal()
 })
 const api="https://fusheng-renjian.fusheng-iris.workers.dev/v1",storage="fsl.auth.v1"
 let active=null,busy=false,loading,serial=0,ready=false
 const hex=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join("")
 const stored=()=>{try{return localStorage.getItem(storage)}catch{return null}}
 const read=()=>{try{return sessionStorage.getItem(storage)||stored()}catch{return stored()}}
 window.addEventListener("storage",e=>{
  if((e.key===storage||e.key===null)&&active&&active.remember&&stored()!==active.token){
   active=null;window.fslVault?.stop();window.dispatchEvent(new Event("fslIdentity"));location.reload()
  }
 })
 function set(v){
  if(!v)window.fslVault?.stop()
  active=v
  window.dispatchEvent(new Event("fslIdentity"))
  try{
   sessionStorage.removeItem(storage)
   if(v?.remember)localStorage.setItem(storage,v.token)
   else{localStorage.removeItem(storage);if(v)sessionStorage.setItem(storage,v.token)}
  }catch{if(v){v.remember=false;try{sessionStorage.setItem(storage,v.token)}catch{}}}
  document.querySelector("#rj")?.close()
  for(const b of document.querySelectorAll(".fslSeal"))b.textContent=v?"帳號管理":"登入／訪客"
 }
 window.fslAuth=Object.freeze({token:()=>active?.token,id:()=>active?.id})
 async function apiCall(body){
  const r=await fetch(api,{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",body:JSON.stringify(body),signal:AbortSignal.timeout(8000)})
  const data=await r.json()
  if(!r.ok)throw Object.assign(Error(data.error||"請稍後再試。"),{status:r.status})
  return data
 }
 function googleLibrary(){
  if(!loading)loading=new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.src="https://accounts.google.com/gsi/client";s.async=true
   s.onload=resolve;s.onerror=()=>{loading=null;reject(Error())};document.head.append(s)
  })
  return loading
 }
 function show(){
  if(document.querySelector("#fslLogin"))return
  const d=document.createElement("dialog")
  d.id="fslLogin"
  d.innerHTML=`<style>
  #fslLogin{background:#faf3df;color:#413526;max-height:92dvh;overflow:auto;margin:auto;width:min(92vw,410px);border:4px double #b69c69;padding:0;text-align:center;border-radius:12px;font:16px/1.75 "Noto Serif CJK TC",serif;box-shadow:0 20px 70px #13181066}
  #fslLogin::backdrop{background:#101a1ab0}
  #fslLogin .moon{padding:26px 15px 40px;position:relative;background:radial-gradient(circle at 80% 29%,#ffe7ac 0 19px,transparent 20px),linear-gradient(#223f41,#50726a);color:#fff1cd;overflow:hidden}
  #fslLogin .moon svg{position:absolute;width:100%;bottom:-2px;left:0}
  #fslLogin h2{font:28px/1.8 serif;letter-spacing:.28em;margin:0 0 2px;color:#fff1cd}
  #fslLogin .fslLoginPane{padding:20px 22px}
  #fslLogin small{display:block;font-size:14px;line-height:1.7;color:#776344;margin:12px auto 0}
  #fslLogin button{display:block;width:100%;min-height:46px;color:#3d5346;border:1px solid #aa905d99;border-radius:7px;font:inherit;background:#fffaf0;cursor:pointer;margin:10px auto}
  #fslLogin .fslSignIn{background:#31594f;color:#fff6e3}
  #fslLogin [role=status]{color:#853e2c;font-size:14px}
  #fslLogin .gis{display:flex;justify-content:center;min-width:0}
  </style><div class="moon"><button type="button" class="loginBack">‹ 返回</button><h2>浮生錄</h2>一世一卷　故人可尋
  <svg viewBox="0 0 400 55" aria-hidden="true"><path fill="#819689" d="M0 9L54 21 86 14 209 46 339 8 400 29V55H0Z"/><path fill="#a8b099" d="M0 16L101 39 145 24 272 47 400 20V55H0Z"/><path fill="#faf3df" d="M0 35Q172 67 400 33V55H0Z"/></svg></div>
  <div class="fslLoginPane"><strong></strong><label style="display:block;margin:10px 0;font-size:15px"><input type="checkbox" checked id="keepLogin" style="width:auto"> 記住此裝置 30 天（共用裝置請取消）</label><div class="gis"></div><p role="status"></p><button class="fslSignIn"></button><button class="guest"></button><small>登入後同步一份進度。首次可轉入訪客存檔，已有進度時以雲端為準。共用裝置的其他使用者仍可讀取本機存檔。</small></div>`
  const get=s=>d.querySelector(s),title=get("strong"),note=get("[role=status]"),main=get(".fslSignIn"),guest=get(".guest"),gis=get(".gis")
  function render(){
   get("#keepLogin").parentElement.style.display=active?"none":"block"
   title.textContent=active?"Google 帳號已登入":"選擇遊玩方式"
   main.textContent=active?"返回遊戲":"使用 Google 登入"
   guest.textContent=active?"登出並以訪客遊玩":"訪客遊玩"
   note.textContent=active?(active.remember?"此裝置已記住登入，最長 30 天。":"此分頁最多保持登入十二小時。"):"只以 Google 驗證身分，不公開姓名或信箱。"
   main.hidden=false;gis.replaceChildren()
  }
  document.body.append(d);d.showModal();render()
  d.onclose=()=>{serial++;d.remove()}
  get('.loginBack').onclick=()=>{if(!busy)d.close()}
  d.oncancel=e=>{if(busy)e.preventDefault()}
  guest.onclick=async()=>{
   if(busy)return
   serial++
   if(active){
    if(window.fslVault?.busy()){note.textContent="同步中，請稍候。";return}
    if(window.fslVault?.pending()&&!await window.fslConfirm("尚未同步。登出後本機仍保留進度，下次登入再比對。確定登出？"))return
    busy=true
    const token=active.token;set(null)
    try{await apiCall({op:"logout",token})}catch{render();note.textContent="本機已登出，伺服器撤銷未確認，登入憑證最遲三十天失效。";return}finally{busy=false}
   }else set(null)
   d.close()
  }
  main.onclick=async()=>{
   if(busy)return
   if(active)return d.close()
   const turn=++serial,live=()=>turn===serial&&d.open
   main.disabled=true;note.textContent="正在連接 Google…"
   function fail(e){if(live()){main.disabled=false;main.style.display="";gis.replaceChildren();note.textContent=e.status?e.message:"暫時無法登入，仍可選訪客遊玩。"}}
   try{
    const {client}=await apiCall({op:"config"})
    if(!live())return
    const proof=hex(crypto.getRandomValues(new Uint8Array(32))),nonce=hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(proof)))
    await googleLibrary()
    if(!live())return
    google.accounts.id.initialize({client_id:client,nonce,auto_select:false,callback:async({credential})=>{
     if(!live()||busy)return
     busy=true;note.textContent="核對名籍中…"
     try{
      const remember=get("#keepLogin").checked
      const info=await apiCall({op:"login",proof,credential,remember});info.remember=remember
      if(!live())return
      await whisperUI.accountSign(info.id);if(!live())return; if(window.fslVault&&!await window.fslVault.connect(info)){
       apiCall({op:"logout",token:info.token}).catch(()=>{});d.close();return
      }
      set(info);main.disabled=false;main.style.display="";render()
     }catch(e){fail(e)}finally{busy=false}
    }})
    main.style.display="none";note.textContent="請選擇 Google 帳戶。"
    google.accounts.id.renderButton(gis,{theme:"outline",size:"large",text:"signin_with",locale:"zh_TW",width:Math.min(310,d.clientWidth-48)})
   }catch(e){fail(e)}
  }
 }
 function install(){
  const a=document.querySelector('#stoneCover')
  if(!a||a.parentElement.querySelector('.fslSeal'))return
  const b=document.createElement('button');b.className="fslSeal";b.type="button";b.onclick=show;b.textContent=active?"帳號管理":"登入／訪客";a.before(b)
 }
 new MutationObserver(()=>{if(!ready){ready=true;requestAnimationFrame(()=>{ready=false;install()})}}).observe(document.body,{childList:true,subtree:true})
 install()
 const whisperUI=(()=>{
 const mem=new Map(),key=(type,id=active?.id||'guest')=>'fsl.'+type+'.v1.'+id
 const readPref=k=>{try{return localStorage.getItem(k)||mem.get(k)}catch{return mem.get(k)}}
 function write(k,v){mem.set(k,v);try{localStorage.setItem(k,v)}catch{}}
 const style=document.createElement('style')
 style.textContent=`
 dialog.fslPact{box-sizing:border-box;margin:auto;width:min(92vw,460px);max-height:88vh;max-height:88dvh;overflow:auto;padding:clamp(16px,4vw,28px);background:radial-gradient(ellipse at top right,#dfe9da,transparent 45%),#fff9ed;color:#413225;border:4px double #b2996c;border-radius:14px;font:16px/1.72 "Noto Serif TC",serif;box-shadow:0 20px 70px #16191866}
 .fslPact::backdrop{background:#0d201ed4}
 .fslPact h2{margin:0 0 12px;font-size:21px;color:#244e49;letter-spacing:.08em}
 .fslPact p{margin:10px 0;color:#473629;font-size:15px}
 .fslPact small{color:#755633;font-size:14px}
 .fslPact button{width:100%;min-height:44px;background:#24514b;color:#fff7df;border:1px solid #a79572;border-radius:8px;margin-top:10px;padding:8px;font:inherit;cursor:pointer}
 .fslPact button.alt{background:transparent;color:#55402a}
 .fslPact button:disabled{opacity:.55}
 .fslPact label{display:flex;gap:9px;align-items:center;margin-top:15px}
 .fslPact input[type=checkbox]{height:20px;width:20px;flex:none;accent-color:#27544a}
 .fslPact input[type=text]{display:block;box-sizing:border-box;width:100%;background:#fffaf0;color:#3a3028;border:0;border-bottom:1px solid #aa9164;padding:8px;font:inherit}
 `
 document.head.append(style)
 function dialog(title,body,fromTop=false){
  const d=document.createElement('dialog')
  d.className='fslPact';d.setAttribute('aria-label',title)
  d.innerHTML='<small>浮 生 錄　·　卷 前</small><h2>'+title+'</h2>'+body
  if(fromTop){
   const heading=d.querySelector('h2')
   heading.tabIndex=-1
   heading.setAttribute('autofocus','')
  }
  document.body.append(d);d.showModal();d.onclose=()=>d.remove()
  if(fromTop)d.scrollTop=0
  return d
 }
 const terms=`<p><b>一、入卷之約</b>　人物、門派與際遇皆為虛構。故事涉及生離死別、疾病及衝突，請量力遊玩，勿仿效情節或將對白當作醫療、法律等專業意見。未成年人請與監護人一同閱讀並取得同意。</p>
 <p><b>二、與人相交</b>　請尊重其他玩家，不得騷擾、冒名、洩露私隱、作弊或利用漏洞牟利。公開展示的雅名與莊園資料可能被其他玩家看見，請勿填寫真實身分。</p>
 <p><b>三、存檔與服務</b>　訪客存檔留在瀏覽器，清除資料可能遺失進度。Google 登入會在遊戲伺服器處理帳號識別、存檔與線上往來。服務可能因維護或網路問題中斷，無法保證永無錯誤。依法不得免除的責任仍由營運方承擔。</p>
 <p><b>四、智慧對話</b>　預設關閉，另經確認才會由 Cloudflare 協助生成部分角色回話。內容可能有誤或不合情境。不開啟也能正常遊玩。</p>`
 let signedHere
 function sign(id,review=false){
  const k=key('pact',id)
  if(!review&&readPref(k))return Promise.resolve()
  return new Promise(resolve=>{
   const d=dialog('遊戲條款與免責聲明',terms+(review?'<button>闔卷</button>':`<small>按下「簽署入卷」即表示你已閱讀並同意以上條款。簽署日期僅存於本瀏覽器。</small><button>簽署入卷</button><button class="alt">暫不入卷</button>`),true)
   const b=d.querySelector('button')
   if(review){b.onclick=()=>{d.close();resolve()};return}
   d.oncancel=e=>e.preventDefault()
   b.onclick=()=>{
    const receipt=JSON.stringify({v:1,at:Date.now()})
    write(k,receipt);if(id==='guest')signedHere=receipt
    d.close();resolve()
   }
   d.querySelector('.alt').onclick=()=>{
    const wait=dialog('卷尚未啟','<p>尚未同意條款，遊戲暫不開啟。可直接關閉網頁，原有存檔會保留。</p><button>返回閱讀</button>')
    wait.addEventListener('close',()=>{d.querySelector('h2').focus({preventScroll:true});d.scrollTop=0})
    wait.querySelector('button').onclick=()=>wait.close()
   }
  })
 }
 async function accountSign(id){
  if(signedHere&&!readPref(key('pact',id)))write(key('pact',id),signedHere)
  signedHere=null;await sign(id)
 }
 const desc='<p>在家中或雅間親自寫下一句話，對方有時會依脾性與交情即席作答。年少角色也可聊日常。固定選項、確切年齡與專屬故事照舊，情分和回合仍按原規則計算。</p><p>開啟後，本次輸入、少量相關對白與角色年齡、性情、關係等會交由 Cloudflare Workers AI 處理。請勿輸入私事或聯絡資料。對話可能隨遊戲存檔保存。</p><p>生成內容可能有誤。每帳號每日最多嘗試 30 次，與全服共用免費額度。忙碌或額滿時沿用原有對白，不收費。</p>'
 let asking=false
 function settings(){
  const id=active?.id,k=key('talk',id),v=readPref(k)
  const d=dialog('免費智慧對話',desc+(id?`<label><input type="checkbox" role="switch" ${v==='on'||v==='pending'?'checked':''}>開啟免費智慧對話</label><small></small>`:'<p>訪客使用原有對白。登入 Google 後可開啟，無須另申請服務。</p>')+'<button class="alt">重閱遊戲條款</button><button>知道了</button>')
  const sw=d.querySelector('input')
  if(sw){
   const hint=()=>d.querySelector('label+small').textContent=readPref(k)==='on'?'已開啟，可隨時關閉。':sw.checked?'下次談心時仍會請你確認。':'目前沿用原有對白。'
   sw.onchange=()=>{write(k,sw.checked?'pending':'off');hint()};hint()
  }
  d.querySelector('.alt').onclick=()=>sign(id,true)
  d.lastElementChild.onclick=()=>d.close()
 }
 function enter(ip){
  if(!ip||!active?.id||asking||!readPref(key('pact')))return
  const k=key('talk')
  if(['off','on'].includes(readPref(k)))return
  asking=true
  const d=dialog('此刻，願聽些新話嗎？',desc+'<button>確認開啟免費智慧對話</button><button class="alt">沿用原有對白</button><small>日後可在百寶書的設定中更改。</small>')
  const finish=v=>{write(k,v);asking=false;d.close()}
  d.querySelector('button').onclick=()=>finish('on')
  d.querySelector('.alt').onclick=()=>finish('off')
  d.oncancel=e=>{e.preventDefault();finish('off')}
 }
 const enabled=()=>active?.token&&readPref(key('pact'))&&readPref(key('talk'))==='on'
 const approved=new WeakSet()
 async function speak(m,prefix,save){
  if(!enabled())return
  const box=document.getElementById('chlog'),el=Array.from(box?.querySelectorAll('.chm.she')||[]).pop(),label=el?.querySelector('em')
  if(!label)return
  const mark=s=>{const hint=document.createElement('small');hint.textContent=' · '+s;label.append(hint)}
  if(!m?.voice||m.voice.local){mark(m?.voice?.local||'劇情對白');return}
  const {reply,ask,note,me}=m.voice,token=active.token
  const sensitive=t=>/@|https?:|\d{6}|電話|地址|密碼|裸照|自殺|自殘|性行為|色情/i.test(t)
  if(!ask||sensitive(ask)){mark('私隱保護，未送出');return}
  const history=[]
  for(const x of m.voice.history||[]){
   if(!approved.has(x)||sensitive(x.t)){history.length=0;continue}
   history.push({who:x.who,t:x.t.slice(0,80)})
  }
  if(history[0]?.who==='she')history.shift()
  const fields=['say','go'].map(x=>document.getElementById(prefix+x)).filter(x=>x&&!x.disabled)
  fields.forEach(x=>x.disabled=true)
  const node=document.createTextNode('……')
  el.replaceChildren(label,node)
  let reason='回話未採用'
  try{
   const r=await apiCall({op:'whisper',token,agreed:1,note,ask,history,youth:m.voice.youth,detail:m.voice.detail})
   if(el.isConnected&&enabled()&&token===active.token&&typeof r.line==='string'&&r.line){
    reply.t=r.line;reply.inspired=true;reason='AI'
    if(me)approved.add(me);approved.add(reply);save()
   }else if(r.reason==='limit')reason='今日額滿'
   else if(r.reason==='busy')reason='稍候再試'
   else if(r.reason==='safe')reason='僅限日常談心'
   else if(r.reason==='service')reason='暫未連上'
  }catch(e){reason=e.status===401?'請重新登入':'暫未連上'}finally{
   node.data=reply.t;mark(reason);fields.forEach(x=>x.disabled=false)
   if(el.isConnected)box.scrollTop=box.scrollHeight
  }
 }
 return {sign,accountSign,settings,enter,speak}
 })()
 window.FSLWhisper=whisperUI

 const token=read()
 if(!token)whisperUI.sign("guest")
 if(token){
  const gate=document.createElement("dialog")
  gate.textContent="正在確認名籍…";gate.oncancel=e=>e.preventDefault()
  document.body.append(gate);gate.showModal()
  apiCall({op:"session",token}).then(async({id})=>{
   const info={id,token,remember:stored()===token}
   if(serial||read()!==token)return
   await whisperUI.accountSign(id);if(serial||read()!==token)return;const ok=!window.fslVault||await window.fslVault.connect(info)
   if(read()===token)set(ok?info:null)
  }).catch(e=>{if(e.status===401&&read()===token)set(null);alert(e.status===401?"登入逾期，請重新登入。":"暫時未能恢復登入，已保留名籍。請稍後重新整理。")}).finally(()=>{gate.remove();if(!active)whisperUI.sign("guest")})
 }
})()

;(()=>{
 const game=window.hallGame
 if(!game)return
 const auth=window.fslAuth
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))
 const guestKey="fsl.hall.guest.v1"
 const guest=()=>JSON.parse(localStorage.getItem(guestKey)||'{"rev":0}')
 const pending=id=>"fsl.hall.entries."+(id||"guest")
 const entries=id=>JSON.parse(localStorage.getItem(pending(id))||"[]")
 const css=document.createElement("style")
 css.textContent=`
 #familyGate{display:inline-flex;align-items:center;gap:.4em;color:inherit}
 #familyGate:before{content:"宗";font:15px serif;background:#913b2e;color:#fff0cb;border:3px double #f2ddae;border-radius:4px;padding:1px 3px}
 body.inHall #app{display:none!important}
 body.inHall{overflow:hidden;background:#f8f2e4;padding:0}
 #familyHall[hidden]{display:none!important}
 #familyHall{box-sizing:border-box;color:#3a3429;background:linear-gradient(115deg,#eee3ca,#faf6eb 25%,#fcf7ea 75%,#eee3ca);width:100%;height:100dvh;overflow:auto;overscroll-behavior:contain;margin:0;padding:env(safe-area-inset-top) max(0px,calc((100% - 1080px)/2)) env(safe-area-inset-bottom);font:16px/1.7 "Noto Serif TC",serif}
 #familyHall #hClose{min-height:44px;padding-inline:16px}
 @media(min-width:850px){#familyHall .inkBand{height:190px}#familyHall>section{padding-inline:44px}#familyHall .kinrow button{min-height:46px}}
 #familyHall *{box-sizing:border-box}
 #familyHall header,#familyHall footer,#familyHall .hr{display:flex;gap:10px;align-items:center;justify-content:space-between}
 #familyHall header{position:sticky;top:0;background:#f8f2e4;z-index:4;padding:8px 14px;border-bottom:1px solid #cabd9c;letter-spacing:.16em}
 #familyHall section{padding:0 clamp(15px,4vw,28px) 22px}
 #familyHall .inkBand{height:126px;border-radius:0;margin:0;box-shadow:none}
 #familyHall .inkBand:after{background:linear-gradient(90deg,#163531dc,#16353110);border:1px solid #fce5a288}
 #familyHall .insignia{position:absolute;top:27px;left:22px;color:#fff4d6;letter-spacing:.14em;z-index:1;line-height:1.5}
 #familyHall .insignia b{display:block;font-size:25px}
 #familyHall .portrait{width:108px;min-width:108px;height:124px;overflow:hidden;border:4px double #b49969;border-radius:52px 52px 4px 4px;background:#ead5b6}
 #familyHall .portrait svg{display:block;width:100%!important;height:100%!important;object-fit:cover;border:none;pointer-events:none;transform:scale(1.17)}
 #familyHall .sealMark{flex:none;writing-mode:vertical-rl;letter-spacing:2px;padding:6px 3px;border:4px double #9f3b2b;transform:rotate(-5deg);color:#9f3b2b;font:bold 17px serif}
 #familyHall h2,#familyHall h3{color:#30534a;margin:15px 0 5px;letter-spacing:.11em;font-weight:500}
 #familyHall h2{font-size:23px;line-height:1.3;overflow-wrap:anywhere;margin-top:4px}
 #familyHall h3{font-size:18px;border-bottom:1px solid #c9b995;padding-bottom:6px}
 #familyHall p{margin:.6em 0}
 #familyHall small,#familyHall label{font-size:14px;color:#655941;letter-spacing:.03em}
 #familyHall button{color:#495745;border:1px solid #baab8a;border-radius:6px;min-height:39px;font:inherit;font-size:15px;background:#fff9eb;padding:4px 11px;cursor:pointer}
 #familyHall button.main{background:#30534a;color:#fff4db;flex:1}
 #familyHall footer{margin-top:16px}
 #familyHall .fields{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px}
 #familyHall input,#familyHall select{display:block;padding:8px;background:#fffaf0;font:16px serif;border:1px solid #c9b995;width:100%;min-width:0;color:#362f27;border-radius:5px;height:41px}
 #familyHall details{border-bottom:1px solid #dcd1b9;padding:10px 0}
 #familyHall summary{cursor:pointer;color:#31534c}
 #familyHall [role=alert]{color:#953e28;margin-top:10px}
 #familyHall .poem{background:#eae3cd;padding:10px 15px;border-left:2px solid #b69c63;overflow-wrap:anywhere}
 #familyHall .owner{justify-content:flex-start;gap:16px;margin:16px 0}
 #familyHall .owner>div:nth-child(2){flex:1;min-width:0}
 #familyHall button:disabled{opacity:.6}
 `
 css.textContent+=`
 #familyHall{background:linear-gradient(#faf3e4d9,#f9f2e4ea),url(./moon.png) center/cover fixed}
 #familyHall:has(>.courtyard){position:relative;padding:0;overflow:hidden;background:#eee6d4}
 #familyHall:has(>.courtyard)>[role=alert]:empty{display:none}
 #familyHall .hallLintel{position:sticky;top:0;display:grid;grid-template-columns:76px 1fr 76px;background:#faf3e1cc;backdrop-filter:blur(8px);border:0;padding:8px}
 #familyHall .hallLintel b{text-align:center;color:#264c45;font:500 21px/1.4 var(--serif)}
 #familyHall #hClose{min-height:44px;min-width:72px;letter-spacing:.14em;padding:0 14px;border:1px solid #86653899;border-radius:24px;color:#213d36;background:rgba(255,249,227,.8);box-shadow:0 2px 9px #34280c26;backdrop-filter:blur(6px);font:600 16px var(--serif)}
 #familyHall #hClose:hover{background:#fff9e3}
 #familyHall>#hClose{position:absolute;left:calc(16px + env(safe-area-inset-left));top:calc(14px + env(safe-area-inset-top));z-index:4}
 #familyHall>.courtyard{width:100%;height:100%;padding:0;display:grid;grid-template:100% / 100%;place-items:center;container-type:size;overflow:hidden}
 #familyHall>.courtyard .estateMap{background:none;width:clamp(100cqw,66.67cqh,132cqw);height:100cqh;aspect-ratio:auto;border:0;border-radius:0;box-shadow:none}
 #familyHall>.courtyard .estateMap img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
 #familyHall #retryArt{position:absolute;top:45%;left:50%;transform:translateX(-50%)}
 #familyHall #retryArt[hidden]{display:none}
 #familyHall>.courtyard .estateMap button{width:25%;height:15%;place-items:end center}
 #familyHall>.courtyard .estateMap span{font-size:clamp(13px,3.8vw,17px);white-space:nowrap}
 #familyHall>.courtyard .estateMap [data-spot="5"]{width:54%;height:17%}
 #familyHall .estateMap [data-spot="5"] span{background:#7c4232ed}
 @media (orientation:landscape){
  #familyHall>.courtyard .estateMap{width:clamp(100cqw,200cqh,145cqw)}
  #familyHall>.courtyard .estateMap [data-spot]{width:14%;height:20%;left:var(--x)!important;top:var(--y)!important;min-height:38px}
  #familyHall>.courtyard .estateMap [data-spot="0"]{--x:50%;--y:23%}
  #familyHall>.courtyard .estateMap [data-spot="1"]{--x:27%;--y:34%}
  #familyHall>.courtyard .estateMap [data-spot="2"]{--x:76%;--y:34%}
  #familyHall>.courtyard .estateMap [data-spot="3"]{--x:24%;--y:60%}
  #familyHall>.courtyard .estateMap [data-spot="4"]{--x:77%;--y:57%}
  #familyHall>.courtyard .estateMap [data-spot="5"]{--x:64%;--y:86%;width:22%;height:21%}
  #familyHall>.courtyard .estateMap span{font-size:clamp(13px,1.35vw,21px);padding-inline:.8em}
 }
 #familyHall .hallChips{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}
 #familyHall .hallChips button,#familyHall #mapBack{border:1px solid #b39b65;border-radius:24px;background:#fffaeed9;font:15px var(--serif);padding:7px 12px;min-height:38px}
 #familyHall .hallChips button[aria-expanded=true]{background:#30534a;color:#fff6dc}
 `
 document.head.append(css)
 const d=document.createElement("main")
 d.id="familyHall";d.hidden=true;d.setAttribute("aria-label","莊園")
 document.querySelector('#app').after(d)
 let previousFocus,previousY=0
 Object.defineProperty(d,'open',{get:()=>!d.hidden})
 let yardHome334=null
 function enterHall(){
  yardHome334=null
  previousFocus=document.activeElement;previousY=window.scrollY
  document.body.classList.add('inHall');d.hidden=false
 }
 d.close=()=>{
  if(!d.open)return
  serial++;requestNo++;state=null;stopMotion();yardHome334=null
  d.hidden=true;d.replaceChildren();document.body.classList.remove('inHall')
  previousFocus?.focus({preventScroll:true});window.scrollTo(0,previousY)
  d.dispatchEvent(new Event('close'))
 }
 document.addEventListener('keydown',e=>{
  if(!d.open||document.querySelector('dialog[open]'))return
  if(e.key==='Escape'){e.preventDefault();if(!locking)find('#hClose')?.click()}
  e.stopPropagation()
 })
 const find=s=>d.querySelector(s)
 let owner,token,state,serial=0,locking=false
 const local=()=>!owner
 async function api(op,data={},key=token){
  const res=await fetch("https://fusheng-renjian.fusheng-iris.workers.dev/v1",{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(10000),body:JSON.stringify({op,token:key,...data})})
  const r=await res.json()
  if(!res.ok)throw Error(r.error||"莊園暫時無法開啟。")
  return r
 }
 function queue(id,entry){
  const rows=entries(id)
  if(!rows.some(a=>a.id===entry.id))localStorage.setItem(pending(id),JSON.stringify([entry,...rows]))
 }
 async function send(id,key,entry){
  await api("hallRecord",{entry},key)
  localStorage.setItem(pending(id),JSON.stringify(entries(id).filter(a=>a.id!==entry.id)))
 }
 async function record(s,id,key){
  const row={season:season(),score:s.ending.score,looks:s.looks,grade:s.ending.id==="dream"?"":s.ending.grade,name:s.name,age:s.age,gender:s.gender,job:Game.jobTitle(s)||"閒居",title:s.ending.title,line:String(s.ending.line||"").slice(0,360)}
  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(s.hallLife||[s.name,s.gender,s.rs,s.year,s.age,s.ending.id])))
  row.id=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("")
  if(!entries(id).some(a=>a.id===row.id))queue(id,row)
  if(key)await send(id,key,row)
 }
 window.fslRecordLife=s=>{
  const id=auth.id()
  try{
   if(!id&&!guest().profile)return
   record(s,id,auth.token()).catch(()=>{})
  }catch{}
 }
 function frame(html,house=state?.profile?.house){
  stopMotion()
  const closeButton='<button type="button" id="hClose" aria-label="返回遊戲">返回</button>'
  d.innerHTML=(html.startsWith('<section class="courtyard">')?closeButton:'<header class="hallLintel">'+closeButton+'<b>'+esc(house||'莊園')+'</b>'+(yardHome334||state?.profile?'<button type="button" id="yard334">回莊園</button>':'')+'</header>')+html+'<section role="alert"></section>'
  const yard=find('#yard334'),goHome=yardHome334||(()=>{serial++;view()})
  if(yard)yard.onclick=()=>{if(!locking){requestNo++;goHome()}}
  const up=find('#stoneCourt,#mapBack,#guestBack,#honorBack,#hReturn,#hBack,[data-cmd="back"],[data-mkt="return"]')||
   [...d.querySelectorAll('button[data-cmd="go"]')].find(b=>/^回到驛站|^返回$/.test(b.textContent))
  const exit=find('#hClose')
  if(up){
   up.hidden=true
   up.style.display='none'
   exit.setAttribute('aria-label',up.textContent.replace('‹','').trim())
   if(up.id==='stoneCourt')find('#returnStone').style.display='none'
  }
  exit.onclick=()=>{if(!locking){if(up)up.click();else d.close()}}
  find("#hClose").focus({preventScroll:true})
  d.scrollTop=0
 }
 function warn(e){const hint=find('[role=alert]');if(hint){hint.style.color='#922f20';hint.textContent=e.message||'請稍後再試。';hint.scrollIntoView({block:'nearest'})}}
 function banner(p){
  return '<div style="position:relative">'+game.banner(rank())+'<div class="insignia">'+(p?esc(p.surname)+'氏莊園':'浮 生 錄')+'<b>'+esc(p?.house||"立家開卷")+'</b></div></div>'
 }
 function portrait(p){
  return window.__avatar("宗祠"+p.face,p.gender,24,89,{dress:{w:4,outfit:p.robe>5&&p.robe<=5+rank()?"p"+(p.robe-5):p.gender+Math.min(5,p.robe)}})
 }
 function showOwner(p,honor){
  return '<div class="hr owner"><div class="portrait">'+portrait(p)+'</div><div><small>家主</small><h2>'+esc(p.surname+p.name)+'</h2>'+jewel(honor?.badge)+''+esc(p.style?'號 '+p.style:'')+'</div><span class="sealMark" style="color:'+colours[rank()]+';border-color:currentColor">'+esc(p.surname)+'氏</span></div>'
 }
 function edit(base=state.profile||{gender:'f',face:0,robe:1}){
  const fields=[["surname","姓氏",2],["name","雅名（不含姓）",6],["style","別號",8],["house","堂名",8],["motto","家訓",32]]
  frame(banner(base.surname?base:null)+'<section><form><div class="hr owner"><div class="portrait">'+portrait(base)+'</div><div><button type="button" id="hFace">換一幅小像</button><p><small>家主容貌與當世人物分開。</small></p></div></div><div class="fields">'+
   fields.map(([k,label,max])=>'<label '+(k==='motto'?'style="grid-column:1/-1"':'')+'>'+label+'<input name="'+k+'" value="'+esc(base[k])+'" maxlength="'+max+'" placeholder="'+(k==='style'||k==='motto'?'選填':'必填')+'" '+(k==='style'||k==='motto'?'':'required')+'></label>').join('')+
   '<label>形貌<select name="gender"><option value="f">女子</option><option value="m">男子</option></select></label><label>衣裳<select name="robe">'+['一','二','三','四','五',...levels.slice(1,rank()+1)].map((a,i)=>'<option value="'+(i+1)+'">'+(i<5?'第'+a+'式':a+' · 新衣')+'</option>').join('')+'</select></label></div><p><small>名號與堂名請用漢字。'+(local()?'訪客莊園保存在此瀏覽器，可於登入後另行認領。':'名籍隨 Google 帳號保存，換檔不會改寫。新立莊園預設公開姓氏、雅名與堂名，可在好友名帖關閉。')+'</small></p><footer><button type="button" id="hBack">取消</button><button class="main">'+(state.profile?'確認修訂 · 50 輪迴點':'鈐印建園 · 免費')+'</button></footer></form></section>')
  const form=find("form"),el=form.elements
  let face=base.face
  el.gender.value=base.gender;el.robe.value=base.robe
  const dress=()=>({face,gender:el.gender.value,robe:+el.robe.value})
  const refresh=()=>find(".portrait").innerHTML=portrait(dress())
  find("#hFace").onclick=()=>{face=(face+1)%12;refresh()}
  el.gender.onchange=el.robe.onchange=refresh
  find('#hBack').onclick=()=>state.profile?view():d.close()
  form.onsubmit=async ev=>{
   ev.preventDefault()
   const profile={...Object.fromEntries(new FormData(form)),...dress()}
   for(const [k,label] of fields){
    profile[k]=profile[k].trim()
    if(profile[k]&&!(k==='motto'?/^[\p{Script=Han}，。、「」；！？ ]+$/u:/^\p{Script=Han}+$/u).test(profile[k])||!profile[k]&&!['style','motto'].includes(k))return warn(Error('請檢查'+label+'。'))
   }
   await save(profile)
  }
 }
 async function save(profile,claim=false){
  if(locking||owner!==auth.id())return
  locking=true
  d.querySelectorAll('button').forEach(b=>b.disabled=true)
  try{
   const paid=!!state.profile&&!claim
   let pts
   if(paid){
    if(Object.keys(profile).every(k=>profile[k]===state.profile[k]))throw Error("名籍沒有變動，未扣點。")
    pts=window.lifeBridge.read()?.meta?.pts??0
    if(pts<50)throw Error('現有 '+pts+' 輪迴點，還差 '+(50-pts)+' 點。')
    if(!await window.fslConfirm('本次修訂名籍收取 50 輪迴點。確認後由 '+pts+' 點變為 '+(pts-50)+' 點，確定保存？')){d.querySelectorAll("button").forEach(b=>b.disabled=false);return}
   }
   if(local()){
    const old=guest()
    if(old.rev!==state.rev)throw Error("名籍已變動，請重新開啟。")
    const record={profile,rev:state.rev+1,founded:state.founded||Date.now()}
    if(!paid)localStorage.setItem(guestKey,JSON.stringify(record))
    else if(!window.lifeBridge.payHall(pts,record))throw Error("未能儲存名籍，請核對本機進度。")
   }else{
    if(paid)await window.fslVault.revise(profile,state.rev,pts)
    else if(!state.profile)await api('hallWrite',{profile,rev:state.rev})
    if(claim){
     localStorage.setItem('fsl.hall.claim',owner)
     for(const a of entries(null))await api("hallRecord",{entry:a,imported:true})
     localStorage.removeItem("fsl.hall.cot");localStorage.removeItem(pending(null));localStorage.removeItem(guestKey);localStorage.removeItem('fsl.hall.claim')
    }
   }
   await openHall()
  }catch(e){warn(e);d.querySelectorAll('button').forEach(b=>b.disabled=false)}
  finally{locking=false}
 }
 function view(info=false){
  const p=state.profile,now=game.current()
  const canClaim=!local()&&guest().profile&&(!localStorage.getItem('fsl.hall.claim')||localStorage.getItem('fsl.hall.claim')===owner)
  if(p&&!info)return estate()
  if(!p){
   frame(banner(null)+'<section><h2>為歷世留一處歸所</h2><p>取一個雅名，題下堂號。往後每一世都能累積門望。獲得 S 級結局的家人，會在正堂留下一幅畫像。</p><p><small>本尊跨世常在，不改動此生姓名、家世與親屬。</small></p><footer><button id="hCreate" class="main">建立本尊</button></footer>'+(canClaim?'<p>此裝置另有訪客莊園</p>'+showOwner(guest().profile)+'<button id="hClaim">將訪客莊園移入此帳號</button>':'')+'</section>')
   find("#hCreate").onclick=()=>edit()
  }else{
   frame('<section class="manorHall"><button id=mapBack>‹ 回庭院</button>'+hostPanel(p,wearing())+
    '<details id="familyInfo" class="familyPaper"><summary>族籍 · 家主名籍</summary>'+showOwner(p,wearing())+'<div class="hr"><small>建園於 '+new Date(state.founded).toLocaleDateString('zh-TW')+'</small><button id="hEdit">修訂名籍 · 50 點</button></div>'+
    (canClaim&&localStorage.getItem("fsl.hall.claim")===owner?'<button id="hClaim">續傳訪客先祖</button>':'')+
    '</details><details id=standing333 class=familyPaper><summary>門望 · 功績卷</summary>'+standing()+'</details>'+(local()?'':familyLegacy())+
    '<details><summary>此生 · '+(now?esc(now.name)+' · '+now.age+' 歲 · '+esc(now.job):'尚待投生')+(state.pairs?.length?' · 一線成雙':'')+'</summary>'+festival(state.pairs)+'</details>'+gallery(state.entries,true)+
    (state.next?'<button id="moreHall">再翻一頁</button>':'')+
    '<p><small>'+(local()?'訪客莊園僅存於此瀏覽器。':'完整結局仍保留在封面的「畫卷」。若想向其他玩家分享成績，可在結局頁自行選擇留名。')+'</small></p></section>','正堂')
   if(!local()){
    const hall=find('#mapBack').parentNode
    gardenAPI('view').then(w=>showArrival(hall,w)).catch(e=>{if(hall.isConnected)warn(e)})
   }
   find('#mapBack').onclick=()=>view()
   bindAudience(find('.manorHall'))
   for(const btn of d.querySelectorAll("[data-coupon]"))btn.onclick=async()=>{btn.disabled=true;try{await window.fslVault.collect("coupon",Number(btn.dataset.coupon));btn.textContent="十連券已領"}catch(e){warn(e);btn.disabled=false}}
   find('#hEdit').onclick=()=>edit()
   if(find('#moreHall'))find('#moreHall').onclick=async ev=>{
    ev.target.disabled=true
    const run=serial,y=d.scrollTop
    try{
     const r=await api('hallRead',{cursor:state.next})
     if(serial!==run)return
     state.entries.push(...r.entries);state.next=r.next;view(true);d.scrollTop=y;scrollToPlace(find('.portraitWalk'))
    }catch(e){warn(e);ev.target.disabled=false}
   }
  }
  if(find('#hClaim'))find('#hClaim').onclick=async()=>{
   if(await window.fslConfirm("移入後本機訪客將不再保有此莊園。舊藏只計歷代功績，當季從寒門起步。確認由目前帳號接續？"))save(guest().profile,true)
  }
 }
 async function openHall(){
  yardHome334=null
  if(!auth.id())return
  const run=++serial
  owner=auth.id();token=auth.token()
  if(!d.open)enterHall()
  frame('<section><p>展卷中…</p></section>')
  try{
   let data
   if(local()){
    const rows=entries(null),term=season()
    data={...guest(),entries:rows,term,current:rows.reduce((n,a)=>n+(a.season===term?points(a):0),0),score:rows.reduce((n,a)=>n+points(a),0)}
   }
   else{
    for(const a of entries(owner))await send(owner,token,a)
    data=await api("hallRead")

   }
   if(run!==serial||owner!==auth.id())return
   state=data;view()
  }catch(e){frame('<section>暫時無法展卷，請稍後重試。</section>');warn(e)}
 }
function season(at=Date.now()){
 const d=new Date(at+8*3600000)
 return d.getUTCFullYear()+'-'+(d.getUTCMonth()<6?'1':'2')
}
const houseMarks=[0,10,30,65,120,200,320,500]
const houseValue=score=>60+5*(houseMarks.filter(m=>score>=m).length-1)
 const levels=["寒門","殷實人家","鄉里名門","書香世家","郡望大族","簪纓世族","百年望族","千秋世家"]
 const marks=houseMarks
 const colours=["#915241","#873e32","#733627","#37705d","#244e46","#435177","#653960","#95691b"]
 const values={S:15,A:10,B:6,C:3,D:1}
 const points=a=>Object.hasOwn(values,a.grade)?values[a.grade]:0
 const score=()=>state?.score||0
 const rank=()=>marks.filter(x=>score()>=x).length-1
 function standing(){
  const n=state.current||0,i=marks.filter(m=>m<=n).length-1,next=marks[i+1]
  const [year,half]=state.term.split('-')
  const pct=next?100*(n-marks[i])/(next-marks[i]):100
  return '<div class="meritLine"><b>當季門望　'+levels[i]+' · '+n+' 點</b><br>'+(next?'下一階 '+levels[i+1]+'　尚需 '+(next-n)+' 點':'已至最高階')+'<br>永久功績　'+score()+' 點</div><small>'+year+' 年'+(half==='1'?'上半年 · 7 月 1 日':'下半年 · 明年 1 月 1 日')+' 換季</small><details><summary>門望與功績細則</summary><p>家主赴會 · 資質、才藝、容貌各 '+houseValue(n)+'，每階加 5，隨賽季重算。</p><p>每半年換季，臺灣時間元旦與七月初一零時起，門望回到寒門。莊園全景隨當季門第而變。寒門住茅舍，殷實人家起瓦房，書香世家築竹園，百年望族以上坐擁桃源。衣飾、印章與正堂橫幅按歷代功績永久解鎖。</p><p>建園後，每世按結局評級入冊一次。大夢初醒只記傳，不加門望。輪迴點另計。</p><p>S ＋15　A ＋10　B ＋6　C ＋3　D ＋1</p>'+
   marks.map((m,k)=>'<div class="hr" style="color:'+(k<=rank()?colours[k]:'#766f64')+'"><span>'+(k===i?'◆ ':'')+levels[k]+'</span><small>'+m+' 點 · '+(k===0?'素衣朱印':('新衣第'+k+'式'+([2,4,6].includes(k)?'、新正堂橫幅':'')))+'</small></div>').join('')+
   '</details><div style="height:4px;margin:0 0 15px;background:#ddcfb5"><div style="height:100%;width:'+pct+'%;background:'+colours[i]+'"></div></div>'
 }
 const badges=[{id:'swallow',name:'雙燕同心',event:'一線成雙',image:'./swallow.png?v=272',
  story:'那一日，兩封庚帖隔江相逢。新燕一青一白，各銜半枝梅，落在兩家的簷下。自此，兩姓的家書裡，便多了一行相同的日子。',
  rule:'全服第一組締結婚約的兩位家主各得一枚，締約當日自動佩戴。'}]
 ;['poet','qin','peony'].forEach((id,i)=>{
  const event=fairInfo(i).title
  badges.push({id,kind:i,name:['流觴詩魁','百花絕藝','風華無雙'][i],event,image:'./'+id+'329.svg',story:['一觴隨水，卷上留詩。','花落琴肩，餘韻繞梁。','朱金映玉，花開滿堂。'][i],rule:event+'累計三次奪冠，永久收藏。'})
 })
 const badgeInfo=id=>badges.find(x=>x.id===id)
 const wearing=()=>state.honors?.find(x=>x.worn)
 function jewel(id){
  const b=badgeInfo(id)
  return b?'<span class="jewel"><img src="'+b.image+'" alt="'+b.name+'"></span>':''
 }
 function honorDate(t){
  return new Date(t+28800000).toISOString().slice(0,10).replaceAll('-','／')
 }
 css.textContent+=`
 #familyHall .jewel{display:inline-grid;position:relative;width:52px;flex:none;vertical-align:middle;aspect-ratio:1;filter:drop-shadow(0 2px 2px #51290440);pointer-events:none}
 #familyHall .jewel img{width:100%;height:100%;object-fit:contain}
 #familyHall .jewel:after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 41%,#fffddbda 49%,transparent 57%) 120% 0/450% 100% no-repeat;mask:url(./swallow.png?v=272) center/contain no-repeat;animation:honorShine 7s infinite}
 @keyframes honorShine{0%,80%{background-position:120% 0}100%{background-position:-20% 0}}
 @media(prefers-reduced-motion:reduce){#familyHall .jewel:after{animation:none}}
 #familyHall .friendRow .jewel{width:38px;margin-left:8px}
 #familyHall .honorStand{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:10px 16px;background:linear-gradient(110deg,#183c37,#31594d);color:#fff2cb;border:3px double #be9c59;letter-spacing:.1em}
 #familyHall .honorStand small{display:block;color:#e1ce9f;margin-top:4px}
 #familyHall .honorStand strong{margin-left:auto;font-size:22px}
 #familyHall .honorCase{margin:16px auto 0;max-width:480px;text-align:center;background:#fffaf0;border:4px double #b69b66;padding:16px;color:#453423}
 #familyHall .honorCase .jewel{width:min(55vw,220px);margin:18px 0;filter:drop-shadow(0 6px 6px #120c0766)}
 #familyHall .honorVelvet{background:radial-gradient(ellipse,#497263,#123731);border:1px solid #bd9759;outline:1px solid #c7ad72;outline-offset:-6px}
 #familyHall .honorCase p{text-align:left;line-height:1.9}
 #familyHall .honorCase.vacant{background:#f3f2ec;border-color:#b3b0a8;color:#62615d}
 #familyHall .honorCase.vacant h3{color:#696964}
 #familyHall .blankScroll{padding:36px 6px;letter-spacing:.2em;background:linear-gradient(90deg,#deded9,#f6f6f1 7% 93%,#deded9);border-block:4px double #b0afa9;color:#676763}
 #familyHall .honorCase button{min-height:44px;width:100%}
 #familyHall .honorCase summary{list-style:none;font-size:16px}
 #familyHall .honorCase h3{font-size:23px;margin:10px 0 4px}
 `
 function honorShelf(back){
  const owned=state.honors||[]
  frame('<section><button id="honorBack">‹ 返回</button><h2>榮譽閣</h2><small>已收藏 '+owned.length+' ／ '+badges.length+'　·　歷世留存，換季不消失</small>'+badges.map(b=>{
   const row=owned.find(x=>x.badge===b.id)
   const wins=state.crowns?.find(x=>x.kind===b.kind)?.wins||0
   const progress=b.kind==null?'':'<p>累計冠軍 '+wins+(row?' 次':'／3')+'</p>'
   if(!row&&progress)return '<article class="honorCase"><div class="honorVelvet" style="filter:grayscale(.82)">'+jewel(b.id)+'</div><h3>'+b.name+'</h3>'+progress+b.rule+'</article>'
   if(!row)return '<article class="honorCase vacant"><div class="blankScroll">尚未取得</div><h3>'+b.name+'</h3><details><summary>查看紀錄 ﹀</summary><p>'+b.event+' · 尚無取得紀錄</p><p>'+b.rule+'</p></details></article>'
   return '<article class="honorCase"><details open><summary><div class="honorVelvet">'+jewel(b.id)+'</div><h3>'+b.name+'</h3>'+b.event+' · '+(row?row.worn?'佩戴中':'已收藏':'尚未取得')+'<br><small>典故與取得條件 ﹀</small></summary>'+progress+'<p>'+b.story+'</p><p>'+b.rule+'</p>'+(row?'<p>取得日期　'+honorDate(row.awarded)+'</p>':'')+'</details>'+(row?'<button class="main" data-wear="'+(row.worn?'':b.id)+'">'+(row.worn?'卸下徽章':'佩戴徽章')+'</button>':'')+'</article>'
  }).join('')+'<p><small>佩戴的徽章會顯示在好友名冊與莊園正堂。卸下後仍保留在閣中。</small></p></section>')
  find('#honorBack').onclick=()=>{if(!locking)back()}
  for(const b of d.querySelectorAll('[data-wear]'))b.onclick=async()=>{
   if(locking||local()||owner!==auth.id())return
   locking=true;b.disabled=true
   try{
    const result=await api('hallBadge',{badge:b.dataset.wear||null})
    if(!b.isConnected)return
    for(const row of owned)row.worn=row.badge===result.badge
    honorShelf(back)
   }catch(e){if(b.isConnected){b.disabled=false;warn(e)}}
   finally{locking=false}
  }
 }
 css.textContent+=`
 #familyHall .mailNote,#familyHall .mailDraft{background:#fffaf0;border:1px solid #d4c6a6;border-radius:8px;padding:14px;margin:12px 0}
 #familyHall .mailNote p{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.85}
 #familyHall .mailDraft textarea{display:block;width:100%;background:repeating-linear-gradient(#fffaf0 0 31px,#d9cba7 31px 32px);color:#433723;border:0;padding:0 6px;font:17px/32px serif;resize:vertical;margin:10px 0}
 #familyHall .mailDraft select,#familyHall .mailDraft input{margin:6px 0 12px}
 #familyHall .mailDraft button{padding:8px 12px;min-height:44px}
 #familyHall .posted{margin:12px 0;padding:12px;border:3px double #c3a362;background:#254d46;color:#fff5d3}
 #familyHall .ancestor{display:flex;align-items:center;gap:15px;padding:12px 0;border-bottom:1px solid #cbb994}
 #familyHall .ancestor svg{width:74px!important;height:74px!important}
 #familyHall .ancestor small{display:block}
 `
// A scene's links own their return callbacks. Never infer a host from the last open world tab.
function objectLink(key,label,cls=''){
 const marks={record:'M4 5h10v14H4zM7 5v14M9 9h3M9 12h3M16 4h4v15h-4',family:'M4 5h16v14H4zM12 5v14M6 9h4M14 9h4M6 12h4M14 12h4',paintings:'M3 3h18M3 21h18M5 3v18M19 3v18M5 17l6-7 4 5 2-2 2 3M15 7h1',merit:'M3 4h3v16H3zM18 4h3v16h-3zM6 6h12M6 18h12M9 10h6M9 14h6'}
 if(marks[key])label='<svg class="token333" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="'+marks[key]+'"/></svg>'+label
 return '<button type="button" class="sceneObject '+cls+'" data-place="'+key+'"><span>'+label+'</span></button>'
}
function hostSeat(p,honor){
 return '<div class="hostSeat"><div>'+portrait(p)+'</div><b>'+esc(p.surname+p.name)+'</b>'+jewel(honor?.badge)+'</div>'
}
function hostPanel(p,honor,publicVisit=false,stone=false){
 const words=Array.from(p.motto||'')
 function split(a,limit){
  const middle=Math.ceil(a.length/2)
  const cuts=a.map((v,i)=>i+1).filter(k=>k<a.length&&Math.max(k,a.length-k)<=limit&&/[，。！？；、]/.test(a[k-1]))
  const cut=cuts.sort((x,y)=>Math.abs(x-middle)-Math.abs(y-middle))[0]||middle
  return [a.slice(0,cut),a.slice(cut)]
 }
 const pair=split(words,Math.max(16,Math.ceil(words.length/2)))
 const columns=pair.map(a=>a.length<=8?[a]:split(a,8))
 const length=Math.max(...columns.flat().map(a=>a.length),1)
 const size=Math.min(columns.some(c=>c.length>1)?28:43,224/length)
 const pitch=Math.min((length===5?214:222)/length,size*1.22)
 const text=words.length?columns.map(lines=>'<svg class="couplet" viewBox="0 0 60 248" role="img" aria-label="'+esc(lines.flat().join(''))+'">'+lines.map((line,j)=>line.map((ch,k)=>'<text text-anchor="middle" x="'+(lines.length===1?30:45-30*j)+'" y="'+(124+(k-(line.length-1)/2)*pitch+size*.34)+'" font-size="'+size+'">'+esc(ch)+'</text>').join('')).join('')+'</svg>').join(''):''
 const own=!publicVisit&&!local()
 return '<div class="lifeRoom audience"><strong class="hallName">'+esc(p.house)+'</strong>'+text+hostSeat(p,honor)+
  (publicVisit?(honor&&!stone?objectLink('badge','徽章'):''):objectLink('badge','榮譽閣'))+
  (own?objectLink('family','族譜櫃')+objectLink('reward','回饋'):'')+
  objectLink('record',publicVisit?'名帖':'族籍')+(stone?'':objectLink('paintings','畫像長廊'))+(publicVisit?'':objectLink('merit','門望'))+'</div>'
}
function scrollToPlace(el){
 if(!el)return
 if(el.tagName==='DETAILS')el.open=true
 el.scrollIntoView({block:'start',behavior:'instant'})
}
function bindAudience(el,guest=false){
 el.querySelector('.audience').onclick=e=>{
  const key=e.target.closest('[data-place]')?.dataset.place
  if(!key)return
  if(!guest&&key==='badge')return honorShelf(()=>view(true))
  if(!guest&&key==='reward')return worldPage('home')
  const panel=el.querySelector({merit:'#standing333',record:guest?'.guestCard':'#familyInfo',badge:'.guestBadge',family:'.legacy',paintings:'.portraitWalk'}[key])
  if(panel){
   for(const other of el.querySelectorAll(':scope > details[open]'))if(other!==panel)other.open=false
   scrollToPlace(panel)
  }
 }
}
function guestAudience(p,c){
 const badge=c.honor&&badgeInfo(c.honor.badge)
 return hostPanel(p,c.honor,true)+'<details class="guestCard"><summary>家主名帖</summary>'+showOwner(p,c.honor)+'</details>'+
 (badge?'<details class="guestBadge"><summary>'+badge.name+' · 佩戴中</summary><p>'+esc(badge.story)+'</p><small>取得日期　'+honorDate(c.honor.awarded)+'</small></details>':'')+
 gallery(c.lives.map(x=>JSON.parse(x.entry)))
}
function gallery(entries,privateView=false){
 const portraits=entries.filter(a=>a.grade==='S')
 const art=portraits.map(a=>'<details class="hanging"><summary><span class="ancestorSilk">'+window.__avatar(a.name,a.gender,a.age,a.looks??60,{dress:{w:3}})+'</span><b>'+esc(a.name)+'</b></summary><div><strong>'+esc(a.name)+' · S 級</strong>'+
  (a.title?'<p>'+esc(a.title)+'</p>':'')+'<p>'+[privateView&&a.job,privateView&&Number.isFinite(a.age)?a.age+' 歲':'',Number.isFinite(a.score)?a.score+' 分':''].filter(Boolean).map(esc).join('　')+'</p>'+
  (privateView&&a.line?'<p>'+esc(a.line)+'</p>':'')+'</div></details>').join('')
 return '<details class="portraitWalk"><summary>畫像長廊</summary><div class="pictureWall">'+(art||'<div class="hanging vacantSilk"></div><div class="hanging vacantSilk"></div>')+'</div><p>'+(art?'輕觸畫像，展讀生平。':'尚無 S 級家人入畫，留此空幅。')+'</p></details>'
}
async function pavilion(visit=null,note=''){
 if(local())return
 const mark=++requestNo,host=visit?.id,back=visit?.back||(()=>view())
 const p=visit?.profile||state.profile
 const again=message=>pavilion(visit,message)
 try{
  const w=await getWorld('read')
  if(!d.open||mark!==requestNo||owner!==auth.id()||visit&&!visit.current())return
  const ties=w.friends.find(f=>f.player===host)
  if(host&&!ties)return friendsPage()
  const invitations=w.mail.filter(x=>x.kind==='雅宴'&&!x.attended&&x.recipient===w.id&&x.stamp+86400000>w.now&&(!host||x.sender===host)&&w.friends.some(f=>f.player===x.sender))
  const label=host?'寫信':'驛站'
  frame('<section class="parlour"><button id="guestBack">回庭院</button><div class="lifeRoom teaHouse">'+hostSeat(p,visit?visit.honor:wearing())+
   objectLink('cards','名帖')+objectLink('ink',label)+objectLink('pot',invitations.length?'赴宴':'邀宴')+objectLink('gifts','禮盒')+
   '</div><div class="teaSlip"><strong>'+esc(p.house)+' · 會友亭</strong><div role="status">'+esc(note||(host?(ties.sworn?'兩家已結為世交。':'一盞清茶，與君敘舊。'):'點茶具待客，展信箋閱信，翻名帖訪友。'))+'</div></div><div class="service"></div>'+dailyMark(w.daily,host||'')+'</section>',p.house+' · 會友亭')
  find('#guestBack').onclick=back
  const room=find('.parlour'),service=room.querySelector('.service')
  const pick=(items,fn)=>{
   service.innerHTML='<strong>'+service.dataset.heading+'</strong><div class="callingList">'+items.map(([label],i)=>'<button data-pick="'+i+'">'+esc(label)+'</button>').join('')+'</div>'
   service.onclick=e=>{const b=e.target.closest('[data-pick]');if(b)fn(items[+b.dataset.pick][1])}
   service.scrollIntoView({block:'nearest'})
  }
  const friend=fn=>{
   if(host)return fn(host)
   if(!w.friends.length)return pick([['翻名帖結交好友','cards']],()=>friendsPage('cards'))
   pick(w.friends.map(f=>[penName(f)+' · '+JSON.parse(f.profile).house,f.player]),fn)
  }
  const send=async(target,kind,invite)=>{
   if(locking)return
   const name=penName(w.friends.find(f=>f.player===target))
   const question={雅宴:'邀請'+name+'赴茶宴？宴帖一日內有效。',赴宴:'赴'+name+'的茶宴，一同品茶？',賀禮:'贈'+name+'一枝新梅？',回禮:'回贈'+name+'一盞春茶？',世交:'向'+name+'遞世交帖？兩家互遞後結為世交。'}
   if(!await window.fslConfirm(question[kind])||locking||!room.isConnected)return
   locking=true
   try{
    await getWorld('visit',{target,kind,invite})
    if(room.isConnected)await again(kind==='赴宴'?'已品茶，賓主各得桂花糕一份，可到驛站領取。':kind+'已送達。')
   }catch(err){if(room.isConnected)warn(err)}finally{locking=false}
  }
  room.querySelector('.teaHouse').onclick=e=>{
   const k=e.target.closest('[data-place]')?.dataset.place
   if(!k||locking)return
   service.dataset.heading={ink:'雲箋',pot:'茶桌 · 邀約',gifts:'禮盒 · 往來',cards:'名帖 · 世交'}[k]
   room.querySelector('.teaSlip').hidden=true
   service.onclick=null
   service.scrollTop=0
   if(k==='ink'){
    if(host)return composeLetter(w.friends,host,w.daily,again,service)
    room.mailReturn=again
    worldData=w;tab='mail'
    openedLetters(w)
    service.innerHTML='<strong>驛站 · 往來信箋</strong>'+lettersPage(w,true)
    service.scrollIntoView({block:'nearest'})
    return
   }
   if(k==='cards')return host?pick([['世交帖','ties'],['好友名冊','friends']],v=>v==='ties'?send(host,'世交'):friendsPage()):friendsPage()
   if(k==='gifts')return friend(id=>pick([['送賀禮','賀禮'],['回禮','回禮']],v=>send(id,v)))
   if(k==='pot'){
    const opts=invitations.map(x=>['赴'+penName(x)+'的茶宴',x])
    opts.push(['設宴邀友',null])
    pick(opts,x=>x?send(x.sender,'赴宴',x.visitId):friend(id=>send(id,'雅宴')))
    service.insertAdjacentHTML('beforeend','<small>今日主辦 '+w.feast.hosted+'／5　赴宴 '+w.feast.attended+'／5，同一好友每日各一次。</small>')
   }
  }
 }catch(err){if(mark===requestNo)warn(err)}
}
function rewardEnvelope(w){
 const {earned=0,due=0}=w.reward||{}
 return '<div class="redPacket"><small>待領輪迴點</small><strong>'+due+' 點</strong>'+(due?wbutton('收下紅封','collect'):'已領清')+'</div><div class="teaSlip">累計所得　'+earned+'　·　已領　'+(earned-due)+'</div>'
}
function postBoard(){
 const board=document.createElement('details')
 board.className='estateBoard'
 board.innerHTML='<summary>告示</summary>'+wbutton('天下盛會','go','fair')+wbutton('天下風聞','go','news')
 find('.courtyard').append(board)
}
function townRoom(i,links){
 return '<div class="lifeRoom artTown theme'+i+'">'+links+'</div>'
}
// Same Thursday boundary as world.mjs, independent of the browser's timezone.
const fairWeekMs=604800000,taipeiOffset=28800000
function fairInfo(week){
 const i=week%3,skill=['資質','才藝','容貌'][i],title=['曲水流觴','百花雅集','風華會'][i]
 const date=d=>new Date(d*86400000).toISOString().slice(5,10).replace('-','／')
 return {i,title,skill,period:date(week*7)+' 至 '+date(week*7+6)}
}
let fairTimer
function refreshFair(){
 clearTimeout(fairTimer)
 const banner=document.getElementById('weeklyFair')
 if(!banner)return
 const now=Date.now()+taipeiOffset,week=Math.floor(now/fairWeekMs)
 const {i,title,skill,period}=fairInfo(week)
 banner.dataset.theme=i
 banner.innerHTML='<small>天下盛會 · '+skill+'</small><strong>'+title+'</strong><span>'+period.replaceAll('／','/').replace(' 至 ',' – ')+'</span><b>'+(auth.id()?'前往報名':'登入參加')+' ›</b>'
 fairTimer=setTimeout(refreshFair,(week+1)*fairWeekMs-now)
}
function enterFromCover(banner,page){
  if(auth.id())return gate(page)
  document.querySelector('.fslSeal')?.click()
  document.getElementById('fslLogin')?.addEventListener('close',()=>{
   if(auth.id()&&banner.isConnected)gate(page)
  },{once:true})
}
function weeklyNotice(before){
 const banner=document.createElement('button')
 banner.id='weeklyFair';banner.type='button'
 banner.onclick=()=>enterFromCover(banner,'fair')
 before.before(banner)
 refreshFair()
}
for(const event of ['pageshow','focus','fslIdentity'])window.addEventListener(event,refreshFair)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshFair()})
function fairContent(w){
 const {i,title,skill,period}=fairInfo(w.week)
 const cards=w.entered?esc(w.entered.entry)+' · '+w.entered.score+' 分，下週可再參加。':
  w.candidates.map(c=>'<div class="hr"><span>'+esc(c.name)+'<br><small>'+esc(c.role)+' · '+skill+' '+c.value+'</small></span>'+wbutton('赴會','contest',c.key,'main')+'</div>').join('')+'<small>'+esc(w.note||'')+'</small>'
 const report=(w.past||[]).map(r=>'<p>'+fairInfo(r.week).period+' '+fairInfo(r.week).title+' · 第 '+r.place+' 名<br>完賽 1 點　名次 '+r.bonus+' 點</p>').join('')
 const playing=w.play&&!w.entered
 return (playing?matchPanel(w):townRoom(i,objectLink('callers',w.entered?'已赴會':'赴會名帖')+objectLink('laurels','題名榜')))+
  '<div class="teaSlip"><b>'+title+' · 本週比'+skill+'</b>'+'<span class="fairRange">'+wedDate(w.week*7).replaceAll('-','/')+' 至 '+wedDate(w.week*7+6).replaceAll('-','/')+'　臺灣時間</span>'+(w.entered?'本週已赴會':playing?'已入席':'尚未報名')+'</div>'+
  (w.entered&&w.play?matchPanel(w):'')+
  (playing?'':'<details class="familyPaper" id="callers" ><summary>赴會名帖</summary>'+cards+'</details>')+
  '<details class="familyPaper" id="laurels"><summary>本週題名榜</summary>'+(w.fair.map((x,j)=>'<p class="hr"><span>'+(j+1)+'　'+esc(x.entry)+'</span><b>'+x.score+' 分</b></p>').join('')||'首席虛位以待。')+'</details>'+
  '<details><summary>賽制與獎賞</summary>臺灣時間每週四零時換場。每週一人，選定後保存能力，未完可續賽至本週結束。能力八成加表現 0～20 分，四捨五入。同分依伺服器完賽先後，前二十名登榜。詩題答對得該輪全分，撫琴依各輪正確位置比例四捨五入，試裝按三項條件計分。家主依當季門望由 60 起，每階加 5，最高 95。<p>完賽得 1 點。換週後第一名另得 5 點，二至三名 3 點，四至十名 2 點，只取一檔。正堂回饋可領，未領保留。同場別三度奪魁，榮譽閣永久留章。</p></details>'+
  (report?'<details><summary>歷屆成績 · 已入家族回饋</summary>'+report+'</details>':'')
}
function tradeHouse(w){
 const partner=id=>{
  if(id===w.id)return '本家'
  const f=w.friends.find(x=>x.player===id)
  return f?esc(penName(f)):'他家商戶'
 }
 const rows=w.trade.map((a,i)=>{
  const closed=a.closes<=w.now
  const status=closed?(a.partner?'已結算 · 兩點入家族回饋':'已到期 · 未成行'):(a.partner?'行商中':'待加入')+' · '+left(a.closes-w.now)
  return '<div class="hr"><span>'+esc(a.item)+'　'+partner(a.owner)+(a.partner?' × '+partner(a.partner):'')+'<br><small data-post="'+i+'">'+status+'</small></span>'+
   (!closed&&!a.partner&&a.owner!==w.id?wbutton('一同經營','join',a.id):'')+'</div>'
 }).join('')
 return townRoom(3,['香料','綢緞','茶葉'].map((name,i)=>'<button class="sceneObject" data-cmd="trade" data-val="'+i+'"><span>'+name+'</span></button>').join(''))+
  '<div class="teaSlip">點貨品發帖，每日一帖。兩家合夥，期滿一日各得兩點，七日內回來結算。</div><div class="familyPaper"><h3>行商帳簿</h3>'+(rows||'尚無行商帖。')+wbutton('更新帳簿','go','trade')+'</div>'
}
function bindTown(page,w){
 find('#mapBack').onclick=()=>page==='trade'?worldPage('market'):view()
 const room=find('.artTown')
 if(page==='fair')bindMatch(w)
 if(page==='fair'&&room)room.onclick=e=>{
  const key=e.target.closest('[data-place]')?.dataset.place
  if(key)scrollToPlace(find('#'+key))
 }
 if(page!=='trade')return
 const start=Date.now()
 function tick(){
  if(!room.isConnected||!d.open)return
  let next=Infinity
  w.trade.forEach((a,i)=>{
   if(a.closes<=w.now)return
   const ms=a.closes-w.now-(Date.now()-start),label=find('[data-post="'+i+'"]')
   if(ms>0){
    label.textContent=(a.partner?'行商中':'待加入')+' · '+left(ms)
    next=Math.min(next,ms,60000)
   }else{
    label.textContent=a.partner?'可結算 · 請更新帳簿':'已到期 · 請更新帳簿'
    label.closest('.hr').querySelector('button')?.remove()
   }
  })
  if(isFinite(next))setTimeout(tick,next+50)
 }
 tick()
}

function matchPanel(w){
 const {person,step,history,performance,question:q}=w.play
 const {i,title,skill}=fairInfo(w.week)
 const result=history.map((h,k)=>'<p>第'+(k+1)+'輪 · '+h.points+' 分　'+esc(h.detail)+'</p>').join('')
 const heading='<div class="fairHead">'+title+'　·　'+esc(person.name)+'　'+skill+' '+person.value+'</div>'
 if(w.entered)return '<div class="fairDesk">'+heading+'<strong>完賽 '+w.entered.score+' 分　·　表現 '+performance+'／20</strong>'+result+'完賽一點已入家族回饋。</div>'
 const line=i===2?q.theme[0]+' · '+q.theme[1]:'第'+['一','二','三'][step]+'輪 · '+[6,7,7][step]+' 分'
 const cup='<svg class="wineBoat" viewBox="0 0 80 50" aria-hidden="true"><ellipse cx="40" cy="35" rx="38" ry="11" fill="none" stroke="#fffeef" stroke-width="2"/><path d="M11 15Q15 38 40 37Q66 38 69 15M28 32V39H52V32" fill="#844122" stroke="#ffdf84" stroke-width="3"/><ellipse cx="40" cy="14" rx="30" ry="10" stroke="#ffe69a" stroke-width="4" fill="#c57830"/><ellipse cx="40" cy="16" rx="22" ry="6" fill="#752b16"/><path d="M25 15Q33 10 45 13" stroke="#fff1af" stroke-width="2" fill="none"/></svg>'
 const stage='<div class="artTown lifeRoom theme'+i+' fairStage">'+(i===0?cup:'')+'<span class="roundSeal">'+line+'</span></div>'
 let body=''
 if(i===0)body='<div class="versePaper"><small>承接詩意，擇一句相和</small><strong class="verseLine">'+q.prompt+'</strong></div><div class="poemChoices">'+q.options.map((v,j)=>'<button data-line="'+j+'"><span>'+'甲乙丙丁'[j]+'</span>'+v+'</button>').join('')+'</div>'
 if(i===1)body='<div class="qinTable"><div class="zither">'+qinSoundboard()+[...'宮商角徵羽'].map((v,j)=>'<button disabled data-string="'+j+'" style="--key:'+j+'"><span>'+v+'</span></button>').join('')+'</div></div><p role="status">記住亮弦順序，再依序輕觸五音。</p><button data-listen>觀指法 · '+q.sequence.length+' 音</button>'
 if(i===2)body='<div class="fitting"><div class="silkValance">'+line+'</div><div class="mirror329"></div><div class="hooks"></div></div><div class="tray330"></div><button data-dress>定妝赴宴</button><small>　皆可免費試穿</small>'
 return '<section class="fairDesk trial330 mode'+i+'">'+heading+(i===2?'':stage)+body+(result?'<div class="review329">'+result+'</div>':'')+'</section>'
}
function qinSoundboard(){
 return '<svg viewBox="0 0 600 125" aria-hidden="true"><defs><linearGradient id="lacquer330" x2="0" y2="1"><stop stop-color="#331912"/><stop offset=".38" stop-color="#84432a"/><stop offset=".9" stop-color="#3c1712"/><stop offset="1" stop-color="#190f0d"/></linearGradient></defs><path d="M7 20L46 22Q52 30 66 26L185 21Q192 14 207 19L392 15Q413 15 425 7L551 7Q562 17 572 6L592 6V119H572Q562 108 551 119H425Q413 111 392 111L207 107Q192 112 185 105L66 100Q52 96 46 104L7 106Z" fill="url(#lacquer330)" stroke="#e4b96e" stroke-width="3"/><path d="M40 31V94M555 21V104" stroke="#2f1511" stroke-width="14"/><path d="M42 31V94M557 21V104" stroke="#e8b76f" stroke-width="3"/>'+
 Array.from({length:13},(_,j)=>'<circle cx="'+(65+39*j)+'" cy="32" r="'+(j===6?4:2.8)+'" fill="#ffe6a1"/>').join('')+
 Array.from({length:7},(_,j)=>'<path class="silkString" d="M15 '+(44+j*6)+'L583 '+(35+j*9)+'" stroke="#ecce97" stroke-width="1.5"/>').join('')+'</svg>'
}
function bindMatch(w){
 const panel=find('.fairDesk')
 if(!panel||w.entered)return
 const {question:q,step,person}=w.play
 async function submit(answer){
  if(locking||!panel.isConnected)return
  locking=true
  try{
   await getWorld('fairPlay',{week:w.week,step,answer})
   if(panel.isConnected)await worldPage('fair')
  }catch(e){
   if(panel.isConnected){
    panel.innerHTML='<p>'+esc(e.message||'交卷狀態待確認。')+'</p>'+wbutton('查閱已存進度','go','fair')
   }
  }finally{locking=false}
 }
 for(const b of panel.querySelectorAll('[data-line]'))b.onclick=()=>submit(+b.dataset.line)
 if(q.sequence){
  const keys=[...panel.querySelectorAll('[data-string]')],listen=panel.querySelector('[data-listen]'),msg=panel.querySelector('[role=status]'),played=[]
  const glow=(k,on)=>{
   keys[k].classList.toggle('plucked',on)
   panel.querySelectorAll('.silkString')[k+1].classList.toggle('struck',on)
  }
  const pause=ms=>new Promise(ok=>setTimeout(ok,ms))
  listen.onclick=async()=>{
   listen.disabled=true;msg.textContent='凝神記弦…'
   for(const k of q.sequence){
    if(!panel.isConnected)return
    glow(k,true);await pause(660)
    glow(k,false);await pause(220)
   }
   msg.textContent='請依序撫弦，共 '+q.sequence.length+' 音'
   listen.hidden=true
   keys.forEach((key,k)=>{
    key.disabled=false
    key.onclick=()=>{
     if(played.length>=q.sequence.length)return
     glow(k,true);setTimeout(()=>glow(k,false),280)
     played.push(k);msg.textContent=played.map(j=>'宮商角徵羽'[j]).join(' · ')
     if(played.length===q.sequence.length)submit(played)
    }
   })
  }
 }
 if(q.items){
  let active=0
  const chosen=[0,0,0],types=['衣裳','髮飾','佩飾'],hooks=panel.querySelector('.hooks'),tray=panel.querySelector('.tray330')
  const robe=n=>window.__avatar(person.name,person.gender,24,89,{dress:{w:4,outfit:person.gender+(n+1)}})
  const icon=(k,j)=>k?ornament(j,k===2):'<span class="clothSample">'+robe(j)+'</span>'
  function dress(){
   const [suit,hair,gem]=chosen
   panel.querySelector('.mirror329').innerHTML=robe(suit)+'<span class="hair329">'+ornament(hair)+'</span><span class="gem329">'+ornament(gem,true)+'</span>'
   hooks.innerHTML=types.map((v,k)=>'<button data-kind="'+k+'" aria-pressed="'+(active===k)+'">'+icon(k,chosen[k])+v+'</button>').join('')
   tray.innerHTML='<div class="dressGuide">'+types.map((type,k)=>'<span>'+q.theme[k+2]+' · '+[8,6,6][k]+'分</span>').join('')+'</div><p>'+types[active]+'宜'+q.theme[active]+'</p><div class="choices330">'+q.items[active].map(([name,style],j)=>'<button data-fit="'+j+'" aria-pressed="'+(chosen[active]===j)+'">'+icon(active,j)+name+'<small>'+style+'</small></button>').join('')+'</div>'
  }
  hooks.onclick=e=>{const b=e.target.closest('[data-kind]');if(b){active=+b.dataset.kind;dress()}}
  tray.onclick=e=>{const b=e.target.closest('[data-fit]');if(b){chosen[active]=+b.dataset.fit;dress()}}
  dress()
  panel.querySelector('[data-dress]').onclick=()=>submit(chosen.slice())
 }
}
function ornament(n,gem=false){
 const color=['#fff1dc','#8ed9b6','#ecc258'][n]
 const flower=Array.from({length:5},(_,j)=>'<ellipse cx="20" cy="11" rx="5" ry="9" transform="rotate('+72*j+' 20 20)"/>').join('')
 return '<svg viewBox="0 0 40 50" fill="'+color+'" stroke="#996225" stroke-width="1.4">'+(gem?'<path d="M20 0V48 M16 49L20 34L24 49" stroke="#a63425"/>'+['<circle cx="20" cy="21" r="12" stroke="#f6e6be" fill="none" stroke-width="7"/>','<path d="M20 5L35 20L20 35L5 20Z"/>','<circle cx="20" cy="21" r="12" fill="ivory"/>'][n]:'<path d="M4 38L36 7" stroke-width="3"/>'+[flower,'<path d="M20 21Q-7 -8 6 25Q4 42 20 24Q36 42 34 25Q47 -8 20 21Z"/><path d="M18 25L9 29M20 22L7 12M22 25L31 29M20 22L33 12M15 9Q20 13 20 22Q20 12 25 9" fill="none" stroke="#ffe697"/><path d="M20 22V32" stroke-width="3"/>',flower+'<path d="M30 18V48M34 16V40"/>'][n]+'<circle cx="20" cy="20" r="4" fill="#dc7331"/>')+'</svg>'
}

 css.textContent+="#familyHall>section:is(.parlour,.manorHall,.outTown):not(#baz){padding:10px 10px 30px;max-width:1060px;text-align:center;margin:8px auto}\n#familyHall .lifeRoom{isolation:isolate;position:relative;container-type:inline-size;width:min(100%,565px);aspect-ratio:1;margin:0 auto;background:url(./manor327.webp) left/201% 100%;box-shadow:inset 0 0 0 3px #ad7842,0 4px 10px #280e0c38;font-family:var(--song);color:#ffe4a4}\n#familyHall .lifeRoom.audience{background-position:right}\n#familyHall .lifeRoom .hostSeat{position:absolute;inset:27% 32% auto;display:grid;justify-items:center;filter:drop-shadow(0 3px 6px #351e0b8c)}\n#familyHall .lifeRoom .hostSeat>div{aspect-ratio:1;width:93%;background:#edd8b1;display:grid;align-items:end;overflow:hidden;border-radius:50% 50% 12% 12%;border:4px double #895323}\n#familyHall .lifeRoom .hostSeat>div>*{width:100%!important;height:auto!important}\n#familyHall .lifeRoom .hostSeat b{font:600 clamp(14px,4.4cqw,22px)/1.55 var(--song);margin-top:-3%;background:#692e20;color:#ffe9b7;border:3px double #e9c587;padding:0 8px;white-space:nowrap}\n#familyHall .lifeRoom .hostSeat .jewel{position:absolute;right:-7%;bottom:16%;width:26%}\n#familyHall .lifeRoom .hallName{position:absolute;inset:6% 30% auto;font:600 5.2cqw/1.9 var(--song);letter-spacing:.13em;color:#ffdf8b;text-shadow:0 1px 2px #281301}\n#familyHall .lifeRoom button.sceneObject{position:absolute;width:26%;height:29%;min-height:44px;min-width:44px;display:flex;align-items:end;justify-content:center;background:none;border:0;box-shadow:none;margin:0;padding:0;top:68%;left:4%;font:600 clamp(15px,4.2cqw,19px)/1.45 var(--song)}\n#familyHall .sceneObject span{background:linear-gradient(#683722,#3b2016);border:3px double #ddb467;box-shadow:0 2px 5px #34170d80;color:#ffebbb;padding:2px 7px;white-space:nowrap;letter-spacing:.07em}\n#familyHall .sceneObject:is(:hover,:focus-visible) span{filter:brightness(1.28)}\n#familyHall .lifeRoom button[data-place=cards]{left:2%;top:7%;height:26%;width:16%;align-items:center}\n#familyHall .lifeRoom button[data-place=cards] span{writing-mode:vertical-rl;padding:4px 1px;color:#ffdf90;border:0;background:none;box-shadow:none;letter-spacing:.15em}\n#familyHall .lifeRoom button[data-place=pot]{left:34%;width:32%}\n#familyHall .lifeRoom button:is([data-place=gifts],[data-place=reward]){left:72%}\n#familyHall .audience button[data-place=record]{left:15%;width:34%}\n#familyHall .audience button[data-place=paintings]{left:33%;top:70%;height:13%;width:34%;transform:translateY(-52%)}\n#familyHall .audience button:is([data-place=badge],[data-place=family]){top:34%;left:0;width:23%;height:25%}\n#familyHall .audience button[data-place=family]{left:77%}\n#familyHall .teaSlip,#familyHall .familyPaper,#familyHall .service:not(:empty){background:linear-gradient(90deg,#d5af71,#ffedc6 5%,#fff4df 50%,#ffedc6 95%,#d5af71);border-block:4px ridge #8c582c;color:#522d1b;max-width:565px;margin:14px auto;padding:12px 14px;line-height:1.8}\n#familyHall .teaSlip strong{font:600 19px/1.7 var(--song);color:#87372a;letter-spacing:.12em}\n#familyHall .callingList{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}\n#familyHall .callingList button{font:16px var(--song);min-height:44px;color:#782c1e;background:#fff4d5;border:3px double #b38b49;margin:0;padding:6px 12px}\n#familyHall .parlour .service small,#familyHall .manorHall .familyPaper :is(small,summary){color:#613f20!important}\n#familyHall .portraitWalk{max-width:980px;margin:auto;padding:4px;scroll-margin-top:86px}\n#familyHall .pictureWall{display:grid;gap:18px 13px;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;background:repeating-linear-gradient(90deg,#5d301d,#804024 24%,#572e1d 25%);padding:24px 13px;border-block:6px ridge #a46c3a}\n#familyHall .pictureWall details.hanging,#familyHall .vacantSilk{position:relative;border:0;border-radius:0;border-block:7px ridge #945729;background:linear-gradient(90deg,#c2a068,#ffefc9 12%,#f4ddb0 88%,#ba9158);box-shadow:0 4px 10px #281507aa;margin:0;padding:10px;text-align:center;color:#462811}\n#familyHall .pictureWall summary{list-style:none;cursor:pointer;color:#663723!important}\n#familyHall .ancestorSilk{display:grid;place-items:end center;aspect-ratio:4/5;overflow:hidden;background:radial-gradient(#fff8dd,#d9bf8d);border:3px double #805433}\n#familyHall .ancestorSilk>*{width:100%!important;height:auto!important}\n#familyHall .pictureWall b{display:block;padding:6px 0 0;font:600 18px/1.55 var(--song);letter-spacing:.1em}\n#familyHall .hanging[open] div{border-top:1px solid #a07e52;margin-top:6px;padding-top:8px;text-align:left;line-height:1.65}\n#familyHall .vacantSilk{aspect-ratio:3/4;outline:3px double #ab8547;outline-offset:-15px}\n#familyHall .manorHall :is(.legacy,.familyPaper,.guestCard,.guestBadge){scroll-margin-top:85px}\n#familyHall .manorHall summary{min-height:44px;line-height:44px;cursor:pointer}\n#familyHall .manorHall .familyPaper[hidden]{display:none}\n#familyHall .manorHall .familyPaper{font-family:var(--song)}\n#familyHall .manorHall button{min-height:44px}\n@media(min-width:760px){#familyHall .pictureWall{grid-template-columns:repeat(3,minmax(0,1fr))}}\n@media(min-width:1050px){#familyHall .pictureWall{grid-template-columns:repeat(4,minmax(0,1fr))}}\n#familyHall .lifeRoom .hallName{font-size:4.3cqw;line-height:2.4;letter-spacing:.04em}\n#familyHall .audience button[data-place=record]{left:4%;width:30%}\n#familyHall .audience button[data-place=paintings]{top:69%;transform:none;height:28%;left:34%;width:32%}\n#familyHall .manorHall .meritLine{margin:12px 0;padding:12px;border-block:1px solid #ad8440}\n#familyHall .redPacket{max-width:320px;padding:55px 16px 36px;margin:24px auto;background:radial-gradient(ellipse 72% 32% at top,#a83f2e 95%,#ebc578 96%,#7e1e19 99%,#8b2a20);outline:3px double #e3ba71;outline-offset:-9px;color:#ffe4a7}\n#familyHall .redPacket strong{font:600 34px/2 var(--song);display:block}\n#familyHall .redPacket small{color:#ffe4a7!important}\n#familyHall .redPacket button{background:#ffedc6;color:#73261f;min-height:44px}\n#familyHall>.courtyard .estateBoard{position:absolute;z-index:9;top:12px;right:12px;padding:0;border:3px double #d1a85a;background:#4d2d1fe8;color:#fff2c6;text-align:center}\n#familyHall .estateBoard summary{list-style:none;padding:0 12px;font:600 16px/44px var(--song);cursor:pointer}\n#familyHall .estateBoard button{display:block;min-height:44px;margin:6px}\n#familyHall .pictureWall summary *{pointer-events:none!important}\n#familyHall .pictureWall .hanging[open]{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:12px}\n#familyHall .pictureWall .hanging[open] summary{max-width:218px;margin:auto}\n#familyHall .pictureWall .hanging[open] div{margin:0;border:0;font-size:16px}\n#familyHall>.courtyard .estateBoard summary{color:#ffe5aa!important;line-height:44px!important;min-height:44px}\n#familyHall .lifeRoom.artTown{background-image:url(./town327.webp);background-size:201% 201%;background-position:left top}\n#familyHall .artTown.theme1{background-position:right top}\n#familyHall .artTown.theme2{background-position:left bottom}\n#familyHall .artTown.theme3{background-position:right bottom}\n#familyHall .artTown button[data-place=callers]{width:35%;left:0}\n#familyHall .artTown button[data-place=laurels]{top:52%;height:35%;left:74%;align-items:center}\n#familyHall .artTown button[data-place=laurels] span{writing-mode:vertical-rl;color:#532511;background:none;box-shadow:none;border:none;font-size:5cqw}\n#familyHall .artTown button[data-cmd=trade]{top:42%;height:46%;left:1%;width:32%}\n#familyHall .artTown button[data-val=\"1\"]{left:34%}\n#familyHall .artTown button[data-val=\"2\"]{left:67%}\n#familyHall .outTown{max-width:600px;margin:auto}\n#familyHall .outTown :is(button,summary),#familyHall #baz .tradeGate{min-height:44px;scroll-margin-top:85px}\n#familyHall .outTown .familyPaper{scroll-margin-top:85px;border-block:3px double #ae8e56;padding:10px 12px;margin:12px auto;line-height:1.8}\n#familyHall .outTown .hr{padding:10px 0;border-bottom:1px solid #a98b5e77;text-align:left}\n#familyHall #baz .tradeGate{width:100%;font:600 17px var(--song);background:#503323;color:#ffe5ad;border:4px double #c9a565}\n#familyHall .outTown .familyPaper :is(small,h3,summary){color:#4c321f!important}\n#familyHall .outTown .familyPaper .hr button{flex:0 0 auto;min-width:76px}\n#familyHall .outTown .familyPaper .hr span{overflow-wrap:anywhere}\n#familyHall .manorHall .legacy button,#familyHall #baz :is(.bazTabs button,td button){min-height:44px;min-width:44px}\n#familyHall .lifeRoom .hostSeat b{font-size:clamp(13px,3.9cqw,22px)}\n#app #weeklyFair{position:relative;isolation:isolate;display:grid;justify-items:start;width:100%;overflow:hidden;padding:10px 15px;gap:2px;border:1px solid #bc9b5c;box-shadow:inset 0 0 0 3px #fff1bf33;border-radius:6px;background:#183c37;color:#fff5da;font:15px/1.45 var(--serif);text-align:left;cursor:pointer}\n#app #weeklyFair:before{content:\"\";position:absolute;z-index:-2;width:75%;aspect-ratio:1;right:0;top:50%;transform:translateY(-48%);background:url(./town327.webp) left top/201% 201%}\n#app #weeklyFair[data-theme=\"1\"]:before{background-position:right top}\n#app #weeklyFair[data-theme=\"2\"]:before{background-position:left bottom}\n#app #weeklyFair:after{content:\"\";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#133530 25%,#17332fec 41%,#122b2944 66%,transparent)}\n#app #weeklyFair small{font:14px/1.5 var(--serif);color:#f5d798}\n#app #weeklyFair strong{font:600 23px/1.4 var(--serif);letter-spacing:.07em;color:#fff7de}\n#app #weeklyFair em{font:15px/1.4 var(--serif);letter-spacing:0;color:#ffe7ac}\n#app #weeklyFair b{position:absolute;right:10px;bottom:9px;padding:4px 9px;background:#782d20;color:#ffebbf;border:3px double #e2ba75;font:600 15px/1.5 var(--serif)}\n#familyHall .fairDesk{max-width:550px;margin:auto;background:linear-gradient(90deg,#dfc49a,#fff4de 6%,#f9e8c7 93%,#d1af76);color:#49321e;border:5px double #936738;padding:10px 12px;font:16px/1.7 var(--serif)}\n#familyHall .fairDesk :is(p,b,h3,strong){color:#503722;margin:8px 0}\n#familyHall .fairHead{background:#204c44;color:#ffe7ae;letter-spacing:.08em;padding:7px;margin-bottom:10px}\n#familyHall .poemChoices{display:grid;gap:7px;margin:10px auto}\n#familyHall .fairDesk :is(button,select){min-height:44px;margin:0;border:3px double #ac8852;background:#fff8e8;color:#59381b;font:16px var(--serif);border-radius:3px}\n#familyHall .fairDesk button:is(:hover,:focus-visible,[data-listen],[data-dress]){color:#ffedba;background:#22524b}\n#familyHall .review329{border-top:1px solid #ae9058;margin-top:10px;text-align:left}\n#familyHall .mirror329{position:relative;width:min(70%,230px);aspect-ratio:1;margin:auto;background:radial-gradient(#fff6db,#c09b64);border:6px double #865727;border-radius:50% 50% 6% 6%;overflow:hidden}\n#familyHall .mirror329>:first-child{width:100%!important;height:100%!important}\n#familyHall .mirror329 span{position:absolute;width:16%;top:12%;left:61%;filter:drop-shadow(0 1px 2px #472e20)}\n#familyHall .mirror329 .gem329{width:13%;top:80%;left:44%}\n#app .stack :is(#weeklyFair,.festivalGate){box-sizing:border-box;width:100%;height:104px;min-height:104px;display:grid;align-content:center;justify-items:start;gap:2px;padding:10px 15px;border:1px solid #bc9b5c;border-radius:6px;margin:0;position:relative;overflow:hidden;isolation:isolate;font:15px/1.45 var(--serif);text-align:left;box-shadow:inset 0 0 0 3px #fff1bf33}\n#app .stack #weeklyFair{margin-top:16px}\n#app .stack .festivalGate .inkBand{position:absolute;inset:50% 0 auto auto;width:75%;height:auto;aspect-ratio:1;transform:translateY(-48%);object-fit:cover}\n#app .stack .festivalGate:after{background:linear-gradient(90deg,#5b2731 25%,#652730ed 42%,#53212c33 75%)}\n#app .stack .festivalGate img{position:absolute;right:14%;top:12%}\n#app .stack .festivalGate small{font:14px/1.5 var(--serif);color:#f5d798}\n#app .stack .festivalGate strong{font:600 23px/1.4 var(--serif);letter-spacing:.07em;color:#fff7de}\n#app .stack .festivalGate b{position:absolute;right:10px;bottom:9px;padding:4px 9px;background:#782d20;color:#ffebbf;border:3px double #e2ba75;font:600 15px/1.5 var(--serif)}\n#familyHall .lifeRoom.audience{background-size:200% 100%}\n#familyHall .audience svg.couplet{position:absolute;top:21.8%;height:24.8%;width:6%;right:20.9%;fill:#45200c;font-family:var(--song);font-style:normal;font-weight:600;letter-spacing:0}\n#familyHall .audience svg.couplet+.couplet{right:auto;left:21.5%}\n#familyHall .lifeRoom .hallName{inset:5.8% 28% auto;text-align:center;white-space:nowrap}\n#familyHall .audience button:is([data-place=badge],[data-place=family]){width:20%;top:34%;height:24%}\n#familyHall .audience button[data-place=family]{left:80%}\n#familyHall .audience button:is([data-place=badge],[data-place=family]) span{font-size:4cqw;padding:2px 3px}\n#familyHall>.courtyard .estateMap[data-plan]{width:min(110cqw,max(100cqw,66.67cqh));--diam:clamp(40px,11vw,48px)}\n#familyHall .estateMap .school330{position:absolute;pointer-events:none;left:var(--sx);top:var(--sy);transform:translate(-50%,-58%);width:29%;height:13%;background:url(./studies330.webp) left top/201% 201%;filter:drop-shadow(1px 4px 2px #3c231762)}\n#familyHall .estateMap[data-plan=\"1\"] .school330{background-position:100% 0}\n#familyHall .estateMap[data-plan=\"2\"] .school330{background-position:0 100%}\n#familyHall .estateMap[data-plan=\"3\"] .school330{background-position:100% 100%}\n#familyHall>.courtyard .estateMap[data-plan] [data-spot]{width:23%;height:14%;min-height:44px}\n#familyHall>.courtyard .estateMap[data-plan] [data-spot=\"6\"]{--x:var(--sx);--y:var(--sy);height:16%;width:26%}\n#familyHall>.courtyard .estateMap[data-plan] button.roomFaces{display:flex;align-items:center;justify-content:center;position:absolute;left:var(--nx);top:var(--ny);width:max-content;height:auto;transform:translate(-50%,-50%);padding:0;margin:0;gap:2px;background:none;border:none;box-shadow:none;z-index:3}\n#familyHall>.courtyard .estateMap[data-plan] button.studyPin{left:var(--px);top:var(--py)}\n#familyHall canvas[data-face]{display:block;width:var(--diam,46px);height:var(--diam,46px);box-sizing:border-box;border:2px solid #ffedb6;border-radius:50%;box-shadow:0 0 0 1px #754728,0 2px 4px #39211199;background:#f6ddb1}\n#familyHall .roomFaces b{position:absolute;right:-8px;bottom:-7px;background:#713026;color:#fff5c9;border-radius:14px;padding:0 5px;border:1px solid #dfb673;font:14px/20px var(--serif)}\n#familyHall dialog.roll330{position:fixed;inset:0;margin:auto;width:min(84vw,360px);max-height:75dvh;background:#fff1d2;color:#513418;border:5px double #996d32;font:17px/1.6 var(--serif);text-align:center}\n#familyHall .roll330::backdrop{background:#1d150c88}\n#familyHall .roll330 p{display:flex;align-items:center;gap:16px;border-bottom:1px solid #97683766;padding-bottom:8px;color:#513418}\n#familyHall .roll330 button{min-height:44px;background:#254c43;color:#fff4c9}\n@media(orientation:landscape){\n #familyHall>.courtyard .estateMap[data-plan]{width:100cqw;--diam:clamp(44px,4.2vw,56px)}\n #familyHall .estateMap .school330{width:17%;height:24%}\n #familyHall .estateMap[data-plan=\"3\"] .school330{width:14%;height:22%}\n #familyHall>.courtyard .estateMap[data-plan] [data-spot]{height:20%;width:14%}\n #familyHall>.courtyard .estateMap[data-plan] [data-spot=\"6\"]{width:15%;height:26%}\n}\n@media(orientation:portrait){\n #familyHall>.courtyard .estateMap[data-plan] [data-spot=\"3\"] .manorPlaque{font-size:clamp(13px,3.6vw,17px);padding-inline:.48em}\n}\n#familyHall .trial330{padding:0 0 14px;container-type:inline-size;box-shadow:0 6px 14px #36210d30}\n#familyHall .trial330 .fairHead{margin:0;background:linear-gradient(90deg,#132e29,#2e574c,#132e29);border-bottom:3px double #cfaf71;color:#fff2c7;font-size:clamp(14px,4.3cqw,19px)}\n#familyHall .trial330 .fairStage{overflow:hidden;aspect-ratio:1.32;background-size:201% auto;background-position:left 3%;box-shadow:none}\n#familyHall .trial330 .theme1{background-position:right 4%;aspect-ratio:1.52}\n#familyHall .roundSeal{position:absolute;right:4%;bottom:0;width:21%;height:29%;display:grid;place-items:center;font:600 4cqw/1.4 var(--serif);color:#582a15;padding:0 2%;letter-spacing:.08em;background:linear-gradient(90deg,#ddae69,#ffe2a4,#e5b36c);border:3px double #905022}\n#familyHall .theme1 .roundSeal{width:auto;right:3%;height:auto;bottom:4%;padding:5px 12px}\n#familyHall .wineBoat{position:absolute;width:12%;left:46%;top:83%;filter:drop-shadow(0 3px 1px #30201a80);animation:stream330 4s ease-out both}\n@keyframes stream330{0%{transform:translate(65%,-590%) scale(.36) rotate(-8deg)}35%{transform:translate(-80%,-412%) scale(.57) rotate(7deg)}65%{transform:translate(-120%,-226%) scale(.73) rotate(-4deg)}84%{transform:translate(-54%,-90%) scale(.9) rotate(5deg)}100%{transform:translate(0,0)}}\n#familyHall .versePaper{position:relative;width:94%;margin:-6px auto 0;padding:12px 8px;background:linear-gradient(90deg,#c09259,#f9eacb 9%,#fff7e8 50%,#f9eacb 91%,#c09259);border-inline:6px ridge #79401e;box-shadow:0 3px 6px #4a1e1644}\n#familyHall .versePaper small,#familyHall .trial330 small{color:#754d2e}\n#familyHall .versePaper .verseLine{display:block;border:0;margin:0;text-align:center;color:#25463b;font:600 clamp(17px,5.6cqw,24px)/1.6 var(--song);letter-spacing:.1em}\n#familyHall .versePaper .verseLine:before,#familyHall .versePaper .verseLine:after{display:none}\n#familyHall .trial330 .poemChoices{display:flex;justify-content:space-evenly;flex-direction:row-reverse;padding:10px 4px 4px;margin:0}\n#familyHall .poemChoices button[data-line]{display:flex;align-items:center;gap:6px;padding:8px 0 16px;writing-mode:vertical-rl;white-space:nowrap;letter-spacing:.1em;min-width:44px;width:17%;border-radius:2px;clip-path:polygon(0 0,100% 0,100% 92%,50% 100%,0 92%);font:600 clamp(16px,4.9cqw,20px)/1.25 var(--song);background:linear-gradient(90deg,#dabb80,#fffbeb 15%,#fff4d9 85%,#dfbf84);border:3px double #916037;color:#314638}\n#familyHall .poemChoices [data-line] span{display:grid;place-items:center;border:1px solid currentColor;color:#923525;width:1.45em;height:1.45em}\n#familyHall .trial330 .poemChoices button[data-line]:is(:active,:focus-visible){box-shadow:inset 0 0 14px #bf6612;transform:translateY(-4px)}\n#familyHall .qinTable{position:relative;padding:10% 2% 13%;border-block:5px ridge #ad7040;background:repeating-linear-gradient(3deg,#bf764225 1px,transparent 3px,#3c130f24 5px),linear-gradient(#552c1c,#ad6836 50%,#66341d)}\n#familyHall .zither{position:relative;filter:drop-shadow(0 7px 4px #250b09b3)}\n#familyHall .zither>svg{display:block;width:100%}\n#familyHall .silkString.struck{stroke:#fff6a2;stroke-width:5;filter:drop-shadow(0 0 5px gold)}\n#familyHall .trial330 .zither button[data-string]{position:absolute;top:-22%;height:165%;width:18%;left:calc(5% + var(--key)*18%);border:0;opacity:1;padding:0;background:transparent;display:flex;align-items:end;justify-content:center}\n#familyHall .zither button span{display:grid;place-items:center;background:#421f15;color:#ffde99;border:3px double #e0b567;width:34px;height:34px;border-radius:50%;font-size:17px}\n#familyHall .zither button:before{content:\"\";position:absolute;top:calc(34% + var(--key)*4%);width:9px;height:9px;border-radius:50%;background:#fff2c0;box-shadow:0 0 0 2px #734e23}\n#familyHall .zither button.plucked :is(span),#familyHall .zither button.plucked:before{color:#54210f;background:#fff598;box-shadow:0 0 14px 5px #ffb32a}\n#familyHall .trial330 button:is([data-listen],[data-dress]){min-width:135px;border-radius:22px;padding:6px 20px}\n#familyHall .trial330 [data-listen][hidden]{display:none}\n#familyHall .trial330 .review329{padding:0 12px}\n#familyHall .fitting{position:relative;padding:12px 3% 5%;display:grid;grid-template-columns:71% 25%;gap:3% 4%;background:linear-gradient(#41141b4d,#30140c88),url(./town327.webp) left bottom/201% auto;border-bottom:6px ridge #9c5f35}\n#familyHall .fitting .silkValance{grid-column:1/-1;justify-self:center;line-height:1.6;background:#6e271e;color:#ffe1a3;padding:3px 18px;border:3px double #deb76d;letter-spacing:.14em}\n#familyHall .fitting .mirror329{width:99%;max-width:310px;border-color:#ddab5b;box-shadow:0 0 0 4px #66321c,0 6px 12px #24120e88;background:radial-gradient(#fff2d8,#cda66e)}\n#familyHall .hooks{display:grid;gap:5px}\n#familyHall .trial330 .hooks button,#familyHall .trial330 .choices330 button{position:relative;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:2px;border:3px double #ce9f61;background:linear-gradient(130deg,#672d1c,#341b19);color:#ffeac0;font-size:15px;line-height:1.35;padding:4px}\n#familyHall .hooks svg,#familyHall .choices330 svg,.clothSample{width:clamp(34px,11cqw,56px);height:clamp(34px,11cqw,56px);pointer-events:none;display:block}\n#familyHall .clothSample{overflow:hidden;border-radius:50%;background:#e8c991;position:relative}\n#familyHall .clothSample>*{position:absolute!important;bottom:-5%;left:-95%;width:290%!important;height:auto!important}\n#familyHall .choices330,.dressGuide{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:0 3%;margin-bottom:12px}\n#familyHall .dressGuide{background:#622c20;color:#fff0c3;font-size:clamp(13px,4cqw,18px);padding-block:5px;margin:0}\n#familyHall .tray330 p{margin:5px auto;font-family:var(--song)}\n#familyHall .trial330 .choices330 button{background:#fff4db;color:#583623;font-size:16px}\n#familyHall .trial330 .choices330 button[aria-pressed=true],#familyHall .trial330 .hooks button[aria-pressed=true]{background:#214942;color:#ffe8ac;box-shadow:inset 0 0 0 2px #e4b965}\n#familyHall .trial330 .choices330 button[aria-pressed=true] small{color:#fff3d6!important}\n@media(prefers-reduced-motion:reduce){#familyHall .wineBoat{animation:none}}\n";
 const penName=f=>{const p=JSON.parse(f.profile);return p.surname+p.name}
 function dailyMark(daily,friend='',compact=false){
  if(!daily)return ''
  const total=daily.items.length
  const kinds={mail:'寄信',tea:'品茶',pat:'摸摸孩子',host:'好友摸我家'}
  const list=friend?'<div>'+Object.entries(kinds).map(([k,n])=>{
   const got=daily.items.some(x=>x.friend===friend&&x.kind===k)
   return '<span class="'+(got?'got':'')+'">'+n+' · '+(got?'已領':total>=5?'已滿':'未領')+'</span>'
  }).join('')+'</div>':''
  if(compact)return '<aside class="dailyMark brief">'+list+'</aside>'
  return '<aside class="dailyMark"><b>今日好友所得 '+total+'／5</b><span class="tally333" aria-hidden="true">'+Array.from({length:5},(_,i)=>i<total?'◆':'◇').join(' ')+'</span>'+list+'<small>'+(total>=5?'已達上限，仍可往來。':'每位好友每項每日首次加一點，合計上限五點。')+'臺灣零時重算。</small></aside>'
 }
 function lettersPage(w,inline=false){
  const f=w.feast
  const tea='<div class="teaTray">今日主辦 '+f.hosted+'／5　赴宴 '+f.attended+'／5<br><small>每日子時（臺灣時間零時）重算。赴宴後，賓主各得一份桂花糕。領回行囊後，請在當年享用。</small>'+(f.cakes?'<p>'+wbutton('領一份桂花糕 · 尚有 '+f.cakes+' 份','tea',f.invite,'main')+'</p>':'')+'</div>'
  return (inline?'':dailyMark(w.daily))+tea+wbutton('寫信','compose','','main')+(inline?'':wbutton('好友名冊','go','friends'))+box('近日往來',w.mail.map(x=>{
   const incoming=x.recipient===w.id,a=JSON.parse(x.profile)
   const reply=incoming&&w.friends.some(f=>f.player===x.sender)
   const date=new Date(x.stamp+28800000).toISOString().slice(5,16).replace('T',' ').replace('-','／')
   return '<article class="mailNote"><b class="'+(incoming&&x.stamp>f.seen?'unreadSeal':'')+'">'+esc((incoming?'來自':'寄給')+a.surname+a.name)+'</b> · '+esc(x.kind)+'<br><small>'+date+'</small><p>'+esc(x.detail)+'</p>'+
     (x.kind==='雅宴'?(x.attended?'已赴宴':x.stamp+86400000<=w.now?'已散席':reply?wbutton('赴宴','letter',x.sender+':赴宴:'+x.visitId):'待回帖'):'')+
     (reply?wbutton('回信','compose',x.sender):'')+'</article>'
  }).join('')||'還沒有書信。挑一位好友，寄去第一聲問候吧。')
 }
 function composeLetter(friends,selected='',daily,returnTo,service=null){
  const options=friends.map(f=>({id:f.player,name:penName(f),house:JSON.parse(f.profile).house}))
  const prompts=['問候近況','邀請喝茶','談談孩子','賀喜','遊歷見聞']
  const samples=['庭前花發，忽念故人。近來起居可安？','新茶初到，若得閒，盼君來坐。我備一碟桂花糕，與你慢慢說話。','昨日看孩子在院裡追蝴蝶，忽想起咱們小時候。你家孩子近來又學了什麼？','喜訊傳來，滿心歡喜。願府上好事成雙，歲歲安樂。','前日行至江邊，恰逢暮雨初歇。遠山如黛，真想與你同看。']
  const draftHtml=
   (!options.length?'<p>還沒有可以通信的好友。先互遞名帖，對方接受後便能通信。</p>'+wbutton('前往名帖','cot'):
   '<form class="mailDraft"><label>收信人<select required name="recipient"></select></label><label>起筆<select name="sample"><option value="">展箋寄語……</option>'+samples.map((x,i)=>'<option value="'+i+'">'+prompts[i]+'</option>').join('')+'</select></label><label>正文<textarea required rows="5" placeholder="見字如晤……"></textarea></label><small>最多 300 字。信末會署上你的家主雅名。</small><footer><button type="submit" class="main">寄出書信</button></footer></form>')
  if(service){
   service.innerHTML='<strong>展箋寄語</strong>'+draftHtml
   service.scrollTop=0
   service.scrollIntoView({block:'nearest'})
  }else frame('<section><h2>寫信</h2>'+wbutton('回到驛站','go','mail')+draftHtml+'</section>')
  if(returnTo&&!service)find('#hClose').onclick=()=>{if(!locking)returnTo()}
  const form=find('.mailDraft')
  if(!form)return
  const select=form.elements.recipient,body=form.querySelector('textarea')
  select.add(new Option('此信寄予誰？',''))
  for(const f of options)select.add(new Option(f.name+' · '+f.house,f.id))
  select.value=selected||(options.length===1?options[0].id:'')
  const tally=document.createElement('div')
  if(!service)form.before(tally)
  select.onchange=()=>{tally.innerHTML=dailyMark(daily,select.value)}
  select.onchange()
  let opening=''
  form.elements.sample.onchange=e=>{
   if(e.target.value==='')return
   const next=samples[+e.target.value]
   const rest=opening&&body.value.startsWith(opening)?body.value.slice(opening.length).replace(/^\n/,''):body.value
   const draft=next+(rest?'\n'+rest:'')
   if([...draft].length>300){e.target.value='';return warn(Error('添上這句問候後，信已超過三百字。請略作刪減。'))}
   opening=next;body.value=draft;e.target.value='';body.focus()
  }
  let previous='',nonce
  form.onsubmit=async e=>{
   e.preventDefault()
   const friend=options.find(x=>x.id===select.value),text=body.value.trim()
   if(locking||!friend||owner!==auth.id())return
   if(!text||[...text].length>300)return warn(Error('請填寫一至三百字的信件。'))
   locking=true
   const key=JSON.stringify([friend.id,text])
   if(previous!==key){nonce=crypto.randomUUID();previous=key}
   for(const el of form.elements)el.disabled=true
   try{
    const result=await getWorld('visit',{target:friend.id,kind:'書信',detail:text,nonce})
    if(!result.sent)throw Error('未收到寄信回執，請先查看驛站。')
    if(form.isConnected&&returnTo)return await returnTo('書信已寄給'+friend.name+'。')
    if(form.isConnected)frame('<section><h2>驛站</h2><div role="status" class="posted">書信已寄給'+esc(friend.name)+'。</div>'+dailyMark(result.daily,friend.id)+'<article class="mailNote"><p>'+esc(text)+'</p></article>'+wbutton('查看往來書信','go','mail')+'</section>')
   }catch(err){if(form.isConnected)warn(err)}
   finally{locking=false;for(const el of form.elements)el.disabled=false}
  }
 }
 const manorView=matchMedia('(orientation:landscape)')
 // The room order is canonical, even in a visiting household with no temple.
 const roomPositions=[[50,19],[19,30],[81,30],[17,52],[81,52],[69,86],[34,61]]
 const yardType=tier=>tier===0?0:tier<3?1:tier<6?2:3
 const yardPoints=[
  [[[50,36],[18,21],[82,21],[18,53],[83,46],[51,87],[64,62.6]],
   [[50,36],[18,21],[82,21],[18,53],[80,55],[51,87],[33,64]],
   [[50,36],[18,21],[82,21],[18,53],[80,55],[51,87],[33,64]],roomPositions],
  [[[50,38],[16,34],[84,34],[12,69],[80,67],[68,84],[64,58]],
   [[50,38],[16,34],[84,34],[12,69],[80,67],[72,84],[31,60]],
   [[50,38],[16,31],[84,31],[12,62],[85,59],[76,84],[30,56]],
   [[50,22],[26,34],[76,34],[23,57],[77,57],[64,86],[37,58]]]
 ]
 function layoutYard(map,style,wide){
  const positions=yardPoints[+wide][style]
  const [x,y]=positions[6]
  map.dataset.plan=style
  map.style.setProperty('--sx',x+'%')
  map.style.setProperty('--sy',y+'%')
  for(const button of map.querySelectorAll('[data-spot]')){
   const [a,b]=positions[button.dataset.spot]
   button.style.setProperty('left',a+'%','important')
   button.style.setProperty('top',b+'%','important')
  }
  // Pins sit above or alongside roofs, not on the doors.
  const [u,v]=positions[1]
  map.style.setProperty('--nx',(wide?u+3:u+6)+'%')
  map.style.setProperty('--ny',(wide?v-19:v-9)+'%')
  map.style.setProperty('--px',(style===0?(wide?x:x-17):wide?x:x+14)+'%')
  map.style.setProperty('--py',(style===0?(wide?y-22:y-13):wide?y-17:y-7)+'%')
 }
 function loadManor(){
  const map=find('.courtyard .estateMap')
  if(!map)return
  const tier=+map.dataset.tier, style=yardType(tier),wide=manorView.matches
  const url='./'+(style===3?'courtyard':'yard'+style)+(wide?'-wide':'')+'.webp'
  layoutYard(map,style,wide)
  const image=map.querySelector('img'),retry=find('#retryArt')
  map.style.visibility='hidden';retry.hidden=true
  image.onload=async()=>{
   try{await image.decode()}catch{}
   if(map.isConnected&&image.complete&&image.naturalWidth){map.style.visibility='visible';map.parentNode.removeAttribute('aria-busy')}
  }
  image.onerror=()=>{if(map.isConnected)retry.hidden=false}
  retry.onclick=loadManor
  image.src=url
 }
 manorView.addEventListener('change',loadManor)
 loadManor()
 // 房名隨拜訪身分變動，圖案跟房名走。
 const manorGlyphs={
  '正堂':'M2 10Q8 9 12 3Q16 9 22 10L19 12H5ZM12 2V4M6 13V20M18 13V20M3 21H21M10 20V15H14V20',
  '童房':'M3 12H21Q20 19 12 19Q4 19 3 12ZM6 12Q6 5 12 5V12M12 5L8 12M3 19Q12 24 21 19M17 4V8M15 6H19',
  '廟宇':'M15 2A9 9 0 1 0 22 12Q13 14 15 2ZM4 20C1 13 12 14 12 18C12 22 21 23 21 18C21 13 12 15 12 18Q9 23 4 20Z',
  '珍寶閣':'M2 9L7 4H17L22 9L12 21ZM2 9H22M7 4L9 9L12 21L15 9L17 4M9 9L12 4L15 9',
  '會友亭':'M4 11H17Q17 19 11 19H10Q4 19 4 11ZM17 12Q24 10 20 15L16 16M3 21H18M8 8C5 5 11 5 8 2M13 8C11 6 15 5 14 3',
  '書齋':'M2 5Q7 3 12 7Q17 3 22 5V19Q17 17 12 21Q7 17 2 19ZM12 7V21M5 9L9 10M15 10L19 9M5 13L9 14M15 14L19 13',
  '去市集':'M3 9L5 4H19L21 9Q19 14 15 10Q12 14 9 10Q5 14 3 9ZM5 12V20H19V12M10 20V15H14V20M2 21H22M9 10L10 4M15 10L14 4'
 }
 function plaque(name){
  const path=manorGlyphs[name]
  return '<span class="manorPlaque">'+(path?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg>':'')+esc(name)+'</span>'
 }
 function showManor(labels,back,tier=marks.filter(m=>m<=(state?.current||0)).length-1){
  if(!Number.isInteger(tier)||!levels[tier])tier=0
  frame('<section class="courtyard"><div class="estateMap" data-tier="'+tier+'" style="visibility:hidden;--wood:'+kinDyes[tier]+'"><img alt="" fetchpriority="high"><div class="school330" aria-hidden="true"></div>'+labels.map((name,i)=>{
   const [x,y]=roomPositions[i]
   return name?'<button data-spot="'+i+'" style="left:'+x+'%;top:'+y+'%">'+plaque(name)+'</button>':''
  }).join('')+'</div><button hidden id="retryArt">重新載入莊園</button></section>')
  if(back)find('#hClose').onclick=back
  loadManor()
 }
 function estate(){
  yardHome334=null
  showManor(['正堂','童房','廟宇','珍寶閣','會友亭','去市集','書齋']);yardChildren()
  postBoard();find('.courtyard').classList.add('myCourt');paintNotices();updateNotices()
  const go=[()=>view(true),()=>gardenPage('room'),()=>templeCourt(),()=>worldPage('treasure'),()=>pavilion(),()=>worldPage('market'),()=>gardenPage('school')]
  for(const b of d.querySelectorAll('[data-spot]')){
   b.disabled=+b.dataset.spot===4&&local()
   b.onclick=go[b.dataset.spot]
  }
 }
 css.textContent+=`
 #familyHall button.friendRow{position:relative;width:100%;margin:0 0 11px;min-height:88px;display:flex;align-items:center;gap:clamp(7px,2vw,14px);isolation:isolate;overflow:hidden;padding:11px 12px;border:1px solid var(--foil);background:var(--dye);text-align:left;color:#fff7de;container-type:inline-size}
 #familyHall .friendRow .inkBand{position:absolute;inset:0;height:100%;width:100%;margin:0;z-index:-2;pointer-events:none;opacity:.46;filter:grayscale(.74);mix-blend-mode:luminosity}
 #familyHall .friendRow:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(97deg,var(--dye) 4%,transparent 130%),linear-gradient(90deg,#0d101744 40%,transparent 80%)}
 #familyHall .friendRow b{font:20px/1.45 serif;letter-spacing:.07em;overflow-wrap:anywhere;color:#fff8e7;text-shadow:0 1px 4px #15111f77}
 #familyHall .friendRow small{display:block;letter-spacing:.15em;font:13px/1.5 serif}
 #familyHall .friendRow em{box-sizing:border-box;display:grid;place-content:center;border:1px solid var(--foil);color:#fff1ce;border-radius:50%;width:55px;height:55px;flex:none;text-align:center;font:15px/1.16 serif;background:var(--dye)}
 #familyHall .friendRow i{font:24px serif;color:#fff1ce}
 #familyHall .friendRow .lineage{width:clamp(44px,21cqw,87px);margin-left:auto;flex:none;color:var(--foil);pointer-events:none;filter:drop-shadow(0 1px 2px #18121e55)}
 #familyHall .friendRow.fine em{box-shadow:inset 0 0 0 3px var(--dye),inset 0 0 0 4px var(--foil)}
 #familyHall .friendRow.royal em{background:linear-gradient(145deg,#fffcde,var(--foil) 55%,#c28c4b);color:var(--dye);font-weight:bold}
 #familyHall .friendRow.royal:after{content:"";position:absolute;inset:4px;pointer-events:none;border:1px solid #ffe39973;border-radius:3px;background:radial-gradient(ellipse at 80% 100%,#ffc34b27,transparent 53%)}
 #familyHall .friendRow.royal .lineage{width:clamp(48px,24cqw,96px)}
 @container (max-width:225px){#familyHall .friendRow .lineage{display:none}#familyHall .friendRow i{margin-left:auto}}
 #familyHall .guestLinks{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
 #familyHall .guestLinks button{flex:auto;min-height:44px}
 `
 css.textContent+=`
 #familyHall>.courtyard .estateMap[data-tier] [data-spot]:not([data-spot="5"]) .manorPlaque{background:linear-gradient(130deg,#fff1,transparent),var(--wood);box-shadow:0 2px 6px #39241266,inset 0 0 0 2px var(--wood),inset 0 0 0 3px #ffe5a64d}
 #familyHall>.courtyard .estateMap[data-tier="0"] .manorPlaque{border-color:#d9bf94;border-radius:3px}
 @media(orientation:landscape){#familyHall>.courtyard .estateMap:is([data-tier="0"],[data-tier="1"],[data-tier="2"],[data-tier="3"],[data-tier="4"],[data-tier="5"]){width:100cqw}}
 `
 const kinDyes=['#424f4d','#675039','#355749','#254961','#443959','#732f35','#51294b','#192844']
 function kinArt(k){
  const petal=(n,path)=>Array.from({length:n},(_,j)=>'<path transform="rotate('+360*j/n+' 42 34)" d="'+path+'"/>').join('')
  const motifs=[
   '<path d="M7 48 27 28 36 37 52 19 77 48M18 48 31 36M4 53H65M31 58H77"/><circle cx="28" cy="19" r="5"/>',
   '<path d="M17 57Q50 47 60 12M26 52Q10 46 9 34Q25 40 26 52M36 45Q24 35 28 22Q40 35 36 45M47 35Q38 25 43 14Q52 24 47 35M50 30Q50 15 65 7Q65 23 50 30M43 40Q58 27 72 31Q61 43 43 40M32 49Q46 42 61 50Q45 56 32 49"/>',
   '<path d="M22 60 48 8M29 43l6 3M39 25l5 3M34 37 60 22M40 26 23 18M23 18Q11 19 6 35Q21 26 23 18M23 18Q22 32 31 37Q31 22 23 18M60 22Q52 29 56 50Q65 37 60 22M60 22Q64 37 80 39Q73 25 60 22"/>',
   '<path d="M42 52Q30 40 10 42V15Q30 12 42 24Q54 12 74 15V42Q54 40 42 52V24M6 20V47Q28 46 42 55Q56 46 78 47V20M17 21V34M23 22V32M29 23V36M56 23V35M62 21V32M68 21V34"/>',
   petal(5,'M42 30C23 24 29 7 42 11C55 7 61 24 42 30Z')+petal(10,'M42 31V21')+'<circle cx="42" cy="34" r="5"/>',
   '<path d="M5 41Q25 39 42 12Q59 39 79 41Q61 47 42 29Q23 47 5 41ZM18 45V53H66V45M10 57H74M42 5V13M28 42V52M56 42V52M36 53V42H48V53M29 15L42 5 55 15"/><circle cx="42" cy="22" r="2"/>',
   petal(8,'M42 29Q26 21 42 5Q58 21 42 29M42 25L42 14')+petal(8,'M42 31Q39 22 33 14Q44 18 42 31')+'<circle cx="42" cy="34" r="6"/>',
   petal(8,'M42 28Q32 19 42 8Q52 19 42 28L42 15M33 12L30 5 36 10')+petal(4,'M42 29Q42 16 28 20Q25 35 42 29Z')+'<circle cx="42" cy="34" r="7"/><circle cx="42" cy="34" r="26"/><path d="M3 34H15M69 34H81M42 30L46 34 42 38 38 34Z" fill="currentColor"/>'
  ]
  return '<svg aria-hidden="true" class="lineage" viewBox="0 0 84 68" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.35" fill="none">'+motifs[k]+'</svg>'
 }
 const kinArts=kinDyes.map((_,k)=>kinArt(k))
 function friendRow(f,i){
  const k=Number.isInteger(f.tier)&&levels[f.tier]?f.tier:0
  const label=levels[k],foil=['#cfccaf','#eac58d','#bfdfbd','#bddfee','#e2c7ec','#ffda94','#ffdda0','#ffe29c'][k]
  return '<button type="button" class="friendRow'+(k>=3?' fine':'')+(k>=6?' royal':'')+'" style="--dye:'+kinDyes[k]+';--foil:'+foil+'" data-soc="visit" data-num="'+i+'">'+game.banner(k%4*2)+'<em aria-label="門第 '+label+'"><span>'+label.slice(0,2)+(label.length>2?'<br>'+label.slice(2):'')+'</span></em><span><b>'+esc(f.name)+jewel(f.badge)+'</b><small>拜訪莊園</small></span>'+kinArts[k]+'<i aria-hidden="true">›</i></button>'
 }
 async function visitFriend(b,f,run){
  b.disabled=true
  try{
   const cabinet=await getWorld('cabinet',{target:f.id})
   if(run!==serial||!b.isConnected||!d.open)return
   const profile=JSON.parse(cabinet.profile),name=profile.surname+profile.name
   const back=()=>friendsPage('list')
   const current=()=>d.open&&serial===run&&owner===auth.id()
    function manage(){
    find('#unlinkFriend').onclick=async ev=>{
     const btn=ev.currentTarget
     if(!await window.fslConfirm('解除與'+name+'的好友關係？')||!btn.isConnected)return
     btn.disabled=true
     try{await api('nurseryRemove',{target:f.id});if(current())back()}catch(e){if(btn.isConnected){btn.disabled=false;warn(e)}}
    }
    }
   function room(title,html){
    frame('<section><button id="guestBack">‹ 回到莊園</button>'+(title==='正堂'?'':title==='珍寶閣'?curioBanner:'<h2>'+esc(name)+' · '+title+'</h2>')+html+'</section>',title==='正堂'?'正堂':profile.house)
    find('#guestBack').onclick=home;if(title==='珍寶閣')find('#guestBack').parentNode.classList.add('relicRoom')
    if(title==='正堂'){
     const place=find('#guestBack').parentNode
     place.classList.add('manorHall')
     bindAudience(place,true)
     find('#guestBack').parentNode.insertAdjacentHTML('beforeend','<details><summary>好友管理</summary><button id="unlinkFriend">解除好友關係</button></details>')
     manage()
    }
   }
   function home(){
    if(!current())return
   yardHome334=home
    const spots=['正堂','童房',null,'珍寶閣','會友亭',null,'書齋']
    showManor(spots,back,cabinet.tier??f.tier??0);yardChildren(f.id)
    for(const btn of d.querySelectorAll('[data-spot]'))btn.onclick=async()=>{
     const i=+btn.dataset.spot,title=spots[i]
     if(i===1)return seeBaby(btn,{...f,name,house:profile.house},run,home)
     if(i===0)return room(title,guestAudience(profile,cabinet))
     if(title==="珍寶閣")return room(title,displayCase(cabinet.relics))
     if(i===4)return pavilion({id:f.id,profile,honor:cabinet.honor,current,back:home})
     return gardenPage('school','',f.id,home)
    }
   }
   home()
   getWorld('visit',{target:f.id,kind:'拜訪'}).catch(()=>{})
  }catch(e){if(b.isConnected){b.disabled=false;warn(e)}}
 }
 async function friendsPage(page='list',query=''){
  yardHome334=null
  if(local())return
  const run=++serial
  frame('<section>正在翻閱名帖…</section>')
  try{
   const [r,dir]=await Promise.all([api('nurseryRead'),page==='cards'?api('nurseryDirectory',{query}):null])
   if(run!==serial||!d.open)return
   r.friends.sort((a,b)=>a.name.localeCompare(b.name,'zh-Hant')||a.id.localeCompare(b.id))
   const n=r.friends.filter(f=>f.status==='request').length
   const tabs=[['cards','名帖'],['list','好友'],['requests','邀請'+(n?' '+n:'')],['mail','來信']]
   const btn=(label,action,i)=>'<button data-soc="'+action+'" data-num="'+i+'">'+label+'</button>'
   const h=tabs.map(([k,v])=>'<button data-page="'+k+'" class="'+(page===k?'main':'')+'">'+v+'</button>').join('')
   let body=''
   if(dir){
    const a=dir.mine
    body=showOwner(state.profile)+'<label><input id="publishCard" type="checkbox" style="width:auto" '+(a.published?'checked':'')+'> 公開我的名帖</label><p><small>公開姓氏、雅名及堂名，讓其他家主搜尋或認識你。</small></p><label><input type="checkbox" style="width:auto" id="cardQuiet" '+(a.quiet?'checked':'')+'> 請勿打擾</label><p><small>暫時隱藏名帖，停收新邀請與書信，既有好友保留。</small></p>'+
     '<form class="hr" id="nameSearch"><input maxlength="24" placeholder="輸入雅名" aria-label="雅名" value="'+esc(query)+'"><button>搜尋</button></form><h3>'+(query?'搜尋結果':'也許投緣')+'</h3>'+
     (dir.rows.map((x,i)=>'<p class="hr"><span>'+esc(x.surname+x.name)+'<br><small>'+esc(x.house)+'</small></span>'+btn('加好友','invite',i)+'</p>').join('')||'<p>暫無符合的公開名帖。</p>')+btn(query?'回到推薦':'換一批','shuffle',0)
   }else{
    body=r.friends.map((f,i)=>{
     if((page==='list')!==(f.status==='friend'))return ''
     if(page==='list')return friendRow(f,i)+dailyMark(r.daily,f.id,true)
     return '<p class="hr"><span>'+esc(f.name)+'</span><span>'+(f.status==='sent'?'待回覆 '+btn('撤回','remove',i):btn('接受','accept',i)+btn('婉拒','remove',i))+'</span></p>'
    }).join('')||'<p>尚無'+(page==='list'?'好友':'邀請')+'。</p>'
    if(page==='list'&&!r.friends.some(f=>f.status==='friend'))body+=btn('前往名帖結交好友','shuffle',0)
   }
   frame('<section><h2>好友往來</h2><div class="socNav">'+h+'</div>'+(page==='list'?dailyMark(r.daily):'')+body+'<footer><button id="hReturn">回莊園</button></footer></section>')
   notices.requests=n;paintNotices();updateNotices()
   find('#hReturn').onclick=()=>pavilion()
   for(const b of d.querySelectorAll('[data-page]'))b.onclick=()=>b.dataset.page==='mail'?worldPage('mail'):friendsPage(b.dataset.page)
   async function sendAction(op,args,next){
    if(locking)return
    locking=true
    try{await api(op,args);if(run===serial&&d.open)await friendsPage(next,query)}
    catch(e){if(run===serial){warn(e);}}
    finally{locking=false}
   }
   if(dir){
    find('#nameSearch').onsubmit=e=>{e.preventDefault();friendsPage('cards',e.target.querySelector('input').value.trim())}
    const pub=find('#publishCard'),quiet=find('#cardQuiet')
    pub.onchange=quiet.onchange=()=>{pub.disabled=quiet.disabled=true;sendAction('nurseryCard',{publish:pub.checked,quiet:quiet.checked},'cards').then(()=>{if(pub.isConnected){pub.disabled=quiet.disabled=false;pub.checked=!!dir.mine.published;quiet.checked=!!dir.mine.quiet}})}
   }
   for(const b of d.querySelectorAll('[data-soc]'))b.onclick=async()=>{
    if(locking)return
    const {soc,num}=b.dataset,f=r.friends[num]
    if(soc==='shuffle')return friendsPage('cards')
    if(soc==='visit')return visitFriend(b,f,run)
    if(soc==='remove'&&f.status==='friend'&&!await window.fslConfirm('解除與'+f.name+'的好友關係？'))return
    b.disabled=true
    await sendAction({invite:'nurseryInvite',accept:'nurseryAccept',remove:'nurseryRemove'}[soc],{target:soc==='invite'?dir.rows[num].player:f.id},soc==='invite'?'requests':page)
    if(b.isConnected)b.disabled=false
   }
  }catch(e){if(run===serial&&d.open)warn(e)}
 }
 document.addEventListener('click',async e=>{
  if(!e.target.closest('#playerFriends')||!auth.id()||d.open)return
  await openHall()
  if(d.open&&state?.profile)friendsPage()
 })
 window.addEventListener('fslIdentity',()=>{const b=document.getElementById('playerFriends');if(b)b.disabled=!auth.id()})
 window.stoneVisit=({profile:p,badge,relics,medals,tier=0})=>{
  const layer=document.getElementById("layer");if(layer){layer.style.display="none";d.addEventListener("close",()=>layer.style.removeProperty("display"),{once:true})}
  enterHall()
  const back='<button id="returnStone">‹ 回塵世銘碑</button>'
  function paint(content,title){
   frame('<section class=stone333>'+back+content+'</section>',title)
   find('#returnStone').onclick=()=>d.close()
  }
  function home(){
   yardHome334=home
   showManor(['正堂',null,null,'珍寶閣'],null,tier)
   find('[data-spot="0"]').onclick=()=>{
    const honor=badge?{badge}:null
    room('正堂',hostPanel(p,honor,true,true)+'<details class="guestCard"><summary>家主名帖</summary>'+showOwner(p,honor)+'</details>')
    const hall=find('.stone333');hall.classList.add('manorHall');bindAudience(hall,true)
   }
   find('[data-spot="3"]').onclick=()=>room('珍寶閣',displayCase(relics))
  }
  function room(title,body){
   paint((title==='珍寶閣'?curioBanner:'')+body+'<button id="stoneCourt">回到庭院</button>',title)
   if(title==='珍寶閣')find('.stone333').classList.add('relicRoom')
   find('#stoneCourt').onclick=home
  }
  home()
 }
 function babyArt(a,visit=false){
  if(!a)return visit?'<p>好友宅中此刻沒有稚兒在童房，改日再來探望吧。</p>':'<p>尚未選定迎客的孩子。若家中有未滿三歲的稚兒，可在下方挑選一位。</p>'
  return '<div class="hRoom" style="display:grid;align-items:end;justify-items:center;aspect-ratio:1.6;border:4px double #b69c63;overflow:hidden;border-radius:7px"><canvas width="300" height="265" style="width:50%;pointer-events:none"></canvas></div>'+(visit?'<p style="text-align:center">'+esc(a.name)+' · '+(a.age?a.age+' 歲':'0 歲 · 襁褓')+'</p>':'')
 }
 let stopMotion=()=>{}
 const nurserySheets=new Map()
 function sheet334(name,version=334){
  if(!nurserySheets.has(name)){
   const img=new Image()
   img.src='./'+name+version+'.webp'
   nurserySheets.set(name,img)
  }
  return nurserySheets.get(name)
 }
 const toys334={bowl:[9,1073,237,176],spoon:[264,1111,239,91],ball:[541,1058,196,197],drum:[776,1064,239,186],book:[2,1309,251,196],leaf:[265,1308,235,198],strings:[511,1329,258,153],lamp:[823,1286,155,246],bundle:[769,1,254,254],feather:[257,514,254,258]}
 function playObject(id,c){
  if(id==='milk'||id==='peek'){
   const x=id==='milk'?320:0,y=c.g==='f'?320:0
   return '<svg aria-hidden="true" viewBox="'+x+' '+y+' 320 320" overflow="hidden"><image href="./'+id+'335.webp" width="960" height="640"/></svg>'
  }
  const box=[...(toys334[id]||toys334.book)]
  if(c.g==='f'&&id==='bundle')box[1]+=256
  if(c.g==='f'&&id==='feather')box[1]+=268
  return '<svg aria-hidden="true" viewBox="'+box.join(' ')+'" overflow="hidden"><image href="./baby334.webp" width="1024" height="1536"/></svg>'
 }
 function animate(a){
  stopMotion()
  if(!a)return
  const room=find('.hRoom'),cv=room.querySelector('canvas'),r=a.room,baby=a.age<3
  room.style.backgroundImage=window.cotArt[r===9?1:0]
  room.style.backgroundPosition=r===9?'center':(r%3*50)+'% '+Math.floor(r/3)*50+'%'
  room.style.backgroundSize=r===9?'cover':'304% 304%'
  cv.width=920;cv.height=600;cv.style.width='78%'
  const g=cv.getContext('2d'),art=window.childArt[baby?'babies':'kids'],still=matchMedia('(prefers-reduced-motion:reduce)').matches
  g.scale(2,2);g.imageSmoothingQuality='high'
  const care=sheet334('baby'),poses=baby?care:sheet334('kids'),lessons=baby?care:sheet334('study')
  const peek=baby&&sheet334('peek',335),milk=a.age===0&&sheet334('milk',335)
  const sex=a.row===5?1:0,row=(a.age<5?0:a.age<11?2:4)+(a.g==='m'?1:0)
  const size=baby?211+a.age*9:192+Math.min(14,a.age-3)*5
  let action='',start=0,last=-100,raf,stopped=false
  stopMotion=()=>{stopped=true;cancelAnimationFrame(raf)}
  function draw(img,[x,y,w,h],cx,bottom,width,height=width*h/w,turn=0){
   g.save();g.translate(cx,bottom-height/2);g.rotate(turn)
   g.drawImage(img,x,y,w,h,-width/2,-height/2,width,height);g.restore()
  }
  function pose(img,i,j,x,y,width,h=width,turn=0){
   const edge=img===care?[0,256,512,780,1039]:img===poses?[0,263,517,773,1025,1278,1536]:[0,256,515,771,1028,1284,1536]
   draw(img,[256*j+1,edge[i]+1,254,edge[i+1]-edge[i]-2],x,y,width,h,turn)
  }
  const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
  function idle(t){
   const breath=2*Math.sin(t*3)
   if(baby&&a.age===0){g.save();g.translate(230,270);g.scale(.9,.9);g.translate(-cv.width/2,-cv.height);window.fslCrawl(g,art,a.row,t);g.restore();return}
   if(baby)return draw(art,[544,sex?1279:258,204,256],230,277,size*.8,size+breath)
   const ys=[0,234,469,680,893,1082,1254],h=ys[row+1]-ys[row]
   draw(art,[a.g==='m'?438:647,ys[row],208,h],230,275,208*size/h,size+breath)
  }
  function act(k,t){
   const s=Math.sin(6*t),beat=.5-.5*Math.cos(10*t),y=276+2*s
   if(k==='ball'||!baby&&k==='wu'&&a.age<5){
    const reach=ease((t-.25)/1.15)*ease((3-t)/1.4),x=418-122*reach
    if(baby&&reach<.38)draw(art,[263,sex?1279:258,281,256],186,278,size*1.1,size)
    else pose(poses,baby?2+sex:row,baby?0:1,185+13*reach,y,size,size,.04*reach)
    draw(care,toys334.ball,x,279-(baby?0:75*Math.abs(Math.sin(4*t))),66,66,(x-296)/33)
   }else if(k==='art'&&a.age<5){
    pose(poses,baby?2+sex:row,beat>.55?3:2,226,277,size,size+6-10*beat,.026*s)
   }else if(baby){
    if(k==='feed'&&milk){
     const frame=t<.68?0:t<2.3?1:2
     draw(milk,[320*frame,320*sex,320,320],230,282,240,238+2*Math.sin(t*9),-.025*s)
    }else if(k==='feed'){
     const p=ease((t-.22)/.95)*ease((2.32-t)/.95),cx=192
     if(t<.8||t>1.67&&t<2.16)draw(care,[0,sex*256,179,256],cx-size*38.5/256,y,179*size/256,size)
     else pose(care,sex,t<1.68?1:2,cx,y,size,size+3*s)
     draw(care,toys334.bowl,354,279,112)
     if(t<2.25)draw(care,toys334.spoon,365-122*p,y-52-(size*.45-52)*p-13*Math.sin(p*Math.PI),110,42,-.18*p)
    }else if(k==='mind'){
     if(t<.76)pose(care,sex,2,230,277,size,size-13*ease(t/.76))
     else draw(art,[748,sex?1279:258,276,256],230,280,246,220+4*Math.sin(t*4))
     draw(care,toys334.lamp,387,260,58)
    }else if(k==='pat'){
     pose(care,sex+2,1,230,279,size,size-6*beat,.026*s)
    }else if(k==='med'){
     pose(care,sex,t<1?1:2,210,y,size,size+3*s)
     draw(care,toys334.leaf,316-64*ease(t),211-22*ease(t)+3*s,76,63,-.32)
    }else if(k==='wit'){
     const frame=t<.28?1:t<1.23?0:t<1.6?1:2
     const laugh=frame===2?Math.abs(Math.sin((t-1.6)*10)):0
     draw(peek,[320*frame,320*sex,320,320],230,275,size,size+7*laugh,.025*s)
    }else{
     const walk=k==='wu',lift=ease(t/.8)*ease((3.2-t)/.7)
     pose(care,sex,3,walk?158+146*ease(t/3):230+10*s,walk?292-13*beat:298-34*lift,size+21,size+21,.06*s)
    }
   }else if(k==='wu'||k==='art'){
    const sword=k==='wu',stroke=sword?ease((s+.25)*1.6):beat
    pose(poses,row,(sword?0:2)+(stroke>.55?1:0),sword?204+42*stroke:230,275,size,size-6*stroke,.03*s)
   }else{
    const little=a.age<5,up=Math.cos(t*4)<-.25
    if(little&&(k==='mind'||k==='tal'))pose(up?lessons:poses,row,up?3:0,230,y,size,size,.025*s)
    else pose(lessons,row,k==='med'?(little?2:3):k==='wit'&&!little?2:+up,230,y,size,size-4*beat,.03*s)
   }
  }
  function paint(now){
   if(stopped||!cv.isConnected||!d.open)return
   const extra=action==='wit'?peek:action==='feed'?milk:null
   const sheets=extra?[extra]:[care,poses,lessons]
   const ready=sheets.every(i=>i.naturalWidth)
   if(!still||action||!art.naturalWidth)raf=requestAnimationFrame(paint)
   if(!art.naturalWidth||now-last<32)return
   last=now
   if(action&&!start&&ready)start=now
   const t=(now-start)/1000
   if(action&&(start&&t>=3.2||!ready&&sheets.some(i=>i.complete&&!i.naturalWidth)))action=''
   g.clearRect(0,0,460,300)
   const alpha=action&&start?(still?1:ease(t/.16)*ease((3.2-t)/.22)):0
   if(alpha<1){g.globalAlpha=1-alpha;idle(still ? .5 : now/1000)}
   if(alpha){g.globalAlpha=alpha;act(action,still?1.24:t)}
   g.globalAlpha=1
  }
  raf=requestAnimationFrame(paint)
  return (name='pat')=>{
   if(stopped)return
   cancelAnimationFrame(raf);action=name;start=0;last=-100;raf=requestAnimationFrame(paint)
  }
 }

 async function seeBaby(b,f,run,back){
    const target=f.id
    try{
     b.disabled=true
     const v=await api("nurseryVisit",{target})
     if(!b.isConnected||run!==serial)return
     frame('<section><h2>'+esc(f.name)+'的童房</h2>'+babyArt(v.child,true)+'<div id="visitTally">'+dailyMark(v.daily,target)+'</div><footer><button id="hReturn">回到莊園</button>'+(v.child?'<button class="main" id="hPat" '+(v.done?'disabled':'')+'>'+(v.done?'今日已摸過':'摸摸頭')+'</button>':'')+'</footer></section>',f.house)
     find("#hReturn").onclick=back
     const react=animate(v.child)
     if(react)find('#hPat').onclick=async e=>{
      const t=e.target;t.disabled=true
      try{
       const r=await api('nurseryPat',{target,childKey:v.child.key,day:v.daily?.day})
       if(!t.isConnected)return
       react();t.textContent='孩子笑了！'
       find('#visitTally').innerHTML=dailyMark(r.daily,target)
      }catch(err){if(t.isConnected){t.disabled=false;warn(err)}}
     }
    }catch(e){if(b.isConnected){b.disabled=false;warn(e)}}
   }
 function festival(pairs){
  if(!pairs?.length)return ''
  return '<section>'+pairs.map(x=>'<p>一線成雙 · 第 '+x.pos+' 組　'+(x.paid?'十連券已領':('<button data-coupon="'+x.pos+'">收下十連券</button>'))+'</p>').join('')+'</section>'
 }
 function announcement(b){
  const a=document.createElement('button')
  a.type='button';a.className='familyRoll festivalGate'
  a.innerHTML='<img src="./thread.png" alt=""><small>限時聯姻</small><strong>一線成雙</strong><span>首十組聯姻</span><b>查看公告 ›</b>'
  a.onclick=game.events
  b.before(a)
  checkPairSlots()
 }
 // A fresh cover, a closed overlay and a foregrounded tab all use the same public count.
 let pairTimer
 function checkPairSlots(){
  clearTimeout(pairTimer)
  const card=document.querySelector('.lakeNews .festivalGate')
  if(!card||document.hidden)return
  pairTimer=setTimeout(async()=>{
   if(!card.isConnected||document.hidden)return
   try{
    const r=await api('festivalCount')
    if(card.isConnected&&r.count>=10)card.remove()
   }catch{} // Keep the last known state if the request fails.
  },90)
 }
 for(const event of ['pageshow','focus'])window.addEventListener(event,checkPairSlots)
 document.addEventListener('visibilitychange',checkPairSlots)
 document.addEventListener('close',checkPairSlots,true)
 const coverOverlay=document.getElementById('layer')
 if(coverOverlay)new MutationObserver(()=>{
  if(!coverOverlay.childElementCount)checkPairSlots()
 }).observe(coverOverlay,{childList:true})
 css.textContent+=`
 .familyRoll.festivalGate{display:flex;align-items:center;gap:14px;padding-block:10px;min-height:77px}
 .familyRoll.festivalGate:after{background:linear-gradient(90deg,#582333ed,#853b43bc 55%,#5b233422)}
 .festivalGate img{filter:drop-shadow(0 2px 3px #200c18a6)}
 `
 css.textContent+=`
 #familyHall:has(#baz){background:#efe4ce;isolation:isolate}
 #familyHall #baz{padding-top:14px;min-height:80dvh}
 #familyHall #baz .bazScene{position:fixed;inset:0;height:100dvh;z-index:-1;pointer-events:none;background-position:0 33.333%;background-size:400% 400%;opacity:.25;filter:saturate(.6)}
 #familyHall #baz .bazTop,#familyHall #baz .bazTabs{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
 #familyHall #baz .myLot{background:linear-gradient(99deg,#e1c58a45,#efe3c636);box-shadow:inset 3px 0 #ab7542}
 #familyHall #baz small.myStamp{display:block;width:max-content;margin:2px auto;color:#984736;border:1px solid #af6550;border-radius:3px;font:12px/1.4 var(--serif);padding:0 4px}
 #familyHall #baz .myLot [data-mkt^="deal"]{background:#80503c}
 #familyHall #baz .stock{padding:0;margin:0;background:none}
 #familyHall #baz .stock summary{font-weight:600;color:#25483e}
 #familyHall #baz .stockView svg,#familyHall #baz .stockView img{max-width:100%;height:auto}
 #familyHall #baz .stockView small{display:block;font-size:13px}
 #familyHall #baz table{box-shadow:0 4px 18px #4c35151c}
 #familyHall #baz .bazTop{padding:16px 8px;border-block:3px double #a98953;background:linear-gradient(90deg,#f8eed9aa,#fff9eada,#f8eed9aa)}
 #familyHall #baz .bazTop h2{margin:0;letter-spacing:.2em}
 #familyHall #baz button{background:#fffaeecc;min-height:40px;padding:6px 10px;font-size:15px}
 #familyHall #baz button.main,#familyHall #baz [data-mkt^="deal"]{background:#31554c;color:#fff8e6;flex:none}
 #familyHall #baz .bazTabs{margin:14px 0}
 #familyHall #baz .bazTabs button{flex:1;white-space:nowrap}
 #familyHall #baz table{background:#fffbf1d9;border-collapse:collapse;width:100%;table-layout:fixed;font:16px/1.6 var(--serif);border-block:3px double #a48a58}
 #familyHall #baz th,#familyHall #baz td{padding:11px 4px;text-align:center;overflow-wrap:anywhere;border-bottom:1px solid #b6955d55}
 #familyHall #baz th{background:#baa77730;font-weight:500;color:#75502f}
 #familyHall #baz td:first-child{text-align:left;padding-left:9px}
 #familyHall #baz td:nth-child(4){color:#873f27;font-weight:600}
 #familyHall #baz [role=status]:empty{display:none}
 #familyHall #baz details{margin:14px 0;padding:8px 6px;background:#fffaf09c}
 #familyHall #baz summary{cursor:pointer;color:#38574d}
 #familyHall #baz .bazMore{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
 #familyHall #baz td button{font-size:14px;padding:4px 6px;max-width:100%}
 @media(max-width:520px){#familyHall #baz{padding-inline:9px}#familyHall #baz table{font-size:14px}#familyHall #baz th,#familyHall #baz td{padding-inline:2px}#familyHall #baz .bazTabs button{padding:5px 7px;font-size:14px}}
 #familyHall .bazArt{width:86px;text-align:center;font-size:13px;color:#55422b}
 #familyHall .bazArt strong{display:none!important}
 #familyHall .bazArt svg{max-width:100%}
 #familyHall .bazSeal{display:inline-grid;width:60px;height:60px;place-items:center;background:#e5eadf;color:#365b50;border:4px double #8b967a;border-radius:50%;font-size:26px}
 #familyHall .bazBar{display:flex;gap:6px}#familyHall .bazBar button{white-space:nowrap}
 #familyHall .bazForm{max-width:600px;margin:12px auto;padding:16px;background:#fffaf0;border-block:3px double #bda67a}
 `
 let marketMode='sell',marketOffset=0,marketQuery=''
 css.textContent+=css.textContent.slice(css.textContent.lastIndexOf('#familyHall #baz{padding-top:14px')).replaceAll('#familyHall','.shopOnline')
 let resumeShop=null
 window.fslShopTabs=(box,scene=false)=>{
  if(!box||box.dataset.bound)return
  box.dataset.bound='1'
  const spot=box.querySelector('.shopOnline'),localPane=box.querySelector('.shopNow')
  const tabs=box.querySelectorAll('[data-shop-mode]')
  function select(on,again=false){
   if(locking&&!again||on&&!auth.id())return
   localPane.hidden=on;spot.hidden=!on
   tabs.forEach((b,i)=>b.setAttribute('aria-selected',String(i===Number(on))))
   if(!on){spot.replaceChildren();return}
   if(!auth.id()){spot.textContent='請在封面登入 Google 並建立莊園，即可在此與其他玩家買賣。';return}
   if(!again){marketMode='sell';marketOffset=0;marketQuery=''}
   marketPage(again?'已辦妥。':'',spot)
  }
  tabs.forEach((b,i)=>{b.disabled=!!i&&!auth.id();b.onclick=()=>select(!!i)})
  if(resumeShop===(scene?'scene':'place')){resumeShop=null;select(true,true)}
  else select(false,true)
 }
 css.textContent+=`
 .shopModes{display:flex;gap:6px;margin:12px 0;border-bottom:1px solid var(--line);padding:0 0 8px}
 .shopModes button{flex:1;color:var(--ink2);background:var(--paper);border:1px solid var(--line);font:inherit;letter-spacing:.12em;padding:8px 4px;min-height:44px;border-radius:5px}
 .shopModes button[aria-selected=true]{color:var(--paper);background:var(--ink);border-color:var(--ink)}
 .shopNow[hidden],.shopOnline[hidden]{display:none!important}
 .shopOnline{min-width:0;max-width:100%;overflow-wrap:anywhere}
 .shopOnline #baz{background:#f6efdf;color:#392d22;min-height:0;padding:8px;border-radius:7px;container-type:inline-size}
 .shopOnline #baz .bazScene,.shopOnline #baz .bazTop{display:none}
 .shopOnline button,.shopOnline input,.shopOnline select{font:inherit;color:#344c45;background:#fffaec;border:1px solid #b7a584;border-radius:5px;min-height:40px;min-width:0;max-width:100%;padding:5px}
 .shopOnline #baz :is(small,p,summary,td){color:#503f2b}
 .shopOnline #baz .bazTabs{margin:0 0 8px}
 .shopOnline #baz :is(input,select){width:100%}
 .shopOnline #baz button{font-size:14px;padding:5px}
 .shopOnline #baz footer{display:flex;justify-content:space-between}
 .shopOnline #baz .bazBar button{flex:none}
 .shopOnline #baz .bazMore{display:flex;gap:6px;flex-wrap:wrap}
 .shopOnline #baz .bazMore button{flex:auto}
 .shopOnline #baz h3{color:#244d44}
 @container(max-width:490px){.shopOnline #baz table{font-size:14px}.shopOnline #baz :is(td,th){padding:8px 1px}.shopOnline #baz td button{padding:4px 1px;font-size:13px}.shopOnline #baz .bazTabs button{white-space:normal}}
 `
 async function marketPage(note='',inline=null){
  const live=()=>inline?inline.isConnected&&!inline.hidden:d.open
  const draw=html=>{
   if(!inline)return frame(html)
   inline.innerHTML=html+'<div role="alert"></div>'
   for(const b of inline.querySelectorAll('[data-cmd]')){
    if(b.dataset.val==='market')b.onclick=()=>refresh()
    else b.remove()
   }
  }
  const lookup=sel=>(inline||d).querySelector(sel)
  const report=e=>{if(!inline)return warn(e);const hint=lookup('[role=alert]');if(hint)hint.textContent=e.message||'請稍後再試。'}
  const refresh=msg=>marketPage(msg,inline)

  const request=++requestNo
  tab='market'
  draw('<section><p>正在核對貨簿…</p></section>')
  try{
   await window.fslVault.flush()
   if(!live()||request!==requestNo)return
   const m=await getWorld('market',{opType:'list',side:marketMode,offset:marketOffset,query:marketQuery})
   if(!live()||request!==requestNo)return
   const occupied=side=>m.mine.filter(a=>a.side===side).length
   const waiting=m.mine.filter(a=>a.filled).length
   const modes={sell:'逛攤',buy:'求購帖',post:'上架',want:'求購',records:'成交簿',prices:'行情',mine:'我的貨單'+(waiting?' · '+waiting+' 待領':'')}
   const control=(op,label,off=false)=>'<button type="button" data-mkt="'+op+'" '+(off?'disabled':'')+'>'+label+'</button>'
   const art=name=>window.familyGame.exhibit(name)||'<span class="bazSeal">'+esc(name.replace(/^曬乾的/,'')[0])+'</span>'
   const date=t=>new Date(t+28800000).toISOString().slice(0,16).replace('T',' ')
   const trace=serial=>serial?control('trace'+serial,'流傳史'):''
   const quote=name=>{const v=m.stats.find(x=>x.name===name);return v?'近七日 '+v.avg+' 點／件 · '+v.n+' 筆':'近七日尚無成交'}
   const records=marketMode==='records'?(await getWorld('market',{opType:'records',offset:marketOffset})).records:[]
   if(!live()||request!==requestNo)return
   const sell=marketMode==='sell',posting=marketMode==='post',mine=marketMode==='mine'
   const ownIds=new Set(m.mine.map(a=>a.id))
   const active=m.mine.filter(a=>a.filled==null&&a.side===marketMode&&a.name.includes(marketQuery.trim()))
   const list=mine?m.mine:[...(marketOffset?[]:active),...m.listings.filter(a=>!ownIds.has(a.id))]
   const lot=(a,i)=>{
    const owned=ownIds.has(a.id),sale=a.side==='sell',item=JSON.parse(a.goods)
    const label=owned?(a.filled===-1?'領回':a.filled?sale?'領款':'領貨':sale?'下架':'撤單'):sale?'購買':'供貨'
    const person=mine?(sale?'掛售':'求購')+'<br><small>'+(a.filled===-1?'已到期':a.filled?'已成交':'待成交')+'</small>':owned?(inline?'自己':esc(state.profile.surname+state.profile.name))+'<small class="myStamp">我的</small>':esc(a.seller)
    return '<tr class="'+(owned?'myLot':'')+'"><td><details class="stock"><summary><span aria-hidden="true" class="goods333">'+(window.familyGame.curio?.(a.name)?.art||art(a.name))+'</span>'+esc(a.name)+'</summary><div class="stockView">'+art(a.name)+'<small>'+esc(a.brief||'')+'<br>'+quote(a.name)+(a.filled?'':'<br>到期 '+date(a.posted+604800000))+'</small></div></details>'+(item?.perish?' · 鮮':'')+trace(a.serial)+'</td><td>'+person+'</td><td><span class="mobile333">數量 </span>'+a.qty+'</td><td><span class="mobile333">'+(a.qty>1?'每件 '+(a.price*100%a.qty?'約 ':'')+Number((a.price/a.qty).toFixed(2))+(a.points===0?' 兩':' 點')+'<br>整單 ':'單價 ')+'</span>'+a.price+(a.points===0?' 兩':' 點')+'</td><td>'+control('deal'+i,label,!m.ready||!owned&&!!m.hold)+'</td></tr>'
   }
   const ledger=()=>'<table aria-label="市集貨單"><colgroup><col style="width:27%"><col style="width:21%"><col style="width:12%"><col style="width:21%"><col style="width:19%"></colgroup><thead><tr><th>貨品</th><th>'+(mine?'狀態':sell?'攤主':'求購人')+'</th><th>件數</th><th>一口價</th><th>交易</th></tr></thead><tbody>'+(list.map(lot).join('')||'<tr><td colspan="5">'+(mine?'尚無貨單。':marketQuery?'沒有符合的貨品。':sell?'目前無人擺攤。':'目前沒有求購帖。')+'</td></tr>')+'</tbody></table>'
   const form=posting||marketMode==='want'
   const choices=posting?m.lots:m.names.map(name=>({name,qty:1}))
   const select=(arr)=>'<select id="bazItem">'+arr.map((x,i)=>'<option value="'+i+'">'+esc(x.name)+(x.brief?' · '+esc(x.brief):'')+(x.until?'（'+date(x.until)+' 可轉售）':'')+'</option>').join('')+'</select>'
   const content=marketMode==='prices'?box('七日行情',empty('按實際成交總價除以總件數，未扣手續費。')+(m.stats.map(x=>'<p><b>'+esc(x.name)+'</b>　'+x.avg+' 點／件 · '+x.n+' 筆</p>').join('')||'尚無成交。')):
    marketMode==='records'?box('兩家往來',(records.slice(0,20).map(x=>'<article><small>'+date(x.stamp)+' · '+(x.bought?'買入':'賣出')+'</small><p>'+esc(x.sellerAlias)+' → '+esc(x.buyerAlias)+'<br>'+esc(x.name)+' × '+x.qty+' · '+x.price+(x.points?' 點':' 兩，賣方實收 '+(x.price-1)+' 兩')+'</p>'+trace(x.serial)+'</article>').join('')||'尚無成交。')+'<footer>'+(marketOffset?control('prev','上一頁'):'')+(records.length>20?control('next','下一頁'):'')+'</footer>'):
    form?(m.hold?'暫停交易核對中。':!m.ready?'本世尚未就緒。':occupied(posting?'sell':'buy')>=3?'三格已滿，請到「我的貨單」領回點數與貨物或撤單。':!choices.length?'尚無可掛售的奇珍或投生帖。':'<div class="bazForm"><label>選擇貨物'+select(choices)+'</label><div class="fields"><label>件數<input type="number" min="1" value="1" id="bazQty"></label><label>一口價（點）<input type="number" min="1" placeholder="至少 1" id="bazPrice"></label></div><div id="bazInfo"></div><p id="bazResult" aria-live="polite"></p>'+control('submitLot',posting?'寄存貨物並掛售':'寄存輪迴點並求購')+'</div>'):
    ledger()+(!mine&&(marketOffset||m.more)?'<footer>'+(marketOffset?control('prev','上一頁'):'')+(m.more?control('next','下一頁'):'')+'</footer>':'')
   const nav=k=>'<button data-mkt="'+k+'" class="'+(marketMode===k?'main':'')+'">'+modes[k]+'</button>'
   draw('<section id="baz"><div class="inkArt i0 bazScene" aria-hidden="true"></div><div class="bazTop">'+wbutton('‹ 庭院','back')+'<h2>全服市集</h2><span>輪迴點 '+m.money+' 點</span></div>'+
    (inline?'<small>輪迴點 '+m.money+' 點</small>':'')+wbutton('合夥商號','go','trade','tradeGate')+'<div class="bazTabs">'+nav('sell')+nav('buy')+nav('post')+nav('mine')+'</div>'+
    (m.hold?empty(esc(m.hold)+'，暫停交易核對一天。可撤單、領取及繼續遊戲。'):'')+
    (!m.ready?empty('目前僅可瀏覽，請先開局或完成當前事件。'):'')+
    '<p role="status">'+esc(note)+'</p>'+    (sell||marketMode==='buy'?'<div class="bazBar"><input id="bazQuery" aria-label="品名" placeholder="搜尋品名" maxlength="20" value="'+esc(marketQuery)+'">'+control('search','查找')+'</div>':'')+(marketMode==='buy'?nav('want'):'')+content+
    '<details><summary>行情與成交簿</summary><div class="bazMore">'+control('refresh','刷新')+nav('prices')+nav('records')+'</div>'+
    '</details>'+
    '<details><summary>交易須知</summary><p>市集只收未穿戴的奇珍與未使用的投生帖。以輪迴點交易，免手續費。掛售時交市集保管，成交或退回後請到我的貨單領取。舊單以銀兩結清。掛售與求購各三格，成交、到期後仍占格，領取才釋出。購得後 24 小時方可轉售。市集及流傳史僅展示成交時的家主雅名。掛單與待領款貨歸家主，換世仍在，可由當世領取。</p></details></section>')
   const amount=()=>Number(lookup('#bazPrice').value)
   const choice=()=>choices[+lookup('#bazItem').value]
   if(lookup('#bazItem')){
    const update=()=>{
     lookup('#bazInfo').innerHTML='<small>'+quote(choice().name)+'</small>'+trace(choice().serial)
     lookup('[data-mkt=submitLot]').disabled=!!choice().until
     lookup('#bazQty').max=choice().qty
     lookup('#bazResult').textContent=amount()>=1?'賣方實收 '+amount()+' 點，買方支付 '+amount()+' 點。':'請輸入一口價。'
    }
    lookup('#bazItem').onchange=lookup('#bazPrice').oninput=update;update()
   }
   if(lookup('#bazQuery'))lookup('#bazQuery').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();lookup('[data-mkt=search]').click()}}
   lookup('#baz').onclick=async e=>{
    const b=e.target.closest('[data-mkt]');if(!b||locking)return
    lookup('#baz').dispatchEvent(new Event('input'))
    const k=b.dataset.mkt
    if(k.startsWith('trace')){
     try{
      const serial=k.slice(5),r=await getWorld('market',{opType:'history',serial})
      if(!live()||requestNo!==request)return
      draw((inline?'':banner(state.profile))+'<section>'+control('return','返回市集')+box(esc(r.item.name)+' · 流傳史','<div class="bazArt">'+art(r.item.name)+'</div><small>藏品編號 '+esc(serial.slice(0,8))+'</small><p>'+date(r.item.registered)+' · '+esc(r.item.origin)+' 首次登錄於市集。</p>'+(r.history.map(h=>'<p>'+date(h.stamp)+'<br>'+esc(h.sellerAlias)+' 以 '+h.price+(h.points?' 點':' 兩')+'轉予 '+esc(h.buyerAlias)+'。</p>').join('')||'尚未易主。'))+'</section>')
      lookup('[data-mkt=return]').onclick=()=>refresh()
     }catch(err){if(live())report(err)}
     return
    }
    if(Object.hasOwn(modes,k)){marketMode=k;marketOffset=0;marketQuery='';return refresh()}
    if(k==='search'){marketQuery=lookup('#bazQuery').value;marketOffset=0;return refresh()}
    if(k==='refresh')return refresh()
    if(k==='prev'||k==='next'){marketOffset+=k==='prev'?-20:20;return refresh()}
    let payload,msg
    if(k==='submitLot'){
     const {name,index,qty:max}=choice(),price=amount(),qty=Number(lookup('#bazQty').value)
     if(!Number.isInteger(price)||price<1||price>99999999||!Number.isInteger(qty)||qty<1||qty>Math.min(max,9999))return lookup('#baz [role=status]').textContent='請核對件數與總價，總價至少 1 點，僅收整數。'
     payload={opType:'post',name,index,price,qty,side:posting?'sell':'buy'}
     msg=(choice().brief?choice().brief+'。':'')+(posting?'掛售':'求購')+name+' × '+qty+'，一口價 '+price+' 點。'+(posting?'先寄存貨物，成交實收 '+price+' 點。':'先寄存 '+price+' 點，依品名收貨。')
    }else{
     const a=list[+k.slice(4)]
     const owned=ownIds.has(a.id),opType=owned?a.filled>0?'claim':'cancel':'fill'
     payload={opType,target:a.id}
     msg=(a.brief?a.brief+'。':'')+b.textContent+' · '+a.name+' × '+a.qty+'，一口價 '+a.price+' 點。'
     if(a.points===0)msg=msg.replace(' 點。',' 兩。');
     if(!owned&&!sell){
      const options=m.lots.filter(l=>!l.until&&l.name===a.name&&l.qty>=a.qty).sort((x,y)=>x.value-y.value)
      if(!options.length)return lookup('#baz [role=status]').textContent='沒有單批足量的同名貨物。'
      payload.index=options[0].index
      if(options[0].brief)msg+='交出 '+options[0].brief+' 的投生帖。'
     }
    }
    // Embedded browsers may suppress window.confirm. Keep confirmation in the hall.
    const panel=document.createElement('div')
    panel.className='bazForm'
    panel.setAttribute('role','group')
    panel.innerHTML='<p></p><button type="button" class="main">確認辦理</button> <button type="button">返回修改</button>'
    panel.firstChild.textContent=msg
    const row=b.closest('tr');if(row){const r=document.createElement('tr');const cell=r.insertCell();cell.colSpan=5;cell.append(panel);row.after(r)}else b.after(panel);b.hidden=true
    const [yes,no]=panel.querySelectorAll('button')
    const reset=()=>{(panel.closest("tr")||panel).remove();b.hidden=false}
    const clear=()=>{reset();lookup('#baz')?.removeEventListener('input',clear)}
    lookup('#baz').addEventListener('input',clear)
    no.onclick=()=>{clear();b.focus()}
    yes.focus()
    yes.onclick=async()=>{
    if(locking||!panel.isConnected||requestNo!==request)return
    clear()
    locking=true;b.disabled=true
    try{
     if(inline)resumeShop=inline.closest('#layer')?'scene':'place'
     await window.fslVault.market({...payload,currency:'points'},m.rev)
     if(payload.opType==='post'){marketMode=payload.side;marketOffset=0;marketQuery=''}
     if(inline&&!live())return
     await refresh(payload.opType==='post'?'已上架，標有「我的」的是你的貨單。':'已辦妥。')
    }catch(err){report(err);lookup('[role=alert]')?.scrollIntoView({block:'nearest'})}
    finally{resumeShop=null;locking=false;b.disabled=false}
    }
   }
  }catch(e){if(live()&&request===requestNo){
   draw('<section><p>貨簿未能更新，請先核對「我的貨單」，避免重複送單。</p>'+wbutton('重新整理','go','market')+wbutton('回莊園','back')+'</section>')
   report(e)
  }}
 }
 // Render only the cabinet's sprites on transparent canvas. Keep the original atlas for the inventory.
 let curioPending=false
 const curioAtlas=new Image()
 function mountCurios(root){
  const icons=root.querySelectorAll('.curioMoon svg')
  if(!icons.length)return
  if(!curioAtlas.src)curioAtlas.src='./heir311.webp'
  curioAtlas.decode().then(()=>{
   for(const icon of icons){
    if(!icon.isConnected)continue
    const {x,y,width:w,height:h}=icon.viewBox.baseVal
    const cv=document.createElement('canvas')
    cv.width=w;cv.height=h
    const ctx=cv.getContext('2d')
    ctx.drawImage(curioAtlas,x,y,w,h,0,0,w,h)
    const pixels=ctx.getImageData(0,0,w,h),rgba=pixels.data
    // Flood from the edge through ivory paper only. Keep enclosed white glaze and highlights.
    const seen=new Uint8Array(w*h),queue=new Uint32Array(w*h)
    let end=0
    function visit(n){
     if(seen[n])return
     seen[n]=1
     const i=n*4
     const a=Math.min(1,Math.max(0,(Math.max(250-rgba[i],236-rgba[i+1],217-rgba[i+2])-8)/26))
     if(a===1)return
     if(a===0)queue[end++]=n
     rgba[i+3]*=a
     if(a>0&&a<1)for(let j=0;j<3;j++)rgba[i+j]=(rgba[i+j]-[250,236,217][j]*(1-a))/a
    }
    for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x)}
    for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
    for(let j=0;j<end;j++){
     const n=queue[j]
     if(n%w)visit(n-1)
     if(n%w<w-1)visit(n+1)
     if(n>=w)visit(n-w)
     if(n<w*(h-1))visit(n+w)
    }
    ctx.putImageData(pixels,0,0)
    icon.replaceWith(cv)
   }
  }).catch(()=>{}) // Original SVG remains available if the atlas cannot be decoded.
 }
 const shelf=rows=>'<div class="curioGrid">'+rows+'</div>'
 const showTreasure=(name,foot)=>{
  if(!curioPending){curioPending=true;queueMicrotask(()=>{curioPending=false;mountCurios(d)})}
  const h=window.familyGame.curio?.(name)
  if(!h)return window.familyGame.exhibit(name)?'<div>'+window.familyGame.exhibit(name)+foot+'</div>':''
  return '<div class="curioPiece" data-grade="'+esc(h.rank)+'"><button type="button" data-curio="'+esc(name)+'" aria-label="鑑賞'+esc(name)+'"><span class="curioMoon">'+h.art+'</span><small class="curioRank">'+esc(h.rank)+'</small><b>'+esc(name)+'</b></button><div class="curioFoot">'+foot+'</div></div>'
 }
 const curioBanner=`<div class="curioView">
 <svg viewBox="0 0 900 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs>
 <linearGradient id="cvMist" x2="0" y2="1"><stop stop-color="#c3d6cb"/><stop offset=".69" stop-color="#f9ecd2"/><stop offset="1" stop-color="#afc9bd"/></linearGradient>
 <linearGradient id="cvHill" x2="0" y2="1"><stop stop-color="#598579"/><stop offset="1" stop-color="#b0c9b7" stop-opacity=".1"/></linearGradient>
 <g id="cvPine" fill="#254f47"><path d="M0 0q6-38 0-70L-4 0M0-18l-17-14 17 10 18-21-17 26M0-42l-12-8 14 5"/><path d="M-23-51q4-6 11-5 5-9 13-4 13-8 18 3l8 3q-22 5-50 3M-38-31q6-10 13-7 6-9 16 1l9 5q-20 5-38 1M7-42q10-10 17-6 3-2 11 4l4 3q-22 4-32-1M-13-67q7-7 15-8 7 0 13 7l-13 2Z"/></g>
 <g id="cvBird"><path d="M0 0Q2-10 15 0Q21-7 29-4Q19-4 15 3Q7-5 0 0" fill="#3a625b"/></g>
 </defs>
 <path fill="url(#cvMist)" d="M0 0h900v220H0z"/>
 <circle cx="450" cy="101" r="84" fill="#fff7df" opacity=".85"/><circle cx="450" cy="101" r="78" fill="none" stroke="#ba985e" opacity=".54"/>
 <path fill="url(#cvHill)" opacity=".5" d="M0 36L79 5 146 62 181 51 248 109 277 90 344 137 405 152 544 140 604 89 634 98 699 36 725 44 775 9 900 71V181H0Z"/>
 <path fill="url(#cvHill)" d="M0 88Q90 24 168 99L190 88Q254 145 383 167H0M495 174Q583 160 643 128L671 136 781 57 844 96 900 33V180Z"/>
 <g fill="#fff6db" opacity=".85"><path d="M58 137l235-4-69 3 123 5-144-2zM530 147l227-7-74 5 118 1zM328 189l266-3-90 4zM490 204l248-7-103 5zM80 179l198-1-44 4z"/></g>
 <g fill="#305c54"><path d="M575 184q66-7 95-21t86 0l144-37v58M0 108q78 17 160 60 48 0 149 27H0"/>
 <use href="#cvPine" transform="translate(165 179) scale(1.23)"/><use href="#cvPine" transform="translate(227 188) scale(.65)"/><use href="#cvPine" transform="translate(784 165) scale(1.3)"/><use href="#cvPine" transform="translate(738 170) scale(.72)"/>
 <path d="M651 124q24 6 44-21 20 27 44 21l-12 9h-64zM693 105l2-12 2 12M666 132h58v4h-58zM668 135h4v31h-4zm14 0h3v31h-3zm23 0h3v31h-3zm13 0h4v31h-4zM662 160h64v6h-64z"/>
 <use href="#cvBird" transform="translate(555 64) scale(.85)"/><use href="#cvBird" transform="translate(586 46) scale(.54)"/><use href="#cvBird" transform="translate(602 68) scale(.43)"/></g>
 <path fill="#193f3d" d="M0 122l48 6 74 38 62 19 141 19-37 5-288 13M900 89l-52 63-59 25-75 12 78 4-128 18 236 10"/>
 </svg><h2>珍寶閣</h2><span>器 以 藏 禮　物 以 寄 情</span></div>`
 d.addEventListener('click',e=>{
  const btn=e.target.closest('[data-curio]')
  if(!btn)return
  const name=btn.dataset.curio,h=window.familyGame.curio(name)
  if(!h)return
  const panel=document.createElement('dialog')
  panel.className='curioDetail';panel.setAttribute('aria-label',name)
  panel.innerHTML='<small>珍寶閣　·　'+esc(h.rank)+'</small><span class="curioMoon">'+h.art+'</span><h2>'+esc(name)+'</h2><p>'+esc(h.lore)+'</p><button type="button" autofocus>合卷</button>'
  d.append(panel)
  panel.onclose=()=>{panel.remove();btn.focus({preventScroll:true})}
  panel.querySelector('button').onclick=()=>panel.close()
  panel.onclick=ev=>{if(ev.target===panel){const r=panel.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)panel.close()}}
  panel.showModal();mountCurios(panel)
 })
 const pages={home:"家族回饋",feast:"喜堂",match:"天下婚帖",offers:"往來庚帖",book:"伴侶合傳",birth:"投生帖",adopt:"慈幼堂",friends:"世交",mail:"驛站",treasure:"珍寶閣",fair:"天下盛會",market:"全服市集",trade:"商號",news:"天下風聞"}
 const route={post:"mail",tea:"news",school:"friends",market:"market",orphan:"adopt",temple:"adopt",dojo:"fair",lib:"friends",pawn:"treasure"}
 const title={post:"驛站 · 寄送家書",school:"世交 · 登門求學",temple:"慈幼堂 · 認養後人"}
 const wbutton=(label,op,v='',cls='')=>'<button type="button" class="'+cls+'" data-cmd="'+op+'" data-val="'+esc(v)+'">'+esc(label)+'</button>'
 const box=(name,body)=>'<article class="kinbox"><h3>'+esc(name)+'</h3>'+body+'</article>'
 const empty=text=>'<p class="poem">'+text+'</p>'
 const desc=a=>'<div class="hr owner">'+weddingPic(a)+'<div><h2>'+esc(a.name)+'</h2>'+esc(a.job)+' · '+a.age+' 歲<br><small>'+esc(a.nature)+' · '+esc(a.origin)+'<br>容貌 '+a.looks+'　資質 '+a.tal+'　才藝 '+a.art+'</small></div></div>'
 let worldData,tab='home',requestNo=0
 const getWorld=(act,args={})=>api("world",{act,...args},auth.token())
 css.textContent+="#familyHall .gardenRoom{max-width:840px;margin:auto;text-align:center;padding-bottom:72px}\n#familyHall .gardenRoom .kinbox,#familyHall .gardenRoom details{background:#fffbf0aa;border:1px solid #ad935f66;border-radius:15px;padding:14px;margin:14px auto}\n#familyHall .gardenRoom input:not([type=checkbox]){max-width:65%;padding:10px;background:#fff9eb;border:1px solid #c6af80;color:#564538;font:inherit}\n#familyHall .gardenRoom button{margin:3px}\n#familyHall .sprouts,#familyHall .robes,#familyHall .newPair,#familyHall .roundMeal{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px}\n#familyHall .gardenFig{display:block;background:url(./spring-kids.webp) calc(var(--col)*100%/3) calc(var(--row)*100%)/400% 200%;aspect-ratio:3/4;height:100%;margin:auto}\n#familyHall .sprouts .gardenFig{height:135px}\n#familyHall .sapling{display:grid;place-items:center;height:240px;background:linear-gradient(#eceddb66,#cdd6c899);border-radius:48% 48% 6px 6px}\n#familyHall .sapling .gardenFig{height:230px;animation:childBreath 3s infinite ease-in-out;transform-origin:center bottom}\n#familyHall .estateMap [data-spot=\"6\"]{--x:var(--sx);--y:var(--sy)}\n#familyHall .estateMap [data-spot=\"5\"]{width:26%}\n#familyHall .seats{display:grid;grid-template-columns:1fr 1fr;gap:9px}\n#familyHall .reader,#familyHall .vacant{aspect-ratio:1;max-width:360px;margin:auto;width:100%;position:relative;overflow:hidden;border-radius:48% 48% 3px 3px;background:url(./reading.webp) var(--x) var(--y)/200% 200%}\n#familyHall .vacant{display:grid;place-items:center;border:4px double #b39962;background:#ebe4d5;color:#88754e;writing-mode:vertical-rl;letter-spacing:.35em}\n.reader:after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,#fff3bb38,transparent 60%);animation:bookGlow 6s infinite}\n.reader i{position:absolute;top:var(--bookY,68%);left:var(--bookX,56%);width:24%;height:6%;background:linear-gradient(#fff5db,#ca9b70);clip-path:polygon(0 100%,20% 23%,65% 0,100% 0,84% 32%,25% 55%);transform-origin:0 100%;animation:leafTurn 5s infinite}\n#familyHall .newPair{font-size:34px;color:#963828;gap:12px}\n#familyHall .robe1{border-color:#b04d3c}\n#familyHall .robe2{border:5px double #d6ad54;box-shadow:0 0 15px #d69c5066}\n#familyHall .roundMeal:not(:empty){padding:18px 12px;background:#674335;border:5px double #dab87a;color:#fff5d8;border-radius:55px;margin:14px auto;max-width:440px}\n#familyHall .roundMeal>div{font-size:13px;padding:5px}\n#familyHall .altar{position:relative;overflow:hidden;border-radius:8px}\n#familyHall .altar p{position:absolute;inset:40% 0 auto;color:#fff6d1;text-shadow:1px 2px 3px #312419;letter-spacing:.14em}\n@keyframes leafTurn{0%,62%,100%{opacity:0;transform:rotateY(0deg)}65%{opacity:1}84%{transform:rotateY(120deg) rotate(-16deg);opacity:1}95%{transform:rotateY(180deg);opacity:0}}\n@keyframes bookGlow{from{transform:translateX(-90%)}to{transform:translateX(90%)}}\n@keyframes stepChild{to{translate:0 -5px;rotate:3deg}}\n@keyframes childBreath{50%{transform:translateY(-3px) rotate(1deg)}}\n@media(prefers-reduced-motion:reduce){#familyHall .gardenFig,#familyHall .reader i,#familyHall .reader:after{animation:none!important}}\n\n#familyHall .gardenBabyThumb{display:block;position:relative;width:86px;aspect-ratio:204/257;overflow:hidden;margin:0 auto .3rem}\n\n#familyHall .studyLayout{display:grid;align-items:center;gap:18px;margin:14px auto;grid-template-columns:minmax(0,1fr)}\n#familyHall .studyHall p{margin:8px auto;line-height:1.65}\n#familyHall .gardenRoom [role=status]:empty{display:none}\n#familyHall .studyHall{font-family:\"Songti TC\",\"Noto Serif TC\",\"Noto Serif CJK TC\",serif;line-height:1.65}\n#familyHall .studyHall>h2{letter-spacing:.45em;text-indent:.45em;margin:8px 0;color:var(--room-title)}\n#familyHall .studyView{background:linear-gradient(135deg,#294c45,#142e2b);border:4px double #d4b57e;padding:12px 10px 0;color:#ffedc6;border-radius:5px;box-shadow:0 5px 14px #3f301d28}\n#familyHall .studyHall .studyView p{color:#ffedc6;font-size:.9em}\n#familyHall .studyView figure{margin:0;min-width:0}\n#familyHall .studyView figcaption{margin-top:6px;color:#ffefcd}\n#familyHall .studyView .reader,#familyHall .studyWindow{border:1px solid #d5b678;box-sizing:border-box}\n#familyHall .studyWindow{aspect-ratio:1;background-size:454% 304%;background-position:93% 0;display:grid;place-items:center;border-radius:50% 50% 2px 2px}\n#familyHall .studyWindow span{writing-mode:vertical-rl;letter-spacing:.2em;font-size:.9em;background:#fff3d9ef;padding:9px 4px;color:#49301f;border:3px double #967447}\n#familyHall .studyScroll{background:linear-gradient(90deg,#e8cea1,#fff4d9 6%,#f9ebcd 94%,#e8cea1);border-block:7px ridge #a47348;box-shadow:0 5px 8px #41291426;position:relative;padding:10px 18px}\n#familyHall .studyHall .studyScroll :is(p,small,span),#familyHall .studyScroll{color:#543820}\n#familyHall .studyScroll h3{margin:0;color:#783723;letter-spacing:.24em}\n#familyHall .studyScroll small{display:block;line-height:1.6;margin-top:8px;font-size:.88em}\n#familyHall .studyScroll .pupil{display:flex;align-items:center;justify-content:space-between;gap:6px;border-block:1px solid #a47b485e}\n#familyHall>section.studyHall .studyScroll button[data-grow=study]{background:#22574c;color:#fff6df;border:3px double #dec28e;border-radius:5px;min-height:42px;min-width:5em;flex:none;font:inherit}\n#familyHall>section.studyHall .studyScroll button:disabled{background:#615442;opacity:1}\n#familyHall .underage{margin-top:8px;color:#82391e}\n#familyHall .studyMenu{display:flex;gap:8px;flex-wrap:wrap;align-items:start}\n#familyHall>section.studyHall .studyMenu details{flex:1 1 auto;margin:0;padding:10px 6px;border-radius:4px}\n#familyHall .studyMenu details[open]{flex-basis:100%}\n#familyHall .studyMenu summary{cursor:pointer;color:var(--room-title)}\n#familyHall .studyMenu article{padding:15px 20px;text-align:left;margin:12px auto;background:#fff6e0;border:4px double #b19767;color:#38473c}\n#familyHall .studyMenu article :is(b,p,small){color:#423221;display:block}\n#familyHall .studyMenu .studyLetter{background:repeating-linear-gradient(#fff5dc 0 1.93em,#dec8a3 1.93em 2em);line-height:2}\n#familyHall .studyLetter p{margin:0;line-height:2;white-space:pre-line}\n#familyHall .callingCard b{border-left:5px solid #9c392b;padding-left:10px}\n@media(min-width:800px){\n #familyHall .studyLayout{grid-template-columns:minmax(0,1.32fr) minmax(0,1fr)}\n}\n#familyHall .curioMoon canvas{width:84%;height:auto;filter:drop-shadow(0 4px 3px #13231c80)}\n#familyHall>section.studyHall .studyScroll,#familyHall>section.studyHall .studyMenu article{--room-title:#74321c;--room-sub:#58432d;--room-text:#433825;--sub:#58432d;--jade:#763a24}\n#familyHall>section.studyHall .studyScroll h3{color:#74321c!important;margin:2px auto 8px}\n#familyHall>section.studyHall .studyScroll small,#familyHall>section.studyHall .studyMenu article :is(b,p,small){color:#513b26!important;opacity:1}\n#familyHall>section.studyHall .callingCard button[data-cmd]{color:#fff6dc!important;background:#235247;border:1px solid #ad8555;padding:8px 16px}\n\n/* 童房 */\n#familyHall>section.gardenRoom.nurseryHall:not(#baz){\n --song:var(--hall-heading);--paperInk:#422e20;--thread:#b69052;\n font-family:var(--song);padding:10px 8px 36px;max-width:1050px;border:none;box-shadow:none;border-radius:0;\n background:linear-gradient(130deg,var(--room-inset),var(--room-card) 50%,var(--room-inset))\n}\n#familyHall .nurseryHall:has(#nurseryFocus)>h2{display:none}\n#familyHall .nurseryGrid{display:grid;align-items:start;gap:12px;grid-template-columns:minmax(0,1fr)}\n#familyHall .nurseryGrid>*{min-width:0;overflow-wrap:anywhere}\n#familyHall .nurseryHall [role=status]{color:var(--room-title);font-size:15px;margin:0 auto 10px}\n#familyHall .cotStage{position:relative}\n#familyHall .cotView{position:relative;isolation:isolate;background:#6d482e;box-shadow:0 5px 12px #25150829}\n#familyHall .cotView .hRoom{position:relative;aspect-ratio:1.54!important;border:0!important;border-radius:0!important;background-size:304% 304%;overflow:hidden}\n#familyHall .cotView .hRoom canvas{width:86%!important;max-height:100%;object-fit:contain;filter:drop-shadow(1px 3px 2px #43231033)}\n#familyHall .cotView:after{content:\"\";pointer-events:none;position:absolute;inset:0;border:2px solid #90633d;box-shadow:inset 0 0 0 1px #ffe0a1,inset 0 1px 15px #34180060}\n#familyHall .emptyCot{display:grid;align-items:end;justify-items:center}\n#familyHall .emptyCot span{width:100%;padding:38px 0 24px;font-size:17px;letter-spacing:.1em;background:linear-gradient(transparent,#241609df);color:#fff4da}\n#familyHall>section.nurseryHall .nurseryGrid button:not(.main){\n font:500 16px/1.55 var(--song);background:none;color:var(--room-text);border:0;border-radius:0;box-shadow:none;min-height:44px;min-width:0;padding:0;margin:0;cursor:pointer;letter-spacing:.06em\n}\n#familyHall>section.nurseryHall .cotView button.matToy{position:absolute;bottom:9%;left:3%;width:17%;display:grid;justify-items:center}\n#familyHall .matToy svg{width:84%;filter:drop-shadow(0 1px 3px #fff1b8)}\n#familyHall .matToy span{background:#362215c9;color:#fff1ca;padding:0 8px;font-size:13px;border:1px solid #e8c589;border-radius:16px}\n#familyHall>section.nurseryHall .cotStage .childCard{\n position:relative;width:93%;margin:-13px auto 0;padding:0;border-radius:0;border:0;background:linear-gradient(105deg,#ead2a4,#fff4d9 38%,#f7e9ca 85%,#ddc495);\n box-shadow:0 4px 7px #40281425,inset 0 0 0 1px #b68d52,inset 0 0 0 4px #f7e7c5,inset 0 0 0 5px #c7a776;color:var(--paperInk)\n}\n#familyHall .nurseryHall .childCard>summary,#familyHall .childCard>div:not(.roster){position:relative;min-height:62px;display:flex;align-items:center;justify-content:center;gap:10px;list-style:none;cursor:pointer;padding:8px 13px 8px 46px;font:16px/1.5 var(--song);overflow:hidden}\n#familyHall .childCard summary::-webkit-details-marker{display:none}\n#familyHall .childCard summary:after{content:'';width:8px;height:8px;border:solid #885a34;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin:-4px 0 0 1px;flex:none}\n#familyHall .childCard[open] summary:after{transform:rotate(225deg);margin-top:4px}\n#familyHall .plumSprig{position:absolute;left:-4px;bottom:2px;width:59px}\n#familyHall .childCard b{font:700 22px/1.4 var(--song);color:#2c4c43;letter-spacing:.07em}\n#familyHall .childCard span{white-space:nowrap;color:#68492f;font:15px var(--song)}\n#familyHall .childCard i{font:normal 13px/1.35 var(--song);letter-spacing:.12em;writing-mode:vertical-rl;white-space:nowrap;background:#973b2d;color:#fff2cf;border:1px solid #96301c;box-shadow:inset 0 0 0 1px #f7cc9d;padding:4px 2px;transform:rotate(3deg)}\n#familyHall .roster{display:flex;flex-direction:column;margin:auto;padding:0 14px 9px}\n#familyHall>section.nurseryHall .roster button[data-grow]{border-top:1px solid #b99a68;color:#443722}\n#familyHall>section.nurseryHall .roster button[aria-pressed=true]{color:#993e30;font-weight:bold}\n#familyHall .nurseryHall .childTabs{display:flex;justify-content:space-evenly;border-bottom:1px solid var(--thread);margin-bottom:14px}\n#familyHall>section.nurseryHall .lessonBook button[data-child-tab]{flex:auto;color:var(--room-sub);letter-spacing:.19em;font-size:17px;position:relative;min-height:45px;padding-bottom:4px}\n#familyHall>section.nurseryHall .lessonBook button[data-child-tab][aria-pressed=true]{color:var(--room-title);font-weight:700}\n#familyHall .lessonBook button[data-child-tab][aria-pressed=true]:after{content:'';position:absolute;bottom:-5px;left:calc(50% - 6px);width:9px;height:9px;transform:rotate(45deg);background:var(--thread);outline:2px solid var(--room-card)}\n#familyHall .lessonBook [hidden]{display:none!important}\n#familyHall .careShelf{display:flex;background:linear-gradient(transparent 58%,#c3955644 58%,#a4734222 67%,#ab8055 68%,#603c26 71%,transparent 72%);margin-top:3px}\n#familyHall>section.nurseryHall .careShelf button[data-grow]{flex:1;display:flex;flex-direction:column;align-items:center;gap:9px;letter-spacing:.12em;font-size:17px}\n#familyHall .careShelf svg{width:80px;max-width:100%;filter:drop-shadow(0 3px 2px #4f291a40)}\n#familyHall .nurseryGrid button svg{transition:transform .22s}\n#familyHall .nurseryGrid button:is(:hover,:focus-visible) svg{transform:translateY(-4px)}\n#familyHall>section.nurseryHall details.otherCare{text-align:center;background:none;border:0;padding:0;margin:12px auto 4px}\n#familyHall>section.nurseryHall .otherCare summary{display:inline-block;list-style:none;padding:9px 20px;color:var(--room-title);font:16px/1.6 var(--song);letter-spacing:.12em;cursor:pointer}\n#familyHall .otherCare summary:after{content:' ﹢'}\n#familyHall .otherCare[open] summary:after{content:' ﹣'}\n#familyHall .otherCare div{display:flex;justify-content:space-evenly;flex-wrap:wrap}\n#familyHall>section.nurseryHall .otherCare button[data-grow]{padding:0 6px;text-decoration:underline;text-underline-offset:5px;text-decoration-color:var(--thread)}\n#familyHall>section.nurseryHall #child-care small,#familyHall .nurseryHall .cotCount{font:14px/1.75 var(--song);color:var(--room-sub);margin:12px auto 8px}\n#familyHall .talentRoll{position:relative;padding:16px 21px 14px;margin:21px 6px 18px;color:var(--paperInk);background:linear-gradient(90deg,#dcb880,#f6e4bc 5%,#fff4d8 36%,#faeccd 77%,#f5e0b3 95%,#d7b47b);box-shadow:inset 0 0 18px #6e471b36,0 3px 9px #34241129}\n#familyHall .talentRoll:before,#familyHall .talentRoll:after{content:'';position:absolute;left:-6px;right:-6px;height:12px;top:-6px;background:linear-gradient(90deg,#6d391e 2%,#e2b667 2% 4%,transparent 4% 96%,#e2b667 96% 98%,#6d391e 98%),linear-gradient(#503222,#bb8149 28%,#87502c 56%,#4c271b);border-radius:3px;box-shadow:0 2px 3px #341b0b44}\n#familyHall .talentRoll:after{top:auto;bottom:-6px}\n#familyHall .talentRoll header{display:flex;justify-content:space-between;gap:6px;font-size:14px;color:#724222;border-bottom:1px solid #af865e66;padding-bottom:6px}\n#familyHall .childStats{margin:7px 0 0}\n#familyHall .childStats div{display:grid;grid-template-columns:68px 1fr;align-items:center;line-height:33px;text-align:left}\n#familyHall .childStats i{display:inline-block;vertical-align:middle;font:600 12px/17px var(--song);text-align:center;width:17px;background:#a27527;color:#fff7db;outline:1px solid #a27527;outline-offset:1px;margin:0 6px;transform:rotate(-5deg)}\n#familyHall .childStats dd{display:flex;align-items:center;margin:0;gap:6px}\n#familyHall .childStats span{width:2.2em;text-align:right;font-weight:bold;font-variant-numeric:tabular-nums}\n#familyHall .childStats progress{appearance:none;flex:1;min-width:0;width:0;height:14px;background:#d9c49e;border:0;border-radius:2px;overflow:hidden}\n#familyHall .childStats progress::-webkit-progress-bar{background:#d9c49e;box-shadow:inset 0 1px 2px #7f531c65}\n#familyHall .childStats progress::-webkit-progress-value{background:linear-gradient(#52796e,#345e57)}\n#familyHall .childStats progress::-moz-progress-bar{background:#41685e}\n#familyHall .lessonBook .chlog{height:184px;max-height:none;text-align:left;mask-image:none;padding:5px 2px;min-height:0;gap:10px}\n#familyHall .lessonBook .chlog .chm{flex-shrink:0;font:16px/1.55 var(--song);padding:8px 14px;max-width:86%}\n#familyHall .lessonBook .chm.me{background:#355d55;color:#fff5d9;border:0}\n#familyHall .lessonBook .chm.she{background:#f4e5c4;color:#463523;border:1px solid #d8b67f}\n#familyHall .lessonBook .chm.she em{color:#864524}\n#familyHall .lessonBook .chchips{display:flex;gap:5px;flex-wrap:wrap;justify-content:start;margin:5px 0}\n#familyHall>section.nurseryHall .lessonBook .chchips .chc{padding:0 10px;font-size:14px;color:var(--room-title);text-decoration:underline;text-decoration-color:var(--thread);text-underline-offset:5px}\n#familyHall .lessonBook .chinp{border:1px solid var(--thread);background:var(--room-card);border-radius:24px;overflow:hidden;align-items:center;padding:2px 3px 2px 14px}\n#familyHall>section.nurseryHall .lessonBook .chinp input{min-width:0;max-width:none;width:0;font:16px var(--song);background:none;border:0;box-shadow:none;color:var(--room-text);padding:6px 0}\n#familyHall>section.nurseryHall .lessonBook .chinp input::placeholder{color:var(--room-text);opacity:.78}\n#familyHall>section.nurseryHall .lessonBook .chinp button.main{flex:0 0 40px!important;max-width:40px;border-radius:50%;width:40px;min-width:40px;padding:0;height:40px;margin:0;font:17px var(--song);background:#8f3c30;color:#fff1d0;border:1px solid #d6af6c}\n#familyHall .familyScrolls{display:flex;align-items:start;gap:6px;flex-wrap:wrap;border-block:1px solid var(--room-line)}\n#familyHall>section.nurseryHall .familyScrolls details{flex:1 1 auto;margin:0;padding:0 4px;background:none;border:none;min-width:0}\n#familyHall>section.nurseryHall .familyScrolls details[open]{flex-basis:100%;max-height:52vh;overflow:auto}\n#familyHall>section.nurseryHall .familyScrolls summary{text-align:center;font:15px/46px var(--song);cursor:pointer}\n#familyHall .familyLetter,#familyHall .yearBook{line-height:1.85;text-align:left;overflow-wrap:anywhere;padding:12px}\n#familyHall .yearBook{max-height:310px;overflow:auto;background:repeating-linear-gradient(transparent 0 1.95em,#b69b652b 1.95em 2em)}\n#familyHall .yearBook p{line-height:2;margin:0}\n@media(min-width:800px){\n #familyHall>section.gardenRoom.nurseryHall:not(#baz){padding:26px 24px 40px}\n #familyHall .nurseryGrid{grid-template-columns:minmax(0,1.42fr) minmax(0,1fr);gap:28px}\n #familyHall .lessonBook{min-height:390px}\n #familyHall .careShelf svg{width:102px}\n}\n@media(max-width:365px){\n #familyHall .nurseryHall .childCard>summary{gap:6px;padding-left:27px}\n #familyHall .plumSprig{width:37px}\n #familyHall .childCard b{font-size:18px}\n #familyHall .talentRoll{padding-inline:12px}\n}\n";
const wedDate=n=>new Date(n*86400000).toISOString().slice(0,10)
function templeArt(label){
 if(label.includes('註生'))return '<div class="sanDian zhu"><button class="altar incense"><span class="altarTag">焚香</span></button><button class="altar blocks cupTray" hidden></button><button class="altar ledger"><span class="altarTag">祈願簿</span></button></div>'
 return '<div class="sanDian yue"><button class="altar incense" data-incense><span class="altarTag">上香</span></button><button class="altar ledger" data-cmd="go" data-val="offers"><span class="altarTag">庚帖</span></button><div class="verse" aria-live="polite"></div></div>'
}
function templeNav(active){
 if(!['match','offers','ties'].includes(active))return ''
 const moon=[['match','姻緣簿'],['offers','往來庚帖'],['ties','確認姻緣']]
 return '<nav class="threadNav">'+moon.map(([k,label])=>k===active?'<b aria-current=page>'+label+'</b>':k==='ties'?gardenBtn(label,k):wbutton(label,'go',k)).join('')+'</nav>'
}
function familyLegacy(){
 return '<details class="legacy"><summary>家族傳承</summary>'+gardenBtn('孩子的稱呼','call')+gardenBtn('家族名冊','lineage')+wbutton('伴侶合傳','go','book')+wbutton('投生帖','go','birth')+wbutton('慈幼堂','go','adopt')+'</details>'
}
function templeCourt(){
 if(!auth.id())return
 ++requestNo
 const doors=[['月老殿','data-cmd="go" data-val="match"'],['註生娘娘殿','data-grow="temple"'],['喜堂','data-cmd="go" data-val="feast"']]
 frame('<section class="templeCourt"><button id="mapBack">回莊園</button><div class="sanDian">'+doors.map(([name,attr],i)=>'<button class="door" style="--x:'+(23+27*i)+'%" '+attr+'><b>'+name+'</b></button>').join('')+'<div class="verse">桃花照影　香火綿長</div></div><div class="wScroll">循階入殿，點選殿門。<br>左繫紅絲　中求子嗣　右赴喜筵</div></section>','廟宇')
 find('#mapBack').onclick=()=>view()
}
d.addEventListener('click',e=>{
 const incense=e.target.closest('[data-incense]')
 if(!incense)return
 const altar=incense.parentElement
 altar.classList.add('lit')
 altar.querySelector('.verse').textContent='一縷清香，願有情人終成眷屬。'
})
/* press336 */
function calendarLine(day,label,clock=''){
 const iso=wedDate(day),[,m,d]=iso.split('-').map(Number)
 const chinese=n=>n<=10?'零一二三四五六七八九十'[n]:(n<20?'':chinese(Math.floor(n/10)))+'十'+(n%10?chinese(n%10):'')
 const hour=clock?'T'+clock+'+08:00':''
 return '<time class="calendarLine" datetime="'+iso+hour+'"><strong>'+chinese(m)+'月'+chinese(d)+'日・'+label+'</strong><span>'+iso.replaceAll('-','/')+(clock?' '+clock:'')+'　臺灣時間</span></time>'
}
function dateSlip(l,i,w){
 const mine=l.ourDate,other=l.theirDate
 const picked=[other,mine].find(n=>n>=w.stamp)??w.stamp
 return '<div class="wScroll"><strong>兩家擇日</strong>'+(mine&&mine===other?calendarLine(mine,'吉日'):'<br>')+'我家 '+(mine?wedDate(mine):'未定')+'　對方 '+(other?wedDate(other):'未定')+
 '<br>'+(mine&&mine===other?(mine<w.stamp?'婚期已過，請重新擇日。':'婚期已定，當日兩家備妥即自動成婚。'):'兩家各自選定同一天，即可定期。')+
 '<br><input aria-label="臺灣婚期" type="date" min="'+wedDate(w.stamp)+'" max="'+wedDate(l.ends-1)+'" value="'+wedDate(picked)+'">'+gardenBtn('落款定日','date',i)+'<br><small>臺灣時間 · 兩人離家前，最晚 '+wedDate(l.ends-1)+'</small></div>'
}
const riteNames=['迎賓','拜堂','開席','祝酒','禮成']
const riteStory=['紅燈初上，兩家在門前迎客。','一拜天地，二拜高堂，新人交拜。','兩家合席，熱菜一道道送上桌。','新人共飲合巹酒，向滿堂賓客致謝。','紅燭成雙，今日良緣記入合傳。']
async function feastPage(focus='',note=''){
 const n=++requestNo,owner=auth.id()
 tab='feast'
 try{
  const w=await gardenAPI('hall')
  if(!d.open||n!==requestNo||owner!==auth.id())return
  const today=w.parties.filter(x=>x.day===w.stamp),past=w.parties.filter(x=>x.day<w.stamp)
  const name=x=>esc(x.first.name)+'　與　'+esc(x.second.name)
  const list=arr=>arr.map(x=>'<button class="wedSlip" data-banquet="'+x.id+'">'+calendarLine(x.day,'吉日')+name(x)+'</button>').join('')
  const current=w.parties.find(x=>x.id===focus)||today[0]
  const calendar=w.calendar.map(x=>'<p>'+calendarLine(x.day,x.open?'邀全服':'家宴')+'<br>'+esc(x.a)+' · '+(x.pa?'已備妥':'待備喜')+'　'+esc(x.b)+' · '+(x.pb?'已備妥':'待備喜')+'</p>').join('')
  let stage='',receptionHtml=''
  if(current){
   const x=current,old=x.day<w.stamp,self=x.guests.find(g=>g.mine),menu=[...(x.first.menu||[]),...(x.second.menu||[])]
   const reception=x.guests.map(g=>'<li><b>'+esc(g.name)+'</b><span>'+(g.wine?'已敬酒':old?'曾赴宴':'在席')+'</span>'+(g.text?'<div>「'+esc(g.text)+'」</div>':'')+'</li>').join('')
   const service=old?'':(self?'':'<button class="altar stool" data-seat><span class="altarTag">入座</span></button>')+
    (x.host||x.done?'':'<button class="altar wineSeat" data-wine><span class="altarTag">敬酒</span></button>')
   const actions=old?'':(x.host?'主家':x.done?'已敬酒 · 喜禮一輪迴點，至童房查收':'點右席敬酒，喜禮一輪迴點。')+
    '<form class="wishCard"><input aria-label="祝福新人" placeholder="寫下一句祝福" value="'+esc(self?.text||'')+'"><button>落款</button></form><div class="kindWords">'+['百年好合','琴瑟和鳴','永結同心'].map(s=>'<button data-bless>'+s+'</button>').join('')+'</div>'
   const plates=menu.map((m,i)=>{
    const outer=Math.min(menu.length,8),inner=i>=outer
    const t=2*Math.PI*(inner?i-outer:i)/(inner?menu.length-outer:outer)
    const r=inner?(menu.length===9?0:.4):menu.length===1?0:1
    const tile=mealTile(m)
    return '<i title="'+esc(m)+'" style="left:'+(50+34*r*Math.cos(t))+'%;top:'+(50+30*r*Math.sin(t))+'%;background:var(--dishes) '+tile%6*20+'% '+Math.floor(tile/6)*20+'%/600% 600%"></i>'
   }).join('')
   stage='<div class="sanDian happy">'+service+
    '<button class="altar bridal" data-open="rites" aria-label="查看儀式">'+weddingPic(x.first)+weddingPic(x.second)+'</button><div class="riteProp" aria-hidden="true"></div>'+
    '<div class="verse">'+name(x)+'</div><button class="altar banquetTable" data-open="menu" aria-label="兩家合席">'+(plates||'<b>素 席</b>')+'</button>'+
    '<button class="altar silkTag" data-open="dates">婚期</button><button class="altar silkTag right" data-open="roll">賓簿</button>'+
    '<button class="altar riteName" data-open="rites">'+(old?'花燭舊影':riteNames[x.phase])+' · 觀禮</button></div>'
   const steps=riteNames.map((s,i)=>i<=x.phase?'<button data-rite="'+i+'">'+s+'</button>':'<span>'+s+'</span>').join('')
   receptionHtml='<div role="status">'+esc(note)+'</div><div class="story"></div>'+
    '<details id="rites"><summary>觀禮 · '+wedDate(x.day)+'</summary><div class="ritePath">'+steps+'</div><small>臺灣時間 · 零時迎賓、九時拜堂、午時開席、十七時祝酒、二十一時禮成。當日皆可赴宴。</small></details>'+
    '<details id="roll"><summary>賓簿 · '+x.guests.length+' 人</summary><div class="guestRoll">'+actions+(old?'':'<button data-refresh>再閱賓簿</button>')+'<ul>'+reception+'</ul></div></details>'+
    '<details id="menu"><summary>兩家合席</summary>'+tableArt(menu)+'</details>'
  }else stage='<div class="sanDian quiet"><button class="altar silkTag" data-open="dates">婚期</button><button class="altar silkTag right" data-grow="vows">登記</button><div class="verse">堂前風靜，待一雙有情人。</div></div>'
  const invitations='<details id="dates"><summary>婚期 · 吉日名帖</summary>'+list(today)+(calendar||(!today.length?'尚無待辦婚宴':''))+'</details>'
  frame('<section class="templeCourt banquetHall"><button id="mapBack">回廟宇</button><div class="feastGrid"><div>'+stage+'</div><div class="wedBook">'+(current?calendarLine(current.day,'吉日'):'')+receptionHtml+
   '<button class="register" data-grow="vows">登記婚事 · 擇日備喜</button>'+invitations+
   '<details><summary>婚禮紀念 · '+past.length+'</summary>'+list(past)+'</details></div></div></section>','喜堂')
  find('#mapBack').onclick=templeCourt
  const room=find('.banquetHall')
  function unfold(key){
   const card=room.querySelector('#'+key)
   card.open=true
   card.scrollIntoView({block:'nearest'})
  }
  if(note&&current)unfold('roll')
  const show=i=>{
   room.querySelector('.happy').dataset.phase=i
   const cup='<svg viewBox="0 0 70 54" width="54" height="44"><path d="M7 9H63Q58 34 39 35L45 45H53V50H17V45H25L31 35Q11 34 7 9" fill="#ffefbf" stroke="#b4823e" stroke-width="3"/><ellipse cx="35" cy="10" rx="27" ry="6" fill="#983622" stroke="#efbb60" stroke-width="3"/><path d="M14 22Q35 35 56 22" stroke="#447462" fill="none" stroke-width="3"/></svg>'
   const dishes=[...(current.first.menu||[]),...(current.second.menu||[])]
   room.querySelector('.riteProp').innerHTML=['<b>迎</b>　<b>賓</b>','<b>拜</b>',dishes.length?dishes.slice(0,3).map(m=>'<i style="background:var(--dishes) '+mealTile(m)%6*20+'% '+Math.floor(mealTile(m)/6)*20+'%/600% 600%"></i>').join(''):cup,cup+cup,'<b>囍</b>'][i]
   room.querySelector('.story').textContent=(i<current.phase||current.day<w.stamp?'回看'+riteNames[i]+' · ':'')+riteStory[i]
   for(const btn of room.querySelectorAll('[data-rite]'))btn.setAttribute('aria-pressed',String(+btn.dataset.rite===i))
  }
  if(current)show(current.phase)
  let sending=false
  async function sign(message='',wine=false){
   if(sending)return
   sending=true
   try{
    const target=current.id
    await gardenAPI('seat',{target,message})
    if(wine)await gardenAPI('wine',{target})
    if(room.isConnected)await feastPage(target,wine?'敬酒禮成，喜禮已記下。':message?'祝福已留在賓簿。':'請入席。')
   }catch(err){if(room.isConnected)warn(err)}finally{sending=false}
  }
  room.onsubmit=e=>{e.preventDefault();sign(e.target.querySelector('input').value)}
  room.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.open)return unfold(b.dataset.open)
   if(b.dataset.banquet)return feastPage(b.dataset.banquet)
   if(b.hasAttribute('data-rite')){show(+b.dataset.rite);room.querySelector('.happy').scrollIntoView({block:'nearest'})}
   if(b.hasAttribute('data-seat'))sign()
   if(b.hasAttribute('data-refresh'))feastPage(current.id,'已更新賓簿。')
   if(b.hasAttribute('data-wine'))sign('',true)
   if(b.hasAttribute('data-bless'))sign(b.textContent)
  }
  const update=()=>{if(room.isConnected&&d.open&&owner===auth.id()&&n===requestNo)feastPage(current?.id)}
  const hour=(w.now+28800000)%86400000
  const timer=setTimeout(update,[9,12,17,21,24].map(h=>h*3600000).find(t=>t>hour)-hour+1000)
  const observer=new MutationObserver(()=>{if(!room.isConnected){clearTimeout(timer);observer.disconnect()}})
  observer.observe(d,{childList:true,subtree:true})
 }catch(err){if(n===requestNo)warn(err)}
}
const gardenAPI=(task,opts={})=>getWorld('garden',{task,...opts})
const gardenBtn=(label,k,v='',disabled=false)=>'<button type="button" data-grow="'+k+'" data-key="'+esc(v)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>'
const skillNames={mind:'學識',wu:'武藝',med:'醫術',wit:'謀略',art:'才藝',tal:'資質'}
const robeNames=['素錦合歡袍','鴛鴦紅袖袍','金繡連理袍']
const gardenArt=c=>'<i class="gardenFig" style="--col:'+(c.age<3?0:c.age<6?1:c.age<12?2:3)+';--row:'+(c.g==='f'?1:0)+'"></i>'
const childLabel=c=>esc(c.name)+' · '+(c.age?c.age+' 歲':'0 歲 · 襁褓')
const babyRow=c=>c.g==='f'?5:1
const babyThumb=c=>'<span class="gardenBabyThumb" data-baby-row="'+babyRow(c)+'" aria-hidden="true"></span>'
function paintBabyThumbs(node){
 for(const thumb of node.querySelectorAll('[data-baby-row]')){
  const art=window.childArt?.babies
  if(!art)continue
  const row=Number(thumb.dataset.babyRow)
  const canvas=document.createElement('canvas')
  canvas.width=204;canvas.height=257
  canvas.style.cssText='display:block;width:100%;height:auto'
  thumb.append(canvas)
  art.decode().then(()=>{
   if(thumb.isConnected)canvas.getContext('2d').drawImage(art,544,[0,258,514,769,1024,1279][row],204,257,0,0,204,257)
  }).catch(()=>{})
 }
}
const reader=c=>'<div class="reader" style="--bookY:'+(c.age>=11?(c.g==='f'?70:69):(c.g==='f'?66:73))+'%;--bookX:'+(c.age>=11?(c.g==='f'?65:69):56)+'%;--x:'+(c.g==='f'?100:0)+'%;--y:'+(c.age>=11?100:0)+'%"><i></i></div>'
const weddingPic=(c,r=c.robe||0)=>'<div class="portrait robe'+r+'">'+window.__avatar(c.name,c.g,Math.max(18,c.age),c.looks,{dress:{w:4,outfit:'w'+r}})+'</div>'
const mealTile=m=>{
 const n="蒸蛋羹 清蒸魚 蒜香蝦仁 清炒時蔬 爆炒雞丁 紅燒肉 燉羊肉 炸魚塊 涼拌豆腐 魚頭豆腐湯 冬瓜排骨湯 麻婆豆腐 素齋雜燴 八寶鴨 紅燒魚肉 山珍燉盅 肉包子 桂花糕 核桃酥 老母雞湯 冰糖燕窩 寶寶粥 小米粥 梨泥 南瓜泥 山藥糊 乳汁 湯圓 小餛飩 湯麵 紅豆湯 蓮藕片 粽子 蔥油餅 鮮桃片 白飯".split(' ').findIndex(x=>m.endsWith(x))
 return n>=0?n:/蛋羹/.test(m)?0:/湯|燉/.test(m)?15:35
}
const tableArt=menu=>'<div class="roundMeal">'+menu.map((m,i)=>{
 const outer=Math.min(menu.length,8),inner=i>=outer
 const angle=(inner?i-outer:i)*2*Math.PI/(inner?menu.length-outer:outer)
 const r=inner?(menu.length===9?0:16):menu.length===1?0:menu.length>6?36:31
 return '<div style="left:'+(50+r*Math.sin(angle))+'%;top:'+(50-r*Math.cos(angle))+'%"><i style="background:var(--dishes) '+mealTile(m)%6*20+'% '+Math.floor(mealTile(m)/6)*20+'%/600% 600%"></i>'+esc(m.replace('家廚 · ',''))+'</div>'
}).join('')+'</div>'
// The server owns the deadline, including prayers made before the cup ritual.
let shownArrival
function showArrival(place,w){
 if(!place.isConnected||owner!==auth.id()||!w.prayer)return
 saveCups(null)
 if(w.prayer.waiting){
  const serverTime=w.now??((w.stamp+1)*86400000-28800000-w.until)
  const delay=w.prayer.readyAt-(serverTime||Date.now())
  if(Number.isFinite(delay))setTimeout(()=>{
   if(place.isConnected&&owner===auth.id())gardenAPI('view').then(next=>showArrival(place,next)).catch(warn)
  },delay>0?delay+300:60000)
  return
 }
 const event=owner+':'+serial+':'+w.prayer.readyAt
 if(shownArrival!==event&&d.open){
  shownArrival=event
  return gardenPage('receive')
 }
 const arrival=document.createElement('button')
 arrival.type='button'
 arrival.className='foundlingNotice'
 arrival.textContent='主宅門前 · 迎接嬰兒'
 arrival.onclick=()=>gardenPage('receive')
 if(place.matches('.estateMap'))place.append(arrival)
 else place.prepend(arrival)
}
function paintFaces(el,children){
 for(const canvas of el.querySelectorAll('canvas[data-face]')){
  const c=children[+canvas.dataset.face],infant=c.age<3
  const src=window.childArt[infant?'babies':'kids']
  const row=(c.age<5?0:c.age<11?2:4)+(c.g==='m'?1:0)
  const [x,y,size]=infant?[563,c.g==='f'?1290:268,166]:
   [[696,5,115],[486,238,110],[694,468,111],[493,685,100],[707,890,89],[497,1080,90]][row]
  src.decode().then(()=>{if(canvas.isConnected)canvas.getContext('2d').drawImage(src,x,y,size,size,0,0,112,112)}).catch(()=>{})
 }
}
function refreshSeats334(node,until,refresh){
 const onReturn=()=>{if(node.isConnected&&!document.hidden&&!locking){dispose();refresh()}}
 document.addEventListener('visibilitychange',onReturn)
 const timer=setTimeout(onReturn,until+350)
 const dispose=()=>{
  clearTimeout(timer);document.removeEventListener('visibilitychange',onReturn);watcher.disconnect()
 }
 const watcher=new MutationObserver(()=>{if(!node.isConnected)dispose()})
 watcher.observe(d,{childList:true})
}
function yardChildren(target=''){
 const map=find('.estateMap')
 if(!map||local())return
 let revision=0
 const sync=()=>{
 const run=++revision
 gardenAPI('view',{target,mapOnly:true}).then(w=>{
  if(!map.isConnected||run!==revision)return
  refreshSeats334(map,w.until,sync)
  map.querySelectorAll('.roomFaces').forEach(el=>el.remove())
  if(!target&&run===1)showArrival(map,w)
  const seated=new Set([...w.seated,...w.guests.map(c=>c.key)])
  const home=(target?w.residents:w.mine).filter(c=>!c.away&&!seated.has(c.key))
  const pupils=w.guests.filter(c=>c.age>=5&&!c.away)
  function pin(room,list,label){
   if(!list.length)return
   const face=i=>'<canvas width="112" height="112" data-face="'+i+'" aria-hidden="true"></canvas>'
   const button=document.createElement('button')
   button.type='button';button.className='roomFaces '+room
   button.setAttribute('aria-label',label+' · '+list.length+' 人，查看名單')
   button.innerHTML=face(0)+(list.length>1?face(1):'')+(list.length>2?'<b>'+list.length+'人</b>':'')
   map.append(button);paintFaces(button,list)
   button.onclick=()=>{
    const book=document.createElement('dialog')
    book.className='roll330'
    book.innerHTML='<form method="dialog"><button>返回</button></form><h3>'+label+' · '+list.length+' 人</h3>'+list.map((c,i)=>'<p>'+face(i)+childLabel(c)+'</p>').join('')+'<button type="button" class="goRoom">進入'+label+'</button>'
    d.append(book);paintFaces(book,list)
    book.onclose=()=>book.remove()
    book.querySelector('.goRoom').onclick=()=>{book.close();map.querySelector('[data-spot="'+(room==='homePin'?1:6)+'"]').click()}
    book.showModal()
   }
  }
  pin('homePin',home,'童房');pin('studyPin',pupils,'書齋')
 }).catch(e=>{if(map.isConnected)warn(e)})
 }
 sync()
}
// Keep 318 progress outside the life save until the server can take it over.
const cupKey=()=> 'fsl.garden.cups.'+owner
const pendingCups=new Map()
function readCups(){
 const key=cupKey()
 let raw
 try{raw=localStorage.getItem(key)}catch{}
 const value=pendingCups.has(key)?pendingCups.get(key):raw
 return value!=null&&/^[0-3]$/.test(value)?Number(value):null
}
function saveCups(count){
 const key=cupKey()
 try{
  if(count===null)localStorage.removeItem(key)
  else localStorage.setItem(key,String(count))
  pendingCups.delete(key)
 }catch{pendingCups.set(key,count)}
}
function withPrayerLock(action){
 return navigator.locks?navigator.locks.request(cupKey(),action):action()
}
function prayerPage(w,children){
 frame('<section class="gardenRoom"><button id="guestBack">回廟宇</button>'+templeArt('註生娘娘祠')+box('祈願簿','<div id="prayerBook"></div>')+'</section>','註生娘娘殿')
 find('#guestBack').onclick=templeCourt
 const book=find('#prayerBook'),full=children>=w.limit
 const scene=find('.sanDian.zhu'),burner=scene.querySelector('.incense'),cups=scene.querySelector('.blocks')
 scene.querySelector('.ledger').onclick=()=>book.scrollIntoView({block:'center',behavior:'smooth'})
 burner.onclick=()=>book.querySelector('[data-grow=wish]')?.click()
 cups.onclick=()=>book.querySelector('button')?.click()
 function castArt(faces,action){
  burner.hidden=true
  scene.classList.add('lit')
  cups.hidden=false
  cups.disabled=full
  cups.innerHTML=(faces||'<i class="flat"></i><i></i>')+'<span class="altarTag">'+action+'</span>'
 }
 burner.disabled=full
 const online='ritual' in w
 let ritual=w.ritual
 const progress=()=>ritual?.blessings??readCups()
 function paint(result='',faces=''){
  const count=progress()
  if(count===null){
   book.innerHTML='<p>焚香許願後，擲筊累計三個聖筊。娘娘應願後，請回家等候。</p><small>現實時間十二小時 · 家中養育 '+children+'／'+w.limit+' 人</small>'+(full?' · 已達當季門第可養育人數。':'')+gardenBtn('焚香祈願','wish','',full)
  }else{
   castArt(faces,count===3?'確認祈願':'擲筊')
   book.innerHTML='<div class="cupTray" aria-live="polite">'+'<strong>'+result+'</strong><p>聖筊　'+count+'／3</p></div>'+
    (count===3?'<p>已得三個聖筊，請確認祈願是否已送達。</p>':'<p>一平一凸為聖筊。笑筊、陰筊都可再擲，已得的聖筊仍算數。</p>')+
    gardenBtn(count===3?'確認祈願':'擲筊',count===3?'submitWish':'toss','',full)
   if(full)book.innerHTML+='<p>家中養育 '+children+'／'+w.limit+' 人，已達當季門第可養育人數。</p>'
  }
 }
 if(ritual||w.prayer)saveCups(null)
 if(w.prayer){
  burner.hidden=true
  book.innerHTML=w.prayer.waiting?'<p>娘娘已應了你的心願。且安心歸家，半日後留意主宅門前的動靜。</p><small>自應願起算，現實時間十二小時。</small>':'<p>祈願已有回音，且回主宅門前看看。</p>'
  if(w.prayer.waiting&&Number.isFinite(w.prayer.readyAt-w.now)){
   const end=performance.now()+w.prayer.readyAt-w.now
   const remaining=document.createElement('p')
   remaining.className='countdown'
   const due=new Date(Number(w.prayer.readyAt)+taipeiOffset)
   book.insertAdjacentHTML('afterbegin',calendarLine(Math.floor(due.getTime()/86400000),'迎嬰',due.toISOString().slice(11,19)))
   book.querySelector('time').after(remaining)
   function tick(){
    if(!book.isConnected)return
    const t=Math.ceil((end-performance.now())/1000)
    if(t<=0){remaining.textContent='正在核對祈願簿…';gardenPage('temple');return}
    remaining.textContent='尚待 '+[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(x=>String(x).padStart(2,'0')).join('：')
    setTimeout(tick,1000)
   }
   tick()
  }
  return
 }
 const showCast=(a,b)=>{
  const cup=flat=>'<i aria-hidden="true" class="'+(flat?'flat':'round')+'"></i>'
  paint(a!==b?'聖筊':a?'笑筊':'陰筊',cup(a)+cup(b))
 }
 const refresh=()=>book.isConnected&&gardenPage('temple')
 paint()
 book.onclick=async e=>{
  e.stopPropagation()
  const button=e.target.closest('button')
  if(!button||locking||button.disabled)return
  locking=true
  button.disabled=true
  try{
   await withPrayerLock(async()=>{
    if(!book.isConnected||owner!==auth.id())return
    const count=progress(),action=button.dataset.grow
    if(online&&count!==3){
     if(!ritual){
      const start=await gardenAPI('wish',{carry:count})
      if(!book.isConnected||owner!==auth.id())return
      if(start.refresh)return refresh()
      ritual=start.ritual
      saveCups(null)
      if(action==='wish')return paint('香煙裊裊，請擲筊。')
     }
     const cast=await gardenAPI('toss',{tokenId:ritual.token})
     if(!book.isConnected||owner!==auth.id())return
     if(cast.refresh)return refresh()
     if(cast.answered)showCast(...(cast.faces||[true,false]))
     if(!cast.answered){
      ritual=cast.ritual
      return showCast(...cast.faces)
     }
    }else{
     if(action==='wish'){
      if(count===null)saveCups(0)
      return paint('香煙裊裊，請擲筊。')
     }
     if(count===null||action==='submitWish'&&count!==3)return paint()
     if(count<3){
      const a=Math.random()<.5,b=Math.random()<.5
      const next=count+Number(a!==b)
      saveCups(next)
      if(next<3)return showCast(a,b)
     }
     book.innerHTML='<p role="status">三度聖筊，正將心願寫入祈願簿……</p>'
     const current=await gardenAPI('view')
     if(!book.isConnected||owner!==auth.id())return
     if(current.prayer||current.ritual)return prayerPage(current,children)
     const recorded=await gardenAPI('pray',{completed:3})
     if(recorded.refresh)return refresh()
    }
    if(!book.isConnected||owner!==auth.id())return
    cups.disabled=true
    cups.querySelector('span').textContent='聖筊'
    saveCups(null)
    book.innerHTML='<p role="status">三度聖筊，娘娘已應了你的心願。且安心歸家，半日後留意主宅門前的動靜。</p><small>現實時間十二小時</small>'
   })
  }catch(err){
   if(book.isConnected){paint();warn(err)}
  }finally{locking=false}
 }
}
// Small painted objects share a viewBox so the same prop can sit on the mat or the shelf.
function plumSprig(){
 const petals=[[13,35,6],[33,20,5],[49,30,4],[60,10,4],[26,47,4],[67,22,2]]
 return '<svg class="plumSprig" viewBox="0 0 80 66" aria-hidden="true"><path fill="none" stroke="#805537" stroke-width="2" d="M-4 62L16 37L32 27L51 20L64 6M14 39L8 20M23 32L26 49M34 26L33 11M44 22L52 34M51 20L69 21"/>'+petals.map(([x,y,r])=>'<g transform="translate('+x+' '+y+')">'+[0,72,144,216,288].map(a=>'<circle transform="rotate('+a+')" cy="-'+r+'" r="'+r+'" fill="#bf6555" stroke="#fff1cd" stroke-width=".6"/>').join('')+'<circle r="'+r*.6+'" fill="#f0bb6c"/></g>').join('')+'</svg>'
}
async function gardenPage(page='room',key='',target='',back=()=>view(),note=''){
 if(local())return worldPage('home')
 const mark=++requestNo
 frame('<section>推開院門……</section>')
 try{
 const w=await gardenAPI('view',{target,kitchen:page==='plan'})
 if(mark!==requestNo||!d.open||owner!==auth.id())return
 const btn=gardenBtn,live=w.mine.filter(x=>!x.away),c=w.mine.find(x=>x.key===key),school=page==='school',am=w.myHouse
 if(page==='child'&&c&&!c.away)page='room'
 const chats=new Map()
 function childTalk(c){
  if(!chats.has(c.key)){
   const small=c.age<5,older=c.age>=11
   const topics=small?['想玩什麼？','數給我聽聽','今天開心嗎？']:older?['有什麼志向？','與朋友相處如何？','最近有煩惱嗎？']:['功課如何？','說說同窗','今天開心嗎？']
   const nature={
    沉靜:['我想靜靜看畫。','我喜歡一個人坐在窗邊看書。','有時話到了嘴邊，我還得想想，才能說清自己的意思。'],
    活潑:['陪我跑跑！','我一高興，話就說個不停。','我喜歡熱鬧，可也想學著聽別人把話說完。'],
    仁厚:['分你一半！','看到別人笑，我也跟著開心。','我常惦記別人，卻不好意思說自己也需要人陪。'],
    果敢:['我先來！','難一點才有意思，我還想再試一次。','我不怕走遠路，只怕自己太急，忘了問身邊人的心意。'],
    機敏:['我猜猜！','我想了個新法子，您聽聽看。','一件事想出好幾種解法，真要選時，反倒拿不定主意。'],
    灑脫:['去看雲嘛！','我想去院子裡看看風把葉子吹到哪兒了。','我想出去看看天地有多大，又捨不得家裡這一方小院。']
   }
   const personality=(nature[c.nature]||nature.沉靜)[small?0:older?2:1]
   const title=w.title||'您'
   const chat={topics,lines:[{who:'she',t:title+'，'+(small?'你來啦！':older?'今日得空嗎？我想跟您坐一會兒。':'我正想找您說說話呢！')}],last:''}
   chat.reply=t=>{
    const link=w.links.find(l=>l.key===c.key&&l.liked>0)
    const dream={mind:'做學問，把不懂的道理一個個弄明白',wu:'練好一身武藝，護送行人平安歸家',med:'學醫，讓人少受些病痛',wit:'學著經商，走一趟南北商路',art:'琢磨琴曲，把家鄉的聲音帶去遠方',tal:'走遍山河，把見聞寫成遊記'}[c.giftKey]
    const choose=(...a)=>a.find(x=>x!==chat.last)||a[0]
    let answer
    const previous=chat.topic
    chat.topic=''
    if(/吃|飯|餓|麵|粥|點心|饅頭|餃子|包子|湯圓/.test(t)||previous==='meal'&&/什麼|哪|好|走|一起|想要|可以|行吧|就這/.test(t)){
     chat.topic='meal'
     const food=t.match(/餃子|湯圓|麵條|饅頭|包子|白粥|雞腿|米飯|荷包蛋|青菜/)?.[0]
     if(food)answer=small?food+'！我要坐你旁邊吃！':'好呀，那就吃'+food+'吧。我去把碗筷擺好。'
     else if(/什麼|想吃|想要|哪樣/.test(t))answer=small?'我想吃麵麵，上面放一個蛋！':older?'想吃一碗熱湯麵，撒點蔥花就好。您想吃什麼？':'想吃熱騰騰的餃子！我能跟您一起包嗎？'
     else if(/不餓|不吃|吃飽/.test(t))answer=small?'那就等一下再吃嘛。':'那我替您留一碗，等餓了再吃。'
     else if(previous==='meal'&&/走|好|一起|可以/.test(t))answer=small?'牽著手去！我洗手手！':'這就來！我先洗手，您等我一下。'
     else answer=small?'好呀！我肚子都咕嚕咕嚕叫了！':older?'好，我去端菜。難得一家人坐下來，咱們慢慢吃。':'好呀！我去拿筷子，今天坐您旁邊。'
    }else if(/睡|歇息|晚安|困了/.test(t)){
     chat.topic='sleep'
     answer=small?'再講一個小故事，我就閉眼睛。':older?'好，我把書籤夾好就歇下。您也早些睡。':'我去鋪被子，您再陪我說兩句好嗎？'
    }else if(previous==='sleep'&&/好|嗯|可以/.test(t))answer=small?'想聽小兔子的故事！':'那我往裡挪挪，您坐這兒。'
    else if(previous==='dream'&&/為什麼|怎麼|為何|怎樣/.test(t))answer=c.giftKey==='med'?'看見人生病時，我總想知道怎樣能讓他好受些。':'每回做這些事，我連天色暗下來都沒有察覺。'
    else if(previous==='worry'&&/不會|沒關係|別怕|放心|支持|陪你/.test(t))answer='聽您這麼說，我就安心多了。那我再試一回。'
    else if(/抱抱|想你|愛你|喜歡你/.test(t))answer=small?'要抱抱！還要再抱一下！':older?'我也惦記著您。長大了，有些話反倒說得少了。':'我也想您！再陪我坐一會兒吧。'
    else if(small){
     if(/數|几|幾/.test(t))answer=choose('一、二、三……咦，還有一個！','五個！用一隻手就數完啦！')
     else if(/字|書/.test(t))answer=choose('「山」！尖尖的，像三個小山頭！','你寫一個，我也描一個，好不好？')
     else if(/玩|球/.test(t))answer=choose('想玩小球！你滾過來，我接住！','玩藏貓貓！我閉眼囉！')
     else answer=choose(personality,'你陪我，我就好開心！','再講個故事嘛。')
    }else if(/同窗|朋友|相處|夥伴/.test(t)){
     answer=link?choose('說起'+link.peer.name+'，我還記得初見那天。'+link.meeting,older?'和'+link.peer.name+'想法不同時，我想先聽聽對方的道理。':'下次遇見'+link.peer.name+'，我想帶本喜歡的書一起看。'):
      older?'我想結交能直說心裡話的人，哪怕偶爾意見不合。':'要是有人也愛聽故事，我就和他坐一塊兒！'
    }else if(/功課|讀書|書齋|學了|手札/.test(t)){
     answer=c.trained?choose('我還記得'+c.trained.name+'手札裡講的'+c.trained.label+'。想再練一遍給您看。',personality):
      choose(c.visit!=null?'上回在書齋讀的那一頁，我想再念給您聽。':'我想先把今天要讀的字認清楚，再試著背。',older?'比起背熟原文，我更想知道作者為何這樣寫。':'您考考我吧，忘了就給我一點提示！')
    }else if(older&&/志向|往後|將來|長大|夢想/.test(t))answer=choose('往後我想'+(dream||'多學一門本事')+'。','眼下還在摸索，我想先把'+(skillNames[c.giftKey]||'所學')+'的底子打好。')
    else if(/煩|心事|難過|擔心|害怕/.test(t))answer=choose(older?'大家問我將來要走哪條路。我有些想法，又怕選錯了讓您失望。':'有時候怕答錯，明明會的字也不敢念了。',personality)
    else if(/開心|心情|今天|今日/.test(t))answer=choose(older?'今日能和您這樣說話，心裡安定多了。':'今天最開心的，就是您肯坐下來聽我說話。',personality)
    else answer=choose(personality,older?'這件事我還想多聽聽您的看法。':'您再說一點嘛，我在聽呢。')
    if(!chat.topic&&/志向|往後|將來|長大|夢想/.test(t)&&older)chat.topic='dream'
    if(!chat.topic&&/煩|心事|難過|擔心|害怕/.test(t)&&!small)chat.topic='worry'
    chat.last=answer
    return answer
   }
   chats.set(c.key,chat)
  }
  return chats.get(c.key)
 }
 const chatLines=(c,lines)=>lines.map(l=>'<div class="chm '+l.who+'">'+(l.who==='she'?'<em>'+esc(c.name)+'</em>':'')+esc(l.t)+'</div>').join('')
 function talkPanel(c){
  const chat=childTalk(c)
  const tags=c.age<5?['玩耍','數數','心情']:c.age<11?['功課','同窗','心情']:['志向','朋友','心事']
  return '<div class="chlog" role="log">'+chatLines(c,chat.lines)+'</div><div class="chchips">'+chat.topics.map((t,i)=>'<button type="button" class="chc" data-ask="'+t+'">'+tags[i]+'</button>').join('')+'</div><form class="chinp"><input aria-label="與孩子談心" placeholder="想對孩子說些什麼？" autocomplete="off"><button type="submit" class="main">說</button></form>'
 }
 function childPanel(c){
  const seated=w.seated.includes(c.key),home=!seated&&!c.away,baby=c.age<3,young=c.age<5
  const actions=baby?['童謠哄睡',c.age===0?'玩彩球':'扶著學步','聞薄荷','藏貓貓','拍小鼓','抱一抱']:young?['認字','拍球','認花草','數數','拍小鼓','看圖說話']:['讀詩','習武','辨藥','弈棋','撫琴','看圖說書']
  const names={...Object.fromEntries(Object.keys(skillNames).map((k,i)=>[k,actions[i]])),...(baby?{feed:c.age===0?'餵奶':'餵米糊'}:{})}
  const main=baby?['feed','mind','tal']:young?['mind','wu','art']:['mind','art','med']
  const icons={feed:c.age===0?'milk':'bowl',mind:baby?'lamp':'book',tal:baby?'bundle':'book',wu:'ball',art:young?'drum':'strings',med:'leaf'}
  const props=main.map(k=>'<button type="button" data-grow="nurture" data-key="'+k+'">'+playObject(icons[k],c)+'<span>'+names[k]+'</span></button>').join('')
  const toy=c.age===0?['pat','輕撫','feather']:c.age===1?['wit','藏貓貓','peek']:baby?['ball','滾彩球','ball']:young?['med','認花草','leaf']:['tal','看圖說書','book']
  const extra=Object.keys(names).filter(k=>!main.includes(k)&&k!==toy[0]).map(k=>btn(names[k],'nurture',k)).join('')
  const hotspot=home?'<button class="matToy" type="button" '+(toy[0]==='pat'||toy[0]==='ball'?'data-play="'+toy[0]+'"':'data-grow="nurture" data-key="'+toy[0]+'"')+'>'+playObject(toy[2],c)+'<span>'+toy[1]+'</span></button>':''
  const location=c.studyHouse?'「'+esc(c.studyHouse)+'」':w.guests.find(x=>x.key===c.key)?.shared?'共讀書院':'內書房'
  const scene=c.away?'<div class="sapling">'+gardenArt(c)+'</div>':seated?'<div class="hRoom emptyCot"><span>孩子正在'+location+'讀書'+(c.studyHouse?'<br>'+btn('接回家','recall',c.key):'，待歸來')+'</span></div>':babyArt(c)
  const stats=Object.entries(skillNames).map(([k,n])=>'<div><dt>'+n+(k===c.giftKey?'<i aria-label="天資所長">長</i>':'')+'</dt><dd><progress value="'+Number(c[k])+'" max="100" aria-label="'+n+'"></progress><span>'+esc(c[k])+'</span></dd></div>').join('')
  const panels=[]
  if(home){
   panels.push(['care',baby?'照護':young?'啟蒙':'培養','<div class="careShelf">'+props+'</div><details class="otherCare"><summary>更多陪伴</summary><div>'+extra+'</div></details><small>每日首次教養，所選能力加一，上限 100。<br>之後仍可陪伴。</small>'])
   if(!baby)panels.push(['talk','談心',talkPanel(c)])
  }
  panels.push(['stats','六維','<div class="talentRoll"><header>天資所長 · '+esc(skillNames[c.giftKey])+'<span>容貌 '+esc(c.looks)+'　滿值 100</span></header><dl class="childStats">'+stats+'</dl>'+(c.trained?'<p>已受教於'+esc(c.trained.name)+' · '+esc(c.trained.label)+'</p>':'')+'</div>'])
  panels.push(['years','經年','<div class="yearBook">'+[c.memory,...(c.notes||[]),c.place].filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>'])
  const tabs=panels.map(([k,n],i)=>'<button type="button" data-child-tab="'+k+'" aria-pressed="'+(!i)+'" aria-controls="child-'+k+'">'+n+'</button>').join('')
  const body=panels.map(([k,,content],i)=>'<div id="child-'+k+'" data-child-panel="'+k+'" '+(i?'hidden':'')+'>'+content+'</div>').join('')
  const status=seated?(c.studyHouse?'訪學':'在讀'):c.away?'離家':'在家'
  const card=plumSprig()+'<b>'+esc(c.name)+'</b><span>'+c.age+' 歲'+(c.nature?'　·　'+esc(c.nature):'')+'</span><i>'+status+'</i>'
  const choose=live.length>1&&!c.away
  const plaque='<div class="childCard"><div>'+card+'</div></div>'+(choose?'<div class="siblings333">'+live.map((k,i)=>'<button data-grow="child" data-key="'+esc(k.key)+'" aria-pressed="'+(k.key===c.key)+'"><canvas width="112" height="112" data-face="'+i+'"></canvas><b>'+esc(k.name)+'</b><small>'+(w.seated.includes(k.key)?'在讀':'在家')+'</small></button>').join('')+'</div>':'')
  return '<div class="nurseryGrid"><div class="cotStage"><div class="cotView">'+scene+hotspot+'</div>'+plaque+'</div><div class="lessonBook"><div class="childTabs" role="group" aria-label="孩子資料">'+tabs+'</div>'+body+'</div></div>'
 }
 const bond=w.links.find(l=>l.key===key&&l.planning)
 if(page==='plan'&&!bond)return worldPage('feast')
 const nav=page==='ties'?templeNav('ties'):''
 const title={lineage:'家族名冊',room:'童房',child:c?.name,school:'書齋',ties:'確認姻緣',vows:'喜堂 · 登記婚事',call:'家中稱謂',plan:'備喜',receive:'主宅門前'}[page]
 let h='',react,menu=c?.menu?.slice()||[],robe=c?.robe||0
 /* star340 */
 if(page==='lineage'){
  back=()=>view(true)
  h=box('家主',esc(state.profile.surname+state.profile.name))+box('子女',w.mine.map(k=>'<p>'+childLabel(k)+'　'+esc(k.place||(w.seated.includes(k.key)?'正在書齋讀書':'在家'))+'</p>').join('')||'膝下尚無子女。')+game.album()
 }
 if(page==='call')h=box('孩子平日喚您「'+esc(w.title)+'」',btn('爹爹','title','爹爹')+btn('娘親','title','娘親')+'<details><summary>ⓘ　自訂家稱</summary><p>家傳漸厚，堂中也有了自家的稱謂。門第達書香世家後，可為孩子添一句專屬的家常稱呼。換季仍會沿用。</p></details>'+(w.tier>=3?'<input id="customCall" placeholder="題下家稱">'+btn('沿用此稱','title'):''))
 if(page==='temple')return prayerPage(w,live.length)
 if(page==='receive'){
  if(!w.prayer||w.prayer.waiting)return view()
  h='<img class="foundlingArt" src="./foundling317.webp" alt="錦被中安睡的嬰兒">'+box('門前襁褓','<p>門前傳來輕輕的啼哭聲。你推門一看，錦被裡竟躺著一名嬰兒，彷彿是上天賜予你的孩子。</p><label for="babyName">為孩子取名</label><input id="babyName" value="'+esc(state.profile.surname)+'">'+btn('迎入家門','receiveChild','',live.length>=w.limit)+(live.length>=w.limit?'<p>當季可養育 '+w.limit+' 人，家中已滿。襁褓仍會留在門前。</p>':''))
 }
 if(page==='room'){
 h='<div id="nurseryFocus"></div>'+(!live.length?empty(w.prayer?(w.prayer.waiting?'娘娘已應願，請靜候主宅門前的叩門聲。':'主宅門前傳來啼哭聲，快回莊園看看。'):'檐前風鈴輕響。可到廟宇的註生娘娘祠祈願擲筊。'):'')
 h+='<p class="cotCount">養育中 '+live.length+' 人　·　當季可養育 '+w.limit+' 人</p><div class="familyScrolls"><details><summary>家書 · '+w.letters.length+'</summary>'+ (w.letters.map(l=>'<article class="familyLetter"><b>'+esc(l.writer)+' 親筆</b><p>'+esc(l.body)+'</p></article>').join('')||'暫無新信。')+'</details>'
 h+='<details><summary>家譜</summary>'+(w.mine.filter(k=>k.away).map(k=>btn(k.name+' · '+k.place,'child',k.key)).join('')||'孩子尚未出門。')+game.album()+'</details>'
 h+='<details><summary>今日來訪</summary><div id="patBook"></div></details></div>'
 }
 if(page==='child'&&c)h=childPanel(c)
 if(school){

 const inner=am&&key!=='academy'
 const residents=w.guests.filter(k=>k.resident),visitors=w.guests.filter(k=>!k.resident)
 const full=!am&&visitors.length>=2
 const young='孩子尚幼，年滿五歲便可入學'
 const studying=residents.filter(k=>!k.shared),company=residents.filter(k=>k.shared)
 const list=inner?(studying.length?studying:[null]):[visitors[0],visitors[1],...company]
 const seats=list.map(k=>{
  const desk='<svg class="desk333" aria-hidden="true" viewBox="0 0 180 52"><path fill="#482515" d="M12 17h156v10H12zM18 26h10l-2 24H16zM152 26h10l2 24h-10z"/><path d="M4 22L20 4h140l16 18v5H4Z" fill="#985737" stroke="#552614"/><path stroke="#efb568" d="M6 22h168M18 31h144"/><path fill="#304d50" stroke="#dcc38c" d="M16 17l9-11h26l-4 11zM20 13l8-10h24l-4 10z"/><path fill="#ffebbd" stroke="#a98055" d="M51 18L60 4Q80 1 91 6Q102 1 122 4l9 14q-26-3-40 2-16-5-40-2M91 6v14"/><path stroke="#7e5a3c" stroke-dasharray="1 1" stroke-width="7" d="M64 10h19m16 0h18"/><ellipse cx="147" cy="12" rx="11" ry="4" fill="#272526"/><path d="M135 18l23-16" stroke="#e3bc72" stroke-width="3"/></svg>'
  return '<figure>'+(k?reader(k):'<button type="button" class="studyWindow" data-desk333="roll"><span>'+(am&&!inner?'迎候同窗':'入座展卷')+'</span></button>')+desk+'<figcaption>'+(k?(k.shared?(k.resident?'陪讀<br>':'訪客<br>'):'')+esc(k.name)+' · '+k.age+'歲':inner?'自家書案':'訪客空席')+'</figcaption></figure>'
 }).join('')
 const roll=live.map(k=>{
  if(k.age<5)return ''
  const here=w.seated.includes(k.key)
  if(here&&k.studyHouse)return '<div class="pupil"><span>'+childLabel(k)+'<small>在「'+esc(k.studyHouse)+'」讀書</small></span>'+btn('接回','recall',k.key)+'</div>'
  const pupil=residents.find(x=>x.key===k.key)
  const join=!inner&&pupil&&!pupil.shared
  const label=join?'加入陪讀':here?(pupil?.shared?'陪讀中':pupil?'內書房':'在外讀書'):full?'客席已滿':am&&!inner?'入座陪讀':'入座'
  return '<div class="pupil"><span>'+childLabel(k)+'</span>'+btn(label,join?'accompany':'study',k.key,full||here&&!join)+'</div>'
 })
 const peers=w.links.map(l=>'<article class="callingCard"><b>'+esc(l.peer.name)+' · '+esc(l.house)+'</b><small>與'+esc(w.mine.find(x=>x.key===l.key)?.name)+'　交情 '+l.liked+'</small><p>'+esc(l.meeting)+'</p>'+wbutton('致信'+l.house,'compose',l.player)+'</article>').join('')
 const letters=w.letters.map(l=>'<article class="studyLetter"><b>'+esc(l.writer)+' 親筆</b><p>'+esc(l.body)+'</p></article>').join('')
 const minor=live.filter(k=>k.age<5)
 const course=am?(inner?'年滿五歲皆可入座，不限自家人數。':'自家孩子可攜書陪讀，不占客席。'):w.teacher?'研讀'+esc(w.teacher.name)+'的手札，'+esc(w.teacher.label)+'加三。每人一生僅能向好友受教一次。':'此處未有手札，可與同窗相識。'
 const tab=(name,id,on)=>'<button type="button" data-wing="'+id+'" aria-pressed="'+on+'">'+name+'</button>'
 const tabs=am?'<div class="wings334">'+tab('內書房','',inner)+tab('共讀書院','academy',!inner)+'</div>':'<h3>共讀書院</h3>'
 const caption=inner?'內書房在讀 · '+studying.length+' 人':'訪客 '+visitors.length+'／2'+(visitors.length===2?' · 客席已滿':'')+'　陪讀 '+company.length+' 人'
 h=tabs+'<div class="studyLayout"><div class="studyView"><div class="seats'+(list.length>2?' many334':list.length===1?' solo334':'')+'">'+seats+'</div><p>'+caption+'</p></div><article class="studyScroll"><h3>'+(inner?'入學名冊':am?'陪讀名冊':'訪學名冊')+'</h3><p>'+course+'</p>'+
 (roll.join('')||(!minor.length?'家中尚無孩子。':''))+
 (minor.length?'<div class="underage">'+minor.map(childLabel).join('、')+'<br>'+young+'</div>':'')+
 '<small>臺灣午夜散學，家人可提前接回，屋主亦可送別。</small></article>'+
 '<div class="studyMenu"><details><summary>同窗名帖 · '+w.links.length+'</summary>'+(peers||'尚無同窗名帖。')+'</details><details><summary>信匣 · 家書 · '+w.letters.length+'</summary>'+(letters||'暫無新信。')+'</details>'+
 (am?'<details id="manage333"><summary>席位安排</summary>'+((inner?studying:[...visitors,...company]).map(k=>btn('送'+k.name+'返家','clear',k.key)).join('')||'尚無入座。')+'</details>':'')+'</div>'
 }
 if(page==='vows'||page==='ties')h=w.links.map((l,i)=>({l,i})).sort((a,b)=>Number(!!b.l.planning)-Number(!!a.l.planning)).map(({l,i})=>{
 if((page==='vows')!==!!l.planning)return ''
 const x=w.mine.find(k=>k.key===l.key)
 let controls
 if(x.away||l.away)controls='已各奔前程'
 else if(!l.liked)controls='各自讀書'
 else if(l.stage==null)controls=btn('遞定親帖','promise',i,x.bound)
 else if(l.stage===0)controls=(l.asked?'等候回音':btn('應允','agree',i))+btn('撤回或婉謝','release',i)
 else if(l.stage===2)controls=l.asked?'已請對方商議解約':btn('同意解約','release',i)
 else if(l.planning){
  controls=dateSlip(l,i,w)+'<p>已結親 · 自家'+(l.ours?'已備妥':'待備喜')+'，對方'+(l.theirs?'已備妥':'待備喜')+'</p><p>自家添禮 '+(x.paid||0)+' 點 · 對方添禮 '+(l.peer.paid||0)+' 點</p>'+btn(l.ours?'更改喜服與席面':'備喜服與席面','plan',x.key)+btn('查看最新進度','vows')
 }else controls=(Math.min(x.age,l.peer.age)<18?'已有婚約，待兩人年滿十八歲再議。':l.hesitate?'婚事待議。':l.stage===4&&l.asked?'等待對方確認結親。':btn(l.stage===4?'同意結親':'向對方確認結親','confirm',i))+btn('商量解約','ask',i)
 return box(esc(x.name)+' 與 '+esc(l.peer.name),'<p>'+esc(l.meeting)+'　交情 '+l.liked+'</p>'+(l.hesitate?'<p>「'+esc(w.title)+'，我願同這位故人做一輩子朋友，卻不願結為伴侶。還請您替我保密。」</p>':'')+controls)
 }).join('')||empty(page==='vows'?'尚無待登記的婚事。請由庭院到月老殿確認姻緣。':'兩家確認姻緣後，請由庭院前往喜堂擇日備喜。')
 if(page==='plan'&&c){
 h='<div class="sanDian fitting"><div id="bronzeMirror">'+weddingPic(c,robe)+'</div><button id="hanger" class="altar"><span class="altarTag">換衣</span></button><div class="verse" id="tryName">'+robeNames[robe]+'</div></div><div class="wScroll">自家'+(bond.ours?'已備妥':'待備喜')+'　對方'+(bond.theirs?'已備妥':'待備喜')+'</div><p>為'+esc(c.name)+'備喜 · 另一家替'+esc(bond.peer.name)+'置辦。</p><p>選好後請按「記下衣裳與席面」，兩家擇定的婚期當日，備妥即自動成婚。免費喜服與素席也可確認。</p>'+box('擇衣 · 全家共用','<div class="robes">'+robeNames.map((name,i)=>'<button data-grow="robe" data-key="'+i+'">'+weddingPic(c,i)+name+'<br><small>'+['素錦 · 無加成','幸福＋5<br>波折少 12.5%','幸福＋10<br>波折少 25%'][i]+'</small><br>'+(w.robes.includes(i)?(i===robe?'已選':'試穿'):w.prices[i]+' 輪迴點')+'</button>').join('')+'</div>')
 h+='<p>兩家所穿喜服的加成相加，婚後越少波折，越有機會圓滿。若原有兩成波折，兩人皆穿金繡便降為一成。金蘭宴、並蒂宴原已圓滿，只加幸福值。</p>'
 const stock=[...new Set([...(w.kitchen||[]).map(n=>'家廚 · '+n),...menu.filter(n=>n.startsWith('家廚 · '))])]
 h+=box('置辦酒席','<p>家廚上菜</p>'+(stock.map(n=>btn(n,'homeDish',n)).join('')||'先在本局廚房做好菜，放進行囊，再來這裡選。')+'<p>每家最多六道。點桌上的菜可撤回。記下席面才從行囊取菜，婚前撤菜再儲存即退回。兩家菜色合席，成婚後不退。</p><p>莊園備菜 · 不耗行囊食材</p>每道依次點三回，備料、下鍋、裝盤。<br>'+w.dishes.map(m=>btn(m,'cook',m)).join('')+'<div id="plated"></div><label><input type="checkbox" id="wineOpen" '+(c.publicFeast?'checked':'')+'> 大辦喜宴，當日邀全服入喜堂</label><p>'+btn('記下衣裳與席面','planSave')+'</p>')
 h+=box('添禮 · 已付 '+(c.paid||0)+' 點','<p>素席也可成婚。兩家各自決定，添禮計入後代家境。自願贈予孩子的點數不退還。</p><input type="number" min="1" id="amount">'+btn('添輪迴點','fund'))
 }
 if(page==='plan')h+=btn('回婚事登記','vows')
 const fromTemple=['vows','plan','ties'].includes(page)
 frame('<section class="gardenRoom'+(school?' studyHall':page==='room'||page==='child'?' nurseryHall':'')+'"><button id="guestBack">'+(fromTemple?'回廟宇':'回莊園')+'</button><h2>'+esc(title)+'</h2>'+(am?nav:'')+'<p role="status">'+esc(note)+'</p>'+h+'</section>',target?'好友書齋':page==='room'?state.profile.house+' · 童房':state.profile.house)
 find('#guestBack').onclick=fromTemple?templeCourt:back
 const node=find('.gardenRoom')
 paintBabyThumbs(node)
 if(school)refreshSeats334(node,w.until,()=>gardenPage(page,key,target,back))
 if(page==='room')api('nurseryRead').then(r=>{
 if(!node.isConnected)return
 find('#patBook').innerHTML=box('今日來訪',esc(r.pats.join('、')||'尚無人來訪')+'<p>好友摸摸在家的孩子，雙方各得一點，計入每日好友所得。</p>'+dailyMark(r.daily)+btn('領取 '+r.due+' 點','collectGarden','',!r.due))
 }).catch(warn)
 function focusChild(k){
  stopMotion()
  key=k.key
  node.querySelector('#nurseryFocus').innerHTML=childPanel(k)
  paintFaces(node,live)
  const emptyRoom=node.querySelector('.emptyCot')
  if(emptyRoom){
   const r=Math.min(8,w.tier)
   emptyRoom.style.backgroundImage=window.cotArt[0]
   emptyRoom.style.backgroundPosition=(r%3*50)+'% '+Math.floor(r/3)*50+'%'
  }
  react=w.seated.includes(key)?null:animate({...k,row:babyRow(k),room:Math.min(8,w.tier)})
 }
 if(page==='room'&&live.length)focusChild(live.find(x=>x.key===key)||live[0])
 if(page==='room'){
  const syncRoom=async()=>{
   if(!node.isConnected||!d.open||locking||owner!==auth.id())return
   try{
    const fresh=await gardenAPI('view')
    if(node.isConnected&&!locking&&owner===auth.id()&&(fresh.stamp!==w.stamp||fresh.seated.join()!==w.seated.join()||fresh.mine.some(p=>{const old=w.mine.find(x=>x.key===p.key);return old?.room!==p.room||old?.companion!==p.companion})||fresh.letters.length!==w.letters.length))gardenPage('room',key)
   }catch(e){if(node.isConnected)warn(e)}
  }
  const onFocus=()=>{if(!document.hidden)syncRoom()}
  window.addEventListener('focus',onFocus)
  const midnight=setTimeout(()=>{if(node.isConnected)gardenPage('room',key)},w.until+350)
  const watcher=new MutationObserver(()=>{
   if(!node.isConnected){clearTimeout(midnight);window.removeEventListener('focus',onFocus);watcher.disconnect()}
  })
  watcher.observe(d,{childList:true})
 }
 async function talk(input){
  if(locking||!input.trim())return
  const child=live.find(x=>x.key===key),form=node.querySelector('.chinp')
  if(!child||child.age<3||!form||w.seated.includes(key))return
  try{
   locking=true
   const fresh=await gardenAPI('talk',{own:key})
   if(!form.isConnected||owner!==auth.id())return
   if(!fresh.canTalk||fresh.age!==child.age)return gardenPage('room',key)
   const chat=childTalk(child)
   const result=window.FSLCHAT.input({k:'nursery',home:true,childReply:chat.reply},'text',input)
   chat.lines.push(...result.lines)
   const log=node.querySelector('.chlog')
   log.insertAdjacentHTML('beforeend',chatLines(child,result.lines))
   log.scrollTop=log.scrollHeight
   if(form.elements[0].value===input)form.reset()
   if(matchMedia('(max-width:799px)').matches)form.scrollIntoView({block:'nearest'})
  }catch(e){if(node.isConnected)warn(e)}finally{locking=false}
 }
 node.onsubmit=e=>{if(e.target.matches('.chinp')){e.preventDefault();talk(e.target.elements[0].value)}}
 if(school)for(const pane of node.querySelectorAll('.studyWindow'))pane.style.backgroundImage=window.cotArt[0]
 if(school){
  for(const tab of node.querySelectorAll('[data-wing]'))tab.onclick=()=>{if(!locking&&tab.getAttribute('aria-pressed')!=='true')gardenPage(page,tab.dataset.wing,target,back)}
  const menu=node.querySelector('.studyMenu')
  node.querySelector('.studyView').after(menu)
  node.querySelector('.studyLayout').append(node.querySelector('.studyScroll'))
  for(const desk of node.querySelectorAll('[data-desk333]'))desk.onclick=()=>scrollToPlace(node.querySelector(desk.dataset.desk333==='manage'?'#manage333':'.studyScroll'))
 }
 let preview=robe
 function tryRobe(i){
  preview=i
  find('#bronzeMirror').innerHTML=weddingPic(c,i)
  find('#tryName').textContent='試穿 · '+robeNames[i]
 }
 if(find('#hanger'))find('#hanger').onclick=()=>tryRobe((preview+1)%robeNames.length)
 const plate=()=>{if(find('#plated'))find('#plated').innerHTML=tableArt(menu)}
 for(const food of node.querySelectorAll('[data-grow=cook],[data-grow=homeDish]')){
  const n=mealTile(food.dataset.key)
  food.style.setProperty('--dishPos',n%6*20+'% '+Math.floor(n/6)*20+'%')
 }
 plate()
 node.onclick=async e=>{
 const toy=e.target.closest('[data-play]')
 if(toy&&!locking&&react){
  react(toy.dataset.play)
  node.querySelector('[role=status]').textContent=toy.dataset.play==='ball'?'彩球滾了過去，小手也跟著伸了出去。':'掌心輕輕撫過額頭，寶寶咯咯笑了。'
  return
 }
 const ask=e.target.closest('[data-ask]')
 if(ask)return talk(ask.dataset.ask)
 const childTab=e.target.closest('[data-child-tab]')
 if(childTab){
  const selected=childTab.dataset.childTab
  node.querySelectorAll('[data-child-tab]').forEach(tab=>tab.setAttribute('aria-pressed',String(tab===childTab)))
  node.querySelectorAll('[data-child-panel]').forEach(panel=>panel.hidden=panel.dataset.childPanel!==selected)
  if(selected==='talk'){const log=node.querySelector('.chlog');log.scrollTop=log.scrollHeight}
  if(matchMedia('(max-width:799px)').matches)node.querySelector('.lessonBook').scrollIntoView({block:'nearest'})
  return
 }
 const plateDish=e.target.closest('#plated .roundMeal>div')
 if(plateDish&&!locking){menu.splice([...plateDish.parentNode.children].indexOf(plateDish),1);plate();return}
 const b=e.target.closest('[data-grow]')
 if(!b||locking)return
 const {grow:k,key:v}=b.dataset
 if((k==='study'||k==='accompany')&&!live.some(x=>x.key===v&&x.age>=5)){node.querySelector('[role=status]').textContent='孩子尚幼，年滿五歲便可入學';return}
 if(page==='room'&&k==='child'&&live.some(x=>x.key===v)){
  e.stopPropagation()
  node.querySelector('[role=status]').textContent=''
  return focusChild(live.find(x=>x.key===v))
 }
 if(['child','room','school','temple','vows','plan'].includes(k))return gardenPage(k,v)
 if(k==='cook'||k==='homeDish'){
 if(menu.length>=6||menu.includes(v)){find('[role=status]').textContent=menu.includes(v)?'這道菜已上桌。':'六道已齊，請先撤下一道。';return}
 if(k==='homeDish'){menu.push(v);plate();return}

 if(menu.includes(v))return
 const steps=['備料','下鍋','裝盤']
 const j=Number(b.dataset.step||0)
 b.dataset.step=j+1;b.textContent=v+' · '+steps[j]
 if(j===2){menu.push(v);plate();b.textContent=v;b.dataset.step=0}
 return
 }
 const redraw=(msg,where=page,which=key)=>gardenPage(where,which,target,back,msg)
 let task=k,args={own:key},text='已記下。'
 if(k==='collectGarden'){const r=await api('nurseryRead');await window.fslVault.collect(r.earned,r.due);return redraw('已收下。')}
 if(k==='title')args.title=v||find('#customCall').value
 if(k==='receiveChild'){args.readyAt=w.prayer.readyAt;args.name=find('#babyName').value.trim();text='你將錦被裡的孩子抱進了家門。'}
 if(['study','accompany','clear'].includes(k)){args.own=v;args.target=target;args.companion=am&&key==='academy';text=k==='clear'?'已送孩子返家。':args.companion?'孩子攜書與同窗共讀。':'孩子坐到窗邊，輕輕翻開了書。'}
 if(k==='recall'){
  const pupil=live.find(x=>x.key===v)
  if(!pupil?.studyHouse)return
  args={own:v,room:pupil.room,stamp:w.stamp}
  text='已接'+pupil.name+'回家。'
 }
 if(k==='reserve')args.keep=!w.keep
 if(k==='nurture'){if(w.seated.includes(key))return;args.skill=v==='feed'?'tal':v;if(v==='feed')args.feed=true}
 if(k==='planSave'){task='plan';Object.assign(args,{matchToken:bond.matchToken,robe,menu,open:find('#wineOpen').checked})}
 if(page==='vows'||page==='ties'){
 const l=w.links[+v];args={own:l.key,peer:l.peer.key}
 if(k==='confirm'&&!await window.fslConfirm('兩家都確認後，婚約即定，雙方可各自備喜。要確認結親嗎？'))return
 if(k==='date'){
  const date=b.closest('.wScroll').querySelector('input').valueAsNumber/86400000
  if(!Number.isInteger(date))return warn(new Error('請選婚期。'))
  Object.assign(args,{date,matchToken:l.matchToken})
 }
 }
 try{
 locking=true;b.disabled=true
 if(k==='planSave'&&[...menu,...(c.menu||[])].some(x=>x.startsWith('家廚 · '))){
 await window.fslVault.silk({...args,task:'banquet'})
 return redraw('婚服與席面已記下，行囊已同步。','plan',key)
 }
 if(k==='robe'||k==='fund'){
 if(k==='robe')tryRobe(+v)
 const amount=k==='fund'?Number(find('#amount').value):w.prices[+v]
 if(k==='fund'||!w.robes.includes(+v)){
 if(!Number.isSafeInteger(amount)||amount<=0)return warn(Error('請填入正整數。'))
 if(!await window.fslConfirm('確認支付 '+amount+' 輪迴點？'))return
 await window.fslVault.silk({task:k==='robe'?'silk':'fund',own:key,matchToken:bond.matchToken,amount,robe:+v})
 if(k==='fund')return redraw('已添入孩子的安家禮。')
 w.robes.push(+v)
 }
 robe=+v
 for(const item of node.querySelectorAll('[data-grow=robe]')){const i=+item.dataset.key;item.lastChild.textContent=i===robe?'已選':w.robes.includes(i)?'試穿':w.prices[i]+' 輪迴點'}
 return
 }
 const r=k==='receiveChild'?await withPrayerLock(async()=>{
  const current=await gardenAPI('view')
  if(!node.isConnected||owner!==auth.id()||!current.prayer||current.prayer.waiting||current.prayer.readyAt!==w.prayer.readyAt)return null
  return gardenAPI('receiveChild',args)
 }):await gardenAPI(task,args)
 if(k==='receiveChild'&&!r)return node.isConnected&&view()

 if(!node.isConnected)return
 if(k==='nurture'){
 if(r.seated)return redraw('正在書齋讀書')
 react?.(v==='wu'&&live.find(x=>x.key===key)?.age===0?'ball':v)
 const kid=live.find(x=>x.key===key)
 const voice=kid.age<3?({mind:'唔……',wu:'呀、呀！',med:'咿呀？',wit:'咯咯咯！',art:'呀呀！',tal:'嗯……',feed:'啊嗚！'})[v]+'　':''
 const hint=node.querySelector('[role=status]')
 hint.textContent=voice+(r.text||'今日'+skillNames[args.skill]+'已有長進。');if(kid.age===0&&v==='wu')hint.textContent=hint.textContent.replace('扶著你的手，搖搖晃晃挪了兩步。','彩球滾到手邊，孩子伸手撥了撥。')
 if(!r.text){
  const fresh=await gardenAPI('view'),updated=fresh.mine.find(x=>x.key===key)
  if(updated&&node.isConnected){
   Object.assign(live.find(x=>x.key===key),updated)
   const tmp=document.createElement('div')
   tmp.innerHTML=childPanel(updated)
   for(const sel of ['#child-stats','.yearBook'])node.querySelector(sel).innerHTML=tmp.querySelector(sel).innerHTML
   hint.textContent=voice+updated.notes.at(-1)
  }
 }
 return
 }
 if(k==='confirm'&&page==='ties')return redraw('已回覆姻緣帖。兩家確認後，請由庭院到喜堂登記婚事。')
 if(k==='date'){
  const l=w.links[+v]
  if(args.date===w.stamp&&args.date===l.theirDate&&l.ours&&l.theirs)return worldPage('feast')
  return redraw('已落款，請核對兩家所選的婚期。')
 }
 if(k==='receiveChild')return gardenPage('child',r.child,'',back,text)
 return redraw(k==='planSave'?'已記下婚服與席面。':text,page,k==='planSave'||page==='child'||school||page==='room'?key:'')
 }catch(err){warn(err)}finally{locking=false;b.disabled=false}
 }
 }catch(err){if(mark===requestNo)warn(err)}
}
d.addEventListener('click',async e=>{
 const b=e.target.closest('[data-grow]')
 if(!b||b.closest('.gardenRoom'))return
 if(b.dataset.grow==='wine'){
 b.disabled=true
 try{await gardenAPI('wine',{target:b.dataset.key});b.textContent='已敬酒 · 一點待領，請至童房'}catch(err){warn(err)}
 }else gardenPage(b.dataset.grow)
})

 const left=(ms)=>ms>0?'尚餘 '+Math.ceil(ms/3600000)+' 小時':'已到期'
 const opts=(list,fn)=>list.map((a,i)=>'<option value="'+i+'">'+esc(fn(a))+'</option>').join('')
 function content(w){
  if(tab==='fair')return fairContent(w)
  const s=window.familyGame.status(),kin=w.kin.map(x=>({...x,p:JSON.parse(x.person)}))
  const mine=kin.filter(x=>x.owner===w.id&&!x.married),available=mine.filter(x=>x.expires>w.now)
  const self=id=>kin.find(x=>x.id===id)
  const pair=b=>esc(JSON.parse(b.first).name)+' × '+esc(JSON.parse(b.second).name)
  const baby=t=>{
   const a=JSON.parse(t.child),family=[t.leftId,t.rightId].includes(w.id)
   const had=w.tickets.some(o=>o.marriage===t.marriage&&(o.original||o.owner)===w.id)
   return box(a.name+' · '+(a.g==='f'?'女':'男'),'<p>'+pair(t)+'</p><small>容貌 '+a.looks+' · 資質 '+a.tal+' · 才藝 '+a.art+'<br>家境 '+a.wealth+' · 血脈 '+esc(a.blood||'隨雙親')+'</small><p>'+
    (t.owner===w.id?t.used?'已投生':t.held?'市集保管中':'<small>帖號 '+esc(t.id)+'</small><br>'+(s.canBirth?wbutton("以此帖投生","birth",t.id,"main"):'已收入莊園，待此生收卷再投生。'):t.owner?'已由別家迎回':had?'本家已迎回一人':wbutton(family?'迎入莊園':'認養此人','claim',t.id,'main'))+'</p>')
  }
  const menu=templeNav(tab)
  if(tab==='feast')return menu
  if(tab==='home')return rewardEnvelope(w)
  if(tab==='match')return menu+empty('滿十八歲可掛帖。兩家確認結親後，請由庭院前往喜堂登記婚事，婚期當日自動入喜堂。')+box('自家婚帖',mine.map(x=>desc(x.p)+'<small>'+(x.expires>w.now?'已掛帖':x.bound?'已有婚約':'未掛帖')+'</small> '+(x.expires>w.now?wbutton('撤帖','hide',x.id):x.bound?'':wbutton('掛帖','post',x.id))).join('')||'家中尚無適婚子女。')+
   box('百家姻緣',kin.filter(x=>x.owner!==w.id).map(x=>desc(x.p)+'<p>'+esc(x.p.memory)+'</p><p>住宅 '+x.p.home+' 兩 · 妝聘 '+x.p.gift+' 兩</p>'+ (available.map(y=>wbutton('替'+y.p.name+'遞帖','offer',y.id+':'+x.id)).join('')||'尚無合適的自家婚帖。')).join('')||'今日尚無其他人家掛帖。')
  if(tab==='offers')return menu+(w.offers.map(o=>box('庚帖 · '+left(o.expires-w.now),'<p>'+esc(self(o.a)?.p.name)+' 向 '+esc(self(o.b)?.p.name)+' 遞帖</p>'+(self(o.b)?.owner===w.id?wbutton('確認結親','accept',o.b+':'+o.a,'main'):'已遞出，靜候回音。')+wbutton('取消此帖','decline',o.id))).join('')||empty("暫無往來庚帖。"))
  const weddingLetter=b=>{
   const a=JSON.parse(b.first),z=JSON.parse(b.second),book=b.book
   if(!book)return '<details><summary>'+pair(b)+' · '+left(b.ready-w.now)+'</summary>紅燭初燃，翌日再來。</details>'
   const [title,...lines]=book.line
   const route=['《另一把鑰匙》','《兩副碗筷》','《桌角的缺口》','《信尾無名》','《兩本家規》','《明年花開》'].indexOf(title)
   const sad=route>=0&&route!==4
   const n=sad?(route===5?5:4):a.g===z.g?(a.g==='m'?2:3):route===4?1:Number.parseInt(b.id[0],16)%2||0
   const ink=sad?'#4c5154':'#902d26',edge=sad?'#999e9f':'#c48960',paper=sad?'#e8e9e6':'#fff5e2'
   const summary=sad?'故人箋':'花燭箋'
   const art='<div role="img" aria-label="'+['春日同遊','並肩看晚霞','琴笛相和','荷塘同舟','從此殊途','雨夜追思'][n]+'" style="aspect-ratio:3/1;margin:1em 0;background:url(./marriage.webp) '+(n%2*100)+'% '+(Math.floor(n/2)*50)+'%/200% 300%;border:1px solid '+edge+'"></div>'
   const half=Math.ceil(lines.length/2)
   return '<details style="margin:14px 0;padding:5px;border:4px double '+edge+';background:'+paper+'"><summary style="color:#fff8ea;background:'+ink+';padding:14px;cursor:pointer;letter-spacing:.08em">'+summary+'　'+pair(b)+'</summary><article style="padding:4%;color:'+ink+';line-height:2;font-family:serif"><div style="text-align:center">'+esc(title)+(book.happiness==null?'':'　幸福值 '+book.happiness)+'</div>'+lines.map((t,i)=>(i===half?art:'')+'<p style="color:'+ink+';text-indent:2em">'+esc(t)+'</p>').join('')+'<div style="text-align:right">兩家共存 · '+esc(a.name)+'與'+esc(z.name)+'</div></article><details><summary style="color:'+ink+'">翻閱兩家庚帖</summary>'+desc(a)+desc(z)+'</details></details><small>此卷共得 '+b.bonus+' 輪迴點，請至莊園領取。</small>'+w.tickets.filter(t=>t.marriage===b.id).map(baby).join('')
  }
  if(tab==='book')return menu+(w.books.map(weddingLetter).join('')||empty('成婚翌日，兩家各收一封附畫家書。'))

  if(tab==='birth'||tab==='adopt')return menu+empty(tab==='birth'?'同帳號可直接選帖，或輸入已持有的帖號。每家每段婚約只迎一人。獨生子女先到先得，兩日後未領者開放認養。':'收錄合傳送達兩日後仍未認領的孩子。每週可認養一人。')+
   (tab==='birth'?'<input id="ticketNo" placeholder="貼上我的投生帖號"><button id="lookupTicket">查帖</button><div id="foundTicket"></div>':'')+
   (w.tickets.filter(t=>tab==='birth'?t.owner===w.id||[t.leftId,t.rightId].includes(w.id):!t.owner&&![t.leftId,t.rightId].includes(w.id)).map(baby).join('')||'<p>尚無可閱的投生帖。</p>')
  if(tab==='mail')return lettersPage(w)
  if(tab==='trade')return tradeHouse(w)
  return box('茶樓風聞',w.news.map(x=>'<p>'+pair(x)+'　喜結連理。</p>').join('')||'近日風平浪靜。')
 }
 css.textContent+=`#familyHall .estateMap .school330{isolation:isolate;filter:drop-shadow(2px 4px 2px #462e2077) saturate(.87) contrast(.91);transform:translate(-50%,-57%) perspective(350px) rotateX(6deg)}
#familyHall .school330:after{content:"";position:absolute;z-index:-1;inset:75% -9% -5%;background:radial-gradient(ellipse,#4926048c,transparent 70%);mix-blend-mode:multiply}
#familyHall .estateMap[data-plan="0"] .school330{background:url(./cottage335.webp) center/100% 100% no-repeat;width:42%;height:19.6%;transform:translate(-50%,-57%);filter:drop-shadow(3px 5px 2px #41281382) saturate(.82) contrast(.95)}
#familyHall .estateMap[data-plan="0"] .school330:after{inset:75% -5% -3%;background:radial-gradient(ellipse,#412916aa 12%,transparent 71%);transform:rotate(-5deg)}
#familyHall>.courtyard .estateMap[data-plan="0"] button[data-spot="6"]{height:13%;width:32%;transform:translate(-50%,-16%)}
#familyHall .studyView .many334 .studyWindow span{letter-spacing:0;font-size:14px;padding:4px 2px}
#familyHall .studyScroll .pupil span{min-width:0;overflow-wrap:anywhere}
#familyHall .studyScroll .pupil button{flex:none}
#familyHall .emptyCot span{overflow-wrap:anywhere}
@media(orientation:landscape){
 #familyHall .estateMap[data-plan="0"] .school330{width:19%;height:30%;transform:translate(-50%,-52%)}
 #familyHall>.courtyard .estateMap[data-plan="0"] button[data-spot="6"]{width:15%;height:18%;transform:translate(-50%,-10%)}
}
#familyHall .audience .token333{width:1.36em;height:1.36em;display:block;margin:auto;color:#ffd596}
#familyHall .audience button.sceneObject[data-place=merit]{top:59%;height:18%;width:24%;left:1%}
#familyHall .audience button.sceneObject[data-place=record]{width:24%;top:78%;left:1%;height:20%}
#familyHall .audience button.sceneObject[data-place=paintings]{width:34%;top:76%;height:22%;left:33%;transform:none}
#familyHall .audience button.sceneObject[data-place=reward]{left:74%;width:25%;height:22%;top:76%}
#familyHall .audience button.sceneObject span:has(svg){font-size:clamp(14px,3.9cqw,18px);padding:2px 6px}
#familyHall .manorHall>details{scroll-margin-top:72px;margin:6px auto;max-width:680px}
#familyHall .portraitWalk>summary{cursor:pointer;line-height:44px}
#familyHall .curioGrid .curioPiece button small.curioRank{background:#833424!important;color:#ffedac!important;opacity:1!important;text-shadow:none}
#familyHall .grades333{display:flex;justify-content:center;gap:5px;flex-wrap:wrap;margin:10px auto}
#familyHall .grades333 button{margin:0;min-height:44px;padding:4px 10px}
#familyHall .grades333 [aria-pressed=true]{color:#ffedc5;background:#733524}
#familyHall .curioGrid [hidden]{display:none!important}
#familyHall .siblings333{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin-top:10px}
#familyHall .siblings333 button{display:grid;justify-items:center;align-content:start;gap:3px;background:none;box-shadow:none;border:0;border-bottom:2px solid transparent;margin:0;padding:4px 2px;width:54px;font:15px/1.2 var(--song);color:var(--room-text);white-space:normal;overflow-wrap:anywhere}
#familyHall .siblings333 button canvas{width:42px;height:42px;background:#eed6a6;border:2px solid #a78957;border-radius:50%}
#familyHall .siblings333 button[aria-pressed=true] canvas{box-shadow:0 0 0 2px #cf713c}
#familyHall .siblings333 button[aria-pressed=true]{border-color:#cf713c}
#familyHall .siblings333 button small{font:13px var(--song);color:inherit!important;opacity:1}
#familyHall .studyHall .studyView{background:linear-gradient(#062b26c9,#0a2321ef),url(./manor327.webp) right center/200% 100%;border-radius:4px;padding-top:20px}
#familyHall .studyHall .studyWindow{display:grid;width:100%;margin:0;padding:0;background-color:#785533;border-radius:49% 49% 3% 3%;background-repeat:no-repeat}
#familyHall .desk333{display:block;width:102%;margin:-10% -1% 0;position:relative;pointer-events:none;filter:drop-shadow(0 3px 2px #11090599)}
#familyHall .studyView figcaption{color:#ffebc1!important;font:16px var(--song)}
#familyHall .studyHall .studyMenu{gap:3px;justify-content:center}
#familyHall>section.studyHall .studyMenu details{padding:0;border:0;background:none}
#familyHall .studyMenu summary{display:grid;justify-items:center;gap:5px;cursor:pointer;min-height:48px;padding:8px 2px;font:15px var(--song);color:#ffe9b8!important;background:linear-gradient(#724629,#492819);border:3px double #cead72;list-style:none}
#familyHall .studyMenu summary:before{content:"";width:38px;height:24px;border:2px solid #c49660;box-shadow:0 2px 0 #2b170b;background:repeating-linear-gradient(90deg,#46574c 0 5px,#daba7c 5px 7px,#954439 7px 14px)}
#familyHall .studyMenu details:nth-child(2) summary:before{background:linear-gradient(32deg,transparent 48%,#865335 49% 51%,transparent 52%) left/50% 100% no-repeat,linear-gradient(-32deg,transparent 48%,#865335 49% 51%,transparent 52%) right/50% 100% no-repeat,#efd3a0}
#familyHall .studyMenu details:nth-child(3) summary:before{background:repeating-linear-gradient(0deg,#e6c991 0 4px,#ac7f50 4px 5px);border-inline:4px solid #a86d43}
#familyHall .studyScroll{scroll-margin-top:70px}
@media(min-width:800px){#familyHall .studyLayout{align-items:start;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}#familyHall .studyScroll{grid-column:2;grid-row:1/3}#familyHall .studyMenu{grid-column:1}}
#familyHall .tally333{display:block;letter-spacing:.2em;color:#ddb96c}
.lt #familyHall .tally333{color:#854121}
#familyHall .parlour .service:not(:empty){color:#503117;max-height:38vh;overflow:auto;font-family:var(--song)}
#familyHall .service .callingList{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(128px,100%),1fr));gap:0;margin:7px auto;max-width:490px;border-block:1px solid #ae8750}
#familyHall .service .callingList button{border:0;border-radius:0;border-bottom:1px dotted #ba9857;color:#612e1e;background:none;box-shadow:none;font:17px/1.55 var(--song);padding:7px;white-space:normal}
#familyHall .service .callingList button:before{content:"◇ ";color:#873c28}
:is(#familyHall,.shopOnline) #baz .bazBar{margin:8px auto 14px;display:flex}
:is(#familyHall,.shopOnline) #baz .bazBar input{flex:1;min-width:0}
:is(#familyHall,.shopOnline) #baz .bazTabs button{white-space:normal;min-height:44px}
:is(#familyHall,.shopOnline) #baz .bazTabs button:last-child{flex:1.65}
:is(#familyHall,.shopOnline) #baz .mobile333,:is(#familyHall,.shopOnline) #baz .goods333{display:none}
@media(max-width:700px){
:is(#familyHall,.shopOnline) #baz table[aria-label="市集貨單"] :is(colgroup,thead){display:none}
:is(#familyHall,.shopOnline) #baz table[aria-label="市集貨單"],:is(#familyHall,.shopOnline) #baz table[aria-label="市集貨單"] tbody{display:block;background:none;box-shadow:none;border:0}
:is(#familyHall,.shopOnline) #baz table[aria-label="市集貨單"] tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(84px,auto) 60px;grid-template-areas:"goods price deal" "who qty deal";align-items:center;gap:2px 5px;padding:9px 8px;margin:9px auto;background:linear-gradient(110deg,#fff8e8,#f2e4c5);border-block:1px solid #af935d;box-shadow:0 3px 6px #28180322;color:#493322}
:is(#familyHall,.shopOnline) #baz table[aria-label="市集貨單"] td{padding:0;border:0;line-height:1.55;min-width:0}
:is(#familyHall,.shopOnline) #baz td:first-child{grid-area:goods}
:is(#familyHall,.shopOnline) #baz td:nth-child(2){grid-area:who;font-size:14px;text-align:left}
:is(#familyHall,.shopOnline) #baz td:nth-child(3){grid-area:qty}
:is(#familyHall,.shopOnline) #baz td:nth-child(4){grid-area:price}
:is(#familyHall,.shopOnline) #baz td:nth-child(5){grid-area:deal}
:is(#familyHall,.shopOnline) #baz table[aria-label="市集貨單"] tr:has(.stock[open]),:is(#familyHall,.shopOnline) #baz table[aria-label="市集貨單"] tr:has([colspan]){grid-template-areas:"goods goods goods" "who price deal" "qty price deal"}
:is(#familyHall,.shopOnline) #baz .mobile333{display:inline}
:is(#familyHall,.shopOnline) #baz .stock summary{display:flex;align-items:center;gap:7px;font-size:16px}
:is(#familyHall,.shopOnline) #baz .goods333{display:grid;place-items:center;flex:none;width:45px;height:45px;background:#ebdbb9;border-radius:50%}
:is(#familyHall,.shopOnline) #baz .goods333 :is(svg,img,canvas){max-width:43px;max-height:43px}
:is(#familyHall,.shopOnline) #baz table[aria-label="市集貨單"] button{min-height:44px;margin:0}
}
#familyHall>.courtyard .estateMap[data-plan] button[data-spot]{height:9%;min-height:44px;transform:translate(-50%,-18%);width:24%}
#familyHall>.courtyard .estateMap[data-plan] button[data-spot="5"]{height:11%;width:32%}
#familyHall>.courtyard .estateMap[data-plan] button[data-spot="1"]{height:9%;transform:translate(-50%,-16%)}
@media(orientation:landscape){
 #familyHall>.courtyard .estateMap[data-plan] button[data-spot]{width:13%;height:14%;transform:translate(-50%,-29%)}
 #familyHall>.courtyard .estateMap[data-plan] button[data-spot="1"]{height:14%;transform:translate(-50%,-29%)}
 #familyHall>.courtyard .estateMap[data-plan] button[data-spot="6"]{height:15%;transform:translate(-50%,-16%)}
 #familyHall>.courtyard .estateMap[data-plan] button[data-spot="5"]{height:13%;width:16%;transform:translate(-50%,-19%)}
}
#familyHall .parlour .service .mailDraft{display:grid;gap:6px;max-width:460px;margin:auto}
#familyHall .parlour .service .mailDraft :is(textarea,select){width:100%;box-sizing:border-box;background:#fff9e7;color:#3c2918}
#familyHall .parlour .service :is(label,strong,h3,.teaTray,.mailNote,.mailNote p,.mailNote b){color:#54331e!important}
#familyHall .parlour .service :is(.mailNote,.teaTray,.kinbox){background:transparent}
#familyHall .parlour .service .mailDraft textarea{line-height:1.8;background:repeating-linear-gradient(#fff5dc 0 1.74em,#d6bd88 1.74em 1.8em)}
:is(#familyHall,.shopOnline) #baz .bazTabs button:last-child{flex:1.5}
:is(#familyHall,.shopOnline) #baz .bazBar button{min-height:44px}
#familyHall .parlour .teaSlip[hidden]{display:none!important}
`
 function displayCase(relics,own=false){
  const art=relics.map(x=>{
   const r=x.item?JSON.parse(x.item):x
   return showTreasure(r.name,r.author?'原主 · '+esc(r.author):'')
  }).join('')
  const ranks=[...new Set(relics.map(x=>window.familyGame.curio?.((x.item?JSON.parse(x.item):x).name)?.rank).filter(Boolean))]
  const filter=relics.length>4&&ranks.length>1?'<nav class="grades333">'+['全部',...ranks].map((r,i)=>'<button aria-pressed="'+(!i)+'" data-rank333="'+(i?esc(r):'')+'">'+esc(r)+'</button>').join('')+'</nav>':''
    return box('歷代珍藏',(own?'<div class="curioTools"><button id="arrange" class="main">布置展櫃</button></div>':'')+filter+(art?shelf(art):empty(own?'從已解鎖的奇珍圖鑑挑選藏品，為歷世珍藏留一席之地。':'閣中尚未陳列奇珍。')))
 }
 d.addEventListener('click',e=>{
  const b=e.target.closest('[data-rank333]')
  if(!b)return
  for(const item of b.parentNode.children)item.setAttribute('aria-pressed',item===b)
  for(const piece of b.parentNode.nextElementSibling.children)piece.hidden=!!b.dataset.rank333&&piece.dataset.grade!==b.dataset.rank333
 })
 async function treasureRoom(){
  const n=++requestNo
  tab='treasure'
  const paint=html=>{
   frame('<section class="relicRoom"><button id="hReturn">回莊園</button>'+curioBanner+html+'</section>')
   find('#hReturn').onclick=()=>{if(!locking){requestNo++;view()}}
  }
  if(local()){paint(empty('請登入 Google，便可在莊園布置歷代珍藏。'));return}
  paint(empty('正在翻閱藏品圖錄…'))
  const current=()=>d.open&&n===requestNo&&owner===auth.id()
  function draw(data,message=''){
   paint((message?'<p role="status">'+message+'</p>':'')+displayCase(data.relics,true))
   find('#arrange').onclick=()=>{
    const picks=data.relics.map(x=>JSON.parse(x.item).id)
    const cards=data.library.map(r=>showTreasure(r.name,'<button data-pick="'+esc(r.id)+'"></button>')).join('')
    paint(box('布置展櫃',empty('依選取順序陳列，點擊藏品可鑑賞。撤下後仍保留圖鑑紀錄，隨時都能重新擺放。')+(cards?shelf(cards):empty('圖鑑還沒有藏品。取得奇珍並完成同步後再來看看。')))+
     '<div class="curioTools edit"><button id="leaveCase">取消</button><button id="saveCase" class="main">保存陳列</button></div>')
    const refresh=()=>{
     for(const b of d.querySelectorAll('[data-pick]')){
      const i=picks.indexOf(b.dataset.pick)
      b.setAttribute('aria-pressed',String(i>=0))
      b.textContent=i>=0?(i+1)+' · 撤下':'陳列'
     }
     find('#saveCase').disabled=!cards
    }
    refresh()
    for(const b of d.querySelectorAll('[data-pick]'))b.onclick=()=>{
     if(locking)return
     const id=b.dataset.pick,i=picks.indexOf(id)
     if(i<0)picks.push(id);else picks.splice(i,1)
     refresh()
    }
    find('#leaveCase').onclick=()=>{if(!locking)draw(data)}
    find('#saveCase').onclick=async ev=>{
     if(locking||!current())return
     locking=true;ev.currentTarget.disabled=true
     try{
      const next=await getWorld('exhibit',{ids:picks})
      if(current())draw(next,'展櫃已更新，共陳列 '+next.relics.length+' 件。')
     }catch(e){if(current()){refresh();warn(e)}}finally{locking=false}
    }
   }
  }
  try{
   await window.fslVault.flush()
   if(!current())return
   const data=await getWorld('exhibit')
   if(current())draw(data)
  }catch(e){if(current()){paint(wbutton('重新整理','go','treasure'));warn(e)}}
 }
 async function worldPage(page='home',returnTo=null){
  if(!auth.id())return
  if(page==='feast'&&!local())return feastPage()
  if(page==='treasure')return treasureRoom()
  if(page==='friends'&&!local())return friendsPage('list')
  if(page==='market'&&!local()){marketMode='sell';marketOffset=0;marketQuery='';return marketPage()}
  if(local()&&page==='fair'){
   frame('<section><h2>天下盛會</h2><p>每週輪比資質、才藝、容貌。每家可免費派一人，取本週能力的八成加上臨場 0 至 20 分，前二十名登榜。</p><p>請回封面登入 Google，建立莊園，即可由家主親赴。每週僅可參加一次。</p></section>')
   return
  }
  if(local()){
   frame('<section><h2>家門往來</h2><p>請回封面登入 Google，建立本尊後再來。訪客進度仍可留在本機。</p></section>')
   return
  }
  const n=++requestNo
  tab=page
  frame('<section><p>展卷中…</p></section>')
  try{
   if(page==='fair')await window.fslVault.flush()
   const w=await getWorld(page==='fair'?'fairRead':'read')
   if(page==='fair'&&(window.fslVault.pending()||window.fslVault.busy()))w.note='進度尚未同步，顯示上次雲端名單。 '+w.note
   if(!d.open||requestNo!==n||owner!==auth.id())return
   worldData=w
   if(['match','offers'].includes(page)){
    frame('<section class="templeCourt"><button id="mapBack">回廟宇</button>'+templeArt('月老殿') +content(w)+'</section>','月老殿')
    find('#mapBack').onclick=templeCourt
   }else if(['book','birth','adopt','home'].includes(page)){
    frame('<section class="familyArchive"><button id="mapBack">回主宅</button><h2>'+pages[tab]+'</h2>'+content(w)+'</section>','主宅')
    find('#mapBack').onclick=()=>view(true)
   }else if(['fair','trade','news'].includes(page)){
    frame('<section class="outTown"><button id="mapBack">返回</button>'+content(w)+'</section>',page==='trade'?'合夥商號':pages[page])
    bindTown(page,w)
   }else frame(banner(state.profile)+'<section><footer>'+wbutton('回莊園','back')+'</footer><h2>'+pages[tab]+'</h2>'+content(w)+'</section>')
   if(tab==='birth')find('#lookupTicket').onclick=()=>{
    const no=find('#ticketNo').value.trim(),a=w.tickets.find(t=>t.owner===w.id&&t.id===no)
    find('#foundTicket').innerHTML=!a?'未找到名下投生帖。':a.used?'此帖已用。':a.held?'此帖尚在市集。':!window.familyGame.status().canBirth?'請於此生收卷後再來。':wbutton('投生為'+JSON.parse(a.child).name,'birth',a.id)
   }
   if(tab==='mail'){
    openedLetters(w)
    const back=returnTo||(()=>pavilion())
    find('.teaTray').closest('section').mailReturn=back
    find('#hClose').onclick=()=>{if(!locking)back()}
   }
   else {paintNotices();updateNotices()}
   for(const a of d.querySelectorAll('[data-home],[data-gift]'))a.onchange=()=>{
    const f=a.closest('article'),cost=+f.querySelector('[data-home]').value + +f.querySelector('[data-gift]').value
    f.querySelector('[data-total]').textContent='共 '+cost+' 兩'+(cost>window.familyGame.status().money?' · 銀兩不足':'')
   }
   return true
  }catch(e){
   if(d.open&&requestNo===n&&owner===auth.id()){
    frame('<section><p>暫時無法更新，請先重看結果再操作。</p>'+wbutton('重新整理','go',page)+wbutton('回莊園','back')+'</section>')
    warn(e)
   }
   return false
  }
 }
 d.addEventListener('click',async e=>{
  const b=e.target.closest('[data-cmd]')
  if(!b||locking||b.disabled||!d.open||owner!==auth.id())return
  const {cmd,val}=b.dataset,[first,second]=val.split(':'),w=worldData
  if(cmd==='go')return worldPage(val)
  if(cmd==='back')return openHall()
  if(cmd==='compose'){
   if(w&&tab==='mail'&&!b.closest('.guestLinks'))return composeLetter(w.friends,val,w.daily,b.closest('section').mailReturn,b.closest('.service'))
   b.disabled=true
   try{const result=await getWorld('read');if(b.isConnected)composeLetter(result.friends,val,result.daily)}
   catch(err){if(b.isConnected)warn(err)}finally{b.disabled=false}
   return
  }
  if(cmd==='cot')return friendsPage('cards')
  locking=true;b.disabled=true
  try{
   if(cmd==='tea'){
    await window.fslVault.tea(val)
    await worldPage('mail')
    if(d.open&&tab==='mail'&&find('.teaTray'))find('.teaTray').insertAdjacentHTML('afterbegin','<p role="status">桂花糕已收入當世行囊。</p>')
    return
   }
   if(cmd==='visitHall'){
    const a=await getWorld('cabinet',{target:val});if(val!==w.id)getWorld('visit',{target:val,kind:'拜訪'}).catch(()=>{})
    frame(banner(JSON.parse(a.profile))+'<section>'+showOwner(JSON.parse(a.profile))+wbutton('返回','go',tab)+displayCase(a.relics)+box('畫像長廊',gallery(a.lives.map(x=>JSON.parse(x.entry))))+'</section>')
    return
   }
   if(cmd==='collect')await window.fslVault.collect(w.reward.earned,w.reward.due)
   else if(cmd==='contest'){
    const c=w.candidates.find(x=>x.key===val)
    if(!c||!await window.fslConfirm('確定由'+c.name+'赴會？本週選定後不能換人，能力以此刻為準。完賽同分者依交卷先後排名，姓名及成績可能公開登榜。'))return
    await getWorld('contest',{own:val,week:w.week,version:329})
   }else if(cmd==='birth'){
    if(!await window.fslConfirm('用掉這張投生帖，開始新人生？'))return
    await window.familyGame.change({act:cmd,t:w.tickets.find(t=>t.id===val)})
    d.close();return
   }else if(cmd==='letter'){
    const detail={赴宴:'今夜松風正好，攜一壺清茶前來。',書信:'庭前花發，忽念故人。近來起居可安？',世交:'願兩家長相往來，世世相知。',雅宴:'後園設小宴，盼君攜茶來聚。',賀禮:'送上一枝新梅，願滿庭春色。',回禮:'承蒙厚意，回贈一盞春茶。'}[second]
    if(!await window.fslConfirm('送出'+second+'？'+detail))return
    await getWorld('visit',{target:first,kind:second,detail,invite:val.split(':')[2]})
    if(second==='赴宴'&&b.closest('section')?.mailReturn)return await b.closest('section').mailReturn('已品茶，桂花糕可至驛站領取。')
    tab='mail'
   }else{
    if(cmd==='accept'&&!await window.fslConfirm("確認兩家結親？婚約確定後，兩家各自擇日、記下喜服與菜色，婚期當日備妥即自動成婚。"))return
    if(cmd==='claim'&&!await window.fslConfirm('同一段婚約只能迎回一人，確定認領？'))return
    await getWorld(cmd,cmd==='accept'||cmd==='offer'?{own:first,target:second}:{target:val,own:val,index:+val})
    if(cmd==='accept')tab='offers'
    if(cmd==='offer')tab='offers'
    if(cmd==='claim')tab='birth'
   }
   if(await worldPage(tab)&&d.open&&cmd!=='contest'){
    const hint=document.createElement('div');hint.className='posted';hint.setAttribute('role','status')
    hint.textContent=cmd==='letter'?(second==='赴宴'?'賓主盡歡，兩家各得一份桂花糕，可在驛站領取。':second+'已送達。'):'已辦妥。'
    find('section').prepend(hint)
   }
  }catch(err){warn(err);find('[role=alert]')?.scrollIntoView({block:'nearest'})}
  finally{locking=false;b.disabled=false}
 })
 window.eventGate=gate
 async function gate(page){
  if(d.open||!auth.id())return
  await openHall()
  if(d.open&&page&&(state?.profile||local()&&page==='fair'))await worldPage(page)
 }
 css.textContent+=`
 #familyHall:has(.relicRoom){background:radial-gradient(ellipse at 50% 25%,#fffdf3 15%,transparent 75%),linear-gradient(130deg,#e2ebe1,#f4eddb 60%,#e5eadd)}
 #familyHall .relicRoom{padding-bottom:52px}
 #familyHall .curioView{position:relative;isolation:isolate;overflow:hidden;border-radius:6px 6px 42% 42%/6px 6px 9% 9%;margin:8px auto 24px;height:clamp(138px,24vw,224px);display:grid;place-content:center;text-align:center;box-shadow:0 4px 12px #35554120}
 #familyHall .curioView svg{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
 #familyHall .curioView h2{margin:0 0 5px;font:500 clamp(31px,5vw,50px)/1.45 var(--serif);letter-spacing:.26em;text-indent:.26em;color:#203e38}
 #familyHall .curioView span{font-size:clamp(12px,1.6vw,15px);color:#5e4d33;text-shadow:0 1px 4px #fff}
 #familyHall .relicRoom .kinbox{border:none;padding:0;margin:0 0 32px}
 #familyHall .relicRoom h3{display:flex;align-items:center;justify-content:center;gap:14px;letter-spacing:.22em;font-size:20px;margin:0 0 12px;border:none;padding:0}
 #familyHall .relicRoom h3:before,#familyHall .relicRoom h3:after{content:"";height:7px;flex:1;background:linear-gradient(90deg,transparent,#b79555) center/100% 1px no-repeat;border-right:4px double #ad8a4d}
 #familyHall .relicRoom h3:after{transform:rotate(180deg)}
 #familyHall .relicRoom p{max-width:34em;margin:0 auto 16px;color:#5c5947;text-align:center;text-wrap:balance;line-height:1.9;font-size:15px}
 #familyHall .relicRoom .poem{border:1px solid #ba9a5d52;outline:1px solid #ba9a5d52;outline-offset:-5px;border-radius:5px;padding:20px;background:linear-gradient(120deg,#f2e7cf70,#fffdf49c,#e3ebe27d);font-style:normal}
 #familyHall .curioTools{display:flex;justify-content:center;gap:12px;padding:10px 0 16px}
 #familyHall .curioTools.edit{position:sticky;bottom:0;background:#faf6eaf2;border-top:1px solid #bcab83;z-index:2}
 #familyHall .curioTools button{max-width:200px;min-height:44px;border-radius:25px;letter-spacing:.12em}
 #familyHall .curioFoot [aria-pressed=true]{color:#704323;background:#faecd3;border-color:#bb9860;padding-inline:12px}
 #familyHall .medalLine{max-width:460px;margin:auto;border-block:1px solid #bda77466;padding:8px}
 #familyHall .medalLine summary{display:flex;align-items:center;gap:15px;cursor:pointer;color:#234c45;font-size:18px}
 #familyHall .medalLine summary:after{content:"＋";margin-left:auto}
 #familyHall .medalLine[open] summary:after{content:"−"}
 #familyHall .curioGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,154px),1fr));gap:16px}
 #familyHall .curioPiece{position:relative;text-align:center;border:1px solid #bfa67694;border-radius:80px 80px 5px 5px;background:linear-gradient(#fcf8e8,#f5ecda);box-shadow:inset 0 0 0 4px #fff9ec,inset 0 0 0 5px #c0a56857,0 4px 10px #65563712;overflow:visible}
 #familyHall .curioPiece [data-curio]{display:block;width:100%;background:none;border:0;padding:14px 4px 5px;color:#254c43;font-size:17px;letter-spacing:.06em}
 #familyHall .curioMoon{width:min(85%,138px);aspect-ratio:1;display:grid;place-items:center;margin:0 auto 10px;border:4px double #dbbf82;border-radius:50%;background:radial-gradient(ellipse at 50% 33%,#68978a,#214e49 68%,#173432);box-shadow:inset 0 0 14px #142f2da6}
 #familyHall .curioMoon svg{width:68%;height:auto;filter:drop-shadow(0 5px 3px #14272280);transition:transform .35s}
 #familyHall [data-curio]:hover svg{transform:translateY(-4px) scale(1.06)}
 #familyHall .curioPiece .curioRank{position:absolute;top:12px;right:4px;writing-mode:vertical-rl;font-size:13px;letter-spacing:.15em;color:#fff4d8;background:#984635;border:3px double #f9e5ba;padding:5px 3px;border-radius:4px}
 #familyHall .curioFoot{margin:0 10px 12px;font-size:14px;color:#726044;overflow-wrap:anywhere}
 #familyHall .curioFoot button,#familyHall .curioDetail button{min-height:42px;padding:4px 24px;border-radius:30px;background:#28544a;border:3px double #cfb476;letter-spacing:.16em;color:#fff4da}
 #familyHall .curioDetail{width:min(88vw,390px);max-height:88dvh;text-align:center;background:linear-gradient(#e3ecdf,#fff9eb 69%);color:#433d31;border:5px double #b59c65;padding:24px;border-radius:10px;box-shadow:0 18px 60px #081e1a66}
 #familyHall .curioDetail::backdrop{background:#102923a8;backdrop-filter:blur(4px)}
 #familyHall .curioDetail .curioMoon{width:min(55%,190px);margin:18px auto}
 #familyHall .curioDetail p{text-align:left;line-height:2;margin:15px auto}
 @media(max-width:530px){#familyHall .curioGrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#familyHall .curioView svg{width:100%}#familyHall .curioPiece [data-curio]{font-size:16px}}
 #familyHall .kinrow{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}
 #familyHall .kinbox{padding:10px 0;overflow-wrap:anywhere}
 #familyHall .kinbox button{margin:4px}
 #familyHall .kinbox .owner{margin:10px 0}
 #familyHall .kinbox .portrait{width:82px;height:94px;min-width:82px}
 #familyHall .kinbox h2{font-size:19px}
 #familyHall .kinbox select{margin:3px 0 8px}
 #familyHall .kinbox+article{border-top:1px solid #cebb90}
 #familyGate.familyRoll,.familyRoll{display:block;position:relative;isolation:isolate;overflow:hidden;padding:13px 18px;width:100%;min-height:77px;text-align:left;border:1px solid #af905d;background:#204139;border-radius:6px;color:#fff5d6;font:18px/1.55 serif;letter-spacing:.1em;cursor:pointer;margin:8px 0}
 #familyGate.familyRoll:before{display:none}
 .familyRoll .inkBand{position:absolute;inset:0;z-index:-2;margin:0;height:100%}
 .familyRoll:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#173830ed,#264a3a88 58%,transparent);z-index:-1}
 .familyRoll small{display:block;font:13px/1.6 serif;color:#f8e6c6}
 `
 function tile(label,page,sub){
  const b=document.createElement('button');b.className='familyRoll'
  b.innerHTML=game.banner(0)+esc(label)+' ›<small>'+esc(sub)+'</small>'
  b.disabled=!auth.id();b.onclick=()=>gate(page);return b
 }
 window.familyNav=(we,ya,root,back,s)=>{
  if(we==='me'){
   const leaf=root.querySelector('.leaf'),first=leaf.querySelector('.card')||leaf.firstElementChild
   first?.after(tile("莊園",null,"家印 · 門望 · 歷代名人"))
  }
  if(back&&ya==='market')window.fslShopTabs(root.querySelector('.shopSplit'))
  else if(back&&route[ya]){
   const b=tile(title[ya]||pages[route[ya]],route[ya],"宗族往來 · 不耗精力")
   back.parentElement.after(b)
  }
  if(we==='fam'&&s.departed?.length){
   const a=document.createElement("details")
   a.innerHTML="<summary>離家自立 · "+s.departed.length+" 人</summary>"+s.departed.map(x=>'<p>'+esc(x.name)+' · '+Number(x.age)+' 歲送往月老祠</p>').join('')
   root.querySelector('.leaf').append(a)
  }
 }
 let notices={},noticeSerial=0
 function paintNotices(){
  const {requests,mail,cakes,n}=auth.id()?notices:{}
  const social=mail||cakes||requests
  for(const [sel,lit] of [['#familyGate',social||n],['#playerFriends',social],['#familyHall [data-page=mail],#familyHall [data-val=mail]',mail||cakes],['#familyHall [data-page=requests]',requests],['#familyHall .myCourt [data-spot="4"] .manorPlaque',social],['#familyHall .myCourt [data-spot="2"] .manorPlaque',n]]){
   for(const el of document.querySelectorAll(sel)){
    el.toggleAttribute('data-manor-dot',!!lit)
    if(lit)el.setAttribute('aria-description','有新消息或待辦')
    else el.removeAttribute('aria-description')
   }
  }
 }
 async function updateNotices(){
  const current=auth.id(),seq=++noticeSerial
  if(!current)return
  try{
   const info=await getWorld('notice')
   if(seq!==noticeSerial||current!==auth.id())return
   notices=info;paintNotices()
   return info
  }catch{}
 }
 function openedLetters(w){
  const stamp=Math.max(0,...w.mail.filter(x=>x.recipient===w.id).map(x=>x.stamp))
  notices.cakes=w.feast.cakes
  if(stamp>w.feast.seen)getWorld('seenMail',{until:stamp}).then(updateNotices).catch(()=>{})
  else updateNotices()
 }
 window.addEventListener('fslIdentity',()=>{noticeSerial++;notices={};paintNotices();if(!document.querySelector('#familyGate'))updateNotices()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateNotices()})
 setInterval(()=>{if(!document.hidden&&auth.id())updateNotices()},90000)
 let lastBtn
 new MutationObserver(()=>{const b=document.getElementById('playerFriends');if(b!==lastBtn){lastBtn=b;paintNotices()}}).observe(document.querySelector('#app'),{subtree:true,childList:true})
 css.textContent+=`
 #familyGate,#playerFriends,#familyHall [data-page],#familyHall [data-val=mail]{position:relative}
 #familyGate[data-manor-dot] small:after,#playerFriends[data-manor-dot]:after,#familyHall [data-manor-dot]:after,#familyHall .unreadSeal:before{
 content:'';display:inline-block;width:10px;height:10px;box-sizing:border-box;border-radius:50%;border:1px solid #fff1d3;background:#cd4033;box-shadow:0 0 0 1px #842f2799,0 1px 4px #5b1b1955
 }
 #playerFriends[data-manor-dot]:after,#familyHall [data-manor-dot]:after,#familyGate[data-manor-dot] small:after{position:absolute;inset:3px 3px auto auto;z-index:5;pointer-events:none}
 #familyHall .manorPlaque[data-manor-dot]:after{top:-4px;right:-4px}
 #familyHall .unreadSeal:before{margin-right:7px}
 #familyHall .teaTray{padding:12px;border-block:1px solid var(--edge);margin:14px 0;color:var(--jade);background:var(--mist)}
 `
 function refreshGate(){
  const b=document.querySelector('#familyGate')
  if(!b)return
  const current=auth.id()
  const update=(p,n)=>{if(p&&b.isConnected&&auth.id()===current)b.innerHTML=game.banner(0)+'<strong>線上莊園</strong><small>'+esc(p.name)+' · '+esc(p.house)+(n?' · 新庚帖與合傳 '+n+' 件':' · 童房 · 廟宇')+'</small>'}
  b.disabled=false
  b.onclick=()=>enterFromCover(b,null)
  b.innerHTML=game.banner(0)+'<strong>線上莊園</strong><small>'+(current?'進入莊園':'<i class="gateLock" aria-hidden="true"></i>登入後進入莊園')+'</small>'
  if(!current)return
  api('hallRead').then(r=>{if(r.profile){update(r.profile);updateNotices().then(x=>{if(x)update(r.profile,x.n)}).catch(()=>{})}}).catch(()=>{})
 }
 window.addEventListener('fslIdentity',()=>{refreshGate();const b=document.querySelector('#bloodBirth');if(b)b.disabled=!auth.id();if(!auth.id()&&d.open)d.close()})
 d.addEventListener('close',refreshGate)
 css.textContent+=`
/* 莊園 · 青瓦、月白、舊金 */
#familyHall .starShelf{margin:22px auto;padding:10px 0;border-top:1px solid #ac875f85;container-type:inline-size;text-align:center}
#familyHall .starShelf h3{font:600 var(--fs-h)/1.6 var(--serif);letter-spacing:.22em;margin:5px auto 12px;color:var(--writing)}
#familyHall .starPrints{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 10px;padding:0 4px}
@container(min-width:370px){#familyHall .starPrints{grid-template-columns:repeat(3,minmax(0,1fr))}}
@container(min-width:610px){#familyHall .starPrints{grid-template-columns:repeat(5,minmax(0,1fr))}}
#familyHall .starShelf .ssCard{--sealInk:#33645f;min-width:0;display:block;container-type:inline-size}
#familyHall .starShelf .SSR{--sealInk:#683d50}
#familyHall .starShelf .UR{--sealInk:#895023}
#familyHall .starShelf .ssWash{position:relative;display:block;padding:4px;background:#fff7e4;border:1px solid #c2ad81;box-shadow:0 4px 10px #48331523;border-radius:3px}
#familyHall .starShelf .ssFace{display:block;aspect-ratio:1;width:100%;height:auto;mask-image:none;clip-path:inset(1.1%);border:0;background-size:500% 200%;background-position-x:calc(var(--portraitX) * 1.05 - 2.5%)!important;cursor:zoom-in}
#familyHall .starShelf .ssInk{position:static;display:block;padding:0;width:auto}
#familyHall .starShelf .ssInk b{display:grid;align-content:center;min-height:2.85em;font:500 clamp(13px,10cqw,17px)/1.36 var(--serif);color:var(--sealInk);letter-spacing:.025em;writing-mode:horizontal-tb;overflow-wrap:anywhere}
#familyHall .starShelf .ssInk em{position:absolute;top:0;right:6%;font:500 13px/1.2 var(--serif);writing-mode:vertical-rl;color:#fff4d7;background:var(--sealInk);padding:6px 3px;letter-spacing:.08em;border-bottom:2px solid #d5ac6c;pointer-events:none}

#familyHall{
 --jade:#28554f;--brass:#94713d;--mist:#e5ece2;--edge:#beab83;
 --page:var(--paper,#fbf7ee);--writing:var(--ink,#392f23);--sub:var(--ink2,#675945);
 font-family:var(--serif,"Noto Serif TC",serif);font-size:var(--fs,16px);line-height:1.85;
 color:var(--writing);scroll-padding-top:86px;
 background:linear-gradient(90deg,#e9e1cdad,#f5f0e5e8 26% 74%,#dddcc6aa),url(./moon.png) center/cover
}
html:not(.lt) #familyHall{
 --jade:#acd3c3;--brass:#e4c38d;--mist:#213b37;--edge:#776749;
 background:linear-gradient(115deg,#102221ec,#172622fa 65%,#10221fea),url(./moon.png) center/cover
}
#familyHall .hallLintel{
 background:color-mix(in srgb,var(--page) 94%,transparent);padding:10px 14px;
 border-block:1px solid var(--edge);box-shadow:0 3px 14px #2015080c;
 grid-template-columns:minmax(72px,auto) minmax(0,1fr) 76px;gap:6px
}
#familyHall .hallLintel b{font-family:inherit;font-size:clamp(17px,4.6vw,23px);color:var(--jade);overflow-wrap:anywhere;letter-spacing:.14em}
#familyHall .hallLintel #yard334:before{content:"";width:20px;height:20px;background:currentColor;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cg fill='none' stroke='black'%3E%3Ccircle cx='16' cy='16' r='14'/%3E%3Cpath d='M2 17Q8 18 16 8Q24 18 30 17L26 20H6ZM16 5V9M9 20V26M23 20V26M14 20V28M18 20V28M6 26H26'/%3E%3C/g%3E%3C/svg%3E") center/contain no-repeat}
#familyHall .hallLintel #yard334{display:flex;align-items:center;justify-content:center;gap:3px;min-width:76px;min-height:44px;margin:0;padding:0;letter-spacing:0;font:15px var(--song);background:#244941;color:#fff0cd;border:1px solid #bea06d;border-radius:5px}
#familyHall .careShelf svg{height:74px;overflow:hidden}
#familyHall .matToy svg{height:48px;overflow:hidden}
#familyHall .wings334{display:flex;justify-content:center;gap:8px}
#familyHall .wings334 button{min-height:44px;min-width:110px;border-radius:3px}
#familyHall>section.studyHall .wings334 button[aria-pressed=true]{background:#234b43!important;color:#fff2cf!important;border:3px double #dbbb82!important}
#familyHall .studyView .many334{grid-template-columns:repeat(3,minmax(0,1fr))}
#familyHall .studyView .solo334{grid-template-columns:minmax(0,50%);justify-content:center}
#familyHall .studyView figcaption{overflow-wrap:anywhere}
#familyHall .studyView .many334 figcaption{font-size:14px}
#familyHall .studyHall .studyView p{color:#ffedc6!important}

#familyHall .hallLintel #hClose{background:transparent;color:var(--jade);border:1px solid var(--edge);box-shadow:none;min-width:0;padding:0 10px;border-radius:6px;font-weight:500}
#familyHall>section:not(.courtyard,.relicRoom,#baz,[role]){
 background:var(--page);padding:clamp(16px,3vw,38px);margin:16px auto 30px;
 border:1px solid var(--edge);border-radius:6px;box-shadow:0 7px 30px #211b1010,inset 0 0 0 4px var(--page),inset 0 0 0 5px color-mix(in srgb,var(--edge) 48%,transparent);
 overflow-wrap:anywhere
}
#familyHall>[role=alert]:empty{display:none}
#familyHall>[role=alert]:not(:empty){background:#fff6e5;padding:12px 20px}
#familyHall>section:not(.courtyard,.relicRoom,#baz) :is(h2,h3,summary){color:var(--jade)}
#familyHall>section:not(.courtyard,.relicRoom,#baz) :is(small,label){color:var(--sub)}
#familyHall>section:not(.courtyard,.relicRoom,#baz) h3{
 padding:0 0 .35em;display:flex;align-items:center;gap:.6em;border-bottom:0;margin:1.3em 0 .35em;line-height:1.55
}
#familyHall>section:not(.courtyard,.relicRoom,#baz) h3:before{content:"";width:7px;height:7px;border:1px solid var(--brass);transform:rotate(45deg);box-shadow:inset 0 0 0 2px var(--page);background:var(--brass);flex:none;margin-left:3px}
#familyHall>section:not(.courtyard,.relicRoom,#baz) h3:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,var(--edge),transparent)}
#familyHall .owner{
 position:relative;isolation:isolate;padding:clamp(13px,2.8vw,32px);border-radius:7px;margin:0 0 16px;
 border:1px solid #b7a073;background:linear-gradient(90deg,#f9f4e6 0%,#fbf3e1dc 47%,#f9eed343),url(./moon.png) center 53%/cover;color:#443827;
 box-shadow:inset 0 0 0 4px #fff7e27a,inset 0 0 0 5px #a681494d
}
#familyHall>section .owner h2,#familyHall>section .owner small{color:#214840!important}
#familyHall .owner .portrait{width:clamp(76px,21vw,112px);min-width:0;height:auto;aspect-ratio:4/5;border-radius:50% 50% 4px 4px / 40% 40% 4px 4px;box-shadow:0 2px 7px #59371333}
#familyHall .owner .sealMark{background:#fff8e8de;font-size:15px;line-height:1.25}
#familyHall .hallChips{display:grid;grid-template-columns:repeat(auto-fit,minmax(26%,1fr));gap:8px}
#familyHall .hallChips button,#familyHall .socNav button{border-radius:5px;padding:7px 2px;min-height:44px;font-family:inherit;color:var(--jade);border-color:var(--edge);background:var(--mist)}
#familyHall .hallChips button[aria-expanded=true],#familyHall .socNav button.main,#familyHall button.main{color:#fff6df;background:linear-gradient(110deg,#214d49,#34645b);border-color:#b59b66}
#familyHall .poem{color:var(--jade);background:linear-gradient(90deg,var(--mist),transparent);border-left:2px solid var(--edge);letter-spacing:.08em}
#familyHall #familyInfo,#familyHall .mailDraft,#familyHall .mailNote,#familyHall .honorCase{background:#faf5e9;color:#413322;border:1px solid #c9b994;padding:16px;border-radius:6px}
#familyHall>section :is(.honorCase,.mailDraft,.mailNote,#familyInfo) :is(small,label,summary,h3){color:#43554d!important}
#familyHall>section .friendRow small{color:#f8e2ad!important}
#familyHall .friendRow{border-radius:6px;box-shadow:0 3px 10px #25190f17}
#familyHall button:focus-visible,#familyHall summary:focus-visible{outline:2px solid var(--brass);outline-offset:3px}
#familyHall:has(>.courtyard){background:#eae2cf}
#familyHall>#hClose{border-radius:6px;background:#fff9e9d9;border:1px solid #af9565;box-shadow:inset 0 0 0 3px #fff8e2a8,0 3px 10px #332a2030}
#familyHall>.courtyard .estateMap button{display:flex;justify-content:center;align-items:end;touch-action:manipulation}
#familyHall>.courtyard .estateMap button .manorPlaque{
 position:relative;display:inline-flex;align-items:center;gap:.35em;flex:none;
 color:#fffae9;background:linear-gradient(110deg,#193632f7,#29554ef7);
 padding:.32em .78em;line-height:1.45;letter-spacing:.08em;font-family:var(--serif,serif);
 font-size:clamp(14px,3.7vw,18px);border:1px solid #edd9a7;border-radius:7px 2px;
 box-shadow:0 3px 10px #251b1360,inset 0 0 0 2px #233933,inset 0 0 0 3px #ffe5a653;
 transition:transform .23s ease,box-shadow .23s ease
}
#familyHall>.courtyard .estateMap [data-spot="5"] .manorPlaque{background:linear-gradient(115deg,#753d31,#9b5542);box-shadow:0 3px 10px #251b1360,inset 0 0 0 2px #753d31,inset 0 0 0 3px #ffe5a653}
#familyHall .manorPlaque svg{width:1.23em;height:1.23em;color:#f3d596;flex:none}
#familyHall .estateMap button:disabled{opacity:1}
#familyHall .estateMap button:disabled .manorPlaque{filter:grayscale(.95);opacity:.87}
#familyHall>.courtyard .estateMap button:focus-visible{outline:none}
#familyHall>.courtyard .estateMap button:focus-visible .manorPlaque{outline:3px solid #fff1b9;outline-offset:3px}
@media(hover:hover){
 #familyHall>.courtyard .estateMap button:enabled:hover .manorPlaque{transform:translateY(-3px);box-shadow:0 3px 15px #3a250870,0 0 0 2px #f6e1a5}
 #familyHall .hallChips button:hover{border-color:var(--brass);text-decoration:underline;text-underline-offset:4px}
}
@media(orientation:landscape){
 #familyHall>.courtyard .estateMap button .manorPlaque{font-size:clamp(13px,1.25vw,20px)}
}
@media(max-width:680px){
 #familyHall>section:not(.courtyard,.relicRoom,#baz,[role]){margin:8px auto 16px;border-inline:0;padding:18px 15px}
 #familyHall .owner{gap:10px}
 #familyHall .owner h2{font-size:20px}
 #familyHall .hallChips button{font-size:14px}
}
@media(max-width:360px){
 #familyHall>.courtyard .estateMap button .manorPlaque{padding:.32em .55em;font-size:13px}
 #familyHall .owner .sealMark{font-size:13px}
}
@media(prefers-reduced-motion:reduce){#familyHall>.courtyard .estateMap button .manorPlaque{transition:none}}
#familyHall :is(#baz,.relicRoom){color:#3a3429}
#familyHall :is(#baz,.relicRoom) .poem{background:#eae3cd;color:#394e44}
#familyHall>.courtyard .estateMap [data-spot]{min-height:42px}
#familyHall .kinbox>.owner{margin-block:10px}
@media(max-width:420px) and (orientation:portrait){
 #familyHall>.courtyard .estateMap{width:clamp(100cqw,66.67cqh,118cqw)}
}

/* 操作與提示用黑體，題字與敘事依共用字級。 */
#familyHall{
 --hall-heading:var(--serif);
 --hall-text:var(--sans);
 --room-card:#fffaf0;--room-text:#393327;--room-sub:#675841;--room-line:#d7c8a7;
 --room-title:#28534b;--room-button:#e6eee5;--room-inset:#f6efdf;
 font-family:var(--hall-text);font-size:max(16px,var(--fs,16px));line-height:1.82
}
html:not(.lt) #familyHall{
 --room-card:#243431;--room-text:#eee8d9;--room-sub:#c8c5b7;--room-line:#52635b;
 --room-title:#e9ce98;--room-button:#344a43;--room-inset:#1b2a28
}
#familyHall :is(.hallLintel b,h2,h3,.manorPlaque){font-family:var(--hall-heading);font-weight:600}
#familyHall>section.gardenRoom:not(.courtyard,.relicRoom,#baz){
 --jade:var(--room-title);--sub:var(--room-sub);--edge:var(--room-line);
 background:var(--room-inset);color:var(--room-text);--page:var(--room-inset);
 letter-spacing:.025em;padding:clamp(12px,3vw,24px)
}
#familyHall>section.gardenRoom .kinbox{
 --page:var(--room-card);background:var(--room-card);color:var(--room-text);
 border:1px solid var(--room-line);border-radius:11px;margin:12px auto;padding:16px 18px;
 text-align:start;line-height:1.85
}
#familyHall>section.gardenRoom .kinbox h3{margin:0 0 .48em;padding:0;font-size:1.13em;letter-spacing:.13em}
#familyHall>section.gardenRoom details{
 background:var(--room-inset);color:var(--room-text);border:1px solid var(--room-line);
 padding:10px 14px;margin:9px auto;border-radius:7px;text-align:start
}
#familyHall>section.gardenRoom :is(summary,small,label){font-family:var(--hall-text);line-height:1.75}
#familyHall>section.gardenRoom .kinbox p{margin:.45em 0;text-wrap:pretty}
#familyHall>section.gardenRoom button:not(.main){
 font-family:var(--hall-text);font-weight:500;color:var(--room-text);background:var(--room-button);
 border-color:var(--room-line);min-height:42px;line-height:1.55
}
#familyHall>section.gardenRoom button:disabled{opacity:1;background:var(--room-inset);color:var(--room-sub);border-style:dashed;cursor:default}
#familyHall>section.gardenRoom .kinbox button:only-of-type{display:block;margin:12px auto 0}
#familyHall>section.gardenRoom .vacant{color:#605032}
#familyHall>section.gardenRoom .roundMeal{color:#fff3dc}
`
 css.textContent+=`
#familyHall .templeArt{position:relative;overflow:hidden;border:1px solid #b39b65;border-radius:10px;margin-bottom:18px;background:#292219}
#familyHall .templeArt img{display:block;width:100%;height:clamp(138px,30vw,320px);object-fit:cover}
#familyHall .templeArt h2{position:absolute;inset:auto 0 0;margin:0;padding:22px 10px 10px;background:linear-gradient(transparent,#241b13ed);color:#ffeed0;text-align:center;letter-spacing:.18em}
#familyHall .templeDoors,#familyHall .templeActions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0 18px}
#familyHall :is(.templeDoors,.templeActions) button,#familyHall .foundlingNotice{margin:0;min-height:48px;background:linear-gradient(145deg,#943f33,#652b22);color:#fff2dc;border:3px double #d7ad72;font-weight:600;border-radius:7px}
#familyHall .templeActions button.main{background:#28534b}
#familyHall .cupTray{text-align:center;color:var(--room-title);font-family:var(--hall-heading);font-size:1.15em}
#familyHall .cupTray strong{display:block;letter-spacing:.15em}
#familyHall .cupTray i{display:inline-block;margin:8px;width:28px;height:56px;border-radius:90% 16% 16% 90% / 50% 35% 35% 50%;transform:rotate(-22deg);background:radial-gradient(ellipse at 32% 44%,#ed8553,#ad3924 45%,#631e17 78%);box-shadow:0 3px 4px #48261244}
#familyHall .cupTray i+i{transform:scaleX(-1) rotate(-16deg)}
#familyHall .cupTray i.flat{background:#bf4932;box-shadow:inset 0 0 0 2px #822a1b,inset 0 0 0 3px #e99764,0 3px 4px #48261244}
@media(prefers-reduced-motion:no-preference){
 #familyHall .cupTray i{animation:castCup .4s ease-out}
 @keyframes castCup{from{translate:0 -18px;rotate:160deg}70%{translate:0 3px}85%{translate:0 -3px}}
}
#familyHall .foundlingArt{width:min(100%,640px);border:1px solid #c49b67;border-radius:9px}
#familyHall>.courtyard .estateMap button.foundlingNotice{position:absolute;left:50%;top:46%;z-index:5;transform:translateX(-50%);display:block;width:max-content;max-width:90%;height:auto;padding:7px 12px}
#familyGate:disabled,#bloodBirth:disabled{filter:grayscale(.92);opacity:.66;cursor:default}

#familyHall .sanDian{width:min(100%,560px);margin:10px auto;position:relative;isolation:isolate;aspect-ratio:1;background:url(./temple325.webp) 0 0/201% 201%;box-shadow:0 4px 12px #33180f45,inset 0 0 0 2px #80512d,inset 0 0 0 4px #ecc887;color:#fff2ce;font-family:var(--song,serif);text-align:center}
#familyHall .sanDian.happy{background-position:100% 0}
#familyHall .sanDian.yue{background-position:0 100%}
#familyHall .sanDian.zhu{background-position:100% 100%}
#familyHall .sanDian button.door{position:absolute;top:36%;left:var(--x);transform:translateX(-50%);width:24%;height:36%;padding:0;margin:0;display:flex;justify-content:center;align-items:flex-start;background:none;border:none;box-shadow:none}
#familyHall .sanDian .door b,#familyHall .altarTag{display:block;white-space:nowrap;padding:3px 6px;background:linear-gradient(120deg,#553124,#30160e);border:3px double #efc683;color:#ffe1a0;font:600 clamp(14px,3.9vw,21px)/1.45 var(--song,serif);box-shadow:0 3px 7px #2d1612}
#familyHall .sanDian .door:hover b{filter:brightness(1.35)}
#familyHall .sanDian .verse{position:absolute;inset:auto 0 0;padding:13% 3% 5%;background:linear-gradient(transparent,#260f09ec);font-size:17px;letter-spacing:.13em;color:#ffeace;pointer-events:none}
#familyHall .wScroll{margin:12px auto;padding:14px 10px;max-width:560px;text-align:center;background:linear-gradient(90deg,#ce9c63,#f6e5bd 5%,#fff2d7 50%,#f6e5bd 95%,#ce9c63);border-block:5px ridge #945332;color:#583320;line-height:1.9;font-family:var(--song,serif)}
#familyHall .wScroll strong{color:#952e22;letter-spacing:.14em;font-size:19px}
#familyHall .sanDian .bridal{position:absolute;inset:37% 15% 11%;display:flex;justify-content:center;align-items:end;filter:drop-shadow(0 4px 4px #391006a8)}
#familyHall .bridal .portrait{width:48%;height:100%;display:grid;place-items:center}
#familyHall .templeCourt{text-align:center;max-width:1100px;margin:auto;padding:8px 12px 36px;overflow-wrap:anywhere}
#familyHall .templeCourt h2{margin:10px auto;font-size:21px;letter-spacing:.18em}
#familyHall .sanDian.quiet,#familyHall .sanDian.fitting{background-image:url(./bridal325.webp);background-size:201% 100%}
#familyHall .sanDian.fitting{background-position:100% 0}
#familyHall .sanDian button.altar{position:absolute;display:flex;align-items:end;justify-content:center;z-index:2;margin:0;padding:0;background:none;color:#ffe8b5;border:0;box-shadow:none;min-width:0}
#familyHall .sanDian button.altar[hidden],#familyHall #prayerBook button{display:none}
#familyHall .sanDian .altarTag{font-size:15px;letter-spacing:.08em}
#familyHall .sanDian .incense{inset:58% 35% 9%}
#familyHall .sanDian .ledger{inset:64% 70% 7% 3%}
#familyHall .sanDian .blocks{inset:60% 2% 5% 67%;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;align-content:end}
#familyHall .sanDian .blocks i{width:26%;height:50%;margin:0 6% 7%;border:1px solid #f7c789;box-shadow:2px 5px 6px #360d02a6}
#familyHall .sanDian.lit:before{content:'';position:absolute;left:49%;bottom:39%;width:5%;height:26%;background:linear-gradient(90deg,transparent,#fff8e1ce,transparent);filter:blur(3px);border-radius:80%;animation:smoke325 3s infinite ease-out}
@keyframes smoke325{from{transform:scale(.4);opacity:0}40%{opacity:1}to{transform:translate(60%,-45%) rotate(18deg);opacity:0}}
@keyframes castCup{0%{translate:0 0}40%{translate:0 -95%;rotate:y 300deg}78%{translate:0 6%;rotate:y 680deg}90%{translate:0 -12%}100%{rotate:y 720deg}}
#familyHall .sanDian .blocks i{animation-duration:.86s}
#familyHall .sanDian .blocks i+i{animation-delay:.09s}
#familyHall .sanDian button#hanger{inset:20% 1% 27% 62%}
#familyHall #bronzeMirror{position:absolute;inset:16% 48% 32% 16%;overflow:hidden;border-radius:50%}
#familyHall #bronzeMirror .portrait,#familyHall .bridal .portrait{width:100%;height:100%;min-width:0;max-width:none;margin:0;overflow:hidden;border:0;background:#f3dab0;border-radius:50%;display:grid;place-items:center}
#familyHall .sanDian .bridal{inset:40% 14% 22%;gap:5%}
#familyHall .bridal .portrait{width:47%;border:4px double #ffc675;box-shadow:0 0 0 2px #821f17}
#familyHall :is(.bridal,#bronzeMirror) .portrait>*{width:100%!important;height:auto!important;max-width:none}
#familyHall .sanDian[data-phase="1"] .portrait{animation:bow325 1.7s ease-in-out}
@keyframes bow325{50%{transform:translateY(10%) rotateX(26deg)}}
#familyHall .happy[data-phase="0"] .bridal{animation:enter325 1.3s ease-out}
@keyframes enter325{from{opacity:.1;translate:0 -12%}}
#familyHall .happy[data-phase="4"] .verse{color:#ffde80}
#familyHall .threadNav,#familyHall .ritePath,#familyHall .wishCard{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:3px;max-width:580px;margin:8px auto}
#familyHall section .threadNav button,#familyHall section .ritePath button,#familyHall section .kindWords button{padding:0 5px;font:16px var(--song);min-height:42px;min-width:0;border:0;border-radius:0;box-shadow:none;background:none;color:var(--room-title);margin:0}
#familyHall .threadNav details{flex-basis:100%;text-align:center;background:none;border-block:1px solid #b68e58;padding:6px}
#familyHall .threadNav summary{cursor:pointer}
#familyHall section .threadNav .main{border-bottom:2px solid #bd8446}
#familyHall section .ritePath>*{flex:1;color:#785d48;font-size:16px}
#familyHall section .ritePath button{color:#902f1d;border-bottom:1px solid #af7450}
#familyHall section .ritePath button[aria-pressed=true],#familyHall .guestRoll>button,#familyHall .wishCard button,#familyHall .wedSlip{background:#862e22;color:#fff3cb;border:3px double #eec38c;border-radius:0;font:16px var(--song);padding:7px}
#familyHall .wScroll input{background:#fff7df;color:#522515;width:10em;padding:6px;font:16px var(--song)}
#familyHall .wScroll p,#familyHall .wScroll small{color:#664327;opacity:1}
#familyHall .guestRoll{margin:10px auto;max-width:520px}
#familyHall .guestRoll ul{list-style:none;padding:0;line-height:2}
#familyHall .guestRoll li{border-bottom:1px solid #c5a57377}
#familyHall .wishCard input{flex:1;min-width:0;font-size:16px}
#familyHall :is(.banquetHall,#plated) .roundMeal{position:relative;container-type:inline-size;border-radius:50%;width:min(100%,365px);aspect-ratio:1;display:grid;place-items:center;box-sizing:border-box;background:repeating-radial-gradient(ellipse at 40% 75%,#5f241219 1%,transparent 3%),radial-gradient(#a75436,#702e21 66%,#c79759 67%,#692d20 69%);border:6px double #dbac69;margin:12px auto;padding:0;box-shadow:0 4px 0 #502c20,0 7px 10px #24100648}
#familyHall .roundMeal:empty:before{content:'素　席';color:#ffe9c1;font-size:21px}
#familyHall .roundMeal>div{position:absolute;transform:translate(-50%,-50%);line-height:1.35;text-align:center;padding:0;color:#fff3dc;font:clamp(12px,4cqw,15px) var(--song);white-space:nowrap}
#familyHall .roundMeal>div i,#familyHall .riteProp i{display:block;width:17cqw;aspect-ratio:1;margin:auto;border-radius:50%;box-shadow:0 3px 5px #24090399}
#familyHall .roundMeal:has(>div:nth-child(9))>div i{width:13cqw}
#familyHall #plated .roundMeal>div{cursor:pointer}
#familyHall .gardenRoom button:is([data-grow="cook"],[data-grow="homeDish"]):before{content:'';display:block;margin:auto;width:46px;height:46px;background:var(--dishes) var(--dishPos)/600% 600%}
@media(min-width:840px){#familyHall .feastGrid:has(.happy){display:grid;grid-template-columns:1.1fr 1fr;gap:24px;align-items:start}#familyHall .feastGrid>div{min-width:0}}
@media(prefers-reduced-motion:reduce){#familyHall .sanDian *{animation:none!important}}

#familyHall>section.gardenRoom .sanDian button.altar{background:none!important;border:none!important;box-shadow:none!important;margin:0}
#familyHall .sanDian.yue .verse{padding:3% 1% 1%;font-size:15px;letter-spacing:.04em}
#familyHall .sanDian.yue .altar{bottom:12%}
#familyHall .sanDian .altarTag{pointer-events:none}
#familyHall .sanDian .blocks i{background-color:#aa2c1c}
#familyHall .sanDian .blocks i.flat{background:#dd5536;box-shadow:inset 0 0 0 3px #922711,0 5px 5px #33120799}
#familyHall .wScroll small{font-size:14px;color:#623a20!important;opacity:1!important}
#familyHall .wScroll input{color-scheme:light}
#familyHall .banquetHall .guestRoll{display:block;text-align:center}
#familyHall .banquetHall .guestRoll ul{margin:4px auto}
#familyHall .banquetHall .guestRoll [data-refresh]{background:none;border:none;box-shadow:none;color:var(--room-title);text-decoration:underline;margin:0;font-size:15px}
#familyHall .sanDian.happy{container-type:inline-size}
#familyHall .sanDian .bridal{inset:39% 15% 24%}
#familyHall .riteProp{position:absolute;bottom:13%;left:25%;width:50%;display:flex;align-items:center;justify-content:center;z-index:1;filter:drop-shadow(0 2px 3px #441408)}
#familyHall .riteProp b{background:#9d2819;border:3px double #eebb65;border-radius:50%;font:600 6cqw/1.4 var(--song);width:10cqw;color:#ffe4a4}
#familyHall .riteProp i{width:12cqw;margin:0 1%}
#familyHall .riteProp svg{width:15cqw;height:auto}
#familyHall .sanDian.happy .verse{padding-bottom:3%;font-size:clamp(16px,5cqw,22px)}
#familyHall .story{color:#522517}
#familyHall .banquetHall .wishCard{display:flex}
#familyHall .banquetHall .wishCard input{width:0;flex:1 1 0}
#familyHall>section.gardenRoom .threadNav button:not(.main){background:none;border:0;color:var(--room-title)}
#familyHall>section.gardenRoom .threadNav details{background:none;border:0;border-block:1px solid #b68e58;text-align:center;padding:5px}
#familyHall .gardenRoom .wScroll input[type=date]{max-width:100%;display:block;margin:6px auto;color:#522517}
#familyHall .guestRoll li{padding:8px 0;line-height:1.75}
#familyHall .guestRoll li b{display:inline-block;letter-spacing:.12em;background:linear-gradient(100deg,#862716,#a24231);border:3px double #ebca83;color:#fff1c6;padding:2px 10px;margin:0 10px 4px}
#familyHall .guestRoll li span{font-size:15px}
#familyHall .sanDian.happy .altar{bottom:14%;width:17%;height:30%;align-items:end}
#familyHall .sanDian.happy .stool{left:2%}
#familyHall .sanDian.happy .wineSeat{right:2%}
#familyHall .sanDian.happy .altarTag{font-size:clamp(14px,4.3cqw,19px);padding:3px 5px}
#familyHall .banquetHall .guestRoll h3{text-align:center}
#familyHall .banquetHall .guestRoll li div{overflow-wrap:anywhere;white-space:pre-wrap}
#familyHall .dailyMark{margin:10px auto 18px;padding:10px 4px;border-block:1px solid #b5985c;text-align:center;color:var(--room-text);font:16px/1.7 var(--song)}
#familyHall .dailyMark b{letter-spacing:.08em;color:var(--room-title)}
#familyHall .dailyMark div{display:grid;grid-template-columns:1fr 1fr;max-width:390px;margin:4px auto;font-size:15px}
#familyHall .dailyMark .got{color:#dbab65;font-weight:bold}
.lt #familyHall .dailyMark .got{color:#90391d}
#familyHall .dailyMark small{display:block;font-size:14px}
#familyHall .legacy,#familyHall .familyArchive{padding:14px;text-align:center;max-width:750px;margin:auto}
#familyHall .threadNav b{font:600 16px var(--song);color:var(--room-title);border-bottom:2px solid #ad7c41;padding:6px}
#familyHall .banquetHall .sanDian.happy{background:url(./feast326.webp) center/cover;aspect-ratio:2/3;max-width:490px;margin:0 auto}
#familyHall .banquetHall .happy button.bridal{inset:25% 22% auto;width:56%;height:21%;gap:5%;display:flex;align-items:center}
#familyHall .banquetHall .happy .verse{inset:52% 16% auto 16%;padding:1% 0;background:linear-gradient(90deg,transparent,#471108e8 20% 80%,transparent);text-shadow:0 1px 3px #361003}
#familyHall .banquetHall .happy .riteProp{bottom:47%;pointer-events:none}
#familyHall .banquetHall .happy .riteProp svg{width:10cqw}
#familyHall .banquetHall .happy .riteProp :is(i,b){width:8cqw;font-size:5cqw}
#familyHall .banquetHall .happy :is(.stool,.wineSeat){bottom:41%;height:20%}
#familyHall .banquetHall .happy .banquetTable{inset:61% 3% auto;width:94%;height:22%;border-radius:50%;display:grid;place-items:center}
#familyHall .banquetTable i{position:absolute;transform:translate(-50%,-50%) scaleY(.79);width:16%;aspect-ratio:1;border-radius:50%;box-shadow:0 3px 1px #c59762,0 7px 10px #310b03a8}
#familyHall .banquetTable:has(i:nth-child(7)) i{width:13%}
#familyHall .banquetTable:has(i:nth-child(10)) i{width:10%}
#familyHall .banquetHall .sanDian button.silkTag{writing-mode:vertical-rl;align-items:center;justify-content:center;left:9%;top:0;bottom:auto;width:38px;height:auto;padding:15px 0 10px;font:600 18px/1.3 var(--song);letter-spacing:.18em;background:linear-gradient(90deg,#692416,#a33820,#722313);color:#ffe5ac;border:3px double #f7c07d;box-shadow:0 4px 7px #29120580}
#familyHall .banquetHall .sanDian button.silkTag.right{left:auto;right:9%}
#familyHall .banquetHall .happy button.riteName,#familyHall .banquetHall button.register{font:17px/1.6 var(--song);background:#772116;color:#ffe7b7;border:3px double #dbac64;border-radius:0;letter-spacing:.08em;padding:5px 14px}
#familyHall .banquetHall .happy button.riteName{inset:auto 25% 3%;width:50%;height:auto}
#familyHall .wedBook{max-width:540px;margin:auto;width:100%;color:#572f1e;background:linear-gradient(90deg,#cda267,#f4ddb4 5%,#fff2d8 50%,#f4ddb4 95%,#cda267);padding:10px 6%;border-block:5px ridge #8e4a2b;box-sizing:border-box}
#familyHall .wedBook details{background:none;border:0;border-bottom:1px solid #b28a55;border-radius:0;margin:0;padding:0 0 3px;text-align:center;color:#593327}
#familyHall .wedBook :is(summary,small,p,.kindWords button,button[data-refresh]){color:#68351d!important}
#familyHall .wedBook summary{cursor:pointer;line-height:44px;letter-spacing:.09em}
#familyHall .wedBook .story{padding:5px;line-height:1.7}
#familyHall .wedBook .guestRoll input{background:#fff9ea;color:#462215}
#familyHall .wedBook .guestRoll input::placeholder{color:#78614a}
#familyHall .wedBook button.register{margin:9px 0}
@media(min-width:840px){#familyHall .banquetHall .feastGrid{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:18px}}

#familyHall .dailyMark.brief{margin:0 auto 15px;border-top:0;padding:0 2px 4px}
#familyHall .dailyMark small{line-height:1.5}
#familyHall .legacy button{margin:4px;min-height:42px}
`
 function arrangeNews(){
  const board=document.querySelector('.lakeNews')
  if(!board)return
  const cover=board.closest('.inkStart'),desktop=document.documentElement.classList.contains('dk')
  const target=cover.querySelector(desktop?'.lakeLeaf':'.stack')
  if(board.parentElement!==target){
   if(desktop)target.append(board)
   else target.querySelector('.row2').after(board)
  }
 }
 new MutationObserver(arrangeNews).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
 function onlineAttach(){
  const home=document.querySelector('#stoneCover')
  if(home&&!document.querySelector('#familyGate')){
   const b=tile('莊園',null,'註生娘娘祠求子 · 月老祠結親')
   b.id='familyGate'
   const cover=home.closest('.inkStart'),hero=cover.querySelector('.hero')
   const leaf=document.createElement('div'),board=document.createElement('section')
   leaf.className='lakeLeaf';hero.before(leaf);leaf.append(hero)
   board.className='lakeNews';board.setAttribute('aria-label','人間新訊')
   board.innerHTML='<h2>人間新訊</h2><div class="newsCards"></div>'
   cover.querySelector('.stack > .row2').append(b)
   leaf.append(board);window.seasonNews?.();arrangeNews()
   const anchor=document.createElement('span')
   board.querySelector('.newsCards').append(anchor)
   weeklyNotice(anchor);announcement(anchor);anchor.remove()
   refreshGate()
  }
  const again=document.querySelector('#again2')
  if(again&&!document.querySelector('#bloodBirth')){
   const b=tile('持帖投生','birth','選取莊園珍藏的投生帖')
   b.id='bloodBirth';b.disabled=!auth.id();again.after(b)
  }
 }
 new MutationObserver(onlineAttach).observe(document.querySelector('#app'),{childList:true,subtree:true})
 onlineAttach()

})()