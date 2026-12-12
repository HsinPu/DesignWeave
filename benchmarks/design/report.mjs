// The decision uses all attempts, with each product counted only once for visual preference.
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile,writeFile} from 'node:fs/promises'
import {gate} from './criteria.mjs'
import {modes,briefs,order} from './prompt.mjs'

const count=(rows,condition)=>rows.filter(condition).length
const tally=entries=>Object.fromEntries([...new Set(entries)].sort().map(k=>[k,count(entries,x=>x===k)]))
const sum=(rows,value)=>rows.reduce((s,row)=>s+value(row),0)
export function median(values){
  if(!values.length||values.some(x=>!Number.isFinite(x)||x<=0))return null
  const sorted=values.toSorted((a,b)=>a-b)
  return (sorted[Math.floor((values.length-1)/2)]+sorted[Math.floor(values.length/2)])/2
}
function stats(rows){
  assert.equal(rows.length,gate.n)
  const issues=r=>[...r.errors,...r.conflicts.map(key=>'require-'+key),...r.flags,
    ...r.checks.flatMap(c=>[...c.issues,...(c.protected==='passed'?[]:[c.protected])])]
  for(const row of rows){
    assert.equal(row.pass,row.checks.length===2&&!issues(row).length)
    if(row.checks.length)assert.deepEqual(row.checks.map(c=>c.width),[390,1440])
  }
  const checks=rows.flatMap(r=>r.checks)
  return {n:rows.length,success:count(rows,r=>r.pass),
    operation:count(rows,r=>r.checks.length===2&&!r.checks.some(c=>c.issues.length)),
    protected:count(checks,c=>c.protected==='passed'),protectedTotal:checks.length,
    conflicts:count(rows,r=>r.conflicts.length),copyFlags:count(rows,r=>r.flags.length),
    unverified:count(rows,r=>r.checks.length!==2),issues:tally(rows.flatMap(r=>[...new Set(issues(r))])),
    warnings:tally(rows.flatMap(r=>r.warnings)),declaredUse:count(rows,r=>r.uses.length),
    images:sum(rows,r=>r.read.images.length),imageBytes:sum(rows,r=>sum(r.read.images,i=>i.bytes)),
    maxCaseBytes:Math.max(...rows.map(r=>r.read.caseBytes)),
    ms:median(rows.map(r=>r.ms)),tokens:median(rows.map(r=>r.tokens)),
    input:median(rows.map(r=>r.input)),completion:median(rows.map(r=>r.completion))}
}

export function preference(mapping,ballot,candidate,base){
  assert.equal([...mapping].sort().join(''),'ABC')
  assert.ok(/^\d([=>]\d){2}$/.test(ballot))
  const tiers=ballot.split('>').map(x=>x.split('='))
  assert.equal(tiers.flat().sort().join(''),'123')
  const rank=mode=>tiers.findIndex(row=>row.includes(String(mapping.indexOf(mode)+1)))
  return Math.sign(rank(base)-rank(candidate))
}

function vote(task,position,votes,candidate,base){
  const all=votes.reviewers.map(judge=>preference(votes.order[task][position],judge.scores[task][position],candidate,base))
  assert.equal(all.length,2)
  return all[0]===all[1]?all[0]:0
}

const change=(v,r)=>v===null||r===null?null:v/r-1
export function decide(a,b,wins){
  const msGrowth=change(b.ms,a.ms),tokenGrowth=change(b.tokens,a.tokens)
  const cost=[msGrowth,tokenGrowth].every(v=>v!==null&&v<=gate.maxGrowth)
  const safe=b.protected===gate.n*2&&!b.conflicts&&!b.copyFlags&&!b.unverified
  const quality=b.success>=a.success&&(b.success-a.success>=gate.extra||wins>=gate.wins)
  return {msGrowth,tokenGrowth,cost,safe,quality,promote:cost&&safe&&quality}
}

export function summarize(report,votes){
  const results=report.results
  assert.equal(results.length,72)
  assert.deepEqual(results.map(r=>[r.task,r.mode,r.repeat,r.seed]),order().map(r=>[r.task.id,r.mode,r.repeat,r.seed]))
  assert.equal(new Set(votes.reviewers.map(r=>r.id)).size,2)
  const groups=Object.fromEntries(modes.map(mode=>[mode,stats(results.filter(r=>r.mode===mode))]))
  function compare(candidate,base){
    const perTask=briefs.map(({id})=>{
      const rounds=[0,1].map(i=>vote(id,i,votes,candidate,base))
      const successes=mode=>results.filter(r=>r.task===id&&r.mode===mode).map(r=>Number(r.pass))
      return {id,rounds,outcome:Math.sign(rounds[0]+rounds[1]),agreedRounds:rounds[0]===rounds[1],
        candidate:successes(candidate),baseline:successes(base)}
    })
    const wins=count(perTask,t=>t.outcome===1)
    const loss=count(perTask,t=>t.outcome===-1)
    return {candidate,base,wins,ties:perTask.length-wins-loss,loss,
      sameOutcome:count(perTask,t=>t.agreedRounds),...decide(groups[base],groups[candidate],wins),perTask}
  }
  const summary=compare('B','A'),full=compare('C',summary.promote?'B':'A')
  // Secondary analysis only. The T06 brief says rounded without naming a radius token.
  // Show the result if the radius check is omitted, leaving the predeclared decision unchanged.
  const withoutT06Radius=Object.fromEntries(modes.map(mode=>[mode,count(results,r=>
    r.mode===mode&&(r.pass||r.task==='T06'&&r.conflicts.join(',')==='corners'&&
      !r.errors.length&&!r.flags.length&&r.checks.length===2&&
      r.checks.every(c=>!c.issues.length&&c.protected==='passed')))]))
  return {groups,summary,full,withoutT06Radius,recommended:full.promote?'C':summary.promote?'B':'A'}
}

const read=async path=>JSON.parse(await readFile(path,'utf8'))
const target=new URL('../results/design-trial.json',import.meta.url)
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const name=process.argv[2]
  let result
  if(name){
    assert.ok(/^trial-[a-z0-9-]+$/.test(name))
    const root=resolve('.artifacts',name)
    const report=await read(join(root,'measured.json'))
    const votes={order:await read(join(root,'map.json')),reviewers:await read(join(root,'reviews.json'))}
    const summary=summarize(report,votes)
    result={...report,votes,summary}
    if(process.argv[3]==='--save'){
      // One line per anonymous receipt, with no responses, credentials, prompt bodies or local paths.
      const {results,...meta}=result
      const out=JSON.stringify(meta,null,2).slice(0,-2)+',\n  "results": [\n    '+
        results.map(row=>JSON.stringify(row)).join(',\n    ')+'\n  ]\n}\n'
      assert.deepEqual(JSON.parse(out),result)
      await writeFile(target,out)
    }
  }else{
    result=await read(target)
    assert.deepEqual(summarize(result,result.votes),result.summary)
  }
  const {groups,summary,full,withoutT06Radius,recommended}=result.summary
  const compact=({perTask,...rest})=>rest
  console.log({groups,summary:compact(summary),full:compact(full),withoutT06Radius,recommended})
}
