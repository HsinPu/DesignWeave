import {join} from 'node:path'
import {ensure,digest,json} from './spec-model.mjs'
import {fresh,writeNew,readBytes,readJSON,stat} from './spec-io.mjs'
import {openProject,saveProject,compare} from './spec-project.mjs'
import {inventory} from './auto-spec-scope.mjs'
import {docPath,prior,closedTree,guardPath} from './auto-spec-target.mjs'
import {transact} from './auto-spec-transaction.mjs'
import {repair,reference} from './auto-spec-repair.mjs'
import {reopen,envelope} from './auto-spec-work.mjs'
import {verify} from './auto-spec-verify.mjs'
import {budget} from './auto-spec-rounds.mjs'

function higher(a,b){
  const values=a.split('.').map(Number),previous=b.split('.').map(Number)
  const index=values.findIndex((v,i)=>v!==previous[i])
  return index>=0&&values[index]>previous[index]
}
export function decision(job,candidate){
  const {before,scope,trace}=job,{doc,report}=candidate
  const stop=reason=>({status:'preserved',reason,applied:false})
  if(report.status!=='complete'||report.blocking||report.unverified||report.source!==digest(doc))
    return {status:'draft',reason:'Resolve remaining document checks before delivery.',applied:false}
  if(!scope.action.activate||!scope.entry||!scope.action.limits.every(line=>
    !/(?:輸出到|放到|存到|另存|output to|write to|替換|覆寫|更新到|寫到|存放在)/i.test(line)||line.includes('docs/spec')))
    return stop('The requested destination requires separate handling.')
  if(before.status==='protected')return stop('Existing files, author edits, evidence or an unsafe path require manual reconciliation.')
  if(before.status==='absent')return scope.action.update?stop('No existing spec was identified for this update.'):{status:'create'}
  if(before.data.id!==doc.id)return stop('Different document identifier.')
  if(digest(before.data)===digest(doc))return {status:'unchanged',applied:false}
  if(!scope.action.update)return stop('Existing document retained. An explicit update is required.')
  if(trace.omitted.length)return stop('Prior content is not fully represented.')
  if(before.data.phase==='approved'&&!higher(doc.version,before.data.version))return stop('Increase the version of the approved document and keep the revision unapproved.')
  if(higher(before.data.version,doc.version)||doc.phase==='approved')return stop('Do not lower a version or inherit approval.')
  return {status:'update'}
}
async function stageUpdate(job,doc){
  const {root,before,work}=job
  const destination=await fresh(join(work,'revision'))
  const files={}
  for(const name of Object.keys(before.files)){
    const bytes=await readBytes(join(docPath(root),name),24*1024*1024)
    files[name]=bytes
  }
  await writeNew(destination,files)
  const prior=await closedTree(destination)
  ensure(Object.keys(prior.files).every(name=>prior.files[name].hash===before.files[name].hash),'Prior document changed')
  const open=await openProject(destination)
  await saveProject(open,doc,{replaceSource:true})
  const next=await closedTree(destination)
  ensure(next.meta.revisions?.length===(before.meta.revisions?.length||0)+1,'History must record the preceding source')
  return destination
}
async function resume(job){
  const receipt=join(job.work,'repairs.json')
  if(!await stat(receipt))return repair(job)
  const summary=await readJSON(receipt,4*1024*1024)
  const truth=reference(job)
  ensure(summary.run===job.session.run&&summary.input===job.scope.input,'Repair receipt changed')
  const ledger=await budget(job)
  const accepted=ledger.records.filter(r=>r.run===job.session.run&&r.accepted).at(-1)
  const folder=accepted?join(job.work,'candidate-'+accepted.index):job.candidate
  const report=await verify(truth,folder,{review:job.review})
  ensure(report.source===summary.source,'Recheck the previous candidate')
  const {data:doc}=await openProject(folder)
  return {job:truth,best:{folder,doc,report},summary}
}
export async function deliver({job,best,summary}){
  const {work,scope,before,root,session}=job
  const target=docPath(root)
  const result=decision(job,best)
  ensure(!await stat(join(work,'delivery.json')),'A delivery decision already exists. Do not replay writes.')
  const difference=before.data?.id===best.doc.id?compare(before.data,best.doc):undefined
  const report=async path=>verify(job,path,{review:job.review})
  let final=best.report
  if(['update','create','unchanged'].includes(result.status)){
    ensure(!await stat(guardPath(root)),'An active or interrupted delivery needs inspection')
    ensure((await prior(root)).fingerprint===before.fingerprint,'Destination changed. Keep the new candidate separate.')
    ensure((await inventory(root,scope.action.request,scope.entry)).input===scope.input,'Source changed before delivery')
    if(result.status==='unchanged'){
      final=await report(target)
      ensure(final.status==='complete'&&final.source===best.report.source,'Existing copy requires review')
    }else{
      const folder=result.status==='update'?await stageUpdate(job,best.doc):best.folder
      const verified=await report(folder)
      if(verified.status!=='complete'||verified.source!==best.report.source){
        result.status='draft';result.applied=false;result.reason='Preflight failed'
        final=verified
      }else{
        const write=await transact(job,folder,report)
        final=write.report||verified
        delete write.report
        Object.assign(result,write)
      }
    }
  }
  const onSite=result.applied||result.status==='unchanged'
  const index=join(onSite?target:best.folder,'index.html')
  const receipt=envelope(session,{...result,quality:final.status,source:final.source,location:onSite?'docs/spec':'private',
    priorHash:before.fingerprint,layout:best.doc.layout,secondary:job.selection.secondary,repairs:summary.used,remaining:summary.remaining,
    questions:best.doc.questions,counts:final.counts,notApplicable:final.notApplicable,screen:final.screen,
    blocking:final.blocking,unverified:final.unverified,product:final.product,productTestsRun:false,difference})
  await writeNew(work,{'delivery.json':json(receipt),'final-review.json':json(final)})
  return {...receipt,index,work}
}
export async function finish(args){
  const job=await reopen(...args)
  return deliver(await resume(job))
}
