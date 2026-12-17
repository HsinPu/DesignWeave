// Evidence is a snapshot, never an instruction to execute another test or read a path from an imported spec.
import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {run,validate} from './check.mjs'
import {sha,digest,ensure,parse,json,testId,isId} from './spec-model.mjs'
import {directory,readBytes,readJSON,writeNew} from './spec-io.mjs'
import {esc,badge} from './spec-view.mjs'

const reportLimit=12*1024*1024, imageLimit=80*1024*1024
const hash=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v)
const planHash=p=>sha(JSON.stringify(p))
const links=s=>s.acceptance.filter(a=>a.test).map(a=>[a.id,a.test])
const key=(test,[w,h])=>test+'-'+w+'x'+h
const allowed=['passed','failed','unverified']
async function planFor(file){
  const plan=await readJSON(file)
  validate(plan)
  ensure(plan.cases.length*plan.sizes.length<=1000,'Split plans above 1000 scenarios')
  return plan
}
export async function runEvidence(root,s,file,baseline,target={}){
  ensure(!s.example,'Examples are illustrative. Use an authored spec for verification.')
  const mapping=links(s)
  ensure(mapping.length,'No test mappings. Set acceptance[].test to a case ID.')
  const plan=await planFor(file)
  for(const [id,test] of mapping)
    ensure(plan.cases.some(c=>c.id===test),'Missing test '+test+' for '+id)
  if(baseline){
    const dir=await directory(baseline)
    const base=await readJSON(join(dir,'report.json'),reportLimit)
    ensure(base?.mode==='capture'&&base.plan===planHash(plan),'Capture plan mismatch')
    for(const c of plan.cases)for(const size of plan.sizes)if(c.protect||c.protectWidths?.includes(size[0])){
      for(const phase of ['before','after'])await readBytes(join(dir,key(c.id,size)+'-'+phase+'.png'),imageLimit)
    }
  }
  const id=randomUUID(),parent=await directory(join(root,'evidence'),true),out=join(parent,id)
  const report=await run(plan,{out,baseline,mode:'verify',root:target.root,driverRoot:target.driverRoot})
  const bytes=await readBytes(join(out,'report.json'),reportLimit)
  ensure(bytes.equals(Buffer.from(json(report))),'Report changed during verification')
  const record={schemaVersion:1,id,at:new Date().toISOString(),source:digest(s),version:s.version,
    target:plan.origin?'loopback':'files',plan:planHash(plan),mapping,sizes:plan.sizes,
    tests:plan.cases.map(c=>[c.id,c.steps.length]),report:sha(bytes)}
  await writeNew(out,{'run.json':json(record)})
  return {proof:{id,sha256:sha(json(record))},report:join(out,'report.json'),status:report.status}
}

