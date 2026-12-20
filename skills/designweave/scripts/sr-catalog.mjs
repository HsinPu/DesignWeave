// Local evidence join. No candidate text is returned to an assistant until the bounded selection step.
import {fileURLToPath} from 'node:url'
import {digest,ensure} from './spec-model.mjs'
import {sources} from './product-cases.mjs'
import {readCompanion} from './extended-cases.mjs'
import {readChecked,hashed,keyOf} from './flagship-data.mjs'
import {classify} from './auto-intent.mjs'

const pin='721cd8b427a42a782f63eca69e3582f102ee867f1d4c13b6b86ef74425e025eb'
const file=fileURLToPath(new URL('../assets/structural-index.json',import.meta.url))
const names='navigation controls above target title tone sections rows fields regions tables media'.split(' ')
const dimensions=[[1440,900],[390,844]]
const compact=values=>Object.fromEntries(names.map((name,i)=>[name,values[i]]))
export const mayConsult=({request,source,skip,projectRule,flagships,cases})=>
  classify(request,source).write&&!skip&&!projectRule&&!flagships?.skip&&!flagships?.projectRule&&cases!==false

export async function structuralCatalog(options){
  if(!mayConsult(options))return {status:'skipped',entries:[],id:null}
  const measured=JSON.parse(await readChecked(file,pin))
  const {db,catalog,rows,base}=await sources()
  const companion=new Map((await readCompanion(catalog)).map(({row})=>[row.id,row]))
  ensure(measured.schemaVersion===1&&hashed.test(measured.measurements)&&digest(measured.columns)===digest(names)&&
    digest(measured.sizes)===digest(dimensions)&&measured.rows.length===rows.length&&companion.size===81,'Measured surface mismatch')
  const entries=[]
  for(const [i,r] of rows.entries()){
    const [id,version,views,data]=measured.rows[i]
    ensure(id===r.id&&version===r.version&&views[0]==='home'&&data.length===2*views.length,'Stale product layout')
    const metrics=views.map((view,j)=>({view,desktop:compact(data[j]),mobile:compact(data[j+views.length])}))
    const original=base.get(id),common={id,version,layout:r.layout??version,subjects:r.subjects,topics:r.topics,
      role:r.role,inspect:r.inspect,home:metrics[0]}
    if(original){
      const task=companion.get(id)
      ensure(views.length===2&&views[1]==='workbench'&&task?.id===id&&original.source,'Missing site evidence')
      const state=original.states.find(e=>e.actions.includes(r.action))
      const flow={id:id+'#workbench',action:r.action,view:'workbench',state:state.id,states:[state.id],keys:r.keys,
        roles:[r.role],devices:original.devices,verbs:r.verbs,signals:r.signals,method:r.pattern,protect:r.protect,
        operator:task.action,check:task.accept,recover:task.recover,feedback:task.result,avoid:original.avoidWhen,
        depends:[],excludes:[],conflicts:[],measure:metrics[1]}
      entries.push({...common,title:original.title,group:task.group,family:task.family,kind:original.page,
        style:original.style,description:original.task,when:original.useWhen,terms:task.terms.split(' '),
        source:original.source,flows:[flow]})
    }else{
      const item=await db.product(id)
      const flows=item.patterns.map((p,j)=>{
        ensure(p.view===views[j+1]&&p.revision===version,'Stale named workflow')
        return {id:p.flow,action:p.id,revision:keyOf(p),view:p.view,state:p.state,states:p.context.states,keys:p.requires,
          roles:p.context.roles,devices:p.devices,verbs:p.terms,signals:p.flow===r.action?r.signals:[],
          method:p.method,protect:p.protects.join('、'),operator:p.label,check:p.proof,recover:p.counterexample,
          mobile:p.mobile,keyboard:p.context.keyboard,relation:p.relation,feedback:p.state,avoid:p.context.invalidWhen,
          depends:p.context.dependencies,excludes:p.exclude,conflicts:p.context.conflicts,measure:metrics[j+1]}
      })
      ensure(flows.length===5&&views.length===6,'Incomplete named product')
      entries.push({...common,title:item.name,group:item.title,family:id,kind:flows.find(f=>f.id===item.primary)?.view,
        style:[metrics[0].desktop.tone],terms:item.terms,description:item.title,source:digest(item),flows})
    }
  }
  const flat=entries.flatMap(e=>e.flows)
  ensure(entries.length===86&&new Set(entries.map(e=>e.id)).size===86&&flat.length===106&&
    new Set(flat.map(f=>f.id)).size===106,'Catalog coverage')
  const id=digest({pin,catalog:catalog.catalogVersion,flagships:db.index.version,entries})
  return {schema:1,status:'ready',id,measurements:measured.measurements,entries}
}
export async function verifyCatalog(options,expected){
  const current=await structuralCatalog(options)
  ensure(current.id===expected,'The permitted case catalog changed')
}
