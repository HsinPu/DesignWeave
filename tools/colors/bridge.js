'use strict'
// This is the only code running inside the approved site's preview copy.
;(()=>{
  const root=document.documentElement,binding=window.dwBinding
  const send=msg=>{if(parent!==window)parent.postMessage({from:'dw-site',caseId:binding.id,hash:binding.hash,...msg},'*')}
  const name=key=>'--dw-'+key.replaceAll('.','-')
  const intact=()=>binding.anchors.every(x=>document.querySelectorAll(x.selector).length===x.count)&&
    (!binding.routes||binding.routes.length===document.querySelectorAll('[data-page]').length&&
      binding.routes.every(key=>document.querySelectorAll('[data-page="'+key+'"]').length===1))
  const keys=binding.roles.map(name)
  const originalStyle=root.getAttribute('style')
  root.dataset.dwSite=binding.id
  root.dataset.dwTier=binding.tier
  const native=binding.id==='filters'?document.getElementById('theme'):null
  let restoreMode=null,switching=false
  function toggleNative(mode){
    if(!native||root.dataset.theme===mode)return
    switching=true
    try{native.click()}finally{switching=false}
  }
  // Real clicks are owned by the source site. Explicit preview changes use
  // that same switch, and restoration returns to its last user-chosen state.
  native?.addEventListener('click',()=>{
    if(switching)return
    restoreMode=null
    clear()
    send({action:'native',mode:root.dataset.theme})
  })
  // Habitbox encodes two live percentages inside gradients. Carry only the
  // existing stop across, including fractional/zero stops after a redraw.
  const habits=binding.id==='habitbox'&&binding.tier==='full'
  function meterStops(active){
    const meters=document.querySelectorAll('#days .day,#goals .goal i')
    const stops=[...meters].map(el=>{
      const source=el.style.getPropertyValue('--meter')||el.style.backgroundImage
      return /(?:^|\s)(\d+(?:\.\d+)?|\.\d+)%/.exec(source)?.[1]
    })
    if(active&&(!meters.length||stops.some(n=>!n||Number(n)>100)))return false
    meters.forEach((el,i)=>{
      if(!active)el.style.removeProperty('--dw-portion')
      else if(el.style.getPropertyValue('--dw-portion')!==stops[i]+'%')el.style.setProperty('--dw-portion',stops[i]+'%')
    })
    return true
  }
  function clear(){
    if(restoreMode)toggleNative(restoreMode)
    if(native)delete root.dataset.dwPrintTheme
    restoreMode=null
    if(root.hasAttribute('data-dw-theme')){
      if(habits)meterStops(false)
      for(const key of keys)root.style.removeProperty(key)
      if(!root.style.length&&originalStyle===null)root.removeAttribute('style')
      root.removeAttribute('data-dw-theme')
      document.dispatchEvent(new CustomEvent('dw-site-theme',{detail:null}))
    }
    return {ok:true,mode:'original'}
  }
  function apply(msg){
    if(!msg||msg.mode==='original')return clear()
    if(!['light','dark'].includes(msg.mode)||!msg.values||!intact()||Object.keys(msg.values).length!==keys.length||
      !binding.roles.every(role=>typeof msg.values[role]==='string'&&/^#[A-F0-9]{6}$/.test(msg.values[role]))){
      clear()
      return {ok:false,mode:'original'}
    }
    if(native){
      if(msg.preserveNative&&root.dataset.theme!==msg.mode){
        return {ok:true,mode:root.dataset.theme,blocked:true}
      }
      restoreMode??=root.dataset.theme
      root.dataset.dwPrintTheme=restoreMode
      toggleNative(msg.mode)
      if(root.dataset.theme!==msg.mode){clear();return {ok:false,mode:'original'}}
    }
    if(habits&&!meterStops(true)){clear();return {ok:false,mode:'original'}}
    root.dataset.dwTheme=msg.mode
    binding.roles.forEach((role,i)=>root.style.setProperty(keys[i],msg.values[role]))
    const detail={mode:msg.mode,id:msg.id,values:msg.values}
    document.dispatchEvent(new CustomEvent('dw-site-theme',{detail}))
    return {ok:true,mode:root.dataset.dwTheme}
  }
  // A read-only, script-free copy for comparison. No second submission or event replay.
  function sanitize(copy,live,shadow=false){
    const fields='input,textarea,select'
    const original=live.querySelectorAll(fields)
    copy.querySelectorAll(fields).forEach((node,i)=>{
      const source=original[i]
      if(node.tagName==='SELECT'){
        for(const opt of node.options)opt.toggleAttribute('selected',source.options[opt.index].selected)
      }else if(node.tagName==='TEXTAREA')node.textContent=source.value
      else{
        node.toggleAttribute('checked',source.checked)
        const secret=source.type==='password'||source.id==='secret'||
          ['pin','code','typed'].includes(source.dataset.field)
        node.setAttribute('value',secret?'•'.repeat(Math.min(source.value.length,32)):source.value)
      }
    })
    copy.querySelectorAll('script,iframe,object,embed,base,meta,link,template').forEach(el=>el.remove())
    if(!shadow)copy.querySelectorAll('style').forEach(el=>el.remove())
    copy.querySelectorAll('*').forEach(el=>{
      for(const attr of [...el.attributes]){
        if(/^on|^srcdoc$|^action$|^formaction$/i.test(attr.name))el.removeAttribute(attr.name)
      }
    })
  }
  function snapshot(){
    const body=document.body.cloneNode(true)
    sanitize(body,document.body)
    // cloneNode omits shadow content. Serialize just the two owned, inert
    // components so the reference frame also shows the current route and values.
    for(const tag of ['dw-next','dw-workbench']){
      const source=document.querySelector(tag)
      const node=body.querySelector(tag)
      if(!source?.shadowRoot||!node||source.hidden)continue
      const tpl=document.createElement('template')
      tpl.setAttribute('shadowrootmode','open')
      for(const el of source.shadowRoot.childNodes)tpl.content.append(el.cloneNode(true))
      sanitize(tpl.content,source.shadowRoot,true)
      const theme=tpl.content.querySelector('.dw-theme')
      if(theme){
        theme.removeAttribute('style')
        theme.dataset.mode=theme.dataset.brandMode
        theme.dataset.palette='brand'
        theme.style.colorScheme=theme.dataset.mode
      }
      node.append(tpl)
    }
    body.setAttribute('inert','')
    const styles=[...document.head.querySelectorAll('link[rel=stylesheet]:not([data-dw]),style')].map(el=>el.outerHTML).join('')
    send({action:'snapshot',body:body.outerHTML,styles,theme:root.getAttribute('data-theme'),view:root.dataset.view,menu:root.classList.contains('menu-open'),scrollY})
  }
  let compare=false,timer
  function request(){
    if(!compare)return
    clearTimeout(timer)
    timer=setTimeout(snapshot,90)
  }
  new MutationObserver(changes=>{
    if(root.hasAttribute('data-dw-theme')&&changes.some(c=>c.type==='childList'||c.attributeName==='data-page')&&
      (!intact()||(habits&&!meterStops(true)))){
      clear()
      send({action:'painted',ok:false,mode:'original'})
    }
    request()
  }).observe(document.body,{attributes:true,childList:true,characterData:true,subtree:true})
  const task=document.querySelector('dw-workbench')?.shadowRoot
  if(task)new MutationObserver(request).observe(task,{attributes:true,childList:true,subtree:true})
  for(const host of document.querySelectorAll('dw-next,dw-workbench')){
    for(const ev of ['input','change'])host.shadowRoot?.addEventListener(ev,request,true)
  }
  for(const ev of ['input','change','scroll','hashchange'])addEventListener(ev,request,true)
  addEventListener('message',e=>{
    if(parent===window||e.source!==parent)return
    const m=e.data
    if(m?.from!=='dw-studio'||m.hash!==binding.hash||m.caseId!==binding.id)return
    if(m.action==='paint'){
      const response=apply(m)
      compare=!!m.compare
      if(!compare)clearTimeout(timer)
      send({action:'painted',...response})
      request()
    }
  })
  // The standalone local verifier calls the same validated operation synchronously.
  window.dwPreview=Object.freeze({apply,clear,intact,hash:binding.hash})
  send({action:'ready',ok:intact()})
})()
