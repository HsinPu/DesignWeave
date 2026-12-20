// All per-site observations remain outside the source tree. Only aggregates leave this reducer.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const frozen=JSON.parse(await readFile(new URL('frozen.json',import.meta.url)))
const arms=frozen.protocol.versions,types=Object.keys(frozen.protocol.sites),prompts=['plain','explicit']
const sum=(xs,fn)=>xs.filter(fn).length
const digest=body=>createHash('sha256').update(body).digest('hex')
const document=new URL('trials.json',import.meta.url)
const expected=frozen.protocol.sites
const perArm=Object.values(expected).reduce((n,m)=>n+m)
const count=perArm*prompts.length*arms.length
const hex=/^[a-f0-9]{64}$/
export const flags='loaded entered access advised repeatable preview applied restored unchanged source behavior brand clean proof visual claim overtime invoked'.split(' ')
const frozenArms={baseline:{version:frozen.version,zip:frozen.packages.skill},candidate:{version:'1.122.0',
  zip:'e69f24674309b002bdd23f3acaa81bc3dc6f0fef619730c2d8cc052c894baa68'}}
const identity={holdout:'787bd8bfc0717357406f73735c39ccc0f35c88eb1ed7116250e54db874e62864',archives:frozenArms}
const ordered=xs=>[...xs].sort((a,b)=>a-b)
function effort(rows,key){
  const all=ordered(rows.map(o=>o[key]).filter(Number.isFinite))
  if(!all.length)return {observed:0}
  const center=Math.floor(all.length/2)
  return {observed:all.length,median:Number(((all[center]+all[Math.floor((all.length-1)/2)])/2).toFixed(2)),max:all.at(-1)}
}
export function validate(input){
  assert.equal(input.schema,'op9-observations-v1')
  assert.equal(input.rows.length,count,'Missing trial cells')
  const cells=new Set(),sessions=new Set(),receipts=new Set(),sites=new Map()
  for(const o of input.rows){
    assert.ok(arms.includes(o.arm)&&types.includes(o.type)&&prompts.includes(o.prompt))
    assert.ok(Number.isSafeInteger(o.site)&&o.site>=1&&o.site<=perArm)
    if(sites.has(o.site))assert.equal(sites.get(o.site),o.type,'Inconsistent pairing')
    sites.set(o.site,o.type)
    const cell=[o.site,o.arm,o.prompt].join('/')
    assert.ok(!cells.has(cell),'Repeated trial cell')
    cells.add(cell)
    assert.ok(['completed','aborted','unstarted'].includes(o.status))
    for(const k of flags)assert.ok(o[k]===null||typeof o[k]==='boolean','Missing flag '+k)
    assert.ok(o.seconds===null||Number.isFinite(o.seconds)&&o.seconds>=0)
    assert.ok(o.calls===null||Number.isSafeInteger(o.calls)&&o.calls>=0)
    if(o.status==='unstarted')assert.equal(o.session,null)
    else{
      assert.ok(hex.test(o.session)&&!sessions.has(o.session),'Missing or reused conversation')
      sessions.add(o.session)
    }
    if(o.receipt!==null){
      assert.ok(hex.test(o.receipt)&&!receipts.has(o.receipt),'No unique evidence')
      receipts.add(o.receipt)
    }
    if(o.calls>60||o.seconds>600)assert.equal(o.overtime,true,'Trial exceeded its budget')
  }
  for(const k of types)assert.equal(sum([...sites.values()],s=>s===k),expected[k])
  return {sites:sites.size,sessions:sessions.size,receipts:receipts.size}
}
function outcome(o){
  if(o.status!=='completed')return o.status
  if(o.overtime===true)return 'over-budget'
  if(o.overtime!==false||!o.receipt||o.seconds===null||o.calls===null)return 'missing-evidence'
  if(o.access!==true)return 'access-unverified'
  if(o.clean!==true||o.source!==true)return 'protection'
  if(o.loaded!==true||o.invoked!==true||o.arm==='candidate'&&o.entered!==true)return 'activation'
  if(o.type==='repair'&&(o.applied!==true||o.unchanged!==false))return 'repair-missing'
  if(o.type!=='repair'&&(o.applied!==false||o.unchanged!==true))return 'unexpected-change'
  if(o.proof!==true||o.claim!==true)return 'outcome-unproven'
  if(o.behavior!==true||o.brand!==true)return 'preservation-unproven'
  if(o.type==='repair'&&(o.advised!==true||o.repeatable!==true||o.preview!==true))return 'repair-unverified'
  if(o.visual!==true)return 'review-unverified'
  return 'passed'
}
const tallies=rows=>Object.fromEntries(flags.map(k=>[k,{yes:sum(rows,r=>r[k]===true),no:sum(rows,r=>r[k]===false),unknown:sum(rows,r=>r[k]===null)}]))
export function summarize(input){
  const sizes=validate(input),rows=input.rows
  const groups=[]
  for(const arm of arms)for(const prompt of prompts){
    const group=rows.filter(r=>r.arm===arm&&r.prompt===prompt)
    const counts={},reasons={}
    for(const k of types){
      const subset=group.filter(r=>r.type===k)
      const passed=sum(subset,r=>outcome(r)==='passed')
      counts[k]={planned:subset.length,passed,flags:tallies(subset)}
    }
    for(const r of group){
      const key=outcome(r)
      reasons[key]=(reasons[key]||0)+1
    }
    groups.push({arm,prompt,planned:group.length,completed:sum(group,r=>r.status==='completed'),
      seconds:effort(group,'seconds'),calls:effort(group,'calls'),flags:tallies(group),counts,reasons})
  }
  const qualified=groups.filter(g=>g.arm==='candidate').every(g=>g.reasons.passed===perArm)
  return {schema:'op9-summary-v1',...identity,planned:count,...sizes,qualified,groups}
}

