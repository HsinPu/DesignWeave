(()=>{
  'use strict'
  const $=q=>document.querySelector(q)
  const items=window.weaveCatalog
  // In the source checkout and full gallery, old bookmarks lead to the same card.
  // An independently extracted flagships/ package carries its own five-item index.
  if(new URL('.',location.href).pathname.endsWith('/library/flagships/')){
    const site=items.find(row=>row.id===location.hash.slice(1))
    location.replace('../../index.html?view=site'+(site?'#flag-'+site.id:''))
    return
  }
  const names={desktop:'桌機',mobile:'手機',active:'操作中',error:'異常狀態'}
  let view='desktop',active
  $('#count').textContent=items.length+(items.length===1?' PRODUCT / ':' PRODUCTS / ')+(items.length*10)+' VIEWS / '+(items.length*5)+' TASKS'
  function node(tag,label,cls){
    const el=document.createElement(tag)
    if(label)el.textContent=label
    if(cls)el.className=cls
    return el
  }
  function link(title,path,cls){
    const a=node('a',title,cls)
    a.href=path
    return a
  }
  function show(){
    const frame=$('.frame'),img=node('img')
    img.alt=active.name+' · '+names[view]+'，'+active.captions[view]
    img.src=active.id+'/previews/'+view+'.webp'
    if(view==='mobile')img.className='tall'
    frame.replaceChildren(img)
    frame.setAttribute('aria-label','查看原圖 '+img.alt)
    $('#caption').textContent=active.captions[view]
    for(const b of document.querySelectorAll('.tabs button'))b.setAttribute('aria-pressed',String(b.dataset.shot===view))
    $('#open').href=img.src
  }
  function render(){
    const query=$('#search').value.toLowerCase().trim().split(/\s+/)
    const matches=items.filter(item=>query.every(q=>item.search.toLowerCase().includes(q)))
    const nav=$('#series'),details=$('#details')
    nav.replaceChildren()
    details.replaceChildren()
    details.hidden=matches.length===0
    $('#empty').hidden=!details.hidden
    if(details.hidden)return
    active=matches.find(x=>x.id===location.hash.slice(1))||matches[0]
    for(const item of matches){
      const a=link(item.name,'#'+item.id)
      a.prepend(node('small','0'+(items.indexOf(item)+1)))
      if(item===active)a.setAttribute('aria-current','page')
      nav.append(a)
    }
    const figure=node('figure'),frame=node('button','','frame'),tabs=node('div','','tabs')
    frame.onclick=()=>{
      $('#full').replaceChildren($('.frame img').cloneNode())
      $('dialog').showModal()
    }
    for(const [key,label] of Object.entries(names)){
      const b=node('button',label)
      b.dataset.shot=key
      b.onclick=()=>{view=key;show()}
      tabs.append(b)
    }
    const original=link('原圖 ↗','#'),cap=node('figcaption','','copy')
    original.id='open';cap.id='caption';cap.setAttribute('aria-live','polite')
    tabs.append(original)
    figure.append(frame,tabs,cap)
    const info=node('article'),base=active.id+'/site/index.html'
    const launch=link('開啟工作區',base,'launch')
    launch.append(node('span','↗'))
    info.append(node('div',active.tag+'  /  V'+active.version,'tag'),node('h2',active.name),node('h3',active.title),node('p',active.copy,'copy'),launch,node('p','情境練習　/　05','meta'))
    for(const [id,name] of active.flows){
      const a=link(name,base+'?task='+id,'flow')
      a.prepend(node('span',id.slice(-2)))
      a.append(node('span','→'))
      info.append(a)
    }
    details.append(figure,info)
    show()
  }
  $('#search').oninput=render
  $('#clear').onclick=()=>{$('#search').value='';render();$('#search').focus()}
  addEventListener('hashchange',()=>{
    // A filtered result can already be open when its pending link finishes navigating.
    if(active?.id===location.hash.slice(1))return
    if($('dialog').open)$('dialog').close()
    render()
    $('nav [aria-current]')?.focus({preventScroll:true})
  })
  render()
})()
