import {posix} from 'node:path'
import {ensure,sha} from './spec-model.mjs'

const mount=`function mountWorkspace(root: HTMLElement) {
  const menu = root.querySelector<HTMLElement>('[data-dw-sr-menu]')
  if (!menu) return
  const choices = Array.from(menu.querySelectorAll<HTMLAnchorElement>('[data-dw-sr-jump]'))
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-dw-sr-panel]'))
  const saved = new Map<string, { identity: string }>()
  const within = (element: Element) => panels.find(panel => panel.contains(element))
  const signature = (el: HTMLElement) => {
    const row = el.closest('[data-id],[data-key],[data-row-id],[data-sku],article,li,tr')
    const key = row && ['id','data-id','data-key','data-row-id','data-sku'].map(k => row.getAttribute(k) || '').join('|')
    const fields = (root.dataset.dwSrFields || '').split(' ').filter(Boolean)
    const record = fields.map(k => el.closest('['+k+']')?.getAttribute(k) || '')
    if (record.some(v => !v)) return ''
    return el.id || key?.replaceAll('|','') || record.length ?
      JSON.stringify([key,record,el.localName,el.id,el.getAttribute('name'),el.getAttribute('href'),el.getAttribute('aria-label')]) : ''
  }
  function remember(panel: HTMLElement, el: HTMLElement) {
    const identity = signature(el)
    const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-dw-sr-resume]'))
      .filter(a => a.dataset.dwSrJump === panel.id)
    if (!links.length) return
    if (identity) saved.set(panel.id,{identity})
    else saved.delete(panel.id)
    // Only echo an existing visible row label. Never use an input value or print the internal key.
    const row = el.closest('tr,article,li,[role=row],[data-row-id],[data-key],[data-id]')
    const label = row?.querySelector<HTMLElement>('th,td,h3,h4,strong,span')
    const text = identity && label?.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) &&
      !label.closest('button,a,[role=button]') && !label.querySelector('input,textarea,select,button,a')
      ? label.innerText.trim().replace(/\\s+/g,' ') : ''
    for (const link of links) {
      const hint = link.querySelector<HTMLElement>('[data-dw-sr-context]')
      if (hint) hint.textContent = text && text.length <= 42 ? ' · '+text : ''
    }
  }
  function current(id: string) {
    for (const link of choices) {
      if (link.dataset.dwSrJump === id) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    }
    for (const panel of panels) panel.toggleAttribute('data-dw-sr-active',panel.id === id)
  }
  function focus(event: FocusEvent) {
    const el = event.target
    if (!(el instanceof HTMLElement)) return
    const panel = within(el)
    if (!panel) return
    current(panel.id)
    if (el === panel || el.closest('[data-dw-sr-ui]')) return
    remember(panel,el)
  }
  function click(event: MouseEvent) {
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('[data-dw-sr-jump]')
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
    const id = link.dataset.dwSrJump
    const target = panels.find(p => p.id === id)
    const item = choices.find(a => a.dataset.dwSrJump === id)
    if (!target || !item) return
    event.preventDefault()
    current(target.id)
    if (link.hasAttribute('data-dw-sr-up')) {
      item.focus()
      return
    }
    const resume = link.hasAttribute('data-dw-sr-resume') && saved.get(target.id)
    if (resume) {
      const matches = Array.from(target.querySelectorAll<HTMLElement>('a,button,input,select,textarea,[tabindex]'))
        .filter(el => !el.closest('[data-dw-sr-ui]') && signature(el) === resume.identity)
      if (matches.length === 1 && !matches[0].matches(':disabled,[aria-disabled=true]') && matches[0].getClientRects().length) {
        matches[0].focus()
        if (document.activeElement === matches[0]) return
      }
      saved.delete(target.id)
      const hint = link.querySelector<HTMLElement>('[data-dw-sr-context]')
      if (hint) hint.textContent = ''
    }
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'start',behavior:'instant'})
  }
  function key(event: KeyboardEvent) {
    if (event.defaultPrevented || !(event.target instanceof HTMLElement)) return
    const panel = within(event.target)
    if (event.key === 'Escape' && panel === event.target) {
      const item = choices.find(a => a.dataset.dwSrJump === panel?.id)
      if (item) { event.preventDefault(); item.focus() }
    }
    const ix = choices.findIndex(a => a === event.target)
    if (ix < 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const end = choices.length - 1
    const move: Record<string,number> = {Home:0,End:end,ArrowLeft:ix ? ix-1 : end,ArrowRight:ix===end ? 0 : ix+1}
    if (Object.hasOwn(move,event.key)) {
      event.preventDefault()
      choices[move[event.key]].focus()
    }
  }
  root.addEventListener('focusin',focus)
  root.addEventListener('click',click)
  root.addEventListener('keydown',key)
  return () => {
    root.removeEventListener('focusin',focus)
    root.removeEventListener('click',click)
    root.removeEventListener('keydown',key)
    saved.clear()
  }
}`
function stylesheet(t,variant,repair){
  const split=variant.pattern==='split',guided=variant.pattern==='sequence'
  const gap=repair===1?22:t.shape.density==='compact'?12:16
  const target=repair===1?52:t.shape.minTarget
  const scope='[data-dw-sr-root="'+t.id+'"]'
  const list=[
    '&{display:block;min-width:0;max-width:100%;container:dw-sr / inline-size;isolation:isolate;margin-block-end:'+t.endSpace+'px;--dw-gap:'+gap+'px;--dw-line:color-mix(in srgb,currentColor 24%,transparent);--dw-soft:rgba(116,130,137,.09)}',
    '& [data-dw-sr-flow],& [data-dw-sr-body]{display:grid;align-items:start;grid-template-columns:minmax(0,1fr);gap:var(--dw-gap);min-width:0}',
    '& [data-dw-sr-panel]{position:relative;box-sizing:border-box;min-width:0;max-width:100%;scroll-margin-block:20px;overflow-wrap:anywhere}',
    '& [data-dw-sr-ui]{position:static;display:flex;align-items:stretch;justify-content:flex-start;flex-wrap:wrap;gap:10px;box-sizing:border-box;min-width:0;width:100%;max-width:100%;height:auto;margin:0;padding:0;color:inherit;background:none;border:0;font:inherit;letter-spacing:normal;line-height:1.45}',
    '& [data-dw-sr-menu]{padding-block:12px;border-block:1px solid var(--dw-line);margin-block:4px}',
    '& [data-dw-sr-ui] a[data-dw-sr-jump]{position:static;display:inline-flex;align-items:center;justify-content:flex-start;gap:9px;min-height:'+target+'px;height:auto;width:auto;min-width:44px;max-width:100%;box-sizing:border-box;line-height:1.45;text-align:start;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.25em;border:1px solid transparent;border-radius:6px;color:inherit;background:transparent;box-shadow:none;margin:0;padding:8px 12px;white-space:normal;overflow-wrap:anywhere;font:inherit;font-size:max(.95rem,15px);cursor:pointer}',
    '& [data-dw-sr-ui] a[data-dw-sr-resume]{flex-wrap:wrap;gap:2px 6px}',
    '& [data-dw-sr-context]{font-variant-numeric:tabular-nums;font-weight:600;max-width:100%}',
    '& [data-dw-sr-context]:empty{display:none}',
    '& [data-dw-sr-ui] a[data-dw-sr-jump]:hover{background-color:var(--dw-soft);border-color:var(--dw-line)}',
    '& [data-dw-sr-ui] a[data-dw-sr-jump][aria-current=location]{font-weight:700;border-color:currentColor;background-color:var(--dw-soft);text-decoration:none}',
    '& [data-dw-sr-ui] [data-dw-sr-number]{font:600 .8125rem/1.35 ui-monospace,monospace;font-variant-numeric:tabular-nums}',
    '& [data-dw-sr-panel]:focus,& [data-dw-sr-ui] a[data-dw-sr-jump]:focus-visible{outline:3px solid currentColor;outline-offset:3px}',
    '& [data-dw-sr-tools]{margin-block:10px 0;justify-content:flex-end;border-top:1px solid var(--dw-line);padding-top:8px}',
    '& [data-dw-sr-tools] a[data-dw-sr-jump]{font-size:max(.9rem,14px);padding-inline:10px}',
    '@container dw-sr (max-width:36rem){& [data-dw-sr-menu]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr))}& [data-dw-sr-ui] a[data-dw-sr-jump]{padding:8px;gap:6px}}'
  ]
  if(split){
    const right=t.shape.side==='right'
    list.push('@container dw-sr (min-width:'+(repair===2?70:51)+'rem){'+
      '& [data-dw-sr-flow]{grid-template-columns:'+(right?'minmax(0,1fr) minmax(10rem,22%)':'minmax(10rem,22%) minmax(0,1fr)')+'}'+
      '& [data-dw-sr-menu]{flex-direction:column;grid-area:1 / '+(right?'2':'1')+';border:0;padding:0 0 12px;margin:0}'+
      '& [data-dw-sr-body]{grid-area:1 / '+(right?'1':'2')+'}}')
    if(repair!==2)list.push('@container dw-sr (min-width:62rem){'+
      '& [data-dw-sr-body]{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}'+
      '& [data-dw-sr-panel]:not([data-dw-sr-pair]){grid-column:1/-1}}')
  }
  if(guided)list.push('& [data-dw-sr-panel]{padding-inline-start:clamp(10px,2cqi,24px);border-inline-start:3px solid var(--dw-line)}',
    '& [data-dw-sr-panel][data-dw-sr-active]{border-inline-start-color:currentColor}',
    '& [data-dw-sr-menu] a[data-dw-sr-jump]{flex:1 1 9rem}')
  if(repair===2)list.push('& [data-dw-sr-ui]{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}')
  if(repair===3)list.push('& [data-dw-sr-ui]{color:CanvasText;background:Canvas;padding:10px;gap:16px}',
    ':is(main,[role=main]):has(> &) > p,& [data-dw-sr-panel] p:not([class],[role],[style]){color:inherit}')
  list.push('@media print{& [data-dw-sr-ui]{display:none!important}& [data-dw-sr-flow],& [data-dw-sr-body]{display:block}}')
  return list.map(s=>s.replaceAll('&',scope)).join('\n')
}

