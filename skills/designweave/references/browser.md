# 可重跑的瀏覽器檢查

在目標專案根目錄執行，使用該專案已安裝的 Node.js 22+、Playwright 和 Chromium。下方以 SKILL 指代本技能的絕對目錄。若依賴不在，先看專案現有測試方案。無法跑的檢查要標記未驗證。

```sh
node SKILL/scripts/check.mjs capture checks.json evidence/initial
node SKILL/scripts/check.mjs verify checks.json evidence/round1 evidence/initial
```

先確認授權的寫入範圍，證據資料夾必須是新路徑。唯讀審查只用已獲准的外部暫存空間或宿主瀏覽器。不要把含私人資料的畫面或追蹤放進版本庫。每輪保留獨立資料夾，記下候選提交和修改理由。檔案以目前工作目錄為根。

## 範例

```json
{
  "files": ["index.html", "app.js", "site.css", "settings.html"],
  "sizes": [[360, 800], [1440, 900]],
  "cases": [
    {
      "id": "open",
      "path": "index.html",
      "see": ["h1", "#menu"],
      "steps": [["tabTo", "#menu"], ["press", "#menu", "Enter"], ["visible", "#panel"]]
    },
    {
      "id": "settings",
      "path": "settings.html",
      "protect": true,
      "see": ["h1", "#help"],
      "steps": [["click", "#help"], ["text", "#hint", "操作說明"]]
    }
  ]
}
```

- 靜態模式列出頁面和所有必要資源，只在記憶體回應清單內檔案。路徑採相對路徑。若使用開發伺服器，移除 files，改給 origin，如 http://127.0.0.1:5173，path 填入相對頁面路徑，本機站的根路由可填 `/`。直接開啟特定分頁可填 `"fragment":"alerts"`，省略 #。在案例加上 `"query":{"failure":"1"}` 可測試查詢參數，名稱格式與 id 相同，值一律使用字串。不要將密碼或金鑰放入計畫。僅限可信任的本機測試網站。只允許同來源 GET 和 HEAD，阻擋外站、HTTP 重新導向及 WebSocket，請指定最終網址。可能影響開發伺服器熱更新或真正後端交易，這些應使用專案專用測試。
- id 為唯一小寫英數、連字號或底線，首字母為英文字母。可選 ready 指定資料就緒時會出現的 CSS 選擇器。see 指定首屏應完整可見的元素，應有單一匹配，會檢查邊界、中心遮蔽與裁切。不可把正常的長表格捲動容器誤列為首屏控制項。
- 每個 steps 項目依序為動作、CSS 選擇器和必要參數。click、tabTo 無額外參數。press 需已聚焦並提供按鍵。fill、select 提供字串。斷言可用 visible、hidden、text（完整可見文字）、value、checked（布林）、count（非負整數）、attribute（屬性名稱、預期字串）。先檢查結果再看畫面。
- 可選 events 是文件上的 CustomEvent 名稱與預期 detail 陣列，例如 `{"saved":[{"count":1}]}`。先用結果斷言等工作佇列清空再比較所有事件。不要只等第一個事件。沒有可靠完成訊號時列出未驗證部分。
- protect 為 true 的案例在所有尺寸保護。若只改同頁手機版，可改用 `"protectWidths":[1440]` 保護計畫中的桌面寬度。受保護組合須先在 capture 通過。verify 使用相同計畫、平台和瀏覽器版本比較操作前後的視窗截圖雜湊及幾何位置。修復目標在 capture 失敗是合理的，但必須先看 report.json 確認原因。不要對預期改變的區域要求逐像素相同。
- 若主要文件、樣式、腳本、圖片或字型載入失敗，該次量測列為未驗證。報告的 missingResources 只記錄種類。檢查靜態清單是否包含相依檔案，也要確認本機站沒有重新導向。外部服務請先以專案允許的本機替身取代。
- 回傳碼 0 表示計畫內檢查通過，1 表示失敗，2 表示未驗證或設定錯誤。timeoutMs 預設 3500，適用於個別動作。靜態焦點外框與陰影檢查只是一項線索。時鐘、字型、動畫、重複內容和自訂焦點需人工複核，不能由此推論美觀或無障礙合規。
- 圖片雜湊不同時，保留兩份原圖與各自雜湊。保護頁的幾何位置必須一致。像素重算只接受尺寸相同、每個色彩通道變化最多 6/255，且變動像素同時不超過總數的 0.01% 及 64 點。這是處理邊緣繪製波動的工具預設，精確比色任務仍需查看原圖。基準圖若損壞或缺失則未驗證。
