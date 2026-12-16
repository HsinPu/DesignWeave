// Recalculate a private run, publishing only anonymized decisions and spatial references.
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
import {visionSet} from './vision.mjs'
import {digest,json} from '../../skills/designweave/scripts/spec-model.mjs'
import {loadRun} from '../../skills/designweave/scripts/qa-evidence.mjs'
import {visualRows,validateAnswers} from '../../skills/designweave/scripts/qa-review.mjs'

const read=async p=>JSON.parse(await readFile(p,'utf8'))
export async function scoreVision(folder,names){
  const run=await loadRun(join(folder,'observed'),{checkEngine:false})
  assert.deepEqual(run.errors,[])
  assert.equal((await read(join(folder,'index.json'))).id,run.receipt.id)
  const tasks=visionSet()
  assert.equal(tasks.length,16)
  const passes=[]
  for(const name of names){
    const dir=join(folder,name)
    const first=await read(join(dir,'first.json')),detail=await read(join(dir,'second.json'))
    validateAnswers(run,detail,first)
    assert.equal(first.kind,'model')
    const result=visualRows(run,[{first,detail}])
    const briefs=await Promise.all(['full','detail'].map(k=>read(join(dir,k,'brief.json'))))
    const order=briefs.map(b=>digest(b.items.map(i=>i.image)))
    const outcomes=result.map((r,index)=>{
      const [v]=r.actual
      const fixture=tasks[index]
      const result=v.result
      const expected=fixture.broken?'failed':'passed'
      const record=run.records.find(i=>i.point.id===r.point)
      assert.equal(record.point.case,fixture.c.id)
      return {result,correct:result===expected,rect:v.first.rect,detail:v.detail.rect}
    })
    passes.push({model:first.model,prompt:first.promptVersion,order,answers:digest({first,detail}),
      correct:outcomes.filter(o=>o.correct).length,unknown:outcomes.filter(o=>o.result==='unverified').length,outcomes})
  }
  assert.equal(new Set(passes.map(p=>p.order[0])).size,names.length)
  const agreement=tasks.filter((_,i)=>passes[0].outcomes[i].result===passes[1].outcomes[i].result).length
  const images=run.records.filter(r=>r.point.stage.id==='before').map((r,i)=>({
    profile:tasks[i].profile,broken:tasks[i].broken,full:r.images[0].sha,detail:r.images[1].sha}))
  return {schemaVersion:1,method:'Independent host model sessions, not human ratings',engine:run.inputs.engine,
    receipt:run.receipt.id,browser:run.inputs.browser,images,agreement,passes}
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1]||'.')).href)
  process.stdout.write(json(await scoreVision(process.argv[2],process.argv.slice(3))))
