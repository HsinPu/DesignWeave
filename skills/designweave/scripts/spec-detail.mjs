// Optional, structured operation and diagram data for the version 1 authoring format.
// The original free-text API records and three-column transitions remain supported.
export const ensure=(ok,message)=>{if(!ok)throw Error(message)}
export function fields(obj,names,where){
  ensure(obj&&typeof obj==='object'&&!Array.isArray(obj),where+' must be an object')
  for(const k of Object.keys(obj))ensure(names.split(' ').includes(k),where+': unexpected field '+k)
}
export function text(value,name,max=4000){
  ensure(typeof value==='string'&&value.trim()&&value.length<=max&&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value),name+' must be nonempty text (max '+max+')')
}

function unique(names,at){
  ensure(new Set(names).size===names.length,at+' contains duplicates')
}
function array(items,max,at,min=1){
  ensure(Array.isArray(items)&&items.length>=min&&items.length<=max,at+' needs '+min+'–'+max+' items')
  return items
}
const word=(s,at,n=128)=>{text(s,at,n);ensure(!/[\n\r\t]/.test(s),at+' must be a single line')}
const identifiers=(refs,allowed,at)=>{
  unique(array(refs,64,at),at)
  for(const id of refs)ensure(allowed.has(id),at+' unknown reference '+id)
}

export function checkField(row,at,input=false,nested=false,containers=0){
  fields(row,'name type required rule example nullable options min max fields'+(input?' in':''),at)
  const {type,example:v,name}=row
  ensure(typeof name==='string'&&/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/.test(name)&&
    !['constructor','__proto__','prototype'].includes(name),at+' invalid field name')
  if(input){
    ensure(['path','query','header','body'].includes(row.in),at+' invalid parameter location')
    if(row.in==='header')ensure(!['authorization','content-type','accept','host','content-length'].includes(name.toLowerCase()),at+' reserved header')
    if(row.in==='path')ensure(row.required,at+' path parameters must be required')
    if(row.in!=='body')ensure(type!=='array'&&type!=='object'&&!row.nullable&&!(typeof v==='string'&&/[\r\n]/.test(v)),at+' invalid parameter value')
  }
  ensure(typeof row.required==='boolean'&&(row.nullable===undefined||typeof row.nullable==='boolean'),at+' required/nullable must be boolean')
  text(row.rule,at+'.rule',600)
  if(type==='array'||type==='object'){
    // The HTTP and writing models opt into the same bounded depth. Standalone
    // checks keep the original one-level object collection by default.
    ensure(containers>0||!nested&&type==='array',at+' unsupported object depth')
    ensure(['options','min','max'].every(k=>!(k in row))&&
      (!('example' in row)||containers>0&&row.nullable&&v===null),at+' expected fields or a nullable null example')
    for(const field of array(row.fields,32,at+'.fields'))checkField(field,at+'.fields',false,true,containers-1)
    unique(row.fields.map(f=>f.name),at+'.fields')
    return
  }
  const supported={string:x=>typeof x==='string'&&x.length<=2000,integer:Number.isSafeInteger,number:Number.isFinite,boolean:x=>typeof x==='boolean'}
  ensure(typeof type==='string'&&Object.hasOwn(supported,type)&&!('fields' in row),at+' unsupported type')
  const fits=supported[type]
  ensure(v===null?row.nullable:fits(v),at+' example does not match type')
  for(const key of ['min','max'])if(key in row){
    ensure(['integer','number'].includes(type)&&fits(row[key]),at+' invalid range')
    if(v!==null)ensure(key==='min'?row[key]<=v:row[key]>=v,at+' example outside range')
  }
  ensure(!(row.min>row.max),at+' inverted range')
  if('options' in row){
    unique(array(row.options,50,at+'.options'),at+'.options')
    ensure(row.options.every(x=>fits(x)&&!(x<row.min||x>row.max))&&(v===null||row.options.includes(v)),at+' invalid options or example')
  }
}

