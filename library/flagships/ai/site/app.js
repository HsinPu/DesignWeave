// Modelbay. All devices, messages and lifecycle events are synthetic and local.
;(()=>{
  'use strict'
  const {icon,esc:E,opt,btn,head,badge,empty,bar,$}=Weave
  const pages=[['chat','對話內容','chatbox','對話'],['threads','對話清單','chat'],['branches','回答分支','branch'],
    ['catalog','模型目錄','grid','模型工作區'],['library','本機庫','db'],['downloads','下載佇列','downfile'],
    ['running','運行中模型','activity'],['resources','GPU 資源','chip'],['loading','載入設定','settings'],['requests','請求紀錄','history']]
  const scenarios={'ai-01':['catalog','下載與取消重試'],'ai-02':['chat','模型切換失敗'],'ai-03':['chat','停止串流與遲到片段'],
    'ai-04':['branches','分支與重新生成'],'ai-05':['running','卸載與資源保護']}
  const names=['Tide 12B','Summit 10B','Pebble 4B','Lumen 7B','Verse 8B','Cedar 3B','Veil 6B','Atlas 16B','Nova 3B',
    'Lagoon 5B','Ion 9B','Swan 8B','Forge 11B','Lark 2B','Forest 13B','Canopy 6B','Lava 22B','Petal 5B']
  const models=names.map((name,i)=>({name,id:'M-'+String.fromCharCode(65+i),size:[8,7,4,6,11,5][i%6],
    ram:[12,10,5,7,13,6][i%6],tag:['一般對話','程式輔助','輕量推論','長文整理'][i%4]}))
  const model=id=>models.find(m=>m.id===id)
  const admin=role=>['owner','admin'].includes(role)
  const user=role=>['owner','user'].includes(role)
  const topic=['產品訪談大綱','離線部署檢查','閱讀清單摘要','測試資料結構','研究筆記整理','提案重點分析','週會議程','裝置資源規劃']
  const cid=i=>'C-'+String(i).padStart(2,'0')
  const title=id=>id==='C-42'?'本機推論資源評估':topic[(+id.slice(2)-1)%8]+' '+id.slice(2)
  const both=(s,id)=>s.running.find(d=>d.id===id)
  const reserved=(s,gpu)=>s.requests.filter(r=>r.device===gpu&&r.released==null).length
  const usage=(s,gpu)=>reserved(s,gpu)+s.running.filter(d=>d.device===gpu).reduce((n,d)=>n+d.ram,gpu==='G0'?6:3)
  const jobs=(s,id)=>s.requests.filter(r=>r.to===id&&r.state==='生成中')
  const active=s=>s.threads[s.current]
  const branch=s=>active(s).answers[active(s).index]
  const visibleRequest=(s,t=s.current)=>s.requests.find(r=>r.thread===t&&r.branch===s.threads[t].answers[s.threads[t].index].id&&r.state==='生成中')
  const ram=n=>n+' GiB'
  const clock=s=>'10:'+String(Math.floor(s.clock/60)).padStart(2,'0')+':'+String(s.clock%60).padStart(2,'0')
  const tick=s=>{s.clock++;return clock(s)}
  const fragments=['收到問題。','我會先分開檢查條件。','接著比對每台裝置的讀值。','確認還有足夠的可用空間。','最後保留原本的操作紀錄。']
  function thread(n){
    const id=cid(n),target=id==='C-42',parent=id+'-Q2'
    const message=(i,kind,text)=>({id:id+'-'+i,kind,text})
    return {id,parent,index:1,base:[
      message(1,'me',target?'整理這次離線工作站的驗收條件。':'請協助整理「'+title(id)+'」的下一步。'),
      message(2,'ai',target?'先記錄每張卡的使用量與取樣時間，再確認服務中的模型和輸入長度。若發生切換錯誤，原本的請求不能被送到未確認的模型。':'我會先分成範圍、執行和驗收三個部分，再逐步檢查。'),
      {id:parent,kind:'me',text:target?'如果要切換到 Summit，現在這台機器的顯存夠嗎？':'哪些項目需要優先確認？'}],
      answers:[
        {id:id+'-A1',parent,text:target?'先確認可用容量和當前占用。':'先核對任務負責人和日期。',follow:[message(5,'me','這是第一版後續，請保留原始記錄。')]},
        {id:id+'-A2',parent,text:target?'以 10:00 的讀值來看，G0 已用 18 / 24 GiB，目前還有 6 GiB。\n\nSummit 需要 10 GiB，這張卡還差 4 GiB。先保留 Tide 服務，或在載入設定改選另一張卡，確認剩餘容量再切換。':'先核實這份清單的對象，記錄資料版本及可獨立驗收的條件。',follow:[]}
      ]}
  }
  function seed(scene){
    const threads=Object.fromEntries(Array.from({length:60},(_,i)=>[cid(i+1),thread(i+1)]))
    const s={threads,current:'C-42',downloaded:['M-A','M-B','M-D','M-E','M-F'],free:84,downloads:[],serial:0,clock:0,
      active:'M-A',choice:scene==='ai-01'?'M-C':'M-B',device:'G0',loading:null,manualLoad:false,error:'',confirm:false,version:0,
      running:[{id:'M-A',device:'G0',ram:12},{id:'M-D',device:'G1',ram:7}],events:[],requests:[],next:7,
      drafts:{},scroll:{},pending:null,search:'',kind:'all',auto:!['ai-03','ai-05'].includes(scene),history:[],latest:null}
    if(scene==='ai-05')start(s,'這是一筆尚未結束的請求。')
    return s
  }
  function record(s,message){
    s.events.unshift({at:tick(s),message})
    if(s.events.length>200)s.events.pop()
  }
  function start(s,text){
    const thread=s.current,to=s.active,id='R-'+s.next++
    const a=branch(s),r={id,thread,branch:a.id,to,text,state:'生成中',chunks:[],at:tick(s),began:s.clock,first:null,
      device:both(s,to).device,released:null,releases:0,dropped:0}
    a.follow.push({id:id+'-Q',kind:'me',text},{id,kind:'ai',request:id})
    s.requests.unshift(r)
    s.scroll[thread]=1e6
    return r
  }
  function append(s,packet){
    const r=s.requests.find(q=>q.id===packet.id)
    if(!r||r.state!=='生成中'||r.to!==packet.to||r.thread!==packet.thread||r.branch!==packet.branch||packet.seq!==r.chunks.length)return false
    r.chunks.push(packet.text)
    tick(s)
    r.first??=s.clock
    if(r.chunks.length===fragments.length){r.state='已完成';releaseCache(s,r)}
    return true
  }
  function take(s,r,late=false){
    const i=r.chunks.length
    const packet={id:r.id,thread:r.thread,branch:r.branch,to:r.to,seq:i,text:late?'遲到資料':fragments[i]}
    const ok=append(s,packet)
    if(!ok){r.dropped++;record(s,'忽略 '+r.id+' 的舊片段')}
  }
  function downloadJob(s,id){
    if(!model(id)||s.downloaded.includes(id)||s.downloads.some(q=>q.model===id&&['下載中','已中斷'].includes(q.state)))return
    s.downloads.unshift({id:'D-'+(++s.serial),model:id,state:'下載中',pct:0,at:tick(s)})
  }
  function receive(s,job,pct){
    if(job.state!=='下載中'||s.downloads.find(j=>j.model===job.model)?.id!==job.id||pct<=job.pct)return false
    if(pct===100){
      const m=model(job.model)
      if(s.downloaded.includes(job.model)||s.free<m.size){job.state='已中斷';return false}
      s.downloaded.push(job.model);s.free-=m.size;job.state='已完成'
    }
    job.pct=pct
    return true
  }
  function complete(s,req,late=false){
    if(!s.loading||req.id!==s.loading.id||req.model!==s.choice||req.device!==s.device)return false
    s.loading=null
    const target=model(req.model),free=24-usage(s,req.device)
    if(!late&&!both(s,target.id)&&target.ram>free){
      s.error=req.device+' 只剩 '+ram(free)+'，'+target.id+' 需要 '+ram(target.ram)+'。未切換服務。'
      s.confirm=true;s.latest=req
      record(s,req.id+' 載入失敗，保留 '+(s.active||'無服務'))
      return false
    }
    if(!both(s,target.id))s.running.push({id:target.id,device:req.device,ram:target.ram})
    s.active=target.id;s.confirm=false;s.error=''
    record(s,req.id+' 啟用 '+target.id)
    return true
  }
  const symbol=(m,i=m.id.charCodeAt(2)%4)=>`<span aria-hidden="true" class="symbol tone${i}">${icon(['layers','box','activity','branch'][i],19)}</span>`
  const modelName=m=>`<div class="row model-name">${symbol(m)}<div><b>${m.name}</b><small>${m.id} · ${m.tag}</small></div></div>`
  const state=(s,m)=>both(s,m.id)?badge('服務中','ok'):s.downloaded.includes(m.id)?badge('已下載 · 尚未載入'):badge('未下載')
  const disk=s=>`<b id="free">可用空間 ${ram(s.free)}</b>`
  const select=(k,items,val,label)=>`<select id="${k}" aria-label="${label}">${items.map(([id,name])=>opt(id,name,val)).join('')}</select>`
  function catalog(ctx,local=false){
    const {s,role}=ctx
    const rows=models.filter(m=>(!local||s.downloaded.includes(m.id))&&(s.kind==='all'||s.kind===m.tag)&&
      (m.id+' '+m.name).toLowerCase().includes(s.search.toLowerCase()))
    return head(local?'本機庫':'模型目錄',local?'已下載 '+s.downloaded.length+' 份模型 · 不代表已啟動':'18 個虛構模型 · 本機模擬，不會連線下載',btn('downloads','下載佇列','','','downfile'))+
      `<div class="row spread model-tools"><div class="row"><input type="search" id="search" aria-label="搜尋模型" value="${E(s.search)}" placeholder="模型名稱或編號">
      ${select('kind',[['all','全部類型'],...Array.from(new Set(models.map(m=>m.tag)),t=>[t,t])],s.kind,'模型類型')}</div>${disk(s)}</div>`+
      (rows.length?`<div class="models">${rows.map(m=>`<article class="pane stack" data-model="${m.id}">${modelName(m)}
        <p>檔案 ${ram(m.size)} · 最少 ${ram(m.ram)} 顯存</p><div class="row spread">${state(s,m)}
        ${admin(role)?s.downloaded.includes(m.id)?btn('choose','載入設定',m.id,'mini'):btn('download','模擬下載',m.id,'mini','downfile'):''}</div>
        </article>`).join('')}</div>`:empty('沒有相符的模型','請調整搜尋文字或類型。'))
  }
  function downloads({s,role}){
    return head('下載佇列','進度事件由此工作區模擬。',disk(s))+(s.downloads.length?`<div class="stack">
      ${s.downloads.map(j=>`<article class="pane stack" data-job="${j.id}"><div class="row spread">${modelName(model(j.model))}${badge(j.state,j.state==='已中斷'?'warn':'neutral')}</div>
        ${bar(j.pct,'下載 '+j.id)}<div class="row spread"><b>${j.id} · ${j.pct}%</b><div class="actions">
        ${!admin(role)?'':j.state==='下載中'?btn('break','在 42% 中斷',j.id)+btn('finish','完成下載',j.id,'primary')+btn('cancel','取消',j.id):
          j.state==='已中斷'?btn('cancel','取消工作',j.id):j.state==='已取消'?btn('old','補送舊進度',j.id)+(!s.downloaded.includes(j.model)&&s.downloads.find(r=>r.model===j.model)===j?btn('again','重試下載',j.id,'primary'):''):state(s,model(j.model))}
        </div></div></article>`).join('')}</div>`:empty('目前沒有下載項目','在目錄挑選尚未安裝的模型。',btn('catalog','前往目錄')))
  }
  function gauge(s,id){
    const n=usage(s,id)
    return `<div class="device" data-device="${id}"><div class="row spread"><b>${id} · GPU ${id.slice(-1)}</b><small>${clock(s)}</small></div>
      <div class="memory"><strong>${n}</strong> / 24 GiB</div>${bar(100*n/24,'已用顯存 '+id,n>20?'warn':'')}
      <small>系統 ${id==='G0'?6:3} GiB · 可用 ${ram(24-n)}</small></div>`
  }
  function picker({s,role}){
    if(!admin(role)&&!user(role))return '<p>身分僅限檢視。</p>'
    const options=(admin(role)?s.downloaded:s.running.map(m=>m.id)).map(id=>[id,id+' · '+model(id).name])
    const selected=options.some(([id])=>id===s.choice)?s.choice:options[0]?.[0]
    if(!selected)return '<p>尚無可使用的模型。</p>'
    return `<div class="stack picker"><label class="field">候選模型 ${select('choice',options,selected,'候選模型')}</label>
      ${admin(role)?`<label class="field">目標裝置 ${select('device',['G0','G1'].map(k=>[k,k+' · 可用 '+ram(24-usage(s,k))]),s.device,'目標裝置')}</label>`:''}
      <div class="row spread"><small>需要 ${ram(model(selected).ram)}</small>${btn('load',s.loading?'載入中…':'切換模型',selected,'mini','refresh',s.loading?'disabled':'')}</div>
      ${s.latest?btn('late-load','補送舊成功事件',s.latest.id,'mini quiet'):''}</div>`
  }
  const issue=s=>s.error?`<div class="load-error strip-note bad" role="alert">${E(s.error)}</div>`:''
  const status=s=>s.active?`<span class="alive"><i></i>服務中 ${s.active} · ${model(s.active).name}</span>`:badge('暫無服務','warn')
  const resources=({s})=>head('GPU 資源','用量包含系統保留及各個運行實例，固定容量 24 GiB。',btn('tick','更新取樣','','','refresh'))+
    `<div class="grid">${['G0','G1'].map(g=>`<section class="pane stack">${gauge(s,g)}${s.running.filter(m=>m.device===g).map(m=>`<div class="row spread">${modelName(model(m.id))}<b>${ram(m.ram)}</b></div>`).join('')}</section>`).join('')}</div>`
  const loading=ctx=>head('載入設定','服務中的模型不會因為候選改變而自動卸載。',btn('chat','前往對話','','','chatbox'))+
    `<div class="grid"><section class="pane stack">${status(ctx.s)}${picker(ctx)}${issue(ctx.s)}</section>
    <aside class="pane stack">${gauge(ctx.s,'G0')}${gauge(ctx.s,'G1')}</aside></div>`
  const stop=(r,role)=>user(role)||admin(role)?btn('stop','停止',r.id,'danger mini','stop'):''
  function release(ctx,d){
    const {s,role}=ctx,open=jobs(s,d.id)
    return `<section class="pane stack" data-instance="${d.id}">
      <div class="row spread">${modelName(model(d.id))}${badge(d.id===s.active?'目前目的地':'可用','ok')}</div>
      <div class="row spread"><p>${d.device} · 已用 ${ram(d.ram)} · ${open.length} 筆請求</p>
      ${admin(role)?btn('unload','卸載',d.id,'danger','db'):badge('唯讀')}</div>
      ${s.pending===d.id&&admin(role)?open.length?`<div class="strip-note warn" role="alert">仍有進行中的請求，暫時不能卸載。
        ${open.map(r=>`<div class="row">${r.id} · ${r.thread} ${stop(r,role)}</div>`).join('')}${btn('keep','取消卸載','','mini')}</div>`:
        `<div class="strip-note"><p>將只釋放 ${d.device} 上的 ${ram(d.ram)}，保留檔案及對話。</p>
        <div class="actions">${btn('release','確認卸載',d.id,'danger')}${btn('keep','取消')}</div></div>`:''}</section>`
  }
  const running=ctx=>head('運行中模型','僅可卸載沒有執行中請求的模型。',btn('loading','載入設定','','','settings'))+
    (ctx.s.running.length?`<div class="stack">${ctx.s.running.map(d=>release(ctx,d)).join('')}</div>`:empty('所有模型皆已卸載','從本機庫選擇要啟用的模型。',btn('library','開啟本機庫')))
  function siblings({s,role}){
    const a=active(s)
    return `<div class="row branches"><span>${a.index+1} / ${a.answers.length}</span>
      ${a.answers.map((b,i)=>btn('answer',String(i+1),b.id,'mini','','aria-pressed="'+(a.index===i)+'" aria-label="回答 '+(i+1)+'"')).join('')}
      ${user(role)?btn('regen','重新生成',a.parent,'mini quiet','refresh',s.active&&!s.confirm&&!s.loading&&!visibleRequest(s)?'':'disabled'):''}</div>`
  }
  function message(s,m){
    const r=m.request?s.requests.find(r=>r.id===m.request):null
    const own=m.kind==='me',text=r?r.chunks.join('')||'等待第一個片段…':m.text
    return `<article class="message ${own?'me':'bot'}" data-message="${m.id}" ${m.parent?'data-parent="'+m.parent+'"':''}>
      <div class="row by">${own?'<b>我</b>':symbol(model(r?.to||m.model||'M-A'))+'<b>'+model(r?.to||m.model||'M-A').name+'</b>'}
      ${r?`<small>${r.id} · ${r.state} · ${r.chunks.length} 段</small>`:''}</div><p>${E(text)}</p></article>`
  }
  function conversations(ctx,all=false){
    const {s}=ctx
    const recent=['C-42','C-43','C-18','C-52','C-09','C-14']
    const keys=all?[...new Set([...recent,...Object.keys(s.threads)])]:[...new Set([...recent,s.current])]
    return `<div class="conversations">${keys.map(id=>`<button class="convo" data-do="switch" data-id="${id}" aria-pressed="${s.current===id}">
      <span>${title(id)}</span><small>${id} · ${visibleRequest(s,id)?'生成中':s.threads[id].answers.length+' 個分支'}</small></button>`).join('')}</div>`
  }
  const threads=ctx=>head('對話清單','60 段本機合成對話，不包含真實使用者內容。')+conversations(ctx,true)
  const branches=ctx=>{
    const {s}=ctx,t=active(s),a=branch(s)
    return head('回答分支',s.current+' · '+title(s.current),btn('chat','查看對話','','','chat'))+
      `<section class="pane stack branch-paper"><h2>${t.base.at(-1).text}</h2><small>同一父訊息 · ${a.parent}</small>${siblings(ctx)}
        ${message(s,a)}${a.follow.map(m=>message(s,m)).join('')}<p>此分支後續有 ${a.follow.length} 則訊息。</p></section>`
  }
  function tools(ctx){
    const {s}=ctx
    return `<div class="stack tools-panel">${picker(ctx)}${gauge(s,'G0')}${gauge(s,'G1')}
      <div class="row spread"><small>本機模擬</small>${btn('tick','更新讀值','','mini','refresh')}</div></div>`
  }
  function consoleRow(ctx,r){
    const {s,role}=ctx
    const last=s.requests.find(x=>x.state==='已停止')
    return `<div class="row stream-controls">${r&&!s.auto?btn('next','下一段',r.id,'mini','play'):''}
      ${last?btn('late','補送 '+last.id,last.id,'mini','history'):''}
      ${last&&last.thread===s.current&&last.branch===branch(s).id&&!r&&user(role)?btn('retry','重試',last.id,'mini','refresh',s.active!==last.to||s.confirm?'disabled':''):''}</div>`
  }
  function chat(ctx){
    const {s,role}=ctx,t=active(s),a=branch(s),r=visibleRequest(s)
    return `<div class="chat-grid"><aside class="threads"><h2>近期對話</h2>${conversations(ctx)}${btn('threads','所有對話','','quiet','arrow')}</aside>
      <section class="reader"><div class="chat-top row spread"><div><h1>${title(s.current)}</h1><small>${s.current} · 合成對話</small></div>
      <div class="row">${btn('threads','切換','','mini narrow','chat')}${btn('panel','模型與資源','','mini narrow','chip')}${btn('branches','分支','','mini wide','branch')}</div></div>
      <div id="messages" tabindex="0" aria-label="目前對話">${t.base.map(m=>message(s,m)).join('')}${message(s,a)}${siblings(ctx)}
        ${a.follow.map(m=>message(s,m)).join('')}</div>
      <div class="compose">${issue(s)}
        ${user(role)?`<form id="send"><label><span class="sr">訊息草稿</span><textarea rows="2" id="draft" maxlength="1400" placeholder="輸入訊息 · 僅產生本機示範片段">${E(s.drafts[s.current]||'')}</textarea></label>
          <div class="row spread destination"><div>${status(s)}<small>${r?'當前 '+r.id+' → '+r.to:s.confirm?'尚未確認下次目的地':s.active?'下一則送往 '+s.active:'請先載入模型'}</small></div>
          ${r?stop(r,role):s.confirm&&s.active?btn('confirm','確認使用 '+s.active,s.active,'mini'):
            `<button type="submit" id="send-now" class="btn primary" ${s.loading||s.confirm||!s.active?'disabled':''}>${icon('send',16)}送出</button>`}</div>
        </form>${consoleRow(ctx,r)}`:`<p>${status(s)}　目前身分不能送出訊息。</p>`}</div>
      </section>
      <aside class="compute"><h2>模型與資源</h2><div id="resource-tools">${tools(ctx)}</div></aside>
      <dialog id="resource-panel" aria-label="模型與資源"><div class="row spread"><h2>模型與資源</h2>${btn('close','關閉','','mini','close')}</div></dialog></div>`
  }
  const requests=ctx=>{
    const {s,role}=ctx
    return head('請求紀錄',s.requests.length+' 筆請求 · 只記錄本機示範')+`<div class="stack">
      ${s.requests.length?s.requests.map(r=>`<section class="pane stack" data-request="${r.id}">
        <div class="row spread"><h2>${r.id} · ${r.to}</h2>${badge(r.state,r.state==='已停止'?'warn':'ok')}</div>
        <p>${r.thread} · ${r.branch} · ${r.at} · ${r.chunks.length} 段</p><p>${E(r.chunks.join(''))}</p>
        <div class="row">${btn('switch','前往對話',r.thread,'mini','chat')}${r.state==='生成中'?stop(r,role)+consoleRow(ctx,r):''}</div></section>`).join(''):
        empty('尚無訊息請求','切換模型不會替你送出草稿。',btn('chat','開啟對話'))}
      ${s.events.length?`<section class="pane stack"><h2>事件</h2>${s.events.map(e=>`<p>${e.at}　${E(e.message)}</p>`).join('')}</section>`:''}</div>`
  }
  function schedule(ctx,r){
    const {s,after,draw}=ctx
    if(!s.auto||r.state!=='生成中')return
    after('stream-'+r.id,800,()=>{
      if(r.state!=='生成中')return
      take(s,r)
      if(['chat','requests','branches','resources','running','loading'].includes(ctx.route))draw()
      schedule(ctx,r)
    })
  }
  function send(ctx,text){
    const {s,role,announce,draw}=ctx
    if(!user(role)||!both(s,s.active)||s.loading||s.confirm||visibleRequest(s)||!text?.trim()){
      announce('請確認目的模型和訊息，並等待目前請求完成。','bad');return
    }
    if(usage(s,both(s,s.active).device)>=24)return announce('快取不足，請先停止其他請求。','bad')
    const r=start(s,text)
    s.drafts[s.current]=''
    draw('#draft');schedule(ctx,r)
  }
  // Logical server time advances one second per simulated event. A generation owns one cache slot.
  function releaseCache(s,r){
    if(r.released!=null)return
    r.released=s.clock
    r.releases++
  }
  function productPane({s,route,role}){
    if(!['loading','resources','requests','running','branches'].includes(route))return ''
    const target=both(s,s.choice),needed=target?0:model(s.choice).ram
    const current=both(s,s.active)
    const board=['G0','G1'].map(id=>{
      const available=24-usage(s,id),missing=Math.max(0,needed-available)
      return `<div class="pane"><b>${id} · 可用 ${ram(available)}</b><p>生成快取 ${reserved(s,id)} GiB　／　${target?'沿用 '+target.device+' 實例':missing?'差 '+ram(missing):'可載入，剩 '+ram(available-needed)}</p></div>`
    }).join('')
    const own=route==='branches'?s.requests.filter(r=>r.thread===s.current&&r.branch===branch(s).id):s.requests
    return `<section class="pane stack" id="product"><h2>推論資源與請求追蹤</h2>
      <p>服務 ${current?current.id+' / '+current.device:'未啟用'}　→　候選 ${s.choice} / ${s.device} · 新增 ${ram(needed)}</p>
      <div class="grid">${board}</div>
      <div class="actions">
        ${admin(role)&&route==='loading'?s.loading&&s.manualLoad?btn('product-resolve','送達 '+s.loading.id+' 的載入結果',s.loading.id,'primary'):
          btn('product-hold',s.manualLoad?'恢復自動載入':'改為手動回報載入結果','','mini','',s.loading?'disabled':''):''}
        ${user(role)||admin(role)?btn('product-auto',s.auto?'逐段接收':'自動接收','','mini'):''}
        ${route!=='requests'?'<a href="#requests">請求紀錄</a>':''}</div>
      <p>本機演練每次事件推進一秒，首段延遲以模擬時鐘計算。每筆生成佔 1 GiB 快取，停止或完成即歸還。</p>
      ${own.map(r=>`<article class="pane stack" data-trace="${r.id}">
        <div class="row spread"><b>${r.id} · ${r.thread} / ${r.branch}</b> ${badge(r.state,r.state==='已停止'?'warn':'ok')}</div>
        <span>${r.to} / ${r.device} · 首段 ${r.first==null?'尚未收到':r.first-r.began+' 秒'} · 已收 ${r.chunks.length} 段</span>
        <span>快取 ${r.released==null?'使用中':'已釋放 '+r.releases+' 次'} · 忽略 ${r.dropped} 段</span>
        <div class="actions">${btn('product-branch','回到來源分支',r.id,'mini')}
          ${r.state==='已停止'&&(user(role)||admin(role))?btn('product-late','模擬補送遲到片段',r.id,'mini'):''}</div></article>`).join('')}
      ${own.length&&admin(role)?`<div>${btn('product-export','匯出請求指標','','','downfile')}</div>`:''}</section>`
  }
  function productAction(ctx,op,id){
    const {s,role,go,draw}=ctx
    const r=s.requests.find(v=>v.id===id)
    if(op==='branch'&&r){
      const t=s.threads[r.thread],idx=t.answers.findIndex(v=>v.id===r.branch)
      if(idx<0)return
      t.index=idx;s.current=r.thread
      return ctx.route==='branches'?draw():go('branches')
    }
    if(!user(role)&&!admin(role))return
    if(op==='auto'){
      s.auto=!s.auto
      for(const q of s.requests){
        ctx.cancel('stream-'+q.id)
        if(s.auto)schedule(ctx,q)
      }
    }
    if(op==='late'&&r?.state==='已停止')take(s,r,true)
    if(admin(role)){
      if(op==='hold'&&!s.loading)s.manualLoad=!s.manualLoad
      if(op==='resolve'&&s.manualLoad&&s.loading?.id===id)complete(s,s.loading)
      if(op==='export'){
        const traces=s.requests.filter(q=>ctx.route!=='branches'||q.thread===s.current&&q.branch===branch(s).id)
        const items=traces.map(({id,thread,branch,to,device,began,first,released,releases,dropped,state,chunks})=>({
          id,thread,branch,to,device,firstSeconds:first==null?null:first-began,
          elapsedSeconds:(released??s.clock)-began,releases,dropped,state,count:chunks.length
        }))
        return Weave.download('modelbay-latency.json',JSON.stringify({clock:'simulation',items}),'application/json')
      }
    }
    draw()
  }
  function action(ctx,op,id){
    if(op.startsWith('product-'))return productAction(ctx,op.slice(8),id)
    const {s,role,allow,go,draw,announce}=ctx
    if(['chat','requests','branches','downloads','library','running','loading','threads','catalog'].includes(op))return go(op)
    if(op==='switch'&&Object.hasOwn(s.threads,id)){s.current=id;return go('chat')}
    if(op==='panel'){ctx.panel=true;return openPanel(ctx)}
    if(op==='close'){closePanel(ctx);return}
    if(op==='tick'){tick(s);announce('裝置取樣已更新')}
    if(['choose','download','break','old','again','finish','cancel','release','unload','keep','late-load'].includes(op)&&
      !allow('owner','admin'))return
    if(op==='download'){
      downloadJob(s,id);return go('downloads')
    }
    if(op==='choose'&&s.downloaded.includes(id)){
      s.choice=id;return go('loading')
    }
    if(['old','again','finish','cancel','break'].includes(op)){
      const job=s.downloads.find(j=>j.id===id)
      if(!job)return
      if(op==='break'&&job.state==='下載中'){receive(s,job,42);job.state='已中斷'}
      if(op==='finish'&&job.state==='下載中')receive(s,job,100)
      if(op==='cancel'&&['下載中','已中斷'].includes(job.state)){job.state='已取消';record(s,id+' 已取消')}
      if(op==='old'&&job.state==='已取消'){
        const accepted=receive(s,job,100)
        if(!accepted){record(s,'忽略 '+id+' 的舊進度');announce('已排除 '+id+' 的舊進度')}
      }
      if(op==='again'&&job.state==='已取消')downloadJob(s,job.model)
    }
    if(op==='load'){
      const installed=both(s,id)
      if(s.loading||!s.downloaded.includes(id)||!admin(role)&&!(user(role)&&installed))return
      const req={id:'L-'+(++s.version),model:id,device:s.device}
      s.choice=id;s.loading=req;s.error=''
      record(s,req.id+' 要求切換至 '+id)
      ctx.panel=false;draw()
      if(s.manualLoad&&admin(role)&&ctx.route==='loading')return
      ctx.after('load',460,()=>{
        const changed=complete(s,req)
        draw();announce(changed?'目前服務 '+s.active:'切換未完成',changed?'':'bad')
      })
      return
    }
    if(op==='late-load'&&s.latest?.id===id){
      if(!complete(s,s.latest,true)){record(s,id+' 過期，忽略先前事件');announce('舊事件已失效')}
      ctx.panel=false
    }
    if(op==='confirm'&&user(role)&&s.active===id&&both(s,id)){
      s.confirm=false;s.error=''
      record(s,'已確認下一次目的地 '+id)
    }
    if(op==='unload'&&both(s,id))s.pending=id
    if(op==='keep')s.pending=null
    if(op==='release'&&s.pending===id&&both(s,id)&&!jobs(s,id).length){
      s.running=s.running.filter(x=>x.id!==id)
      if(s.active===id){s.active=null;s.confirm=true}
      s.pending=null
      record(s,'已卸載 '+id+'，本機檔案保留')
    }
    if(op==='answer'){
      const t=active(s),idx=t.answers.findIndex(a=>a.id===id)
      if(idx>=0)t.index=idx
    }
    if(op==='regen'){
      const t=active(s)
      if(!user(role)||!s.active||s.loading||s.confirm||id!==t.parent||visibleRequest(s))return
      const n=t.answers.length+1
      t.answers.push({id:s.current+'-A'+n,parent:t.parent,model:s.active,
        text:'第 '+n+' 版 · 先依目前服務裝置核對可用空間，再確認是否需要切換。這是本機的合成回答。',follow:[]})
      t.index=n-1
      record(s,'重新生成 '+branch(s).id)
    }
    if(['next','stop','retry','late'].includes(op)){
      const r=s.requests.find(x=>x.id===id)
      if(!r||(!user(role)&&!admin(role)))return
      if(op==='next'&&r.state==='生成中')take(s,r)
      if(op==='stop'&&r.state==='生成中'){
        ctx.cancel('stream-'+id);r.state='已停止';record(s,id+' 已停止');releaseCache(s,r)
      }
      if(op==='late'&&r.state==='已停止')take(s,r,true)
      if(op==='retry'&&r.state==='已停止'&&r.thread===s.current&&r.branch===branch(s).id&&r.to===s.active)
        return send(ctx,r.text)
    }
    draw()
  }
  function closePanel(ctx){
    const panel=$('#resource-panel')
    if(!panel)return
    ctx.panel=false
    if(panel.open)panel.close()
    $('.compute').append($('#resource-tools'))
  }
  function openPanel(ctx){
    const panel=$('#resource-panel')
    if(!panel)return
    panel.append($('#resource-tools'))
    panel.oncancel=e=>{e.preventDefault();closePanel(ctx)}
    if(!panel.open)panel.showModal()
  }
  function resume(ctx){
    const s=ctx.s
    if(s.loading){
      s.latest=s.loading;s.loading=null;s.confirm=!!s.active
      s.error='載入中斷，尚未切換。請重新載入或確認原服務。'
      record(s,s.latest.id+' 中斷，保留 '+(s.active||'無服務'))
    }
    for(const r of ctx.s.requests)schedule(ctx,r)
  }
  function mount(ctx){
    const el=$('#messages')
    if(!el)return
    const s=ctx.s,current=s.current
    el.scrollTop=s.scroll[current]??0
    el.onscroll=()=>{s.scroll[current]=el.scrollTop;ctx.save()}
    if(ctx.panel)openPanel(ctx)
    const onresize=()=>{if(innerWidth>1180&&ctx.panel)closePanel(ctx)}
    window.addEventListener('resize',onresize)
    return ()=>{el.onscroll=null;window.removeEventListener('resize',onresize)}
  }
  const views={chat,threads,branches,catalog,library:ctx=>catalog(ctx,true),downloads,running,resources,loading,requests}
  Weave.start({id:'ai',name:'Modelbay',avatar:'M',person:'模型實驗室',section:'本機工作區',version:'1.1.0',
    roles:{owner:'管理兼對話',user:'使用者',admin:'管理員',viewer:'檢視者'},
    logo:'<span class="mark">'+icon('box',22)+'</span>',workspace:'<div class="region"><i></i> Local Lab <small>離線示範</small></div>',
    pages,scenarios,seed,action,mount,resume,render:ctx=>views[ctx.route](ctx)+productPane(ctx),
    input({s,draw},el){
      if(el.id==='draft')s.drafts[s.current]=el.value
      if(el.id==='search'){s.search=el.value;draw()}
    },
    change({s,draw},el){
      if(el.id==='kind')s.kind=el.value
      else if(s.loading)return draw()
      else if(el.id==='device')s.device=el.value
      else if(el.id==='choice')s.choice=el.value
      else return
      draw()
    },
    submit(ctx,el){if(el.id==='send')send(ctx,ctx.s.drafts[ctx.s.current])},
    enter(ctx){ctx.panel=false;if(ctx.route!=='running')ctx.s.pending=null},
    switchRole(ctx){
      const {s}=ctx
      s.drafts={};s.search='';s.manualLoad=false;s.pending=null;s.error='';s.latest=null
      s.confirm=!!s.active&&s.confirm
      resume(ctx)
    }
  })
})()
