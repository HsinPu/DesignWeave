# 1.104.0 全自動重構如何找到案例

2026-12-20　·　原始碼 `8721c05`　·　Windows、Node.js 24.15.0、Playwright 1.64.1、Chromium 156.0.8078.4

## 先看差異

[產品索引](../../skills/designweave/assets/product-cases.json)有 86 個網站。給查詢工具正確線索時，86 組固定題都能對應到可接受案例。但實際網站只寫「伺服器總覽」時，程式能取得的線索少很多。這裡把「如何取得線索」與「有了線索如何查詢」分開檢查。

## 一句話會載入哪些內容

這次在隔離目錄透過 `npm run check:host -- --react` 啟動 [安裝與發現檢查](../../tools/check-host.mjs)。Codex CLI `0.179.0-alpha.5.1` 的技能清單顯示已啟用專案內的 DesignWeave，描述包含完整啟動詞。[本機探測程式](../../tools/probe.mjs)逐句擷取首次請求是否含完整的技能正文。

| 使用者輸入 | 首次請求含完整 Skill 正文 |
| --- | --- |
| 使用 DesignWeave 全自動重構網站 | 否 |
| `$designweave 全自動重構網站` | 是 |

探測服務只回固定內容，不執行模型或重構。它無法判斷助手接著是否會自行讀取 Skill，也無法證明明示呼叫就會正確完成。另行執行的意圖分類測試直接呼叫已安裝的程式，與首次載入是兩項不同的觀察。

## 瀏覽器觀察

取 [81 個有站內任務的網站](../../library/extended/workflows.json)，每站分別開首頁和 `#workbench`。使用 1440 × 900、390 × 844，兩個尺寸各 162 次開頁。每次從空白頁直達，用同一個尺寸的隔離瀏覽器環境，無網路。兩個尺寸的查詢分類逐站一致，下表每列分母都是單一尺寸的 81 站，沒有把它們當成 162 個獨立樣本。

| 提供給標題查詢的文字 | 回傳同站 ID | 回傳其他 ID | 無對照 | 讀不到標題 |
| --- | ---: | ---: | ---: | ---: |
| 首頁第一個可見標題 | 1 | 0 | 80 | 0 |
| 任務頁，只查文件本身 | 0 | 0 | 0 | 81 |
| 任務頁，額外讀入元件內的標題 | 6 | 0 | 75 | 0 |
| 首頁、元件內標題兩筆一起交給查詢 | 7 | 0 | 74 | 0 |
| 作者寫的操作與復原描述，合成一筆 | 41 | 2 | 38 | 0 |

- [現行掃描程式](../../skills/designweave/scripts/auto-plan.mjs)從文件中選第一個有文字的可見標題。站內任務使用[開放的 Shadow DOM](../../examples/extended/host.js)。在這批任務頁，Playwright 都能看到工作區的標題，但外層查詢沒有讀到。正式流程要求穩定標題，缺少標題可能在查詢前就中止。表中把它單列。
- 首頁只有 `renderbay` 的「算圖佇列」對回原站。只看工作區標題能找回 `chroma`、`cutline`、`claims`、`counter`、`polyglot`、`inbox`。兩筆標題為不同輸入，物件和動作仍需出現在同一筆。
- [Beacon](../../examples/beacon/index.html)的「伺服器總覽」和「事件值班室」都沒帶出取樣、交班的關係。[潮汐商行](../../examples/filters/index.html)的「訂單查詢」和「分批履約」也沒讓查詢辨認訂單行。改交作者的任務文字，兩例都能對回原站。
- 作者描述的兩個異站結果是 `stockroom → filters` 與 `team-setup → relay`。共用字詞可能帶出可借用的做法。是否合適仍需另一套任務、角色與欄位證據，不能單憑 ID 判為誤選。
- 最後一列使用案例作者提供的已知文字，目標專案通常沒有這份資料。這一列用來隔離輸入差異，沒有測量 AI 自行理解陌生網站的能力。首次量測與補讀元件時各讀一遍，162 組外層標題與首頁對應結果一致。

## 這項測試涵蓋哪段程式

1. [現行入口](../../skills/designweave/scripts/auto-redesign.mjs)先辨認意圖，建立原站基準、三案、比較、選擇與寫回。本文只將上述不同來源的文字交給 [`siteReference`](../../skills/designweave/scripts/product-cases.mjs)。它先查有版面資料的 81 站，找出唯一站點才再核對產品摘要。
2. 正式流程在此之前另有[具名流程辨識](../../skills/designweave/scripts/flagship-adopt.mjs)。五個多任務產品共 25 條具名流程，其中預設可由同組可見欄位辨識 `ops-02`、`ops-03`、`admin-01`、`work-02`、`cut-01`、`ai-02`。指定對照仍需驗證。未取得產品對照時[一般版面建議](../../skills/designweave/scripts/auto-design.mjs)仍可能使用其他主題線索。
3. [來源檢查](../../skills/designweave/scripts/auto-source.mjs)要求單一根入口、可解釋的靜態路徑和可追溯的樣式。候選要通過 `safeAddition`，只允許在樣式表或內嵌樣式追加。可建置 JSX 並不表示可改 JSX。此限制也適用於自訂修正。
4. 這次在乾淨副本執行 `node --test tests/products-auto.test.mjs tests/products-skill.test.mjs`，共 8 項通過。包含[訂單合成站](../../tests/products-auto.test.mjs)三案皆引用 `filters`、套用後 HTML 保持原樣、樣式改變、還原後資料一致，以及[已安裝索引固定題](../../tests/products-skill.test.mjs)。這批通過結果不證明能改寫元件或重排工作順序。

