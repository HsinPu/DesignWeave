// Match the main landmark to one concrete syntax node. Cut only between complete DOM/JSX children.
import {digest,ensure,sha} from './spec-model.mjs'
import {impact} from './sr-map.mjs'

const lang={
  zh:{list:'項目清單',work:'處理項目',edit:'填寫資料',result:'處理結果',links:'相關頁面',read:'詳細內容',tools:'篩選條件'},
  en:{list:'Items',work:'Actions',edit:'Form',result:'Results',links:'Related pages',read:'Details',tools:'Filters'}
}
const has=(obj,k)=>Object.hasOwn(obj,k)
const unique=xs=>[...new Set(xs)]
function partsFor(doc,main,source){
  ensure(main.closeStart&&main.openEnd<main.closeStart&&!has(main.attrs,'spread'),'No stable content boundary')
  const parts=main.kind==='html'?main.children.map(i=>doc.elements[i]):main.parts
  ensure(parts?.length>=2&&parts.length<=80,'Need separate source regions')
  let end=main.openEnd
  return parts.map((p,i)=>{
    ensure(p.end>p.start&&p.start>=end&&p.end<=main.closeStart,'Nested source ranges')
    ensure(!source.slice(end,p.start).trim(),'Unmapped text or comments between groups')
    if(i===parts.length-1)ensure(!source.slice(p.end,main.closeStart).trim(),'Unmapped trailing content')
    end=p.end
    const el=doc.elements.find(e=>e.start===p.start)
    ensure(p.expression||p.tag&&!/^(?:script|link|style|noscript|iframe|template|base|slot|canvas|object|embed)$/.test(p.tag),
      'Unsupported child of the main region')
    return {start:p.start,end:p.end,tag:p.tag,variable:!!p.expression,component:/^[A-Z]/.test(p.tag||''),
      id:el?.attrs.id,hash:sha(source.slice(p.start,p.end))}
  })
}
function bind(parts,sample){
  const {zones}=sample.boundary
  const varying=parts.filter(p=>p.variable)
  ensure(zones.length<90&&((zones.length===parts.length)||(varying.length===1&&zones.length>=parts.length-1)),
    'Cannot resolve changing child count')
  let index=0
  return parts.map(p=>{
    const count=p.variable&&varying.length===1?zones.length-parts.length+1:1
    const slice=zones.slice(index,index+count)
    index+=count
    if(!p.variable&&!p.component)ensure(slice[0]?.tag===p.tag&&(!p.id||slice[0].id===p.id),'Rendered target mismatch')
    const controls=slice.flatMap(z=>z.keys.map(k=>sample.controls[k]))
    const visible=slice.some(z=>z.visible)
    return {slice,controls,visible}
  })
}
function category(p,{slice,controls}){
  const first=slice[0]
  if(!first||!slice.some(z=>z.visible))return 'deferred'
  if(first.tag==='h1'||first.tag==='header')return 'intro'
  if(/^h[2-6]$/.test(first.tag))return 'heading'
  if(slice.some(z=>z.list)||slice.length>1)return 'list'
  if(controls.some(c=>c.type==='search'))return 'tools'
  if(controls.some(c=>['input','select','textarea'].includes(c.tag)))return 'edit'
  if(controls.length&&controls.every(c=>c.href))return 'links'
  if(slice.some(z=>z.detail)||first.tag==='aside')return 'result'
  if(controls.length)return 'work'
  return 'read'
}
function partitions(parts,views){
  const [desktop]=views
  const bands=[]
  for(const [i,p] of parts.entries()){
    const info=desktop[i],type=category(p,info)
    const prior=bands.at(-1)
    const withIntro=prior?.type==='intro'&&type==='read'&&['p','small','time'].includes(p.tag)
    const joined=prior&&type!=='heading'&&(
      (prior.type===type&&(!info.slice[0]?.heading||type==='intro'||type==='links')&&
        (['read','edit','work','links','result','intro'].includes(type)))||
      withIntro||type==='deferred'||prior.type==='heading'||prior.type==='deferred')
    const band=joined?prior:{type,start:p.start,end:p.end,parts:[],controls:[],heading:'',observed:[]}
    if(!joined)bands.push(band)
    if(band.type==='deferred'||band.type==='heading')band.type=type
    band.end=p.end
    band.parts.push(i)
    band.controls.push(...info.controls.map(c=>({key:c.id||null,row:c.row||null,name:c.name,selector:c.selector})))
    band.heading||=info.slice[0]?.heading||''
    band.observed.push(...views.map(view=>view[i].visible))
  }
  for(const b of bands){
    if(b.type==='heading')b.type='read'
    if(b.type==='work'&&b.controls.length>1&&b.controls.some(c=>c.row))b.type='list'
    ensure(b.type!=='deferred'&&views.every(view=>b.parts.some(i=>view[i].visible)),'Region has no stable visible target')
    delete b.observed
  }
  return bands
}
function populatedName(heading,raw){
  // No user values or model-generated strings. A title must literally occur in this source range.
  return heading&&heading.length<=48&&raw.includes(heading)&&/^[\p{Letter}\p{Number} ·，、。()（）&'/-]+$/u.test(heading)
}
function pairRegions(doc,main,tree,samples){
  const source=tree.sources.get(doc.file).toString()
  const parts=partsFor(doc,main,source)
  const [desktop]=samples
  const translations=lang[/^zh/i.test(desktop.data.lang)||/[\u4e00-\u9fff]/.test(desktop.data.titles.join(''))?'zh':'en']
  const views=samples.map(s=>bind(parts,s.data))
  const groups=partitions(parts,views)
  const intro=groups[0].type==='intro'?groups.shift():null
  ensure(groups.length>=2&&groups.length<=9&&groups.every(g=>g.type!=='intro'),'Need two to nine distinct task or reading regions')
  const counts=new Map()
  for(const [i,g] of groups.entries()){
    const raw=source.slice(g.start,g.end)
    const title=populatedName(g.heading,raw)?g.heading:translations[g.type]
    const count=1+(counts.get(title)||0)
    counts.set(title,count)
    g.label=title+(count>1?' '+count:'')
    g.id='g'+(i+1)
    g.hash=sha(raw)
    delete g.heading
    g.actions=g.controls.map(c=>c.selector)
    const targets=g.parts.flatMap(k=>views[0][k].slice.map(z=>z.id)).filter(Boolean)
    g.addressable=targets.some(id=>desktop.data.boundary.links.includes('#'+id))
    // Associate controls and result panels only when the same explicit relationship exists at every width.
    const ids=view=>g.parts.flatMap(k=>view[k].slice.map(z=>z.id)).filter(Boolean)
    const refs=view=>g.parts.flatMap(k=>view[k].slice.flatMap(z=>z.refs.flatMap(s=>s.split(/\s+/)))).filter(Boolean)
    g.destinations=unique(ids(views[0]).filter(id=>views.every(v=>ids(v).includes(id))))
    g.controlsFor=unique(refs(views[0]).filter(id=>views.every(v=>refs(v).includes(id))))
    g.parts=g.parts.map(k=>parts[k])
    delete g.controls
  }
  for(const g of groups)g.related=groups.filter(o=>o!==g&&o.destinations.some(id=>g.controlsFor.includes(id))).map(o=>o.id)
  ensure(new Set(groups.map(g=>g.label)).size===groups.length,'Ambiguous region labels')
  const baseline=groups.filter(g=>g.addressable).length
  ensure(baseline<groups.length,'Existing in-page navigation')
  const impactSet=impact(tree.graph,[doc.file])
  const file=tree.graph.files.find(f=>f.file===doc.file)
  const anchor=file.facts.find(x=>x.at===main.start&&x.kind==='element')
  ensure(anchor,'Missing source witness')
  const spacing=unique(samples.map(s=>s.data.boundary.endSpace))
  return {file:doc.file,owner:main.owner,kind:main.kind,hash:doc.hash,anchor:anchor.id,endSpace:spacing.length===1?spacing[0]:0,
    main:{start:main.start,end:main.end,openEnd:main.openEnd,closeStart:main.closeStart,hash:main.hash},
    locale:translations===lang.zh?'zh':'en',paths:unique(samples.map(s=>s.point.path)),samples:samples.map(s=>s.id),
    baseline,impact:impactSet,originalNav:desktop.data.landmarks.filter(x=>/^(?:navigation|nav)$/.test(x.tag)).length,
    lead:intro?{start:intro.start,end:intro.end}:null,groups}
}
export function locateRegions(tree,study,protectedPaths=[]){
  const {graph}=tree
  ensure(Array.isArray(protectedPaths)&&protectedPaths.every(p=>study.paths.includes(p)),'Unknown protected route')
  const reserved=[...tree.sources].some(([f,b])=>/\.(?:html?|[cm]?[jt]sx?|css)$/i.test(f)&&
    /data-dw-sr-|dw-sr-|DwSrWorkspace/.test(b.toString()))
  const targets=[],retained=[],blocked=[]
  if(reserved)return {targets,retained,blocked:[{reason:'Existing structural workspace or reserved identifiers'}]}
  for(const [file,doc] of tree.docs){
    const mains=doc.elements.filter(e=>e.tag==='main'||e.attrs.role==='main')
    if(!mains.length)continue
    const entries=impact(graph,[file]).files.filter(f=>graph.entries.includes(f)&&(!/\.html?$/i.test(file)||file===f))
    // Page hyperlinks participate in impact assessment but are not module imports.
    const directlyUses=(path,visited=new Set())=>{
      if(path===file)return true
      if(visited.has(path))return false
      visited.add(path)
      return graph.files.find(f=>f.file===path)?.dependencies.some(f=>!(/\.html?$/i.test(f))&&directlyUses(f,visited))
    }
    const samples=study.samples.filter(s=>entries.includes(s.point.path.split(/[?#]/)[0])&&directlyUses(s.point.path.split(/[?#]/)[0]))
      .sort((a,b)=>b.point.width-a.point.width)
    if(!samples.length){retained.push({file,reason:'No verified entry'});continue}
    if(samples.some(s=>protectedPaths.includes(s.point.path))){
      retained.push({file,reason:'Protected consumer'});continue
    }
    try{
      ensure(mains.length===1&&samples.every(s=>s.data.boundary.count===1&&s.data.boundary.visible&&
        s.data.boundary.tag===mains[0].tag),'Main landmark must be unique')
      if(samples.every(s=>s.data.boundary.links.length>=2))throw Error('Existing in-page navigation')
      const target=pairRegions(doc,mains[0],tree,samples)
      target.id='r-'+digest([file,target.anchor]).slice(0,12)
      targets.push(target)
    }catch(e){
      const reason=e.message
      const keep=/Need separate|Need two|Existing in-page/.test(reason)
      const list=keep?retained:blocked
      list.push({file,reason})
    }
  }
  const mapped=new Set()
  for(const t of targets)for(const p of t.paths){
    if(mapped.has(p))blocked.push({path:p,reason:'Ambiguous component ownership'})
    mapped.add(p)
  }
  return {targets,retained,blocked}
}
