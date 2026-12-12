// Compare matched label counts and the production ranker on the same eligible source pool.
// Read judgments only in scoring. No labeled data is shipped in the skill.
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {interpret,loadIndex,lookup,rank,textBudget} from '../skills/designweave/scripts/cases.mjs'

const hash=data=>createHash('sha256').update(data).digest('hex')
const frozen='42675eaa71f47197bb4c07ca7d5b1f634719782034e9711ea7bf775530bf5faa'
const file=new URL('./fixtures/case-queries.json',import.meta.url)
const bytes=x=>Buffer.byteLength(JSON.stringify(x)+'\n')
const actions=item=>[...new Set(item.states.flatMap(s=>s.actions))]

function keyword(index,input,q){
  if(input.skip)return {schemaVersion:1,status:'skipped',reason:'user',access:'none',items:[],uncovered:[]}
  if(input.projectRule)return {schemaVersion:1,status:'project-rule',reason:'project-rule',access:'none',items:[],uncovered:[]}
  const items=[]
  for(const entry of index.entries){
    if(index.revoked.includes(entry.id)||!q.requiredDevices.every(key=>entry.devices.includes(key)))continue
    const available=actions(entry)
    if(q.excludeActions.some(key=>available.includes(key)))continue
    const adds=available.filter(key=>q.actions.includes(key))
    const score=adds.length+Number(entry.page===q.page)+Number(entry.industry===q.industry)+
      q.style.filter(s=>entry.style.includes(s)).length+Number(entry.devices.includes(q.primaryDevice))
    if(score)items.push({...entry,adds,score})
  }
  items.sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0))
  return items.length?{status:'matched',items:items.slice(0,q.limit)}:{status:'no-match',items:[],reason:'no-task'}
}

function score(index,row,answer,q,ms){
  const {id,lang,allowed=[],needs=[],status}=row
  const {items}=answer
  const result={id,lang,status:answer.status,ranking:items.map(i=>i.id),ms:+ms.toFixed(3),
    bytes:bytes(answer),errors:[]}
  if(answer.reason)result.reason=answer.reason
  if(result.bytes>textBudget)result.errors.push('over-budget')
  if(status){
    const expected=status==='skipped'?'user':status==='project-rule'?status:'no-task'
    if(items.length||status!==answer.status||answer.reason!==expected)result.errors.push('wrong-abstention')
    return result
  }
  const seen=new Set(), families=new Set()
  result.irrelevant=[]
  for(const item of items){
    const entry=index.entries.find(e=>e.id===item.id)
    const pool=actions(entry)
    if(!allowed.includes(item.id))result.irrelevant.push(item.id)
    if(families.has(entry.family))result.errors.push('duplicate-family')
    if(!q.requiredDevices.every(d=>entry.devices.includes(d))||index.revoked.includes(item.id)||
        q.excludeActions.some(k=>pool.includes(k)))result.errors.push('forbidden')
    if(!item.adds.some(key=>!seen.has(key)))result.errors.push('redundant')
    for(const key of item.adds){
      if(!pool.includes(key)||!actions(item).includes(key)||!q.actions.includes(key))result.errors.push('false-match')
      else seen.add(key)
    }
    families.add(entry.family)
  }
  result.top1=allowed.includes(result.ranking[0])
  result.top3=result.ranking.slice(0,3).some(k=>allowed.includes(k))
  result.missed=needs.filter(k=>!seen.has(k))
  result.coverage=1-result.missed.length/needs.length
  if(!result.top3)result.errors.push('miss')
  if(result.missed.length)result.errors.push('incomplete')
  if(result.irrelevant.length)result.errors.push('irrelevant')
  return result
}

function totals(positive,negative){
  const n=positive.length
  const total=positive.flatMap(r=>r.ranking).length
  const irrelevant=positive.flatMap(r=>r.irrelevant).length
  const hits=rows=>({n:rows.length,top1:rows.filter(r=>r.top1).length,top3:rows.filter(r=>r.top3).length})
  const langs=Object.fromEntries([...new Set(positive.map(r=>r.lang))].map(lang=>
    [lang,hits(positive.filter(r=>r.lang===lang))]))
  const coverage=positive.reduce((sum,r)=>sum+r.coverage,0)/n
  const abstain=negative.filter(r=>!r.errors.length).length
  const errors=[...positive,...negative].flatMap(r=>r.errors)
  const count=key=>errors.filter(e=>e===key).length
  const violations=Object.fromEntries(['duplicate-family','redundant','forbidden','false-match','over-budget'].map(k=>[k,count(k)]))
  const pass=hits(positive).top3>=20&&coverage>=.8&&total>0&&irrelevant/total<=.1&&
    !Object.values(violations).some(Boolean)&&abstain===12
  return {...hits(positive),langs,coverage,abstain,total,irrelevant,violations,pass}
}

export async function evaluate(){
  const data=await readFile(file)
  assert.equal(hash(data),frozen,'Keep the original held-out queries unchanged')
  const {positives,negatives}=JSON.parse(data)
  const {catalog,signature}=await loadIndex()
  assert.equal(positives.length,24)
  assert.equal(negatives.length,12)
  assert.equal(new Set([...positives,...negatives].map(r=>r.id)).size,36)
  assert.ok(new Set(catalog.entries.map(e=>e.family)).size>=8)
  for(const row of positives){
    const scope=catalog.entries.filter(item=>row.allowed.includes(item.id))
    assert.equal(scope.length,row.allowed.length,row.id)
    assert.ok(row.needs.length&&row.needs.every(k=>scope.some(e=>actions(e).includes(k))),row.id)
  }
  const report={schemaVersion:1,catalogVersion:catalog.catalogVersion,queries:frozen,index:signature.indexSha256,
    timing:'ms for shared interpretation + in-memory ranking, excludes index I/O'}
  for(const method of ['keyword','action']){
    async function run(rows){
      const results=[]
      for(const row of rows){
        const before=performance.now()
        const q=interpret(row.input,catalog.taxonomy)
        const out=method==='keyword'?keyword(catalog,row.input,q):
          (row.input.skip||row.input.projectRule?keyword(catalog,row.input,q):rank(catalog,q))
        const elapsed=performance.now()-before
        if(method==='action')assert.deepEqual(out,await lookup(row.input),row.id)
        results.push(score(catalog,row,out,q,elapsed))
      }
      return results
    }
    const positive=await run(positives),negative=await run(negatives)
    report[method]={summary:totals(positive,negative),positive,negative}
  }
  return report
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const report=await evaluate()
  for(const name of ['keyword','action']){
    console.log(name,report[name].summary)
    if(name==='action')for(const row of [...report.action.positive,...report.action.negative])
      if(row.errors.length)console.log(row.id,row.errors,row.missed||[],row.ranking)
  }
  if(process.argv.includes('--save'))await writeFile(new URL('./results/case-search.json',import.meta.url),
    JSON.stringify(report,null,2)+'\n')
  if(!report.action.summary.pass)process.exitCode=1
}
