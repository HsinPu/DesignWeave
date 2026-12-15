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
