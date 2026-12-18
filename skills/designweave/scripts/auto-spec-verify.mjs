import {join} from 'node:path'
import {digest,json,fields,ensure,text,parse} from './spec-model.mjs'
import {checkProject,openProject} from './spec-project.mjs'
import {readBytes,readJSON,writeNew} from './spec-io.mjs'
import {openAPI} from './spec-contract.mjs'
import {decision,feature,messageSpec,recordSchema} from './spec-writing.mjs'
import {combinations} from './spec-writing-model.mjs'
import {inspectBrowser} from './auto-spec-browser.mjs'
import {checkProbes} from './auto-spec-crosscheck.mjs'
import {audit,problem} from './auto-spec-audit.mjs'
import {envelope,prepare,draftSummary} from './auto-spec-work.mjs'
import {inventory,publicData} from './auto-spec-scope.mjs'

const exported=(name,html)=>[...html.matchAll(new RegExp('<script type="application/json" data-'+name+'>(.*?)</script>','gs'))]
  .map(m=>parse(Buffer.from(m[1])))
export function checkExports(doc,pages){
  const issues=[]
  let checked=0
  const check=(key,want,got)=>{
    if(got===undefined||digest(got)!==digest(want))issues.push(problem('export',key,want,got))
    else checked++
  }
  const spec=exported('openapi',pages.api)
  const operations=doc.api.filter(a=>a.contract)
  check('openapi/count',operations.length?1:0,spec.length)
  if(operations.length){
    check('openapi',openAPI(doc),spec[0])
    for(const op of operations){
      const api=spec[0]?.paths?.[op.path]?.[op.method.toLowerCase()]
      check(op.id+'/id',op.id,api?.operationId)
      const schema=api?.responses?.[op.contract.status]?.content?.['application/json']?.schema
      function checkFields(fields,record,prefix){
        for(const f of fields){
          const path=prefix+'/'+f.name,child=record?.properties?.[f.name]
          check(path+'/required',f.required,record?.required?.includes(f.name))
          check(path+'/type',f.nullable?[f.type,'null']:f.type,child?.type)
          if(f.fields)checkFields(f.fields,f.type==='array'?child?.items:child,path)
        }
      }
      checkFields(op.contract.returns,schema,op.id)
      const body=op.contract.parameters.filter(p=>p.in==='body')
      if(body.length)checkFields(body,api?.requestBody?.content?.['application/json']?.schema,op.id+'/body')
      for(const f of op.contract.failures){
        const value=api?.responses?.[f.status]?.content?.['application/problem+json']?.examples?.[f.code]?.value
        check(op.id+'/'+f.code,[f.status,f.code,f.recover],[value?.status,value?.code,value?.detail])
        for(const key of ['type','instance'])if(f[key])check(op.id+'/'+f.code+'/'+key,f[key],value?.[key])
      }
    }
  }
  const attachments=exported('attachment',pages.index)
  const names=[...pages.index.matchAll(/<button [^>]*data-file="([^"]+)"/g)].map(m=>m[1])
  let total=0
  for(const d of doc.writing||[]){
    const emit={rules:()=>({columns:d.columns,rules:d.rules,combinations:combinations(d)}),examples:()=>feature(d),
      adr:()=>decision(d),event:()=>messageSpec(doc,d),record:()=>recordSchema(d)}[d.type]
    if(!emit)continue
    const ending={rules:'-combinations.json',examples:'.feature',adr:'-decision.md',event:'-asyncapi.json',record:'-schema.json'}[d.type]
    const at=names.indexOf(doc.id+'-'+d.id+ending)
    check(d.id,emit(),attachments[at])
    total++
  }
  check('attachment/count',total,attachments.length)
  check('files/count',total,names.length)
  return {checked,issues}
}
function readback(job,review,issues){
  if(!review){
    issues.push(problem('readback','source-review','assistant comparison to original evidence','not performed',[],'unverified'))
    return 0
  }
  fields(review,'input source checks probes','readback')
  ensure(review.input===job.scope.input&&review.source===(job.reviewSource||job.trace.source),'Readback belongs to a different source')
  publicData(review.checks)
  ensure(Array.isArray(review.checks)&&new Set(review.checks.map(r=>r.id)).size===review.checks.length,'One review per acceptance')
  for(const r of review.checks){
    fields(r,'id verdict note','readback check')
    text(r.note,'Readback observation',900)
    ensure(['match','unknown','conflict'].includes(r.verdict)&&job.doc.acceptance.some(a=>a.id===r.id),'Invalid readback verdict or ID')
  }
  for(const link of job.trace.links){
    const r=review.checks.find(r=>r.id===link.check)
    if(r?.verdict!=='match')issues.push(problem('readback',link.check,'confirmed by source',r?.note||'not reviewed',link.facts,r?'blocking':'unverified'))
  }
  return review.checks.filter(r=>r.verdict==='match').length
}
export async function verify(job,folder=job.candidate,{browser=true,review}={}){
  const {data}=await openProject(folder)
  const result=audit(job,data)
  const {issues}=result
  const product=await checkProject(folder)
  const page=async name=>(await readBytes(join(folder,name+'.html'),24*1024*1024)).toString('utf8')
  const exports=checkExports(data,{index:await page('index'),api:await page('api')})
  issues.push(...exports.issues)
  const records=await readJSON(join(folder,'data/acceptance.json'),24*1024*1024)
  const requirements=await readJSON(join(folder,'data/requirements.json'),24*1024*1024)
  if(digest(requirements)!==digest(data.requirements)||digest(records.map(({status,result,...row})=>row))!==digest(data.acceptance))
    issues.push(problem('export','data','consistent source','mismatch'))
  const checked=readback(job,review,issues)
  checkProbes(job,review?.probes,(probe,pass,answer)=>{
    const meters=result.counts.probes??={covered:0,applicable:0}
    meters.applicable++
    if(pass)meters.covered++
    else issues.push(problem('path-review',probe.id,probe.prompt,answer?.note||'not reviewed',
      answer?.check?[answer.check]:[],answer?'blocking':'unverified'))
  })
  const screen=browser?await inspectBrowser(job.root,folder,data):
    {status:'unverified',issues:['browser-skipped'],views:0,printed:0,keyboard:0,links:0}
  for(const issue of screen.issues)issues.push(problem('browser',issue,'readable and operable',screen.status,[],
    screen.status==='unverified'?'unverified':'blocking'))
  if(screen.status!=='passed'&&!screen.issues.length)issues.push(problem('browser','matrix','all checks',screen.status))
  const current=await inventory(job.root,job.scope.action.request,job.scope.entry)
  ensure(current.input===job.scope.input,'Source changed during review. Reinspect before continuing.')
  const after=await openProject(folder)
  ensure(after.meta.hash===digest(data)&&digest(after.data)===digest(data),'Candidate changed during review')
  const blocking=issues.filter(i=>i.level==='blocking').length
  return envelope(job.session,{...result,source:digest(data),status:issues.length?'draft':'complete',
    checked,blocking,unverified:issues.length-blocking,screen,exports:exports.checked,
    product:product.record?'existing-evidence':'not-run',productTestsRun:false})
}
export async function trial(args,options={}){
  const job=await prepare(...args)
  if(!job.candidate)return job
  const review=await verify(job,job.candidate,options)
  await writeNew(job.work,{'review.json':json(review)})
  return {...draftSummary(job),quality:review.status,blocking:review.blocking,unverified:review.unverified}
}
