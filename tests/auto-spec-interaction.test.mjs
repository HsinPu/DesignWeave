import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {manage} from '../tools/install.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fixture,localCase} from './auto-spec-fixture.mjs'
import {inventory} from '../skills/designweave/scripts/auto-spec-scope.mjs'
import {compose} from '../skills/designweave/scripts/auto-spec-author.mjs'
import {audit} from '../skills/designweave/scripts/auto-spec-audit.mjs'
import {preflight} from '../skills/designweave/scripts/auto-spec-work.mjs'
import {markupEvidence} from '../skills/designweave/scripts/auto-spec-markup.mjs'
import {probes,checkProbes} from '../skills/designweave/scripts/auto-spec-crosscheck.mjs'
import {messageSpec} from '../skills/designweave/scripts/spec-writing.mjs'
import {validateSpec} from '../skills/designweave/scripts/spec-model.mjs'
import {renderSpec} from '../skills/designweave/scripts/spec-render.mjs'

const source=`<!doctype html>
<button>Archive edition</button>
<output role="status" aria-live="polite" aria-atomic="true"></output>
<dialog><p>Archive this edition?</p>
<button autofocus>Cancel</button><button>Archive</button></dialog>
<script>
const [open,back,confirm]=document.querySelectorAll("button")
const decision=document.querySelector("dialog")
open.onclick=()=>decision.showModal()
back.onclick=()=>decision.close()
confirm.onclick=()=>{decision.close();document.querySelector("output").textContent="Archived"}
</script>`
async function example(t){
  const c=await localCase(t)
  await writeFile(join(c.root,'index.html'),source)
  c.scope=await inventory(c.root,c.request)
  const b=c.brief
  b.title='版本封存'
  b.summary='選擇是否保留目前版本。'
  b.goals=['開啟並檢查封存選項。']
  b.audience=['編輯']
  b.architecture=[{title:'版本工具列',detail:'原生控制項與對話框。'}]
  b.input=c.scope.input
  b.screens=[{id:'UI-01',title:'編輯',detail:'工具列、訊息與決策',regions:['版本工具列']}]
  b.facts=[{id:'E1',source:'index.html',line:2,end:11,claim:'原生對話框可取消或確認封存，確認後顯示 Archived，取消按鈕有 autofocus。',attributes:{component:'版本工具列',behavior:'選擇封存或取消',keyboard:'聚焦後以 Enter 啟用按鈕'}}]
  b.rules=[{id:'FR-01',screen:'UI-01',title:'封存前確認',region:1,facts:['E1'],checks:[
    {id:'AC-01',given:'編輯中',when:'開啟封存選項',then:'確認框待決，初始焦點在取消。'},
    {id:'AC-02',given:'等待確認',when:'按取消',then:'取消並返回編輯。'},
    {id:'AC-03',given:'等待確認',when:'按封存',then:'確認封存並更新狀態。'}]}]
  const moves=[['編輯','封存確認'],['封存確認','編輯'],['封存確認','完成']]
  b.journeys=[{id:'FL-01',title:'版本處置',moves:moves.map(([from,to],i)=>({from,to,actor:'編輯',check:'AC-0'+(i+1)}))}]
  await c.save(b)
  return c
}
const jobFor=c=>({scope:c.scope,...compose(c.scope,c.brief)})

test('AS9 | keep only literal HTML announcement attributes and structural dialog counts',()=>{
  const s=`<!-- <p role="alert"></p> -->
<script>const x='<p aria-live="assertive">';</script>
<template><dialog><button></button></dialog><p role=status></p></template>
<textarea><output role=status>Preview</output></textarea>
<div data-tooltip=" aria-live='polite' " data-role="log"></div>
<p role="alert" id="ignore-xyz" title=">">Unpublished</p>
<dialog id="dont-record"><input type="button"><button>Other</button></dialog>
<output ROLE=STATUS aria-live='off' aria-atomic="true"></output>`
  const result=markupEvidence(s,'index.html')
  assert.deepEqual(result.markup,[
    {kind:'announcement',line:6,tag:'p',tokens:['role="alert"']},
    {kind:'dialog',line:7,choices:2},
    {kind:'announcement',line:8,tag:'output',tokens:['role="status"','aria-live="off"','aria-atomic="true"']}
  ])
  assert.doesNotMatch(JSON.stringify(result),/ignore-xyz|dont-record|Unpublished/)
  assert.deepEqual(markupEvidence(s,'example.md'),{})
  assert.deepEqual(markupEvidence('<i aria-live="{dynamic}"></i>','a.html'),{})
  assert.equal(markupEvidence('<p role="alert"></p>'.repeat(70),'app.htm').markupLimited,true)
})

