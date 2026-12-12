# 測試紀錄與重跑指南

以下為各階段執行當時的結果。執行命令時請從儲存庫根目錄開始。要重現特定版本，請核對 [變更紀錄](../CHANGELOG.md) 與提交。安裝依賴及瀏覽器的方法見[專案說明](../README.md)。比較題只使用合成資料。

## 紀錄與解讀

- [1.0.0 的完整載入與移除紀錄](results/m5-host.json)包含指定與未指定的首輪請求、Chromium 版本和 React 四組操作。首輪是否載入正文無法測出模型之後會選擇哪種工具。

- [M4 宿主實測](results/m4-host.json)在 Windows 的 Codex CLI 0.177.1 驗證安裝、發現、工具執行和移除。以本機固定回應捕捉首個請求，明確指定技能時 8/8 含完整正文，未指定時 0/8。模型後續自然選用未知。
- [M0 校準](results/m0.json)中正常版 12/12，七種故障全被分辨。缺少瀏覽器會標為未驗證。
- [M1 路由](results/m1-selection.json)是本機 Qwen 只讀描述的模擬選用，8/8 符合預期。另一次 Codex 明確指定的獨立靜態審查找到兩項表單缺陷，未改動範例。
- [M1 跨頁實驗](results/m1.json)採相同 Qwen4、每組三次。無技能 3/3，僅指令 3/3，加入重跑要求 2/3。一次改到了客戶頁且未請求複驗。小樣本不支持技能較佳的結論。首次解析器預試有兩次因 JSON 前有文字未評分，修正解析後完整重跑九次，見[預試紀錄](results/preflight.json)。
- 選用的模型實驗只連線至本機。指定 `DW_ENDPOINT`（如 `http://127.0.0.1:8080`）與 `DW_MODEL`，必要時以 `DW_LOCAL_KEY` 傳入驗證值。依序執行 `npm run bench:select` 和 `npm run bench:pilot`。服務需支援 OpenAI 相容的 chat completions。模型僅能提出 CSS 及請求公開量測，私有評分不送回模型。使用固定種子分組打亂順序，每次新對話，溫度 0.3，每輪輸出上限 640 tokens，最多三輪，每次嘗試時間預算 180 秒，記錄服務回報的 token 數。重現歷史數據需使用該階段的提交和相同模型。
- [M2 保留題](results/m2.json)使用另一組文案和 CSS。公開檢查以 360、1280px 量測，獨立評分以 320、390、1440px 判定。指令組與強制複驗組各通過 3/3，後者有一次進入第二輪。不能由此推論品質提升。先前格式、渲染波動、未啟用寬度比對的[預試](results/m2-preflight.json)不納入本輪成績。執行 `npm run bench:holdout` 重跑，同樣需要本機模型，這組每輪上限為 1024 tokens。
- [M3 建立、改版、審查與跨對話](results/m3.json)分開記錄。預約頁通過四個寬度，後台由 4 步減至 3 步且保留同一組 14 筆結果。審查找出兩項問題，保留正常欄位，檔案無變更。兩份報表都重用操作列，僅有設計文件的組別保留指定的 CSV 提示。
- [額外比較](results/compare.json)只將五個上游專案的文字當作 CSS 生成參考，沒有執行它們的工具。第一次預約頁五組都截斷，第二次有一組使用禁止的 data URI，第三次明示限制後五組均完成兩種寬度的操作。兩名 AI 評審看過匿名截圖，都較偏好這次 DesignWeave 版的辨識度，也指出兩版的輔助文字偏淡。這只是一組畫面，沒有真人評分或跨工具排名。重跑時按 JSON 的 `sources` 將各固定版本的純文字存成 `.artifacts/upstream/<名稱>.md`，執行 `npm run bench:compare`，程式會檢查文字雜湊。
- [M4 檢索](results/search.json)用 36 道內部標註題，29 題有合適資料，7 題應略過。直接查表命中 18 題，別名和 BM25 各命中 29 題並各多帶出 1 筆無關結果，三者都正確略過 7 題。[票券修復](results/advice.json)及[含冷啟動的首輪](results/advice-cold.json)中，別名和 BM25 都通過，直接查表留下刪除線和低對比，第一輪還包含載入模型的時間。這組題目已知，不能推論新任務的成功率。Skill 採別名查表，BM25 僅用於比較。

## 如何重跑

| 命令 | 目的 | 額外條件 |
| --- | --- | --- |
| `npm test` | A–E、檢索、安裝與文件保護 | 本機 Chromium，案例 D、E 重播靜態輸出 |
| `npm run calibrate` | 單獨校準 A 的已知故障 | 本機 Chromium |
| `npm run check:host` | 發現、指定載入、已安裝工具、移除 | Codex CLI，本機模擬回應，無推論 |
| `npm run check:host -- --react` | 加入 React 19 報表預覽的滑鼠和鍵盤操作 | 先執行 `npm --prefix benchmarks/react ci --ignore-scripts` |
| `npm run bench:search` | 重算前三名命中、無關結果、耗時和 UTF-8 大小 | 無模型 |
| `npm run bench:select` | 描述選用模擬 | 本機模型 |
| `npm run bench:pilot` | M1 三組各三次 | 本機模型與 Chromium |
| `npm run bench:holdout` | M2 兩組各三次 | 本機模型與 Chromium |
| `npm run bench:compare` | M3 固定版本的文字參考比較 | 本機模型、Chromium、五份外部文件 |
| `npm run bench:advice` | M4 用 CSS 修復售罄文字 | 本機模型與 Chromium |

`npm run bench:compare` 的原始檔案命名為 `anthropic.md`、`taste.md`、`uipro.md`、`gstack.md` 和 `impeccable.md`。請按來源位置保存原始文字，包含模板語法。以 LF 換行、去掉首尾空白後計算 SHA-256。預試和後續格式的命令、限制及評審紀錄列於 [M3](results/m3.json)。執行順序與模型種子可從各程式核對。沒有服務或資料時，略過選用實驗並標記未驗證。

## 如何看證據

- 瀏覽器報告會分開記錄缺少工具、操作失敗及通過。若畫面與先前不同，請回到相同規格和測試資料重跑，先查差異再調整目標程式。
- `.artifacts/` 僅供本機診斷，可能含私有內容。需要分享時先去除識別資訊，保留檢查命令、版本與失敗原因。已提交的 JSON 是去識別的摘要。
- 本機模型的輸出及耗時可能隨執行環境變化，不能用單次結果推論一般性的優劣。
