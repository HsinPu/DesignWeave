// Render inside an existing page. Keep the host's type, paper, theme, URL and back stack.
// Shadow roots isolate the host site's forms and its editor shortcuts.
function productSection(parent,key,render,events={},options={}){
  const target=typeof parent==='string'?document.querySelector(parent):parent
  if(!target)throw Error('Missing product location '+key)
  const port=document.createElement('dw-section')
  port.dataset.section=key
  const shadow=port.attachShadow({mode:'open'})
  const style=document.createElement('style')
  style.textContent=productStyle+(options.css||'')
  const section=document.createElement('section')
  section.setAttribute('aria-label',options.label||key)
  shadow.append(style,section)
  if(options.before)target.before(port)
  else if(options.after)target.after(port)
  else if(options.first)target.prepend(port)
  else target.append(port)
  const refresh=()=>{
    const source=shadow.activeElement
    const k=source?.dataset.op||source?.dataset.key
    const caret=source?.selectionStart==null?null:[source.selectionStart,source.selectionEnd]
    section.innerHTML=render()
    if(k){
      const same=[...section.querySelectorAll('[data-op],[data-key]')].find(n=>(n.dataset.op||n.dataset.key)===k)
      if(same&&!same.disabled){
        same.focus({preventScroll:true})
        if(caret&&same.setSelectionRange)same.setSelectionRange(...caret)
      }
    }
  }
  for(const type of ['click','keydown','keyup','keypress','input','change','submit']){
    shadow.addEventListener(type,e=>{
      e.stopPropagation()
      if(type==='submit')e.preventDefault()
      if(type==='click'){
        const control=e.target.closest('[data-op]')
        if(!control||control.disabled)return
        const [name,...args]=control.dataset.op.split(':')
        if(Object.hasOwn(events,name)&&events[name](...args)!==false)refresh()
      }else if(type==='change'||type==='input'){
        const key=e.target.dataset.key
        if(key&&events[type]?.(key,e.target)===true)refresh()
      }
    })
  }
  refresh()
  return {port,shadow,refresh}
}
function configureProduct(p,ctx){
  const {esc,action,choice,seg,select,num,range,input,area,tick,pill,fact,facts,meter,line,
    live,feature,photo,cover,money,pad,clock,table,svg,panel,split,sum,round,toggle,move,clamp}=studio
  const button=(op,title,style='')=>`<button type="button" class="${style}" data-op="${esc(op)}">${esc(title)}</button>`
  const jump=(where,title)=>`<a href="#${esc(where)}">${esc(title)} →</a>`
  const page=name=>document.querySelector('[data-page="'+name+'"]')
  const port=(where,key,draw,events,options)=>productSection(where,key,draw,events,options)
  const fields=items=>line(items,'spec')
  const options=(labels,key)=>labels.map((name,i)=>`<option value="${i}"${key===i?' selected':''}>${esc(name)}</option>`).join('')
  const msg=(title,desc)=>`<h3>${esc(title)}</h3><p>${esc(desc)}</p>`
  const base={...p}
  const {draft,records,open,readRecord}=ctx
  switch(site.id){
    /* product modules */
  }
}
