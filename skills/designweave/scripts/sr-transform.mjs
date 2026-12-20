import {join} from 'node:path'
import {readdir} from 'node:fs/promises'
import {digest,sha,json,ensure} from './spec-model.mjs'
import {directory,readBytes,writeNew} from './spec-io.mjs'
import {copyInputs} from './qa-session.mjs'
import {local} from './redesign-core.mjs'
import {syntax} from './sr-syntax.mjs'
import {composeFrame} from './sr-frame.mjs'
import {validateBlueprint} from './sr-plan.mjs'
import {snapshot} from './sr-browser.mjs'
import {checkTypes} from './sr-types.mjs'

const sorted=xs=>xs.map(x=>digest(x)).sort()
const eventContract=doc=>digest({
  events:sorted(doc.events.map(({at,element,...e})=>e)),
  effects:sorted(doc.effects.map(({at,element,...e})=>e)),
  references:sorted(doc.links.filter(l=>!l.path?.startsWith('#dw-sr-')).map(l=>l.path)),
  original:sorted(doc.elements.filter(e=>['form','input','select','button','textarea','option','label','summary','dialog'].includes(e.tag))
    .map(e=>[e.tag,e.hash,e.owner]))
})
export const hashFiles=sources=>Object.fromEntries([...sources].map(([name,buf])=>[local(name),sha(buf)]))
export const diffFiles=(before,after)=>{
  const all=new Set([...Object.keys(before),...Object.keys(after)])
  return [...all].sort().filter(f=>before[f]!==after[f]).map(file=>({file,before:before[file]??null,after:after[file]??null}))
}
export const measureBytes=map=>[...map.values()].reduce((n,b)=>n+b.length,0)
export function materialize(ctx,id,repair=0){
  const {plan,tree}=ctx
  validateBlueprint(plan)
  const proposal=plan.proposals.find(p=>p.id===id)
  ensure(proposal&&plan.scope.source===tree.id&&plan.record===ctx.study.id&&plan.links===ctx.matches.id,'Stale structural plan')
  ensure(Number.isInteger(repair)&&repair>=0&&repair<=3,'Unsupported bounded repair')
  ensure(digest(tree.hashes)===digest(hashFiles(tree.sources)),'Original bytes no longer match')
  const files=new Map(tree.sources),changes=[]
  for(const [i,t] of plan.targets.entries()){
    const v=proposal.targets[i]
    const doc=tree.docs.get(t.file)
    const original=tree.sources.get(t.file).toString()
    ensure(doc?.elements.some(n=>n.start===t.main.start&&n.end===t.main.end&&n.hash===t.main.hash&&n.owner===t.owner),
      'Target is not in the original parse tree')
    const {code,children,edits}=composeFrame(tree.tools.typescript,original,t,v,repair)
    ensure(code.byteLength<=2*1024*1024,'Oversized candidate')
    const updated=syntax(tree.tools,t.file,code.toString())
    ensure(!updated.errors.length&&eventContract(doc)===eventContract(updated),'Invalid event, form, destination or syntax difference')
    const panels=updated.elements.filter(e=>e.attrs['data-dw-sr-panel'])
    ensure(digest(panels.map(p=>p.attrs['data-dw-sr-panel']))===digest(v.order),'Unexpected region arrangement')
    for(const group of t.groups){
      const panel=panels.find(p=>p.attrs['data-dw-sr-panel']===group.id)
      const content=code.toString().slice(panel.openEnd,panel.openEnd+group.end-group.start)
      ensure(sha(content)===group.hash&&panel.closeStart>=panel.openEnd+content.length,'Panel lost its original subtree')
    }
    files.set(t.file,code)
    for(const [name,body] of children){
      ensure(!files.has(name)&&t.add.includes(name)&&body.length<128*1024,'Unapproved child')
      const child=syntax(tree.tools,name,body.toString())
      ensure(!child.errors.length&&!child.guards.length&&!child.effects.length&&!child.risks.length&&
        child.imports.every(e=>e.spec==='react'),'Unexpected child syntax or side effects')
      files.set(name,body)
    }
    changes.push({target:t.id,symbol:t.owner,edits,pattern:v.pattern,regions:v.order,returnTo:v.returnTo,
      links:t.links.map(l=>({need:l.need,flow:l.flow,version:l.version,
        role:l.role,fields:l.fields,region:l.source.region,used:l.need===v.shape.operation||l.need===v.shape.design,
        effect:l.axis==='design'?'density and navigation geometry':'priority and related-panel handoff'}))})
  }
  const hashes=hashFiles(files),diff=diffFiles(tree.hashes,hashes)
  ensure(diff.length===plan.changes.length&&diff.every(d=>d.after&&plan.changes.some(c=>c.file===d.file&&c.before===d.before)),
    'Expected exactly the frozen frontend files')
  return {id,repair,files,diff,hashes,changes,identity:digest({blueprint:plan.id,id,repair,diff,changes})}
}
// Reproduce the edit independently. A list of approved filenames alone cannot authorize arbitrary source.
export function assertGenerated(ctx,candidate,files=candidate.files){
  const expected=materialize(ctx,candidate.id,candidate.repair)
  ensure(expected.identity===candidate.identity&&digest(expected.hashes)===digest(hashFiles(files))&&
    digest(expected.diff)===digest(candidate.diff)&&digest(expected.changes)===digest(candidate.changes),
    'Candidate differs from reproducible source transformations')
  return expected
}
export async function readCopy(folder,expected){
  const files=new Map()
  const scan=async prefix=>{
    const path=await directory(join(folder,prefix))
    for(const e of await readdir(path,{withFileTypes:true})){
      const key=local(prefix?prefix+'/'+e.name:e.name)
      ensure(!e.isSymbolicLink(),'Linked verification path')
      if(e.isDirectory()){
        ensure(Object.keys(expected).some(k=>k.startsWith(key+'/')),'Unexpected verification folder')
        await scan(key)
      }else{
        ensure(e.isFile()&&Object.hasOwn(expected,key),'Unexpected verification file')
        const body=await readBytes(join(folder,key),24*1024*1024)
        ensure(sha(body)===expected[key],'Changed verification copy')
        files.set(key,body)
      }
    }
  }
  await scan('')
  ensure(files.size===Object.keys(expected).length,'Incomplete verification copy')
  return new Map(Object.keys(expected).map(name=>[name,files.get(name)]))
}
export async function hostChecks(ctx,files,phase){
  const types=await checkTypes(ctx,files)
  const needed=Object.keys(ctx.tree.rules).filter(f=>/package\.json$|tsconfig\.json$|(?:^|\/)(?:__tests__|tests?|spec)\//i.test(f)||
    /\.(test|spec)\./.test(f))
  const custom=ctx.options.checkProject
  const hashes=hashFiles(files)
  const result=custom?await custom({phase,source:digest(hashes),files:new Map([...files].map(([k,b])=>[k,Buffer.from(b)])),needed:[...needed]}):null
  if(custom)ensure(result?.source===digest(hashes)&&result.passed===true&&Array.isArray(result.verified)&&
    needed.every(f=>result.verified.includes(f)),'Required host project checks did not pass')
  return {types,required:needed,verified:custom?needed:[],outstanding:custom?[]:needed,record:custom?digest(result):null}
}
export async function createVariant(ctx,id,repair=0){
  await ctx.access.check('measure')
  const candidate=materialize(ctx,id,repair)
  candidate.name=id+(repair?'-'+repair:'')
  const folder=join(ctx.work,'copies',candidate.name)
  await copyInputs(folder,candidate.files)
  const written=await readCopy(folder,candidate.hashes)
  assertGenerated(ctx,candidate,written)
  const checks=await hostChecks(ctx,written,candidate.name)
  const view=await snapshot(ctx.tree,ctx,written)
  const summary={schema:1,blueprint:ctx.plan.id,id,repair,name:candidate.name,hash:candidate.identity,
    changes:candidate.changes,files:candidate.diff,build:view.id,checks,size:measureBytes(view.assets)}
  await writeNew(ctx.work,{['variants/'+candidate.name+'.json']:json(summary)})
  return {...candidate,folder,checks,view,summary}
}