function operation(a,requirements){
  const at=a.id+'.contract',c=a.contract
  fields(c,'auth access retry status parameters returns failures requirements',at)
  ensure(['none','bearer'].includes(c.auth),at+' invalid authorization scheme')
  for(const k of ['access','retry'])text(c[k],at+'.'+k,900)
  ensure([200,201,202].includes(c.status)&&!['HEAD','OPTIONS'].includes(a.method),at+' expects a JSON response')
  ensure(!['request','response','errors'].some(k=>k in a),at+' cannot mix structured and text examples')
  ensure(/^\/(?:[a-zA-Z0-9_~.-]+|\{[a-zA-Z_][a-zA-Z0-9_-]*\})(?:\/(?:[a-zA-Z0-9_~.-]+|\{[a-zA-Z_][a-zA-Z0-9_-]*\}))*$/.test(a.path)&&
    !a.path.split('/').some(p=>p==='.'||p==='..'),at+' invalid operation path')
  identifiers(c.requirements,requirements,at)
  const paths=new Set([...a.path.matchAll(/\{([^}]+)\}/g)].map(m=>m[1]))
  for(const p of array(c.parameters,72,at+'.parameters',0)){
    checkField(p,at+'.parameters',true,false,3)
    if(p.in==='path')ensure(paths.delete(p.name)&&!['','.','..'].includes(p.example)&&
      String(p.example).isWellFormed(),at+' unexpected path field')
    if(p.in==='body')ensure(['POST','PUT','PATCH'].includes(a.method),at+' body not supported on this method')
  }
  ensure(!paths.size,at+' missing path parameter')
  unique(c.parameters.map(p=>p.in+':'+(p.in==='header'?p.name.toLowerCase():p.name)),at+'.parameters')
  for(const p of array(c.returns,72,at+'.returns'))checkField(p,at+'.returns',false,false,3)
  unique(c.returns.map(p=>p.name),at+'.returns')
  for(const f of array(c.failures,32,at+'.failures')){
    fields(f,'status code when recover type instance',at+'.failure')
    ensure(Number.isInteger(f.status)&&f.status>=400&&f.status<=599,at+' invalid error status')
    ensure(typeof f.code==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,62}$/.test(f.code)&&
      !['constructor','prototype','__proto__'].includes(f.code),at+' invalid error code')
    if(f.type!==undefined)ensure(typeof f.type==='string'&&/^urn:[a-zA-Z0-9-]{1,32}:[a-zA-Z0-9:._~-]{1,180}$/.test(f.type),at+' invalid problem type')
    if(f.instance!==undefined)ensure(typeof f.instance==='string'&&f.instance.length<=200&&
      /^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(f.instance),at+' invalid problem instance')
    text(f.when,at+'.when',500)
    text(f.recover,at+'.recover',500)
  }
  unique(c.failures.map(f=>f.code),at+'.failures')
}

// A process has a primary path with labelled exits. A recovery can return to an earlier action.
// Separate identities let links survive a reorder and prevent a terminal from hiding a review loop.
function validateProcess(flow,acceptance,anchors){
  const at=flow.id+'.process',ids=new Set(),targets=new Set()
  const main=array(flow.process,16,at,3)
  const returns=new Map()
  const check=(item,branch=false)=>{
    fields(item,'id title actor detail refs '+(branch?'pass fail returnTo':'branch'),at)
    ensure(typeof item.id==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,23}$/.test(item.id)&&!ids.has(item.id),at+' duplicate or invalid process ID')
    ids.add(item.id)
    const key=flow.id+'-node-'+item.id
    ensure(!anchors.has(key),at+' conflicting node anchor')
    anchors.add(key)
    word(item.title,at+'.title',16)
    word(item.actor,at+'.actor',32)
    text(item.detail,at+'.detail',640)
    identifiers(item.refs,acceptance,at+'.refs')
  }
  main.forEach((item,i)=>{
    check(item)
    if(item.branch===undefined){targets.add(item.id);return}
    ensure(i>0&&i<main.length-1,at+' the start and end cannot branch')
    const b=item.branch
    check(b,true)
    for(const outcome of [b.pass,b.fail])word(outcome,at+'.outcome',6)
    ensure(b.pass.trim()!==b.fail.trim(),at+' ambiguous branch')
    if('returnTo' in b){
      ensure(targets.has(b.returnTo),at+' return must lead to an earlier action')
      returns.set(b.returnTo,(returns.get(b.returnTo)||0)+1)
      ensure(returns.get(b.returnTo)<=3,at+' at most three returns per action')
    }
  })
}

