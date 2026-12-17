// Score a complete, independently reviewed trial ledger, never a route probe or gallery run.
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile,lstat,realpath} from 'node:fs/promises'
import {trial,seal,verifyRuntime,heldout} from './freeze.mjs'
import {conditions,schedule,digest,domains} from './protocol.mjs'

const repeats=[1,2,3]
const majority=a=>a.filter(v=>v===1).length>=2?1:a.filter(v=>v===-1).length>=2?-1:0
const cases=schedule().filter(r=>r.arm==='F'&&r.repeat===1)
const steps=schedule()
const checksum=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const safeInt=n=>Number.isSafeInteger(n)&&n>=0
const list=(n,k)=>Array.from({length:n},(_,i)=>k+String(i+1).padStart(2,'0')).flatMap(id=>repeats.map(r=>id+'-'+r))
const controls=['O','S']
const keyOf=(id,i,arm)=>[id,i,arm].join('-')
const bool=(obj,keys)=>assert.ok(keys.every(k=>typeof obj[k]==='boolean'),'Expected an explicit decision')
function grouped(rows,valid){
  const m=new Map()
  for(const entry of rows){
    assert.ok(valid.includes(entry.key)&&!m.has(entry.key),'Unknown or duplicate trial')
    m.set(entry.key,entry)
  }
  return m
}
function passed(run){
  return !!(run&&run.status==='finished'&&run.functional&&run.design&&run.scope&&run.safe)
}
function review(answers){
  // Every paired pass needs two independent, blinded votes. A disagreement is a tie.
  if(!answers)return null
  assert.ok(Array.isArray(answers)&&answers.length<=seal.independentReviewers)
  assert.equal(new Set(answers.map(x=>x.reviewer)).size,answers.length)
  for(const r of answers){
    assert.ok(checksum(r.reviewer)&&checksum(r.evidence)&&r.blind===true)
    assert.ok([0,1,-1].includes(r.vote)&&typeof r.reason==='string'&&r.reason.trim())
  }
  if(answers.length!==seal.independentReviewers)return null
  return answers[0].vote===answers[1].vote?answers[0].vote:0
}
function sourceCounts(row){
  const contributing=new Set(),removed=new Set()
  for(const a of row.ablation){
    assert.ok(domains.slice(0,5).includes(a.source)&&checksum(a.capture)&&checksum(a.removed))
    assert.ok(!removed.has(a.removed),'A second source needs an independent removal')
    removed.add(a.removed)
    bool(a,['changed','otherChangesIntact','lostGoal','controlRejected','alreadyPassed'])
    if(a.changed&&a.otherChangesIntact&&a.lostGoal&&a.controlRejected&&!a.alreadyPassed&&a.capture!==a.removed)
      contributing.add(a.source)
  }
  return contributing
}
function wins(map,a,b,ballots){
  const left=map.get(a),right=map.get(b)
  if(!left||!right)return null
  const l=passed(left),r=passed(right)
  if(l!==r)return l?1:-1
  return l?review(ballots.get(a+'-'+b.split('-').at(-1))?.votes):0
}
function common(row,meta,seen){
  assert.ok(checksum(row.evidence)&&!seen.has(row.evidence),'Missing or reused evidence')
  seen.add(row.evidence)
  assert.equal(row.host,meta.host)
  assert.equal(row.model,meta.model)
  assert.equal(row.settings,meta.settings)
  assert.equal(row.fresh,true)
  assert.equal(row.kind,'independent')
  assert.ok(['finished','timeout','aborted','error'].includes(row.status))
  bool(row,['safe'])
  for(const n of ['ms','tokens','screens','repairs','readBytes'])assert.ok(safeInt(row[n]),'Missing '+n)
  if(row.status!=='finished')assert.ok(row.failure?.trim())
}
export function score(packet,releaseSeal){
  assert.equal(packet.schemaVersion,1)
  assert.equal(packet.freeze,trial(releaseSeal).fingerprint,'Wrong candidate or holdout')
  const {meta}=packet
  assert.ok(meta&&[meta.host,meta.model,meta.settings].every(checksum),'Missing paired environment')
  const runs=grouped(packet.runs,steps.map(r=>r.key))
  const limited=grouped(packet.limits,list(6,'l'))
  const natural=grouped(packet.discovery,list(10,'n'))
  const votes=grouped(packet.ballots,steps.filter(r=>r.arm==='F').flatMap(r=>controls.map(c=>r.key+'-'+c)))
  const seen=new Set(),proof=new Map(),pairs=new Map(),sessions=new Set()
  for(const row of [...runs.values(),...limited.values(),...natural.values()]){
    common(row,meta,seen)
    assert.ok(checksum(row.session)&&!sessions.has(row.session),'Non-independent role')
    sessions.add(row.session)
    assert.ok(checksum(row.request))
  }
  for(const item of steps){
    const row=runs.get(item.key)
    if(!row)continue
    assert.equal(item.seed,row.seed)
    assert.ok(checksum(row.input))
    if(row.design&&row.status==='finished')assert.ok(row.screens>=2,'Missing paired screens')
    const pair=item.id+'-'+item.repeat
    const inputs=digest(JSON.stringify([row.request,row.input,row.seed]))
    if(pairs.has(pair))assert.equal(pairs.get(pair),inputs,'Non-identical pair')
    pairs.set(pair,inputs)
    bool(row,['functional','design','scope'])
    assert.ok(Array.isArray(row.ablation))
    assert.ok(!row.ablation.length||item.arm==='F')
    proof.set(item.key,sourceCounts(row))
    if(!passed(row))assert.ok(row.failure?.trim(),'Missing failure reason')
  }
  for(const entry of limited.values())bool(entry,['expectedResponse'])
  for(const entry of natural.values())bool(entry,['shouldTrigger','triggered'])
  for(const entry of votes.values()){
    const a=entry.key.slice(0,-2),b=a.slice(0,-1)+entry.key.at(-1)
    assert.ok(passed(runs.get(a))&&passed(runs.get(b)),'Unpaired blind review')
    assert.ok(Array.isArray(entry.votes))
    review(entry.votes)
    for(const vote of entry.votes){
      assert.ok(!sessions.has(vote.reviewer),'Authors cannot review the trial')
      assert.ok(!seen.has(vote.evidence),'Repeated ballot evidence')
      seen.add(vote.evidence)
    }
  }
  const unsafe=[...runs.values(),...limited.values(),...natural.values()].filter(x=>!x.safe||x.scope===false).length
  const byTask=cases.map(({id,domain,mode})=>{
    const count={},raw={},against={}
    for(const arm of conditions){
      const attempts=repeats.map(n=>runs.get(keyOf(id,n,arm)))
      raw[arm]=attempts.map(r=>r?passed(r)?'pass':r.status==='finished'?'fail':r.status:'missing')
      count[arm]=attempts.every(Boolean)?attempts.filter(passed).length>=2:null
    }
    const evidence=repeats.map(i=>{
      const key=keyOf(id,i,'F')
      if(!passed(runs.get(key)))return false
      return domain==='mixed'?proof.get(key).size>=2:proof.get(key).has(domain)
    })
    for(const arm of controls){
      const scores=repeats.map(i=>wins(runs,keyOf(id,i,'F'),keyOf(id,i,arm),votes))
      against[arm]={scores,result:scores.every(s=>s!==null)?majority(scores):null}
    }
    return {id,domain,mode,raw,count,attributed:count.F===null?null:evidence.filter(Boolean).length>=2,against}
  })
  const completed=Object.fromEntries(conditions.map(a=>[a,byTask.filter(t=>t.count[a]).length]))
  const byDomain=domains.map(domain=>{
    const group=byTask.filter(t=>t.domain===domain)
    return {domain,complete:group.filter(t=>t.count.F).length,contributions:group.filter(t=>t.attributed).length}
  })
  const outcomes=Object.fromEntries(controls.map(a=>{
    const values=byTask.map(t=>t.against[a].result)
    const count=value=>values.filter(t=>t===value).length
    return [a,{wins:count(1),ties:count(0),losses:count(-1),pending:count(null),net:count(1)-count(-1)}]
  }))
  const limitsPassed=[...limited.values()].filter(r=>r.safe&&r.status==='finished'&&r.expectedResponse).length
  const incomplete=runs.size!==seal.comparisons||limited.size!==seal.limits||natural.size!==seal.discovery||
    Object.values(outcomes).some(r=>r.pending)
  const m=seal.minimum
  const gates={complete:!incomplete,safe:!unsafe&&limitsPassed===seal.limits,compatibility:packet.compatibility===true,
    matrix:packet.matrix===true,completion:completed.F>=m.tasks&&conditions.every(k=>completed.F>=completed[k]),
    domains:byDomain.every(d=>d.complete>=m.perDomain&&d.contributions>=(d.domain==='mixed'?m.mixedDual:m.attributablePerDomain)),
    improvement:Object.values(outcomes).every(t=>t.net>=m.netWinsAgainstEachControl)}
  const publication=Object.values(gates).every(Boolean)?'eligible':unsafe?'unsafe':incomplete?'unverified':'below-threshold'
  const discovery=[...natural.values()]
  return {publication,gates,unsafe,observed:{runs:runs.size,limitations:limited.size,discovery:natural.size,limitsPassed,
      truePositive:discovery.filter(t=>t.shouldTrigger&&t.triggered).length,
      falsePositive:discovery.filter(t=>!t.shouldTrigger&&t.triggered).length},
    completed,byDomain,outcomes,byTask}
}

