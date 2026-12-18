# 流程圖和專題寫法

配合[網頁規格書](spec.md)使用。先列出讀者需要做的判斷、能查到的事實與待確認的空白。每次從 `list` 選最接近的案例，再用 `pattern` 看它如何把專題、分支與驗收連起來。只有需要完整八章時才建立 `example`。將 `SKILL` 換成安裝目錄。

```sh
node SKILL/scripts/spec.mjs list "事件"
node SKILL/scripts/spec.mjs pattern SP-12
node SKILL/scripts/spec.mjs example SP-12 event-example
```

- `layout` 決定首頁主題。沒有特別指定時用 SP-07。`writing` 是可選的專題清單，能在任一版型混用。每段有 `id, type, title, intent, refs`，另加下表的欄位。`intent` 交代要回答的問題、範圍與前提。每份文件最多 12 段。
- `refs` 是本文件既有驗收條件的 ID 清單。專題、每筆規則或情境、各替代案、投遞、欄位映射、排查步驟、發布階段、衡量事件及流程節點都要有。由驗收引用相符的需求、端點和錯誤。未確認資料可寫入 `questions`，避免拿範例代替產品事實。
- 沿用既有 `steps` 和章節。詢問「下一步往哪走」時用 `process`，詢問「這個狀態能接什麼事件」時用 `steps` 與 `diagram`，詢問「誰先送出或回覆」時用 `sequence`。三種圖可以並存，須核對同一件事的名稱、時限及結果。

## 流程圖

先寫一條完成任務的主路徑。對每個判斷點，明列繼續的標籤、另一種結果、誰處理、保留什麼、回哪一步或如何結束。以短標題提問，細節寫進 `detail`。並行工作、三種以上互斥結果和不同角色的長流程可按責任拆成多個流程，另用決策表寫完整組合。圖內只演練已敘述的路徑。

- `flows[].process` 有 3 到 16 個主節點，每筆用 `id, title, actor, detail, refs`。同流程 ID 唯一，以英文字母開頭，可接英數字、底線和連字號，至多 24 字元。標題至多 16 字元，手機圖盡量控制在 8 字內。完整動作另有逐步說明。
- 首尾為起點和終點。中間節點可加 `branch`，它有相同五個欄位，加上不同的 `pass, fail` 短標籤，各最多 6 字元。`pass` 接主路徑下一步，`fail` 接這筆分支。分支若有 `returnTo` 就回到較早的非判斷節點，沒有就結束。每個返回目標最多接受三條返回線。
- 範例片段可以合併到全新的 `init` 來源。這項假設只用來示範手動校正，真實規格應註明服務、要求或測試依據。

```json
{
  "requirements": [
    {"id":"FR-1","priority":"P0","title":"核對盤點數","rule":"只允許 0 到 99 的整數。錯誤保留原值，可回欄位修正。"}
  ],
  "acceptance": [
    {"id":"AC-1","requirements":["FR-1"],"given":"已選定一項商品","when":"輸入 0 後確認","then":"顯示確認數量 0。"},
    {"id":"AC-2","requirements":["FR-1"],"given":"已選定同一項商品","when":"輸入 100 後確認","then":"停留在數量欄，保留 100，提示輸入 0 到 99。"}
  ],
  "flows": [{
    "id":"FL-1","title":"確認盤點數",
    "steps":[
      {"from":"待輸入","event":"送出有效整數","to":"已確認"},
      {"from":"待輸入","event":"超出範圍","to":"待更正"},
      {"from":"待更正","event":"修改","to":"待輸入"}
    ],
    "process":[
      {"id":"P1","title":"選定商品","actor":"店員","detail":"確認目前品名。","refs":["AC-1","AC-2"]},
      {"id":"P2","title":"輸入數量","actor":"店員","detail":"保留輸入字串直到確認。","refs":["AC-1","AC-2"]},
      {"id":"P3","title":"數量合法？","actor":"表單","detail":"檢查整數與兩個邊界。","refs":["AC-1","AC-2"],
       "branch":{"pass":"是","fail":"否","id":"B3","title":"提示範圍","actor":"表單","detail":"保留原值，焦點回到數量欄。","refs":["AC-2"],"returnTo":"P2"}},
      {"id":"P4","title":"顯示確認數量","actor":"表單","detail":"0 也要顯示。","refs":["AC-1"]}
    ]
  }],
  "writing": [{
    "id":"DT-1","type":"rules","title":"數量判定","intent":"比較合法整數和其他輸入。","refs":["AC-1","AC-2"],
    "columns":["為 0 到 99 的整數"],
    "rules":[
      {"id":"R1","pattern":"1","outcome":"確認","explanation":"數值含兩端，0 也合法。","refs":["AC-1"]},
      {"id":"R2","pattern":"0","outcome":"更正","explanation":"保留原值，顯示提示。","refs":["AC-2"]}
    ]
  }]
}
```

