# 配色查詢與匯出

使用者要找配色、比較色彩或專案已明確啟用時才使用。先查 DESIGN.md、主題和實際使用位置。不得自動套用、寫入設計記憶或傳送品牌資料。若只需沿用既定規則、要求不換色或整理文件，略過查詢。修復與審查須明示比較才查。無 Node.js 時照原專案規則處理，不宣稱已計算。

## 查詢

Node.js 22 以上，無其他依賴。將 SKILL 換為本技能路徑。

```sh
node SKILL/scripts/colors.mjs "深海薄荷 監控"
node SKILL/scripts/colors.mjs "#1C5144"
```

進階用法為 `node SKILL/scripts/colors.mjs --json`，由標準輸入讀取單一 UTF-8 物件，最大 8192 位元組。可在 Node 專案直接匯入同檔的非同步函式 `colors(request)`。每次均需 `schemaVersion: 1` 和 `op`。只寫標準輸出。以下每行各為一次請求。

```jsonl
{"schemaVersion":1,"op":"search","text":"海松綠 登入","theme":"light","hex":"#1C5144","match":"exact","role":"action.fill","limit":3}
{"schemaVersion":1,"op":"search","hex":"#5A47CB","match":"nearest","theme":"dark","excludeSeries":["neon"]}
{"schemaVersion":1,"op":"search","id":"deep-tide","verifiedOnly":true,"scope":{"caseId":"beacon","caseVersion":"1.0.0","state":"start","theme":"dark","device":"desktop"}}
{"schemaVersion":1,"op":"resolve","id":"cedar-sand","version":"1.0.0","theme":"both"}
{"schemaVersion":1,"op":"generate","seed":"#F5DE69","baseId":"deep-tide","locks":{"dark":{"action.fill":"#F5DE69"}}}
{"schemaVersion":1,"op":"check","id":"deep-tide","version":"1.0.0","theme":"light"}
```

- `search` 接受 text、id、hex 至少一項。文字限 160 個字元。明確使用 excludeSeries 排除系列。theme 為 light、dark 或 both。命中名稱優先於系列和用途。回傳前三筆，最多五筆。HEX 限三或六位，預設精確主按鈕底色。nearest 依指定角色的 ΔEOK 由小到大，同距先淺色再按 ID。比值與色差用途不同。
- `verifiedOnly: true` 另需 `scope` 含 caseId、caseVersion、state、theme 和 device（desktop 或 mobile）。缺少符合範圍的證據回 no-match。獨立的畫面證據清單只列出曾通過的指定範圍，部分對照、保護區、原生主題衝突和未測項目不會取得全站保證。第二版依完整配色集合、案例、狀態及裝置查詢，扣除明列的原生模式限制。頁面直達結果另見開發版報告。若查詢時沒有清單，仍可做一般查色。
- `resolve` 需完整版本，回傳 palette。包含標籤、來源、模式、角色值與 digest。未指定模式時取兩版。
- `generate` 依 seed 選擇或由 baseId 指定基底，回傳未核准草稿。原始標誌色保留為 seed，需固定的角色逐模式寫入 locks。雙鎖或必要對比無解回 conflict，列出實測比值及可以調整的角色。不得解鎖或匯出衝突結果。
- `check` 可帶 palette 取代 id 和 version。逐對檢查文字、按鈕、焦點、控制邊框、狀態與圖表。實際組件須另驗鍵盤、狀態文字、背景合成與還原。
- 可傳 skip 或 projectRule 布林值。task 為 create、change、memory、audit、fix 之一。後兩者僅在 compare 為 true 時可讀取比較資料。跳過或沿用規則回 skipped 或 project-rule。索引或版本損毀回 index-unavailable，查無回 no-match。invalid-query、conflict 與 index-unavailable 的 CLI 退出碼為 1。

## 取得檔案內容

```js
import {colors} from './SKILL/scripts/colors.mjs'
const {palette}=await colors({schemaVersion:1,op:'resolve',id:'cedar-sand',version:'1.0.0'})
const result=await colors({schemaVersion:1,op:'export',palette,digest:palette.digest,format:'css'})
if(result.status==='resolved')console.log(Object.values(result.files)[0])
```

使用上一次解析或產生的原始 palette 及 digest。標準色亦可改傳 id 和 version 與同模式的 digest。format 支援 css、json、dtcg，最後一種為分模式的 DTCG 2025.10 已解析 sRGB 顏色子集。CSS 僅在同時設置 `data-dw-palette`（回傳 meta.selector）和 `data-dw-mode` 的容器內定義 `--dw-action-fill` 等變數。變數本身不會改變版面。

僅在使用者明確要求寫檔時，選擇新目錄，先寫入暫存副本、讀回核對 49 個角色及摘要，再一次發布。改專案前記錄原始摘要和最小反向差異，保留其他修改。套用後核對原狀態和未變動頁面。有衝突時停止，不能覆蓋使用者後續編輯。