const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const copy={
  en:{label:'On this page',compare:'Workspace',read:'On this page',resume:'Task navigation',up:'Index',next:'Next',last:'Back',resumeLink:'Return to '},
  zh:{label:'頁內導覽',compare:'工作區導覽',read:'閱讀導覽',resume:'任務導覽',up:'回到目錄',next:'下一項',last:'上一項',resumeLink:'返回'}
}
function markup(t,v,source){
  const jsx=t.kind==='jsx',word=copy[t.locale]
  const rootId='dw-sr-'+t.id
  const target=id=>rootId+'-'+id
  const group=id=>t.groups.find(g=>g.id===id)
  const jump=(id,body,attr='')=>{
    const dest=(attr.includes('data-dw-sr-up')?target(id)+'-jump':target(id))
    const context=attr.includes('data-dw-sr-resume')?'<span data-dw-sr-context=""></span>':''
    return '<a data-dw-sr-jump="'+target(id)+'" href="#'+dest+'" aria-controls="'+dest+'"'+attr+'>'+body+context+'</a>'
  }
  const menu='<nav data-dw-sr-ui="" data-dw-sr-menu="" aria-label="'+word[t.intent]+'">'+v.menu.map((id,i)=>
    jump(id,'<span data-dw-sr-number="" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><span>'+
      esc(group(id).label)+'</span>',' id="'+target(id)+'-jump"'+(id===v.focus?' aria-current="location"':''))).join('')+'</nav>'
  const blocks=v.order.map((id,i)=>{
    const g=group(id)
    const body=source.slice(g.start,g.end)
    ensure(sha(body)===g.hash,'Original group changed')
    const tools=[]
    const pair=id===v.focus||id===v.follow
    if(v.pattern==='split'&&pair){
      if(id===v.focus)tools.push(jump(v.follow,esc(group(v.follow).label)+' →'))
      else tools.push(jump(v.focus,'← '+word.resumeLink+esc(group(v.focus).label),' data-dw-sr-resume=""'))
    }
    if(v.pattern==='sequence'){
      if(i>0)tools.push(jump(v.order[i-1],'← '+word.last+' · '+esc(group(v.order[i-1]).label),' data-dw-sr-resume=""'))
      if(i<v.order.length-1)tools.push(jump(v.order[i+1],word.next+' · '+esc(group(v.order[i+1]).label)+' →'))
    }
    if(!tools.length||v.pattern==='outline')tools.push(jump(id,word.up+' ↑',' data-dw-sr-up="" aria-label="'+word.up+' · '+esc(g.label)+'"'))
    const start='<div data-dw-sr-panel="'+id+'" id="'+target(id)+'" role="group" aria-label="'+esc(g.label)+'" '+
      (jsx?'tabIndex={-1}':'tabindex="-1"')+(pair?' data-dw-sr-pair=""':'')+'>'
    return start+body+'<div data-dw-sr-ui="" data-dw-sr-tools="">'+tools.join('')+'</div></div>'
  })
  return {rootId,menu,body:'<div data-dw-sr-body="">'+blocks.join('\n')+'</div>'}
}
function erase(ts,input){
  return ts.transpileModule(input,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
}
export function composeFrame(ts,source,t,v,repair=0){
  const {main}=t
  ensure(sha(source)===t.hash&&sha(source.slice(main.start,main.end))===main.hash,'Candidate source precondition')
  const {rootId,menu,body}=markup(t,v,source)
  const css=stylesheet(t,v,repair)
  const fields=Object.values(t.links.find(l=>l.need===v.shape.operation)?.fields||{}).filter(f=>/^data-[a-z][a-z0-9_-]*$/.test(f))
  const open='<div id="'+rootId+'" data-dw-sr-root="'+t.id+'" data-dw-sr-mode="'+v.pattern+'" data-dw-sr-fields="'+fields.join(' ')+'"'
  const children=new Map()
  const node=(key,s)=>children.set(t.add[key],Buffer.from(s.trimEnd()+'\n'))
  let frame,imports
  const flow='<div data-dw-sr-flow="">'
  if(t.kind==='html'){
    node(0,css)
    node(1,'(() => {\n'+erase(ts,mount)+'\nconst root = document.getElementById("'+rootId+'")\nif (root) mountWorkspace(root)\n})()')
    frame='<link rel="stylesheet" href="./'+posix.basename(t.add[0])+'">\n'+open+'>'+flow+menu+body+'</div></div>\n'+
      '<script defer src="./'+posix.basename(t.add[1])+'"></script>'
  }else{
    const typed=t.file.endsWith('.tsx')
    const ast=ts.createSourceFile('source.'+(typed?'tsx':'jsx'),source,ts.ScriptTarget.Latest,true)
    let index=source.charCodeAt(0)===0xfeff?1:0
    for(const s of ast.statements){
      if(!ts.isImportDeclaration(s)&&!(ts.isExpressionStatement(s)&&ts.isStringLiteral(s.expression)))break
      index=s.end
    }
    ensure(!source.startsWith('#!')&&index<main.start,'Unsafe module prologue')
    imports={index,text:'\nimport DwSrWorkspace from "./'+posix.basename(t.add[0]).split('.')[0]+'"\n'}
    node(0,'import * as React from "react"\n\n'+(typed?mount:erase(ts,mount))+'\n\n'+
      'export default function DwSrWorkspace({children}'+(typed?': {children: React.ReactNode}':'')+') {\n'+
      '  const root = React.useRef'+(typed?'<HTMLDivElement>':'')+'(null)\n'+
      '  React.useEffect(() => { if (root.current) return mountWorkspace(root.current) }, [])\n'+
      '  return '+open+' ref={root}><style>{'+JSON.stringify(css)+'}</style>\n'+
      '    '+flow+menu+'{children}</div>\n  </div>\n}')
    frame='<DwSrWorkspace>'+body+'</DwSrWorkspace>'
  }
  const from=t.groups[0].start,to=t.groups.at(-1).end
  ensure(from>=main.openEnd&&to<=main.closeStart,'Edit escaped the main element')
  let result=source.slice(0,from)+frame+source.slice(to)
  if(imports)result=result.slice(0,imports.index)+imports.text+result.slice(imports.index)
  return {code:Buffer.from(result),children,edits:[
    {op:'group',from,to,input:sha(source.slice(from,to)),output:sha(frame)},
    ...imports?[{op:'import',from:imports.index,to:imports.index,input:sha(''),output:sha(imports.text)}]:[]
  ]}
}
