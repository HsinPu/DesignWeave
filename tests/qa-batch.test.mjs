import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {chosen,sample} from './redesign-helper.mjs'
import {planFor} from '../benchmarks/qa/site.mjs'
import {report} from '../skills/designweave/scripts/qa-report.mjs'
import {batch,apply} from '../skills/designweave/scripts/qa-apply.mjs'
import {copyInputs,startSession} from '../skills/designweave/scripts/qa-session.mjs'
import {repair,selectRound} from '../skills/designweave/scripts/qa-repair.mjs'
import {openRun} from '../skills/designweave/scripts/redesign-inventory.mjs'
import {selected} from '../skills/designweave/scripts/redesign-selection.mjs'
import {snapshot} from '../skills/designweave/scripts/qa-plan.mjs'

test('Q7 | the approved implementation uses existing redesign selection, batch and SP-07 evidence',async t=>{
  const contract=sample()
  contract.plan.sizes=[[390,844]]
  const project=await chosen(t,{},contract)
  const plan={...planFor(contract.plan),mode:'implement',writable:['site/ui.css']}
  const ctx=await selected(await openRun(project.work,project.root))
  const dir=await mkdtemp(join(tmpdir(),'dw-qa-batch-'))
  const work=join(dir,'session'),candidate=join(dir,'candidate')
  const options={root:project.root,driverRoot:process.cwd()}
  const original=await readFile(join(project.root,'site/ui.css'))
  await copyInputs(candidate,(await snapshot(plan,ctx.site)).assets)
  await startSession(plan,work,options)
  const result=await repair(work,{...options,candidate,reason:'QA of selected redesign'})
  assert.equal(result.status,'passed',JSON.stringify(result))
  const resultPage=await report(join(work,'round-1/qa'),join(dir,'proof'),{root:project.root,work,spec:ctx.specDir})
  assert.equal(resultPage.exit,0)
  const markup=await readFile(resultPage.path,'utf8')
  for(const anchor of ['workflows.html#FLOW-ack','interfaces.html#UI-ack','requirements.html#FR-ack','acceptance.html#AC-ack'])
    assert.ok(markup.includes(anchor),anchor)
  const {approval}=await selectRound(work,options,'round-1')
  const write={...options,approval,write:true}
  await assert.rejects(apply(work,write),/approved redesign batch/)
  const id=project.picked.batches[0]
  assert.equal((await batch(work,{...options,approval},project.work,id)).preview,true)
  const applied=await batch(work,write,project.work,id)
  assert.equal(applied.verification.status,'passed')
  assert.ok(applied.verification.spec.endsWith('index.html'))
  await project.run('undo',project.work,id,'--write')
  assert.deepEqual(await readFile(join(project.root,'site/ui.css')),original)
})