這次未逐一對案例網站啟動整站重構，也未讓它們互相評分。條件分流、工具固定題、標題探測、[獨立助手試用](25-product-case-validation.md)和[產品本身的操作驗收](../../benchmarks/products/README.md)回答不同問題。

## 移動元件會碰到哪些既有檢查

| 程式 | 1.104.0 實際比對的內容 | 解讀範圍 |
| --- | --- | --- |
| [原站盤點](../../skills/designweave/scripts/auto-source.mjs) | `readTree` 從連結的 CSS 或含 style 的 HTML 選出可編輯檔。要求來源中沒有未核實路由，且有單一根入口。 | [建置支援](../../skills/designweave/scripts/auto-build.mjs)和自動可修改範圍是兩件事。 |
| [候選建立](../../skills/designweave/scripts/auto-design.mjs) | `candidate` 先檢查來源清單大小與允許追加的內容，再以 `labels`、`actions`、`form`、`proof` 的摘要確認畫面內容未偏離。 | 若重新排序令標籤順序或控制項定位改變，即使資料結果相同，原有完整性判斷也可能不同。 |
| [比較與修正](../../skills/designweave/scripts/auto-compare.mjs) | `gate` 將內容不一致、關鍵失敗、漏測及回歸排除。自動修正和外部提供的改稿均再走同一個候選檢查。 | 換一個修正函式也受候選範圍約束。 |
| [寫回複驗](../../skills/designweave/scripts/auto-apply.mjs) | `verifyLive` 重算[按鈕與導覽結果摘要](../../skills/designweave/scripts/auto-interactions.mjs)，與原站記錄比對，並檢查實際建置和抽驗證據。 | 瀏覽器能完成任務與原先控制項結構完全一致，分屬不同判斷。 |
| [來源差異](../../skills/designweave/scripts/qa-repair.mjs) | `changed` 從原始檔名集合找出雜湊改變的檔案。既有自動候選會預先排除額外檔案。 | 這是既有限制下的行為。沒有單獨驗證新增檔案的完整週期。 |

以上五項是對指定提交的程式閱讀，沒有移除保護條件或刻意改寫執行程式。

## 原站重播的兩次結果

這次透過 `npm run demo:redesign` 另跑[既有 Beacon 示範](../../benchmarks/redesign/demo.mjs)。它使用合成站及預先選定的 C 案，可觀察[基準檢查](../../skills/designweave/scripts/redesign-evidence.mjs)、套用與復原，無法評量助手是否選對設計。

- 第一次在候選產生前停止。`ack-db-1440x900` 的 13 步已完成，重播後的畫面有 71 個像素相異，每通道最大差值為 1，超出[現行比較器](../../skills/designweave/scripts/check.mjs)對該尺寸的 64 個像素上限。兩次定位與操作前的畫面摘要相同。原因未確定。
- 第二次另建副本，未調整門檻。原站 8 項通過，三個方向各 8 項通過。套用、復原及再套用各 8 項通過，SP-07 對應 4 個需求，未涵蓋清單為空。這次成功保留為另一份紀錄，無法據此認定原站可穩定重現。

## 重現方法

在上述提交的獨立原始碼副本備妥既有 Playwright 與瀏覽器。把下段存成副本根目錄的暫存 `.mjs`，以 Node 執行。輸出每個尺寸與站點的三個標題、五組查詢。依序用同 ID、其他 ID、`null`、`no-heading` 計數。使用離線合成案例，不啟動套用。

```js
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { siteReference } from './skills/designweave/scripts/product-cases.mjs'

const auth = { request: '使用 DesignWeave 全自動重構網站', source: 'user' }
const tasks = JSON.parse(await readFile('library/extended/workflows.json','utf8'))
const browser = await chromium.launch()
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({viewport:{width,height},locale:'zh-TW',offline:true})
    const page = await ctx.newPage()
    for (const {id, action, recover} of tasks) {
      const url = pathToFileURL(resolve('examples', id, 'index.html')).href
      const labels = []
      for (const part of ['', '#workbench']) {
        await page.goto('about:blank')
        await page.goto(url + part)
        const task = page.locator('dw-workbench #workspace h1')
        if (part) await task.waitFor({state:'visible'})
        await page.evaluate(() => document.fonts.ready.then(() => true))
        labels.push(await page.evaluate(() =>
          [...document.querySelectorAll('h1,h2,[role=heading]')].find(e =>
            e.getClientRects().length && getComputedStyle(e).visibility === 'visible' &&
            e.innerText.trim())?.innerText.trim() ?? ''))
        if (part) labels.push((await task.innerText()).trim())
      }
      const [home, outer, inner] = labels
      const hits = []
      for (const signal of [[home],[outer],[inner],[home,inner],[action+' '+recover]]) {
        hits.push(signal[0] ? (await siteReference(signal, auth))?.caseId ?? null : 'no-heading')
      }
      console.log(JSON.stringify({width,id,labels,hits}))
    }
    await ctx.close()
  }
} finally { await browser.close() }
```

[返回研究索引](README.md) · [全站理解與結構重構規劃](../planning/structural-redesign/index.html)
