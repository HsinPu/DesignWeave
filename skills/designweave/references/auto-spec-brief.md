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
- 跨參與者時，對每個動作附 `messages: [{"from":"介面","to":"服務","kind":"call","label":"傳送條件"}]`。回應用 reply，例外用 exception。非該 API 的訊息加 `"wire":false`。每張圖最多 6 個角色、36 個訊息、16 個流程主節點，狀態名稱上限 20 字。狀態圖自動排列。沒有顯式分支的平行捷徑和第三條同對狀態轉移會自動另起流程。自我迴圈、複雜分支或過大圖表要改按可獨立理解的任務拆分，保留實際狀態與先後條件。沒有訊息要附不適用理由。
- 以 `operations` 從已核對的服務或契約事實產生 API。`facts` 至少一筆有 `attributes.method` 和 `attributes.path`。成功與錯誤的 checks 都需填 `api`，錯誤另填業務代碼 `error`。各錯誤依端點及代碼配對。相同狀態可有不同處置。
- 每個 operation 需要 `id title facts auth access retry status parameters returns failures`。`failures` 為 `[{"status":410,"check":"AC-07"}]`。`auth` 僅支援 `none` 或 `bearer`，`status` 為 200、201、202 的 JSON。每欄 `{name,type,required,rule,example}`，參數另加 `in`（path、query、header、body）。`type` 可為 string、integer、number、boolean，HTTP 本文的巢狀物件用 `object`，物件陣列用 `array`。兩者改用 `fields` 描述子欄位，可組合至三層。預設用子欄位產生示例。只有 nullable 的容器可另明示 `example: null`。獨立處理 `required` 和 `nullable`。範例須去識別。
- 保留錯誤碼大小寫、底線與連字號，不能改名迎合範例。當來源明定問題類型及實例格式時，failure 可加實際 URN 的 `type` 與去識別的站內路徑示例 `instance`。每個錯誤都給 instance 時匯出為必填。預設類型只作示例。若服務定義有額外必填欄位或格式無法表示，明列差異並留稿。盤點僅對同一份說明內唯一的明示 Base path 自動套用前綴，核對 `baseLine`、`relative` 及實際完整路徑。
- 同一個 HTTP 請求只能有一次終局回覆。不同結局分開繪製。重新確認後才可發出新請求。服務的 reply 和 exception 只放實際回傳資料。用戶端超時、中止、提示、導頁或保存狀態放在轉移的 effect，不得畫成伺服器回覆。示例參數不得取代一般 guard。
- 先核對實際錯誤格式與可匯出範圍。結構化錯誤匯出使用 problem+json 示意。無法表達的串流、錯誤格式、204 或不同認證，改用 `api: [{id,title,method,path,request,response,errors}]` 保留文字與未驗範圍。同一端點只能寫一次。其他有完整結構的端點仍可用 operations。文字端點若已有錯誤代碼，保留在對應的 check.error，工具會把代碼列入可讀內容和待核對清單。沒有來源的代碼不要新增。匯出只含已建模的端點，整份保留為草稿。只有發送端時列待確認，尚未核實路徑不得建立端點。

## 畫面來源與跨角色訊息

- 把 UI 來源的事實連到有 `screen`、`region` 的規則。盤點會讀取部分 HTML、Vue、Svelte、CSS 的字面宣告，包含可定位的行內樣式及同站相對路徑樣式表。建置器依關聯把宣告列在畫面詳情，只作文字對照，不會套用。預檢 `styles` 的行號和範圍需與原檔相符。沒有被自動連結的樣式，仍須核對並明列在畫面說明。
- `style-review` 代表需要複核條件、格式、元件範圍或長度。回看原始檔，將靜態工具未涵蓋的部分放在該來源事實頂層的 `visual`，例如 `"visual":"寬度 480px 以下，導覽按鈕高 46px，聚焦外框為 #244b92。"`。寫在 `claim` 旁邊，別放進選案屬性。把事實連到對應的畫面需求與驗收，不可用「已核對」取代實際規則。變數、層疊與媒體條件要自己判讀，無法確定就保留問題。
- `markup` 只看靜態 HTML。將每條通知與對話框宣告所在行連到 `current` 事實、畫面規則、區域和驗收。工具會在畫面章節列出明示的 `role`、`aria-live` 及適用的 `aria-atomic`。另寫什麼操作會更新訊息、訊息內容與焦點去向。保留動態設定和原生行為限制，呼叫 focus 不保證停用的按鈕取得焦點。不要把宣告當成輔助技術實測。
- 原生 `dialog` 有兩個以上按鈕時，用 `journeys` 及不同的驗收寫出進入、各個選項和離開。把待決狀態命名為明確的「封存確認」或「刪除對話框」等名稱。例如三筆轉移可為「編輯 → 封存確認」、「封存確認 → 編輯」、「封存確認 → 已封存」。分別提供開啟、取消、確認的 `when` 與 `then`，以及有據的初始焦點、按鍵、離開後焦點與資料變化。同一選項的不同按法不能當成兩個結果。逐題複讀 `dialog-…` 的 `probes`。控制項無法歸類時保留待核對。
- 狀態圖 `diagram` 是排列座標，`null` 表示空格。起點來自首條轉移的 `from`。依 `steps` 和實際 SVG 箭頭查方向，照流程圖的分支查結果，按時序圖的訊息順序查先後。
- `handoff` 是原文中明確的角色交互。用該行的事實寫驗收，讓對應 move 帶有實際 `messages`。不可因紙本或離線就略過簽核和通報。規格無關的文字須有合理的排除依據。若 `probes` 某列有 `requireFact`，在 readback 對應列用 `fact` 回填該路徑提供的事實編號，備註中核對原始參與者。

