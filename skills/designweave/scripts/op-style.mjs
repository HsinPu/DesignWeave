import {digest,ensure,json} from './spec-model.mjs'
import {writeNew} from './spec-io.mjs'
import {stateDigest,verifyStates} from './op-states.mjs'
import {dispose} from './auto-build.mjs'
import {collect,discover,openOptimization} from './op-scope.mjs'
import {routeOptimization} from './op-intent.mjs'

const names={
  gap:/\bgaps?\b|spacing|separation|間距|淨距|間隔/i,
  'min-height':/min(?:imum)?[- ]?height|button height|target height|最小高度|按鈕高度|點擊高度/i,
  'min-width':/min(?:imum)?[- ]?width|button width|target width|最小寬度|按鈕寬度/i,
  'font-size':/font[- ]?size|字級|字體大小/i,'line-height':/line[- ]?height|行高/i,
  'outline-width':/outline(?:[- ]?width)?|focus ring|focus indicator|焦點框|焦點外框/i,padding:/padding|內距/i,
  'text-align':/text-align|align(?:ment|ed)?|對齊|靠右|靠左/i,
  'overflow-wrap':/overflow-wrap|斷行/i,'flex-wrap':/flex-wrap|容器換行/i,'white-space':/white-space/i,
  color:/\b(?:text |foreground |label )colou?r\b|文字顏色|字色|(?:^|\s)color\s*:/i
}
const cssName=k=>k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())
export const properties=k=>k==='gap'?['columnGap','rowGap']:[cssName(k)]
const unique=values=>[...new Set(values)]
const groupKey=(file,selector,property)=>digest({file,selector,property}).slice(0,16)
const normalize=value=>value.trim().toLowerCase().replace(/\s+/g,' ')
// Never borrow another component's value from a different clause, or
// promote a viewport or theme-specific exception into a global declaration.
function declaration(text,selector,property){
  const ids=s=>unique((s.match(/(?:^|[\s(（：:,，；;。])[.#][A-Za-z][\w-]*/g)||[])
    .map(v=>v.replace(/^[^.#]+/,'')).filter(v=>!/^#[a-f0-9]{6}$/i.test(v)||selector===v))
  // The declaration affects the last compound selector. An ancestor or a
  // preceding sibling can restrict the match, but it is not the owner.
  const owner=selector.replace(/:focus(?:-visible)?$/,'').split(/[\s>+~,]+/).at(-1)
  const matches=v=>v===owner
  const all=ids(text)
  if(all.length&&!all.some(matches))return
  const parts=text.split(/[,，;；。]|\.(?=\s)/).filter(line=>names[property].test(line))
  const scoped=parts.filter(line=>ids(line).some(matches))
  if(all.length&&!scoped.length&&parts.every(line=>ids(line).length))return
  // A negative example, past value or exception cannot supply an
  // unconditional target. Withhold inference as well when intent is unclear.
  if(/\b(?:not|never|avoid|don't|cannot|was|were|formerly|previously|old|except|unless|only if|below|above|between)\b|禁止|不得|不可|不應|不能|不要|不使用|不採用|舊版|舊值|原本|例外|除外|除非|僅限|低於|高於|以下|以上/i.test(text))return false
  const candidates=all.length>1?scoped:parts
  if(candidates.length!==1||ids(candidates[0]).some(v=>!matches(v))||
    /@media|@container|(?:^|[\s(])(mobile|desktop|tablet|breakpoints?|dark mode|light mode|dark theme|light theme|landscape|portrait|print only|rtl)\b|行動版|手機版?|桌面版?|平板|斷點|深色|淺色|暗色|列印版/i.test(text))return false
  const line=candidates[0]
  // Keep owner information for the role filters even if the numeric clause is separate.
  return {line,ids:scoped.length?ids(line):all}
}
function localValues(notes,selector,property,role,row){
  const hits=[]
  for(const {path,text} of notes){
    if(!path.endsWith('DESIGN.md'))continue
    const lines=text.split(/\r?\n/)
    for(const [i,raw] of lines.entries()){
      const body=raw.replace(/[\x60*]/g,'')
      if(body.length>500||!names[property]?.test(body))continue
      const rule=declaration(body,selector,property)
      const ambiguous=()=>hits.push({source:path+'#L'+(i+1),ambiguous:true})
      if(rule===false){ambiguous();continue}
      if(!rule)continue
      const {line,ids}=rule
      if(!ids.length&&role==='other'&&!line.includes(selector)&&!selector.split(/[.#]/).filter(v=>v.length>2).some(v=>line.toLowerCase().includes(v.toLowerCase())))continue
      if(!ids.length&&role!=='actions'&&/按鈕|button|action|toolbar/i.test(line))continue
      if(!ids.length&&role!=='number'&&/amount|number|金額|數字/i.test(line))continue
      if(/do not|don't|never|avoid|禁止|不要|不可|不得|維持原樣|舊值|原本/i.test(line))continue
      let values=[]
      if(property==='text-align'){
        values=line.match(/\b(?:right|left|center|end|start)\b/g)||[]
        if(/靠右|右對齊/.test(line))values.push('right')
        if(/靠左|左對齊/.test(line))values.push('left')
      }else if(property==='color')values=line.match(/#[a-f0-9]{6}\b/ig)||[]
      else if(['white-space','overflow-wrap','flex-wrap'].includes(property))values=line.match(/\b(?:normal|anywhere|break-word|wrap)\b/g)||[]
      else{
        values=line.match(/(?<![\w.-])\d+(?:\.\d+)?\s*px\b/ig)||[]
        if(property==='line-height'&&!values.length)values=line.match(/\b1\.[0-9]{1,2}\b/g)||[]
      }
      if(!values.length){
        const vars=unique(line.match(/--[A-Za-z][\w-]*/g)||[])
        if(vars.length===1){
          const valuesForRole=unique(row.observations.map(o=>o.tokens?.[vars[0]]))
          if(valuesForRole.length===1&&/^(?:\d+(?:\.\d+)?px|#[a-fA-F0-9]{6})$/.test(valuesForRole[0]))
            hits.push({source:path+'#L'+(i+1),token:vars[0],value:normalize(valuesForRole[0])})
        }
      }
      if(values.length>1)ambiguous()
      if(values.length===1)hits.push({source:path+'#L'+(i+1),value:normalize(values[0]).replace(' px','px')})
    }
  }
  return hits
}
function roleOf(node,frame){
  if(node.interactive||frame.controls.some(c=>c.group===node.key))return 'actions'
  if(/^(?:td|dd|span|output|strong)$/.test(node.tag)&&/^[+−-]?\s*[$€£¥]?\s*[\d,.]+(?:\s*元)?$/.test(node.direct))return 'number'
  if(node.tag==='label'||node.tag==='small')return 'label'
  return 'other'
}
// Resolve only a single, literal focus reset that follows a complete rule in the same sheet.
// Keep ambiguous cascade paths ineligible, including conditional and partially matching rules.
function resolvedSheets(frame){
  const ignored=new Set(),recovered=new Map()
  for(const sheet of frame.sheets){
    if(!sheet.focus||sheet.condition||sheet.ring?.value!=='none'||sheet.ring.priority)continue
    const pair=frame.sheets.filter(s=>s.focus&&s.selector===sheet.selector)
    const [base,reset]=pair
    if(pair.length!==2||reset!==sheet||base.index!==reset.index||base.condition||base.ring?.priority||
      base.ring?.style!=='solid'||!/^rgb\(\d+, \d+, \d+\)$/.test(base.ring.color)||!(/^[1-5]px$/.test(base.ring.width))||
      digest(base.matches)!==digest(reset.matches)||!reset.matches.every(k=>frame.focus?.[k]?.style.outlineStyle==='none'))continue
    ignored.add(base)
    recovered.set(reset,{...sheet,restoreRing:{color:base.ring.color,width:base.ring.width},
      declarations:{'outline-width':'none'}})
  }
  return frame.sheets.filter(s=>!ignored.has(s)).map(s=>recovered.get(s)||s)
}
const canonical=value=>/^#[a-f0-9]{6}$/i.test(value)?'rgb('+value.slice(1).match(/../g).map(c=>parseInt(c,16)).join(', ')+')':value

// Only an unconditional second declaration on the same selector can be a reset.
// The site guide and the source parser must independently confirm the earlier value.
function localReset(g){
  const rows=unique(g.values)
  if(rows.length!==2||g.condition||g.focus||!g.file.endsWith('.css')||
    !['gap','color','white-space','overflow-wrap','flex-wrap','line-height','font-size'].includes(g.property))return
  const [prior,active]=rows
  const order=new Map()
  for(const [i,o] of g.observations.entries()){
    const key=o.point+'|'+o.key
    if(!order.has(key))order.set(key,[])
    order.get(key).push(g.values[i])
    if(g.property==='line-height'&&/^(?:\d+|\d*\.\d+)$/.test(active)){
      if(!Number.isFinite(o.fontPx)||!o.computed.every(v=>/px$/.test(v)&&Math.abs(parseFloat(v)-o.fontPx*Number(active))<0.01))return
    }else if(!o.computed.every(v=>v===active))return
  }
  if(![...order.values()].every(v=>v.length===2&&v[0]===prior&&v[1]===active))return
  return {restoreValue:prior,values:[active],observations:g.observations.filter((o,i)=>g.values[i]===active)}
}
function styleRows(ctx,frames){
  const groups=new Map()
  for(const f of frames){
    const nodes=new Map(f.nodes.map(n=>[n.key,n]))
    for(const sheet of resolvedSheets(f)){
      const file=f.sources[sheet.index]||f.point.route.split('#')[0]
      if(!ctx.tree.editable.includes(file))continue
      for(const [property,value] of Object.entries(sheet.declarations)){
        if(!names[property]||!value)continue
        const id=groupKey(file,sheet.selector,property)
        const g=groups.get(id)??{id,file,selector:sheet.selector,property,values:[],roles:[],condition:sheet.condition,...sheet.focus?{focus:true}:{},observations:[]}
        if(sheet.condition)g.condition=sheet.condition
        if(sheet.restoreRing){
          if(g.observations.length&&digest(g.restoreRing||null)!==digest(sheet.restoreRing))g.condition='inconsistent-focus'
          g.restoreRing=sheet.restoreRing
        }else if(g.restoreRing)g.condition='inconsistent-focus'
        for(const key of sheet.matches){
          const node=nodes.get(key)
          if(!node?.visible)continue
          const role=roleOf(node,f)
          g.roles.push(role)
          g.values.push(normalize(value))
          g.observations.push({point:f.point.id,key,role,tag:node.tag,theme:f.point.theme,...node.tokens?{tokens:node.tokens}:{},
            ...property==='line-height'?{fontPx:parseFloat(node.style.fontSize)}:{},
            computed:properties(property).map(k=>sheet.restoreRing?'none':sheet.focus?f.focus?.[key]?.style[k]:node.style[k]),size:f.point.size})
        }
        if(g.observations.length)groups.set(id,g)
      }
    }
  }
  return [...groups.values()].map(g=>({...g,roles:unique(g.roles),values:unique(g.values),...localReset(g)}))
}
// A peer majority is not permission to override a local design restriction.
function restrictions(notes,row){
  const {selector,property}=row,locked=[]
  const components=selector.replace(/:focus(?:-visible)?$/,'').match(/[.#][A-Za-z][\w-]*/g)||[]
  for(const {path,text} of notes){
    for(const [i,raw] of text.split(/\r?\n/).entries()){
      const line=raw.replace(/[\x60*]/g,'')
      if(line.length>500||!/(?:do not|don't|never|cannot|must not)\s+(?:edit|alter|change|adjust|modify|touch|override|replace)|\b(?:locked|immutable|frozen|unchanged|read-only)\b|禁止|不可(?:變|改|調|動)|不(?:得|要|能)(?:變|改|調|動)|維持原樣|鎖定|唯讀/i.test(line))continue
      const global=/(?:all (?:styles?|css)|all files|entire (?:design|stylesheet)|所有樣式|全(?:部|站)樣式|所有檔案)/i.test(line)
      const palette=property==='color'&&/\b(?:palette|colou?rs?)\b|配色|色票|色彩|顏色/i.test(line)&&
        !/(?:brand|logo|accent|warning|alert|品牌|商標|警告)/i.test(line)
      const ids=(line.match(/[.#][A-Za-z][\w-]*/g)||[]).filter(s=>!/^#[a-f0-9]{6}$/i.test(s))
      const same=ids.some(id=>components.includes(id))
      const propertySpecific=Object.keys(names).filter(name=>names[name].test(line))
      if(!global&&ids.length&&!same)continue
      if(global||palette||same&&!propertySpecific.length||propertySpecific.includes(property))
        locked.push({source:path+'#L'+(i+1)})
    }
  }
  return locked
}
function inferred(g,rows){
  // Count independently styled components, never widths, repeated data rows or modes as votes.
  if(!['text-align','gap','line-height','padding'].includes(g.property)||g.roles.length!==1||g.roles[0]==='other')return []
  const shape=x=>digest(unique(x.observations.map(o=>o.tag+'|'+o.theme)).sort())
  const peers=rows.filter(p=>p.id!==g.id&&p.property===g.property&&!p.condition&&p.roles.length===1&&p.roles[0]===g.roles[0]&&
    p.values.length===1&&shape(p)===shape(g)&&p.observations.every(o=>o.computed.every(v=>v===p.values[0])))
  const distinct=unique(peers.map(p=>p.selector))
  if(distinct.length<2||unique(peers.map(p=>p.values[0])).length!==1)return []
  // Multiple selectors or nested CSS files styling the same observation are one source of evidence.
  const votes=new Map()
  for(const row of [g,...peers])for(const o of row.observations){
    const id=o.point+'|'+o.key
    if(votes.has(id)&&votes.get(id)!==row.id)return []
    votes.set(id,row.id)
  }
  if(g.property==='text-align'&&g.roles[0]!=='number')return []
  if(!g.observations.every(o=>peers.filter(p=>p.observations.some(t=>t.theme===o.theme&&t.size[0]===o.size[0])).length>=2))return []
  return peers.map(p=>({source:p.file+' '+p.selector,value:p.values[0]}))
}
export function styleGuide(ctx,frames=ctx.frames){
  const rows=styleRows(ctx,frames),targets=[],conflicts=[],standards=[]
  for(const row of rows){
    if(row.roles.length!==1||row.values.length!==1||row.condition)continue
    const explicit=localValues(ctx.rules.notes,row.selector,row.property,row.roles[0],row)
    const evidence=explicit.length?explicit:inferred(row,rows)
    const values=unique(evidence.map(h=>h.value))
    if(!evidence.length)continue
    if(evidence.some(h=>h.ambiguous)||values.length>1){
      const locked=restrictions(ctx.rules.notes,row)
      conflicts.push({id:row.id,selector:row.selector,property:row.property,evidence,...locked.length?{locked}:{}})
      continue
    }
    const [goal]=values
    if(row.restoreValue&&(!explicit.length||row.restoreValue!==canonical(goal))||
      row.restoreRing&&(!explicit.length||row.restoreRing.width!==goal)){
      conflicts.push({id:row.id,selector:row.selector,property:row.property,evidence})
      continue
    }
    if(explicit.length)standards.push({selector:row.selector,property:row.property,goal})
    if(canonical(goal)===row.values[0]||row.observations.every(o=>o.computed.every(v=>v===canonical(goal))))continue
    if(/^min-/.test(row.property)&&row.observations.every(o=>parseFloat(o.computed[0])>=parseFloat(goal)))continue
    const locked=restrictions(ctx.rules.notes,row)
    if(locked.length){
      conflicts.push({id:row.id,selector:row.selector,property:row.property,evidence,locked})
      continue
    }
    targets.push({...row,goal,basis:explicit.length?'site-rule':'peer-agreement',evidence})
  }
  const identity=frames.map(f=>[f.point.id,digest([f.nodes,f.controls,f.headings,f.roles,f.overflow,f.gaps,f.surface||null,f.anchor||null,f.offset||null,stateDigest(f)])])
  const basis={schemaVersion:1,source:ctx.tree.id,identity,targets,conflicts,standards,observed:rows.length}
  return {...basis,id:digest(basis)}
}

// Compare against the original run, not just the preceding repair.
export function protectStyle(before,after,targets=[]){
  const violations=[]
  const issue=(point,key,reason)=>violations.push({point,key,reason})
  if(!before.length||after.length!==before.length)issue('all','site','missing-points')
  for(const [i,frame] of before.entries()){
    const result=after[i],point=frame.point.id
    if(!result||digest(result.point)!==digest(frame.point)){issue(point,'page','wrong-point');continue}
    if(digest([frame.anchor||null,frame.offset||null])!==digest([result.anchor||null,result.offset||null]))
      issue(point,'page','fragment-location')
    if(digest(frame.surface||null)!==digest(result.surface||null))issue(point,'page','document-appearance')
    if(digest(frame.controls)!==digest(result.controls)||digest(frame.headings)!==digest(result.headings)||
      digest(frame.roles)!==digest(result.roles)||digest(frame.hiddenActions)!==digest(result.hiddenActions))issue(point,'page','control-or-role')
    if(result.gaps.length||result.overflow&&!frame.overflow)issue(point,'page','unverified-or-overflow')
    if(result.nodes.length!==frame.nodes.length)issue(point,'page','structure')
    verifyStates(frame,result,targets,issue)
    const editable=new Map()
    for(const t of targets)for(const obs of t.observations.filter(o=>o.point===point)){
      const keys=editable.get(obs.key)||new Set()
      if(!t.focus)for(const k of properties(t.property))keys.add(k)
      editable.set(obs.key,keys)
    }
    const parents=new Map(frame.nodes.map(node=>[node.key,node.group]))
    const region=new Set(editable.keys())
    for(const n of frame.nodes)if(region.has(n.group))region.add(n.key)
    const containers=new Set()
    for(const key of editable.keys()){
      let p=parents.get(key)
      for(let n=0;p&&n<parents.size;n++){containers.add(p);p=parents.get(p)}
    }
    for(const [j,a] of frame.nodes.entries()){
      const b=result.nodes[j]
      const fixed=({style,bounds,scroll,...rest})=>rest
      if(!b||digest(fixed(a))!==digest(fixed(b))){issue(point,a.key,'content-or-identity');continue}
      for(const k of Object.keys(a.style)){
        if(a.style[k]===b.style[k]||editable.get(a.key)?.has(k))continue
        // A zero-width line break has no independent text. Its computed line height
        // may follow the exact authorized parent, never an unrelated descendant.
        if(k==='lineHeight'&&a.tag==='br'&&!a.interactive&&!a.direct&&!a.bounds[2]&&!b.bounds[2]&&
          editable.get(a.group)?.has(k)&&frame.nodes.find(n=>n.key===a.group)?.style[k]===a.style[k]&&
          result.nodes.find(n=>n.key===b.group)?.style[k]===b.style[k])continue
        // An unpainted currentColor follows the text without creating a stroke.
        const zero=k==='borderColor'?'borderWidth':k==='outlineColor'?'outlineWidth':null
        if(zero&&!a.interactive&&editable.get(a.key)?.has('color')&&
          [a,b].every(n=>(n.style[zero]==='0px'||k==='outlineColor'&&n.style.outlineStyle==='none')&&n.style[k]===n.style.color))continue
        issue(point,a.key,'protected-'+k)
      }
      if(!a.visible)continue
      if(!region.has(a.key)){
        const [x,y,w,h]=a.bounds,[u,v,r,s]=b.bounds
        if(x!==u||w!==r||(!containers.has(a.key)&&h!==s)||y!==v)
          issue(point,a.key,'outside-region')
      }
      const clipped=n=>n.scroll[0]>n.scroll[2]+1&&n.scroll[2]>0&&n.style.overflow!=='auto'
      if(!clipped(a)&&clipped(b))issue(point,a.key,'new-clipping')
      if(a.interactive&&a.bounds[1]+a.bounds[3]<=frame.point.size[1]&&b.bounds[1]+b.bounds[3]>frame.point.size[1])
        issue(point,a.key,'moved-offscreen')
    }
  }
  return {passed:!violations.length,violations}
}
export async function freezeStyle(ctx){
  const guide=styleGuide(ctx)
  const control=await collect(ctx)
  const repeat=styleGuide(ctx,control)
  ensure(guide.id===repeat.id,'Unstable style or content on unchanged source')
  await writeNew(ctx.work,{'baseline/style.json':json(guide)})
  ctx.style=guide
  return guide
}
export async function inspectStyle(options){
  if(!routeOptimization(options.request,options.source).inspect)return {status:'not-started',files:[]}
  const ctx=await openOptimization(options)
  try{
    const scope=await discover(ctx,options)
    if(!ctx.frames)return {status:'unchanged',work:ctx.work,files:[],missing:scope.missing}
    const {id,observed,targets,conflicts}=await freezeStyle(ctx)
    return {status:'observed',work:ctx.work,files:[],missing:scope.missing,id,observed,conflicts,
      targets:targets.map(({file,selector,property,goal,basis})=>({file,selector,property,goal,basis}))}
  }catch(e){return {status:'unchanged',work:ctx.work,files:[],missing:[e.message]}}
  finally{ctx.access.close();await dispose(ctx)}
}
