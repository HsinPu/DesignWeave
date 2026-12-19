'use strict'
;(()=>{
  const $=id=>document.getElementById(id)
  const all=s=>[...document.querySelectorAll(s)]
  const narrow=matchMedia('(max-width:740px)')
  const stage=$('stage'),frame=$('frame'),mirror=$('mirror'),params=new URLSearchParams(location.hash.slice(1))
  let index,cases,row,site,theme='light',preview='light',layout='fleet',draft=null,compare=false,prepared=false,epoch=0,conflict=false
  const ask=(op,data)=>DW.query({schemaVersion:1,op,...data},()=>index)
  const find=id=>index.entries.find(e=>e.id===id)
  const choose=id=>Object.hasOwn(cases,id)&&cases[id].tier!=='none'?cases[id]:null
  const selected=()=>draft?.values||DW.resolveEntry(row)
  const setText=(id,text)=>{$(id).textContent=text}
  const options=(select,entries)=>entries.forEach(([id,name])=>select.add(new Option(name,id)))
  const modeName=m=>m==='light'?'淺色':m==='dark'?'深色':'原色'
  const press=(selector,k,v)=>all(selector).forEach(b=>b.setAttribute('aria-pressed',b.dataset[k]===v))
  function tile(entry,hit){
    const v=DW.resolveEntry(entry)[theme],card=document.createElement('article')
    card.className='card'
    const button=document.createElement('button')
    button.className='preview'
    button.dataset.palette=entry.id
    button.setAttribute('aria-label','預覽 '+entry.name+' · '+modeName(theme))
    const keys={page:'surface.page',body:'text.body',panel:'surface.panel',border:'border.subtle',on:'action.on-fill',
      action:'action.fill',warning:'status.warning.fg',success:'status.success.fg',muted:'text.muted',chart:'chart.cat.1',second:'chart.cat.2',control:'border.control',choice:'surface.selected',choiceInk:'text.on-selected',marker:'status.danger.mark'}
    for(const [k,key] of Object.entries(keys))button.style.setProperty('--'+k,v[key])
    button.innerHTML='<span class="demo" aria-hidden="true"><span class="mini">'+
      '<span class="row apart"><strong>Flow / 總覽</strong><span class="row topline"><i class="dot"></i>服務正常</span></span>'+
      '<span class="row apart trend"><span><small>本週用量</small><b class="big">68%</b></span>'+
      '<svg class="spark" viewBox="0 0 170 64" preserveAspectRatio="none" fill="none">'+
      '<path d="M0 16H170M0 34H170M0 52H170" stroke="var(--border)" stroke-dasharray="2 3"/>'+
      '<path d="M0 52 15 48 28 32 46 42 63 25 83 39 99 29 116 33 134 12 152 21 166 7 V64 H0Z" fill="var(--chart)" opacity=".09"/>'+
      '<path d="M0 52 15 48 28 32 46 42 63 25 83 39 99 29 116 33 134 12 152 21 166 7" stroke="var(--chart)" stroke-width="3" stroke-linejoin="round"/>'+
      '<circle cx="166" cy="7" r="3.5" fill="var(--chart)"/></svg></span>'+
      '<span class="bottom row apart"><b>△　2 則待確認</b><span class="go">查看報告 ↗</span></span></span></span>'+
      '<span class="stripe" aria-hidden="true"></span><span class="card-text" style="display:block">'+
      '<span class="row apart"><b></b><span class="series-name"></span></span>'+
      '<span class="row apart"><span class="row code"><i class="pip" style="background:var(--action)"></i></span><em>整站預覽 →</em></span></span>'
    const mini=button.querySelector('.mini')
    if(layout==='login'){
      mini.innerHTML='<span class="row apart"><strong>會員登入</strong><span class="topline">MEMBERS　/　01</span></span>'+
        '<span class="login-sample"><span class="mock-field">mail@example.test</span><span class="mock-field">••••••••••</span></span>'+
        '<span class="bottom row apart"><u class="help">忘記密碼？</u><span class="go">登入帳號 →</span></span>'
    }else if(layout==='video'){
      mini.innerHTML='<span class="row apart"><strong>海岸線 / 粗剪</strong><span class="topline">00:08:22</span></span>'+
        '<span class="edit-sample"><span class="clips"><b>01　日出</b><b>02　海浪</b><b>03　山徑</b></span>'+
        '<svg viewBox="0 0 200 30" preserveAspectRatio="none"><path stroke="var(--second)" stroke-width="1.8"/></svg></span>'+
        '<span class="bottom row apart"><span class="transport">◀　▷　▶</span><span class="go">匯出影片 ↗</span></span>'
      const lines=Array.from({length:64},(_,i)=>{
        const d=3+Math.abs(Math.sin(i*.72)*Math.cos(i*.18))*10
        return 'M'+(i*3.12+1)+' '+(15-d)+'v'+(2*d)
      })
      mini.querySelector('path').setAttribute('d',lines.join(''))
    }
    button.querySelector('.card-text b').textContent=entry.name
    button.querySelector('.series-name').textContent=index.series.find(s=>s.id===entry.series).name
    button.querySelector('.code').append(v['action.fill']+(hit?.needle?'　Δ '+hit.best.delta.toFixed(3):''))
    for(const key of ['text.body','action.fill','chart.cat.1','status.success.mark','status.warning.mark','status.danger.mark']){
      const swatch=document.createElement('i')
      swatch.style.background=v[key]
      button.querySelector('.stripe').append(swatch)
    }
    button.onclick=()=>openPalette(entry)
    card.append(button)
    return card
  }
  function draw(){
    const text=$('q').value.normalize('NFKC').trim(),isHex=text.startsWith('#')
    $('matchBox').hidden=!isHex
    const series=$('series').value
    let items=[]
    try{
      if(text){
        const q={theme,...(isHex?{hex:DW.hex(text),match:$('match').value}:{text})}
        items=DW.ranked(q,index)
      }else items=index.entries.map((row,i)=>({row,order:i})).sort((a,b)=>{
        const featured=['deep-tide','cedar-sand','dusk-iris']
        const rank=v=>featured.includes(v.row.id)?featured.indexOf(v.row.id):3+v.order
        return rank(a)-rank(b)
      })
      if(series)items=items.filter(m=>m.row.series===series)
      setText('empty','找不到符合的配色。請清除篩選，或改用近似色查詢。')
    }catch{setText('empty','請使用 #RGB 或 #RRGGBB 格式。')}
    $('grid').replaceChildren(...items.map(m=>tile(m.row,m)))
    $('empty').hidden=!!items.length
    setText('count',items.length+' 套配色　·　'+modeName(theme)+'模式'+(isHex?'　·　按鈕底色':''))
    press('[data-mode]','mode',theme)
  }
  function resize(){
    if(!stage.open)return
    const split=compare&&!narrow.matches&&preview!=='original'
    $('copy').hidden=!split
    $('compare').setAttribute('aria-pressed',split)
    for(const f of [frame,mirror]){
      const slot=f.parentElement
      if(!slot.clientWidth)continue
      const [width,height]=$('size').value==='desktop'?[1440,900]:$('size').value==='mobile'?[390,844]:[slot.clientWidth,slot.clientHeight]
      const scale=Math.min(1,slot.clientWidth/width,slot.clientHeight/height)
      Object.assign(f.style,{width:width+'px',height:height+'px',left:Math.max(0,(slot.clientWidth-width*scale)/2)+'px',transform:'scale('+scale+')'})
    }
  }
  function address(){
    if(!stage.open||!site)return
    const p=new URLSearchParams({site:site.id})
    if(!draft&&!conflict){
      p.set('id',row.id);p.set('version',row.version);p.set('theme',theme)
      p.set('caseVersion',site.caseVersion)
    }
    history.replaceState(null,'','#'+p)
  }
  function paint(){
    if(!stage.open||!row||!site)return
    resize()
    address()
    press('[data-view]','view',preview)
    setText('caption',(draft?'品牌草稿':row.name)+'　/　'+modeName(preview)+' · 可操作')
    if(!prepared)return
    frame.contentWindow.postMessage({from:'dw-studio',action:'paint',caseId:site.id,hash:site.bindingHash,
      mode:preview,id:draft?null:row.id,values:preview==='original'?null:selected()[theme],compare:!$('copy').hidden},'*')
  }
  function changeSite(key){
    site=choose(key)
    if(!site)return
    prepared=false
    $('site').value=$('target').value=site.id
    const limit=site.id==='filters'?'原生深色狀態不計為淺色驗證。':''
    const coverage=site.tier==='full'?'整站對照 · '+site.routes.length+' 頁 / '+site.states.length+' 個狀態':'部分適用'
    setText('scope',coverage+'　·　'+site.scope+limit+'　僅供本機示範，請勿輸入真實資料。')
    $('original').href='sites/'+site.id+'/index.html'
    setText('report','正在載入原作…')
    mirror.removeAttribute('srcdoc')
    frame.src='sites/'+site.id+'/preview.html'
    paint()
    const pending=site.id
    setTimeout(()=>{if(stage.open&&!prepared&&site.id===pending)setText('report','預覽無法載入，請開啟原作。')},4500)
  }
  addEventListener('message',e=>{
    const msg=e.data
    if(e.source!==frame.contentWindow||!stage.open||msg?.from!=='dw-site'||msg.caseId!==site.id||msg.hash!==site.bindingHash)return
    if(msg.action==='native'&&site.id==='filters'&&DW.modes.includes(msg.mode)){
      if(preview!=='original'){preview=theme=msg.mode;swatches();paint()}
    }else if(msg.action==='ready'){
      prepared=msg.ok
      if(prepared)paint()
      else setText('report','對照已過期，保留原色。')
    }else if(msg.action==='painted'){
      if(!msg.ok){preview='original';press('[data-view]','view',preview);setText('caption','原色　/　可操作')}
      setText('report',msg.ok?(msg.mode==='original'?'已還原原色':(draft?'草稿':'目錄')+' · '+modeName(msg.mode)+' · '+site.id):'對照不符，已還原原色。')
    }else if(msg.action==='snapshot'&&!$('copy').hidden){
      const base=new URL('sites/'+site.id+'/',location.href).href.replaceAll('"','%22')
      const attr=(['light','dark'].includes(msg.theme)?' data-theme="'+msg.theme+'"':'')+
        (/^[a-z0-9-]+$/.test(msg.view||'')?' data-view="'+msg.view+'"':'')+(msg.menu?' class="menu-open"':'')
      const current=msg.view==='workbench'?' data-work-open data-site="'+site.id+'"':''
      // Only a script-disabled, non-interactive frame receives the snapshot. Never execute its contents.
      mirror.srcdoc='<!doctype html><html lang="zh-Hant-TW"'+attr+current+'><head><meta charset="utf-8">'+
        '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\' file: data:; style-src \'self\' \'unsafe-inline\' file:">'+
        '<base href="'+base+'">'+msg.styles+'<style>html{position:relative;top:-'+Math.max(0,Number(msg.scrollY)||0)+'px;overflow:hidden}</style></head>'+msg.body+'</html>'
    }
  })

  function swatches(){
    const colors=selected()[theme]
    setText('purpose',row.source.purpose)
    setText('roleTitle',modeName(theme)+' · 49 個角色')
    const ratio=DW.contrast(colors['action.fill'],colors['action.on-fill'])
    setText('note','主按鈕文字對比 '+ratio.toFixed(2)+'∶1。選取色碼即可複製。')
    $('swatches').replaceChildren(...DW.roles.map(key=>{
      const button=document.createElement('button'),chip=document.createElement('i'),code=document.createElement('b')
      button.className='row'
      chip.style.background=colors[key]
      code.textContent=colors[key]
      button.append(chip,key,code)
      button.onclick=async()=>{
        try{await navigator.clipboard.writeText(colors[key]);setText('note','已複製 '+colors[key])}
        catch{
          getSelection().selectAllChildren(code)
          setText('note','已選取 '+colors[key]+'，可用系統複製功能。')
        }
      }
      return button
    }))
  }
  function problem(text=''){
    conflict=!!text
    $('save').disabled=conflict
    $('conflict').hidden=!conflict
    setText('conflict',text)
  }
  function revert(){
    epoch++
    draft=null
    $('seed').value=$('picker').value=row.seed
    $('pin').checked=$('white').checked=false
    problem()
    swatches()
    paint()
  }
  function openPalette(entry){
    row=entry
    $('palette').value=row.id
    preview=theme
    compare=false
    prepared=false
    panel(false)
    stage.showModal()
    site=choose($('site').value)
    revert()
    changeSite(site.id)
  }
  function panel(show){
    $('inspector').hidden=!show
    $('options').setAttribute('aria-expanded',String(show))
    if(stage.open)(show?$('hide'):$('options')).focus()
    $('canvas').inert=show&&matchMedia('(max-width:950px)').matches
    resize()
  }
  async function exportFiles(){
    const token=epoch
    const palette=draft||(await ask('resolve',{id:row.id,version:row.version})).palette
    const format=$('format').value
    const result=await ask('export',{palette,digest:palette.digest,format,theme:format==='dtcg'?theme:'both'})
    if(token!==epoch||conflict)return
    if(!result.files){problem('資料已改變，請重新解析後再匯出。');return}
    for(const [name,text] of Object.entries(result.files)){
      const blob=new Blob([text],{type:format==='css'?'text/css':'application/json'})
      if(await blob.text()!==text)throw Error('download')
      const a=document.createElement('a')
      a.download=name
      a.href=URL.createObjectURL(blob)
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      setText('note','已請求下載 '+name)
    }
  }
  async function generateDraft(e){
    e.preventDefault()
    const token=++epoch,seed=$('seed').value
    const locks={}
    if($('pin').checked)locks['action.fill']=seed
    if($('white').checked)locks['action.on-fill']='#FFFFFF'
    const result=await ask('generate',{seed,baseId:row.id,locks:{[theme]:locks}})
    if(token!==epoch)return
    if(!result.palette){
      const why=result.conflicts?.find(x=>x.mode===theme&&x.actual!==undefined)
      problem(why?modeName(theme)+' '+why.fg+' 與 '+why.bg+' 僅 '+why.actual.toFixed(2)+'∶1，最低需要 '+why.min+'∶1。保留原選擇，請調整色碼或鎖定。':
        '色碼或配對不適用，已保留上一次的預覽。')
      address()
      return
    }
    problem()
    draft=result.palette
    preview=theme
    swatches()
    const change=draft.custom.changes.find(x=>x.mode===theme&&x.role==='action.fill')
    if(change)setText('note','為保持對比，主按鈕從 '+change.before+' 改為 '+change.after+'。原始品牌色保存在草稿。')
    paint()
  }
  function init(){
    setText('edition','V'+index.catalogVersion)
    const enabled=Object.values(cases).filter(x=>x.tier!=='none').sort((a,b)=>(a.tier===b.tier?0:a.tier==='full'?-1:1))
    const first=choose(params.get('site'))||choose('beacon')||enabled[0]
    const full=enabled.filter(c=>c.tier==='full').length
    const pages=enabled.reduce((n,s)=>n+(s.routes?.length||0),0)
    const status=full===enabled.length?full+' 個網站、'+pages+' 個頁面可整站換色。':
      full+' 個網站提供完整對照，'+(enabled.length-full)+' 個提供局部預覽。'
    setText('summary',index.entries.length+' 套原創配色，明暗各 49 個角色。'+status)
    for(const el of all('.site')){
      options(el,enabled.map(c=>[c.id,c.title+(c.tier==='full'?'':' · 部分')]))
      el.value=first.id
    }
    options($('series'),index.series.filter(s=>index.entries.some(e=>e.series===s.id)).map(s=>[s.id,s.name]))
    options($('palette'),index.entries.map(e=>[e.id,e.name]))
    if(DW.modes.includes(params.get('theme')))theme=params.get('theme')
    for(const b of all('[data-layout]'))b.onclick=()=>{
      layout=b.dataset.layout
      press('[data-layout]','layout',layout)
      draw()
    }
    for(const b of all('[data-mode]'))b.onclick=()=>{theme=b.dataset.mode;draw()}
    for(const id of ['q','series','match'])$(id).oninput=draw
    $('reset').onclick=()=>{$('series').value=$('q').value='';$('match').value='exact';draw()}
    $('target').onchange=()=>changeSite($('target').value)
    $('palette').onchange=()=>{row=find($('palette').value);preview=theme;revert()}
    $('back').onclick=()=>stage.close()
    stage.onclose=()=>{
      epoch++
      frame.removeAttribute('src')
      mirror.removeAttribute('srcdoc')
      history.replaceState(null,'',location.pathname+location.search)
      draw()
      const anchor=document.querySelector('[data-palette="'+row.id+'"]')
      if(anchor)anchor.focus({preventScroll:true})
    }
    stage.oncancel=e=>{if(!$('inspector').hidden){e.preventDefault();panel(false)}}
    for(const b of all('[data-view]'))b.onclick=()=>{
      preview=b.dataset.view
      if(preview!=='original')theme=preview
      swatches();paint()
    }
    $('compare').onclick=()=>{compare=!compare;preview=theme;paint()}
    $('options').onclick=()=>panel($('inspector').hidden)
    $('hide').onclick=()=>panel(false)
    $('size').onchange=resize
    $('save').onclick=()=>exportFiles().catch(()=>problem('下載未完成。請檢查瀏覽器的下載權限。'))
    $('brand').onsubmit=generateDraft
    $('discard').onclick=revert
    $('picker').oninput=()=>{$('seed').value=$('picker').value.toUpperCase()}
    $('seed').oninput=()=>{try{$('picker').value=DW.hex($('seed').value)}catch{}}
    new ResizeObserver(resize).observe($('canvas'))
    narrow.addEventListener('change',paint)
    draw()
    const initial=find(params.get('id'))
    if(initial&&params.get('version')===initial.version&&first.id===params.get('site')&&first.caseVersion===params.get('caseVersion'))openPalette(initial)
    else if(params.has('id')||params.has('site')&&!choose(params.get('site')))showError('此組合未收錄或版本已更動。請重新選擇配色和網站。')
  }
  function showError(message){$('error').hidden=false;setText('error',message)}
  ;(async()=>{
    try{
      index=await DW.loadIndex(window.dwCatalog.raw,window.dwCatalog.lock)
      cases=window.dwCatalog.cases
      init()
    }catch(e){
      setText('summary','配色資料暫時無法使用。')
      showError('請核對下載包的版本與檔案摘要，仍可由網站風格圖鑑開啟原作。')
      console.error(e)
    }
  })()
})()
