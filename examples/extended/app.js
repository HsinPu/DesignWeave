(() => {
  'use strict'
  const {registry,esc,icon,action,pill,line} = window.Studio
  const $ = selector => document.querySelector(selector)
  const entries = window.WeaveExtension
  const params = new URLSearchParams(location.search)
  const id = params.get('case')
  const site = entries.find(v=>v.id===id)
  const home = new URL('index.html',location.href)
  for(const key of ['group','q','size'])if(params.has(key)) home.searchParams.set(key,params.get(key))
  const root = document.documentElement
  const main = $('#workspace')
  const file = site?.family || 'gallery'
  const css = document.createElement('link')
  css.rel = 'stylesheet'
  css.href = file+'.css'
  document.head.append(css)
  const script = document.createElement('script')
  script.src = file+'.js'
  script.onload = () => {
    if(!site) return window.Studio.gallery(entries,id)
    const product = registry[id]
    if(product) boot(product)
    else unavailable()
  }
  function unavailable(){
    main.innerHTML = `<h1>無法載入案例</h1><p>請解壓全部檔案後再試一次。</p><a href="index.html">回進階圖鑑</a>`
  }
  script.onerror = unavailable
  document.head.append(script)

  function boot(p){
    const brand = site.title.split('・')[0]
    const pages = ['edit','review','records']
    const labels = p.steps
    const orig = '../'+site.id+'/index.html'
    const access = site.family==='access'
    const defaults = () => structuredClone(p.initial)
    let s = defaults(), records = [], current = 0, stage = 0
    let pending, palette = '', mode = p.dark?'dark':'light'
    root.dataset.site = site.id
    root.dataset.family = file
    home.hash = site.id
    const href = esc('index.html'+home.search+home.hash)
    const mark = p.mark || `<span class="symbol">${icon(p.icon||'layers',22)}</span>`
    const primary = () => action('review',esc(p.cta || labels[1])+icon('next'),'primary')
    $('#shell').innerHTML = `<header class="frame"><div class="wrap">
      <a class="product" href="${orig}" title="${esc(brand)} 原站首頁">${mark}${esc(brand)}</a>
      <nav aria-label="${esc(site.task)}">${pages.map((name,i)=>
        action(name,`<span>0${i+1}</span>${esc(labels[i])}`,'tab')).join('')}</nav>
      <div class="row utilities">
        <span class="local">離線示範</span>
        <a class="icon" href="${href}" title="進階圖鑑" aria-label="回進階圖鑑">${icon('grid')}</a>
        ${action('mode',icon(mode==='dark'?'sun':'moon'),'icon','aria-label="切換明暗" title="切換明暗"')}
        ${action('settings',icon('tune'),'icon','aria-label="配色與原站導覽" title="配色與原站導覽"')}
      </div>
    </div></header>
    <dialog id="settings" aria-labelledby="settings-title">
      <div class="row"><h2 id="settings-title">${esc(brand)} · 顯示設定</h2>
      ${action('close',icon('x'),'icon','aria-label="關閉設定"')}</div>
      <label class="field"><span>配色方案</span><select id="palette"><option value="">品牌原色</option>${Object.entries(window.WeavePalettes).map(([key,v])=>
        `<option value="${esc(key)}">${esc(v.title)}</option>`).join('')}</select></label>
      <div class="row">${action('mode',icon('moon')+' 切換明暗')}${action('original','還原品牌原色')}</div>
      <h3>原站頁面</h3><div class="links">${originalLinks()}</div>
      <h3>試做情境 · ${esc(site.result)}</h3><p>${esc(site.accept)}</p>
      <details><summary>設計與錯誤處理</summary><p>${esc(site.pattern)}</p><p>${esc(site.recover)}。</p></details>
      <p>本頁不連接外部服務。重新整理會還原範例與清除本次紀錄。</p>
      <div class="row">${action('print','列印目前檢視')}${action('reset',icon('reset')+' 重設示範')}</div>
    </dialog>
    <dialog id="reset" aria-labelledby="reset-title"><h2 id="reset-title">重設這次示範？</h2>
    <p>目前草稿與本次紀錄會一起清除。下載的檔案不受影響。</p>
    <div class="row">${action('cancel-reset','保留內容')}${action('confirm-reset','確定重設','primary')}</div></dialog>`
    $('#foot').innerHTML=`<footer class="wrap bottom"><div class="row"><strong>${esc(brand)}</strong>
    <div class="links">${originalLinks()}</div><a href="${href}">進階圖鑑 ${icon('out',15)}</a></div>
    <div class="row"><small>本機示範 · 只用虛構資料，重新整理會清除進度</small>${action('reset',icon('reset',15)+' 重設示範','text-button')}</div></footer>`
    function originalLinks(){
      return Object.entries({home:'原站首頁',...site.routes}).map(([hash,label])=>
        `<a href="${orig}#${hash}">${esc(label)}</a>`).join('')
    }
    function theme(){
      root.dataset.mode=mode
      root.style.colorScheme=mode
      const tokens=window.WeavePalettes[palette]?.[mode] || {}
      for(const name of ['bg','panel','soft','tint','ink','muted','line','control','accent','on','ok','bad','warn','focus','chart','chart2','cursor'])
        root.style.setProperty('--'+name,tokens[name] || '')
      root.dataset.palette=palette || 'brand'
      $('#palette').value=palette
      $('.utilities [data-cmd="mode"]').innerHTML=icon(mode==='dark'?'sun':'moon')
    }
    function announce(text){
      const live=$('#speaker')
      live.textContent=''
      queueMicrotask(()=>{live.textContent=text})
    }
    function alertBox(error){
      const box=$('#problem')
      pending=error
      if(!error){
        box.hidden=true
        box.innerHTML=''
        return
      }
      const [message,button]=error
      box.innerHTML=`<div>${icon('alert',21)}<strong>${esc(message)}</strong></div>${button?action('fix',esc(button)):''}`
      box.hidden=false
      box.focus({preventScroll:true})
      box.scrollIntoView({block:'nearest',behavior:'instant'})
    }
    function fieldError(){
      for(const field of main.querySelectorAll('[data-field]')){
        if(!field.validity.valid){
          const label=field.closest('label')?.querySelector('span')?.textContent || '欄位'
          return [label+'　'+field.validationMessage,'返回修改',null,field.dataset.field]
        }
      }
    }
    function problem(){
      return fieldError() || (stage===0 ? p.issue(s) : p.reviewIssue?.(s))
    }
    function review(){
      if(stage===1) return
      if(stage===2)return go(0)
      const error=problem()
      if(error) return alertBox(error)
      if(access)s.validated=true
      go(1)
    }
    function go(n){
      if(location.hash==='#'+pages[n]) show(n)
      else location.hash=pages[n]
    }
    function fromHash(initial=false){
      const index=pages.indexOf(location.hash.slice(1))
      let n=index<0?0:index
      if(n===1 && stage===0 && !initial){
        const error=fieldError()
        if(error){
          history.replaceState(null,'','#edit')
          return alertBox(error)
        }
      }
      // Entering a URL never approves a change or bypasses the access exercise.
      if(n===1 && (p.issue(s) || (access && !s.validated))) n=0
      if(index!==n && location.hash)history.replaceState(null,'','#'+pages[n])
      show(n,initial)
    }
    function show(n,initial=false){
      if(n===1)p.prepare?.(s)
      stage=n
      document.title=labels[n]+' · '+site.task+' · '+brand
      root.dataset.step=pages[n]
      document.querySelectorAll('.tab').forEach((button,i)=>{
        if(n===i)button.setAttribute('aria-current','step')
        else button.removeAttribute('aria-current')
      })
      paint()
      if(!initial){
        main.querySelector('h1').focus({preventScroll:true})
        window.scrollTo(0,0)
      }
    }
    function summary(state){
      return line(p.summary(state),'review-values')
    }
    function render(){
      const label=stage===0?site.task:labels[stage]
      const title=`<div class="titleblock"><div><small>${esc(p.kicker)}</small>
        <h1 tabindex="-1">${esc(label)}</h1>${p.intro&&stage===0?`<p>${esc(p.intro)}</p>`:''}</div>
        ${stage===0&&!access?primary():stage!==0?action('edit',icon('back')+esc(labels[0])):''}</div>`
      const warning='<div id="problem" hidden tabindex="-1" role="alert"></div>'
      if(stage===0 && (access||p.custom))return warning+p.draw(s)
      if(stage===0)return title+warning+p.draw(s)+`<div class="actions">
        <span>${esc(p.help||site.action)}</span>${primary()}</div>`
      if(stage===1)return title+warning+`<div class="split review">
        <section class="panel stack"><div class="row"><h2>${esc(site.result)}</h2>${pill('尚未確認','warn')}</div>
          ${p.proof?.(s) || ''}<div data-live>${summary(s)}</div></section>
        <section class="panel stack"><h2>${esc(p.checkTitle||'最後確認')}</h2>
          ${p.review(s)}
          <div class="actions">${action('edit',icon('back')+' 返回修改')}${action('commit',esc(p.commit)+icon('check'),'primary')}</div>
          <small>${access?'只驗證本頁的練習資料。':'只在本頁產生結果，不會寫入外部系統。'}</small>
        </section></div>`
      if(!records.length)return title+warning+`<section class="panel empty stack">${icon('file',36)}
        <h2>尚無${esc(site.result)}</h2><p>完成「${esc(labels[0])}」並確認後，就能在這裡查回本次結果。</p>
        ${action('edit','開始操作 '+icon('next'),'primary')}</section>`
      const saved=records[current]
      return title+warning+`<div class="split saved">
        <section class="panel stack ticket"><div class="row"><h2>${esc(site.result)}</h2>${pill('已確認 · '+(current+1).toString().padStart(2,'0'),'ok')}</div>
          ${p.receipt?.(saved) ?? p.proof?.(saved) ?? ''}${summary(saved)}${p.after?.(saved) || ''}
          <div class="actions">${action('again',icon('back')+esc(access?'回到登入':'以此筆再編輯'))}
          ${access?action('logout',icon('lock')+' 登出並清除','primary'):action('download',icon('download')+' 下載'+esc(p.format||'紀錄'),'primary')}</div>
        </section>
        <section class="panel stack"><h2>本次紀錄 · ${records.length}</h2>
        ${records.map((r,i)=>action('history:'+i,`<span>${String(i+1).padStart(2,'0')}</span><b>${esc(p.summary(r)[0][1])}</b>`,'record',`aria-pressed="${current===i}"`)).reverse().join('')}
        <small>重新整理後，這些紀錄會清除。</small></section></div>`
    }
    function paint(source){
      pending=null
      const old=source?.closest('button,select,input,textarea')
      const slot=old?[...main.querySelectorAll('button,select,input,textarea')].indexOf(old):-1
      const scroll=[...main.querySelectorAll('.scroll')].map(el=>el.scrollLeft)
      main.innerHTML=render()
      main.querySelectorAll('.scroll').forEach((el,i)=>{el.scrollLeft=scroll[i] || 0})
      p.mounted?.(s,stage)
      if(slot>=0){
        const buttons=[...main.querySelectorAll('button,select,input,textarea')]
        const sameControl=b=>b.dataset.cmd && b.dataset.cmd===old.dataset.cmd ||
          b.dataset.pick && b.dataset.pick===old.dataset.pick && b.dataset.value===old.dataset.value ||
          b.dataset.field && b.dataset.field===old.dataset.field
        const next=buttons[slot] && sameControl(buttons[slot])?buttons[slot]:buttons.find(sameControl)
        ;(next||buttons[slot]||main).focus({preventScroll:true})
      }
    }
    function update(){
      const template=document.createElement('template')
      template.innerHTML=render()
      const parts=template.content.querySelectorAll('[data-live]')
      main.querySelectorAll('[data-live]').forEach((item,i)=>{
        if(parts[i] && !item.contains(document.activeElement))item.replaceWith(parts[i].cloneNode(true))
      })
    }
    function download(){
      const data=records[current]
      const base=site.id+'-'+String(current+1).padStart(2,'0')
      const file=p.file?.(data) || {
        ext:'json',type:'application/json',
        body:JSON.stringify({demo:true,site:id,task:site.task,record:current+1,items:p.summary(data),...p.export?.(data)},null,2)+'\n'
      }
      const link=document.createElement('a')
      link.download=base+'.'+file.ext
      link.href=URL.createObjectURL(new Blob([file.body],{type:file.type}))
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
      announce('已準備 '+link.download)
    }
    function reset(){
      s=defaults()
      current=0
      records=[]
      go(0)
      announce('已清除本次操作並還原範例。')
    }
    function pick(key,value,el){
      const error=fieldError()
      if(error){
        if(el.matches('select'))el.value=JSON.stringify(s[key])
        if(el.matches('input[type=checkbox]'))el.checked=s[key]
        return alertBox(error)
      }
      const previous=s[key]
      s[key]=value
      if(access && stage===0)s.validated=false
      p.change?.(s,key,previous)
      paint(el)
    }
    document.addEventListener('click',event=>{
      const el=event.target.closest('button')
      if(!el)return
      if(el.hasAttribute('data-pick'))return pick(el.dataset.pick,JSON.parse(el.dataset.value),el)
      if(!el.dataset.cmd)return
      const [cmd,...args]=el.dataset.cmd.split(':')
      switch(cmd){
        case 'settings': return $('#settings').showModal()
        case 'close': return $('#settings').close()
        case 'mode': mode=mode==='dark'?'light':'dark';theme();return
        case 'original': palette='';mode=p.dark?'dark':'light';theme();return
        case 'print': $('#settings').close();window.print();return
        case 'reset': $('#settings').close();$('#reset').showModal();return
        case 'cancel-reset': return $('#reset').close()
        case 'confirm-reset': $('#reset').close();return reset()
        case 'logout': return reset()
        case 'edit': return go(0)
        case 'review': return review()
        case 'records': return go(2)
        case 'history': current=+args[0];paint(el);announce('檢視第 '+(current+1)+' 筆');return
        case 'download': return download()
        case 'again':
          if(!access)s=structuredClone(records[current])
          else s.validated=false
          return go(0)
        case 'commit': {
          if(stage!==1 || location.hash!=='#review')return
          const error=problem()
          if(error)return alertBox(error)
          const record=structuredClone(s)
          p.save?.(record,s)
          if(access)record.validated=s.validated=false
          records.push(record)
          current=records.length-1
          announce('已確認'+site.result)
          return go(2)
        }
        case 'fix': {
          if(!pending)return
          const [,label,patch,key]=pending
          if(patch){
            if(typeof patch==='function')patch(s)
            else Object.assign(s,patch)
            paint()
            announce(label+'。請核對修改後的內容。')
          }else alertBox(null)
          const target=key?[...main.querySelectorAll('[data-field],[data-pick]')].find(b=>
            b.dataset.field===key||b.dataset.pick===key&&b.getAttribute('aria-pressed')==='true'):null
          const focus=target||main.querySelector('.primary')
          focus?.focus()
          if(focus?.tagName==='INPUT' && !['range','checkbox'].includes(focus.type))focus.select()
          return
        }
        default: {
          if(!p.click)return
          const error=fieldError()
          if(error && cmd!=='silence')return alertBox(error)
          const message=p.click(s,cmd,args,{announce,paint,el,stage})
          if(message===false)return
          paint(el)
          if(message)announce(message)
        }
      }
    })
    $('#palette').addEventListener('change',e=>{palette=e.target.value;theme()})
    main.addEventListener('input',event=>{
      const field=event.target
      const key=field.dataset.field
      if(!key || field.tagName==='SELECT')return
      if(pending)alertBox(null)
      if(access && stage===0)s.validated=false
      const old=s[key]
      if(field.type==='checkbox')return pick(key,field.checked,field)
      if(field.type==='number'||field.type==='range'){
        if(!field.validity.valid)return
        s[key]=field.valueAsNumber
      }else s[key]=field.value
      field.closest('label')?.querySelectorAll('output').forEach(el=>{el.textContent=s[key]+el.dataset.unit})
      p.change?.(s,key,old)
      update()
    })
    main.addEventListener('change',event=>{
      const el=event.target
      if(el.tagName==='SELECT' && el.dataset.field)pick(el.dataset.field,JSON.parse(el.value),el)
    })
    main.addEventListener('keydown',event=>{
      if(event.key==='Enter' && !event.isComposing && event.target.matches('input:not([type=checkbox])')){
        event.preventDefault()
        if(stage===0) review()
        else main.querySelector('[data-cmd="commit"]')?.focus()
      }
    })
    $('.skip').addEventListener('click',e=>{e.preventDefault();main.focus()})
    window.addEventListener('keydown',event=>{
      if(stage!==0 || !p.keys || event.ctrlKey || event.metaKey || event.altKey || event.isComposing ||
        event.target.closest('input,textarea,select,dialog,[contenteditable]'))return
      const handler=p.keys[event.key.toLowerCase()]
      if(!handler)return
      event.preventDefault()
      main.querySelector('[data-cmd="'+handler+'"]')?.click()
    })
    window.addEventListener('hashchange',()=>fromHash())
    theme()
    fromHash(true)
  }
})()
