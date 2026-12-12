// A small, controlled design task derived from M3 feedback. The threshold is
// specific to this test. This is not a general accessibility certification.
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {model,temperature,complete} from './model.mjs'
import {withBrowser,offlinePage,hash} from './ledger.mjs'
import {methods} from './search.mjs'

const query='售罄票券顏色太淡'
const fixture={
  'index.html':'<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><link rel="stylesheet" href="page.css"><title>預約</title><main><h1>下午場</h1><button disabled>4 月 4 日　14:00　額滿</button><p>此為模擬場次</p><button>改選其他場次</button></main></html>',
  'page.css':'body{background:white;color:#15273a}button,p{font:16px/1.6 sans-serif;padding:12px}button{color:white;background:#113d53;border:1px solid}button:disabled{background:#eee;color:#aaa;text-decoration:line-through;opacity:.5}p{background:white;color:#aaa}'
}
const brief=query+'。請改善按鈕和說明字的可讀性，時間保持完整可讀。保留原本淺底、可用按鈕的樣式、所有功能與原文。'
const report={model,temperature,query,brief,seed:304,limit:480,input:hash(JSON.stringify(fixture)),
  scope:'One original ticket fixture, one CSS completion per method. Opaque flat sRGB colors only. No general ranking.',results:[]}
const dir=join('.artifacts','advice-'+Date.now())
await mkdir(dir,{recursive:true})
async function evaluate(browser,css) {
  const page=await offlinePage(browser,{...fixture,'page.css':fixture['page.css']+'\n'+css},390,844)
  try {
    await page.goto('https://fixture.test/index.html')
    const checks=await page.evaluate(()=>{
      const luminance=c=>{
        if(!c.startsWith('rgb('))return NaN
        const v=c.match(/\d+/g).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
        return .2126*v[0]+.7152*v[1]+.0722*v[2]
      }
      const checks=[]
      for(const el of document.querySelectorAll('button:disabled,p')) {
        const style=getComputedStyle(el)
        const fg=luminance(style.color),bg=luminance(style.backgroundColor)
        const ratio=(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)
        const r=el.getBoundingClientRect()
        const readable=bg>=.7 && ratio>=4.5 && el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})
          && [el,el.parentElement,document.body,document.documentElement].every(x=>getComputedStyle(x).opacity==='1')
          && style.textDecorationLine==='none' && style.backgroundImage==='none'
          && r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight
          && el.clientWidth>=el.scrollWidth && el.clientHeight>=el.scrollHeight && parseFloat(style.fontSize)>=16
        checks.push({ratio:Number(ratio.toFixed(2)),readable})
      }
      return checks
    })
    const button=page.locator('button:enabled')
    const active=hash(await button.screenshot())
    await button.click()
    return {checks,active,disabled:await page.locator('button').first().isDisabled()}
  } finally {await page.context().close()}
}
const batch=await withBrowser(async browser=>{
  report.before=await evaluate(browser,'')
  if(report.before.checks.some(c=>c.readable))throw Error('Invalid fixture')
  report.chromium=browser.version()
  for(const method of ['aliases','direct','bm25']) {
    const advice=methods[method](query,{})
    const row={method,ids:advice.results.map(r=>r.id)}
    report.results.push(row)
    const start=Date.now()
    try {
      const answer=await complete([
        {role:'system',content:'Return only one short CSS patch in a fenced css block. No imports, URLs, filters, animation, gradients or generated content. Use solid opaque colors only.'},
        {role:'user',content:brief+'\n'+JSON.stringify(fixture)+'\n參考\n'+JSON.stringify(advice)}
      ],{limit:report.limit,seed:report.seed,timeout:210000})
      row.tokens=answer.tokens
      const css=answer.output.match(/```css\s*([\s\S]*?)```/i)?.[1]||answer.output.trim()
      if(!css.trim().endsWith('}') || /url\s*\(|@|filter|animation|gradient|content\s*:/i.test(css)) throw Error('Invalid CSS')
      row.css=hash(css)
      await writeFile(join(dir,method+'.txt'),css)
      row.render=await evaluate(browser,css)
      row.status=row.render.disabled && row.render.checks.every(r=>r.readable) && row.render.active===report.before.active?'passed':'failed'
    } catch(e) {row.status='unverified';row.reason=e.message.split('\n')[0].slice(0,80)}
    row.ms=Date.now()-start
  }
  return {status:'done'}
})
if(batch.status!=='done')throw Error(batch.reason)
await writeFile(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n')
console.log(dir,report.results.map(r=>[r.method,r.status]))
