// Northgrid. Minute offsets refer to the fixed local demonstration day, not the system clock.
;(()=>{
  'use strict'
  const {esc:E,opt,icon,btn,tool,head,badge,bar,empty,$}=Weave
  const rooms={R1:'內湖',R2:'南港',R3:'新竹',R4:'台中'}
  const ids=Array.from({length:120},(_,i)=>'H-'+String(i+1).padStart(2,'0'))
  const slot=id=>Number(id.slice(2))
  const room=id=>'R'+(slot(id)===70?2:slot(id)===69?1:slot(id)===7?2:slot(id)===6?3:1+(slot(id)-1)%4)
  const cards=id=>slot(id)<=48
  const two=n=>String(n).padStart(2,'0')
  const time=m=>two(Math.floor((m+1440)%1440/60))+':'+two((m+1440)%60)
  const minutes=t=>{const [h,m]=t.split(':').map(Number);return h*60+m}
  const gpuRoom=id=>id+' · '+room(id)+' '+rooms[room(id)]
  const clock=s=>time(s.now)+' UTC+8'
  const lag=(s,id)=>s.now-(s.paused[id]??s.now)
  const temp=(s,id,g=0)=>{
    if(id==='H-07')return g?84:87
    const n=slot(id)
    if([2,10,14,18,22,26].includes(n))return 88+n%4
    return 42+(n*7+g*11+Math.floor((s.now-lag(s,id))/5))%39
  }
  const health=(s,id)=>lag(s,id)>10?['資料過期','warn']:temp(s,id)>=82?['過熱','bad']:['正常','ok']
  const utilization=(n,m)=>Math.min(98,Math.max(6,Math.round(47+24*Math.sin(m/12+n)+13*Math.cos(m/7)+7*Math.sin(n*m/73)+n%7)))
  const cpu=(s,id)=>utilization(slot(id),s.now-lag(s,id))
  function sample(s,id,g,at){
    if(at>s.now-lag(s,id)||at< s.now-1435)return null
    if(id==='H-07'&&g===1&&at===575)return null
    const fixes=s.history[id]||{}
    if(Object.hasOwn(fixes,at))return fixes[at][g]
    const n=slot(id)*2+g
    return Math.round((4+utilization(n,at)*.19)*10)/10
  }
  const mem=v=>v==null?'缺樣':v.toFixed(1)+' GiB'
  const original=[
    ['E-204','H-07',0,598,'GPU 溫度超標'],['E-205','H-07',1,596,'GPU 溫度超標'],
    ['E-199','H-10',0,589,'GPU 溫度超標'],['E-189','H-02',1,556,'GPU 溫度超標'],
    ['E-180','H-14',0,532,'GPU 溫度超標'],['E-156','H-18',0,455,'GPU 溫度超標']
  ]
  function seed(task){
    return {host:'H-07',event:'E-204',rack:'all',term:'',order:'name',page:0,
      now:600,paused:{},history:{},window:60,point:task==='ops-02'?575:600,pair:['G0','G1'],
      events:original.map(([id,host,card,min,title])=>({id,host,card,min,title,ack:null})),simulate:false,
      log:[],maintenance:[],next:1,start:'10:30',end:'11:00',note:'',message:'',notify:82,zone:'R2',
      selected:'',onlyOpen:false}
  }
  const views=[
    ['fleet','主機總覽','grid','基礎設施'],['zones','機房地圖','layers'],['host','主機詳情','server'],
    ['compare','GPU 比較','chip'],['history','指標歷史','activity'],
    ['events','事件收件匣','bell','值班中心'],['timeline','事件時間線','history'],
    ['maintenance','維護排程','calendar'],['rules','通知規則','settings'],['log','交班紀錄','file']
  ]
  const scenarios={
    'ops-01':['fleet','依溫度查找主機'],
    'ops-02':['compare','兩張卡的缺失取樣'],
    'ops-03':['events','確認單一過熱事件'],
    'ops-04':['history','過期與遲到的讀值'],
    'ops-05':['maintenance','維護衝突與交班']
  }
  const logo='<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path fill="var(--accent)" d="m16 1 15 8-15 8L1 9z"/><path stroke="var(--accent)" stroke-width="3" d="m2 16 14 7 14-7M2 23l14 7 14-7"/><path d="m10 9 6-3 6 3-6 3z" fill="var(--on)"/></svg>'
  function spark(values,tone='var(--chart)',width=98,height=32){
    const hi=Math.max(...values),lo=Math.min(...values)
    const points=values.map((v,i)=>[i*width/(values.length-1),height-4-(v-lo)*(height-8)/(hi-lo||1)].join(',')).join(' ')
    return `<svg class="spark" viewBox="0 0 ${width} ${height}" aria-hidden="true"><polygon points="0,${height} ${points} ${width},${height}" fill="${tone}" opacity=".09"/><polyline points="${points}" stroke="${tone}" fill="none" stroke-width="2" stroke-linejoin="round"/></svg>`
  }
  const allEvents=s=>s.events.filter(e=>!e.ack)
  function gauges(s){
    const count=ids.filter(id=>!health(s,id).includes('ok')).length
    const mean=Math.round(ids.reduce((sum,id)=>sum+cpu(s,id),0)/ids.length)
    const used=ids.filter(cards).reduce((sum,id)=>sum+sample(s,id,0,s.now-lag(s,id))+sample(s,id,1,s.now-lag(s,id)),0)
    const active=ids.filter(id=>lag(s,id)<=10)
    const ticks=Array.from({length:18},(_,i)=>s.now-85+i*5)
    const percent=ticks.map(t=>ids.reduce((u,id)=>u+utilization(slot(id),Math.min(t,s.paused[id]??t)),0)/120)
    const gpu=ticks.map(t=>ids.filter(cards).reduce((u,id)=>u+sample(s,id,0,t)+sample(s,id,1,t),0))
    const series=[
      ['回報中主機',active.length,' / 120','server','zones',`<small class="bad">${count} 台需留意</small>`],
      ['平均 CPU',mean,' %','activity','fleet',spark(percent)],
      ['GPU 顯存',Math.round(used/2304*100),' %','chip','compare',spark(gpu,'var(--chart2)')],
      ['未確認事件',allEvents(s).length,' 筆','bell','events',spark(ticks.map(t=>allEvents(s).filter(e=>e.min<=t).length),'var(--bad)')]
    ]
    return `<div class="gauges">${series.map(([k,v,u,g,dest,plot])=>`<a class="pane gauge" href="#${dest}"><span class="row muted">${icon(g)} ${k}</span><div><b>${v}<small>${u}</small></b>${plot}</div></a>`).join('')}</div>`
  }
  function trend(s,host,interactive=false){
    const slots=Math.round(s.window/5)+1
    const points=Array.from({length:slots},(_,i)=>s.now-(slots-i-1)*5)
    const x=i=>54+i*562/(slots-1)
    const y=n=>178-(n/24)*154
    const curves=s.pair.map((card,i)=>{
      let path='',fresh=true
      const vals=points.map(v=>sample(s,host,Number(card.at(-1)),v))
      vals.forEach((v,n)=>{
        if(v==null){fresh=true;return}
        path+=(fresh?'M':'L')+x(n).toFixed(2)+' '+y(v).toFixed(2)
        fresh=false
      })
      const last=vals.at(-1)
      const stroke=i?'var(--chart2)':'var(--chart)'
      return `<path d="${path}" stroke="${stroke}" fill="none" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>${last==null?'':`<circle cx="616" cy="${y(last)}" r="4.5" fill="${stroke}" stroke="var(--panel)" stroke-width="2"/>`}`
    }).join('')
    const selected=Math.max(0,points.indexOf(s.point))
    const grid=[0,6,12,18,24].map(v=>`<path d="M54 ${y(v)} H616" stroke="var(--line)" stroke-dasharray="3 4"/><text x="40" y="${y(v)+5}" text-anchor="end">${v}</text>`).join('')
    const labels=Array.from({length:5},(_,i)=>`<text x="${x(i*(slots-1)/4)}" y="204" text-anchor="middle">${time(points[i*(slots-1)/4])}</text>`).join('')
    const at=s.point
    const values=s.pair.map((card,i)=>{
      const g=Number(card.at(-1))
      const val=sample(s,host,g,at)
      let t=at
      while(t>s.now-1435&&sample(s,host,g,t)===null)t-=5
      return `<div class="sample" data-card="${card}"><span class="key key-${i}">${card}</span><b>${mem(val)}</b><small>${val==null?'上次回報 ':''}${time(t)}</small></div>`
    }).join('')
    return `<article class="pane trend">
    <div class="pane-title"><h2>顯存用量 <span>· ${host}</span></h2><div class="seg">${[60,360,1440].map(m=>btn('window',m/60+'h',m,'mini','','aria-pressed="'+(m===s.window)+'"')).join('')}</div></div>
    <div class="values">${values}</div>
    <svg class="plot" role="img" aria-label="${host}，G0 和 G1 顯存，GiB，每 5 分鐘一筆。缺樣處留白" viewBox="0 0 652 216">${grid}${labels}${curves}<path stroke="var(--muted)" opacity=".6" stroke-dasharray="4 4" d="M${x(selected)} 18V178"/></svg>
    ${interactive?`<label class="row">取樣時間 <output>${time(at)}</output><input id="sample" type="range" min="${Math.max(points[0],s.now-1435)}" max="${s.now}" step="5" value="${at}" aria-label="時間軸"></label>
    <div class="actions">${btn('at','09:35 缺樣',575,'mini')}${btn('at','最新',s.now,'mini')}</div>`:`<a class="detail-link" href="#compare" data-for="${host}">逐點比較${icon('right',15)}</a>`}
    </article>`
  }
  const onDuty=ctx=>ctx.role!=='viewer'
  function activity(ctx){
    const {s}=ctx
    return `<article class="pane incidents"><div class="pane-title"><h2>當班事件</h2><a href="#events">查看全部 ${icon('right',14)}</a></div>
      ${s.events.slice(0,4).map(e=>`<button class="feed-item" data-do="timeline" data-id="${e.id}">
        <i class="hot">${icon('alert',16)}</i><span><b>${e.host} · G${e.card}</b><small>${e.title}　${e.id}</small></span><span>${time(e.min)}<small class="${e.ack?'ok':'warn'}">${e.ack?'已確認':'未確認'}</small></span></button>`).join('')}
    </article>`
  }
  function filtered(s){
    return ids.filter(id=>(s.rack==='all'||s.rack===room(id))&&id.includes(s.term.trim().toUpperCase()))
      .sort((a,b)=>s.order==='hot'?temp(s,b)-temp(s,a):s.order==='cpu'?cpu(s,b)-cpu(s,a):0)
  }
  function fleet(ctx){
    const {s}=ctx
    const list=filtered(s),size=6
    s.page=Math.min(s.page,Math.max(0,Math.ceil(list.length/size)-1))
    const visible=list.slice(s.page*size,s.page*size+size)
    const top=`<div class="row spread filters"><h2>主機清單 <small>${list.length}</small></h2><div class="actions">
      <label class="find">${icon('search',16)}<input id="search" aria-label="搜尋主機" placeholder="搜尋主機" value="${E(s.term)}"></label>
      <select id="rack" aria-label="機房">${opt('all','所有機房',s.rack)}${Object.entries(rooms).map(([k,v])=>opt(k,k+' '+v,s.rack)).join('')}</select>
      <select id="sort" aria-label="排序">${opt('name','主機編號',s.order)}${opt('hot','溫度由高到低',s.order)}${opt('cpu','CPU 使用率',s.order)}</select></div></div>`
    const table=`<div class="hosts"><div class="host-row colnames"><span>主機 / 機房</span><span>健康狀態</span><span>CPU</span><span>G0 顯存</span><span>溫度</span><span>最後回報</span><span></span></div>${visible.map(id=>`<button id="host-${id}" data-do="host" data-id="${id}" class="host-row">
      <span class="host-key">${icon('server')}<b>${id}</b><small>${room(id)}</small></span>
      ${badge(...health(s,id))}<span class="row usage">${cpu(s,id)}% ${bar(cpu(s,id),id+' CPU','accent')}</span>
      <span class="mem">${cards(id)?mem(sample(s,id,0,s.now-lag(s,id))):'無 GPU'}</span>
      <strong class="${health(s,id)[1]}">${temp(s,id)} °C</strong>
      <span class="mono muted last">${time(s.now-lag(s,id))}</span>${icon('right',15)}
    </button>`).join('')}</div>`
    return head('主機總覽','全部 4 個機房　/　更新於 '+clock(s),btn('tick','更新取樣',5,'','refresh')+btn('jump-events','事件收件匣 '+allEvents(s).length,'','primary','bell'))+
      gauges(s)+`<div class="insights">${trend(s,'H-07')}${activity(ctx)}</div><article class="pane table-pane">${top}
      ${list.length?table:empty('找不到主機','換個條件，或清除目前篩選。',btn('clear','清除篩選'))}
      <div class="pager row spread"><span>每頁 6 台 · 共 ${list.length} 台</span><span class="actions">${tool('prev','上一頁','left','',!s.page?'disabled':'')} 第 ${s.page+1} 頁 ${tool('next','下一頁','right','',(s.page+1)*size>=list.length?'disabled':'')}</span></div></article>`
  }
  function zones(ctx){
    const {s}=ctx
    return head('機房地圖','每格代表一台主機。選擇格子即可檢查設備。')+
      `<div class="row legend">${badge('正常','ok')}${badge('過熱','bad')}${badge('過期','warn')}</div><div class="zone-grid">${Object.entries(rooms).map(([key,v])=>{
        const hosts=ids.filter(n=>room(n)===key)
        return `<article class="pane"><div class="pane-title"><h2>${key} · ${v}</h2>${btn('zone','清單 '+hosts.length,key,'mini','list')}</div>
        <div class="rack-grid">${hosts.map(id=>`<button class="rack ${health(s,id)[1]}" title="${id} · ${health(s,id)[0]}" aria-label="${id} ${health(s,id)[0]}" data-do="host" data-id="${id}">${slot(id)}<small>${health(s,id)[0]}</small></button>`).join('')}</div></article>`
      }).join('')}</div>`
  }
  const picker=(s,onlyGpu=false)=>`<select id="machine" aria-label="目標主機">${ids.filter(id=>!onlyGpu||cards(id)).map(id=>opt(id,gpuRoom(id),s.host)).join('')}</select>`
  function host(ctx){
    const {s}=ctx,id=s.host
    return head(gpuRoom(id),'每 5 分鐘回報一次 · '+clock(s),btn('back','返回清單','','','back')+picker(s))+
      `<div class="stack"><div class="grid">
      <article class="pane"><h2>健康狀態</h2><p class="readout ${health(s,id)[1]}">${health(s,id)[0]}</p><small>於 ${time(s.now-lag(s,id))} 回報</small></article>
      <article class="pane"><h2>處理器</h2><b class="readout">${cpu(s,id)}%</b>${bar(cpu(s,id),'CPU','accent')}</article>
      <article class="pane"><h2>最高溫度</h2><b class="readout">${temp(s,id)} °C</b><p>過熱門檻 82 °C</p></article></div>
      ${cards(id)?trend(s,id):empty('此節點僅使用 CPU','沒有可供比較的顯示卡。')}
      <article class="pane stack"><h2>主機工具</h2><div class="actions">
      <a class="btn" href="#history">檢視最新取樣</a><a class="btn" href="#maintenance">維護排程</a>
      ${s.events.filter(e=>e.host===id).map(e=>btn('timeline','事件 '+e.id,e.id)).join('')}</div></article></div>`
  }
  function compare({s}){
    const id=cards(s.host)?s.host:'H-07'
    const times=Array.from({length:Math.min(288,s.window/5+1)},(_,i)=>s.now-i*5)
    const states=times.map(t=>`<tr data-time="${time(t)}"><td>${btn('at',time(t),t,'mini'+(s.point===t?' primary':''))}</td>${s.pair.map(g=>`<td>${mem(sample(s,id,Number(g.at(-1)),t))}</td>`).join('')}</tr>`).join('')
    return head('GPU 比較','在同一台主機的兩張卡之間對齊取樣。每張容量 24 GiB。',picker({...s,host:id},true))+
      `<div class="stack">${trend(s,id,true)}
      <article class="pane"><div class="pane-title"><h2>逐筆讀值 · ${id}</h2>${btn('flip','交換卡片順序','','mini','refresh')}</div>
      <p>缺樣不計入用量。選擇時間可對齊圖表。</p>
      <div tabindex="0" role="region" aria-label="逐筆讀值" class="table-wrap samples-table"><table><thead><tr><th scope="col">時間</th>${s.pair.map(g=>`<th scope="col">${g}</th>`).join('')}</tr></thead><tbody>${states}</tbody></table></div></article></div>`
  }
  function historyView({s}){
    const id=s.host,last=s.now-lag(s,id),paused=s.paused[id]!=null
    const rows=Array.from({length:12},(_,i)=>s.now-5*i)
    return head('指標歷史','模擬時間 '+clock(s)+' · 超過 10 分鐘未收到取樣視為過期',picker(s))+
      `<div class="stack"><article class="pane stack"><div class="row spread"><h2>${id} · 最後回報</h2>${badge(...health(s,id))}</div>
      <strong class="readout" id="latest">${time(last)} · ${cards(id)?mem(sample(s,id,0,last)):utilization(slot(id),last)+' %'}</strong>
      <div class="actions">${btn('pause',paused?'恢復回報':'暫停回報',id,'primary',paused?'play':'pause')}${btn('tick','前進 15 分鐘',15,'','clock')}${btn('late','補一筆遲到資料',id)}</div>
      <p>暫停和補送只影響本機示範。模擬時間會同步套用到所有機房。</p></article>
      <article class="pane"><h2>最近一小時</h2><table><thead><tr><th>時間</th><th>${cards(id)?'G0 顯存':'CPU'}</th><th>狀態</th></tr></thead>
      <tbody>${rows.map(t=>`<tr><td>${time(t)}</td><td>${t>last?'—':cards(id)?mem(sample(s,id,0,t)):utilization(slot(id),t)+'%'}</td><td>${t>last?'中斷':s.history[id]?.[t]?'延遲補送':'已回報'}</td></tr>`).join('')}</tbody></table></article></div>`
  }
  function ticket(ctx,e){
    const {s}=ctx
    const value=temp(s,e.host,e.card)
    return `<article data-event="${e.id}" class="ticket pane">
      <div class="row"><span class="hot">${icon('alert',18)}</span><h2>${e.id}</h2>${badge(e.ack?'已確認':'未確認',e.ack?'ok':'warn')}</div>
      <div><strong>${e.host} / G${e.card}</strong><p>${time(e.min)}　${e.title}</p></div>
      <div class="temperature bad">${value} °C · 過熱</div>
      <div class="actions">${btn('timeline','紀錄',e.id,'','history')}${e.ack?`<span class="ok">${time(e.ack.at)}　${E(e.ack.name)}</span>`:
        btn('ack','確認事件',e.id,'primary','check',onDuty(ctx)?'':'disabled title="觀察員僅供檢視"')}</div>
      ${e.error?`<p class="bad" role="alert">${e.error}</p>`:''}</article>`
  }
  function events(ctx){
    const {s}=ctx,rows=s.onlyOpen?allEvents(s):s.events
    return head('事件收件匣','確認不會消除設備異常。'+(onDuty(ctx)?'':'觀察員僅能檢視。'),
      btn('only','只看未確認 '+allEvents(s).length,'','','filter','aria-pressed="'+s.onlyOpen+'"'))+
      `<div class="stack">${onDuty(ctx)?`<label class="row muted"><input type="checkbox" id="reject" ${s.simulate?'checked':''}>模擬下一次確認失敗</label>`:''}
      ${rows.map(e=>ticket(ctx,e)).join('')||empty('處理完畢','沒有未確認的事件。',btn('only','顯示全部'))}</div>`
  }
  function timeline(ctx){
    const {s}=ctx,e=s.events.find(n=>n.id===s.event)||s.events[0]
    return head('事件時間線',e.id+' · '+gpuRoom(e.host),`<a class="btn" href="#events">返回收件匣</a>`)+
      `<div class="stack">${ticket(ctx,e)}
      <article class="pane"><ol class="timeline"><li><b>${time(e.min)}</b>　卡片 G${e.card} 讀到 ${temp(s,e.host,e.card)} °C</li>
      <li><b>${time(e.min)}</b>　產生事件 ${e.id}</li>
      ${e.ack?`<li><b>${time(e.ack.at)}</b>　${E(e.ack.name)} 已確認</li>`:'<li>等待值班人員處理</li>'}
      </ol>${btn('host','查看 '+e.host,e.host,'','server')}</article></div>`
  }
  const muted=(s,id,t)=>s.maintenance.some(w=>w.host===id&&t>=w.start&&t<w.end)
  function maintenance({s,role}){
    const admin=role==='admin'
    return head('維護排程','只暫停指定主機的模擬通知。事件記錄不會被刪除。',picker(s))+
      `<div class="stack"><article class="pane stack"><h2>${gpuRoom(s.host)}</h2>
      ${admin?`<form id="plan" class="row"><label class="field">開始<input required type="time" id="begin" value="${E(s.start)}"></label><label class="field">結束<input required type="time" id="end" value="${E(s.end)}"></label>
      <button class="btn primary" type="submit">加入排程</button></form>`:'<p>僅管理員可新增或取消維護。</p>'}
      <p role="status" id="conflict" class="bad">${E(s.message)}</p>
      <div>10:45 通知預覽　${s.host} ${muted(s,s.host,645)?'暫停':'開啟'}　H-01 ${muted(s,'H-01',645)?'暫停':'開啟'}</div>
      </article>
      <article class="pane stack"><h2>當日排程</h2>${s.maintenance.map(w=>`<div class="row spread"><strong>${w.id} · ${w.host}</strong>${time(w.start)}–${time(w.end)}
      ${admin?btn('cancel','取消排程',w.id):''}</div>`).join('')||'<p>尚未建立維護時段。</p>'}
      <a href="#log">交班紀錄</a></article></div>`
  }
  function rules({s,role}){
    return head('通知規則','模擬通知門檻與硬體過熱警戒分開設定。')+
      `<article class="pane stack"><label class="field">通知溫度 · ${s.notify} °C<input id="threshold" type="range" min="60" max="100" step="1" value="${s.notify}" ${role!=='admin'?'disabled':''}></label>
      <small>管理員可以修改通知門檻。設備健康警戒維持 82 °C。</small>
      <h2>目前會收到通知的主機</h2><div class="actions">${ids.filter(id=>temp(s,id)>=s.notify&&!muted(s,id,s.now)&&lag(s,id)<=10).map(id=>btn('host',id,id,'mini')).join('')||'沒有符合的主機'}</div></article>`
  }
  function log({s,role}){
    return head('交班紀錄','本機演練當日 · '+clock(s))+
      `<div class="stack">${role==='viewer'?'':`<form id="handoff" class="pane stack">
      <label class="field">交班內容<textarea required id="note" rows="3" maxlength="240">${E(s.note)}</textarea></label>
      <div><button type="submit" class="btn primary">新增交班</button></div></form>`}
      <article class="pane"><ol class="timeline">${[...s.log].reverse().map(e=>`<li><b>${time(e.at)} · ${E(e.who)}</b><p>${E(e.body)}</p></li>`).join('')||'<li>尚無交班紀錄</li>'}</ol></article></div>`
  }
  const addLog=(ctx,body)=>ctx.s.log.push({at:ctx.s.now,who:ctx.role==='admin'?'管理員':'值班員',body})
  const pageFns={fleet,zones,host,compare,history:historyView,events,timeline,maintenance,rules,log}
  function tick(s,n){
    s.now+=n
    s.point=s.now
  }
  // Pin the sampled window and card, then carry the same evidence into maintenance.
  function incidentRow(s,e,at){
    const service=room(e.host)==='R2'?'南港轉碼池':'影像索引'
    return {event:e.id,host:e.host,card:e.card,at,service,
      points:[at-10,at-5,at].map(m=>({at:m,v:sample(s,e.host,e.card,m)})),
      ticket:null,conflict:'',attempts:[],result:null}
  }
  function maintenanceState(s,r){
    if(r.result)return '服務已恢復 · '+r.result.success+'/20'
    if(r.ticket){
      const active=s.maintenance.find(m=>m.id===r.ticket)
      if(!active)return '排程已取消'
      if(r.attempts.some(v=>v.ticket===r.ticket))return '探測 0/20 · 回報中斷，恢復回報後重試'
      return r.ticket+' · '+time(active.start)+'–'+time(active.end)+' · 待複查'
    }
    return r.conflict?'與 '+r.conflict+' 衝突，未套用':'服務降載'
  }
  function productPane({s,route,role}){
    const incident=s.incident
    if(route==='timeline'){
      const e=s.events.find(q=>q.id===s.event)
      return `<article id="product" class="pane stack"><h2>同窗調查　／　${e.host} · G${e.card}</h2>
        <p>連結另一台異常主機，固定同一組三個取樣點。確認告警只代表已讀。</p>
        <div class="actions">${btn('product-inspect','在 GPU 比較定位這張卡',e.id,'primary')}</div></article>`
    }
    if(route==='compare'){
      const hostId=cards(s.host)?s.host:'H-07'
      return `<section class="pane stack" id="product"><h2>鎖定故障窗 · ${time(s.point-10)}–${time(s.point)}</h2>
        <div class="actions">${s.events.filter(e=>e.host===hostId).map(e=>btn('product-pin','追蹤 '+e.id+' · G'+e.card,e.id)).join('')||'此主機沒有待查事件'}</div>
        ${incident?'<a href="#maintenance">回到已固定的兩台主機</a>':''}</section>`
    }
    if(!incident||!['maintenance','log','host','history','events'].includes(route))return ''
    const done=incident.rows.every(v=>v.result)
    return `<section id="product" class="pane stack">
      <div class="pane-title"><h2>${incident.id}　／　${time(incident.at-10)}–${time(incident.at)} · 服務影響</h2>
        ${badge(done?'服務複查完成':'逐機處理',done?'ok':'warn')}</div>
      <div class="grid">${incident.rows.map(r=>{
        const ack=s.events.find(e=>e.id===r.event).ack
        const last=r.points.at(-1)
        const late=last.v==null?incident.late[r.event]:null
        return `<article class="pane stack" data-trace="${r.event}"><div><b>${r.host} / G${r.card} · ${r.event}</b>
        <p>${r.service} · ${ack?'已確認':'未確認'}　／　${temp(s,r.host,r.card)} °C</p></div>
        <div>${r.points.map(v=>`<div class="row spread"><span>${time(v.at)}</span><strong>${mem(v.v)}</strong></div>`).join('')}</div>
        ${last.v==null?`<p>原取樣未知，未當作 0。${late?'另收到延遲回報 · '+mem(late.value)+'，未改寫原樣本。':''}</p>`:''}
        <strong>${maintenanceState(s,r)}</strong>
        <div class="actions">${btn('product-card','查原取樣',r.event)}
          ${last.v==null&&!late&&role!=='viewer'?btn('product-late','模擬補送',r.event):''}
          ${!r.result&&r.ticket&&incident.handoff&&role!=='viewer'?btn('product-probe','排程結束後模擬複查',r.event):''}</div>
        </article>`
      }).join('')}</div>
      <p>複查會推進模擬時間並執行 20 次服務探測，回報中斷時請先到指標歷史恢復回報。服務恢復和硬體溫度分開判讀。</p>
      <div class="actions">${route==='maintenance'&&role==='admin'&&!done?btn('product-schedule','依上方時段安排未完成主機','','primary'):''}
        ${role!=='viewer'&&!incident.handoff?btn('product-handoff','轉入交班'):''}
        ${route!=='maintenance'?'<a class="btn" href="#maintenance">維護排程</a>':''}
        <a class="btn" href="#log">交班紀錄</a>${btn('product-export','匯出追蹤紀錄')}</div></section>`
  }
  function productAction(ctx,op,id){
    const {s,go,role,draw,announce}=ctx
    const e=s.events.find(q=>q.id===id),c=s.incident
    if(op==='inspect'&&e){s.host=e.host;s.point=Math.floor(e.min/5)*5;s.event=id;return go('compare')}
    if(op==='pin'&&e){
      if(c&&!c.rows.every(v=>v.result))return go('maintenance')
      const other=s.events.find(q=>q.host!==e.host)
      s.host=e.host;s.event=e.id
      s.incident={id:'NG-'+e.id+'-'+s.point,at:s.point,handoff:false,late:{},rows:[e,other].map(v=>incidentRow(s,v,s.point))}
      return go('maintenance')
    }
    if(!c)return
    const r=c.rows.find(v=>v.event===id)
    if(op==='card'&&r){s.host=r.host;s.point=c.at;s.event=r.event;s.window=s.now-c.at>60?1440:60;return go('compare')}
    if(op==='export')return Weave.download(c.id+'.json',JSON.stringify({...c,demo:true,asOf:s.now}), 'application/json')
    if(role==='viewer')return announce('觀察員僅供檢視','bad')
    if(op==='schedule'&&ctx.allow('admin')){
      const a=minutes(s.start),b=minutes(s.end)
      if(!(a>=s.now&&a<b&&b<1440))return announce('請選當天有效的未來時段','bad')
      for(const row of c.rows){
        if(row.result||s.maintenance.some(m=>m.id===row.ticket))continue
        const conflict=s.maintenance.find(m=>m.host===row.host&&m.start<b&&a<m.end)
        row.conflict=conflict?.id||''
        row.ticket=null
        if(conflict)continue
        row.ticket='M-'+s.next++
        s.maintenance.push({id:row.ticket,host:row.host,start:a,end:b})
        addLog(ctx,c.id+' · '+row.ticket+' · '+row.host+' / G'+row.card+' · '+time(a)+'–'+time(b))
      }
    }
    if(op==='handoff'&&!c.handoff){
      c.handoff=true
      addLog(ctx,c.id+' · '+c.rows.map(row=>row.host+' / G'+row.card+' · '+maintenanceState(s,row)).join('，'))
      return go('log')
    }
    if(op==='late'&&r&&!c.late[id]&&r.points.at(-1).v==null){
      c.late[id]={received:s.now,source:c.at,value:8.4}
      addLog(ctx,c.id+' · 補送 '+id+' · '+time(c.at)+'，保留原取樣')
    }
    if(op==='probe'&&r&&c.handoff&&!r.result){
      const item=s.maintenance.find(m=>m.id===r.ticket&&m.host===r.host)
      if(!item)return announce('原排程已取消，請重新安排。','bad')
      tick(s,Math.max(0,item.end-s.now))
      const success=s.paused[r.host]==null?20:0
      const attempt={ticket:r.ticket,at:s.now,success}
      r.attempts.push(attempt)
      if(success)r.result=attempt
      addLog(ctx,c.id+' · '+r.service+' · '+r.host+' / G'+r.card+' · '+success+'/20，溫度未解除')
    }
    draw()
  }
  function action(ctx,op,id){
    if(op.startsWith('product-'))return productAction(ctx,op.slice(8),id)
    const {s,go,draw,announce}=ctx
    if(op==='host'&&ids.includes(id)){
      s.host=id
      s.selected=ctx.route==='fleet'?id:''
      return go('host')
    }
    if(op==='back')return go('fleet')
    if(op==='jump-events')return go('events')
    if(op==='timeline'&&s.events.some(e=>e.id===id)){s.event=id;return go('timeline')}
    if(op==='zone'&&Object.hasOwn(rooms,id)){s.rack=id;s.term='';s.page=0;return go('fleet')}
    if(op==='clear'){s.rack='all';s.term='';s.page=0}
    if(op==='prev'||op==='next')s.page=Math.max(0,s.page+(op==='prev'?-1:1))
    if(op==='tick'){tick(s,Number(id));announce('已更新至 '+time(s.now))}
    if(op==='at'&&Number(id)<=s.now){
      s.point=Number(id)
      if(s.now-s.point>s.window)s.window=1440
    }
    if(op==='window'){
      s.window=Number(id)
      if(s.point<s.now-s.window)s.point=s.now
    }
    if(op==='flip')s.pair.reverse()
    if(op==='pause'&&id===s.host){
      if(s.paused[id]!=null){delete s.paused[id];announce('已恢復，最新樣本 '+time(s.now))}
      else{s.paused[id]=s.now;announce('已暫停 '+id)}
    }
    if(op==='late'&&id===s.host){
      const t=s.now-lag(s,id)-10
      s.history[id]??={}
      s.history[id][t]=[6.2,8.4]
      announce('補入 '+time(t)+' 的取樣，目前讀值不變。')
    }
    if(op==='only')s.onlyOpen=!s.onlyOpen
    if(op==='ack'){
      if(!ctx.allow('admin','duty'))return
      const e=s.events.find(n=>n.id===id)
      if(!e||e.ack)return
      if(s.simulate){
        s.simulate=false
        e.error='連線逾時，尚未更新。請重試。'
        announce('確認失敗','bad')
      }else{
        e.error=''
        e.ack={at:s.now,name:'林筱安'}
        addLog(ctx,'確認 '+id+' · '+e.host+' / G'+e.card)
        announce('已確認 '+id+'，設備仍過熱。')
      }
    }
    if(op==='cancel'){
      if(!ctx.allow('admin'))return
      const item=s.maintenance.find(m=>m.id===id)
      if(!item)return
      s.maintenance=s.maintenance.filter(m=>m.id!==id)
      s.message=''
      addLog(ctx,'取消 '+id+' · '+item.host)
      announce('已取消 '+id)
    }
    draw()
  }
  function submit(ctx,form){
    const {s,draw,announce}=ctx
    if(form.id==='plan'&&ctx.allow('admin')){
      const start=minutes(s.start),end=minutes(s.end)
      const conflict=s.maintenance.find(w=>w.host===s.host&&w.start<end&&start<w.end)
      if(!(start>=s.now&&start<end&&end<1440))s.message='請選擇當天尚未開始且起點早於終點的時段。'
      else if(conflict)s.message='與 '+conflict.id+' 的 '+time(conflict.start)+'–'+time(conflict.end)+' 時段重疊。'
      else{
        const id='M-'+s.next++
        s.maintenance.push({id,host:s.host,start,end})
        addLog(ctx,'安排 '+id+' · '+s.host+' '+s.start+'–'+s.end)
        s.message=''
        announce('已建立維護時段')
      }
      draw(s.message?'#begin':undefined)
    }
    if(form.id==='handoff'&&ctx.allow('duty','admin')&&s.note.trim()){
      addLog(ctx,s.note.trim());s.note='';draw('#note');announce('已新增交班')
    }
  }
  Weave.start({
    id:'ops',name:'Northgrid',person:'林筱安',avatar:'林',section:'基礎設施',version:'1.1.0',logo,
    workspace:`<a class="tenant" href="#zones"><span>TW</span>台灣製作中心${icon('down',14)}</a>`,
    role:new URLSearchParams(location.search).get('task')==='ops-05'?'admin':'duty',
    roles:{duty:'值班員',viewer:'觀察員',admin:'管理員'},theme:'dark',pages:views,scenarios,seed,action,submit,
    render:ctx=>pageFns[ctx.route](ctx)+productPane(ctx),
    input({s,draw},el){
      if(el.id==='search'){s.term=el.value;s.page=0;draw()}
      if(el.id==='begin')s.start=el.value
      if(el.id==='end')s.end=el.value
      if(el.id==='note')s.note=el.value
    },
    change(ctx,el){
      const {s,draw}=ctx
      if(el.id==='machine'&&ids.includes(el.value)){s.host=el.value;s.message=''}
      else if(el.id==='rack'){s.rack=el.value;s.page=0}
      else if(el.id==='sort'){s.order=el.value;s.page=0}
      else if(el.id==='sample')s.point=Number(el.value)
      else if(el.id==='reject'){s.simulate=el.checked;return}
      else if(el.id==='threshold'&&ctx.allow('admin')){s.notify=Number(el.value);addLog(ctx,'變更通知溫度為 '+s.notify+' °C')}
      else return
      draw()
    },
    switchRole({s}){s.note='';s.simulate=false;s.message=''},
    mount({s,route,announce,save}){
      const link=$('.detail-link')
      if(link)link.onclick=()=>{s.host=link.dataset.for;save()}
      if(route==='fleet'&&s.selected){
        const former=s.selected
        s.selected=''
        requestAnimationFrame(()=>{
          const match=document.getElementById('host-'+former)
          if(!match)announce('原主機已離開此頁。','bad')
          ;(match||$('button.host-row')||$('#search'))?.focus()
        })
      }
    }
  })
})()
