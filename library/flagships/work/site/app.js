// One issue map and stable per-sprint sequences, independent of presentation.
;(()=>{
  'use strict'
  const {icon,esc:E,opt,btn,head,badge,empty,bar,$}=Weave
  const pages=[['board','專案看板','board','規劃'],['inbox','工作收件匣','file'],['projects','專案總覽','grid'],['list','工作列表','list'],
    ['issue','工作詳情','layers'],['cycle','週期規劃','refresh','協作'],['schedule','時程','calendar'],['people','成員負載','team'],
    ['saved','已存檢視','bookmark'],['log','動態紀錄','history']]
  const scenarios={'work-01':['list','在我的列表新增'],'work-02':['board','移動與撤銷'],'work-03':['board','調整開發容量'],
    'work-04':['issue','本機暫排與遠端更新'],'work-05':['list','儲存私人檢視']}
  const lanes=['待處理','開發中','待驗收','已完成','封存']
  const projects=['行動商店','品牌網站改版','資料平台','元件庫','創作者方案','結算服務']
  const names='孟琪 柏元 皓宇 安淇 孟琪 亦茜 廷安 家齊 以廷 穎芝 予軒 恆文 芷柔 沛辰 柏瑋 以欣 子宸 泳恩 俊誠 沁妤 子寧 姍姍 子昀 承杰'.split(' ')
  const titles=['導覽列的縮排規則','分享連結和社群預覽','首頁動態設計','付款欄位提示','商品篩選條件','圖片載入順序','搜尋建議與空狀態','鍵盤焦點修正','語言選單','更新圖示系統']
  const specific={5:'製作首頁概念圖',9:'規劃手機導覽',12:'調整首屏主標層級',22:'整理訪談摘要',31:'商品分類文案',41:'更新服務條款連結',48:'增加列印樣式',56:'同步產品照片',63:'補上鍵盤操作說明',74:'確認測試環境'}
  const initial=[12,9,31,5,22,41,48,56,63,74]
  const categories=['設計','體驗研究','前端','內容']
  const person=i=>`<span class="person t${i%4}" title="${names[i]} · M-${i+1}" aria-label="${names[i]}">${names[i][0]}</span>`
  const code=i=>'W-'+String(i).padStart(2,'0')
  const members=p=>[0,1,2,3].map(i=>p*4+i)
  const key=(p,c,l)=>[p,c,l].join('-')
  const bucket=(s,l,c=s.c,p=s.p)=>s.order[key(p,c,l)]
  const cap=(s,c=s.c)=>s.limits[key(s.p,c,1)]??(s.p===1&&c===4?2:5)
  const pos=(s,d)=>bucket(s,d.l,d.c,d.p).indexOf(d.id)
  const mine=4
  const viewRows=s=>lanes.flatMap((_,l)=>bucket(s,l).map(k=>s.docs[k]))
  const active=(s,id=s.focus)=>s.docs[id]?.p===s.p?s.docs[id]:null
  const count=(s,c)=>lanes.reduce((n,_,l)=>n+bucket(s,l,c).length,0)
  const enabled=role=>role!=='guest'
  function seed(scene){
    const docs={},order={}
    for(let p=0;p<6;p++)for(let c=1;c<=8;c++)for(let l=0;l<5;l++)order[key(p,c,l)]=[]
    let seq=0
    for(let i=1;i<=480;i++){
      const id=code(i),p=[1,0,2,3,4,5][Math.floor((i-1)/80)]
      const special=p===1&&initial.includes(i)
      const c=special?4:p===1?[1,2,3,5,6,7,8][seq++%7]:1+Math.floor((i-1)%80/10)
      const l=special?[0,0,0,1,2,2,3,3,3,3][initial.indexOf(i)]:i%4
      const title=(special?specific[i]:titles[(i-1)%10]+' · '+Math.ceil(i/10))
      docs[id]={id,p,c,l,title,owner:[12,22,31].includes(i)?mine:p*4+(i+1)%4,type:i%4,v:1,
        desc:special?'依照 12 月品牌檢視的意見，更新「'+title+'」並完成跨裝置驗收。':'在本週期核對範圍、實作及驗收條件。',
        points:1+[1,2,4][i%3],parent:i===12?'W-09':null,day:1+(i*3)%10}
      order[key(p,c,l)].push(id)
    }
    for(let l=0;l<5;l++)order[key(1,4,l)]=initial.map(code).filter(k=>docs[k].l===l)
    if(scene==='work-03'){docs['W-12'].l=1;order['1-4-0'].shift();order['1-4-1'].push('W-12')}
    return {docs,order,limits:{},p:1,c:4,focus:scene==='work-04'?'W-31':scene==='work-03'?'W-09':'W-12',lane:0,
      links:{'W-31':['W-22']},plan:null,planNotice:null,serial:480,log:[],saved:[],move:null,pending:null,undo:null,opener:null,conflict:null,last:'',failed:null,
      owner:scene==='work-01'?String(mine):'all',state:'all',sort:'position',keyword:'',draft:null,notes:{},from:'board',peek:false}
  }
  const sprint=s=>'P-'+(s.p+1)+' · 第 '+s.c+' 週期'
  const menu=(id,options,current,label)=>`<select id="${id}" aria-label="${label}">${options.map(([v,t])=>opt(v,t,current)).join('')}</select>`
  const selectCycle=(s,id='cycle')=>menu(id,Array.from({length:8},(_,i)=>[i+1,'第 '+(i+1)+' 週期']),s.c,'週期')
  const peopleOptions=(s,all=true)=>[...all?[['all','所有負責人']]:[],...members(s.p).map(i=>[i,names[i]+(i===mine?'（我）':'')])]
  const chips=d=>badge(categories[d.type],['accent','ok','warn','neutral'][d.type])
  const create=ctx=>enabled(ctx.role)?btn('add','新增工作','','primary','plus'):''
  const cardBtn=(id,text)=>`<button id="open-${id}" data-do="open" data-id="${id}" class="task-title">${E(text)}</button>`
  const undo=ctx=>ctx.s.undo&&enabled(ctx.role)?btn('undo','撤銷移動','','','undo'):''
  const readonly=()=>empty('訪客唯讀','請切換到專案成員或負責人。',btn('lab','情境與角色'))
  function projectTools(ctx){
    const {s}=ctx
    return `<div class="actions">${menu('project',projects.map((x,i)=>[i,x]),s.p,'選擇專案')}${selectCycle(s)}</div>`
  }
  function changeForm(ctx){
    const {s,role}=ctx
    if(!s.draft||!enabled(role))return ''
    const a=s.draft
    return `<dialog id="create" aria-label="新增工作"><form id="create-form" class="stack" novalidate><h2>新增工作</h2><p>${projects[s.p]} · ${sprint(s)}</p>
      <label class="field">工作標題<input autocomplete="off" id="new-title" maxlength="76" value="${E(a.title)}" placeholder="需要完成什麼？"></label>
      <label class="field">負責人${menu('assignee',peopleOptions(s,false),a.owner,'指派負責人')}</label>
      <label class="field">說明<textarea id="description" maxlength="500">${E(a.desc)}</textarea></label>
      ${a.error?`<p role="alert" class="bad">${a.error}</p>`:''}
      <div class="actions"><button class="btn primary">建立工作</button>${btn('cancel-add','取消')}</div></form></dialog>`
  }
  function movement(ctx){
    const {s}=ctx
    if(!s.move||!enabled(ctx.role))return ''
    const {id,l,after}=s.move
    const d=s.docs[id],items=bucket(s,l,d.c).filter(k=>k!==id)
    return `<dialog id="move" aria-label="移動工作"><form id="move-form" class="stack"><h2>移至另一欄</h2><p>${id}　${E(d.title)}</p>
      <label class="field">目的欄${menu('destination',lanes.map((x,i)=>[i,x]),l,'目的欄')}</label>
      <label class="field">新位置${menu('after',[['first','排在最前面'],...items.map(k=>[k,k+' 後方'])],after,'新位置')}</label>
      <div class="actions"><button class="btn primary" id="confirm-move">移動</button>${btn('cancel-move','取消')}</div></form></dialog>`
  }
  const moveBtn=(d,ctx)=>enabled(ctx.role)?btn('move','移至',d.id,'quiet mini','','aria-label="移至其他位置 '+d.id+'"'):''
  function card(ctx,id){
    const {s,role}=ctx,d=s.docs[id]
    const focus=s.focus===id
    return `<article class="ticket ${focus?'marked':''}" data-card="${id}" draggable="${enabled(role)}">
      <div class="row spread">${chips(d)}<span class="serial">${id}</span></div>
      ${id==='W-05'?'<div class="composition" aria-hidden="true"><i></i><i></i><b>Aa</b></div>':''}
      ${cardBtn(d.id,d.title)}
      ${parents(s,id).length?`<small>${icon('branch',13)} 相依 ${parents(s,id).join('、')}</small>`:d.parent?`<small>${icon('layers',13)} 子工作 · ${d.parent}</small>`:''}
      <div class="row spread"><span class="row">${person(d.owner)}<small>${icon('calendar',13)} 12/${10+d.day}</small></span>${moveBtn(d,ctx)}</div></article>`
  }
  function limits({s,role}){
    const n=bucket(s,1).length,max=cap(s)
    return `<div class="row sprint-limit"><span class="${n>=max?'warn':'muted'}">開發中 <b>${n}/${max}</b></span>
      ${role==='lead'?`<label>上限 <input id="limit" type="number" min="${Math.max(1,n)}" max="40" value="${max}"></label>${btn('limit','更新上限','','mini')}`:''}</div>`
  }
  function board(ctx){
    const {s,role}=ctx
    const done=bucket(s,3).length,qty=count(s,s.c)
    const article=active(s)
    return head(projects[s.p],sprint(s)+'　·　'+qty+' 項工作',projectTools(ctx)+create(ctx))+
      `<div class="workspace-tools row spread"><div class="actions"><button class="viewing" aria-pressed="true" data-do="board">${icon('board',17)} 看板</button>${btn('list','列表','','quiet','list')}${btn('schedule','時程','','quiet','calendar')}</div>
      <div class="row">${undo(ctx)}<span class="team">${members(s.p).map(person).join('')}</span>${limits(ctx)}</div></div>
      <div class="row spread board-sub"><span class="row"><b>本期已完成 ${done} / ${qty}</b>${bar(qty?100*done/qty:0,'週期進度')}</span>
      <small>${role==='guest'?'訪客唯讀':'選「移至」，亦可拖放或聚焦後按 M'}</small></div>
      ${s.failed?`<div class="strip-note warn" role="alert">${E(s.failed.why)} ${enabled(role)?btn('retry','重試移動',s.failed.id,'mini'):''}</div>`:''}
      <div class="lane-tabs">${menu('lane',lanes.map((k,i)=>[i,k+' · '+bucket(s,i).length]),s.lane,'切換欄位')}</div>
      <div class="board-frame ${s.peek?'with-detail':''}"><div class="columns">
      ${lanes.map((k,l)=>`<section class="lane l${l} ${s.lane===l?'current':''}" data-lane="${l}" aria-label="${k}">
        <div class="row spread lane-label"><h2>${k} <small>${bucket(s,l).length}${l===1?'/'+cap(s):''}</small></h2>
          ${enabled(ctx.role)&&l===0?btn('add','新增','','quiet mini','plus'):''}</div>
        <div class="cards">${bucket(s,l).map(id=>card(ctx,id)).join('')||'<p class="blank">此欄沒有工作</p>'}</div>
      </section>`).join('')}</div>${s.peek&&article?`<aside class="pane peek stack"><div class="row spread"><b>${article.id}</b>${btn('hide','關閉','','mini','close')}</div>${issueBody(ctx,article)}</aside>`:''}</div>`
  }
  function filtered(s){
    const data=viewRows(s).filter(d=>(s.owner==='all'||d.owner===+s.owner)&&
      (s.state==='all'||(s.state==='open'?d.l<3:d.l===+s.state))&&
      (!s.keyword||[d.title,d.id].join(' ').toLowerCase().includes(s.keyword.toLowerCase())))
    return s.sort==='position'?data:data.sort((a,b)=>s.sort==='id'?a.id.localeCompare(b.id,undefined,{numeric:true}):a.day-b.day)
  }
  function sheet(ctx,items){
    return items.length?`<section class="sheet pane">${items.map(d=>`<div class="workrow" data-record="${d.id}" data-status="${d.l}">
      <span class="serial">${d.id}</span>${cardBtn(d.id,d.title)}<span class="state st${d.l}">${lanes[d.l]}</span>
      <span class="row who">${person(d.owner)} ${names[d.owner]}</span>${moveBtn(d,ctx)}</div>`).join('')}</section>`:
      empty('沒有符合的工作','換一組條件或新增工作。',btn('reset-filter','清除條件'))
  }
  function list(ctx){
    const {s,role}=ctx,items=filtered(s)
    return head('工作列表',projects[s.p]+' · '+sprint(s)+' · '+items.length+' 項工作',projectTools(ctx)+create(ctx))+
      `<div class="row filters"><input type="search" id="find" aria-label="搜尋工作" placeholder="搜尋標題或編號" value="${E(s.keyword)}">
      ${menu('owner',peopleOptions(s),s.owner,'負責人')}${menu('state',[['all','全部狀態'],['open','未完成'],...lanes.map((x,i)=>[i,x])],s.state,'狀態')}
      ${menu('sort',[['position','看板順序'],['id','依編號'],['day','依到期日']],s.sort,'排序')}
      ${enabled(role)?btn('save','保存檢視','','','bookmark'):''}${btn('reset-filter','清除條件','','quiet')}</div>`+sheet(ctx,items)
  }
  const inbox=ctx=>head('工作收件匣','本期指派給我的未完成工作',projectTools(ctx)+create(ctx))+
    (enabled(ctx.role)?sheet(ctx,viewRows(ctx.s).filter(d=>d.owner===mine&&d.l<3)):readonly())
  const saved=({s,role})=>head('已存檢視','條件會隨著專案資料重新計算。',btn('list','編輯篩選','','','filter'))+
    (!enabled(role)?readonly():s.saved.length?`<div class="stack">${s.saved.map(v=>`<section class="pane row spread" data-saved="${v.id}">
      <div><h2>${projects[v.p]} · 第 ${v.c} 週期</h2><p>${v.owner==='all'?'所有人':names[v.owner]} · ${v.state==='open'?'未完成':lanes[v.state]||'全部'} · ${E(v.keyword||'所有標題')}</p></div>
      <div class="row"><a href="#list/${v.id}" class="btn primary">開啟私人檢視</a>${btn('forget','移除',v.id)}</div></section>`).join('')}</div>`:
    empty('還沒有已存檢視','在工作列表設定負責人、狀態及排序，選擇「保存檢視」。'))
  function portfolio({s}){
    return head('專案總覽','6 個專案 · 24 名成員 · '+Object.keys(s.docs).length+' 項工作')+`<div class="portfolio">
      ${projects.map((name,i)=>{
        const all=Object.values(s.docs).filter(d=>d.p===i),done=all.filter(d=>d.l===3).length
        return `<article class="pane stack"><div class="row spread"><span class="serial">P-${i+1}</span><span class="team">${members(i).map(person).join('')}</span></div>
          <h2>${name}</h2><div class="row spread"><span>完成 ${done} / ${all.length}</span>${btn('project','開啟',String(i),'quiet mini','arrow')}</div>
          ${bar(done*100/all.length,'專案進度')}</article>`
      }).join('')}</div>`
  }
  const summary=(s,id)=>`<span>${id}　${E(s.docs[id].title)}</span>`
  function issueBody(ctx,d){
    const {s,role}=ctx,can=enabled(role)
    const note=s.notes[d.id]??d.desc
    const diff=s.conflict?.id===d.id?s.conflict:null
    const temporary=s.pending?.id===d.id?s.pending:null
    return `<div class="row spread">${chips(d)}<span class="serial">v${d.v}</span></div>
      <h2>${E(d.title)}</h2><div class="row">${person(d.owner)} ${names[d.owner]} · 第 ${d.c} 週期 · ${d.points} 點</div>
      <div class="row spread"><b class="state st${d.l}">${lanes[d.l]}</b>${moveBtn(d,ctx)}</div>
      ${d.parent?`<p>父工作　${summary(s,d.parent)}</p>`:''}${parents(s,d.id).map(k=>`<p>相依　${summary(s,k)}</p>`).join('')}
      ${diff?`<div class="strip-note warn" role="alert">版本衝突，已撤回本機暫排。<br>本機　${lanes[diff.l]} · v${diff.v}<br>遠端　${lanes[d.l]} · v${d.v}</div>`:''}
      ${temporary?`<div class="strip-note">暫排至${lanes[temporary.l]} · 等待同步</div>`:''}
      ${can?`<label class="field">工作說明<textarea id="note" rows="4" maxlength="750">${E(note)}</textarea></label>
        <div class="actions">${btn('store-note','儲存說明',d.id,'primary','',''+(temporary?'disabled':''))}
        ${d.c<8?btn('defer','排到下期',d.id,'','calendar',temporary?'disabled':''):''}</div>
        ${d.l!==4?`<section class="stack conflict"><h3>同步模擬</h3>${temporary?btn('remote','模擬他人已封存',d.id,'','refresh')+btn('resolve','完成本機同步',d.id):btn('stage','本機暫排到待驗收',d.id)}</section>`:''}`:`<p>${E(d.desc)}</p>`}`
  }
  function issue(ctx){
    const {s}=ctx,d=active(s)
    return head('工作詳情',d?d.id+' · '+projects[s.p]:'',btn('return','返回原檢視','','','back'))+
      (d?`<article class="pane stack detail">${issueBody(ctx,d)}</article>`:empty('沒有這張工作','請回專案選擇其他工作。'))
  }
  function cycle(ctx){
    const {s}=ctx,rows=viewRows(s)
    return head('週期規劃',projects[s.p]+' · 點選切換週期',projectTools(ctx))+
      `<div class="sprints">${Array.from({length:8},(_,i)=>btn('sprint','週期 '+(i+1)+' · '+count(s,i+1)+' 項',String(i+1),'','','aria-pressed="'+(s.c===i+1)+'"')).join('')}</div>
      <div class="row spread board-sub"><h2>第 ${s.c} 週期 · ${rows.length} 項工作</h2>${limits(ctx)}</div>`+sheet(ctx,rows)
  }
  function schedule(ctx){
    const {s}=ctx
    return head('專案時程',sprint(s)+' · 12 月',projectTools(ctx))+
      `<section class="pane table-wrap"><div class="schedule"><div class="axis"><b>工作</b>${Array.from({length:12},(_,i)=>`<span>${i+11}</span>`).join('')}</div>
      ${viewRows(s).map(d=>`<div class="time-row" data-record="${d.id}" data-status="${d.l}">${cardBtn(d.id,d.id+' · '+d.title+' / '+names[d.owner]+' v'+d.v)}
        <span class="slot st${d.l}" style="grid-column:${d.day+1}/span 3">${lanes[d.l]}</span></div>`).join('')}</div></section>`
  }
  function people(ctx){
    const {s}=ctx,rows=viewRows(s)
    return head('成員負載',projects[s.p]+' · 未完成工作，以估點計算',projectTools(ctx))+
      `<div class="stack">${members(s.p).map(i=>{
        const open=rows.filter(d=>d.owner===i&&d.l<3),points=open.reduce((n,d)=>n+d.points,0)
        return `<section class="pane stack" data-member="${i}"><div class="row spread"><h2 class="row">${person(i)} ${names[i]} · M-${i+1}</h2>
          <b>${open.length} 項 · ${points} / 18 點</b></div>${bar(100*points/18,'未完成工作量',points>18?'warn':'accent')}
          <div class="row">${open.map(d=>btn('open',d.id,d.id,'mini')).join('')}</div></section>`
      }).join('')}</div>`
  }
  const log=({s})=>head('動態紀錄','記錄本次變更與版本衝突。')+(s.log.length?
    `<section class="pane">${s.log.map((line,i)=>`<p class="entry"><b>${String(s.log.length-i).padStart(2,'0')}</b> ${E(line)}</p>`).join('')}</section>`:
    empty('尚無新動態','移動或建立工作後，可在這裡核對結果。',btn('board','回到看板')))
  const initialFilter=()=>({owner:'all',state:'all',sort:'position',keyword:''})
  function setPage(s,p,c){
    if(s.p!==p)Object.assign(s,initialFilter())
    if(s.p!==p)s.plan=null
    s.planNotice=null;s.p=p;s.c=c;s.lane=0;s.peek=false;s.failed=null;s.move=null
    const first=viewRows(s)[0]
    s.focus=first?.id
    s.undo=null;s.conflict=null;s.pending=null
  }
  const choice=(s,id,l)=>{
    const d=active(s,id)
    if(!d)return null
    const last=bucket(s,l,d.c).filter(k=>k!==id).at(-1)
    return {id,l,after:last||'first',v:d.v}
  }
  function relocate(s,d,l,c,after){
    const origin=bucket(s,d.l,d.c),where=origin.indexOf(d.id)
    if(where<0)throw Error('Missing issue')
    const old={id:d.id,l:d.l,c:d.c,after:origin[where-1]||'first',v:d.v+1}
    origin.splice(where,1)
    const next=bucket(s,l,c)
    next.splice(after==='first'?0:next.indexOf(after)+1,0,d.id)
    d.l=l;d.c=c;d.v++
    if(l>=3&&s.plan?.id===d.id)s.plan=null
    return old
  }
  function move(ctx,item,{undo=false}={}){
    const {s,allow,draw,announce}=ctx
    if(!item||!allow('member','lead'))return
    const {id,l,after,v}=item,d=active(s,id)
    if(!d||!lanes[l])return
    const c=item.c??d.c
    const target=bucket(s,l,c)
    s.move=null;s.failed=null
    if(!target||s.pending||after===id||after!=='first'&&!target.includes(after)||d.v!==v){
      announce('工作已更新，請重新選擇位置。','bad');return draw()
    }
    if(l===1&&!target.includes(id)&&target.length>=cap(s,c)){
      s.failed={...item,why:'開發中容量已滿 '+target.length+'/'+cap(s,c)+'。請負責人調整上限。'}
      draw('#open-'+id);return announce(s.failed.why,'bad')
    }
    if(l===3&&blockers(s,id).length){s.planNotice={id,text:'前置未完成'};draw();return announce('前置未完成','bad')}
    const old=relocate(s,d,l,c,after)
    s.focus=id;s.lane=l;s.undo=undo?null:old;s.conflict=null
    const line=id+' '+(undo?'撤銷，回到':'移至')+'第 '+c+' 週期 · '+lanes[l]+' 第 '+(pos(s,d)+1)+' 項'
    s.log.unshift(line)
    draw('#open-'+id)
    announce(line)
  }
  function submit(ctx,el){
    const {s,draw,go,announce,allow}=ctx
    if(!allow('member','lead'))return
    if(el.id==='move-form')return move(ctx,s.move)
    if(el.id!=='create-form'||!s.draft)return
    const a=s.draft
    if(!a.title.trim()||!members(s.p).includes(a.owner)){
      a.error='請填寫標題並指定專案成員。';return draw('#new-title')
    }
    const id=code(++s.serial)
    s.docs[id]={id,p:s.p,c:s.c,l:0,title:a.title.trim(),owner:a.owner,desc:a.desc,type:0,v:1,points:2,parent:null,depends:null,day:5}
    bucket(s,0).push(id)
    s.draft=null;s.focus=id;s.from=ctx.route;s.undo=null;s.lane=0
    s.log.unshift('建立 '+id+' · '+sprint(s))
    go('issue');announce('已建立 '+id)
  }
  // A project-scoped dependency graph. Dates, headcount and capacity share the board's records.
  const parents=(s,id)=>s.links[id]||[]
  const blockers=(s,id)=>parents(s,id).filter(k=>s.docs[k].l!==3)
  function reaches(s,from,to,seen=new Set()){
    if(from===to)return true
    if(seen.has(from))return false
    seen.add(from)
    return parents(s,from).some(k=>reaches(s,k,to,seen))
  }
  function productPane({s,route,role}){
    const d=active(s),can=role==='lead'
    if(!d||!['issue','cycle','schedule','people','list','board'].includes(route))return ''
    const q=s.plan?.id===d.id?s.plan:null
    const linked=parents(s,d.id),waiting=blockers(s,d.id)
    const children=Object.values(s.docs).filter(v=>v.p===s.p&&parents(s,v.id).includes(d.id))
    const targets=viewRows(s).filter(v=>v.id!==d.id&&v.l!==4&&!linked.includes(v.id))
    const item=k=>btn('product-open',k+' · '+lanes[s.docs[k].l],k,'mini')
    const summary=d.id+' · v'+d.v+' / '+names[d.owner]+' · M-'+(d.owner+1)+' / 12 月 '+(10+d.day)+' 日'
    if(route==='board'&&!linked.length&&!children.length&&!s.plan)return ''
    return `<section id="product" class="pane stack"><div class="pane-title"><h2>排程關聯 · ${d.id}</h2>
      ${badge(waiting.length?'等待 '+waiting.length+' 項前置':'無阻擋',waiting.length?'warn':'ok')}</div>
      <div><b data-plan="${d.id}">${summary}</b><p>${E(d.title)} · ${lanes[d.l]} · 第 ${d.c} 週期</p></div>
      ${linked.length?`<div class="actions">前置 ${linked.map(k=>item(k)+(can&&d.l<3?btn('product-drop','移除 '+k,k,'quiet mini'):'')).join('')}</div>`:''}
      ${s.plan&&!q?`<div class="actions">未套用的排程草稿　${item(s.plan.id)}</div>`:''}
      ${children.length?`<div class="actions">後續 ${children.map(v=>item(v.id)).join('')}</div>`:''}
      ${!can?'<p>由負責人調整前置、起始日和分工。</p>':d.l<3?`
        ${targets.length?`<div class="actions">${menu('prerequisite',targets.map(v=>[v.id,v.id+' '+v.title.slice(0,16)]),targets[0].id,'前置工作')}${btn('product-add','新增前置',d.id)}</div>`:''}
        ${q?`<div class="stack"><div class="actions">
          <label>負責人 ${menu('plan-owner',members(s.p).map(i=>[i,names[i]+' · M-'+(i+1)]),q.owner,'調整負責人')}</label>
          <label>起始日 ${menu('plan-day',Array.from({length:10},(_,i)=>[i+1,'12 月 '+(i+11)+' 日']),q.day,'調整日期')}</label>
          ${menu('plan-lane',lanes.slice(0,3).map((v,i)=>[i,v]),q.l,'安排進度')}</div>
          <small>以 v${q.v} 為準 · 開發中 ${bucket(s,1,d.c).length} / ${cap(s,d.c)} · 每人 18 點</small>
          <div class="actions">${q.v===d.v?btn('product-apply','套用排程',d.id,'primary'):btn('product-compare','以目前版本重新核對草稿',d.id,'primary')}
          ${btn('product-other','模擬成員變更日期',d.id)}${btn('product-cancel','取消並回到原卡',d.id)}</div></div>`:
          `<div class="actions">${btn('product-plan','安排日期與分工',d.id,'primary')}${btn('product-done','完成這項工作',d.id)}</div>`}
      `:''}
      ${s.planNotice?.id===d.id?`<div class="strip-note warn" role="status">${E(s.planNotice.text)}</div>`:''}</section>`
  }
  function productAction(ctx,op,id){
    const {s,draw,go}=ctx,d=active(s)
    if(!d)return
    if(op==='open'&&active(s,id)){
      s.focus=id;s.c=s.docs[id].c;s.lane=s.docs[id].l;s.peek=false
      if(ctx.route!=='issue')s.from=ctx.route
      return ctx.route==='issue'?draw():go('issue')
    }
    if(!ctx.allow('lead')||d.l>=3)return
    function issue(text){s.planNotice={id:d.id,text};draw()}
    if(s.pending)return issue('請先完成暫排同步')
    s.planNotice=null
    if(op==='drop'&&parents(s,d.id).includes(id)){
      s.links[d.id]=parents(s,d.id).filter(k=>k!==id)
      s.log.unshift(d.id+' 移除前置 '+id);d.v++;s.undo=null;return draw()
    }
    if(d.id!==id)return
    if(op==='add'){
      const before=active(s,$('#prerequisite')?.value)
      if(!before||before.c!==d.c||before.l===4||parents(s,id).includes(before.id))return
      if(reaches(s,before.id,id))return issue('形成循環，未新增前置')
      ;(s.links[id]??=[]).push(before.id)
      s.log.unshift(id+' 新增前置 '+before.id);d.v++;s.undo=null
    }
    if(op==='done'){
      const pending=blockers(s,id)
      if(pending.length)return issue('仍需完成 '+pending.join('、'))
      return move(ctx,choice(s,id,3))
    }
    if(op==='plan'){
      if(s.plan&&s.plan.id!==id)return issue('請先處理 '+s.plan.id+' 的排程草稿')
      s.plan={id,v:d.v,owner:d.owner,day:d.day,l:d.l}
    }
    const q=s.plan
    if(q?.id!==id)return draw()
    if(op==='cancel'){s.plan=null;s.c=d.c;return ctx.route==='issue'?draw():go('issue')}
    if(op==='other'){
      d.day=d.day%10+1;d.v++;s.undo=null;s.log.unshift(id+' 成員修改日期 v'+d.v)
      return issue('遠端已改至 12 月 '+(10+d.day)+' 日 · v'+d.v+'，已保留草稿')
    }
    if(op==='compare')q.v=d.v
    if(op==='apply'){
      if(q.v!==d.v)return issue('工作版本變動，請先比對')
      if(!members(s.p).includes(q.owner)||![0,1,2].includes(q.l)||!(q.day>=1&&q.day<=10))return
      if(q.l===1&&d.l!==1&&bucket(s,1,d.c).length>=cap(s,d.c))return issue('開發中已滿，可暫排待處理或調整上限')
      const effort=viewRows({...s,c:d.c}).filter(v=>v.l<3&&v.id!==id&&v.owner===q.owner).reduce((a,v)=>a+v.points,d.points)
      if(effort>18)return issue('預計 '+effort+' / 18 點，請改派')
      if(d.l!==q.l)relocate(s,d,q.l,d.c,choice(s,id,q.l).after)
      else d.v++
      d.owner=q.owner;d.day=q.day;s.plan=null;s.lane=d.l;s.undo=null
      s.log.unshift(id+' v'+d.v+' · 改派 M-'+(d.owner+1)+' · 12 月 '+(10+d.day)+' 日 · '+lanes[d.l])
    }
    draw()
  }
  function action(ctx,op,id){
    if(op.startsWith('product-'))return productAction(ctx,op.slice(8),id)
    const {s,role,go,draw,allow,announce}=ctx
    const d=active(s,id)
    if(['board','schedule','list'].includes(op))return go(op)
    if(op==='project'||op==='sprint'){
      setPage(s,op==='project'?+id:s.p,op==='sprint'?+id:s.c)
      if(op==='project')return go('board')
    }
    if(op==='open'&&d){
      s.from=ctx.route;s.focus=id;s.lane=d.l
      if(ctx.route==='board'&&innerWidth>=1180){s.peek=true;return draw('.peek [data-do=hide]')}
      return go('issue')
    }
    if(op==='hide'){s.peek=false;return draw('#open-'+s.focus)}
    if(op==='return'){
      s.opener=s.focus;s.peek=false;return go(s.from)
    }
    if(op==='reset-filter'){Object.assign(s,initialFilter());return draw()}
    if(['sprint','project'].includes(op))return draw()
    if(!allow('member','lead'))return
    if(op==='add')s.draft={title:'',owner:s.owner==='all'?members(s.p)[0]:+s.owner,desc:''}
    if(op==='cancel-add')s.draft=null
    if(op==='move'&&d)s.move=choice(s,id,d.l===0?1:0)
    if(op==='cancel-move'){s.move=null;return draw('#open-'+s.focus)}
    if(op==='retry')return move(ctx,s.failed)
    if(op==='undo')return move(ctx,s.undo,{undo:true})
    if(op==='limit'&&allow('lead')){
      const n=Number($('#limit')?.value)
      if(!Number.isInteger(n)||n<Math.max(1,bucket(s,1).length)||n>40)return announce('上限不可低於現有數量，最高 40。','bad')
      s.limits[key(s.p,s.c,1)]=n;s.log.unshift(sprint(s)+' · 開發上限調整為 '+n)
      announce('上限已更新')
    }
    if(op==='stage'&&d&&d.l!==4&&!s.pending){
      s.pending=choice(s,id,2);s.conflict=null
    }
    if(op==='resolve'&&d&&s.pending?.id===id){const pending=s.pending;s.pending=null;return move(ctx,pending)}
    if(op==='remote'&&d&&s.pending?.id===id&&s.pending.v===d.v){
      const staged=s.pending
      relocate(s,d,4,d.c,'first')
      s.pending=null;s.undo=null;s.conflict=staged;s.lane=4
      s.log.unshift(d.id+' 遠端已封存 · 撤回暫排')
      announce('版本衝突，已保留本機說明。','bad')
    }
    if(op==='store-note'&&d&&!s.pending){
      d.desc=s.notes[id]??d.desc;d.v++;delete s.notes[id]
      s.conflict=null;s.undo=null;s.log.unshift(id+' 更新說明');announce('已儲存說明')
    }
    if(op==='defer'&&d&&d.c<8){
      const c=d.c+1
      return move(ctx,{id,l:0,after:bucket(s,0,c).at(-1)||'first',v:d.v,c})
    }
    if(op==='save'){
      const v={id:'V-'+String((s.viewSerial??0)+1),p:s.p,c:s.c,owner:s.owner,state:s.state,sort:s.sort,keyword:s.keyword}
      s.viewSerial=(s.viewSerial??0)+1
      s.saved.push(v)
      announce('私人檢視已儲存')
    }
    if(op==='forget')s.saved=s.saved.filter(v=>v.id!==id)
    draw()
  }
  function change({s,draw},el){
    const {value,id}=el
    if(['plan-owner','plan-day','plan-lane'].includes(id)&&s.plan?.id===s.focus){s.plan[{'plan-owner':'owner','plan-day':'day','plan-lane':'l'}[id]]=+value;return}
    if(id==='project')setPage(s,+value,s.c)
    else if(id==='cycle')setPage(s,s.p,+value)
    else if(id==='lane'){s.lane=+value;s.peek=false}
    else if(['owner','state','sort'].includes(id))s[id]=value
    else if(id==='assignee'&&s.draft){s.draft.owner=+value;return}
    else if(id==='destination'&&s.move)s.move=choice(s,s.move.id,+value)
    else if(id==='after'&&s.move){s.move.after=value;return}
    else return
    draw()
  }
  const views={board,inbox,projects:portfolio,list,issue,cycle,schedule,people,saved,log}
  function mount(ctx){
    const {s}=ctx
    const form=$('#create')||$('#move')
    if(form){
      form.oncancel=e=>{e.preventDefault();s.move=null;s.draft=null;ctx.draw()}
      form.showModal()
    }
    if(s.opener){
      const el=document.getElementById('open-'+s.opener)
      s.opener=null
      if(el)requestAnimationFrame(()=>el.focus())
    }
    let drag
    for(const card of document.querySelectorAll('[data-card]')){
      card.ondragstart=e=>{
        const d=active(s,card.dataset.card)
        if(!d||!enabled(ctx.role)){e.preventDefault();return}
        drag={id:d.id,v:d.v}
        e.dataTransfer.setData('text/plain',d.id)
        e.dataTransfer.effectAllowed='move'
      }
      card.ondragend=()=>{drag=null;for(const el of document.querySelectorAll('.over'))el.classList.remove('over')}
    }
    for(const lane of document.querySelectorAll('[data-lane]')){
      lane.ondragover=e=>{if(drag){e.preventDefault();lane.classList.add('over')}}
      lane.ondragleave=e=>{if(!lane.contains(e.relatedTarget))lane.classList.remove('over')}
      lane.ondrop=e=>{
        e.preventDefault()
        if(!drag)return
        const l=Number(lane.dataset.lane),after=e.target.closest('[data-card]')?.dataset.card
        const item=choice(s,drag.id,l)
        if(!item)return
        move(ctx,{...item,v:drag.v,after:after||item.after})
      }
    }
  }
  Weave.start({id:'work',name:'Orbitlane',version:'1.1.0',avatar:'孟',person:'產品組',section:'專案空間',
    logo:'<span class="orbit" aria-hidden="true"></span>',workspace:'<div class="studio">North Studio <small>團隊工作區</small></div>',
    roles:{member:'成員',lead:'負責人',guest:'訪客'},pages,scenarios,seed,action,submit,change,mount,
    render:ctx=>views[ctx.route](ctx)+productPane(ctx)+changeForm(ctx)+movement(ctx),
    key(ctx,e){
      if($('#create')||$('#move'))return
      const id=e.target.closest('[data-card]')?.dataset.card
      if(id&&e.key.toLowerCase()==='m'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
        e.preventDefault();action(ctx,'move',id)
      }
      if(e.key==='Escape'&&ctx.s.peek)action(ctx,'hide')
    },
    input({s,draw},el){
      if(el.id==='new-title'&&s.draft)s.draft.title=el.value
      if(el.id==='description'&&s.draft)s.draft.desc=el.value
      if(el.id==='note')s.notes[s.focus]=el.value
      if(el.id==='find'){s.keyword=el.value;draw()}
    },
    enter({route,s,role,announce},prev){
      const id=location.hash.split('/')[1]
      if(route==='list'&&id){
        const view=enabled(role)&&s.saved.find(v=>v.id===id)
        if(view){
          setPage(s,view.p,view.c)
          for(const k of ['owner','state','sort','keyword'])s[k]=view[k]
        }else{Object.assign(s,initialFilter());announce('無法開啟這個私人檢視。','bad')}
      }
      if(prev&&prev!==route){s.move=null;s.draft=null;s.peek=false}
    },
    switchRole({s,role}){
      s.plan=null;s.planNotice=null;s.draft=null;s.move=null;s.pending=null;s.peek=false;s.notes={};s.undo=null;s.conflict=null
      if(role==='guest')Object.assign(s,initialFilter())
    }
  })
})()
