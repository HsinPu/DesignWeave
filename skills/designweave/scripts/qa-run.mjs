import {join} from 'node:path'
import {readdir} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {run,validate} from './check.mjs'
import {inventory} from './redesign-inventory.mjs'
import {trace} from './redesign-contract.mjs'
import {ensure,digest,sha} from './spec-model.mjs'
import {fresh,readBytes,writeNew,directory} from './spec-io.mjs'
import {driver,matrix,separate,gaps,snapshot,defaults} from './qa-plan.mjs'
import {finding} from './qa-layout.mjs'
import {inspectPoint} from './qa-browser.mjs'
import {inspectColors,compareComponents,sampleBackground} from './qa-color.mjs'
import {replay} from './qa-task.mjs'
import {engine,loadRun,sealRun} from './qa-evidence.mjs'

const idOf=r=>r.point.id
export function allowance(plan){
  const {points}=matrix(plan)
  return points.length*(plan.design?.sampleBackground?2:1)+points.filter(p=>p.checks.includes('VIS-01')).length+
    (plan.data==='synthetic'?2*plan.check.sizes.length*plan.check.cases.length:0)
}
async function shoot(out,plan,record,{page,task},data,browser){
  const {point}=record
  const options={animations:'disabled',scale:'css',mask:[],maskColor:'#101318',timeout:10000}
  for(const selector of plan.masks||[]){
    const mask=page.locator(selector)
    ensure(await mask.count()>0,'Missing mask')
    options.mask.push(mask)
  }
  const size=await page.evaluate(()=>[document.scrollingElement.scrollWidth,document.scrollingElement.scrollHeight])
  ensure(size[0]*size[1]<=16000000&&Math.max(...size)<=16384,'Full-page capture limit')
  async function save(kind,bytes,offset=[0,0]){
    const file='images/'+point.id+'-'+kind+'.png'
    await writeNew(out,{[file]:bytes})
    record.images.push({file,kind,sha:sha(bytes),id:randomUUID(),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),offset})
  }
  await save('full',await page.screenshot({...options,fullPage:true}))
  if(plan.design?.sampleBackground){
    const bytes=await page.screenshot({...options,fullPage:true,style:'*,*::before,*::after{-webkit-text-fill-color:transparent!important;text-shadow:none!important}'})
    await save('background',bytes)
    await sampleBackground(browser,bytes,data)
  }
  if(point.checks.includes('VIS-01')){
    const loc=page.locator(task.review.selector)
    if(await loc.count()!==1||!await loc.isVisible()){record.gaps.push('review-region');return}
    const box=await loc.evaluate(e=>{
      const b=e.getBoundingClientRect()
      return [Math.floor(b.left+scrollX),Math.floor(b.top+scrollY),Math.ceil(b.width),Math.ceil(b.height)]
    })
    const [x,y,width,height]=box
    if(x<0||y<0||width<=0||height<=0||x+width>size[0]+1||y+height>size[1]+1){record.gaps.push('invalid-review-region');return}
    await save('detail',await page.screenshot({...options,clip:{x,y,width,height}}),[x,y])
  }
}
function compareProtected(records,base,inputs){
  for(const after of records.filter(r=>r.point.checks.includes('REG-02'))){
    const rows=after.rows
    for(const r of records.filter(r=>r.point.session===after.point.session)){
      const other=base?.records.find(b=>idOf(b)===idOf(r))
      if(!base){
        rows.push(finding('REG-02',r.images.length&&!r.gaps.length?'passed':'unverified','reference-only'))
        continue
      }
      if(base.errors.length||base.inputs.browser!==inputs.browser||base.inputs.platform!==inputs.platform||
        !other?.images.length||other.gaps.length||!r.images.length||r.gaps.length||
        other.rows.some(i=>i.rule==='REG-01'&&i.status!=='passed')){
        rows.push(finding('REG-02','unverified','invalid-reference'))
        continue
      }
      const same=other.images[0].sha===r.images[0].sha&&digest(other.facts)===digest(r.facts)
      rows.push(finding('REG-02',same?'passed':'failed','protected-state',{target:r.point.stage.id},
        r.images[0].sha,other.images[0].sha))
    }
  }
}
async function original(plan,options,records,inputs,files){
  const {root,driverRoot,out,origin}=options
  const checks=join(out,'checks')
  const check=origin?{...plan.check,origin}:plan.check
  const report=await run(check,{root,driverRoot,out:checks,mode:'capture'})
  inputs.original=report.status
  for(const name of await readdir(checks))files['checks/'+name]=sha(await readBytes(join(checks,name),80*1024*1024))
  for(const r of records.filter(r=>r.point.stage.id==='after')){
    const result=report.cases.find(c=>c.key===r.point.key)
    const status=result?.status||'unverified'
    r.rows.push(finding('REG-01',status,'original-check',{target:r.point.case},result?.issues))
  }
}
export async function measure(plan,{root=process.cwd(),out,driverRoot=root,baseline,origin,deadline,limit}={}){
  const started=Date.now(),m=matrix(plan),budget={...defaults,...plan.budget}
  deadline=Math.min(deadline??Infinity,started+budget.seconds*1000)
  const cap=Math.min(limit??Infinity,budget.screens)
  await directory(root)
  separate(root,out)
  if(origin){ensure(plan.check.origin,'Expected a compiled plan');validate({...plan.check,origin})}
  const base=baseline?await loadRun(baseline,{currentPlan:plan}):null
  if(base){
    ensure(base.inputs.plan===m.id&&!base.inputs.baseline,'Use the original baseline for this plan')
    if(plan.check.origin)ensure((origin||plan.check.origin)!==base.inputs.origin,'Use a separate compiled origin')
  }
  out=await fresh(out)
  const coverage=gaps(plan,await inventory(root))
  const files={},inputs={schemaVersion:1,started:new Date(started).toISOString(),engine:await engine(),
    plan:m.id,baseline:base?.receipt.id||null,origin:origin||plan.check.origin||null,
    node:process.version,platform:process.platform,browser:null,coverage,cells:m.cells,source:null,screens:0}
  const records=m.points.map(point=>({point,trace:trace({id:point.case}),rows:[],images:[],advice:[],except:[],gaps:[]}))
  const block=kind=>coverage.missing.push({kind,value:'unverified'})
  let browser,source
  try{
    try{
      source=await snapshot(plan,root)
      inputs.source=source.id;inputs.hashes=source.hashes
    }catch{block('source')}
    if(plan.data!=='confirm'&&source){
      try{
        browser=await driver(driverRoot).chromium.launch()
        inputs.browser=browser.version()
      }catch{block('browser')}
    }
    if(browser){
      const env={browser,plan,assets:source.assets,origin}
      for(const r of records){
        const point=r.point
        const cost=1+Number(point.checks.includes('VIS-01'))+Number(!!plan.design?.sampleBackground)
        if(Date.now()>=deadline||inputs.screens+cost>cap){r.gaps.push('budget');continue}
        inputs.screens+=cost
        try{
          const observed=await inspectPoint({...env,point},async(data,ctx)=>{
            await inspectColors(ctx.page,plan,data)
            await shoot(out,plan,r,ctx,data,browser)
          })
          Object.assign(r,observed.result,{loaded:observed.loaded})
          r.gaps.push(...observed.gaps)
        }catch{r.gaps.push('incomplete-stage')}
      }
      for(const r of records.filter(r=>r.point.stage.id==='after')){
        if(Date.now()>=deadline||r.gaps.includes('budget'))continue
        const before=records.find(b=>b.point.session===r.point.session&&b.point.stage.id==='before')
        r.paths=await replay({...env,point:r.point})
        for(const path of r.paths)for(const row of path.rows)(row.rule==='TXT-01'?before:r).rows.push(row)
      }
      compareComponents(records,plan)
      const cost=2*plan.check.sizes.length*plan.check.cases.length
      if(plan.data!=='synthetic')block('original-check-needs-synthetic-input')
      else if(Date.now()>=deadline||inputs.screens+cost>cap)block('original-check-budget')
      else{
        inputs.screens+=cost
        await original(plan,{root,driverRoot,out,origin},records,inputs,files)
      }
      compareProtected(records,base,inputs)
      if((await snapshot(plan,root)).id!==inputs.source)block('source-changed')
      if(Date.now()>deadline)block('timeout')
    }
  }finally{await browser?.close()}
  inputs.elapsedMs=Date.now()-started
  const receipt=await sealRun(out,plan,inputs,records,files)
  return {out,receipt,plan,inputs,records,errors:[]}
}
export function observedSummary({inputs,records,receipt}){
  const missing=records.filter(r=>r.gaps.length||r.point.checks.some(k=>!r.rows.some(row=>row.rule===k))).length
  const failures=records.flatMap(r=>r.rows.filter(x=>x.status==='failed').map(x=>({point:r.point.id,rule:x.rule,why:x.why})))
  const unknown=missing||inputs.coverage.missing.length||records.some(r=>r.rows.some(x=>x.status==='unverified'))
  return {receipt:receipt.id,points:records.length,missing,coverage:inputs.coverage,failures,
    screens:inputs.screens,exit:failures.length?1:unknown?2:0}
}
