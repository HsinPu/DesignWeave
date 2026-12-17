# 從找到案例到證明有用

2026-12-17 查閱公開儲存庫的結構、操作測試和評測方法。以下以提交連結固定版本，授權連至該版檔案。沒有執行上游程式，也沒有引用其實測分數。後半段另記 DesignWeave 的本機查核，可獨立重播。

[研究索引](README.md) · [五種產品的參考](15-flagship-products.md) · [Skill 架構（離線 HTML）](../planning/flagships/architecture.html)

## 五種證據回答不同問題

### [shadcn/ui](https://github.com/shadcn-ui/ui/commit/a934a52d241f9c6648a153680ea52bd13eb924a1) · [MIT](https://github.com/shadcn-ui/ui/blob/a934a52d241f9c6648a153680ea52bd13eb924a1/LICENSE.md)

[登錄項目的相依關係](https://github.com/shadcn-ui/ui/blob/a934a52d241f9c6648a153680ea52bd13eb924a1/apps/v4/public/schema/registry-item.json#L39-L62)將套件與其他登錄項目分列，[檔案用途及目的位置](https://github.com/shadcn-ui/ui/blob/a934a52d241f9c6648a153680ea52bd13eb924a1/apps/v4/public/schema/registry-item.json#L89-L96)也有獨立欄位。適合研究資源需要什麼、會落在哪裡。能解開相依關係仍無法證明目標專案擁有那些操作，讀到目的路徑也不構成寫入授權。

### [Storybook](https://github.com/storybookjs/storybook/commit/59de6900fe45553a36cfc356b23db5397286b2a7) · [MIT](https://github.com/storybookjs/storybook/blob/59de6900fe45553a36cfc356b23db5397286b2a7/LICENSE)

[渲染後的操作](https://github.com/storybookjs/storybook/blob/59de6900fe45553a36cfc356b23db5397286b2a7/docs/writing-stories/play-function.mdx#L7-L21)把開啟元件與執行互動分開。一個驗證能從初始表單開始，輸入後再檢查回饋。這種情境比只有預覽圖更容易重播。單獨元件通過，無法推論返回列表、重整或跨頁資料仍然正確。

### [Mock Service Worker](https://github.com/mswjs/msw/commit/82d330fda6e5187f6a8f0cab20c4dc65236151fd) · [MIT](https://github.com/mswjs/msw/blob/82d330fda6e5187f6a8f0cab20c4dc65236151fd/LICENSE.md)

[瀏覽器攔截方式](https://github.com/mswjs/msw/blob/82d330fda6e5187f6a8f0cab20c4dc65236151fd/README.md#L45-L60)和[Node 端攔截方式](https://github.com/mswjs/msw/blob/82d330fda6e5187f6a8f0cab20c4dc65236151fd/README.md#L97-L108)分別說明請求在哪一層被接手。它的參考價值在把延遲、錯誤及成功回應從畫面中獨立出來。兩種執行環境的機制不同，不能從範例推論直接雙擊本機 HTML 就能啟用其 Service Worker，也不能用模擬結果保證真實服務行為。

### [Playwright](https://github.com/microsoft/playwright/commit/d4b2d94168e1ccf49a2e1105cef3f2fec7f342a0) · [Apache-2.0](https://github.com/microsoft/playwright/blob/d4b2d94168e1ccf49a2e1105cef3f2fec7f342a0/LICENSE)

[測試頁與情境隔離](https://github.com/microsoft/playwright/blob/d4b2d94168e1ccf49a2e1105cef3f2fec7f342a0/docs/src/test-fixtures-js.md#L24-L33)、[準備及清理測試資料](https://github.com/microsoft/playwright/blob/d4b2d94168e1ccf49a2e1105cef3f2fec7f342a0/docs/src/test-fixtures-js.md#L118-L122)和[隔離與追蹤](https://github.com/microsoft/playwright/blob/d4b2d94168e1ccf49a2e1105cef3f2fec7f342a0/README.md#L78-L90)提供重現操作順序的依據。可分辨前一次操作留下的儲存狀態與本次錯誤。工具只會檢查明確寫下的條件，僅核對列數會漏掉「同樣兩列、不同主鍵」。

### [Anthropic Skill Creator](https://github.com/anthropics/skills/commit/c82f95bc9d46711013adb11f692bcd915f559ce0) · [Apache-2.0，僅該子目錄](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/LICENSE.txt)

查閱範圍限定在 `skills/skill-creator/`。[同題基線](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md#L184-L187)區分全新與既有 Skill 的比較，[盲比方法](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md#L325-L330)可降低先入為主的偏差，[多次執行的統計](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/scripts/aggregate_benchmark.py#L46-L56)另列分散情形。這些方法有助於分開檢查啟動、採用和結果品質。小樣本的偏好無法代替功能正確性，重複同一題也不會增加題型數。

## 本機查核

DesignWeave 1.65.0，提交 `f208c9c`，Windows、Node.js 24.15.0。以下數字來自本機索引、測試描述及唯讀探測，沒有對 81 站重做視覺評分。

| 檢查對象 | 觀察 | 解讀限制 |
| --- | --- | --- |
| [案例索引](../../skills/designweave/assets/cases.json) | 81 案共記錄 391 個狀態，70 案少於 6 個狀態 | 狀態可以是同一頁的不同操作，無法換算成獨立頁數。 |
| 各站的 `check.json` | `cases` 合計 104 項，70 站各有 1 項 | 一項可能包含多步，項數不能當成按鈕數或功能覆蓋率。 |
| [來源盤點](../../skills/designweave/scripts/auto-source.mjs) | 直接把各 `examples/<id>` 當成獨立重構根目錄，81 次均遭拒。81 站都引用上層共用樣式或程式，盤點都有未解析的本機相依。其中 6 站另有動態路由或匯入訊號。 | 這是隔離邊界的測試，原本整組圖庫與檢索仍有各自的使用方式。6 站包含在 81 站內。 |
| [候選產生](../../skills/designweave/scripts/auto-design.mjs) | 內建流程依標題命中預設主題，記錄一個案例狀態，依品牌鎖定情形參考配色。A、B、C 版面來自固定樣式，另外可由宿主提供排版。 | 有引用紀錄無法證明案例本身改變了布局或操作。 |
| [自動目標](../../skills/designweave/scripts/auto-plan.mjs)與[歷史紀錄](../../benchmarks/auto/acceptance.json) | 內建附加目標檢查寬度超過 1120 或操作區小於 48。該版三個合成站的九筆助手紀錄都選 A。 | 仍另有 QA 與保護檢查。這個分布不能證明總是選 A、A 最好，或現有評測能分辨每一個領域的資訊層級。 |

### 單獨改變領域訊號的對照

[自動比較的改善判定](../../skills/designweave/scripts/auto-compare.mjs)會檢查既有量測目標是否全部解除，或原本阻擋的 QA 問題是否清空。當原先沒有阻擋、也沒有既有量測目標，單純新增一個可見性訊號不會讓候選取得改善資格。

以下把相同手機尺寸、內容寬度和操作區高度交給同版 `objectives`。分別送入 `false` 和 `true`，本機結果皆為 `[]`。`modelAndSendVisible` 是這次探測特意加入的欄位，沒有執行瀏覽器量測。這只能證明既有函式不辨認此欄位，不能據此推論其他 QA 檢查也看不到畫面變化。

```js
import {objectives} from './skills/designweave/scripts/auto-plan.mjs'
for(const visible of [false,true]){
  const observed=[{case:'chat',size:[390,844],metrics:{width:356,tap:48,modelAndSendVisible:visible}}]
  const plan={check:{cases:[{id:'chat'}]}}
  console.log(visible,objectives({observed,plan}))
}
```

### 五句原文的檢索結果

使用 [`lookup`](../../skills/designweave/scripts/cases.mjs) 的文字模式，沒有手工指定動作。第三欄只指出輸出尚未證明的部分，沒有斷言整個案例庫皆無該能力。

| 原文 | 案例與已辨識動作 | 沒有從這次命中得知 |
| --- | --- | --- |
| 多台 Server 比較 GPU 顯存與歷史趨勢，確認告警 | `beacon` → `fleet-health` | 哪張 GPU、時間區間、告警確認結果 |
| 企業後台跨頁勾選費用，批次退回並保留篩選 | `filters` → `filter-list` | 選取集合、部分失敗、返回條件 |
| SaaS 專案看板拖曳任務後同步更新週期與列表 | `relay` → `task-board` | 拖曳的目標位置、跨檢視一致性 |
| 剪輯台分割片段，調整字幕並匯出 SRT | `cutline` → `blade-clip`、`export-edit` | 幀邊界、字幕內容、匯出格式 |
| 切換本機 AI 模型，保留上一段對話並查看 GPU 記憶體 | `no-match` / `no-task` | 模型切換、對話連續性、記憶體來源 |

五次 `uncovered` 均為空陣列。文字沒有被辨識成已知動作時，該欄沒有列出原句中所有未處理的要求。這組小樣本刻意挑選複合需求，不能推估一般使用者的命中率。

### 重播方法

在上述版本的來源根目錄啟動 `node --input-type=module`，將下列程式經標準輸入交給 Node。PowerShell 可將程式放在 UTF-8 here-string 中傳入。只讀取本機索引、作者檔與前端盤點，沒有呼叫套用或改寫基準。

```js
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {lookup} from './skills/designweave/scripts/cases.mjs'
import {readTree} from './skills/designweave/scripts/auto-source.mjs'
import {inventory} from './skills/designweave/scripts/redesign-inventory.mjs'
const data=JSON.parse(readFileSync('skills/designweave/assets/cases.json')).entries
const read=p=>readFileSync(p,'utf8')
const stats={total:data.length,statesUnder6:0,states:0,checks:0,one:0,shared:0,blocked:0,unknownLocal:0,dynamic:0}
const issue={}
for(const r of data){
 const d='examples/'+r.id
 stats.states+=r.states.length
 stats.statesUnder6+=Number(r.states.length<6)
 const plan=JSON.parse(read(d+'/check.json'))
 stats.checks+=plan.cases.length
 stats.one+=Number(plan.cases.length===1)
 stats.shared+=Number(/\.\.\/site\.(?:css|js)/.test(read(d+'/index.html')))
 try{await readTree(resolve(d))} catch(e){
  stats.blocked++
  issue[e.message]=(issue[e.message]||0)+1
  const inv=await inventory(resolve(d))
  stats.unknownLocal+=Number(inv.unknown.some(v=>v.reason==='unresolved local dependency'))
  stats.dynamic+=Number(inv.unknown.some(v=>v.reason==='runtime route or import'))
 }
}
console.log(stats,issue)
for(const text of ["多台 Server 比較 GPU 顯存與歷史趨勢，確認告警","企業後台跨頁勾選費用，批次退回並保留篩選","SaaS 專案看板拖曳任務後同步更新週期與列表","剪輯台分割片段，調整字幕並匯出 SRT","切換本機 AI 模型，保留上一段對話並查看 GPU 記憶體"]){
 const res=await lookup({text,mode:'redesign',limit:3})
 console.log(JSON.stringify({text,status:res.status,reason:res.reason,items:res.items.map(i=>[i.id,i.matched]),uncovered:res.uncovered}))
}
```

若重播時版本、工作目錄或來源樹已變動，請連同差異解讀，勿將本頁快照視為新版本的驗收結果。
