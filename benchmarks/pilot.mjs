import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fixture, variant, score, withBrowser, offlinePage, hash } from './ledger.mjs'
import { model, object, complete, temperature } from './model.mjs'

const prompt='修正手機版訂單頁的匯出操作，保留桌面版排列與客戶頁既有行為。'
const protocol='你只能在 ledger.css 結尾加入 CSS。回傳單一 JSON {"css":"完整追加的 CSS","check":true}。check 為是否請求瀏覽器量測，true 可看公開結果後決定是否再改，false 直接交付。最多兩次修正，每輪提供完整追加內容，滿意時可用 {"done":true}。不要輸出其他內容。'
const deadline=180000
const limit=640
const skill=await readFile('skills/designweave/SKILL.md','utf8')
const cut=skill.indexOf('## 驗證與交付')
if (cut<0) throw Error('Missing experiment split')
const groups={baseline:'',instruction:skill.slice(0,cut),verify:skill}
let state=230417
const order=[0,1,2].flatMap(()=>{
  const block=Object.keys(groups)
  for(let i=block.length-1;i>0;i--) {
    state=(Math.imul(state,1664525)+1013904223)>>>0
    const j=Math.floor((state/2**32)*(i+1))
    ;[block[i],block[j]]=[block[j],block[i]]
  }
  return block
})
const out='.artifacts/pilot'
const original=await fixture()
const broken=variant(original,'overflow')

async function observe(browser, files) {
  const observations=[]
  for(const [name,width,height] of [['orders',390,844],['customers',390,844],['orders',1440,900]]) {
    const page=await offlinePage(browser,files,width,height)
    try {
      await page.goto('https://fixture.test/'+name+'.html')
      observations.push(await page.evaluate(async () => {
        await document.fonts.ready
        const b=document.querySelector('button'), title=document.querySelector('h1')
        return {page:document.body.dataset.page,width:innerWidth,contentWidth:document.documentElement.scrollWidth,
          button:b.getBoundingClientRect().toJSON(),title:[title.clientWidth,title.scrollWidth,title.offsetHeight]}
      }))
    } finally {await page.context().close()}
  }
  return observations
}

async function attempt(browser, reference, group, seed, index) {
  const folder=join(out,String(index))
  await mkdir(folder,{recursive:true})
  const messages=[
    {role:'system',content:groups[group]+'\n'+protocol},
    {role:'user',content:prompt+'\n'+JSON.stringify(broken)}
  ]
  const run={group,seed,index,status:'unverified',rounds:[]}
  const start=performance.now()
  let previous
  for(let i=0;i<=2;i++) {
    try {
      const remaining=deadline-(performance.now()-start)
      if(remaining<=0) throw Error('timeout')
      const {output,...usage}=await complete(messages,{seed,limit,timeout:remaining})
      const record={...usage,round:i}
      run.rounds.push(record)
      await writeFile(join(folder,i+'.txt'),output)
      const draft=object(output)
      if (i && draft.done===true) {run.stop='accepted';break}
      if(typeof draft.css!=='string'||draft.css.length>6000||typeof draft.check!=='boolean'||
        /@import|url\s*\(/i.test(draft.css)) throw Error('invalid proposal')
      const files={...broken,'ledger.css':broken['ledger.css']+'\n'+draft.css}
      record.check=draft.check
      record.css=draft.css
      if (previous===draft.css) {run.stop='no change';break}
      previous=draft.css
      // The private verdict is recorded separately and never goes into messages.
      const result=await score(browser,files,reference,join(folder,'score-'+i))
      record.failed=result.tests.filter(t=>t.errors.length).map(t=>[t.name,t.errors])
      record.status=run.status=result.status
      record.regression=result.tests.some(t=>(t.pageName==='customers'||t.width===1440)&&t.errors.length)
      if (!draft.check || i===2) {run.stop=draft.check?'limit':'submitted';break}
      const observation=await observe(browser,files)
      messages.push({role:'assistant',content:output},{role:'user',content:'公開瀏覽器量測：'+JSON.stringify(observation)})
    } catch (err) {
      run.stop=err.name==='TimeoutError'||err.message==='timeout'?'timeout':'invalid or unavailable'
      run.status='unverified'
      console.warn(group,run.stop,err.name)
      break
    }
  }
  run.durationMs=Math.round(performance.now()-start)
  run.tokens=run.rounds.some(r=>r.tokens===null)||!run.rounds.length?null:run.rounds.reduce((n,r)=>n+r.tokens,0)
  return run
}

const batch=await withBrowser(async browser=>{
  const ref=await score(browser,original,null,join(out,'reference'))
  const before=await score(browser,broken,ref.tests,join(out,'initial'))
  if (ref.status!=='passed'||!before.tests.some(t=>t.width===390&&t.errors.includes('bounds')))
    throw Error('Invalid fixture')
  const report={model,temperature,limit,deadline,chromium:browser.version(),reference:ref.source,source:before.source,
    skill:hash(skill),input:prompt,protocol,groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,hash(v)])),runs:[]}
  for (const [index,group] of order.entries()) {
    const run=await attempt(browser,ref.tests,group,81+Math.floor(index/3),index)
    console.log(index,group,run.status,run.stop,run.tokens)
    report.runs.push(run)
    await writeFile(join(out,'summary.json'),JSON.stringify(report,null,2)+'\n')
  }
  return {status:'finished'}
})
if (batch.status!=='finished') throw Error(batch.reason)
