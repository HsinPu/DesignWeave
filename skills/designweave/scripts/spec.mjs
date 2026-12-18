import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {ensure,json} from './spec-model.mjs'
import {initSpec} from './spec-context.mjs'
import {findLayouts,gallery} from './spec-gallery.mjs'
import {examples} from './spec-render.mjs'
import {createProject,checkProject,fromFile,build,update,verify,compare} from './spec-project.mjs'

const usage=`Usage: node spec.mjs
  list [search terms]
  pattern SP-09
  gallery NEW-DIR [--screenshots]
  example SP-07 NEW-DIR
  init NEW-DIR [--id SLUG] [--title TITLE] [--layout SP-07] [--theme light|dark]
       [--case CASE:STATE ...] [--flagship FLOW:STATE ...] [--palette PALETTE]
  create SOURCE.json NEW-DIR
  build DIR [--detach-evidence]
  check DIR [--plan PLAN.json]
  verify DIR PLAN.json [--baseline CAPTURE-DIR]
  diff BEFORE.json AFTER.json
  update DIR SOURCE.json [--apply]`

function options(args){
  const opts={refs:[],flagshipRefs:[]}
  ensure(args.length%2===0,usage)
  for(let i=0;i<args.length;i+=2){
    const key=args[i].slice(2)
    if(args[i]==='--flagship'){opts.flagshipRefs.push(args[i+1]);continue}
    if(args[i]==='--case'){opts.refs.push(args[i+1]);continue}
    ensure(/^--(id|title|layout|theme|palette)$/.test(args[i])&&!Object.hasOwn(opts,key),usage)
    opts[key]=args[i+1]
  }
  return opts
}

export async function main([op,...args]){
  if(!op||op==='--help')return {usage}
  if(op==='list')return findLayouts(args.join(' '))
  if(op==='init'&&args.length)return createProject(args[0],await initSpec(options(args.slice(1))))
  if(op==='create'&&args.length===2)return createProject(args[1],await fromFile(args[0]))
  if(op==='diff'&&args.length===2)return compare(await fromFile(args[0]),await fromFile(args[1]))
  if(op==='build'&&(args.length===1||args.length===2&&args[1]==='--detach-evidence'))return build(args[0],args.length===2)
  if(op==='check'&&(args.length===1||args.length===3&&args[1]==='--plan'))return checkProject(args[0],args[2])
  if(op==='verify'&&(args.length===2||args.length===4&&args[2]==='--baseline'))return verify(args[0],args[1],args[3])
  if(op==='update'&&(args.length===2||args.length===3&&args[2]==='--apply'))
    return update(args[0],args[1],args.length===3)
  if(op==='gallery'&&(args.length===1||args.length===2&&args[1]==='--screenshots'))
    return gallery(args[0],{screenshots:args.length===2})
  if(op==='pattern'&&args.length===1){
    const sample=(await examples()).find(s=>s.layout===args[0])
    ensure(sample,'Unknown layout. Use list.')
    return {layout:sample.layout,example:true,writing:sample.writing,flows:sample.flows.map(({id,process})=>({id,process})),
      acceptance:sample.acceptance.map(({id,requirements,when,api,error})=>({id,requirements,when,api,error}))}
  }
  if(op==='example'&&args.length===2){
    const sample=(await examples()).find(s=>s.layout===args[0])
    ensure(sample,'Unknown layout. Use list.')
    return createProject(args[1],sample)
  }
  throw Error(usage)
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const result=await main(process.argv.slice(2))
    if(result.status)process.exitCode={passed:0,failed:1,unverified:2}[result.status]
    process.stdout.write(result.usage?result.usage+'\n':json(result))
  }catch(e){console.error('Spec: '+e.message);process.exitCode=2}
}