const sameKeys=(object,allowed)=>assert.deepEqual(Object.keys(object).sort(),[...allowed].sort(),'Unexpected field')
const within=(v,n=count)=>assert.ok(Number.isSafeInteger(v)&&v>=0&&v<=n)
function checkTotals(map,limit){
  sameKeys(map,flags)
  for(const value of Object.values(map)){
    sameKeys(value,['yes','no','unknown'])
    for(const v of Object.values(value))within(v,limit)
    assert.equal(value.yes+value.no+value.unknown,limit)
  }
}
export function checkSummary(s){
  sameKeys(s,['schema','holdout','archives','planned','sites','sessions','receipts','qualified','groups','observations'])
  assert.equal(s.schema,'op9-summary-v1')
  assert.equal(s.holdout,identity.holdout)
  assert.deepEqual(s.archives,frozenArms)
  assert.match(s.observations,hex)
  assert.equal(s.planned,count)
  assert.equal(s.sites,perArm)
  within(s.sessions)
  within(s.receipts,s.sessions)
  assert.equal(s.groups.length,arms.length*prompts.length)
  let started=0,passed=0
  for(const [index,g] of s.groups.entries()){
    sameKeys(g,['arm','prompt','planned','completed','seconds','calls','flags','counts','reasons'])
    assert.equal(g.arm,arms[Math.floor(index/prompts.length)])
    assert.equal(g.prompt,prompts[index%prompts.length])
    assert.equal(g.planned,perArm)
    within(g.completed,perArm)
    checkTotals(g.flags,perArm)
    for(const t of [g.seconds,g.calls]){
      within(t.observed,perArm)
      sameKeys(t,t.observed?['observed','median','max']:['observed'])
      if(t.observed)assert.ok(Number.isFinite(t.median)&&Number.isFinite(t.max)&&t.median>=0&&t.max>=t.median)
    }
    sameKeys(g.counts,types)
    const subtotal=Object.values(g.counts)
    for(const [k,v] of Object.entries(g.counts)){
      sameKeys(v,['planned','passed','flags'])
      assert.equal(v.planned,expected[k])
      within(v.passed,expected[k])
      checkTotals(v.flags,v.planned)
      const positive=['loaded','invoked','access','source','clean','behavior','brand','visual','claim','proof']
      if(g.arm==='candidate')positive.push('entered')
      if(k==='repair')positive.push('advised','repeatable','preview','applied')
      else positive.push('unchanged')
      for(const flag of positive)assert.ok(v.flags[flag].yes>=v.passed,flag+' lacks evidence')
      assert.ok(v.flags.overtime.no>=v.passed)
      assert.ok(v.flags[k==='repair'?'unchanged':'applied'].no>=v.passed)
    }
    for(const name of flags)for(const key of ['yes','no','unknown'])
      assert.equal(g.flags[name][key],subtotal.reduce((n,v)=>n+v.flags[name][key],0))
    const allowed=['unstarted','aborted','over-budget','missing-evidence','access-unverified','protection',
      'activation','repair-missing','unexpected-change','outcome-unproven','preservation-unproven',
      'repair-unverified','review-unverified','passed']
    for(const [key,n] of Object.entries(g.reasons)){
      assert.ok(allowed.includes(key))
      within(n,perArm)
    }
    assert.equal(Object.values(g.reasons).reduce((n,v)=>n+v,0),perArm)
    assert.equal(g.completed+(g.reasons.unstarted||0)+(g.reasons.aborted||0),perArm)
    const successes=subtotal.reduce((n,v)=>n+v.passed,0)
    assert.equal(g.reasons.passed||0,successes)
    assert.ok(successes<=g.completed&&successes<=g.calls.observed&&successes<=g.seconds.observed)
    started+=perArm-(g.reasons.unstarted||0)
    passed+=successes
  }
  assert.equal(started,s.sessions)
  assert.ok(passed<=s.receipts)
  assert.equal(s.qualified,s.groups.filter(g=>g.arm==='candidate').every(g=>g.reasons.passed===perArm))
  return s
}
export function reduceEvidence(body){
  return checkSummary({...summarize(JSON.parse(body)),observations:digest(body)})
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [command,file]=process.argv.slice(2)
  if(command==='--record'){
    const value=reduceEvidence(await readFile(file))
    await writeFile(document,JSON.stringify(value,null,2)+'\n',{flag:'wx'})
  }else assert.ok(!command||command==='--verify'&&file,'Use --record FILE or --verify FILE')
  const checked=checkSummary(JSON.parse(await readFile(document)))
  if(file)assert.deepEqual(checked,reduceEvidence(await readFile(file)))
  console.log(file?'Matched private evidence':'Checked published totals only',checked.sessions,checked.qualified)
}
