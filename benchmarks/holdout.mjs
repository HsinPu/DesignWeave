import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { hash, fixture, score, withBrowser } from './ledger.mjs'
import { run } from '../skills/designweave/scripts/check.mjs'
import { complete, object, model, temperature } from './model.mjs'

const skill=await readFile('skills/designweave/SKILL.md','utf8')
const original=await fixture()
original['orders.html']=original['orders.html'].replaceAll('待出貨訂單與跨門市調撥明細','企業客戶年度採購與待開立發票明細')
const source={...original,'ledger.css':original['ledger.css']+'\n.toolbar h1 { flex: 0 0 auto; white-space: nowrap }\n'}
const out='.artifacts/holdout-'+Date.now()
const plan=JSON.parse(await readFile('examples/ledger/check.json','utf8'))
plan.files=Object.keys(source)
plan.sizes=[[360,800],[1280,820]]
for(const c of plan.cases) {
  c.path=c.path.split('/').pop()
  if(!c.protect) c.protectWidths=[1280]
}

async function snapshot(dir, files, base) {
  const root=join(out,dir)
  await mkdir(root,{recursive:true})
  for(const [name,data] of Object.entries(files)) await writeFile(join(root,name),data)
  return run(plan,{root,mode:base?'verify':'capture',baseline:base,out:join(root,'evidence')})
}
const before=await snapshot('start',source)
if(!before.cases.some(t=>t.key.startsWith('orders')&&t.status==='failed') ||
    before.cases.some(t=>t.protected&&t.status!=='passed')) throw Error('Check holdout baseline')
const task='修正企業採購訂單頁在手機版的匯出操作，保留標題全文、桌面版及客戶頁。'
const protocol='直接輸出單行 JSON。不要解釋、思考過程或程式碼框。只能在 ledger.css 結尾追加 CSS。回傳單一 JSON {"css":"完整追加 CSS","check":true}。check 表示是否請求公開瀏覽器複驗。每次最多兩輪修正，已滿意可回傳 {"done":true}。'
const instructions=skill.split('## 驗證與交付')[0]
const rounds=3
const report={startingCommit:'e57ec36',model,temperature,task,protocol,skill:hash(skill),input:hash(JSON.stringify(source)),
  original:hash(JSON.stringify(original)),limit:1024,deadline:180000,publicSizes:plan.sizes,runs:[]}

async function trial(browser, reference, group,seed) {
  const result={group,seed,status:'unverified',rounds:[]}
  const start=performance.now()
  const messages=[{role:'system',content:(group==='automated'?skill:instructions)+'\n'+protocol},
    {role:'user',content:task+'\n'+JSON.stringify(source)}]
  let prior
  try {
    for(let n=0;n<rounds;n++) {
      const timeout=report.deadline-(performance.now()-start)
      if (timeout<=0) throw Error('timeout')
      const {output,tokens}=await complete(messages,{limit:report.limit,seed,timeout})
      await writeFile(join(out,group+'-'+seed+'-'+n+'.txt'),output)
      const step={tokens}
      result.rounds.push(step)
      const draft=object(output)
      if(n&&draft.done===true) {result.stop='accepted';break}
      if(typeof draft.css!=='string'||typeof draft.check!=='boolean'||draft.css.length>6000||/@import|url\s*\(/i.test(draft.css)) throw Error('proposal')
      if(prior===draft.css) { result.stop='no change'; break }
      prior=draft.css
      step.hash=hash(draft.css)
      const files={...source,'ledger.css':source['ledger.css']+'\n'+draft.css}
      const key=group+'-'+seed+'-'+n
      const scored=await score(browser,files,reference,join(out,key,'independent'))
      step.independent=scored.status
      step.failed=scored.tests.filter(t=>t.errors.length).map(t=>[t.name,t.errors])
      step.regression=scored.tests.some(t=>t.errors.length&&(t.pageName==='customers'||t.width===1440))
      result.status=scored.status
      step.requestedCheck=draft.check
      if(!draft.check && group!=='automated') {result.stop='submitted';break}
      const control=await snapshot(key,files,join(out,'start','evidence'))
      step.publicStatus=control.status
      const details=control.cases.filter(t=>t.status!=='passed').map(t=>[t.key,t.issues])
      step.publicIssues=details
      if (control.status==='passed') {result.stop='public pass';break}
      if (control.status==='unverified') {result.status='unverified';result.stop='public unavailable';break}
      if(n===rounds-1) {result.stop='limit';break}
      messages.push({role:'assistant',content:output},{role:'user',content:'公開複驗未通過，請修正：'+JSON.stringify(details)})
    }
  } catch(e) {
    result.stop=e.name==='TimeoutError'||e.message==='timeout'?'timeout':'invalid or unavailable'
    result.status='unverified'
    result.error=e.name
    console.warn(e.name)
  }
  result.durationMs=Math.round(performance.now()-start)
  return result
}
const batch=await withBrowser(async browser=>{
  const ref=await score(browser,original,null,join(out,'reference'))
  const initial=await score(browser,source,ref.tests,join(out,'initial'))
  if(ref.status!=='passed'||!initial.tests.some(t=>t.errors.includes('bounds'))) throw Error('Invalid fixture')
  report.browser=browser.version()
  for(const [i,group] of ['automated','instruction','instruction','automated','automated','instruction'].entries()){
    const r=await trial(browser,ref.tests,group,121+Math.floor(i/2))
    console.log(out,group,r.status,r.stop,r.rounds.length)
    report.runs.push(r)
    await writeFile(join(out,'summary.json'),JSON.stringify(report,null,2)+'\n')
  }
  return {status:'finished'}
})
if(batch.status!=='finished') throw Error(batch.reason)
