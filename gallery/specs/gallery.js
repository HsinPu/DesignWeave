(function browse(){
  const input=document.querySelector('input')
  const cards=[...document.querySelectorAll('article')]
  const reset=document.querySelector('[data-reset]')
  const groups=[...document.querySelectorAll('[data-scope]')]
  let scope='all'
  for(const b of groups)b.onclick=()=>{scope=b.dataset.scope;update()}
  function update(){
    for(const b of groups)b.setAttribute('aria-pressed',String(b.dataset.scope===scope))
    const terms=input.value.toLowerCase().trim().split(/\s+/)
    const flow=document.documentElement.dataset.screen==='flow'
    for(const card of cards){
      const match=terms.every(t=>card.dataset.terms.includes(t)||flow&&card.dataset.nodes.includes(t))
      card.hidden=scope!=='all'&&card.dataset.group!==scope||!match
    }
    const n=cards.filter(c=>!c.hidden).length
    document.querySelector('output').textContent=n+' / '+cards.length+' 種版型'
    reset.hidden=n!==0
  }
  function size(screen){
    document.documentElement.dataset.screen=screen
    for(const button of document.querySelectorAll('[data-device]'))button.setAttribute('aria-pressed',String(button.dataset.device===screen))
    input.placeholder=screen==='flow'?'找案例、角色或流程節點':'找版型、用途或案例名稱'
    update()
    if(screen==='flow')return
    for(const image of document.querySelectorAll('.preview img'))image.src=image.dataset[screen]
    for(const frame of document.querySelectorAll('iframe')){
      frame.width=screen==='mobile'?390:1440
      frame.height=screen==='mobile'?844:900
      frame.style.transform='scale('+frame.parentElement.clientWidth/Number(frame.width)+')'
    }
  }
  function view(){
    size(location.hash==='#flowcharts'?'flow':location.hash==='#mobile'?'mobile':'desktop')
  }
  for(const button of document.querySelectorAll('[data-device]'))button.onclick=()=>{
    const screen=button.dataset.device
    const hash=screen==='flow'?'#flowcharts':screen==='mobile'?'#mobile':''
    history.replaceState(null,'',location.href.split('#')[0]+hash)
    view()
  }
  addEventListener('hashchange',view)
  input.oninput=update
  reset.onclick=()=>{scope='all';input.value='';update();input.focus()}
  const observer=new ResizeObserver(entries=>{
    for(const {target} of entries){
      const frame=target.querySelector('iframe')
      if(frame)frame.style.transform='scale('+target.clientWidth/Number(frame.width)+')'
    }
  })
  for(const preview of document.querySelectorAll('.preview'))observer.observe(preview)
  view()
})()
