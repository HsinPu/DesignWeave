// Requests describe intent. Only an explicit write operation may change a listed source.
import {ensure,fields,isId,text,parse} from './spec-model.mjs'
import {readJSON} from './spec-io.mjs'

export function one(value,allowed,label){
  ensure(allowed.includes(value),'Invalid '+label+' (expected '+allowed.join(', ')+')')
  return value
}
export function many(values,label,{min=1,max=250,key=v=>v}={}){
  ensure(Array.isArray(values)&&values.length>=min&&values.length<=max,'Expected '+min+'..'+max+' '+label)
  const keys=values.map(key)
  ensure(new Set(keys).size===keys.length,'Duplicate '+label)
  return values
}
export function words(values,label,options){
  many(values,label,options).forEach(v=>text(v,label,500))
  return values
}
export function identity(value,label='ID'){
  ensure(isId(value)&&!reserved.test(value),'Invalid '+label)
  return value
}
const reserved=/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i
const ignored=/^(node_modules|vendor|coverage|__pycache__|secrets?|credentials?)(\.|$)/i
export function local(name){
  text(name,'project path',512)
  ensure(name.split('/').every(p=>p&&p.trim()===p&&!p.startsWith('.')&&!p.endsWith('.')&&
    !reserved.test(p)&&!ignored.test(p)&&!/[\\<>:"|?*%#\x00-\x1F]/.test(p)),
    'Use a project-relative path without aliases or private directories')
  return name
}
export const sourceExtension=/\.(?:html?|[cm]?[jt]sx?|vue|svelte|astro|css|less|s[ac]ss|styl|mdx|twig|hbs|ejs)$/i
export function source(name){
  ensure(sourceExtension.test(local(name))&&!/(^|\/)[^/]*\.config\.[cm]?[jt]s$/i.test(name),
    'Expected a frontend source file')
  return name
}
export const fold=v=>local(v).normalize('NFC').toLowerCase()
export const modes={audit:'audit',create:'create',fix:'change',spec:'spec',preview:'redesign',implement:'redesign'}
export function scope(brief){
  fields(brief,'schemaVersion id mode goal roles files preserve environment recovery directions chooser cases colors','brief')
  ensure(brief.schemaVersion===1,'Unsupported brief schemaVersion')
  ensure(typeof brief.id==='string'&&brief.id.length<=40&&/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(brief.id),'Expected a lowercase project id')
  const mode=one(brief.mode,Object.keys(modes),'mode')
  text(brief.goal,'goal',500)
  const staged=modes[mode]==='redesign'
  if(staged){
    words(brief.roles,'roles',{max:30})
    words(brief.preserve,'preserve',{max:50})
    text(brief.environment,'environment',300)
    text(brief.recovery,'recovery',500)
    many(brief.files,'files',{max:200,key:fold}).forEach(source)
    if(brief.directions!==undefined)one(brief.directions,['single','compare'],'directions')
    if(brief.chooser!==undefined)one(brief.chooser,['user','assistant'],'chooser')
  }else{
    for(const k of ['files','roles','preserve','environment','recovery','directions','chooser'])
      ensure(brief[k]===undefined,'Unexpected '+k+' for '+mode)
  }
  for(const k of ['cases','colors'])if(brief[k]!==undefined)ensure(typeof brief[k]==='boolean','Expected boolean '+k)
  return {mode,guide:modes[mode],staged,sourceWrites:mode==='implement'?[...brief.files]:[],
    directions:staged?(brief.directions==='single'?1:3):0,
    chooser:staged?brief.chooser??'user':null,cases:brief.cases===true,colors:brief.colors===true}
}
export function permit(brief,names,write){
  const {sourceWrites}=scope(brief)
  ensure(write===true&&sourceWrites.length,'Implementation and --write are required')
  for(const name of many(names,'changes',{key:fold}))ensure(sourceWrites.includes(source(name)),'Outside approved files: '+name)
}
export async function input(file){
  if(file!=='-')return readJSON(file)
  const chunks=[]
  let total=0
  for await(const chunk of process.stdin){
    total+=chunk.length
    ensure(total<=1024*1024,'Input exceeds 1 MiB')
    chunks.push(chunk)
  }
  return parse(Buffer.concat(chunks))
}
