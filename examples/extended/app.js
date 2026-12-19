// The site owns the URL. Only this component handles task controls and draft data.
(() => {
  'use strict'
  const {registry,esc,icon,action,pill,line} = studio
  const {host,html,button,nav} = mounted
  const $ = selector => scope.querySelector(selector)
  const id = site.id
  const root = $('.dw-theme')
  const main = $('#workspace')
  const anchors = ['#workbench','#workbench-review','#workbench-records']
  boot(registry[id])

  function boot(p){
    const brand = site.title.split('・')[0]
    const pages = ['edit','review','records']
    configureProduct(p,{
      draft:()=>s, records:()=>records.map(v=>structuredClone(v)),
      refresh:()=>{if(!host.hidden)paint();else refresh(p,s)},
      open:patch=>{Object.assign(s,patch);go(0)},
      readRecord:i=>{if(records[i]){current=i;go(2)}},
      clearAccess:()=>{if(access){records=[];current=0;pending=null;actionStatus(0);s.validated=false;button.setAttribute('aria-label',site.task)}},
      current:()=>current, stage:()=>stage, route:()=>returnTo, announce
    })
    const labels = p.steps
    const access = site.family==='access'
    const defaults = () => structuredClone(p.initial)
    let s = defaults(), records = [], current = 0, stage = 0
    let pending, palette = '', mode = p.dark?'dark':'light'
    html.dataset.site = root.dataset.site = site.id
    html.dataset.family = root.dataset.family = site.family
    let returnTo = '#home'
    const {status:actionStatus,refresh}=mountAction(site,icon,(key,value)=>{
      const old=s[key]
      s[key]=value
      if(access)s.validated=false
      if(id==='beacon' && key==='node')s.filter=0
      if(id==='mist-lodge' && key==='room'){
        document.getElementById('room').selectedIndex=value
        p.enter(s,'#home')
      }
      p.change?.(s,key,old)
    })
    if(id==='filters'){
      const updateStore=()=>{
        if(!host.hidden)return
        p.enter(s,'#home')
        refresh(p,s)
      }
      new MutationObserver(updateStore).observe(document.querySelector('tbody'),{childList:true})
    }
    if(id==='daypost')document.getElementById('recipient').addEventListener('change',()=>{
      p.enter(s,'#home')
      refresh(p,s)
    })
    const primary = () => action('review',esc(p.cta || labels[1])+icon('next'),'primary')
    $('#shell').innerHTML = `<header class="frame"><div class="wrap">
      <a class="product return" href="#home">${icon('back',17)}<span>回到首頁</span></a>
      <nav aria-label="${esc(site.task)}">${pages.map((name,i)=>
        action(name,`<span>0${i+1}</span>${esc(labels[i])}`,'tab')).join('')}</nav>
      <div class="row utilities">
        <span class="local">離線示範</span>
        ${action('mode',icon(mode==='dark'?'sun':'moon'),'icon','aria-label="切換明暗" title="切換明暗"')}
        ${action('settings',icon('tune'),'icon','aria-label="顯示設定" title="顯示設定"')}
      </div>
    </div></header>
    <dialog id="work-settings" aria-labelledby="settings-title">
      <div class="row"><h2 id="settings-title">${esc(brand)} · 顯示設定</h2>
      ${action('close',icon('x'),'icon','aria-label="關閉設定"')}</div>
      <p id="work-studio" hidden>目前沿用整站配色。請在外層配色工具調整或還原原色。</p>
      <label class="field"><span>配色方案</span><select id="palette"><option value="">品牌原色</option>${Object.entries(palettes).map(([key,v])=>
        `<option value="${esc(key)}">${esc(v.title)}</option>`).join('')}</select></label>
      <div class="row">${action('mode',icon('moon')+' 切換明暗')}${action('original','還原品牌原色')}</div>
      <h3>操作提示 · ${esc(site.result)}</h3><p>${esc(site.accept)}</p>
      <details><summary>設計與錯誤處理</summary><p>${esc(site.pattern)}</p><p>${esc(site.recover)}。</p></details>
      <p>本頁不連接外部服務。重新整理會還原範例與清除本次紀錄。</p>
      <div class="row">${action('print','列印目前檢視')}${action('reset',icon('reset')+' 重設示範')}</div>
    </dialog>
    <dialog id="work-reset" aria-labelledby="reset-title"><h2 id="reset-title">重設這次示範？</h2>
    <p>目前草稿與本次紀錄會一起清除。${esc(p.resetNote||'')}下載的檔案不受影響。</p>
    <div class="row">${action('cancel-reset','保留內容')}${action('confirm-reset','確定重設','primary')}</div></dialog>`
    $('#foot').innerHTML=`<footer class="wrap bottom"><div class="row">
      <a class="return" href="#home">${icon('back',16)} 回到首頁</a>
      <small>本機示範 · 資料為虛構，重新整理會清除進度</small>${action('reset',icon('reset',15)+' 重設示範','text-button')}
    </div></footer>`
    // A color-studio preview is temporary. Keep its controls separate from the
    // visitor's local display preference so restoring the brand also restores the draft.
    let preview=null
    document.addEventListener('dw-site-theme',event=>{
      preview=event.detail
      if(!host.hidden)theme()
    })
    function theme(){
      const active=preview?.mode||mode
      root.dataset.brandMode=p.dark?'dark':'light'
      root.dataset.mode=active
      root.style.colorScheme=active
      const roles={bg:'surface.page',panel:'surface.panel',soft:'surface.raised',tint:'surface.selected',
        ink:'text.body',muted:'text.muted',line:'border.subtle',control:'border.control',accent:'action.fill',
        on:'action.on-fill',ok:'status.success.fg',bad:'status.danger.fg',warn:'status.warning.fg',
        focus:'focus.outer',chart:'chart.cat.1',chart2:'chart.cat.2',cursor:'status.warning.mark'}
      const tokens=preview?palettes[preview.id]?.[active]:palettes[palette]?.[active]
      for(const [name,role] of Object.entries(roles))
        root.style.setProperty('--'+name,tokens?.[name] || preview?.values?.[role] || '')
      root.dataset.palette=preview?(preview.id||'custom'):(palette||'brand')
      $('#palette').value=preview?.id||palette
      for(const button of scope.querySelectorAll('[data-cmd=mode],[data-cmd=original],#palette'))
        button.disabled=!!preview
      $('#work-studio').hidden=!preview
      $('.utilities [data-cmd="mode"]').innerHTML=icon(active==='dark'?'sun':'moon')
    }
    function announce(text){
      const live=$('#speaker')
      live.textContent=''
      queueMicrotask(()=>{live.textContent=text})
    }
    function alertBox(error){
      const box=$('#work-problem')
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
      if(location.hash===anchors[n]) show(n)
      else location.hash=anchors[n]
    }
    function fromHash(initial=false){
      const index=anchors.indexOf(location.hash)
      let n=index<0?0:index
      if(n===1 && stage===0 && !initial){
        const error=fieldError()
        if(error){
          history.replaceState(null,'',anchors[0])
          return alertBox(error)
        }
      }
      // Entering a URL never approves a change or bypasses the access exercise.
      if(n===1 && (p.issue(s) || (access && !s.validated))) n=0
      if(index>=0 && index!==n)history.replaceState(null,'',anchors[n])
      show(n,initial)
    }
    function show(n,initial=false){
      if(n===1)p.prepare?.(s)
      stage=n
      const routed=anchors.includes(location.hash)
      if(routed)document.title=labels[n]+' · '+site.task+' · '+brand
      html.dataset.step=root.dataset.step=pages[n]
      const count=records.length
      const recent=count && !access?p.summary(records.at(-1)):null
      actionStatus(count,recent && recent.slice(0,2).map(([k,v])=>k+'　'+v).join('　·　'))
      button.setAttribute('aria-label',site.task+(count?'，'+count+' 筆'+site.result:''))
      if(routed){
        for(const a of nav.querySelectorAll('a[aria-current]'))a.removeAttribute('aria-current')
        button.setAttribute('aria-current','location')
      }
      else button.removeAttribute('aria-current')
      scope.querySelectorAll('.tab').forEach((button,i)=>{
        if(n===i)button.setAttribute('aria-current','step')
        else button.removeAttribute('aria-current')
      })
      paint()
      if(routed){
        // Run after the host site's native hash navigation and scroll restoration.
        requestAnimationFrame(()=>{
          if(location.hash!==anchors[n])return
          main.querySelector('h1')?.focus({preventScroll:true})
          window.scrollTo({top:0,behavior:'instant'})
        })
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
      const warning='<div id="work-problem" hidden tabindex="-1" role="alert"></div>'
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
        if(parts[i] && !item.contains(scope.activeElement))item.replaceWith(parts[i].cloneNode(true))
      })
    }
    function download(){
      const data=records[current]
      const base=site.id+'-'+String(current+1).padStart(2,'0')
      const file=p.file?.(data) || {
        ext:'json',type:'application/json',
        body:JSON.stringify({...p.export?.(data),demo:true,site:id,task:site.task,record:current+1,items:p.summary(data)},null,2)+'\n'
      }
      const link=document.createElement('a')
      link.download=base+'.'+file.ext
      link.href=URL.createObjectURL(new Blob([file.body],{type:file.type}))
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
      announce('已準備 '+link.download)
    }
    function reset(){
      p.reset?.()
      s=defaults()
      p.enter?.(s,returnTo)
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
    scope.addEventListener('click',event=>{
      const el=event.target.closest('button')
      if(!el)return
      if(el.hasAttribute('data-pick'))return pick(el.dataset.pick,JSON.parse(el.dataset.value),el)
      if(!el.dataset.cmd)return
      const [cmd,...args]=el.dataset.cmd.split(':')
      switch(cmd){
        case 'settings': return $('#work-settings').showModal()
        case 'close': return $('#work-settings').close()
        case 'mode': mode=mode==='dark'?'light':'dark';theme();return
        case 'original': palette='';mode=p.dark?'dark':'light';theme();return
        case 'print': $('#work-settings').close();html.toggleAttribute('data-work-open',true);window.print();return
        case 'reset': $('#work-settings').close();$('#work-reset').showModal();return
        case 'cancel-reset': return $('#work-reset').close()
        case 'confirm-reset': $('#work-reset').close();return reset()
        case 'logout':
          if(access)document.querySelector('#out, #lock, #exit, #leave')?.click()
          return reset()
        case 'edit': return go(0)
        case 'review': return review()
        case 'records': return go(2)
        case 'history': current=+args[0];paint(el);announce('檢視第 '+(current+1)+' 筆');return
        case 'download': return download()
        case 'again':
          if(!access){s=structuredClone(records[current]);p.reopen?.(s)}
          else s.validated=false
          return go(0)
        case 'commit': {
          if(stage!==1 || location.hash!==anchors[1])return
          const error=problem()
          if(error)return alertBox(error)
          const record=structuredClone(s)
          const rejection=p.apply?.(record,s)
          if(rejection)return alertBox(rejection)
          p.save?.(record,s)
          if(access)record.validated=s.validated=false
          records.push(record)
          p.saved?.(record,s)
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
    scope.addEventListener('keydown',event=>{
      if(stage!==0 || !p.keys || event.ctrlKey || event.metaKey || event.altKey || event.isComposing ||
        event.target.closest('input,textarea,select,dialog,[contenteditable]'))return
      const handler=p.keys[event.key.toLowerCase()]
      if(!handler)return
      event.preventDefault()
      main.querySelector('[data-cmd="'+handler+'"]')?.click()
    })
    function syncPage(initial=false){
      const active=anchors.includes(location.hash)
      html.toggleAttribute('data-work-open',active)
      host.hidden=!active
      for(const dialog of root.querySelectorAll('dialog[open]'))dialog.close()
      if(active){
        html.dataset.view='workbench'
        if(initial || !root.isConnected){
          p.enter?.(s,returnTo)
          if(!root.isConnected)scope.append(root)
          theme()
        }
      }else{
        returnTo=location.hash || '#home'
        const link=[...nav.querySelectorAll('a')].find(a=>a.hash===returnTo)
        const page=document.querySelector('[data-page]:not([hidden])')
        const label=link?.textContent.trim() || page?.dataset.title || '首頁'
        if(!link)returnTo='#'+(page?.dataset.page||'home')
        if(!root.isConnected)scope.append(root)
        const back=$('.product.return')
        back.href=$('#foot .return').href=returnTo
        back.querySelector('span').textContent='回到'+label
        $('#foot .return').lastChild.textContent=' 回到'+label
        // Keep the same component and draft, while removing inactive form controls from the site.
        root.remove()
        p.visit?.(s,returnTo)
        if(access)s.validated=false
        if(returnTo==='#home'||initial){
          if(id!=='beacon'||!s.fleet)p.enter?.(s,'#home')
          refresh(p,s)
        }
        return
      }
      fromHash(initial)
    }
    document.addEventListener('siteview',()=>queueMicrotask(()=>syncPage()))
    window.addEventListener('afterprint',()=>html.toggleAttribute('data-work-open',anchors.includes(location.hash)))
    // Logout in either part of the same site also discards the local access exercise.
    if(access){
      const logout=document.querySelector('#out, #lock, #exit, #leave')
      logout?.addEventListener('click',()=>{
        p.reset?.();s=defaults();records=[];current=0;pending=null
        actionStatus(0)
        if(!html.hasAttribute("data-work-open"))refresh(p,s)
        button.setAttribute('aria-label',site.task)
      })
    }
    p.ready?.(s)
    theme()
    syncPage(true)
  }
})()
