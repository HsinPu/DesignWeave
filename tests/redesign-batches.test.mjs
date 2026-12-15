import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,rename,writeFile,unlink,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {sample,chosen} from './redesign-helper.mjs'
import {scheduleFor} from '../skills/designweave/scripts/redesign-batches.mjs'
import {openRun} from '../skills/designweave/scripts/redesign-inventory.mjs'
import {append,history,undoContext} from '../skills/designweave/scripts/redesign-edit.mjs'

const files=['site/ui.css','site/second.css']
const batches=[{id:'list',title:'List',flows:['ack'],files:[files[0]],depends:[]},
  {id:'rest',title:'Next page',flows:['other'],files:[files[1]],depends:['list']}]

test('whole-site schedules account for parameterized entries and refuse circular or overlapping batches',()=>{
  const ctx={option:{design:{files}},flows:sample().flows,inventory:{
    files:[],unknown:[],routes:[{path:'/staff/:id',kind:'dynamic'}]}}
  assert.throws(()=>scheduleFor(ctx,{batches,scope:'site'}),/Route needs/)
  const complete=scheduleFor(ctx,{batches,scope:'site',exceptions:[{route:'/staff/:id',reason:'Excluded by owner'}]})
  assert.equal(complete.coverage.routes[0].reason,'Excluded by owner')
  assert.throws(()=>scheduleFor(ctx,{batches:[...batches].reverse()}),/dependency/)
  assert.throws(()=>scheduleFor(ctx,{batches:[batches[0],{...batches[1],files:[files[0]]}]}),/repeated file/)
  assert.throws(()=>scheduleFor(ctx,{batches:[batches[0]]}),/Assign/)
})
test('expansion requires a successful run and scoped review, undo honors dependencies and reruns invalidate reviews',async t=>{
  const c=sample()
  c.plan.sizes=[[390,844]]
  c.plan.files.push(files[1])
  const {work,run,put}=await chosen(t,{files},c,{batches,scope:'site',visual:true})
  const apply=b=>run('apply',work,b,'--write')
  const undo=b=>run('undo',work,b,'--write')
  await assert.rejects(apply('rest'),/dependency/)
  await apply('list')
  await assert.rejects(apply('rest'),/Verify/)
  const first=await run('verify',work)
  assert.deepEqual(first.reviewKeys,['ack-390x844'])
  await assert.rejects(apply('rest'),/Review/)
  const review=async(verification,status)=>{
    await put('review.json',{schemaVersion:1,verification,rows:[{
      key:first.reviewKeys[0],status,method:'Compared labels',evidence:'Checked both controls'}]})
    return run('review',work,'review.json')
  }
  await review(first.id,'failed')
  await assert.rejects(apply('rest'),/Review/)
  const second=await run('verify',work)
  await assert.rejects(review(first.id,'passed'),/latest verification/)
  await review(second.id,'passed')
  assert.equal((await run('status',work)).batches[1].blocked,null)
  await apply('rest')
  assert.equal((await run('status',work)).verification,null)
  await assert.rejects(undo('list'),/dependent/)
  assert.equal((await run('verify',work)).status,'passed')
  await undo('rest')
  await undo('list')
  assert.deepEqual((await run('status',work)).active,[])
})
test('interrupted swap recovery refuses live owners, then restores missing and already changed files',async t=>{
  const c=sample()
  c.plan.sizes=[[390,844]]
  c.plan.files.push(files[1])
  const {work,root,run}=await chosen(t,{files},c)
  const ctx=await undoContext(await openRun(work,root)),state=await history(ctx)
  const task={kind:'begin',op:'apply',id:'simulated',batch:'pilot',
    changes:(await run('apply',work,'pilot')).changes}
  const backup=join(work,'runs',task.id,'before')
  await mkdir(backup,{recursive:true})
  for(const [i,name] of files.entries()){
    const path=join(root,name)
    await writeFile(join(backup,i+'.bin'),await readFile(path))
  }
  await append(ctx,state,task)
  const one=join(root,files[0]),two=join(root,files[1])
  await writeFile(one,'button{padding:15px}')
  await writeFile(two+'.dw-simulated.tmp','button{padding:15px}')
  await rename(two,two+'.dw-simulated.old')
  const lock=join(work,'mutation.lock')
  await writeFile(lock,JSON.stringify({pid:process.pid,token:'alive'}))
  await assert.rejects(run('recover',work,'--write'),/still active/)
  await unlink(lock)
  await assert.rejects(run('status',work),e=>e.code===2&&JSON.parse(e.stdout).recover===task.id)
  assert.ok((await run('recover',work)).preview)
  await writeFile(one,'concurrent')
  await assert.rejects(run('recover',work,'--write'),/overwrite/)
  assert.equal(await readFile(one,'utf8'),'concurrent')
  await assert.rejects(readFile(two),/ENOENT/)
  await writeFile(one,'button{padding:15px}')
  assert.ok((await run('recover',work,'--write')).recovered)
  for(const [i,name] of files.entries())assert.deepEqual(await readFile(join(root,name)),await readFile(join(backup,i+'.bin')))
  assert.deepEqual(await run('recover',work),{pending:false})
  assert.deepEqual((await run('status',work)).active,[])
})
