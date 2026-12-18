// Collect a small literal subset from authored sources. Never evaluate CSS,
// insert it as markup, load resources or treat it as a computed style.
import {posix} from 'node:path'
import {ensure,text} from './spec-model.mjs'

const property=/^(?:color|background(?:-color)?|accent-color|font(?:-size|-family|-weight|-style)?|letter-spacing|line-height|border(?:-(?:radius|color|width|style))?|outline(?:-offset|-color|-width)?|(?:min-|max-)?(?:height|width|inline-size|block-size)|margin(?:-(?:block|inline|top|left|right|bottom))?|padding(?:-(?:block|inline|top|left|right|bottom))?|(?:row-|column-)?gap|opacity|display|flex-direction|grid-template-columns|box-sizing|align-items|justify-content|box-shadow|text-align|transition|animation|cursor|position|--[a-z][\w-]{0,32})$/i
const unit=/^(?:-?(?:\d{1,5}(?:\.\d{1,5})?|\.\d{1,5})(?:px|rem|em|ch|vw|vh|vmin|vmax|dvh|%|fr|ms|s|deg)?|#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|auto|none|inherit|currentcolor|transparent|black|white|red|blue|green|solid|dashed|dotted|normal|bold|italic|system-ui|sans-serif|serif|monospace|arial|helvetica|inter|roboto|georgia|verdana|ui-sans-serif|ui-monospace|block|inline|inline-block|inline-flex|flex|grid|column|row|center|space-between|flex-start|flex-end|start|end|stretch|border-box|content-box|pointer|default|grab|grabbing|not-allowed|fixed|absolute|relative|static|sticky)$/i
const selector=/^[a-zA-Z#.*:][\w#.*:, +~-]{0,78}$/
function literal(value){
  if(!value||value.length>112)return false
  const flat=value.replace(/\s*!important$/i,'').replace(/(?:rgb|hsl)a?\(\s*[\d.%/ ,+-]{3,52}\)/gi,' 0 ')
    .replace(/var\(--[a-zA-Z][\w-]{0,32}\)/g,' 0 ')
  return flat.split(/[\s,/]+/).filter(Boolean).every(t=>unit.test(t))&&/[a-z0-9]/i.test(value)
}
const blank=s=>s.replace(/[^\n]/g,' ')
const cleaned=html=>html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,blank)
const lineNo=(s,offset)=>s.slice(0,offset).split('\n').length

export function styleEvidence(body,file,privateText){
  const sheet=/\.css$/i.test(file)
  if(!sheet&&!/\.(?:html?|vue|svelte)$/i.test(file))return {}
  const source=(sheet?body:cleaned(body)).replace(/\r\n?/g,'\n')
  const rows=[],sheets=[]
  let size=0,manual=false,count=0
  function add(label,part,offset){
    if(!selector.test(label)||privateText(label)){manual=true;return}
    const values=[]
    for(const declaration of part.split(';')){
      const sep=declaration.indexOf(':')
      if(sep<1)continue
      const name=declaration.slice(0,sep).trim()
      if(!property.test(name))continue
      const value=declaration.slice(sep+1).trim().replace(/\s+/g,' ')
      if(!literal(value)||privateText(value)||privateText(name)){manual=true;continue}
      values.push(name+': '+value)
    }
    if(!values.length)return
    const description=label+' { '+values.join('; ')+' }'
    if((size+=description.length)>2350||rows.length>=32){manual=true;return}
    rows.push({line:lineNo(source,offset),description})
  }
  function rules(raw,start){
    const css=raw.replace(/\/\*[\s\S]*?\*\//g,blank)
    // Conditional rules, CSS strings and nested selectors need a human reading.
    // Preserve basic siblings but never flatten a media query into a global rule.
    let open=0,head=0,depth=0,nested=false
    for(let i=0;i<css.length;i++){
      const ch=css[i]
      if(ch==='\\'||ch==='"'||ch==="'"){
        if(!depth){manual=true;return}
        nested=true
        if(ch==='\\'){i++;continue}
        while(++i<css.length&&css[i]!==ch)if(css[i]==='\\')i++
        continue
      }
      if(ch==='{'&&depth++===0){open=i;nested=false}
      else if(ch==='{')nested=true
      else if(ch==='}'&&depth){
        if(--depth)continue
        const label=css.slice(head,open).trim().replace(/\s+/g,' ')
        if(nested||label.startsWith('@'))manual=true
        else add(label,css.slice(open+1,i),start+open)
        head=i+1
      }
    }
    if(depth||css.slice(head).trim())manual=true
  }
  if(sheet)rules(source,0)
  else{
    for(const tag of source.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi)){
      if(++count>32||/\bmedia\b/i.test(tag[1])){manual=true;continue}
      rules(tag[2],tag.index+tag[0].indexOf('>')+1)
    }
    for(const tag of source.matchAll(/<([a-z][\w-]*)\b[^<>]{0,1600}>/gi)){
      if(/^link$/i.test(tag[1])&&/\brel\s*=\s*["']stylesheet["']/i.test(tag[0])){
        const href=tag[0].match(/\bhref\s*=\s*["']([\w./-]{1,160}\.css)["']/i)?.[1]
        if(href&&sheets.length<24&&!href.startsWith('/')&&!privateText(href)){
          const local=posix.join(posix.dirname(file),href)
          if(!local.startsWith('../'))sheets.push(local)
        }
      }
      const inline=tag[0].match(/\sstyle\s*=\s*(["'])(.*?)\1/i)
      if(inline&&tag[1].toLowerCase()!=='style')add(tag[1]+' inline',inline[2],tag.index)
    }
  }
  return {...(rows.length||manual?{style:{rows,manual}}:{}),...(sheets.length?{sheets:[...new Set(sheets)]}:{})}
}

// Derive screen ownership from requirements and their source references. For
// separate sheets, follow only an exact relative link already in the inventory.
export function attachStyles(scope,facts,doc){
  const trace=[]
  if(!doc.screens.length)return trace
  const attached=new Map(),screens=new Map(doc.screens.map(x=>[x.id,x]))
  const root=scope.entry?.split(/[?#]/)[0]
  const byName=new Map(scope.files.map(f=>[f.source,f]))
  function assign(name,id){
    if(!attached.has(name))attached.set(name,new Set())
    attached.get(name).add(id)
  }
  for(const f of facts){
    if(f.type!=='current')continue
    for(const r of doc.rules){
      if(r.screen&&r.facts.includes(f.id))assign(f.source,r.screen)
    }
  }
  if(doc.screens.length===1&&root&&/\.html?$/i.test(root))assign(root,doc.screens[0].id)
  for(const [name,ids] of attached){
    for(const sheet of byName.get(name)?.sheets||[])for(const id of ids)assign(sheet,id)
  }
  for(const row of scope.files){
    if(!row.style||!attached.has(row.source))continue
    for(const id of attached.get(row.source)){
      const screen=screens.get(id)
      ensure(screen,'Unknown visual reference screen')
      text(screen.detail,id+'.detail')
      const notes=facts.filter(f=>f.type==='current'&&f.source===row.source&&f.visual&&
        doc.rules.some(r=>r.screen===id&&r.facts.includes(f.id)))
      const lines=row.style.rows.map(r=>r.description)
      const prefix='來源中的靜態 CSS 宣告（未計算套用順序）'
      const literal=lines.length?prefix+'\n'+lines.join('\n'):''
      const manual=notes.map(f=>'另核對 '+f.id+' · '+f.visual).join('\n')
      let addition=[literal,manual].filter(Boolean).join('\n')
      if(addition&&screen.detail.length+addition.length+2>4000)addition=manual
      if(addition&&screen.detail.length+addition.length+2>4000)addition=''
      if(addition&&!screen.detail.includes(addition))screen.detail+='\n\n'+addition
      trace.push({source:row.source,screen:id,lines:row.style.rows.map(s=>s.line),
        facts:notes.map(f=>f.id),literal:literal&&addition.includes(literal)?lines.length:0,
        covered:!!addition&&(!row.style.manual||!!manual)})
    }
  }
  return trace
}
