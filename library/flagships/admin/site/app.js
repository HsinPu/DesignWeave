// Ledgerly. Amounts are integer TWD. Operations re-read current role, record and revision.
;(()=>{
  'use strict'
  const {icon,esc:E,opt,badge,btn,head,empty,bar,money,download,$}=Weave
  const pages=[['inbox','審核收件匣','grid','費用中心'],['expenses','費用列表','list'],['detail','單據詳情','file'],
    ['receipt','附件預覽','folder'],['bulk','批次複核','layers'],['compare','差異比較','branch'],
    ['exceptions','例外佇列','alert','管理與稽核'],['history','審核歷程','history'],['roles','角色矩陣','team'],['audit','稽核匯出','downfile']]
  const scenarios={'admin-01':['expenses','跨頁取件'],'admin-02':['bulk','批次退回與鎖定'],
    'admin-03':['detail','補件版本衝突'],'admin-04':['history','跨部門存取'],'admin-05':['audit','匯出去識別資料']}
  const units=['台北','台中','高雄']
  const names='何子恩 江柏辰 林以真 王一禾 周子晴 紀嘉成 唐文宏 曾彥如 簡于凡 楊家維 陳昱安 邱詩雅'.split(' ')
  const classes=['差旅交通','客戶餐敘','辦公用品','教育訓練','軟體授權']
  const titles=['高鐵來回車票','訪廠聯繫餐費','會議白板耗材','團隊研習報名','圖像工具月費','機場接送費','提案會議茶點','紙材與標籤','設計講座票券','專案協作方案']
  const roleOf=role=>role==='reviewer'?0:role==='applicant'?1:11
  const code=i=>'F-'+String(i).padStart(3,'0')
  const price=a=>'NT$ '+money(a)
  const day=k=>'2026-12-'+String(k).padStart(2,'0')
  const seed=scene=>{
    const docs={}
    for(let i=1;i<=240;i++){
      const unit=Math.floor((i-1)/80),id=code(i),k=(i*7+3)%10
      const status=i===3?'草稿':(unit===0?i%3===0&&i<=33&&i!==18&&i!==12:i%4===0)?(i%2?'已退回':'已核准'):'待審'
      const owner=i===12?0:i===3?1:4*unit+1+i%3
      docs[id]={id,unit,owner,status,at:day(1+(i*7)%16),title:titles[k],type:classes[k%5],v:i===72?4:1+i%3,
        amount:i===18||i===19?1680:i===61?3200:240+((i*347)%92)*60,attachment:'RC-'+String(2040+i),locked:false}
    }
    const history=['F-201','F-018','F-019','F-061','F-072','F-084','F-006','F-033'].map((id,i)=>({
      key:'R-'+(180-i),id,unit:docs[id].unit,action:i<5?'提交':i===7?'退回':'核准',at:day(i<3?16:15)+' '+(i<4?'10':'09')+':'+(55-i*4),v:docs[id].v}))
    const selected=scene==='admin-02'?{'F-018':docs['F-018'].v,'F-061':docs['F-061'].v}:{}
    const focus=scene==='admin-03'?'F-072':scene==='admin-04'?'F-201':'F-018'
    return {docs,history,focus,selected,dept:scene==='admin-01'?'all':'0',status:scene==='admin-01'?'all':'待審',
      term:'',page:1,back:'expenses',fail:{},finished:[],reason:'',note:'',warn:'',snapshot:{...docs[focus]},
      postings:[],months:Object.fromEntries(Object.values(docs).map(d=>[d.id,periods[Number(+d.at.slice(-2)>13)]])),
      origin:Object.fromEntries(Object.keys(selected).map(id=>[id,{...docs[id]}])),memos:{},changeTo:null,filter:{dept:'all',date:'',type:'全部'},pending:null,simulate:scene==='admin-02'}
  }
  const list=s=>Object.values(s.docs)
  const picked=s=>Object.keys(s.selected)
  const total=rows=>rows.reduce((n,row)=>n+row.amount,0)
  const access=(role,d)=>!!d&&(role==='auditor'||(role==='reviewer'?d.unit===0:d.owner===roleOf(role)))
  const review=(role,d)=>role==='reviewer'&&access(role,d)&&d.owner!==roleOf(role)&&d.status==='待審'
  const denied=(text='目前身分無權檢視此單據。')=>empty('此項目受限',text,btn('return','返回可讀範圍','','','back'))
  const state=d=>badge(d.locked?'已鎖定':d.status,d.locked||d.status==='已退回'?'bad':d.status==='待審'?'warn':d.status==='已核准'?'ok':'neutral')
  const titleLink=d=>`<button class="title-link" id="open-${d.id}" data-do="open" data-id="${d.id}"><b>${d.title}</b><small>${d.id} · ${d.at.slice(5).replace('-','/')}</small></button>`
  const dateFields=(name,arr,val)=>`<select id="${name}">${arr.map(([k,x])=>opt(k,x,val)).join('')}</select>`
  const unitOptions=[['all','所有部門'],...units.map((a,i)=>[i,a])]
  const filters=s=>`<div class="list-filters"><label class="finder">${icon('search',17)}<input type="search" id="find" aria-label="搜尋單號、項目或申請人" placeholder="單號、項目、申請人" value="${E(s.term)}"></label>
    <label>部門 ${dateFields('dept',unitOptions,s.dept)}</label>
    <label>狀態 ${dateFields('state',[['all','全部狀態'],...['待審','已退回','已核准','草稿'].map(x=>[x,x])],s.status)}</label>
    ${btn('clean','重設條件','','quiet','refresh')}</div>`
  function collection({s,role}){
    return list(s).filter(d=>access(role,d)&&(s.dept==='all'||d.unit===+s.dept)&&(s.status==='all'||d.status===s.status)
      &&(!s.term||[d.id,d.title,names[d.owner]].join(' ').toLowerCase().includes(s.term.toLowerCase().trim())))
  }
  function selection(s){
    const rows=picked(s).map(id=>s.docs[id])
    return rows.length?`<aside class="selection" aria-label="跨頁選取"><div><b>已選 ${rows.length} 張　${price(total(rows))}</b>
      <small>${rows.slice(0,4).map(d=>d.id).join('、')}${rows.length>4?' 等':''}</small></div>
      <div class="actions">${btn('clear','取消選取')}${btn('bulk','複核所選','','primary','check')}</div></aside>`:''
  }
  function table(ctx,rows,compact=false){
    const {s,role}=ctx,can=role==='reviewer'
    if(!rows.length)return empty('目前沒有符合的單據','變更條件或切換到有權限的身分。',btn('clean','重設條件'))
    const eligible=rows.filter(d=>review(role,d))
    const checked=eligible.length&&eligible.every(d=>Object.hasOwn(s.selected,d.id))
    return `<div class="rows${compact?' summary':''}"><table aria-label="單據"><thead><tr>
      ${can?`<th><input type="checkbox" aria-label="選取本頁可審單據" id="check-page" ${checked?'checked':''} ${eligible.length?'':'disabled'}></th>`:''}
      <th>申請項目</th><th>申請人</th>${compact?'':'<th>費用類別</th>'}<th class="amount">金額 (TWD)</th><th>狀態</th>
      <th><span class="small">明細</span></th></tr></thead><tbody>${rows.map(d=>`<tr data-doc="${d.id}" class="${Object.hasOwn(s.selected,d.id)?'picked':''}">
        ${can?`<td class="tick">${review(role,d)?`<input type="checkbox" aria-label="選取 ${d.id}" data-choose="${d.id}" id="pick-${d.id}" ${Object.hasOwn(s.selected,d.id)?'checked':''}>`:icon('lock',15)}</td>`:''}
        <td class="item">${titleLink(d)}</td><td class="member"><div class="row"><span class="person p${d.owner%3}">${names[d.owner][0]}</span>${names[d.owner]}</div></td>
        ${compact?'':`<td class="type">${d.type}</td>`}<td class="amount">${money(d.amount)}</td><td class="state">${state(d)}</td>
        <td class="more"><button type="button" data-do="open" data-id="${d.id}" aria-label="檢視 ${d.id}">${icon('right',16)}</button></td>
      </tr>`).join('')}</tbody></table></div>`
  }
  function pager(s,size){
    const pages=Math.max(1,Math.ceil(size/20))
    return `<div class="row spread paging"><small>共 ${size} 張 · 每頁 20 張</small><div class="row">${btn('prev','上頁','','mini','left',s.page<=1?'disabled':'')}
      <b>第 ${s.page} / ${pages} 頁</b>${btn('next','下頁','','mini','right',s.page>=pages?'disabled':'')}</div></div>`
  }
  const rowsFor=ctx=>collection(ctx).slice((ctx.s.page-1)*20,ctx.s.page*20)
  function expenses(ctx){
    const {s}=ctx,filtered=collection(ctx)
    s.page=Math.max(1,Math.min(s.page,Math.ceil(filtered.length/20)))
    return head('費用列表','跨頁選取會保留到複核完成。依目前身分顯示可讀範圍。',btn('history','審核歷程','','','history'))+
      `<div class="book">${filters(s)}${table(ctx,rowsFor(ctx))}${pager(s,filtered.length)}</div>`+selection(s)+
      (s.changeTo!==null?`<dialog id="switch" aria-label="確認切換部門"><h2>切換部門會清除選取</h2><p>目前已選 ${picked(s).length} 張，切換後需重新選取。</p><div class="row">${btn('stay','保留目前部門')}${btn('change','清除後切換','','primary')}</div></dialog>`:'')
  }
  function inbox(ctx){
    const {s,role}=ctx
    const own=list(s).filter(d=>access(role,d)),pending=own.filter(d=>d.status==='待審')
    const blocked=own.filter(d=>d.locked||d.status==='已退回')
    return head('審核收件匣','2026 年 12 月 · '+(role==='auditor'?'全公司':units[0])+'費用中心',
      btn('expenses','全部費用','','','list')+btn('pending','查看待審','','primary','arrow'))+
      `<section class="stats">${[['待審單據',pending.length+' 張','file'],['待審總額',price(total(pending)),'layers'],['待處理例外',blocked.length+' 張','alert']].map(([k,v,i])=>
        `<div><span>${icon(i,17)} ${k}</span><strong>${v}</strong></div>`).join('')}</section>
      <div class="inbox-layout"><section class="book"><div class="pane-title"><h2>待審清單</h2>${btn('pending','檢視全部','','mini quiet','right')}</div>${table(ctx,pending.slice(0,7),true)}</section>
      <aside class="stack"><section class="pane split"><h2>待審金額分布</h2>
      ${classes.map((k,i)=>{const value=total(pending.filter(d=>d.type===k))
        return `<div class="category c${i}"><div class="row spread"><span>${k}</span><b>${money(value)}</b></div>${bar(100*value/Math.max(1,total(pending)),k)}</div>`}).join('')}</section>
      <section class="pane latest"><div class="pane-title"><h2>近期異動</h2>${icon('history')}</div>${trail(ctx,3)}</section></aside></div>`+selection(s)
  }
  const returnTo=()=>btn('return','返回清單','','','back')
  const kv=(a,b)=>`<div class="row spread kv"><span class="muted">${a}</span><b>${E(b)}</b></div>`
  const receipt=d=>`<div class="receipt"><small>模擬憑證 / ${d.attachment}</small><h2>${d.title}</h2>
    ${kv('開立日期',d.at)}${kv('請款單號',d.id)}${kv('經手人',names[d.owner])}
    <div class="row spread"><span>合計</span><strong>${price(d.amount)}</strong></div><div class="barcode" aria-hidden="true"></div></div>`
  const receiptView=({s,role})=>{
    const d=s.docs[s.focus]
    return head('附件預覽','',btn('detail','回到單據','','','back'))+(access(role,d)?
      `<div class="paper-desk">${receipt(d)}</div>`:denied())
  }
  function detail({s,role}){
    const d=s.docs[s.focus]
    if(!access(role,d))return head('單據詳情')+denied()
    const current=s.snapshot||d,own=d.owner===roleOf(role)
    const draft=role==='applicant'&&own&&d.status==='草稿'
    const controls=role==='reviewer'&&d.status==='待審'?`<div class="stack">
        ${own?'<div class="strip-note warn">自己的單據不得自審。可交由其他審核員處理。</div>':''}
        <label class="field">審核備註<textarea id="note" rows="3" maxlength="180" placeholder="補充核准依據">${E(s.note)}</textarea></label>
        <div class="actions">${btn('approve','核准此單',d.id,'primary','check')}${btn('update','模擬收到補件',d.id,'','refresh')}</div>
      </div>`:draft?`<form id="draft" class="stack"><label class="field">申請金額<input id="draft-amount" type="number" min="1" max="999999" required value="${d.amount}"></label><button class="btn primary">儲存草稿</button></form>`:
      `<p>${state(d)}　目前可檢視，無待處理的審核操作。</p>`
    return head('單據詳情',d.id+' · '+units[d.unit]+' · 目前讀取 v'+current.v,returnTo())+
      `<div class="case-layout"><section class="pane stack"><div class="row spread"><h2>${d.title}</h2>${state(d)}</div>
        <div>${kv('申請人',names[d.owner])}${kv('費用類別',d.type)}${kv('申請日期',d.at)}${kv('申請金額',price(current.amount))}${kv('檔案編號',current.attachment)}</div>
        ${d.v!==current.v?`<div class="strip-note warn">已有新版 v${d.v}。請先核對差異。 ${btn('compare','查看差異','','mini')}</div>`:''}
        ${s.warn?`<div role="alert" class="strip-note bad">${E(s.warn)}</div>`:''}
        ${controls}${btn('preview','開啟附件','','view-file','file')}
        <dialog id="drawer" aria-label="核對附件">${btn('close','關閉預覽','','','close')}${receipt(d)}</dialog>
      </section><section class="pane file-pane"><div class="pane-title"><h2>最新憑證</h2>${btn('receipt','完整預覽','','mini','file')}</div>${receipt(d)}</section></div>`
  }
  function compare({s,role}){
    const d=s.docs[s.focus],prev=s.snapshot||d
    return head('差異比較','',btn('detail','返回單據','','','back'))+(!access(role,d)?denied():
      `<section class="pane stack"><h2>${d.id} · ${d.title}</h2>${s.warn?`<div role="alert" class="strip-note bad">${E(s.warn)}</div>`:''}
        <div class="pair"><div>${kv('原始版本','v'+prev.v)}${kv('金額',price(prev.amount))}${kv('附件',prev.attachment)}</div>
        <div>${kv('目前版本','v'+d.v)}${kv('金額',price(d.amount))}${kv('附件',d.attachment)}</div></div>
        <p>保留備註　${E(s.note||'尚未填寫')}</p>
        <div class="row">${d.v===prev.v?badge('沒有新版'):btn('renew','已核對，載入新版',d.id,'primary','check')}
        ${btn('detail','取消，維持原檢視')}</div></section>`)
  }
  function bulk(ctx){
    const {s,role}=ctx,rows=picked(s).map(id=>s.docs[id])
    const top=head('批次複核','可填寫共同原因退回，或往下逐張核對後跨月入帳。',btn('expenses','回到費用列表','','','back'))
    if(role!=='reviewer')return top+denied('僅審核員可批次複核。')
    const done=s.finished.length?`<div class="strip-note ok" id="done">已退回 ${s.finished.length} 張　${s.finished.join('、')}</div>`:''
    if(!rows.length)return top+done+empty(done?'此批已處理完畢':'還沒有選取項目','由費用列表勾選同部門的待審單據。',btn('expenses','開啟列表','','primary'))
    const fails=Object.keys(s.fail).length
    return top+`<div class="stack">${done}<section class="pane">
      <div class="pane-title"><h2>${fails?'待重試':'待處理'} ${rows.length} 張</h2><strong>${price(total(rows))}</strong></div>
      ${rows.map(d=>`<div class="batch-line" data-doc="${d.id}"><div>${titleLink(d)}</div><b>${names[d.owner]}</b><strong>${price(d.amount)}</strong>
        <div>${state(d)} ${btn('remove','移除',d.id,'quiet mini')}</div>
        ${s.fail[d.id]?`<div role="alert" class="strip-note bad">${E(s.fail[d.id])} ${d.locked?btn('unlock','模擬解除鎖定',d.id,'mini','lock'):''}</div>`:''}
      </div>`).join('')}</section>
      <form class="pane stack" id="process"><label class="field">退回原因<textarea id="reason" minlength="2" maxlength="160" required rows="3" placeholder="說明需要補正的資料">${E(s.reason)}</textarea></label>
        ${Object.hasOwn(s.selected,'F-061')&&!fails?`<label class="row"><input type="checkbox" id="lock" ${s.simulate?'checked':''}> 模擬 F-061 送出前被鎖定</label>`:''}
        <div class="actions"><button class="btn primary">${fails?'重試未完成項目':'確認退回'}</button>${btn('clear','取消選取')}</div>
      </form></div>`
  }
  function exceptions({s,role}){
    const docs=list(s).filter(d=>access(role,d)&&(d.locked||d.status==='已退回'||s.fail[d.id]))
    return head('例外佇列','目前範圍有 '+docs.length+' 張需核對的單據。',btn('bulk','繼續批次複核'))+
      (docs.length?`<section class="pane">${docs.map(d=>`<div class="row spread kv">${titleLink(d)}${state(d)}<span>${E(s.fail[d.id]||d.reason||'待申請人補正')}</span>
        ${d.locked&&review(role,d)?btn('unlock','模擬解除鎖定',d.id,'mini'):''}</div>`).join('')}</section>`:empty('目前沒有例外','可返回收件匣檢查其他單據。'))
  }
  function trail({s,role},count=90){
    const events=s.history.filter(x=>access(role,s.docs[x.id])).slice(0,count)
    return events.length?`<ol class="trail">${events.map(x=>`<li data-event="${x.key}"><button data-do="open" data-id="${x.id}">${x.id}</button>
      <b>${x.action} · v${x.v}</b><small>${x.at.slice(5)}</small></li>`).join('')}</ol>`:'<p>目前身分還沒有紀錄。</p>'
  }
  const history=ctx=>head('審核歷程','只顯示目前有權讀取的紀錄。')+
    `<div class="stack"><div class="pane">${trail(ctx)}</div><div class="row"><p>驗證連結存取</p>${btn('open','外部單據連結','F-201')}${btn('open','審核員自己的單據','F-012')}${btn('open','申請人的草稿','F-003')}</div></div>`
  const roles=ctx=>head('角色矩陣','3 個部門 · 12 位成員，示範切換不連到公司帳號。',btn('lab','切換角色','','','user'))+
    `<section class="pane"><div class="table-wrap"><table><thead><tr><th>身分</th><th>檢視</th><th>修改</th><th>匯出</th></tr></thead><tbody>
      <tr><td>申請人</td><td>本人</td><td>本人草稿</td><td>無</td></tr><tr><td>審核員</td><td>台北</td><td>非本人待審</td><td>無</td></tr>
      <tr><td>稽核員</td><td>跨部門</td><td>唯讀</td><td>去識別</td></tr></tbody></table></div>
      ${units.map((u,i)=>kv(u,names.slice(i*4,i*4+4).join('、'))).join('')}<p>目前示範身分　${names[roleOf(ctx.role)]}</p></section>`
  function entries(s){
    const f=s.filter
    return s.history.filter(e=>(!f.date||e.at.slice(0,10)===f.date)&&(f.dept==='all'||e.unit===+f.dept)&&(f.type==='全部'||e.action===f.type))
      .map(e=>[e.key,e.id,units[e.unit],e.at,e.action,e.v])
  }
  const columns=['稽核碼','單號','部門','時間 UTC+8','動作','版本']
  function audit({s,role}){
    const top=head('稽核匯出','固定欄位，不包含人名、備註和附件。')
    if(role!=='auditor')return top+denied('請切換稽核員才可匯出。')
    const f=s.filter,rows=entries(s)
    return top+`<section class="book"><div class="list-filters"><label>日期 <input type="date" id="date" value="${E(f.date)}"></label>
      <label>部門 ${dateFields('unit',unitOptions,f.dept)}</label><label>動作 ${dateFields('type',['全部','核准','退回','補件','提交','修改'].map(k=>[k,k]),f.type)}</label></div>
      <div class="pane-title"><h2>符合 ${rows.length} 筆</h2>${btn('snapshot','準備匯出','','primary','downfile',rows.length?'':'disabled')}</div>
      ${s.pending?`<div class="strip-note"><b>確認目前的 ${s.pending.length} 筆</b><div class="row">${btn('download','下載 CSV','','primary')}${btn('abort','取消')}</div></div>`:''}
      ${rows.length?`<div class="table-wrap"><table><thead><tr>${columns.map(k=>`<th>${k}</th>`).join('')}</tr></thead><tbody>${rows.map(a=>`<tr>${a.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty('沒有相符的紀錄','更改日期、部門或動作。')}</section>`
  }
  function log(s,d,action){
    const step=s.history.length-8
    s.history.unshift({key:'R-'+(181+step),id:d.id,unit:d.unit,action,v:d.v,
      at:day(17+Math.floor(step/840))+' '+String(9+Math.floor((step%840)/60)).padStart(2,'0')+':'+String(step%60).padStart(2,'0')})
  }
  function clear(s){
    s.selected={};s.origin={};s.finished=[];s.fail={};s.reason='';s.changeTo=null
  }
  function choose(s,d,value){
    if(!picked(s).length&&value)s.finished=[]
    if(value&&!s.selected[d.id])s.origin[d.id]={...d}
    if(value)s.selected[d.id]??=d.v
    else{delete s.selected[d.id];delete s.fail[d.id]}
  }
  function submit(ctx,form){
    const {s,role,draw,announce,allow}=ctx
    if(form.id==='draft'){
      const d=s.docs[s.focus],amount=Number($('#draft-amount').value)
      if(!allow('applicant')||!access(role,d)||d.status!=='草稿'||s.snapshot?.v!==d.v||!Number.isSafeInteger(amount)||amount<1||amount>999999)return
      d.amount=amount;d.v++;log(s,d,'修改');s.snapshot={...d};draw();return announce('草稿已儲存')
    }
    if(form.id!=='process'||!allow('reviewer')||!picked(s).length)return
    if(s.reason.trim().length<2)return announce('請填寫退回原因','bad')
    if(s.simulate&&s.selected['F-061'])s.docs['F-061'].locked=true
    s.simulate=false
    for(const id of picked(s)){
      const d=s.docs[id]
      if(!review(role,d)||d.v!==s.selected[id]){s.fail[id]='版本或身分已變動。請重新檢視再選取。';continue}
      if(d.locked){s.fail[id]='上鎖中，請核對解除後再試。';continue}
      d.status='已退回';d.reason=s.reason.trim();d.v++
      log(s,d,'退回')
      s.finished.push(id)
      delete s.selected[id];delete s.fail[id]
      if(s.focus===id)s.snapshot={...d}
    }
    if(!picked(s).length)s.reason=''
    draw()
    announce(picked(s).length?'部分項目未完成':'退回成功',picked(s).length?'bad':'')
  }
  const readOnly=['history','receipt','detail','expenses','compare','bulk']
  // Only a reviewed revision can create a posting. Notes and receipt references stay private.
  const periods=['2026-12','2027-01']
  function budget(rows){
    return periods.map(month=>{
      const used=total(rows.filter(r=>r.month===month))
      return {month,used,remaining:50000-used}
    })
  }
  function productPane({s,route,role}){
    if(!['reviewer','auditor'].includes(role))return ''
    const audit=role==='auditor'
    const rows=s.postings.filter(r=>!audit||r.sent)
    if(!audit&&['detail','compare'].includes(route)&&s.selected[s.focus]&&access(role,s.docs[s.focus])){
      const d=s.docs[s.focus]
      return `<section id="product" class="pane stack"><h2>批次核對 · ${d.id}</h2>
        <p>選取 v${s.selected[d.id]}　／　目前 v${d.v}　${E(s.memos[d.id]||'')}</p>
        <div class="actions">${route==='compare'&&d.v!==s.selected[d.id]&&review(role,d)&&!d.locked?btn('product-accept','確認差異，更新這張複核單',d.id,'primary'):''}
        <a href="#bulk">返回跨月批次</a></div></section>`
    }
    if(audit?route!=='audit':!['bulk','history'].includes(route))return ''
    const ids=picked(s).filter(id=>review(role,s.docs[id]))
    const panel=budget(rows).map(b=>`<div class="pane"><b>${b.month}　${price(b.used)}</b><p>剩餘 ${price(b.remaining)}${b.remaining<0?' · 超支':''}</p></div>`).join('')
    return `<section id="product" class="pane stack"><h2>${audit?'會計核對 · 已交接帳目':'跨月核准 · 批次分錄'}</h2>
      <p>本次演練每月預算 NT$ 50,000。只計入跨月批次核准的單據，13 日後預設次月，送出前可調整。</p>
      <div class="pair">${panel}</div>
      ${!audit&&route==='bulk'&&ids.length?`<div class="stack">${ids.map(id=>{
        const d=s.docs[id],original=s.origin[id]||d
        return `<div data-review="${id}" class="pane stack"><div class="row spread"><b>${id} · v${s.selected[id]} · ${price(original.amount)}</b>
          ${badge(d.locked?'已鎖定':d.v!==s.selected[id]?'版本變動':'可入帳',d.locked||d.v!==s.selected[id]?'bad':'ok')}</div>
          <label class="field">${id} 核對理由 <input id="memo-${id}" data-memo="${id}" maxlength="120" value="${E(s.memos[id]||'')}" placeholder="記錄補件依據"></label>
          <div class="actions">${btn('product-month','入帳 '+s.months[id]+' · 切換月份',id)}
            ${btn('product-lock',d.locked?'模擬解除鎖定':'模擬他人鎖定',id)}${btn('product-diff','核對原始與最新憑證',id)}</div>
          ${s.fail[id]?`<p role="alert">${E(s.fail[id])}</p>`:''}</div>`
      }).join('')}<div class="actions">${btn('product-post','核准仍符合條件的單據','','primary','check')}</div></div>`:''}
      ${rows.length?`<div class="stack">${rows.map(r=>`<div class="row spread" data-post="${r.id}">
        <b>${r.id} · v${r.source} → v${r.v}</b> ${r.month} / ${price(r.amount)} / ${r.sent?'已交接':'待交接'}
        ${audit?'':`<span>${E(s.memos[r.id]||'')}</span>`}</div>`).join('')}</div>
        <div class="actions">${audit?btn('product-export','匯出月結對帳檔','','primary','downfile'):
          rows.some(r=>!r.sent)?btn('product-send','交給會計核對','','primary'):badge('請切換稽核員，到稽核匯出核對','ok')}</div>`:
        '<p>尚無分錄。核准後交接的資料會列在稽核匯出。</p>'}</section>`
  }
  function productAction(ctx,op,id){
    const {s,role,draw,go}=ctx
    if(op==='export'&&role==='auditor'&&ctx.route==='audit'){
      const rows=s.postings.filter(r=>r.sent).map(({id,month,source,v,amount})=>({id,month,source,v,amount}))
      if(rows.length)download('ledgerly-close.json',JSON.stringify({currency:'TWD',budget:budget(rows),rows}),'application/json')
      return
    }
    if(!ctx.allow('reviewer'))return
    const d=s.docs[id]
    if(op==='send'&&['bulk','history'].includes(ctx.route)){
      for(const r of s.postings)if(!r.sent&&access(role,s.docs[r.id]))r.sent=true
    }
    if(op==='post'&&ctx.route==='bulk'){
      if(s.simulate&&s.selected['F-061'])s.docs['F-061'].locked=true
      s.simulate=false
      for(const key of picked(s)){
        const q=s.docs[key],source=s.selected[key]
        if(!review(role,q)||s.postings.some(r=>r.id===key)){s.fail[key]='已處理或權限變動';continue}
        if(q.locked){s.fail[key]='其他人正在處理，解除後可重試';continue}
        if(q.v!==source){s.fail[key]='需先核對新版憑證';continue}
        const month=s.months[key]
        if(!periods.includes(month)){s.fail[key]='請先選擇有效月份';continue}
        q.v++;q.status='已核准';q.note=s.memos[key]||''
        s.postings.push({id:key,v:q.v,source,month,amount:q.amount,sent:false})
        log(s,q,'核准');choose(s,q,false)
        if(key===s.focus)s.snapshot={...q}
      }
    }
    if(s.selected[id]&&review(role,d)){
      if(op==='lock'){d.locked=!d.locked;delete s.fail[id]}
      if(op==='month')s.months[id]=periods[Number(s.months[id]===periods[0])]
      if(op==='diff'){
        s.focus=id;s.snapshot={...(s.origin[id]||d)};s.back='bulk';s.note='';s.warn=''
        return go('compare')
      }
      if(op==='accept'&&ctx.route==='compare'&&s.focus===id&&!d.locked){
        s.snapshot={...d};s.origin[id]={...d};s.selected[id]=d.v;delete s.fail[id]
        return go('bulk')
      }
    }
    draw()
  }
  function action(ctx,op,id){
    if(op.startsWith('product-'))return productAction(ctx,op.slice(8),id)
    const {s,allow,role,go,draw,announce}=ctx
    const d=s.docs[s.focus]
    if(readOnly.includes(op))return go(op)
    if(op==='open'&&Object.hasOwn(s.docs,id)){
      if(['expenses','inbox','bulk','history','exceptions'].includes(ctx.route))s.back=ctx.route
      s.focus=id;s.note='';s.warn=''
      s.snapshot=access(role,s.docs[id])?{...s.docs[id]}:null
      return go('detail')
    }
    if(op==='return'){s.restore=s.focus;return go(s.back)}
    if(op==='clean'){s.term='';s.status='all';s.dept='all';s.page=1;clear(s)}
    if(op==='pending'){s.status='待審';s.term='';s.page=1;return go('expenses')}
    if(op==='prev'||op==='next')s.page+=op==='next'?1:-1
    if(op==='stay'||op==='change'){
      $('#switch')?.close()
      if(op==='change'){s.dept=s.changeTo;s.page=1;clear(s)}
      s.changeTo=null
      return draw('#dept')
    }
    if(op==='clear'){clear(s);if(ctx.route==='bulk')return go('expenses')}
    if(op==='remove'&&s.docs[id])choose(s,s.docs[id],false)
    if(op==='preview'&&access(role,d)){
      if(matchMedia('(min-width:720px) and (max-width:1100px)').matches)return $('#drawer').showModal()
      return go('receipt')
    }
    if(op==='close')return $('#drawer')?.close()
    if(op==='unlock'&&review(role,s.docs[id])){
      s.docs[id].locked=false;s.fail[id]='鎖定已解除，請再確認。'
    }
    if(['approve','update','renew'].includes(op)){
      if(!allow('reviewer')||id!==s.focus||!access(role,d)||!s.snapshot)return
      if(!review(role,d)||d.locked){s.warn='拒絕操作。無審核權、已鎖定或不可自審。';return draw()}
      if(op==='update'){
        d.v++;d.amount+=480;d.attachment='AD-'+d.v+'-'+d.id;log(s,d,'補件')
        announce('已收到 v'+d.v+'，原檢視仍是 v'+s.snapshot.v)
      }else if(op==='renew'){
        s.snapshot={...d};s.warn=''
        return go('detail')
      }else if(s.snapshot.v!==d.v){
        s.warn='版本已變更，未送出核准。請先比對補件。'
        return go('compare')
      }else{
        d.v++;d.status='已核准';d.note=s.note;log(s,d,'核准')
        s.note='';s.warn='';s.snapshot={...d};choose(s,d,false)
        announce('已核准 '+id)
      }
    }
    if(op==='snapshot'&&allow('auditor')&&entries(s).length)s.pending=entries(s)
    if(op==='abort')s.pending=null
    if(op==='download'&&allow('auditor')&&s.pending){
      const actual=entries(s)
      if(actual.length&&JSON.stringify(actual)===JSON.stringify(s.pending)){
        const csv=[columns,...actual].map(a=>a.join(',')).join('\r\n')
        download('ledgerly-audit.csv','\uFEFF'+csv+'\r\n','text/csv')
        announce('已送出 '+actual.length+' 筆')
      }
      s.pending=null
    }
    draw()
  }
  function change(ctx,el){
    const {s,role,draw}=ctx
    if(el.id==='dept'&&el.value!==s.dept){
      if(picked(s).length)s.changeTo=el.value
      else{s.dept=el.value;s.page=1}
    }else if(el.id==='state'){s.status=el.value;s.page=1}
    else if(el.id==='lock')s.simulate=el.checked
    else if(el.id==='check-page'){
      const rows=ctx.route==='expenses'?rowsFor(ctx):list(s).filter(d=>access(role,d)&&d.status==='待審').slice(0,7)
      for(const d of rows)if(review(role,d))choose(s,d,el.checked)
    }else if(el.dataset.choose){
      const d=s.docs[el.dataset.choose]
      if(review(role,d))choose(s,d,el.checked)
    }else if(['date','unit','type'].includes(el.id)){
      s.filter[el.id==='unit'?'dept':el.id]=el.value;s.pending=null
    }else return
    draw()
  }
  const views={inbox,expenses,detail,receipt:receiptView,bulk,compare,exceptions,history,roles,audit}
  Weave.start({id:'admin',version:'1.1.0',name:'Ledgerly',avatar:'財',person:'財務中心',section:'費用管理',
    logo:`<span class="ledger">${icon('layers',23)}</span>`,workspace:'<div class="company">青岑製造 <small>TW · 2026 / 12</small></div>',
    roles:{reviewer:'審核員',applicant:'申請人',auditor:'稽核員'},pages,scenarios,seed,action,submit,change,
    role:({'admin-04':'applicant','admin-05':'auditor'})[new URLSearchParams(location.search).get('task')]||'reviewer',
    render:ctx=>views[ctx.route](ctx)+productPane(ctx),
    input({s,draw},el){
      if(el.id==='find'){s.term=el.value;s.page=1;draw()}
      if(el.id==='reason')s.reason=el.value
      if(el.id==='note')s.note=el.value
      if(el.dataset.memo&&s.selected[el.dataset.memo])s.memos[el.dataset.memo]=el.value
    },
    switchRole({s,role}){
      clear(s);s.note='';s.warn='';s.pending=null;s.restore=null;s.term='';s.page=1;s.simulate=false
      s.snapshot=access(role,s.docs[s.focus])?{...s.docs[s.focus]}:null
      s.filter={dept:'all',date:'',type:'全部'}
      s.status='all';s.dept='all';s.back='expenses'
    },
    enter({s,route,role}){
      const id=location.hash.split('/')[1]
      if(['detail','compare','receipt'].includes(route)&&id&&s.focus!==id){
        s.focus=Object.hasOwn(s.docs,id)?id:''
        s.snapshot=access(role,s.docs[s.focus])?{...s.docs[s.focus]}:null
        s.note='';s.warn=''
      }
      if(route!=='audit')s.pending=null
      if(route!=='expenses')s.changeTo=null
    },
    mount({s,draw}){
      if($('#switch')){
        $('#switch').oncancel=e=>{e.preventDefault();s.changeTo=null;draw('#dept')}
        $('#switch').showModal()
      }
      if(s.restore){
        const item=document.getElementById('open-'+s.restore)
        s.restore=null
        if(item)requestAnimationFrame(()=>item.focus())
      }
    }
  })
})()
