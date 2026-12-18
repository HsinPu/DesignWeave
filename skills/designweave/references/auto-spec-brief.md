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

## 由同一套驗收產生圖與端點

用 `journeys` 產生流程圖、狀態圖與適用的時序圖。每個 move 的 `check` 對應先前的驗收編號。預設以該條的 given、when、then 作為前提、事件與效果。細分轉移可提供 `guard event effect`，仍須核對原始證據。按事件順序寫每個動作。明列主線與例外，確認後重送應另列一筆狀態轉移。

```json
{
  "journeys": [{
    "id":"FL-01","title":"顯示詳情",
    "moves":[
      {"from":"收合","to":"展開","actor":"購票者","check":"AC-01","label":"展開詳情"},
      {"from":"展開","to":"收合","actor":"購票者","check":"AC-02","label":"收合詳情"}
    ]
  }]
}
```

- 開始為 P01，第一個動作是 P02。例外動作附 `branch: {"question":"仍可用？","pass":"有效","fail":"失效","returnTo":"P02"}`，決定與例外共享編號，如 P03、B03。終止時省略 returnTo。節點標題至多 16 字，通過與失敗標籤各 6 字。返回路徑上的額外轉移加 `recoveryOf: "B03"` 並使用同一個 check，避免誤列為主線。只返回較早的非判斷動作，並核對使用者有無確認、參數及更新時點。
- 跨參與者時，對每個動作附 `messages: [{"from":"介面","to":"服務","kind":"call","label":"傳送條件"}]`。回應用 reply，例外用 exception。非該 API 的訊息加 `"wire":false`。每張圖最多 6 個角色、36 個訊息、16 個流程主節點，狀態名稱上限 20 字。狀態圖自動排列，過大則沿可獨立理解的任務拆分。沒有訊息要附不適用理由。
- 以 `operations` 從已核對的服務或契約事實產生 API。`facts` 至少一筆有 `attributes.method` 和 `attributes.path`。成功與錯誤的 checks 都需填 `api`，錯誤另填業務代碼 `error`。各錯誤依端點及代碼配對。相同狀態可有不同處置。
- 每個 operation 需要 `id title facts auth access retry status parameters returns failures`。`failures` 為 `[{"status":410,"check":"AC-07"}]`。`auth` 僅支援 `none` 或 `bearer`，`status` 為 200、201、202 的 JSON。每欄 `{name,type,required,rule,example}`，參數另加 `in`（path、query、header、body）。`type` 可為 string、integer、number、boolean，物件陣列用 array 並用 `fields` 取代 example。獨立處理 `required` 和 `nullable`。範例須去識別。
- 先核對實際錯誤格式與可匯出範圍。結構化錯誤匯出使用 problem+json 示意。無法表達的串流、錯誤格式、204 或不同認證，改用 `api: [{id,title,method,path,request,response,errors}]` 保留文字與未驗範圍，勿與 operations 混用。只有發送端時列待確認，尚未核實路徑不得建立端點。
