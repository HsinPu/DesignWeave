# 產品案例驗收

## 1.95.0 基準

`baseline.json` 保留 ef91076 的 86 個站點。網站 ID 對應既有入口、任務或具名流程、資料保存範圍與 11 個系列。views 計入可從原站直接打開的主要檢視。journey、exception、expected 是[逐站規劃](../../docs/planning/product-cases/sites.html)的驗收要求。observed 與 runs 記錄原版狀況。後續結果另存。

- 在 1440 × 900 與 390 × 844 各重播 104 個原案檢查、81 個站內情境與 25 條具名流程。跨頁觀察另外核對，方法見[研究紀錄](../../docs/research/24-product-case-audit.md)。
- screensHash 是該站兩個尺寸的 JPEG 串接後的 SHA-256。依序為桌機、手機，每個尺寸取首頁、操作入口和完成畫面。多任務產品以第三條流程起始畫面代表入口，結尾按五條流程依序留存。原圖留在獨立的本機驗收目錄，不加入 Skill 或版本庫。
- 用 `node benchmarks/products/profile.mjs SOURCE_ROOT OUTPUT.json` 在相同電腦上重新量測。可再附網站 ID 限定樣本。每站每尺寸開五次全新文件，保留瀏覽器快取，兩個工作並行。measurements 依序記錄頁面載入至字型和入口就緒的中位數與最大值，以及切換至工作畫面的中位數與最大值，單位毫秒。潮汐商行測試從 80 筆篩出南港 27 筆，包含站內模擬延遲。數字只代表該環境。
- `node --test tests/products-baseline.test.mjs` 核對歷史資料和映射。此測試不給新版本的網站操作評分。

## P1 資料與量測

- [站內交易](../../library/products/journal.js)保留草稿所讀版本與情境，依角色檢查，每個操作只產生一次回執。回傳值和歷史皆為獨立副本。資料只在記憶體，不保存憑證。產品自訂驗證、資料擁有者及可取消範圍。
- `node --test tests/products-state.test.mjs` 驗證錯角色、重送、取消、過期、不同品項和剪輯幀。對尚未升級的獨立 1.95.0 副本執行 `node benchmarks/products/continuity.mjs BASELINE_ROOT --baseline`，兩種寬度都要重現已知落差。新站執行 `node benchmarks/products/continuity.mjs`，必須接續同一筆資料。
- `node benchmarks/products/budget.mjs OUTPUT.json` 比對同機、同瀏覽器 172 組中位數。原版就緒時間第 95 百分位為 216 ms，切換為 35 ms。考慮較多首屏內容與兩個並行程序，目標各為 450 ms、110 ms。任何單筆超過 2.5 秒都要複查，此值僅作停損。原版共用程式 561,083 位元組，增量每站平均約 10 KB，設定 1,400,000 位元組上限。既有發行大小限制仍適用。
