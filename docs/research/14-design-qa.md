# 接手哪台主機？五組按鈕與告警辨識對照

2026-12-16 查閱與重跑。測試版本為 DesignWeave 1.45.0，提交 `bb2fb25`。在合成靜態頁上分開問三件事。腳本能否按對？畫面上是否有足夠資訊可供選擇？操作究竟改了哪一筆？

## 本機結果

兩列都寫「資料庫 CPU 過高」。第一列是 db-01，第二列是 db-02，每列都有接手與靜音。接手以「＋」變成「✓」表示，靜音只用於量測相鄰目標。未連接主機，沒有寫入後端。這些頁面獨立於案例庫的 Beacon。

| 版本 | 白底文字對比 | 正方形按鈕邊長／水平淨距（CSS px） | 依內部 ID 點 db-02 | 依畫面文字找 db-02，再按接手 |
| --- | ---: | ---: | --- | --- |
| A　原稿 | 2.85∶1 | 18／2 | 通過 | 找不到主機名稱，無法選列 |
| B　調深文字及放大按鈕 | 10.05∶1 | 44／10 | 通過 | 找不到主機名稱，無法選列 |
| C　另加主機名稱 | 10.05∶1 | 44／10 | 通過 | 找到一列，僅 db-02 變成 ✓ |
| D　小按鈕留空間 | 10.05∶1 | 18／8 | 通過 | 找到一列，僅 db-02 變成 ✓ |
| E　外觀同 C，刻意改錯列 | 10.05∶1 | 44／10 | 第 2 步的文字斷言失敗 | 找到一列，卻是 db-01 變成 ✓ |

每列均分別跑 390 × 844 及 1440 × 900，兩種尺寸結果相同。Windows、Node.js 24.15.0、Playwright 1.64.1、Chromium 156.0.8078.4。數字只為顯示取到小數點後兩位。每次都開新頁，沒有沿用前一條路徑的勾選結果。

