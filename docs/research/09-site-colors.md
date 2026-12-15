# 09　局部換色的實際範圍

2026-12-15 在 Windows 本機查核 DesignWeave 1.18.0，基準為 `a78bb5585a9cbfbe373ed0327412f8b356f02c70`。本篇只記錄原有資料、量測方法和限制。設計決策與分批清單見[整站換色規劃](../planning/site-colors/index.html)。

## 查核對象與方法

- 原作以[目錄](../../library/catalog.json)、[案例索引](../../skills/designweave/assets/cases.json)、個案的 `case.json`、`approval.json`、`examples/<id>/check.json` 和 `library/bindings/<id>.json` 為準。例如 [Relay 原作](../../examples/relay/index.html)、[狀態](../../library/cases/relay/case.json)、[核准摘要](../../library/cases/relay/approval.json)、[操作](../../examples/relay/check.json)和[現行對照](../../library/bindings/relay.json)。
- 重跑 `npm run colors:baseline`，比對[原始盤點](../../benchmarks/fixtures/color-baseline.json)的版本、來源和狀態。以 `python tools/color_preview.py --verify` 核對本機預覽檔案，將對照摘要與 [C6 結果](../../benchmarks/results/colors-c6.json)逐案核對。既有執行環境摘要為 `824ea4fd98438c1b5a8805ff492b2bc93aa08f8782c700d04bfe50505dd32870`。
- 以 Playwright 1.64.1、Chromium 156.0.8078.4 執行離線預覽。使用繁體中文、Asia/Taipei、系統亮色、1 倍像素、減少動態效果。桌機 1440 × 900，手機 390 × 844。計數鍵包含案例 ID，避免把不同網站的同名首頁合併。
- 本文只引用儲存庫內既有原作、清單和測試。原創程式和文件採 [MIT](../../LICENSE)，第三方及影像來源依[原有聲明](../../THIRD_PARTY_NOTICES.md)。未增加外部案例或素材。

## 81 案中的兩種對照

1.18.0 的 81 案有 391 個核准操作狀態。16 案在宣告範圍內採完整對照，共 79 個狀態。其餘 65 案採局部對照，共 312 個狀態。操作狀態和頁面採用不同的計數單位。

[C6 摘要](../../benchmarks/results/colors-c6.json)的 187,680 個可能組合來自 391 個狀態、2 個尺寸、120 套配色和 2 種模式。已抽驗 8,848 格，其中 6,328 格通過、2,496 格為局部對照、24 格受 Filters 原生深色狀態限制，失敗 0 格、未測 178,832 格。這是原版操作抽驗，沒有逐頁統計。原本只有 Beacon 和 Cove 抽驗了全部 120 套配色。

- 65 份局部對照的 `variables` 都是空物件，永久定位均只核對一個 `main`，保護清單均為 `img`、`video`、`canvas`、`.plate`。逐案元件選擇器仍有差別。
- 承接[前一輪盤點](08-color-standards.md)，以獨立 CSS 根層檢查 `--bg`、`--panel`、`--ink`、`--muted`、`--line`、`--accent`。全部 81 案有 58 案齊備。局部 65 案中，44 案齊備、12 案有部分、9 案全缺。變數名稱無法證明顏色實際用在哪裡。
- 部分具備的 12 案為 `aerfield`、`hushform`、`portlane`、`margin`、`relay`、`signal`、`sunday`、`foldform`、`forma`、`paper-isle`、`sunzip`、`exhibition`。
- 六項全缺的 9 案為 `tavola`、`wild-coast`、`night-wave`、`folio`、`studio`、`market-cart`、`file-desk`、`assistant`、`team-setup`。
- 65 案有 32 案的原作檔案清單包含 WebP。[靜態掃描](../../benchmarks/colors/baseline.mjs)標出圖形 63、複合背景或透明度 62、媒體 37、腳本操作樣式 18、原生主題 1。標記可能重疊，圖形含圖示，媒體含 CSS 的圖片引用，均不等於實際顯示的元件數。
- [現行編譯器](../../tools/color_preview.py)對局部文字規則額外覆寫背景圖、透明度、文字陰影、部分子元素及內框。[畫面檢查](../../benchmarks/colors/audit.mjs)以指定區域篩選局部文字。[預覽橋接](../../tools/colors/bridge.js)另外處理 Filters 的原生模式。切換支援等級會改變這些檢查或樣式的適用範圍。

## 直達頁面與操作狀態

[原作導覽](../../examples/site.js)依網址片段和 `data-page` 切換頁面。先在腳本執行完畢後取得頁面名稱，再從空白頁直接開啟每個網址，核對當前名稱和唯一可見頁面。81 案共 382 頁，兩種尺寸共 764 次直達，頁面識別不符 0 次。16 個完整對照佔 69 頁。

另一輪依原作測試的查詢參數、初始檢查和步驟執行。每次抵達核准狀態就先重跑該斷言，記錄當時可見的頁面。兩種尺寸得到相同的 312 筆狀態與頁面對應。

