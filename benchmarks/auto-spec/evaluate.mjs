// Run only with an independently sealed, local holdout. Never load an answer in the Skill.
import {mkdtemp,mkdir,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {manage} from '../../tools/install.mjs'
import {digest,layouts,prompt,scoreLayouts,verifySeal} from './protocol.mjs'

export async function evaluate(root,seal){
  const count=await verifySeal(root,seal)
  assert.equal(count,seal.entries)
  const read=async name=>JSON.parse(await readFile(join(root,name),'utf8'))
  const temp=await mkdtemp(join(tmpdir(),'dw-eval-'))
  try{
    const project=join(temp,'project')
    await mkdir(project)
    const {version,target}=await manage('install',project)
    const module=name=>import(pathToFileURL(join(target,'scripts',name+'.mjs')).href)
    const {rank}=await module('auto-spec-select')
    const {inventory,bindFacts}=await module('auto-spec-scope')
    const {main}=await module('auto-spec')
    const cases=await read('signals.json'),runs=[],missed=[]
    assert.equal(cases.length,seal.selection)
    for(const item of cases){
      const {key,facts}=item
      assert.match(key,/^[A-Za-z0-9_-]+$/)
      // A pure ranking trial supplies neutral, pre-verified observations. Production topic
      // validation is measured separately by the full document and export tests.
      const bound={conflicts:[],facts:[]}
      for(const f of facts){
        assert.match(f.source,/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.[A-Za-z0-9]+$/)
        const raw=await readFile(join(root,'selection',key,f.source),'utf8')
        assert.ok(raw.split(/\r?\n/)[f.line-1]?.trim())
        bound.facts.push({...f,type:'current',hash:digest(raw)})
      }
      const rankOnce=data=>rank(data,{topics:layouts.slice(8)})
      const selection=rankOnce(bound)
      const replay=rankOnce({...bound,facts:bound.facts.slice().reverse()})
      assert.equal(selection.rows.length,16)
      runs.push({key,mode:selection.mode,primary:selection.primary,secondary:selection.secondary,
        stable:JSON.stringify(replay)===JSON.stringify(selection)})
      const scope=await inventory(join(root,'selection',key),prompt)
      try{bindFacts(scope,facts)}catch{missed.push(key)}
    }
    const negative=await read('negatives.json')
    assert.equal(negative.length,seal.negatives)
    let blocked=0
    for(const request of negative){
      const route=await main(['intent',request])
      if(!route.activate&&!route.update)blocked++
    }
    // Open the key after every prediction has been recorded.
    const report=scoreLayouts(await read('answers.json'),runs)
    return {version,seal:seal.tree,files:count,observations:cases.reduce((n,c)=>n+c.facts.length,0),
      hits:report.hits,total:report.total,each:report.totals,missingSupplements:report.missing.length,
      fallbacks:report.fallback.length,stable:runs.filter(r=>r.stable).length,unbound:missed.length,
      negatives:{blocked,total:negative.length},passed:report.passed&&blocked===negative.length}
  }finally{await rm(temp,{force:true,recursive:true,maxRetries:3})}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  assert.ok(process.argv[2],'Supply the independently held evaluation directory')
  const seal=JSON.parse(await readFile(new URL('seal.json',import.meta.url)))
  const result=await evaluate(resolve(process.argv[2]),seal)
  console.log(JSON.stringify(result,null,2))
  if(!result.passed)process.exitCode=1
}
