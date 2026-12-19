// The source tree and portable ZIP share the same relative URLs. Never fetch across file origins.
(() => {
  'use strict'
  const $ = selector => document.querySelector(selector)
  const $$ = selector => [...document.querySelectorAll(selector)]
  const {version, sites, specs, colors, roles, series} = window.DesignWeaveCollection
  const tabs = $$('[data-view]')
  const views = new Map(tabs.map(b => [b.dataset.view, b.textContent]))
  const search = $('#query'), group = $('#series'), grid = $('#grid'), dialog = $('dialog')
  const icons = {
    bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z',
    desktop: 'M3 4h18v13H3ZM9 21h6M12 17v4', mobile: 'M6 2h12v20H6ZM11 18h2',
    expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5', close: 'm5 5 14 14M19 5 5 19',
    next: 'm9 5 7 7-7 7', prev: 'm15 5-7 7 7 7', arrow: 'M4 12h16m-6-6 6 6-6 6',
    open: 'M5 19 19 5M7 5h12v12', copy: 'M8 8h12v13H8ZM4 16V3h11'
  }
  function icon(key) {
    const ns = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(ns,'svg'), path = document.createElementNS(ns,'path')
    svg.setAttribute('viewBox','0 0 24 24')
    svg.setAttribute('aria-hidden','true')
    path.setAttribute('d',icons[key])
    svg.append(path)
    return svg
  }
  function el(tag, cls, text) {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text) n.textContent = text
    return n
  }
  function button(cls, title, action, glyph) {
    const b = el('button',cls,glyph ? '' : title)
    b.type = 'button'
    if (glyph) {
      b.setAttribute('aria-label',title)
      b.title = title
      b.append(icon(glyph))
    }
    b.onclick = action
    return b
  }
  function link(label, href, cls) {
    const a = el('a',cls,label)
    a.href = href
    return a
  }
  function pressed(b, on) { b.setAttribute('aria-pressed', String(on)) }
  const normalize = text => text.normalize('NFKC').toLowerCase().replaceAll('臺','台')
    .replace(/\bsp[\s-]?(\d\d)\b/g,'sp-$1')
  const products = {ops:'伺服器監控',admin:'後台管理',work:'SaaS',cut:'影音製作',ai:'AI 工具'}
  const bySite = new Map(sites.map(s => [s.id, s]))
  const families = new Map(series.map(s => [s.id,s]))
  const entries = []
  function add(type, item, title, category, terms) {
    const words = normalize([type, views.get(type), item.id, title, category, ...terms].join(' '))
    entries.push({type,item,title,category,words, tokens:words.split(/[^a-z0-9-]+/), key:type+'-'+item.id})
  }
  for (const s of window.WeaveExtension) {
    const original = bySite.get(s.id)
    add('site',s,s.title,s.group,['網站設計 風格',original.terms,s.terms,s.style,
      s.task,s.action,s.recover,s.result,s.pattern,s.swatches.map(c=>'#'+c).join(' ')])
  }
  for (const f of window.weaveCatalog)
    add('flag',f,f.name+' · '+f.title,products[f.id],['網站 旗艦 flagship 工作區',f.search,...f.flows.flat()])
  for (const s of specs)
    add('spec',s,s.title,s.group==='classic'?'基礎版型':'專題版型',
      ['規格書 文件 specs 流程圖 狀態圖 時序圖 需求 驗收 api',s.label,s.focus,s.method,s.tags,s.summary,s.terms])
  for (const c of colors) {
    const family = families.get(c.series)
    add('color',c,c.name,family.name,['色票 palette 色彩 colors',c.terms,c.purpose,c.seed,
      ...family.keywords,...c.colors.flat()])
  }

  // The opening spread shows different kinds of work. Every other entry follows its source order.
  const order = ['ops','brine','SP-07','cove','cut','cedar-sand','mist-lodge','SP-06','work','beacon','flowkit','admin',
    'keyring','SP-12','ai','tea-day','soundcheck','orbital']
  const ranked = new Map(order.map((id,i)=>[id,i]))
  const overview = [...entries].sort((a,b) => (ranked.get(a.item.id)??order.length)-(ranked.get(b.item.id)??order.length))
  const keys = new Set(entries.map(e=>e.key))
  const storageKey = 'designweave.gallery.saved.v1'
  const saved = new Set()
  try {
    const ids = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(ids)) for (const id of ids) if (keys.has(id)) saved.add(id)
  } catch { /* Local storage may be disabled for file URLs. The current page still works. */ }
  const params = new URLSearchParams(location.search)
  const legacy = ['advanced','flag'].includes(params.get('view'))
  let view = legacy?'site':views.has(params.get('view'))?params.get('view'):'all'
  let device = params.get('device')==='mobile' ? 'mobile' : 'desktop'
  let savedOnly = params.get('saved')==='1'
  let visible = [], current = 0, preview, variant
  search.value = (params.get('q') || '').slice(0,100)
  const kind = e => e.type==='flag'?'site':e.type
  const inView = (e,v) => v==='all' || kind(e)===v
  function fillGroups(value) {
    group.replaceChildren(new Option('全部系列',''))
    const types = view==='all' ? ['site','spec','color'] : [view]
    for (const type of types) {
      const opt = el('optgroup')
      opt.label = views.get(type)
      for (const name of new Set(entries.filter(e=>kind(e)===type).map(e=>e.category)))
        opt.append(new Option(name,type+'-'+name))
      group.append(opt)
    }
    if ([...group.options].some(o=>o.value===value)) group.value=value
  }
  function updateAddress(keepHash=false) {
    const p = new URLSearchParams()
    if (view!=='all') p.set('view',view)
    if (search.value.trim()) p.set('q',search.value.trim())
    if (group.value) p.set('group',group.value)
    if (savedOnly) p.set('saved','1')
    if (device==='mobile') p.set('device',device)
    const url = new URL(location.href)
    url.search = p.toString()
    if (!keepHash) url.hash = ''
    try { history.replaceState(null,'',url) } catch { /* Some file viewers restrict history. */ }
  }

  function imagePath(e, mode, taskView) {
    const id = e.item.id, file = id+'-'+mode+'.webp'
    if (e.type==='site') return 'examples/'+(taskView?'extended/':'')+'previews/'+file
    if (e.type==='flag') return 'library/flagships/'+id+'/previews/'+mode+'.webp'
    return 'docs/planning/spec/previews/'+file
  }
  function destination(e, taskView=false) {
    const id = e.item.id
    if (e.type==='site') return 'examples/'+id+'/index.html'+(taskView?'#workbench':'')
    if (e.type==='flag') return 'library/flagships/'+id+'/site/index.html'
    return 'gallery/specs/'+id+'/index.html'
  }
  function picture(e, mode, taskView, large=false) {
    const img = el('img')
    if (!large) img.loading='lazy'
    img.alt = e.title + (taskView?' · '+e.item.task:'') + ' · ' + ({desktop:'桌機',mobile:'手機',active:'操作中',error:'異常狀態'})[mode]
    img.width = mode==='mobile'?390:1440
    img.height = mode==='mobile'?844:900
    img.src = imagePath(e,mode,taskView)
    return img
  }
  function swatch(value, cls) {
    const box = el('span',cls)
    box.style.backgroundColor=value
    return box
  }
  const role = (item,mode,name) => item.colors[mode][roles.indexOf(name)]
  function paint(item) {
    const strip = el('span','paint')
    strip.setAttribute('aria-hidden','true')
    for (const mode of [0,1]) {
      const row = el('span')
      for (const name of ['surface.page','surface.selected','action.fill','chart.cat.1','chart.cat.2','text.body'])
        row.append(swatch(role(item,mode,name)))
      strip.append(row)
    }
    return strip
  }
  function toggle(e,b) {
    if (saved.has(e.key)) saved.delete(e.key)
    else saved.add(e.key)
    try { localStorage.setItem(storageKey,JSON.stringify([...saved])) }
    catch { $('#saved').title='瀏覽器限制儲存，收藏只在此頁有效' }
    const index = visible.indexOf(e)
    if (savedOnly) {
      render()
      const remaining = $$('.mark')
      ;(remaining[Math.min(index,remaining.length-1)] || $('#saved')).focus()
    } else {
      pressed(b,saved.has(e.key))
      $('#n-saved').textContent=saved.size
    }
  }
  function card(e,i) {
    const {type,item,title} = e
    const isColor = type==='color'
    const root = el('article',type)
    root.id = type==='spec'?item.id:e.key
    const cover = button('cover','預覽 '+title,()=>open(i))
    cover.setAttribute('aria-label','預覽 '+title)
    cover.replaceChildren(isColor?paint(item):picture(e,device,false))
    const zoom = el('span','zoom')
    zoom.append(icon('expand'))
    cover.append(zoom)
    const head = el('div','caption')
    const h = el('h2')
    const name = isColor?button('name',title,()=>open(i)):link(title,destination(e),'name')
    h.append(name)
    const mark = button('mark','收藏 '+title,()=>toggle(e,mark),'bookmark')
    pressed(mark,saved.has(e.key))
    head.append(h,mark)
    const meta = el('div','meta')
    const label = ({site:item.group,flag:e.category,spec:'Spec',color:'配色'})[type]
    const tag = el('span','tag',label)
    const detail = el('span','sub')
    meta.append(tag,detail)
    if (type==='site') {
      detail.textContent = item.style
      const task = link(item.task,destination(e,true),'quick')
      task.append(icon('arrow'))
      meta.append(task)
    } else if (type==='spec') {
      detail.textContent = item.id+' · '+item.label
      const flow = link('流程圖','gallery/specs/'+item.id+'/workflows.html','quick')
      flow.append(icon('arrow'))
      meta.append(flow)
    } else if (type==='flag') {
      detail.textContent = item.flows.length+' 個操作情境'
      const enter = link(item.flows[0][1],destination(e)+'?task='+item.flows[0][0],'quick')
      enter.append(icon('arrow'))
      meta.append(enter)
    } else {
      detail.textContent = e.category
      const seed = el('span','seed',item.seed)
      seed.prepend(swatch(item.seed))
      meta.append(seed)
    }
    root.append(cover,head,meta)
    return root
  }

  function render() {
    const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean)
    const matching = (view==='all'||view==='site'?overview:entries).filter(e => (!savedOnly || saved.has(e.key)) &&
      terms.every(t => /^[a-z0-9]/.test(t) ? e.tokens.some(token => token.startsWith(t)) : e.words.includes(t)))
    visible = matching.filter(e => inView(e,view) && (!group.value || group.value===kind(e)+'-'+e.category))
    for (const b of tabs) {
      const v=b.dataset.view
      pressed(b,v===view)
      b.querySelector('.num').textContent=matching.filter(e=>inView(e,v)).length
    }
    pressed($('#saved'),savedOnly)
    $('#n-saved').textContent=saved.size
    for (const b of $$('[data-screen]')) pressed(b,b.dataset.screen===device)
    $('#screens').hidden=view==='color'
    $('#reset').hidden=!terms.length&&!savedOnly&&!group.value
    grid.dataset.device=view==='color'?'desktop':device
    grid.replaceChildren(...visible.map(card))
    const nColors = visible.filter(e=>e.type==='color').length
    const total = [visible.length>nColors && (visible.length-nColors)+' 個案例',nColors && nColors+' 套配色'].filter(Boolean).join('、')
    const noSaved = savedOnly && !saved.size
    $('#count').textContent = (savedOnly?'已收藏 · ':'')+(total || '0 筆結果')
    const more = $('#more')
    const galleries = {spec:['比較流程圖','gallery/specs/index.html#flowcharts']}
    more.hidden = !galleries[view]
    if (!more.hidden) {
      more.textContent = galleries[view][0]+' ↗'
      more.href = galleries[view][1]
    }
    $('#empty').hidden=!!visible.length
    $('#empty h2').textContent = noSaved?'還沒有收藏':'找不到符合的案例'
    $('#empty p').textContent = noSaved?'按案例名稱旁的書籤，就能在這裡一起查看。':'試試「後台」、「server」或「SP-06」，也可以切換到全部。'
  }
  function change(next,clear=false) {
    if (clear) {
      search.value=''
      savedOnly=false
    }
    if (next!==view || clear) {
      const keepSeries=!clear && next==='site' && group.value.startsWith('site-')
      view=next
      fillGroups(keepSeries?group.value:'')
    }
    updateAddress()
    render()
  }
  function reset() {
    change('all',true)
    search.focus()
  }
  function action(label,href,primary=false) {
    const a=link(label,href,primary?'primary':'')
    a.append(icon(primary?'open':'arrow'))
    $('#actions').append(a)
  }
  function variants(values,selected,onchange) {
    const list = el('div','variants')
    for (const [id,label] of values) {
      const b = button('',label,()=>{
        for (const other of list.children) pressed(other,other===b)
        onchange(id)
      })
      pressed(b,id===selected)
      list.append(b)
    }
    return list
  }
  function describe(e) {
    const {type,item}=e
    $('#description').textContent = type==='site'?
      (variant ? item.task+' · '+item.action+'。'+item.recover+'。' : bySite.get(item.id).task)
      : type==='flag'?item.copy:type==='spec'?item.summary:item.purpose
  }
  function showImage(e) {
    const a=$('#full')
    a.href=imagePath(e,preview,variant)
    a.replaceChildren(picture(e,preview,variant,true))
    a.scrollTop = 0
    a.classList.toggle('portrait',preview==='mobile')
    $('#caption').textContent = e.type==='flag'?e.item.captions[preview]:'點選截圖可檢視原圖'
    describe(e)
  }
  function screenshots(e) {
    const controls = el('div','preview-controls')
    if (e.type==='site') controls.append(variants([[false,'首頁'],[true,e.item.task]],variant,v=>{
      variant=v
      showImage(e)
    }))
    const devices=[['desktop','桌機'],['mobile','手機']]
    if (e.type==='flag') devices.push(['active','操作中'],['error','異常'])
    controls.append(variants(devices,preview,v=>{preview=v;showImage(e)}))
    const a=el('a')
    a.id='full'
    const caption=el('p')
    caption.id='caption'
    $('#visual').append(controls,a,caption)
    showImage(e)
    const {type,item}=e
    const href=destination(e)
    if (type==='site') {
      action('開啟網站',href,true)
      action(item.task,destination(e,true))
      for (const [id,title] of Object.entries(item.routes)) action(title,href+'#'+id)
    } else if (type==='flag') {
      action('開啟網站',href,true)
      for (const [id,title] of item.flows) action(title,href+'?task='+id)
    } else {
      action('開啟完整 Spec',href,true)
      for (const [page,title] of Object.entries({requirements:'需求',architecture:'架構與時序圖',interfaces:'介面規格',
        workflows:'流程圖與狀態圖',api:'API 對照',acceptance:'驗收',changelog:'修訂紀錄'}))
        action(title,'gallery/specs/'+item.id+'/'+page+'.html')
    }
  }
  function palette(item) {
    let mode=0
    const swatches=el('div','tokens')
    function choose(value) {
      mode=value
      swatches.replaceChildren(...roles.map((key,i)=>{
        const color=item.colors[mode][i]
        const block=el('div')
        block.append(swatch(color),el('span','',key),el('code','',color))
        return block
      }))
      $('#feedback').textContent=''
      swatches.scrollTop=0
    }
    const scheme=variants([[0,'淺色'],[1,'深色']],0,choose)
    $('#visual').append(scheme,swatches)
    const copy=button('primary','複製 CSS 變數',async()=>{
      const css = ':root {\n'+roles.map((r,i)=>'  --'+r.replaceAll('.','-')+': '+item.colors[mode][i]+';').join('\n')+'\n}'
      try {
        await navigator.clipboard.writeText(css)
        $('#feedback').textContent='已複製目前的 '+roles.length+' 個顏色變數。'
      } catch {
        const area=el('textarea')
        area.value=css
        area.readOnly=true
        area.setAttribute('aria-label','可手動複製的 CSS')
        $('#feedback').replaceChildren('瀏覽器未開放剪貼簿，請手動複製。',area)
        area.select()
      }
    })
    copy.append(icon('copy'))
    $('#actions').append(paint(item),copy)
    choose(0)
  }
  function present(taskView=false) {
    const e=visible[current]
    const {type,title,item,category}=e
    $('#position').textContent=(current+1)+' / '+visible.length
    $('#prev').disabled=$('#next').disabled=visible.length===1
    $('#category').textContent= type==='spec'?item.id+' · '+item.label:
      type==='flag'?category+' · '+item.tag:type==='color'?category+' · '+item.seed:category+' · '+item.style
    $('#title').textContent=title
    $('#visual').replaceChildren()
    $('#actions').replaceChildren()
    $('#feedback').textContent=''
    dialog.classList.toggle('palette',type==='color')
    variant=taskView
    preview=device
    describe(e)
    if (type==='color') palette(item)
    else screenshots(e)
    dialog.scrollTop=0
    $('.info').scrollTop=0
  }
  function open(index,taskView=false) {
    current=index
    present(taskView)
    dialog.showModal()
    document.documentElement.classList.add('viewing')
  }
  function move(offset) {
    current=(current+offset+visible.length)%visible.length
    present()
  }
  $('#prev').onclick=()=>move(-1)
  $('#next').onclick=()=>move(1)
  $('#close').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>{
    document.documentElement.classList.remove('viewing')
    grid.children[current]?.querySelector('.cover').focus()
  })
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return
    const r=dialog.getBoundingClientRect()
    if (event.clientX<r.left||event.clientY<r.top||event.clientX>r.right||event.clientY>r.bottom) dialog.close()
  })
  document.addEventListener('keydown',event=>{
    if (event.altKey||event.ctrlKey||event.metaKey||event.target.matches('input,select,textarea')) return
    if (dialog.open) {
      if (event.key==='ArrowRight') move(1)
      if (event.key==='ArrowLeft') move(-1)
    } else if (event.key==='/') {
      event.preventDefault()
      search.focus()
      search.select()
    }
  })
  $('#version').textContent='v'+version
  for (const b of $$('[data-icon]')) b.prepend(icon(b.dataset.icon))
  for (const b of tabs) {
    b.append(el('span','num'))
    b.onclick=()=>change(b.dataset.view)
  }
  for (const b of $$('[data-screen]')) b.onclick=()=>{
    device=b.dataset.screen
    change(view)
  }
  $('#saved').onclick=()=>{savedOnly=!savedOnly;change(view)}
  $('#reset').onclick=$('#empty button').onclick=reset
  search.oninput=group.onchange=()=>change(view)
  const previousGroup = params.get('group')
  const oldProduct = entries.find(e=>e.type==='flag' && 'flag-'+e.item.title===previousGroup)
  fillGroups(oldProduct?'site-'+oldProduct.category:previousGroup)
  if (legacy || oldProduct) updateAddress(true)
  render()
  $('#fallback').hidden=true
  document.documentElement.classList.add('ready')
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'center'})
  const previousPreview=visible.findIndex(e=>e.type==='site'&&e.item.id===params.get('preview'))
  if(previousPreview>=0){
    updateAddress(true)
    open(previousPreview,true)
  }
})()