test('AS9 | tie announcements to actual lines and block dropped or ungrounded settings',async t=>{
  const c=await example(t),job=jobFor(c)
  const {doc}=job
  assert.match(doc.screens[0].detail,/role="status" aria-live="polite" aria-atomic="true"/)
  assert.match(renderSpec(doc)['interfaces.html'],/aria-live=&quot;polite&quot;/)
  const result=audit(job,doc)
  assert.deepEqual(result.counts.announcements,{applicable:1,covered:1})
  assert.deepEqual(result.issues,[])
  const copy=structuredClone(doc)
  copy.screens[0].detail=copy.screens[0].detail.replace('polite','off')
  assert.ok(audit(job,copy).issues.some(i=>i.code==='announcement-evidence'))
  c.brief.facts[0].line=4
  const missed=jobFor(c)
  assert.ok(audit(missed,missed.doc).issues.some(i=>i.code==='announcement-evidence'))
})

test('AS9 | trace open, cancel and confirm across split paths and demand separate source readbacks',async t=>{
  const c=await example(t)
  const view=await preflight(c.root,c.request,c.file)
  assert.equal(view.markup.length,2)
  assert.deepEqual(view.counts.dialogs,{applicable:1,covered:1})
  const job=jobFor(c),plan=probes(job)
  assert.equal(plan.length,3)
  assert.deepEqual(plan.map(p=>p.paths[0].check),['AC-01','AC-02','AC-03'])
  const answers=plan.map(({id,paths},i)=>({id,check:paths[0].check,path:paths[0].path,fact:'E1',verdict:'match',note:'核對結果 '+i}))
  const matched=()=>{
    const results=[]
    checkProbes(job,answers,(_,pass)=>results.push(pass))
    return results
  }
  assert.deepEqual(matched(),[true,true,true])
  answers[2].path=answers[1].path
  assert.deepEqual(matched(),[true,true,false])
})

test('AS9 | collapsed decisions, duplicate effects and absent choice links do not confirm a modal',async t=>{
  const c=await example(t)
  for(const mutate of [
    b=>b.journeys[0].moves.splice(1,1),
    b=>{b.rules[0].checks[2].then=b.rules[0].checks[1].then},
    b=>{b.journeys[0].moves[2].effect=b.rules[0].checks[1].then},
    b=>{b.journeys[0].moves=[{actor:'編輯',from:'編輯',to:'處理後',check:'AC-03',event:'先取消、重新開啟後確認封存'}]}
  ]){
    const brief=structuredClone(c.brief)
    mutate(brief)
    const job=jobFor({...c,brief})
    assert.ok(audit(job,job.doc).issues.some(i=>i.code==='dialog-branches'))
  }
})

test('AS9 | scope event files and blank record headers without loading private or populated tables',async t=>{
  const c=await fixture(t,{'index.html':'<main>Catalog</main>','events.json':'{"channel":"edition"}',
    'orders.messages.yaml':'topic: order.completed','topics.yml':'kind: notice',
    'columns.csv':'Item ID,Day,Check_Result\n','template.csv':'item,total\nA,17',
    'register.csv':'id,=CMD()', 'private/events.json':'{"secret":"never shown"}',
    'webhooks.json':'{"accessToken":"protected-example-value"}','readings.csv':'site,value\nA,24',
    'events-actual.json':'{"data":"unrelated"}'})
  const names=c.scope.files.map(f=>f.source)
  for(const n of ['events.json','orders.messages.yaml','topics.yml','columns.csv'])assert.ok(names.includes(n),n)
  for(const n of ['template.csv','register.csv','private/events.json','webhooks.json','readings.csv','events-actual.json'])assert.ok(!names.includes(n),n)
  assert.ok(c.scope.issues.includes('nonempty-or-unsupported-table'))
  assert.ok(c.scope.issues.includes('sensitive-or-binary'))
  const row=c.scope.files.find(f=>f.source==='columns.csv')
  assert.equal(row.kind,'contract')
  assert.ok(row.hints.some(h=>h.kind==='columns'&&h.count===3))
  assert.doesNotMatch(JSON.stringify(c.scope),/protected-example|never shown|Check_Result|unrelated/)
})

