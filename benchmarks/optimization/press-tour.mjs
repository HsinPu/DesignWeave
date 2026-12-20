import assert from 'node:assert/strict'
import {mkdir,cp,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {composite} from '../../skills/designweave/scripts/qa-color.mjs'

function overview(first,last,stats){
  const data=(title,body)=>'<div><dt>'+title+'</dt><dd>'+body+'</dd></div>'
  const panel=(name,d,heading,subtitle)=>'<figure><figcaption><b>'+heading+'</b><span>'+subtitle+'</span></figcaption>'+
    '<img alt="'+heading+'場次說明與兩個預約按鈕" src="'+name+'-detail.png">'+
    '<dl class="data">'+data('說明文字對比',d.ratio.toFixed(2)+' ∶ 1')+data('按鈕淨距',d.gap+' px')+
    data('按鈕高度',d.height+' px')+'</dl></figure>'
  return `<!doctype html>
<html lang="zh-Hant"><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'self' file:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>印巷預約網站 · 優化前後比較 · DesignWeave</title>
<link rel="stylesheet" href="comparison.css">
</head><body>
<nav aria-label="網站優化範例"><div class="wrap">
<strong><svg width="29" height="29" viewBox="0 0 36 36" fill="none" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path stroke="#86ebcb" d="M4 8h5c8 0 9 20 20 20h3M4 16h4c6 0 9 15 17 16"/><path stroke="white" d="M4 28h4c8 0 8-20 19-20h5M4 34h4c8 0 11-17 19-17h5"/></svg>DesignWeave</strong>
<a href="report/index.html">完整驗收報告　↗</a>
</div></nav>
<main class="wrap"><header><div>
<p class="tag">網站優化　／　預約流程</p>
<h1>印巷版畫工作室</h1>
<p>加深場次說明的文字顏色，拉開兩個時段按鈕。保留海報、字體與預約方式。</p>
</div><div class="actions"><a class="button" href="before/index.html">開啟原站　↗</a>
<a class="button primary" href="after/index.html">試用優化版　↗</a></div></header>
<section class="grid" aria-label="同尺寸的實際場次區域">
${panel('before',first,'原站','選擇場次')}
${panel('after',last,'優化副本','沿用原站配色與間距')}
</section>
<section class="site">
<a href="after.png" aria-label="打開優化後完整截圖"><img src="after.png" alt="保留原有構圖的印刷工作坊預約頁"></a>
<div><h2>試試看，換一個時段</h2>
<p>先確認下午場，再點上午場並取消。開放本機儲存時，重新整理後應保留下午場。到「課前須知」再回來，也能重新選擇。</p>
<dl class="results">${data('操作結果一致',stats.operations+' / '+stats.operations)}${data('保護區無差異',stats.pairs+' / '+stats.pairs)}${data('檢查範圍','2 頁 · 5 種寬度')}</dl>
<a href="report/index.html#operations">逐筆核對操作紀錄　→</a>
</div></section>
</main><footer class="wrap"><span>離線合成資料 · 選擇僅供本機體驗，沒有送出預約。結果限本例與當次 Chromium 測試。</span>
<a href="anonymous/index.html">查看匿名摘要　↗</a></footer></body></html>`
}

// This optional handout only packages the public studio demo. No website
// supplied by a user, browser trace, QA directory or authorization is copied.
export async function pressTour(root,result){
  assert.equal(result.acceptance.passed,true)
  assert.equal(result.offlineChecks.length,10)
  const proof=JSON.parse(await readFile(join(result.work,'verification.json')))
  const {behavior,pixels}=proof
  assert.ok(proof.passed&&behavior.passed&&pixels.passed&&pixels.results.every(r=>r.outside===0))
  const stats={operations:behavior.total,pairs:pixels.results.length}
  const out=join(result.work,'comparison')
  await mkdir(out)
  for(const key of ['anonymous','report'])await cp(join(result.work,key),join(out,key),{recursive:true})
  await writeFile(join(out,'comparison.css'),await readFile(new URL('./press-review.css',import.meta.url)))
  const browser=await chromium.launch()
  const measurements=[]
  try{
    for(const [name,from] of [['before',root],['after',result.candidate]]){
      const dir=join(out,name)
      await mkdir(dir)
      for(const item of ['index.html','visit.html','booking.js','press.css'])
        await writeFile(join(dir,item),await readFile(join(from,item)),{flag:'wx'})
      const page=await browser.newPage({viewport:{width:1440,height:900},offline:true})
      await page.goto(pathToFileURL(join(dir,'index.html')).href)
      const view=await page.evaluate(async()=>{
        await document.fonts.ready
        const rect=s=>document.querySelector(s).getBoundingClientRect()
        const title=rect('.copy h2'),notice=rect('#notice')
        const a=rect('.times button:first-child'),b=rect('.times button:last-child')
        const clip={x:Math.floor(title.x)-16,y:Math.floor(title.y)-12,
          width:Math.ceil(title.width)+32,height:Math.ceil(notice.bottom-title.top)+27}
        const layers=[]
        let n=document.querySelector('.hint')
        const ink=getComputedStyle(n).color
        while(n){
          const style=getComputedStyle(n)
          layers.push({background:style.backgroundColor,opacity:Number(style.opacity),unknown:style.backgroundImage!=='none'})
          n=n.parentElement
        }
        return {clip,ink,layers,gap:b.x-a.right,height:a.height}
      })
      const {ratio}=composite(view.ink,view.layers)
      assert.ok(Number.isFinite(ratio))
      measurements.push({gap:view.gap,height:view.height,ratio})
      await page.screenshot({path:join(out,name+'.png'),fullPage:true})
      await page.screenshot({path:join(out,name+'-detail.png'),clip:view.clip})
      await page.close()
    }
  }finally{await browser.close()}
  const [a,b]=measurements
  assert.ok(a.ratio<4.5&&b.ratio>=4.5&&a.height===b.height&&b.gap>a.gap)
  const html=join(out,'index.html')
  await writeFile(html,overview(a,b,stats),{flag:'wx'})
  return html
}
