import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {ensure,json} from './spec-model.mjs'
import {findLayouts,gallery} from './spec-gallery.mjs'
import {examples,renderSpec} from './spec-render.mjs'
import {fresh,writeNew} from './spec-io.mjs'

const usage=`Usage: node spec.mjs
  list [search terms]
  gallery NEW-DIR [--screenshots]
  example SP-07 NEW-DIR`

export async function main([op,...args]){
  if(!op||op==='--help')return {usage}
  if(op==='list')return findLayouts(args.join(' '))
  if(op==='gallery'&&(args.length===1||args.length===2&&args[1]==='--screenshots'))
    return gallery(args[0],{screenshots:args.length===2})
  if(op==='example'&&args.length===2){
    const sample=(await examples()).find(s=>s.layout===args[0])
    ensure(sample,'Unknown layout. Use list.')
    const root=await fresh(args[1])
    await writeNew(root,renderSpec(sample))
    return {index:join(root,'index.html'),example:true}
  }
  throw Error(usage)
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const result=await main(process.argv.slice(2))
    process.stdout.write(result.usage?result.usage+'\n':json(result))
  }catch(e){console.error('Spec: '+e.message);process.exitCode=2}
}
