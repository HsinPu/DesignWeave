// Resolve only explicit pins from the installed, locked indexes. No catalog lookup is evidence.
import {loadIndex} from './cases.mjs'
import {portableIndex} from './colors.mjs'
import {resolveEntry} from './color-query.mjs'
import {emptySpec,ensure,validateSpec} from './spec-model.mjs'
import {panel,esc,facts} from './spec-view.mjs'

function entry(index,id,version,kind){
  const item=index.entries.find(e=>e.id===id)
  ensure(item&&!index.revoked.includes(id),'Unknown or revoked '+kind+': '+id)
  ensure(!version||version===item.version,'Version mismatch for '+kind+' '+id+' (installed '+item.version+')')
  return item
}
function state(item,id){
  const point=item.states.find(e=>e.id===id)
  ensure(point,'Unknown state for '+item.id+': '+id)
  return point
}
async function flagship(flow,state,db){
  ensure(/^(ops|admin|work|cut|ai)-0[1-5]$/.test(flow),'Use --flagship FLOW:STATE')
  const product=await db.product(flow.split('-')[0])
  const point=product.patterns.find(item=>item.flow===flow&&item.state===state)
  ensure(point,'Unknown flagship state '+flow)
  return {product,point,pattern:point.id+'@'+point.revision}
}
export async function initSpec({palette,refs=[],flagshipRefs=[],...options}){
  const s=emptySpec(options)
  if(refs.length){
    const {catalog}=await loadIndex()
    s.references=refs.map(value=>{
      const pair=value.split(':')
      ensure(pair.length===2,'Use --case CASE:STATE')
      const item=entry(catalog,pair[0],null,'case')
      return {caseId:item.id,version:item.version,state:state(item,pair[1]).id,reason:item.useWhen}
    })
  }
  if(flagshipRefs.length){
    ensure(flagshipRefs.length<=3,'Use at most three flagship references')
    const db=await (await import('./flagships.mjs')).directory()
    s.flagships={schemaVersion:1,items:[]}
    for(const value of flagshipRefs){
      const parts=value.split(':')
      ensure(parts.length===2,'Use --flagship FLOW:STATE')
      const [flow,state]=parts
      const {pattern,product,point}=await flagship(flow,state,db)
      s.flagships.items.push({flow,state,version:product.version,pattern,reason:point.method,targets:[]})
    }
  }
  if(palette!==undefined){
    const {id,version}=entry(await portableIndex(),palette,null,'palette')
    s.palette={id,version}
  }
  return validateSpec(s)
}
const roles={bg:'surface.page',paper:'surface.panel',soft:'surface.raised',ink:'text.body',muted:'text.muted',
  line:'border.subtle',control:'border.control',accent:'text.link',on:'action.on-fill',fill:'action.fill',
  tint:'surface.selected',selected:'text.on-selected',ring:'focus.outer',warning:'status.warning.fg',
  bad:'status.danger.fg',good:'status.success.fg',passbg:'status.success.bg',warnbg:'status.warning.bg',badbg:'status.danger.bg'}
function themeCSS(values){
  const sets=['light','dark'].map(mode=>{
  const v=values[mode]
  const properties=Object.entries(roles).map(([name,key])=>{
    ensure(/^#[A-Fa-f0-9]{6}$/.test(v[key]),'Invalid palette color')
    return '--'+name+':'+v[key]
  })
  return `:root[data-theme=${mode}]{${properties.join(';')}}`
  })
  return `
.theme-note{display:none}
:root[data-theme=light] .theme-note.light,:root[data-theme=dark] .theme-note.dark{display:block}
@media screen{
 ${sets.join('\n ')}
 :root[data-theme] :focus-visible{outline-color:var(--ring)}
 :is(button,select,input,textarea,a.action){border-color:var(--control)}
 .rail nav a[aria-current],.pill.demo,.notice,.api .tag,.targets button[aria-pressed=true],.transitions [data-active=true]{color:var(--selected)}
 .primary,a.action.primary,.zone,[data-layout=SP-01] .spot,.transitions [data-active=true] b,[data-layout=SP-03] .proposal{background:var(--fill)}
 ::selection{background:var(--fill)}
 .badge.passed{color:var(--good);background:var(--passbg)}
 .badge.failed{background:var(--badbg)}
 .badge.unverified,.badge.stale{background:var(--warnbg)}
 .swatch::before{display:inline-block;vertical-align:middle;content:"";width:1.15rem;height:1.15rem;border-radius:4px;margin-right:7px;border:1px solid var(--control)}
 ${['bg','paper','ink','fill','ring'].map(k=>'.swatch.'+k+'::before{background:var(--'+k+')}').join('\n ')}
}`
}
export async function resolveContext(s){
  let context='',colors=''
  if(s.references?.length){
    const {catalog}=await loadIndex()
    const pins=new Set()
    const items=s.references.map(r=>{
      const item=entry(catalog,r.caseId,r.version,'case')
      const point=state(item,r.state)
      const key=item.id+':'+point.id
      ensure(!pins.has(key),'Duplicate case state: '+key)
      pins.add(key)
      return `<article class="record"><h3>${esc(item.title)}</h3>${facts([
        ['案例與版本',item.id+' · '+item.version],['狀態',point.id],['操作順序',point.actions.join(' → ')||'初始畫面'],
        ['參考理由',r.reason],['不適用情境',item.avoidWhen]])}</article>`
    })
    context+=panel('案例參考','<p>以下僅供設計參考。驗收結果另見驗收追蹤。</p>'+items.join(''))
  }
  if(s.flagships){
    validateSpec(s)
    const db=await (await import('./flagships.mjs')).directory()
    const items=[]
    for(const ref of s.flagships.items){
      const {product,point,pattern}=await flagship(ref.flow,ref.state,db)
      ensure(product.version===ref.version&&ref.pattern===pattern,'Flagship version mismatch')
      items.push(`<article class="record"><h3>${esc(product.name+' · '+point.label)}</h3>${facts([
        ['做法版本',pattern],['情境與狀態',point.flow+' · '+point.state],['採用理由',ref.reason],
        ['手機排列',point.mobile],['保留',point.protects.join('、')],['驗證方向',point.proof],['反例',point.counterexample],
        ...ref.targets.map(t=>['套用位置',t])])}</article>`)
    }
    context+=panel('旗艦案例參考','<p>案例只提供設計做法。引用時為未測，專案實測結果另見驗收追蹤。</p>'+items.join(''))
  }
  if(s.palette){
    const p=entry(await portableIndex(),s.palette.id,s.palette.version,'palette')
    const values=resolveEntry(p)
    colors=themeCSS(values)
    const swatches=mode=>Object.entries({bg:'頁面',paper:'區塊',ink:'內文',fill:'主要操作',ring:'焦點'})
      .map(([k,title])=>`<span class="swatch ${k}">${title} <code>${values[mode][roles[k]]}</code></span>`)
    const legend=['light','dark'].map(mode=>`<div class="theme-note ${mode}"><p>${esc(p.name)} · ${esc(p.id)} · ${esc(p.version)} · ${mode==='dark'?'深色':'淺色'}</p>
      <div class="chips">${swatches(mode).join('　')}</div></div>`).join('')
    context+=panel('文件配色',legend+'<p>色票只套用在這份規格書。實作畫面仍需另行查驗。</p>')
  }
  return {context,colors}
}
