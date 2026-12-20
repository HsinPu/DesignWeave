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
function localValues(notes,selector,property,role,row){
  const hits=[]
  for(const {path,text} of notes){
    if(!path.endsWith('DESIGN.md'))continue
    const lines=text.split(/\r?\n/)
    for(const [i,raw] of lines.entries()){
      const line=raw.replace(/[\x60*]/g,'')
      if(line.length>500||!names[property]?.test(line))continue
      const ids=line.match(/(?:^|[\s(])(?:[.#][A-Za-z][\w-]*)/g)?.map(s=>s.trim().replace(/^\(/,''))||[]
      if(ids.length&&!ids.some(id=>selector.replace(/:focus(?:-visible)?$/,'').split(/[\s>+~,]/).includes(id)))continue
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
        const part=line.split(/[,，;；。]/).find(s=>names[property].test(s))||line
        values=part.match(/(?<![\w.-])\d+(?:\.\d+)?\s*px\b/ig)||[]
        if(property==='line-height'&&!values.length)values=part.match(/\b1\.[0-9]{1,2}\b/g)||[]
      }
      if(!values.length){
        const vars=unique(line.match(/--[A-Za-z][\w-]*/g)||[])
        if(vars.length===1){
          const valuesForRole=unique(row.observations.map(o=>o.tokens?.[vars[0]]))
          if(valuesForRole.length===1&&/^(?:\d+(?:\.\d+)?px|#[a-fA-F0-9]{6})$/.test(valuesForRole[0]))
            hits.push({source:path+'#L'+(i+1),token:vars[0],value:normalize(valuesForRole[0])})
        }
      }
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
function styleRows(ctx,frames){
  const groups=new Map()
  for(const f of frames){
    const nodes=new Map(f.nodes.map(n=>[n.key,n]))
    for(const sheet of f.sheets){
      const file=f.sources[sheet.index]||f.point.route.split('#')[0]
      if(!ctx.tree.editable.includes(file))continue
      for(const [property,value] of Object.entries(sheet.declarations)){
        if(!names[property]||!value)continue
        const id=groupKey(file,sheet.selector,property)
        const g=groups.get(id)??{id,file,selector:sheet.selector,property,values:[],roles:[],condition:sheet.condition,...sheet.focus?{focus:true}:{},observations:[]}
        for(const key of sheet.matches){
          const node=nodes.get(key)
          if(!node?.visible)continue
          const role=roleOf(node,f)
          g.roles.push(role)
          g.values.push(normalize(value))
          g.observations.push({point:f.point.id,key,role,tag:node.tag,theme:f.point.theme,...node.tokens?{tokens:node.tokens}:{},
            computed:properties(property).map(k=>sheet.focus?f.focus?.[key]?.style[k]:node.style[k]),size:f.point.size})
        }
        if(g.observations.length)groups.set(id,g)
      }
    }
  }
  return [...groups.values()].map(({roles,values,...g})=>({...g,roles:unique(roles),values:unique(values)}))
}
function inferred(g,rows){
  // Count independently styled components, never widths, repeated data rows or modes as votes.
  if(!['text-align','gap','line-height','padding'].includes(g.property)||g.roles.length!==1||g.roles[0]==='other')return []
  const shape=x=>digest(unique(x.observations.map(o=>o.tag+'|'+o.theme)).sort())
  const peers=rows.filter(p=>p.id!==g.id&&p.property===g.property&&!p.condition&&p.roles.length===1&&p.roles[0]===g.roles[0]&&
    p.values.length===1&&shape(p)===shape(g)&&p.observations.every(o=>o.computed.every(v=>v===p.values[0])))
  const distinct=unique(peers.map(p=>p.selector))
  if(distinct.length<2||unique(peers.map(p=>p.values[0])).length!==1)return []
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
    if(values.length>1){conflicts.push({id:row.id,selector:row.selector,property:row.property,evidence});continue}
    const [goal]=values
    if(explicit.length)standards.push({selector:row.selector,property:row.property,goal})
    if(goal===row.values[0]||row.observations.every(o=>o.computed.every(v=>v===goal)))continue
    if(/^min-/.test(row.property)&&row.observations.every(o=>parseFloat(o.computed[0])>=parseFloat(goal)))continue
    targets.push({...row,goal,basis:explicit.length?'site-rule':'peer-agreement',evidence})
  }
  const identity=frames.map(f=>[f.point.id,digest([f.nodes,f.controls,f.headings,f.roles,f.overflow,f.gaps,stateDigest(f)])])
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
  finally{await dispose(ctx)}
}