test('AS9 | preserve versioned AsyncAPI message names, map keys and operation pointers without widening field names',async t=>{
  const c=await localCase(t)
  const {doc}=jobFor(c),refs=['AC-01']
  const name='print-job.ready.v2'
  const event={id:'EV-01',type:'event',title:'Job ready',intent:'Status update',refs,channel:'print.jobs.v2',
    name,action:'receive',correlation:'ticket',fields:[{name:'ticket',type:'string',required:true,rule:'Correlation',example:'j7'}],
    retry:'Redelivery uses the same ticket.',deliveries:[{eventId:'e2',revision:2,result:'Accepted',reason:'New ticket',refs}]}
  const spec={...doc,writing:[event]}
  validateSpec(spec)
  const snapshot=JSON.parse(JSON.stringify(messageSpec(doc,event)))
  assert.equal(snapshot.channels.stream.messages[name].name,name)
  assert.ok(renderSpec(spec)['index.html'].includes(name))
  const pointer=snapshot.operations['receive'+name].messages[0].$ref
  assert.equal(pointer,'#/channels/stream/messages/'+name)
  assert.deepEqual(pointer.slice(2).split('/').reduce((o,k)=>o[k],snapshot),snapshot.channels.stream.messages[name])
  const invalidField=structuredClone(spec)
  invalidField.writing[0].fields[0].name='ticket.value'
  assert.throws(()=>validateSpec(invalidField),/invalid field name/)
  for(const unsafe of ['job#ref','mail/notice','x~1y','event.','queue..message','.name','__proto__','a'.repeat(129)]){
    assert.throws(()=>validateSpec({...doc,writing:[{...event,name:unsafe}]}),/event name/)
  }
})

test('AS9 | a site collection with two documented products and no primary needs scope',async t=>{
  const c=await fixture(t,{'README.md':'These are two independent site projects. Neither is the primary site.',
    'store/README.md':'Shop controller','club/README.md':'Reader club',
    'store/routes.json':'{}','club/events.json':'{}'})
  assert.equal(c.scope.status,'choose-entry')
  assert.deepEqual(c.scope.entries,['club/README.md','store/README.md'])
  const one=await inventory(c.root,c.request,'club/README.md')
  assert.equal(one.status,'ready')
  assert.ok(one.files.some(f=>f.source==='club/events.json'))
  assert.ok(!one.files.some(f=>f.source.startsWith('store/')))
})

test('AS9 | installed browser output retains live settings and refuses a merged decision',
  {skip:process.env.DW_SPEC_BROWSER!=='1'?'Needs a system Chromium browser':false,timeout:220000},async t=>{
    for(const combined of [false,true]){
      const c=await example(t)
      const {target}=await manage('install',c.root)
      const run=(...args)=>JSON.parse(execFileSync(process.execPath,[join(target,'scripts/auto-spec.mjs'),...args],
        {cwd:c.root,encoding:'utf8',timeout:160000,windowsHide:true}))
      c.brief.input=run('scan','.',c.request).input
      if(combined)c.brief.journeys[0].moves=[{from:'操作區',to:'操作完成',actor:'編輯',
        event:'開啟對話框，取消後再開啟並確認',check:'AC-03'}]
      await c.save(c.brief)
      const args=['.',c.request,c.file,c.work]
      const draft=run('draft',...args)
      const checks=c.brief.rules[0].checks.map(a=>({id:a.id,verdict:'match',note:'固定資料 · '+a.when}))
      const probes=draft.probes.map(({id,paths})=>({id,path:paths[0].path,check:paths[0].check,
        fact:paths[0].facts[0],verdict:'match',note:'固定路徑 · '+id}))
      await writeFile(join(c.work,'readback.json'),JSON.stringify({input:draft.input,source:draft.source,checks,probes}),{flag:'wx'})
      const receipt=run('finish',...args)
      const report=JSON.parse(await readFile(join(c.work,'final-review.json'),'utf8'))
      assert.equal(receipt.applied,!combined,JSON.stringify(report.issues))
      assert.equal(receipt.screen.views,80)
      assert.equal(receipt.screen.printed,8)
      assert.equal(receipt.screen.keyboard,8)
      assert.equal(receipt.counts.announcements.covered,1)
      assert.equal(receipt.counts.dialogs.covered,combined?0:1)
      assert.equal(receipt.productTestsRun,false)
      const path=join(c.root,'docs/spec/interfaces.html')
      if(combined){
        assert.equal(receipt.quality,'draft')
        assert.ok(report.issues.some(i=>i.code==='dialog-branches'))
        await assert.rejects(readFile(path),{code:'ENOENT'})
      }else{
        assert.equal(receipt.quality,'complete')
        assert.equal(receipt.counts.probes.covered,3)
        assert.match(await readFile(path,'utf8'),/role=&quot;status&quot; aria-live=&quot;polite&quot;/)
      }
      assert.equal(await readFile(join(c.root,'index.html'),'utf8'),source)
    }
})