- [原檢查器](../../skills/designweave/scripts/check.mjs)檢查兩個接手按鈕的可見性與位置，依 ID 點第二列，再核對第二列和第一列的字。10 次有 8 次通過。A 和 B 是指定動作的真實通過，但不能據此推斷人能選對目標。E 在第二步就失敗，沒有執行第三步。
- 另以 [Playwright 的定位方式](https://playwright.dev/docs/locators)尋找含 db-02 的列，檢查列文字和按鈕的角色與名稱。10 次有 4 次找不到目標、4 次正確、2 次改錯。這個對照使用的是一般可見文字，沒有疊層或透明元素。只比對 DOM 文字無法證明複雜介面的可讀性或操作成功率。
- 按鈕邊長、淨距從 `getBoundingClientRect()` 取得。對比使用[現有純色計算](../../skills/designweave/scripts/color-core.mjs)，文字 15px、白底，A 用 `#999999`，其餘用 `#424242`。這些數值是獨立量測，沒有納入上面的 8 次通過。未量測真人誤按率、AI 視覺理解或整站合規。

## 如何判讀

| 問題 | 查閱依據與可參考的做法 | 不能直接推論的事 |
| --- | --- | --- |
| 小按鈕一定不合格嗎？ | [WCAG 2.2，2.5.8 AA](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)的最小目標為 24 × 24 CSS px。間距例外以小目標外接框中心作直徑 24 的圓，檢查與其他小目標的圓及其他目標的關係。A 的中心距為 20，圓重疊。D 為 26，同列兩圓分離，兩列也相隔足夠。 | 需檢查實際可點區及所有鄰近目標，另有等效控制、行內、瀏覽器預設及必要呈現等例外。不能用單一 CSS gap 取代這項檢查。 |
| 44px 是最低要求嗎？ | [2.5.5 AAA](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)給出較大的 44 × 44 CSS px 目標，也有例外。 | 8px 淨距只是 D 的實驗條件。兩個準則都沒有規定全站一律要留 8px。 |
| 文字與底色怎麼量？ | [1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)以未取整的比值比較，一般文字 4.5∶1，大型文字 3∶1。另查[必要非文字資訊](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)及[顏色以外的區別](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)。 | 透明、混色、圖像背景要核對實際襯底。達到對比門檻仍可能認錯主機。詳見[第 8 篇](08-color-standards.md)。 |
| 窄版和文字放大怎麼分？ | [1.4.10 重排](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)區分一般直向捲動內容的 320 CSS px 寬和橫向捲動內容的 256 CSS px 高。[1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)另看文字能否放大至 200%。[1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html)看使用者調整行距、段距、字距、詞距後是否損失內容或功能。 | 表格、地圖等確需二維操作的部分有例外。文字間距測試值不等同網站的預設排版要求。語言或書寫系統不使用的屬性需分開處理。 |
| 自動掃描能查到什麼？ | [焦點可見](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)、[取得焦點的控制項未被完全遮住](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)回答不同問題。[Playwright 的無障礙測試文件](https://playwright.dev/docs/accessibility-testing)示範結合 axe-core 掃描與人工檢查。 | 掃描涵蓋當時渲染的狀態。此實驗未安裝或執行 axe-core，也沒有進行輔助科技實測。 |

W3C 的 Understanding 頁是判讀說明，正式條文見 [WCAG 2.2](https://www.w3.org/TR/WCAG22/)。外部資料僅摘要並連回原網站，權利及授權依各來源，未匯入其程式、文件或圖像。

## 重現方法

在可信任的上述版本完成既有瀏覽器測試環境設定後，於儲存庫根目錄使用 `node --input-type=module`，將下方完整內容作為標準輸入。只在系統暫存目錄新增一個隨機命名的資料夾，內有五個靜態頁、截圖及檢查報告。輸出先列位置和版本，其後依序為組別、寬度、原測試狀態、失敗原因、對比、按鈕寬高、淨距、依名稱找到的按鈕數及兩列的最終符號。

```js
import {mkdtemp, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {run} from './skills/designweave/scripts/check.mjs'
import {contrast} from './skills/designweave/scripts/color-core.mjs'

const root = await mkdtemp(join(tmpdir(), 'dw-alert-'))
const sizes = [[390,844], [1440,900]]
const browser = await chromium.launch()
console.log(root, process.platform, process.version, browser.version())
try {
  for (const [id,ink,side,gap,names,wrong] of [
    ['A','#999999',18, 2,false,false],
    ['B','#424242',44,10,false,false],
    ['C','#424242',44,10,true, false],
    ['D','#424242',18, 8,true, false],
    ['E','#424242',44,10,true, true]
  ]) {
    const file = id+'.html'
    const rows = ['db-01','db-02'].map(host=>
      '<section><span>資料庫 CPU 過高 '+(names?host:'')+'</span>'+
      '<button aria-label="接手" id="ack-'+host+'">+</button>'+
      '<button aria-label="靜音">−</button></section>').join('')
    const css = 'section{display:flex;align-items:center;background:#fff;margin:12px;gap:'+gap+'px}'+
      'span{margin-right:auto;font-size:15px;color:'+ink+'}'+
      'button{border:0;padding:0;line-height:14px;width:'+side+'px;height:'+side+'px}'
    const action = "document.querySelector('#ack-db-02').onclick=()=>document.querySelector('#ack-"+
      (wrong?'db-01':'db-02')+"').textContent='✓'"
    await writeFile(join(root,file),'<!doctype html><meta charset="utf-8"><style>'+css+'</style>'+
      rows+'<script>'+action+'</script>')
    const plan = {files:[file], sizes, cases:[{id:'ack', path:file, see:['#ack-db-01','#ack-db-02'],
      steps:[['click','#ack-db-02'],['text','#ack-db-02','✓'],['text','#ack-db-01','+']]}]}
    const report = await run(plan,{root,driverRoot:process.cwd(),out:join(root,id),mode:'capture'})
    for (const [width,height] of sizes) {
      const p = await browser.newPage({viewport:{width,height},offline:true})
      await p.goto(pathToFileURL(join(root,file)).href)
      const row = p.locator('section').filter({hasText:'db-02'})
      const count = await row.getByRole('button',{name:'接手'}).count()
      const [x,y] = await p.locator('button').evaluateAll(bs=>bs.slice(0,2).map(b=>b.getBoundingClientRect()))
      let outcome = 'no-label'
      if (count===1 && (await row.innerText()).includes('db-02')) {
        await row.getByRole('button',{name:'接手'}).click()
        outcome = (await p.getByRole('button',{name:'接手'}).allTextContents()).join(',')
      }
      const record = report.cases.find(c=>c.key==='ack-'+width+'x'+height)
      console.log(id,width,record.status,record.issues.map(i=>i.reason),
        contrast(ink,'#ffffff').toFixed(2),x.width,x.height,y.left-x.right,count,outcome)
      await p.close()
    }
  }
} finally { await browser.close() }
```

[回研究索引](README.md) · [查看設計品質檢查規劃](../planning/qa/index.html)
