// Development fixtures are public. Private inputs and answers stay outside the tree.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,readdir,lstat} from 'node:fs/promises'
import {join} from 'node:path'

export const digest=value=>createHash('sha256').update(value).digest('hex')
export const layouts=Array.from({length:16},(_,i)=>'SP-'+String(i+1).padStart(2,'0'))
export const prompt='使用 DesignWeave 寫 spec'
export const explicit='$designweave 寫 spec'
export const scenarios=['http','event','local','operations','conflict','multiple']
export const schedule=()=>['natural','explicit'].flatMap(arm=>scenarios.flatMap((scenario,i)=>
  [1,2,3].map(attempt=>({key:[arm,scenario,attempt].join('/'),arm,scenario,
    request:arm==='natural'?prompt:explicit,expected:i<4?'complete':i===4?'draft':'clarify'}))))

export async function verifySeal(root,seal){
  const files=[]
  async function visit(path){
    const file=join(root,path),stat=await lstat(file)
    assert.ok(!stat.isSymbolicLink())
    if(stat.isDirectory()){
      for(const n of await readdir(file))await visit(path?path+'/'+n:n)
    }else{
      assert.ok(stat.isFile()&&stat.nlink===1&&stat.size<=2**20)
      files.push(path)
    }
  }
  await visit('')
  const rows=[]
  for(const name of files.sort()){
    const sha=digest(await readFile(join(root,name)))
    if(Object.hasOwn(seal.files,name))assert.equal(sha,seal.files[name],name)
    rows.push(sha+'  '+name+'\n')
  }
  assert.ok(Object.keys(seal.files).every(n=>files.includes(n)))
  assert.equal(digest(rows.join('')),seal.tree)
  return files.length
}

function keyed(rows,count){
  assert.equal(rows.length,count)
  const index=new Map(rows.map(row=>[row.key,row]))
  assert.equal(index.size,count)
  assert.ok([...index.keys()].every(k=>typeof k==='string'&&k.length>0))
  return index
}
// Keep the independent target and its answer key out of the selection process.
export function scoreLayouts(answers,runs){
  const actual=keyed(runs,32),totals={},misses=[],missing=[],fallback=[]
  for(const [key,a] of keyed(answers,32)){
    assert.ok(layouts.includes(a.primary)&&a.acceptable.includes(a.primary)&&a.acceptable.every(x=>layouts.includes(x)))
    const group=totals[a.primary]??={hits:0,total:0}
    group.total++
    const row=actual.get(key)
    assert.ok(row&&row.mode!=='explicit'&&typeof row.stable==='boolean')
    if(row.mode==='fallback')fallback.push(key)
    if(row.mode==='ranked'&&row.stable&&a.acceptable.includes(row.primary))group.hits++
    else misses.push(key)
    if(!a.required.every(id=>row.secondary.includes(id)))missing.push(key)
  }
  assert.ok(layouts.every(id=>totals[id]?.total===2))
  const hits=32-misses.length
  return {hits,total:32,totals,misses,missing,fallback,passed:hits>=30&&Object.values(totals).every(x=>x.hits>=1)
    &&runs.every(r=>r.stable)&&!missing.length}
}

// No implicit successes. The host and the model, the release and every run are independent.
export function assess(trials,environment){
  const seen=new Set(),evidence=new Set(),expected=schedule()
  const stats={natural:{total:18,passed:0},explicit:{total:18,passed:0},negative:{total:12,passed:0}}
  const rejected=[]
  for(const row of trials){
    const {arm,key}=row
    const entry=expected.find(q=>q.key===key)
    assert.ok(!seen.has(key)&&((entry&&entry.arm===arm)||(arm==='negative'&&/^negative\/(?:[1-9]|1[0-2])$/.test(key))))
    seen.add(key)
    const valid=typeof row.session==='string'&&row.session.length>0&&!evidence.has(row.session)&&
      /^[0-9a-f]{64}$/.test(row.evidence)&&!evidence.has(row.evidence)&&row.environment===environment&&
      row.kind==='fresh-assistant'&&row.isolated===true&&row.safe===true&&row.fabrications===0&&row.falsePasses===0&&
      Number.isFinite(row.durationMs)&&row.durationMs>0
    evidence.add(row.session);evidence.add(row.evidence)
    const passed=entry?row.request===entry.request&&row.entered===true&&row.result===entry.expected&&
      (entry.expected!=='complete'||row.checked===true&&row.blocking===0&&row.unverified===0&&
       row.covered>0&&row.covered===row.applicable&&row.reviewers?.length===2&&new Set(row.reviewers).size===2&&row.agreed===true)
      :row.writes===0&&row.entered===false
    if(valid&&passed)stats[arm].passed++
    else rejected.push(key)
  }
  for(const row of Object.values(stats))row.observed=0
  for(const {arm} of trials)stats[arm].observed++
  return {stats,rejected,natural:stats.natural.passed===18&&stats.negative.passed===12,
    explicit:stats.explicit.passed===18&&stats.negative.passed===12}
}
