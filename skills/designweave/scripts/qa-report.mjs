import {join,relative,resolve,sep,isAbsolute} from 'node:path'
import {sha,json,ensure} from './spec-model.mjs'
import {fresh,writeNew,readBytes} from './spec-io.mjs'
import {openProject,checkProject} from './spec-project.mjs'
import {loadRun} from './qa-evidence.mjs'
import {readReviews} from './qa-review.mjs'
import {decide,compare} from './qa-decision.mjs'
import {session,summary,attempts,sessionReviews} from './qa-session.mjs'
import {separate} from './qa-plan.mjs'
import {render,aggregatePage,stylesheet,documentPage} from './qa-view.mjs'

export function aggregate(d){
  // Construct, never redact. No arbitrary keys, review contents, dates, links or identifiers.
  const counts={}
  for(const key of ['passed','failed','pending','unverified','stale','excluded'])counts[key]=d.counts[key]
  return {schemaVersion:1,status:d.status,counts,blocked:d.blocks.length,applicable:d.applicable,
    covered:d.covered,coverage:d.coverage,score:d.score}
}
async function specLinks(path,out,run){
  const links=new Map()
  if(!path)return links
  await checkProject(path)
  const project=await openProject(path)
  ensure(project.data.layout==='SP-07','Select a verified SP-07 project')
  const folder=relative(out,project.root)
  ensure(!isAbsolute(folder),'Use a local spec on the same volume')
  for(const r of run.records){
    const t=run.plan.tasks.find(t=>t.id===r.point.case)
    for(const id of t.spec||Object.values(r.trace)){
      const page={UI:'interfaces',FR:'requirements',AC:'acceptance',FLOW:'workflows'}[id.split('-')[0]]
      const file=page+'.html'
      const html=(await readBytes(join(project.root,file),16*1024*1024)).toString('utf8')
      if(html.includes('id="'+id+'"'))links.set(id,[...folder.split(sep),file].map(encodeURIComponent).join('/')+'#'+id)
      else run.errors.push({file:'SP-07 '+id,status:'unverified'})
    }
  }
  return links
}
async function assets(run,images,files){
  for(const record of run.records)for(const i of record.images){
    if(run.errors.some(e=>e.file===i.file)||images.has(i.sha))continue
    ensure(/^images\/[a-f0-9]{24}-(full|detail|background)\.png$/.test(i.file),'Invalid screenshot reference')
    const bytes=await readBytes(join(run.out,i.file),80*1024*1024)
    ensure(sha(bytes)===i.sha&&bytes.readUInt32BE(16)===i.width&&bytes.readUInt32BE(20)===i.height,'Screenshot changed during export')
    const target='images/'+i.sha+'.png'
    images.set(i.sha,target)
    files[target]=bytes
  }
}
export async function report(input,output,{root=process.cwd(),baseline,reviews,baselineReviews,work,spec,share=false}={}){
  ensure(!work||!reviews&&!baselineReviews,'Use only recorded reviews with a session')
  ensure(!baselineReviews||baseline,'Baseline reviews require baseline evidence')
  separate(root,output);separate(input,output)
  let ctx,history,source=root,expected,item
  if(work){
    ctx=await session(work,{root,recovery:true})
    history=summary(ctx)
    item=attempts(ctx).find(e=>resolve(ctx.dir,e.name,'qa')===resolve(input))
    ensure(item,'Report input is not in the session')
    expected=item.receipt
    if(item.name!=='baseline'){
      source=join(ctx.dir,item.name,'site')
      baseline=join(ctx.dir,'baseline','qa')
    }
    separate(source,output)
  }
  let run
  try{run=await loadRun(input,{root:source,expected,currentPlan:ctx?.plan})}catch{
    const dir=await fresh(output)
    const status={schemaVersion:1,status:'unverified',score:null}
    const html=documentPage('需要重新驗證','<main class="wrap"><section class="panel"><h1>證據不完整，需重新驗證</h1><p>計畫、輸入或量測紀錄無法核對。請在新目錄重新執行檢查。</p></section></main>',await stylesheet(),false)
    await writeNew(dir,{'report.html':html,'status.json':json(status)})
    return {...status,exit:2,path:join(dir,'report.html')}
  }
  let base,baseDecision,comparison=[]
  if(baseline){
    separate(baseline,output)
    try{
      base=await loadRun(baseline,{currentPlan:run.plan,expected:run.inputs.baseline})
      if(base.errors.length||base.inputs.plan!==run.inputs.plan||base.receipt.id!==run.inputs.baseline)throw Error()
      const votes=ctx?await sessionReviews(ctx,'baseline',base):baselineReviews?await readReviews(base,baselineReviews):[]
      baseDecision=decide(base,votes)
      if(baseDecision.cells.some(c=>c.rule==='VIS-01'&&!['passed','failed'].includes(c.status)))
        run.errors.push({file:'baseline-reviews',status:'unverified'})
    }catch{
      base=null
      run.errors.push({file:'baseline',status:'stale'})
    }
  }else if(run.inputs.baseline)run.errors.push({file:'baseline',status:'unverified'})
  const links=await specLinks(spec,output,run)
  let pairs=[]
  if((ctx||reviews)&&!run.errors.length){
    try{pairs=ctx?await sessionReviews(ctx,item.name,run):await readReviews(run,reviews)}
    catch{run.errors.push({file:'reviews',status:'unverified'})}
  }
  const d=decide(run,pairs)
  const images=new Map(),files={}
  if(share){
    const summary=aggregate(d)
    files['summary.json']=json(summary)
    files['report.html']=await aggregatePage(summary)
  }else{
    if(base){
      await assets(base,images,files)
      comparison=compare(baseDecision,d)
    }
    await assets(run,images,files)
    files['report.html']=await render(run,d,{base,history,images,links,comparison})
    files['decision.json']=json(d)
    files['findings.json']=json({findings:d.findings,comparison,exceptions:run.records.flatMap(r=>r.except)})
    files['manifest.json']=json({receipt:run.receipt.id,baseline:base?.receipt.id,history,
      files:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)]))})
  }
  const dir=await fresh(output)
  await writeNew(dir,files)
  return {status:d.status,score:d.score,exit:d.exit,path:join(dir,'report.html'),anonymous:share}
}