function screenshots(base,row){
  return ['before','after'].map((phase,i)=>{
    const path=row[phase]
    return path?`<a href="${base}/${path}">${i?'操作後':'操作前'}</a>`:''
  }).filter(Boolean).join('　')||'無截圖'
}
function evidence(a,proof){
  if(!proof)return ''
  const {id,version,at,platform,browser,status,rows,target,test}=proof
  const base='evidence/'+id
  const warning=status==='stale'?'<p class="notice">規格已修改。以下為上一輪的紀錄，需重新驗證。</p>':''
  const items=rows.map(r=>`<li>${r.size.join(' × ')}　${badge(r.status)}　${r.completed} / ${r.steps} 步　${screenshots(base,r)}
    ${r.reasons.length?'<p>'+esc(r.reasons.join(' · '))+'</p>':''}</li>`)
  return `<section class="proof"><h3>本機驗收紀錄</h3>${warning}<p>${esc(test)} · v${esc(version)} · ${esc(at)}<br>
    ${target==='files'?'靜態檔案':'本機試跑站'} · ${esc(platform)} · ${browser?'Chromium '+esc(browser):'無可用瀏覽器'}</p>
    <ul>${items.join('')}</ul><a href="${base}/report.json">原始結果</a>　<a href="${base}/run.json">來源與測試摘要</a></section>`
}
function checkRun(r,id){
  ensure(r?.schemaVersion===1&&r.id===id&&hash(r.source)&&hash(r.report)&&hash(r.plan)&&
    ['files','loopback'].includes(r.target)&&typeof r.at==='string'&&Number.isFinite(Date.parse(r.at)),'Invalid evidence reference')
  ensure(Array.isArray(r.sizes)&&r.sizes.length&&r.sizes.every(s=>Array.isArray(s)&&s.length===2&&
    s.every(v=>Number.isInteger(v)&&v>=160&&v<=4096))&&new Set(r.sizes.map(String)).size===r.sizes.length,'Invalid evidence sizes')
  ensure(Array.isArray(r.tests)&&r.tests.length&&r.tests.length*r.sizes.length<=1000&&
    r.tests.every(([name,n])=>typeof name==='string'&&/^[a-z][a-z0-9_-]{0,60}$/.test(name)&&Number.isInteger(n)&&n>0)&&
    new Map(r.tests).size===r.tests.length,'Invalid recorded tests')
  ensure(Array.isArray(r.mapping)&&r.mapping.length&&r.mapping.length<=250&&new Map(r.mapping).size===r.mapping.length&&
    r.mapping.every(([a,t])=>isId(a)&&testId(t)&&r.tests.some(([k])=>k===t)),'Invalid recorded mapping')
}
async function reviewRow(folder,raw,size,steps){
  ensure(allowed.includes(raw.status)&&Array.isArray(raw.issues)&&Number.isInteger(raw.completed)&&
    raw.completed>=0&&raw.completed<=steps,'Invalid test outcome')
  const reasons=raw.issues.map(i=>i.reason)
  if(raw.missingResources?.length)reasons.push('缺少資源 '+raw.missingResources.join('、'))
  if(raw.status==='unverified'&&!reasons.length)reasons.push('執行中斷，詳見原始結果')
  const row={size,steps,completed:raw.completed,status:raw.status,reasons}
  for(const phase of ['before','after'])if(raw[phase]!==undefined){
    const name=raw.key+'-'+phase+'.png'
    const bytes=await readBytes(join(folder,name),imageLimit)
    ensure(sha(bytes)===raw[phase]&&bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&
      bytes.readUInt32BE(16)===size[0]&&bytes.readUInt32BE(20)===size[1],'Damaged screenshot: '+name)
    row[phase]=name
  }
  if(row.status==='passed')ensure(!reasons.length&&row.completed===steps&&row.before&&row.after,'Incomplete passing evidence')
  if(row.status==='failed')ensure(raw.issues.length,'Missing failure reason')
  return row
}
function combined(rows){
  return rows.some(r=>r.status==='unverified')?'unverified':rows.some(r=>r.status==='failed')?'failed':'passed'
}
export async function reviewEvidence(root,s,proof,planFile){
  if(proof===undefined){
    ensure(!planFile,'No recorded evidence to compare')
    return {}
  }
  ensure(typeof proof?.id==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(proof.id),'Invalid evidence ID')
  const folder=await directory(join(root,'evidence',proof.id))
  const bytes=await readBytes(join(folder,'run.json'))
  ensure(sha(bytes)===proof.sha256,'Changed evidence reference')
  const r=parse(bytes)
  checkRun(r,proof.id)
  const raw=await readBytes(join(folder,'report.json'),reportLimit)
  ensure(sha(raw)===r.report,'Changed evidence report')
  const report=parse(raw)
  ensure(report?.version===1&&report.mode==='verify'&&report.plan===r.plan&&allowed.includes(report.status)&&
    Array.isArray(report.cases)&&report.cases.length<=r.tests.length*r.sizes.length,'Invalid verification report')
  const stale=r.source!==digest(s)||!!s.example
  if(!stale)ensure(r.version===s.version&&digest(links(s))===digest(r.mapping),'Changed test mappings')
  if(planFile){
    const plan=await planFor(planFile)
    ensure(!stale&&planHash(plan)===r.plan,'Stale specification or plan')
    ensure(plan.files,'Loopback content cannot be rechecked from files. Run verify again.')
    for(const path of plan.files)ensure(sha(await readBytes(path,imageLimit))===report.files?.['/'+path],'Stale test file: '+path)
  }
  const matrix=new Map(),results=new Map(),runs=new Map(report.cases.map(row=>[row.key,row]))
  ensure(runs.size===report.cases.length,'Duplicate test result')
  for(const [test,steps] of r.tests){
    const rows=[]
    for(const size of r.sizes){
      const name=key(test,size),row=runs.get(name)
      runs.delete(name)
      if(!row){
        ensure(report.status==='unverified','Incomplete test matrix')
        rows.push({size,steps,completed:0,status:'unverified',reasons:['未能執行，請檢查環境及原始結果']})
      }else rows.push(await reviewRow(folder,row,size,steps))
    }
    matrix.set(test,rows)
  }
  ensure(!runs.size&&combined([...matrix.values()].flat())===report.status,'Inconsistent test report')
  if(report.status!=='unverified')ensure(report.browser&&report.platform,'Missing environment')
  for(const [a,test] of r.mapping){
    if(!s.acceptance.some(v=>v.id===a&&!v.notApplicable))continue
    const rows=matrix.get(test)
    results.set(a,{id:r.id,at:r.at,version:r.version,target:r.target,platform:report.platform,browser:report.browser,
      test,status:stale?'stale':combined(rows),rows})
  }
  return {results,evidence,record:{id:r.id,at:r.at,source:r.source,target:r.target,status:stale?'stale':report.status}}
}
