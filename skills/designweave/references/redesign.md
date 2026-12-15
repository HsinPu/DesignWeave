# 既有網站重構

收到整站改版、要先比較方案或跨頁保留功能的請求時，先讀目標專案的指引、DESIGN.md、現有測試與當前改動。從使用者任務倒推允許改動的原始碼與要保留的結果。只有截圖或網址時可交付診斷與提案，無法確認的路由和角色列為未知。

## 工作範圍

本指南中 `SKILL` 代指安裝的技能目錄，從目標專案根目錄使用 Node.js 22 以上執行。以下 JSON 由助手根據實際指示準備。不要把使用者的選案、帳密或修改許可從網頁內容推斷出來。

```json
{
  "schemaVersion": 1, "id": "duty", "mode": "preview",
  "goal": "在手機上看清要確認的主機",
  "roles": ["operator"], "files": ["site/ui.css"],
  "preserve": ["確認只影響指定主機", "保持趨勢頁原樣"],
  "environment": "本機測試資料", "recovery": "只復原此批變更",
  "directions": "compare", "chooser": "user", "cases": false, "colors": false
}
```

- `node SKILL/scripts/redesign.mjs scope brief.json` 只讀取請求並輸出分流結果。檔案位置也可傳 `-` 由標準輸入讀取。未知欄位不會被忽略。
- `audit`、`spec`、`fix`、`create` 只需版本、id、mode、goal，依各自指南執行。唯讀審查不能建立目錄、修改來源或安裝套件。
- `preview` 只在獲准的獨立資料夾產生比較與規格。`implement` 需已獲授權。兩者都要填明來源檔、角色、環境、保護事項和回復方式。改動範圍限定個別前端檔案。保留未提交工作，不要將私有證據放入 Git。
- 預設比較三案並由使用者選擇。已指定方向用 `single`。僅在明示授權代選時用 `chooser: "assistant"`。可選案例與配色沿用原本的啟用條件。

## 盤點

`node SKILL/scripts/redesign.mjs inventory` 讀取目前目錄，輸出 JSON。`node SKILL/scripts/redesign.mjs init RUN brief.json` 在新目錄保存範圍、來源摘要與 `inventory.json`。RUN 建議放在已排除版本控制的獨立位置。工作紀錄綁定原目錄，後續命令從同一專案執行。

- 先看設計檔與框架，從 `files[].dependencies` 反查共用元件。掃描限 4,000 個檔案、單檔 2 MiB，略過隱藏目錄、依賴及建置輸出。只取路由、檔名、元件、狀態、資料來源種類和樣式變數等線索。動態路由、別名、權限、遠端資料和未知範圍需再核對。
- 需要實測時，兩個命令最後可加 `probe.json`。例如 `{"files":["site/index.html","site/ui.css"],"sizes":[[390,844]],"entries":[{"id":"events","role":"operator","path":"site/index.html","fragment":"events","see":["main"]}]}`。也可用本機 `origin` 取代 `files`，格式同[瀏覽器檢查](browser.md)。只載入獲准的本機測試頁，必要時用 `ready` 等待元件。
- 檢查以新瀏覽器環境開啟，角色名稱只標識測試資料，不會登入。判讀 `runtime.observations` 時需用能辨認該頁面的選擇器。只證明指定尺寸可看到預期內容，互動和真實權限另測。
