// Common frame. Domain state and permission checks belong to each individual site.
;(()=>{
  'use strict'
  const {icon}=Weave
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const opt=(value,title,current)=>`<option value="${esc(value)}"${String(value)===String(current)?' selected':''}>${esc(title)}</option>`
  const badge=(text,tone='neutral')=>`<span class="badge ${tone}">${esc(text)}</span>`
  const btn=(op,title,id='',cls='',glyph='',extra='')=>`<button type="button" class="btn ${cls}" data-do="${esc(op)}" data-id="${esc(id)}" ${extra}>${glyph?icon(glyph,16):''}${esc(title)}</button>`
  const tool=(op,title,glyph,id='',extra='')=>`<button type="button" class="tool" aria-label="${esc(title)}" title="${esc(title)}" data-do="${esc(op)}" data-id="${esc(id)}" ${extra}>${icon(glyph)}</button>`
  const head=(name,sub='',actions='')=>`<div class="pagehead"><div><h1>${esc(name)}</h1>${sub?`<p>${esc(sub)}</p>`:''}</div><div class="actions">${actions}</div></div>`
  const empty=(title,desc,action='')=>`<div class="empty"><strong>${esc(title)}</strong><p>${esc(desc)}</p>${action}</div>`
  const money=n=>n.toLocaleString('en-US')
  const bar=(pct,name,tone='')=>`<span role="meter" aria-label="${esc(name)}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" class="bar ${tone}"><i style="width:${Math.min(100,Math.max(0,pct))}%"></i></span>`
  function download(name,body,type='text/plain'){
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([body],{type:type+';charset=utf-8'}))
    link.download=name
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),5000)
  }
  const $=selector=>document.querySelector(selector)
  function start(app){
    const body=document.body
    const params=new URLSearchParams(location.search)
    const scene=Object.hasOwn(app.scenarios,params.get('task'))?params.get('task'):''
    const pages=Object.fromEntries(app.pages.map(([id,name])=>[id,name]))
    const roles=Object.keys(app.roles)
    const initial=scene?app.scenarios[scene][0]:app.pages[0][0]
    const key='dw.flagships.'+app.id+'.'+app.version+'.'+scene
    function fresh(){return {role:app.role||roles[0],s:app.seed(scene),theme:app.theme||'light',palette:''}}
    let memory=true,cache=fresh()
    const palettes=globalThis.WeavePalettes||{}
    try{
      const raw=sessionStorage.getItem(key)
      if(raw){
        const saved=JSON.parse(raw)
        if(roles.includes(saved.role)&&saved.s&&typeof saved.s==='object'&&['light','dark'].includes(saved.theme)
          &&(!saved.palette||Object.hasOwn(palettes,saved.palette)))cache=saved
      }
    }catch{memory=false}
    let page,clean,noticeId,menuFocus,rendering=false
    const timers=new Map()
    const content=()=>$('#content')
    const readRoute=()=>location.hash.slice(1).split('/')[0]
    const nav=app.pages.map(([id,name,glyph,group])=>
      (group?`<b class="navlabel">${esc(group)}</b>`:'')+`<a href="#${id}" data-page="${id}">${icon(glyph)}<span>${esc(name)}</span></a>`).join('')
    const collection=new URL('../../',location.href).pathname.endsWith('/library/flagships/')
    const back=(collection?'../../../../index.html?view=site#flag-':'../../index.html#')+app.id
    body.dataset.app=app.id
    body.innerHTML=`<a class="skip" href="#content">跳至工作區</a><aside class="rail" id="rail">
      <header><a class="brand" href="#${app.pages[0][0]}">${app.logo}<span>${esc(app.name)}</span></a>${tool('close-nav','關閉導覽','close')}</header>
      <div class="space">${app.workspace||''}</div><nav aria-label="工作區">${nav}</nav>
      <div class="foot"><a href="${esc(back)}" class="gallery-link">${icon('back',15)}案例總覽</a>
      <button class="identity" data-do="lab"><span class="avatar">${esc(app.avatar)}</span><span>${esc(app.person)}<small id="who"></small></span>${icon('settings',16)}</button></div>
      </aside>
      <button aria-label="關閉選單" tabindex="-1" class="veil" data-do="close-nav"></button>
      <div class="workspace"><header class="topbar">
      ${tool('nav','開啟導覽','menu','','aria-controls="rail" aria-expanded="false"')}
      <div class="crumb"><b>${esc(app.section)}</b>${icon('right',14)}<span id="crumb"></span></div>
      <div class="tools"><span class="local">本機示範</span>
      <span id="switcher"></span><button class="lab-btn" data-do="lab" aria-label="情境與角色">${icon('settings',16)}<span>情境與角色</span></button></div>
      </header><main tabindex="-1" id="content"></main></div>
      <div id="notice" role="status" aria-live="polite"></div>
      <dialog id="lab" aria-labelledby="lab-title"><div class="row spread"><h2 id="lab-title">示範工作區</h2>${tool('dismiss','關閉設定','close')}</div>
      <p>使用合成資料。選擇任務可從獨立的起點操作，不連線到實際服務。</p>
      <label>測試身分<select id="role" data-setting="role">${roles.map(k=>opt(k,app.roles[k],cache.role)).join('')}</select></label>
      <label>配色<select id="palette" data-setting="palette"><option value="">原作</option>${Object.entries(palettes).map(([k,p])=>opt(k,p.title,cache.palette)).join('')}</select></label>
      <div id="tasks">${Object.entries(app.scenarios).map(([k,[,name]])=>btn('task',k+'　'+name,k,'quiet','play')).join('')}</div>
      <p id="memory"></p><div class="actions">${btn('reset','重設本情境','','','refresh')}<a class="btn" href="index.html">產品首頁</a><a href="${esc(back)}" class="btn">案例總覽</a></div></dialog>`
    function save(){
      try{sessionStorage.setItem(key,JSON.stringify(cache));memory=true}catch{memory=false}
      $('#memory').textContent=memory?'只在此分頁保存進度。切換身分會清掉未儲存的私人輸入。':'目前無法儲存進度。重整會回到選定的情境。'
      body.dataset.storage=memory?'session':'memory'
    }
    function theme(){
      body.dataset.theme=cache.theme
      body.dataset.palette=cache.palette
      const palette=palettes[cache.palette]?.[cache.theme]
      body.removeAttribute('style')
      if(palette)for(const [name,v] of Object.entries(palette))body.style.setProperty('--'+name,v)
      $('#switcher').innerHTML=cache.theme==='dark'?tool('theme','切換為亮色','sun'):tool('theme','切換為暗色','moon')
    }
    const live=$('#notice')
    let noticeFrame
    function placeNotice(){
      if(!live.textContent)return
      // Keep the usual position unless a control, alert or the focus ring would be obscured.
      const box=live.getBoundingClientRect()
      const active=document.activeElement
      const rects=[...document.querySelectorAll('.workspace :is(a,button,input,textarea,select,[role="alert"])')]
        .map(el=>({el,r:el.getBoundingClientRect()}))
        .filter(({r})=>r.width&&r.height&&r.bottom>0&&r.top<innerHeight&&r.left<box.right+8&&r.right>box.left-8)
        .sort((a,b)=>b.r.bottom-a.r.bottom)
      function available(blocked){
        let bottom=innerHeight-22
        for(const {r} of blocked){
          if(r.bottom+8<=bottom-box.height)break
          if(r.top-8<bottom)bottom=r.top-8
        }
        if(bottom>=box.height+8)return Math.ceil(innerHeight-bottom)
      }
      let offset=available(rects)??available(rects.filter(x=>x.el===active))??22
      if(offset>22){
        // Wide views can use the empty space between the breadcrumb and the tools.
        const bar=$('.topbar').getBoundingClientRect()
        if(bar.top>=0&&bar.bottom<=innerHeight&&bar.height>=box.height+6&&
          $('.crumb').getBoundingClientRect().right+12<=box.left&&$('.tools').getBoundingClientRect().left-12>=box.right)
          offset=Math.round(innerHeight-(bar.top+bar.bottom+box.height)/2)
      }
      live.style.bottom=offset+'px'
    }
    function deferNotice(){
      if(!live.textContent||noticeFrame)return
      noticeFrame=requestAnimationFrame(()=>{noticeFrame=0;placeNotice()})
    }
    window.addEventListener('scroll',deferNotice,{passive:true,capture:true})
    window.addEventListener('resize',deferNotice)
    document.addEventListener('focusin',deferNotice)
    function announce(message,kind=''){
      clearTimeout(noticeId)
      live.textContent=message
      live.className=kind
      if(message){
        placeNotice()
        noticeId=setTimeout(()=>{live.textContent=''},4200)
      }
    }
    function menu(show){
      if(show)menuFocus=document.activeElement
      const toggle=$('[data-do=nav]')
      body.classList.toggle('nav-open',show)
      toggle.setAttribute('aria-expanded',String(show))
      $('.workspace').inert=show
      if(show)$('.rail [aria-current]')?.focus()
      else if(menuFocus){menuFocus.focus();menuFocus=null}
    }
    function cancel(k){clearTimeout(timers.get(k));timers.delete(k)}
    function cancelAll(){for(const k of timers.keys())cancel(k)}
    const ctx={
      get s(){return cache.s},get role(){return cache.role},get route(){return page},
      get theme(){return cache.theme},scene,save,draw,go,announce,cancel,
      after(k,ms,fn){
        cancel(k)
        timers.set(k,setTimeout(()=>{timers.delete(k);fn();save()},ms))
      },
      allow(...allowed){
        const yes=allowed.includes(cache.role)
        if(!yes)announce('此身分無法執行這項操作','bad')
        return yes
      }
    }
    function draw(focus){
      if(rendering)throw Error('Nested render')
      rendering=true
      const el=document.activeElement
      const remembered=el?.id&&content().contains(el)?el.id:null
      const active=el?.dataset.do&&content().contains(el)?[el.dataset.do,el.dataset.id]:null
      const selection=remembered&&typeof el.selectionStart==='number'?[el.selectionStart,el.selectionEnd]:null
      clean?.()
      $('#who').textContent=app.roles[cache.role]
      content().innerHTML=app.render(ctx)
      clean=app.mount?.(ctx)
      save()
      rendering=false
      let target=typeof focus==='string'?$(focus):null
      if(!target&&focus!==false&&remembered)target=document.getElementById(remembered)
      if(!target&&focus!==false&&active)target=[...content().querySelectorAll('[data-do]')].find(n=>n.dataset.do===active[0]&&n.dataset.id===active[1]&&!n.disabled)
      if(target){
        target.focus({preventScroll:!focus})
        const rect=target.getBoundingClientRect()
        if(rect.height&&rect.height<innerHeight&&(rect.top<0||rect.bottom>innerHeight))
          target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
        if(selection&&target.id===remembered&&target.setSelectionRange)target.setSelectionRange(...selection)
      }
      deferNotice()
    }
    function route(){
      menu(false)
      let dest=readRoute()||initial
      if(dest==='content'){content().focus();return}
      if(!Object.hasOwn(pages,dest)){
        dest=initial
        announce('找不到這個檢視，已回到起點。','bad')
      }
      const previous=page
      page=dest
      app.enter?.(ctx,previous)
      $('body').dataset.view=page
      $('#crumb').textContent=pages[page]
      document.title=pages[page]+' · '+app.name
      for(const a of document.querySelectorAll('[data-page]')){
        if(a.dataset.page===page)a.setAttribute('aria-current','page')
        else a.removeAttribute('aria-current')
      }
      draw(false)
      window.scrollTo(0,0)
      if(previous||location.hash)content().focus({preventScroll:true})
    }
    function go(id){
      if(!Object.hasOwn(pages,id))throw Error('Unknown view '+id)
      save()
      if(location.hash==='#'+id)route()
      else location.hash=id
    }
    function reset(task){
      const dest='dw.flagships.'+app.id+'.'+app.version+'.'+task
      try{sessionStorage.removeItem(dest)}catch{}
      cancelAll()
      $('#lab').close()
      if(task!==scene)location.assign('index.html?task='+encodeURIComponent(task))
      else{
        cache=fresh()
        theme()
        $('#role').value=cache.role
        $('#palette').value=''
        go(initial)
        announce('已重設此情境')
      }
    }
    document.addEventListener('click',e=>{
      const el=e.target.closest('[data-do]')
      const anchor=e.target.closest('a[href^="#"]')
      if(anchor){
        if(anchor.classList.contains('skip')){e.preventDefault();content().focus();return}
        if(anchor.hash===location.hash){e.preventDefault();route()}
      }
      if(!el||el.disabled)return
      const op=el.dataset.do,id=el.dataset.id
      switch(op){
        case 'nav':return menu(true)
        case 'close-nav':return menu(false)
        case 'dismiss':return $('#lab').close()
        case 'lab':menu(false);save();return $('#lab').showModal()
        case 'theme':cache.theme=cache.theme==='light'?'dark':'light';theme();save();app.recolor?.(ctx);return $('[data-do=theme]').focus()
        case 'task':return reset(id)
        case 'reset':return reset(scene)
        default:app.action(ctx,op,id,el,e);save()
      }
    })
    document.addEventListener('change',e=>{
      const el=e.target
      if(el.dataset.setting==='role'){
        if(!roles.includes(el.value))return
        const prev=cache.role
        cancelAll()
        cache.role=el.value
        app.switchRole?.(ctx,prev)
        $('#lab').close()
        announce('現在是'+app.roles[cache.role])
        route()
      }else if(el.dataset.setting==='palette'){
        cache.palette=el.value
        theme();app.recolor?.(ctx)
      }else app.change?.(ctx,el,e)
      save()
    })
    document.addEventListener('input',e=>{if(app.input&&content().contains(e.target)){app.input(ctx,e.target,e);save()}})
    document.addEventListener('submit',e=>{e.preventDefault();app.submit?.(ctx,e.target,e);save()})
    document.addEventListener('keydown',e=>{
      if($('#lab').open||e.isComposing)return
      if(e.key==='Escape'&&body.classList.contains('nav-open'))return menu(false)
      if(!e.target.closest('input,textarea,select,[contenteditable]'))app.key?.(ctx,e)
    })
    window.addEventListener('hashchange',route)
    window.addEventListener('resize',()=>{if(body.classList.contains('nav-open')&&getComputedStyle($('[data-do=nav]')).display==='none')menu(false)})
    theme()
    app.resume?.(ctx)
    route()
    if(!memory)announce('無法儲存進度，重整會重設示範。')
  }
  Object.assign(Weave,{esc,opt,badge,btn,tool,head,empty,money,bar,download,$,start})
})()
