# 將實際專案整理成一份撰寫資料

在專案外的私人資料夾使用 UTF-8 JSON。以下是欄位示意。每個值都要回查專案，請勿將示意內容沿用到新產品。使用繁體中文或使用者要求的語言。

```json
{
  "input": "複製這次 scan 的 input 雜湊",
  "id": "ticket",
  "title": "票種詳情",
  "summary": "購票前在原地查閱票種的適用範圍。",
  "audience": ["購票者"],
  "goals": ["讀者能查閱後收合限制說明。"],
  "architecture": [{"title":"票種面板","detail":"按鈕切換同一說明區的可見性。"}],
  "screens": [{"id":"UI-01","title":"購票","detail":"按鈕後方為詳情。","regions":["詳情按鈕","適用範圍"]}],
  "facts": [{
    "id":"E1","source":"index.html","line":1,"end":3,
    "claim":"按鈕展開詳情，預設收合。",
    "attributes":{"component":"詳情按鈕","behavior":"切換可見性","keyboard":"原生 Enter"}
  }],
  "rules": [{
    "id":"FR-01","title":"展開詳情","facts":["E1"],"priority":"P0","screen":"UI-01","region":1,
    "rule":"從收合狀態啟用按鈕後顯示票種限制。",
    "checks":[{"id":"AC-01","given":"詳情收合","when":"按 Enter","then":"顯示限制，aria-expanded 為 true。"}]
  }],
  "notApplicable": {
    "api":{"facts":["E1"],"reason":"本機元件沒有服務呼叫。"},
    "sequence":{"facts":["E1"],"reason":"沒有跨角色訊息。"}
  }
}
```

1. 先固定來源，使用 `scan` 列出的相對路徑與實際行段，`end` 含最後一行。用 `type` 標明 `current`、`request`、`proposal` 或 `unknown`。後者另寫 `question`。直接需求可用 `source: "@request"` 和原句範圍內的逐字 `claim`。未核實不得當成現況。以 `subject`、`when`、`value` 比對衝突，以 `action`、`effect`、`retain` 保留條件與效果。
2. 每個可測行為至少一項需求，每條至少一項具體的 `checks`。給穩定編號。檢查可另列 `facts` 限定該例外、`api` 與 `error` 對應業務代碼、`quality: {metric,procedure,target}` 定義量測。不要宣稱產品已通過。
3. 按實際區域填寫 `screens`，區域從 1 起算。`notApplicable` 只接受 `screens api process state sequence` 五類，必須有獨立依據。找不到資料時使用 `questions`。確認不在任務範圍的掃描提示才能放入 `outside: [{source,line,kind,reason}]`。
4. `owner theme version milestones entities exclusions questions flows api writing` 沿用[規格來源](spec.md)與[專題格式](spec-writing.md)。保留舊版 ID、人工記載與歷史，若有核准稿需提高文件版本。書面證據與實測分開。
5. `scope.json facts.json selection.json trace.json` 只在私人工作目錄。候選使用既有第一版 `data/spec.json` 和相同八章建置器。每份來源上限 1 MiB，大型專案依可獨立理解的任務分冊，列完整跨冊索引，不能截斷。