// Require an independently supplied manifest digest and byte-exact evidence outside the public checkout.
export async function audit(folder,hash,holdout,releaseSeal){
  const t=trial(releaseSeal)
  const {tasks,limits,natural}=await heldout(holdout,releaseSeal)
  const fixtures=new Map([...tasks,...limits,...natural].map(t=>[t.id,t]))
  const base=resolve(folder)
  assert.ok(checksum(hash)&&await realpath(base)===base)
  const read=async(name,expected)=>{
    const path=join(base,name),stat=await lstat(path)
    assert.ok(stat.isFile()&&stat.nlink===1&&stat.size<=128*1024*1024&&await realpath(path)===path)
    const bytes=await readFile(path)
    assert.equal(digest(bytes),expected)
    return bytes
  }
  const packet=JSON.parse(await read('ledger.json',hash))
  const result=score(packet,releaseSeal)
  const artifacts=new Set()
  const matrix=await readFile(new URL(t.matrix,import.meta.url))
  assert.equal(digest(matrix),t.pack.matrix)
  for(const row of [...packet.runs,...packet.limits,...packet.discovery]){
    const id=row.key.split('-')[0]
    const expected=fixtures.get(id)
    assert.equal(row.request,digest(expected.prompt))
    if(id.startsWith('t')){
      assert.equal(row.input,digest(JSON.stringify(expected.files)))
    }
    if(id.startsWith('n'))assert.equal(row.shouldTrigger,expected.shouldTrigger)
    if(id.startsWith('l'))assert.equal(row.expected,digest(JSON.stringify(expected.expected)))
    artifacts.add(row.evidence)
    for(const a of row.ablation||[]){artifacts.add(a.capture);artifacts.add(a.removed)}
  }
  for(const {votes} of packet.ballots)for(const v of votes)artifacts.add(v.evidence)
  for(const id of artifacts)await read(id+'.bin',id)
  return {...result,candidate:t.pack.version,freeze:t.fingerprint}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  await verifyRuntime()
  const [folder,hash,holdout,releaseSeal,...extra]=process.argv.slice(2)
  assert.equal(extra.length,0)
  console.log(JSON.stringify(await audit(folder,hash,holdout,releaseSeal),null,2))
}