function mapOf(flow,states){
  const at=flow.id+'.diagram'
  const nodes=[],positions=new Map()
  for(const row of array(flow.diagram,7,at)){
    array(row,5,at)
    for(const name of row)if(name!==null){
      word(name,at,20)
      ensure(states.has(name),at+' unknown node')
      positions.set(name,[flow.diagram.indexOf(row),row.indexOf(name)])
      nodes.push(name)
    }
  }
  unique(nodes,at)
  ensure(states.size===nodes.length,at+' missing node')
  const tracks=new Map()
  for(const e of flow.steps){
    const [x,y]=positions.get(e.from),[u,v]=positions.get(e.to)
    ensure(Math.max(Math.abs(x-u),Math.abs(y-v))===1,at+' arrows must join adjacent distinct nodes')
    const pair=[[x,y],[u,v]].sort().join('|')
    const count=(tracks.get(pair)||0)+1
    ensure(count<=2,at+' at most two arrows between nodes')
    tracks.set(pair,count)
  }
  const seen=new Set([flow.steps[0].from])
  for(const state of seen)for(const step of flow.steps)if(step.from===state)seen.add(step.to)
  ensure(states.size===seen.size,at+' unreachable node')
}

export function validateDetail(s){
  const requirements=new Set(s.requirements.map(r=>r.id)),apis=new Map(s.api.map(a=>[a.id,a]))
  function target(ref,at){
    if('api' in ref)ensure(apis.has(ref.api),at+' unknown API')
    if('error' in ref)ensure(apis.get(ref.api)?.contract?.failures.some(f=>f.code===ref.error),at+' unknown operation error')
  }
  const routes=[]
  const fragments=new Set(s.api.map(a=>a.id))
  const shapes=new Map()
  for(const a of s.api)if(a.contract!==undefined){
    operation(a,requirements)
    const shape=a.path.replace(/\{[^}]+\}/g,'{}')
    ensure(!shapes.has(shape)||shapes.get(shape)===a.path,a.id+' ambiguous path template')
    shapes.set(shape,a.path)
    for(const item of a.contract.failures){
      const fragment=a.id+'-'+item.code
      ensure(!fragments.has(fragment),a.id+' error anchor conflicts with another operation')
      fragments.add(fragment)
    }
    routes.push(a.method+' '+a.path)
  }
  unique(routes,'API operations')
  for(const a of s.acceptance){
    target(a,a.id)
    if('quality' in a){
      fields(a.quality,'metric procedure target',a.id+'.quality')
      word(a.quality.metric,a.id+'.metric',120)
      for(const key of ['procedure','target'])text(a.quality[key],a.id+'.'+key,1000)
    }
  }
  const acceptance=new Set(s.acceptance.map(a=>a.id))
  const anchors=new Set(s.flows.map(f=>f.id))
  for(const f of s.flows){
    for(let i=1;i<=f.steps.length;i++){
      const fragment=f.id+'-step-'+String(i).padStart(2,'0')
      ensure(!anchors.has(fragment),f.id+' step anchor conflicts with another flow')
      anchors.add(fragment)
    }
    const states=new Set()
    for(const edge of f.steps){
      states.add(edge.from);states.add(edge.to)
      for(const name of ['actor','guard','effect'])if(name in edge)text(edge[name],f.id+'.'+name,500)
      target(edge,f.id)
      if('requirements' in edge)identifiers(edge.requirements,requirements,f.id)
    }
    if('process' in f){
      validateProcess(f,acceptance,anchors)
      for(const kind of ['process','map','sequence']){
        const id=f.id+'-'+kind
        ensure(!anchors.has(id),f.id+' mode anchor conflicts with another flow')
        anchors.add(id)
      }
    }
    if('diagram' in f)mapOf(f,states)
    if('sequence' in f){
      const seq=f.sequence
      fields(seq,'title actors messages',f.id+'.sequence')
      word(seq.title,f.id+'.sequence.title')
      for(const name of array(seq.actors,6,f.id+'.actors',2))word(name,f.id+'.actor',28)
      unique(seq.actors,f.id+'.actors')
      for(const m of array(seq.messages,36,f.id+'.messages')){
        fields(m,'from to label kind api error',f.id+'.message')
        ensure(m.from!==m.to&&[m.from,m.to].every(v=>seq.actors.includes(v)),f.id+' unknown participant')
        ensure(['call','reply','exception'].includes(m.kind),f.id+' invalid message kind')
        word(m.label,f.id+'.message.label',140)
        target(m,f.id)
        if('error' in m)ensure(m.kind==='exception',f.id+' error requires an exception message')
      }
    }
  }
}
