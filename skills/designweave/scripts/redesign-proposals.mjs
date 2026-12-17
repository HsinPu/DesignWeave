import {randomUUID} from 'node:crypto'
import {dirname,join} from 'node:path'
import {writeFile} from 'node:fs/promises'
import {lookup} from './cases.mjs'
import {colors} from './colors.mjs'
import {digest,ensure,fields,text,sha,validateSpec,emptySpec} from './spec-model.mjs'
import {readBytes,readJSON,directory,stat,fresh,writeNew} from './spec-io.mjs'
import {resolveContext} from './spec-context.mjs'
import {one,many,fold,local} from './redesign-core.mjs'
import {record,save} from './redesign-contract.mjs'
import {based,original,measure,unchanged,review,summarize} from './redesign-evidence.mjs'
import {comparePage} from './redesign-view.mjs'

export async function suggest(ctx,query){
  fields(query,'cases colors','suggestions')
  const result={}
  ensure(query.cases||query.colors,'Provide a de-identified search request')
  if(query.cases){
    ensure(ctx.policy.cases,'Case lookup not enabled')
    result.cases=await lookup({...query.cases,schemaVersion:1,mode:'redesign'})
  }
  if(query.colors){
    ensure(ctx.policy.colors,'Palette lookup not enabled')
    result.colors=await colors({...query.colors,schemaVersion:1,op:'search'})
  }
  return result
}

export async function validateDesigns(ctx,source){
  fields(source,'schemaVersion findings options','designs')
  ensure(source.schemaVersion===1,'Unsupported designs schemaVersion')
  many(source.findings,'findings',{max:24,key:f=>f.problem}).forEach(f=>{
    fields(f,'problem basis target measure','finding')
    for(const k of ['problem','basis','target','measure'])text(f[k],k,400)
  })
  const n=ctx.policy.directions
  many(source.options,'design options',{min:n,max:n,key:o=>o.id})
  const ports=new Set([ctx.plan.origin])
  for(const o of source.options){
    fields(o,'id name approach tradeoff files references flagships palette origin','option')
    one(o.id,['A','B','C'],'direction')
    text(o.name,'name',60)
    text(o.approach,'approach',460)
    text(o.tradeoff,'tradeoff',460)
    for(const file of many(o.files,'changed files',{key:fold,max:200})){
      ensure(ctx.brief.files.includes(file),'Outside approved files: '+file)
      ensure(!ctx.plan.files||ctx.plan.files.includes(file),'Unserved file. Use a loopback build for sources: '+file)
    }
    if(ctx.plan.origin){
      ensure(typeof o.origin==='string'&&/^http:\/\/(?:127\.0\.0\.1|\[::1\]):\d+$/.test(o.origin)&&
        new URL(o.origin).origin===o.origin&&!ports.has(o.origin),'Use a separate loopback port for each build')
      ports.add(o.origin)
    }else ensure(!o.origin,'No server for a static plan')
    ensure(!(o.references||o.flagships)||ctx.policy.cases,'Case references not enabled')
    ensure(!o.palette||ctx.policy.colors,'Palette not enabled')
    const spec=emptySpec()
    if(o.references!==undefined)spec.references=o.references
    if(o.flagships!==undefined)spec.flagships=o.flagships
    if(o.palette!==undefined)spec.palette=o.palette
    await resolveContext(validateSpec(spec))
  }
  return source
}

async function copySite(ctx,option,source,site){
  const files=ctx.plan.files||option.files,changed={}
  let total=0
  for(const name of files){
    const edit=option.files.includes(name)
    const bytes=await readBytes(join(edit?source:ctx.root,name),edit?2*1024*1024:24*1024*1024)
    if(edit){
      new TextDecoder('utf8',{fatal:true}).decode(bytes)
      ensure(!bytes.includes(0)&&bytes.length&&sha(bytes)!==ctx.run.hashes[name],'Empty, binary or unchanged candidate: '+name)
      changed[name]=sha(bytes)
    }else ensure(sha(bytes)===ctx.guard.inputs[name],'Fixture changed during copy')
    total+=bytes.length
    ensure(total<=256*1024*1024,'Split large static previews')
    const path=join(site,name)
    await directory(dirname(path),true)
    await writeFile(path,bytes,{flag:'wx'})
  }
  return changed
}
export async function propose(ctx,input){
  ensure(!await stat(join(ctx.dir,'selection.json')),'Selection is frozen. Start a new run to change it.')
  ctx=await based(ctx)
  await original(ctx)
  const source=await validateDesigns(ctx,await readJSON(input))
  const id=randomUUID(),folder='proposals/'+id
  const root=await fresh(join(ctx.dir,folder))
  const options=[],seen=new Set()
  for(const option of source.options){
    const site=join(root,option.id,'site')
    const changes=await copySite(ctx,option,join(dirname(input),option.id),site)
    ensure(!seen.has(digest(changes)),'Identical proposal files')
    seen.add(digest(changes))
    const path=folder+'/'+option.id+'/checks'
    const result=await measure(ctx,path,{root:site,baseline:ctx.baselineDir,origin:option.origin})
    const served={...ctx.guard.inputs,...changes}
    await unchanged(ctx,served,site)
    options.push({design:option,changes,ref:result.ref,status:result.status,rows:result.rows})
  }
  await original(ctx)
  const at=new Date().toISOString()
  const html=comparePage(ctx,{at,id,findings:source.findings,options})
  await writeNew(root,{'index.html':html})
  const receipt=await save(ctx,folder+'/proposals.json',{id,at,baseline:ctx.base.hash,index:sha(html),
    findings:source.findings,options:options.map(({rows,...other})=>other)})
  const results=options.map(o=>({id:o.design.id,status:o.status,issues:o.rows.filter(r=>r.status!=='passed').map(r=>r.key)}))
  return {id,hash:receipt.hash,status:summarize(results.map(r=>r.status)),options:results,index:join(root,'index.html')}
}

export async function loadChoice(ctx,id,choice,{tolerant=false}={}){
  ensure(typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id),'Expected proposal identifier')
  const folder='proposals/'+local(id)
  const proposals=await record(ctx,folder+'/proposals.json')
  ensure(proposals.baseline===ctx.base.hash&&proposals.id===id,'Proposal baseline mismatch')
  await validateDesigns(ctx,{schemaVersion:1,findings:proposals.findings,options:proposals.options.map(o=>o.design)})
  const option=proposals.options.find(o=>o.design.id===choice)
  ensure(option&&option.status==='passed','Choose a tested proposal that passed')
  const site=join(ctx.dir,folder,choice,'site')
  await unchanged(ctx,{...ctx.guard.inputs,...option.changes},site)
  const results=await review(ctx,option.ref,ctx.plan,'verify',{tolerant})
  ensure(tolerant||results.status==='passed','Missing proposal evidence')
  const bytes=await readBytes(join(ctx.dir,folder,'index.html'),24*1024*1024)
  ensure(sha(bytes)===proposals.index,'Comparison page changed')
  return {...ctx,proposals,option,site}
}
