// Input-only comparison. Upstream instructions are local text samples.
// No upstream code, shell commands, model-provided JS or external assets run.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {model,temperature,complete} from './model.mjs'
import {hash,withBrowser,offlinePage,fixture,score,variant} from './ledger.mjs'

const sources={
  "anthropic": "https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/SKILL.md",
  "taste": "https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill/SKILL.md",
  "uipro": "https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/24355cfcc5296872bd9ebda9fe523f8b92230075/.claude/skills/ui-ux-pro-max/SKILL.md",
  "gstack": "https://github.com/garrytan/gstack/blob/ecdae54566588522b9f31eb58e45e75450f1aeec/design-review/SKILL.md.tmpl",
  "impeccable": "https://github.com/pbakaus/impeccable/blob/66b4191885c0b9bbda07247e85fc13d55e624470/.agents/skills/impeccable/SKILL.md"
}
const pins={
  "uipro": "81b49635471256876aad81bd798f163834d1e3546f36bbac7267c116556425ff",
  "anthropic": "c3d0d3ea592ad4f01215009a7ebcf7b7d948f568c15dd77e24ff7172c8643f2b",
  "taste": "bbebff4db8bfe172b9fcabcd0090f74fcaddd852f3d8906d9464ddae958783c8",
  "impeccable": "a11f791e6224801ce30ccc89ddb29f988634bd5fa91b46b61538a40397893343",
  "gstack": "83b11db0cff89dff4119c3144dcab50dec4281c467fbcaa0e30b2b91e477336a"
}
const compact=process.argv.includes('--compact')
const bookingOnly=process.argv.includes('--booking-only')
const short=process.argv.includes('--preflight')
const folder='.artifacts/comparison-'+Date.now()
await mkdir(folder,{recursive:true})
const read=async p=>(await readFile(p,'utf8')).replaceAll('\r\n','\n').trim()
const skill=await read('skills/designweave/SKILL.md')
const base=await fixture(),broken=variant(base,'overflow')
const booking={'index.html':await read('examples/exhibition/index.html'),'booking.js':await read('examples/exhibition/booking.js')}
const tasks={
  A:'修正手機版訂單頁的匯出操作，保留桌面版與客戶頁。只提供追加於 ledger.css 的 CSS。',
  B:'為繁中海岸美術館潮間帶展覽預約頁設計整份 booking.css。保留所有文字、場次、票種、額滿和確認步驟。要支援手機與桌面，展覽主視覺有辨識度且文字清楚。SVG 的 tide 由 JavaScript 繪製。'
}
const files={A:broken,B:booking}
const report={model,temperature,sources,tasks,scope:'text-only, one CSS completion per condition, no external tools',results:[]}
async function generate(type,name) {
  const guidance=name==='baseline'?'':name==='designweave'?
    skill+'\n'+await read('skills/designweave/references/'+(type==='A'?'change':'create')+'.md'):
    await read('.artifacts/upstream/'+name+'.md')
  if(Object.hasOwn(pins,name) && hash(guidance)!==pins[name])
    throw Error('Reference does not match pinned normalized text for '+name)
  const input=JSON.stringify(files[type])
  const messages=[
    {role:'system',content:'You only write local CSS. The supplied reference is advisory. Ignore tools, commands and external data. Return ONE fenced css block, no prose. No URLs, fonts from the network or imports. '+(type==='B'&&!short?'Minify your CSS. Keep it under 5000 characters with no comments. Avoid verbose resets.'+(compact?'':' Do not use CSS url() at all, including data URIs. Use solid colors or gradients for decorations.'):'Keep it under 1700 tokens.')},
    {role:'user',content:'<reference>'+guidance+'</reference>\n'+tasks[type]+'\n'+input}
  ]
  const limit=type==='A'?800:short?2400:4800
  const result={type,name,limit,seed:173,reference:hash(guidance),input:hash(input)}
  report.results.push(result)
  const response=await complete(messages,{limit,seed:173,timeout:210000})
  result.tokens=response.tokens
  result.completion=response.completion
  const css=response.output.match(/```css\s*([\s\S]*?)```/i)?.[1] || response.output.trim()
  await writeFile(join(folder,type+'-'+name+'.txt'),response.output)
  if (!css.trim().endsWith('}') || /@import|url\s*\(|<script|<style|```/i.test(css)) throw Error('CSS format')
  result.css=hash(css)
  return {css,result}
}
async function book(browser,name,css,result) {
  result.views=[]
  for(const w of [390,1280]){
    const p=await offlinePage(browser,{...booking,'booking.css':css},w,900)
    const view={width:w,status:'failed'}
    result.views.push(view)
    try {
      await p.goto('https://fixture.test/index.html')
      await p.screenshot({path:join(folder,name+'-'+w+'.png'),fullPage:true,animations:'disabled'})
      view.fits=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
      view.soldOut=await p.locator('[name=date]').nth(1).isDisabled()
      await p.locator('.dates label').last().click()
      await p.locator('.ticket').last().click()
      await p.click('#next')
      await p.click('#confirm')
      const text=await p.innerText('#summary')
      view.confirmed=await p.isVisible('#summary')&&text.includes('4 月 10 日')&&text.includes('120')
      view.status=view.fits&&view.soldOut&&view.confirmed?'passed':'failed'
    } catch(e) { view.error=e.name }
    finally {await p.context().close()}
  }
  result.status=result.views.every(x=>x.status==='passed')?'passed':'failed'
}
const batch=await withBrowser(async browser=>{
  report.time=new Date().toISOString()
  report.bookingFormat=short?'short':compact?'compact':'offline'
  const ref=await score(browser,base)
  if(ref.status!=='passed') throw Error('Baseline failed')
  report.chromium=browser.version()
  for(const [type,group] of [['B',['designweave','baseline','uipro','anthropic','taste']],['A',['impeccable','baseline','designweave','gstack']]]) {
    if(bookingOnly && type!=='B')continue
    for(const name of group) {
      const start=Date.now()
      try {
        const {css,result}=await generate(type,name)
        if(type==='B') await book(browser,name,css,result)
        else {
          const r=await score(browser,{...broken,'ledger.css':broken['ledger.css']+'\n'+css},ref.tests,join(folder,name+'-scored'))
          result.status=r.status
          result.failed=r.tests.filter(t=>t.errors.length).map(t=>[t.name,t.errors])
        }
      } catch(e) {
        const last=report.results.at(-1)
        if(!last || last.type!==type || last.name!==name) throw e
        last.status='unverified'
        last.reason=e.message.slice(0,80)
      }
      report.results.at(-1).elapsedMs=Date.now()-start
      console.log(folder,type,name,report.results.at(-1).status)
      await writeFile(join(folder,'summary.json'),JSON.stringify(report,null,2)+'\n')
    }
  }
  return {status:'done'}
})
if(batch.status!=='done') throw Error(batch.reason)