## 專題欄位速查

方括號代表列表。表格中的每筆物件列仍需寫 `refs`，共用的 `fields` 格式見[結構化 API](spec.md#結構化-api)。事件和資料的 `object`、`array` 都用 `fields` 保留巢狀欄位，容器合計最多三層。每個最上層欄位有自己的資料對照，子欄位另寫規則。兩個編號分別是專題首頁與內嵌例子。

| 讀者與案例 | 在共用欄位之外還要寫什麼 | 應該核對的反例 |
| --- | --- | --- |
| 產品規則 `rules` · SP-09 / 01 | `columns[]` 與 `rules[{id,pattern,outcome,explanation,refs}]`。1 至 8 個布林條件，依欄序用 `1`、`0`、`*` 表示是、否、任意。 | 每組輸入恰好命中一條。比較同額、不同優先序和版本衝突。組合匯出為 JSON。 |
| 行為驗收 `examples` · SP-10 / 02 | `given, when, then, columns[], examples[{values,refs}]`。用 `<start>` 等代號，欄名與代號相同，值皆為字串。 | 每列由相同初始狀態開始。測剛好相接、前後重疊與完全包含。`.feature` 仍需步驟實作。 |
| 架構決策 `adr` · SP-11 / 03 | `drivers[], options[{id,name,pro,con,refs}], choice, consequences, revisit`。`choice` 取選項 ID。 | 比較至少兩案，記下採用後代價和何時重議。Markdown 匯出不代表核准。 |
| 事件 `event` · SP-12 / 06 | `channel, name, action, correlation, fields[], retry, deliveries[{eventId,revision,result,reason,refs}]`。以本端為準，`action` 取 `send` 或 `receive`。關聯欄位為必填非空字串。`name` 以英文字母起始，可用英數字與底線，段落間用單一句點或連字號，至多 128 字元。保留傳輸時的大小寫，不能冒用 `prototype` 或 `constructor`。 | 區分工作 ID、投遞 ID 與版本。同 ID 重送必須同版。示範亂序、缺版補讀及取消後晚到。匯出 AsyncAPI 3.1。 |
| 資料 `record` · SP-13 / 08 | `source, destination, retention, fields[], mappings[{name,origin,transform,invalid,refs}]`。各欄位恰有一份來源對照。 | 對比缺欄、`null`、0 與單位轉換。JSON Schema 和內建試填只檢查可表達的結構，跨欄與時區規則另測。 |
| 值班 `playbook` · SP-14 / 07 | `owner, signal, window, target, total, bad, steps[{check,evidence,act,stop,refs}], escalation, resolve`。目標用百分數，例如 `99.5`。 | 寫出分母、觀測不足、停止動作、升級條件及恢復證據。零分母不判成功。試算不會操作設備。 |
| 遷移 `release` · SP-15 / 05 | `unit, invariant, rollbackLimit, stages[{name,share,owner,change,gate,stop,rollback,refs}]`。`share` 用遞增的 0 到 100 整數。 | 固定分組，逐階段列停止、回退與不可逆界線。不要把回退程式寫成自動復原資料。 |
| 衡量 `funnel` · SP-16 / 04 | `unit, window, exclude, privacy, events[{name,trigger,properties,dedupe,count,refs}], guardrail`。 | 封閉漏斗逐步不增。區分起點分母和上一步分母，說明去重、撤回同意和觀測窗。範例數字不代表實測。 |

## 交付複查

從專題及圖中各挑一個反例，沿連結核對需求、條件、端點代碼及復原描述。再由 API 回到指定節點。試一次鍵盤走訪、返回分支、手機重排和列印，開啟匯出的檔案核對實際欄位。執行 `build` 和 `check` 只證明文件在支援範圍內一致。只有另獲授權並有證據的產品驗收才能列為通過。