| 原系列 | 局部案例 | 直達頁 | 操作狀態 | 有停留的頁 | 未停留的頁 | 有缺口的案例 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 影音製作 | 7 | 28 | 32 | 19 | 9 | 6 |
| 後台管理 | 7 | 29 | 31 | 19 | 10 | 6 |
| 企業官網 | 9 | 55 | 40 | 35 | 20 | 8 |
| SaaS | 9 | 49 | 40 | 31 | 18 | 7 |
| 生活風格 | 9 | 51 | 40 | 39 | 12 | 4 |
| 影像主視覺 | 7 | 29 | 33 | 27 | 2 | 2 |
| 插畫與海報 | 9 | 39 | 50 | 32 | 7 | 4 |
| 工作介面 | 8 | 33 | 46 | 28 | 5 | 4 |
| 合計 | 65 | 313 | 312 | 230 | 83 | 41 |

這裡的「未停留」表示沒有核准操作檢查點停在該頁。使用者可能經過它，[原作網站測試](../../tests/sites.test.mjs)也會另行打開各頁。以 Relay 為例，`board` 與 `list` 停在同一頁，`new` 已切到任務明細。產品導覽、定價、指南和新增表單四頁沒有獨立停留點。

只讀 65 案的靜態 HTML 可辨認 292 個頁面。Aerfield、FORMA、Hushform、Margin、日常土器、紙上島和野岸各有三個執行後才出現的頁面，合計另 21 頁。例如[紙上島腳本](../../examples/paper-isle/app.js)會依書籍資料建立頁面。這也是靜態頁數和瀏覽器數字不同的原因。

## 一套配色的實際觀察

以[深海薄荷](../../library/palettes/items/deep-tide.json)作為固定輸入。在同一畫面讀取原色，以預覽介面先套亮色、再套深色、最後清除。每次等兩次動畫影格後讀取計算樣式。兩條路徑分開計算，每一組包含兩次套用。

| 觀察路徑 | 頁面或狀態 × 裝置 | 至少一處文字顏色改變 | 容器前景或底色改變 | 清除後取樣值不同 |
| --- | ---: | ---: | ---: | ---: |
| 直接開頁 | 313 × 2 = 626 | 570 | 0 | 0 |
| 操作後停留 | 312 × 2 = 624 | 604 | 0 | 0 |

- 容器包含 `body` 與有版面矩形且可見的 `header`、`footer`、`nav`、`aside`、`main`、`dialog`、`[data-page]`。比較 `color` 和 `backgroundColor`。透明值和實際合成結果可能不同。觀察涵蓋頁面下方，不限於視窗內。
- 文字只取直接含非空白文字節點的可見元素，排除腳本、樣式、SVG、範本和選項。這不包括所有輸入值、偽元素、背景圖或邊框。兩種尺寸都未觀察到文字改變的狀態是 `assistant/notebook`、`dealroom/deal-phase`、`dispatch/delivery-limit`、`dispatch/delivery-assign`、`hushform/range`、`renderbay/render-frames`、`stockroom/stock-audit`、`sunday/closed`、`sunzip/recipe`、`wild-coast/empty`。
- 清除檢查只比較上述取樣的色值。這次未逐像素比對、未逐項檢查操作資料、未測其他 119 套配色，也沒有將這些觀察列入正式通過數。

## 精簡證據的容量試算

[目前讀取器](../../skills/designweave/scripts/colors.mjs)限制公開證據的原始長度不超過 131,072 位元組，並核對摘要、來源、案例版號、撤回和例外。[已封存檔](../../skills/designweave/assets/color-evidence.json)為 12,685 位元組。

以現有 81 案的真實識別、版號、摘要、狀態與目前的範圍說明，維持現有頂層資訊，將例外清空。用不轉義中文、無多餘空白、檔尾一個 LF 的 UTF-8 JSON 比較兩種表示方式。每案各存 120 個配色 ID 得 169,839 位元組。將相同清單僅放在頂層一次，移除各案的清單欄位，得 36,399 位元組。後者是估算用資料形狀，未包含額外的格式欄位與真實例外，無法交給現有讀取器使用。

## 重現瀏覽器觀察

在 1.18.0 原始碼的乾淨副本中，依[環境說明](../../README.zh-TW.md)安裝相依套件及指定的 Chromium。執行 `npm run colors:preview`，再執行 `python tools/color_preview.py --verify`。以下程式列出每條路徑的取樣數、不同頁面數、文字改變組數、容器改變組數與清除差異組數，最後一列為缺少停留點的頁數和案例數。

<details>
<summary>展開可重跑的本機測量程式</summary>

將程式存在原始碼根目錄下的 `.artifacts/repeat.mjs`，從根目錄執行 `node .artifacts/repeat.mjs`。它只在記憶體中收集量測結果。直接開頁和操作分別記錄，沒有寫入公開證據檔。

