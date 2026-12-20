// Serialized by Playwright. No page output controls a path, a grant or executable code.
export function inspectDocument({focus:includeFocus=false,tokens=[]}={}){
  const nodes=[],controls=[],sheets=[],gaps=[],headings=[],roles=[],seen=new Set()
  const tag=e=>e.localName
  const words=s=>(s||'').replace(/\s+/g,' ').trim().slice(0,500)
  const path=e=>{
    if(e===document.body)return 'body'
    if(!e.parentElement)return tag(e)
    if(e.id&&/^[A-Za-z][\w-]*$/.test(e.id)&&e.getRootNode()===document&&document.querySelectorAll('#'+e.id).length===1)return '#'+e.id
    return path(e.parentElement)+' > '+tag(e)+':nth-child('+([...e.parentElement.children].indexOf(e)+1)+')'
  }
  const action='button,a[href],input:not([type=hidden]),select,textarea,summary,[contenteditable=true],[onclick],[role=button],[role=tab],[role=menuitem],[role=checkbox],[role=radio],[role=switch],[tabindex]:not([tabindex="-1"])'
  const walk=(parent,shadow=false)=>{
    for(const e of parent.children){
      if(seen.size>=1600){gaps.push('element-limit');break}
      if(['style','script','template','link','noscript'].includes(tag(e)))continue
      seen.add(e)
      const s=getComputedStyle(e),r=e.getBoundingClientRect()
      const visible=!!e.getClientRects().length&&r.width>0&&r.height>0&&s.visibility!=='hidden'&&Number(s.opacity)>0
      const key=shadow?'shadow-'+seen.size:path(e)
      const group=shadow?null:path(parent)
      const attributes=Object.fromEntries([...e.attributes].filter(a=>/^(?:aria-|data-|id$|role$|name$|href$|type$|title$|alt$|for$|placeholder$|tabindex$)/i.test(a.name)).map(a=>[a.name,a.value]))
      const direct=words([...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' '))
      const interactive=e.matches(action)
      if(attributes['data-role'])roles.push(attributes['data-role'])
      if(['iframe','canvas','video','audio','object','embed'].includes(tag(e)))gaps.push('manual-control:'+key)
      if(e.matches('input[type=password],input[type=file]'))gaps.push('sensitive-control:'+key)
      if(visible){
        if(e.matches('h1,h2,[role=heading]'))headings.push([key,words(e.innerText)])
        if(interactive)controls.push({key,tag:tag(e),type:e.type||'',group,disabled:e.matches(':disabled,[aria-disabled=true]'),
          name:words(e.getAttribute('aria-label')||e.innerText||e.labels?.[0]?.innerText||e.placeholder||e.title),
          href:e.hasAttribute('href')?e.href:null,role:e.getAttribute('role'),record:e.closest('[data-id]')?.getAttribute('data-id')||null})
      }
      const props=['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','textAlign','textTransform',
        'color','backgroundColor','backgroundImage','borderRadius','borderWidth','borderColor','boxShadow','opacity','filter',
        'visibility','display','order','position','overflow','whiteSpace','overflowWrap','flexWrap','justifyContent',
        'columnGap','rowGap','padding','margin','minWidth','minHeight','outlineWidth','outlineStyle','outlineOffset','outlineColor','cursor','pointerEvents','zIndex','transform']
      const bounds=[r.x,r.y,r.width,r.height]
      nodes.push({key,tag:tag(e),group,attributes,classes:[...e.classList],direct,visible,interactive,shadow,
        bounds,...tokens.length?{tokens:Object.fromEntries(tokens.map(k=>[k,s.getPropertyValue(k).trim()]))}:{},scroll:[e.scrollWidth,e.scrollHeight,e.clientWidth,e.clientHeight],style:Object.fromEntries(props.map(k=>[k,s[k]]))})
      if(e.shadowRoot){gaps.push('shadow-needs-replay:'+key);walk(e.shadowRoot,true)}
      walk(e,shadow)
    }
  }
  walk(document.body)
  const rules=(sheet,index,condition='')=>{
    for(const rule of sheet.cssRules){
      if(rule.type===CSSRule.STYLE_RULE){
        if(sheets.length>=1600){gaps.push('rule-limit');break}
        const names=['gap','row-gap','column-gap','min-width','min-height','font-size','line-height','text-align',
          'color','background-color','white-space','overflow-wrap','flex-wrap','padding','align-items','outline-width']
        const declarations=Object.fromEntries(names.map(k=>[k,rule.style.getPropertyValue(k)]).filter(([,v])=>v))
        if(!Object.keys(declarations).length)continue
        const selector=rule.selectorText
        const focus=includeFocus&&declarations['outline-width']&&/:focus(?:-visible)?$/.test(selector)&&!selector.includes(',')
        const query=focus?selector.replace(/:focus(?:-visible)?$/,'')||'*':selector
        const matches=[...seen].filter(e=>e.matches(query)&&(!focus||controls.some(c=>c.key===path(e)&&!c.disabled))).map(path)
        if(matches.length)sheets.push({index,selector,condition,...focus?{focus:true,ring:{
          width:rule.style.outlineWidth,style:rule.style.outlineStyle,color:rule.style.outlineColor,
          value:rule.style.outline,priority:rule.style.getPropertyPriority('outline')
        }}:{},
          declarations:focus?{'outline-width':declarations['outline-width']}:declarations,matches})
      }else if(rule.type===CSSRule.MEDIA_RULE){
        if(matchMedia(rule.conditionText).matches)rules(rule,index,rule.conditionText)
      }else if(rule.type===CSSRule.IMPORT_RULE)gaps.push('external-sheet-graph')
    }
  }
  const sources=[...document.styleSheets].map((s,i)=>{
    try{if(!s.disabled&&(!s.media.mediaText||matchMedia(s.media.mediaText).matches))rules(s,i)}
    catch{gaps.push('unreadable-stylesheet')}
    return s.href?decodeURIComponent(new URL(s.href).pathname.slice(1)):null
  })
  if(!headings[0]?.[1])gaps.push('missing-heading')
  if(controls.length>40)gaps.push('control-limit')
  let anchor=null
  if(location.hash){
    let id
    try{id=decodeURIComponent(location.hash.slice(1))}catch{}
    const destinations=[...seen].filter(e=>e.id===id||e.localName==='a'&&e.getAttribute('name')===id)
    if(id&&destinations.length===1){
      const target=destinations[0]
      const headings='h1,h2,h3,h4,h5,h6,[role=heading]'
      for(const e of [...target.querySelectorAll(headings),target,...target.querySelectorAll('p,li')]){
        const r=e.getBoundingClientRect(),key=path(e),label=words(e.innerText)
        if(!label||!r.width||!r.height||r.top<0||r.left<0||r.bottom>innerHeight+.5||r.right>innerWidth+.5||
          !e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue
        anchor=[key,label]
        break
      }
    }
    if(!anchor)gaps.push('unverified-fragment')
  }
  const surface=Object.fromEntries([document.documentElement,document.body].map(e=>{
    const s=getComputedStyle(e),mode=e.getAttribute('data-theme')
    return [e.localName,{scheme:s.colorScheme,background:s.backgroundColor,ink:s.color,direction:s.direction,
      mode:['dark','light'].includes(mode)?mode:null,font:s.fontFamily}]
  }))
  return {surface,anchor,offset:[scrollX,scrollY],nodes,controls,headings,sources,sheets,roles:[...new Set(roles)],gaps:[...new Set(gaps)],
    viewport:[innerWidth,innerHeight],overflow:document.documentElement.scrollWidth>innerWidth+1,
    hiddenActions:[...seen].filter(e=>e.matches(action)&&!controls.some(c=>c.key===path(e))).map(path)}
}