## 容易漏掉的路徑

- 逐項對照每個輸入方式和所有起始狀態。例如點擊、Enter、空白都能切換的控制項，收合和展開兩條驗收的 `when` 可各列三種輸入，另列焦點與無障礙屬性。不能只驗其中一個鍵展開、另一個鍵收合。每條規則都要引用描述這組行為的來源。
- 同一驗收用在不同 move 時，工具會沿用 `given/when/then`。若事實不同，分拆成新的驗收與轉移，或在 move 明寫真正的 `guard/event/effect`。從預檢的 `transitions` 回讀最終內容，不能只看 brief。
- HTTP 回應應區分狀態碼、標頭、實際本文、欄位說明與客戶端處置。來源若用 `body` 表示本文，依原文判斷外層是否真的在傳輸，不可把說明檔整個容器當成回應。重試前置、停止及放棄後的服務狀態要逐一列明。不同錯誤共享同一 HTTP 狀態碼時，仍要各有專屬的驗收及訊息。
- 事件收件與發件分開記錄負責方、`retry` 和 `deliveries`。不要把整組例子或政策從一個方向複製到另一個方向。以一致的端點視角記錄方向。逐項核對訊息的發送者與接收者。來源只載明發布、未載明訂閱者時，時序可指向確有依據的頻道或匯流排，不得虛構下游。實體收件人未必接收同名事件。將成功中的寫入、發送、確認依契約分別畫在 `messages`。另畫失敗後的回復，包含直接成功和再次失敗。相同識別碼代表同一事件。獨立情境請用不同識別碼。用實際引用涵蓋專題 `refs` 的正常和例外驗收。
- 維運要對照樣本與整段門檻。檢查臨界值兩側及相等時的處置。每輪都需畫出達標和未達標後的去向，明確記載停止與誰能復原。不要只用單一示例代表一整段條件。正常、停止或復原應各有引用，並在 playbook 的 `refs` 連回驗收。
- API 從伺服器事實核對方法、完整路徑、認證、本文型別、驗證和所有命名錯誤。服務保證有證據時使用 `operations`，不要為了方便一律改純文字。失敗訊息由回應方指向發送方。重新操作需有獨立的觸發和回復結果。

## 建置前的核對

- 用 `scan` 的 `input` 和目前檔名。AGENTS.md 和 MEMORY.md 保留用於偵測變動，不能引為產品事實。每行 http、caller、interaction、exception、message 等提示，需落在某個 `facts[]` 的 line 至 end 內，或逐項記於有理由的 outside。事實都要有需求及驗收。單筆事實只有一條驗收時，若填 effect，必須逐字等於 then。action 和 retain 使用能在該例 given、when、then 找到的短語。測試檔只作預期依據。
- 原始檔含義不明時列 questions。未執行產品測試、沒有指定視覺偏好或專案沒有遠端服務等，本身不構成文件缺陷。已知不適用時列明依據。不要為了過關而猜測。
- 端點或事件需要對應訊息，HTTP 錯誤要有帶相同 API 和 error 的 check 與 move。外部參與者的實際訊息可用 messages。整份只有前端內部切換時使用 `notApplicable.sequence`。混合產品若有部分流程不涉及傳訊，可以逐一在該 journey 寫 `noSequence: {facts:["E2"],reason:"此操作只變更本機選取狀態"}`。依據須來自該流程的驗收。含 API、訊息的流程不可排除。純服務專案可以明列畫面不適用，仍要有業務路徑、條件、狀態轉移及可觀察的結果。
- 事件、維運等 SP-09 至 SP-16 先讀[專題格式](spec-writing.md)。將專題資料寫入 writing，每一列都有 refs 連到驗收。專題與主要規格的識別碼不得重複。為每個畫面至少指定一條帶 screen 和 region 的需求。事件訊息和資料字典的 `fields` 同樣支援三層 `object` 與 `array`。欄位示例要能對上實際的投遞順序、去重範圍與因果關係。事件的每次投遞要有 eventId、revision、result、reason、refs。維運的 target 是百分比，total 和 bad 是來源提供的樣本，沒有數字不能捏造。