```js
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {step} from '../skills/designweave/scripts/check.mjs'
import {portableIndex} from '../skills/designweave/scripts/colors.mjs'
import {resolveEntry} from '../skills/designweave/scripts/color-query.mjs'

const json=async f=>JSON.parse(await readFile(f,'utf8'))
const report=await json('benchmarks/results/colors-c6.json')
const catalog=JSON.parse((await readFile('dist/colors/catalog.js','utf8')).replace(/^window\.dwCatalog=/,''))
assert.equal(report.runtime,catalog.runtime)
const palette=resolveEntry((await portableIndex()).entries.find(x=>x.id==='deep-tide'))
const browser=await chromium.launch()
const ctx=await browser.newContext({locale:'zh-TW',timezoneId:'Asia/Taipei',
  offline:true,serviceWorkers:'block',deviceScaleFactor:1,reducedMotion:'reduce',colorScheme:'light'})
const log=[],errors=[]
async function measure(palette){
  const style=e=>getComputedStyle(e)
  const visible=e=>e.getClientRects().length&&style(e).visibility==='visible'
  const find=s=>[...document.querySelectorAll(s)].filter(visible)
  const frames=[document.body,...find('header,footer,nav,aside,main,dialog,[data-page]')]
  const text=find('body *').filter(e=>!e.closest('script,style,noscript,svg,template,select option')&&
    [...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))
  const read=()=>[frames.map(e=>[style(e).backgroundColor,style(e).color]),text.map(e=>style(e).color)]
  const tick=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))
  const api=window.dwPreview
  api.clear()
  const start=read(), values=[]
  for(const mode of ['light','dark']){
    if(!api.apply({mode,values:palette[mode]}).ok)throw Error('apply')
    await tick()
    values.push(read())
  }
  api.clear()
  await tick()
  const [a,b]=values, changed=i=>JSON.stringify(a[i])!==JSON.stringify(b[i])
  return {frame:changed(0),text:changed(1),lost:JSON.stringify(start)!==JSON.stringify(read())}
}
try {
  for(const row of report.detail.filter(r=>r.tier==='partial')){
    const id=row.id, base=pathToFileURL(resolve('dist/colors/sites/'+id+'/preview.html'))
    const {states}=await json('library/cases/'+id+'/case.json')
    const plan=await json('examples/'+id+'/check.json')
    for(const [width,height] of [[1440,900],[390,844]]){
      const p=await ctx.newPage()
      p.on('pageerror',e=>errors.push([id,e.message]))
      p.on('requestfailed',r=>errors.push([id,r.url()]))
      await p.setViewportSize({width,height})
      const open=async url=>{
        await p.goto(url.href)
        await p.evaluate(()=>document.fonts.ready)
        await p.mouse.move(0,0)
        assert.equal(await p.evaluate(()=>window.dwPreview.hash),row.bindingHash)
      }
      const record=async(kind,key)=>{
        const here=await p.locator('[data-page]:visible').getAttribute('data-page')
        if(kind==='route')assert.equal(here,key)
        log.push({id,width,kind,key,view:id+'#'+here,...await p.evaluate(measure,palette)})
      }
      await open(base)
      const views=await p.locator('[data-page]').evaluateAll(a=>a.map(e=>e.dataset.page))
      for(const view of views){
        await p.goto('about:blank')
        const url=new URL(base)
        url.hash=view
        await open(url)
        await record('route',view)
      }
      await p.goto('about:blank')
      for(const test of plan.cases){
        const url=new URL(base)
        if(test.query)url.search=new URLSearchParams(test.query).toString()
        await open(url)
        for(const s of test.see)await step(p,['visible',s],10000)
        for(let i=0;i<=test.steps.length;i++){
          if(i)await step(p,test.steps[i-1],10000)
          for(const s of states.filter(x=>x.test===test.id&&x.step===i)){
            if(s.assert)await step(p,s.assert,10000)
            await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
            await p.mouse.move(0,0)
            await record('state',s.id)
          }
        }
      }
      await p.close()
    }
  }
} finally {await browser.close()}
assert.deepEqual(errors,[])
assert.equal(log.length,new Set(log.map(x=>[x.id,x.width,x.kind,x.key].join('/'))).size)
for(const kind of ['route','state']){
  const a=log.filter(r=>r.kind===kind)
  console.log(kind,a.length,new Set(a.map(r=>r.view)).size,
    ...['text','frame','lost'].map(k=>a.filter(r=>r[k]).length))
}
const covered=new Set(log.filter(r=>r.kind==='state').map(r=>r.view))
const missing=log.filter(r=>r.kind==='route'&&!covered.has(r.view))
console.log('missing',new Set(missing.map(r=>r.view)).size,new Set(missing.map(r=>r.id)).size)
```

</details>

[回到研究索引](README.md) · [整站換色規劃](../planning/site-colors/index.html) · [逐案查看頁面與狀態](../planning/site-colors/coverage.html)
