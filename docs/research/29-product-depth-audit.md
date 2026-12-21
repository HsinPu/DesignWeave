# 產品案例、驗收和規格對照盤點

2026-12-21 · DesignWeave 1.122.2 · 本機基準 `9789e17`

[研究索引](README.md) · [升級目標](../planning/product-depth/index.html) · [資料架構](../planning/product-depth/architecture.html) · [逐案清單](../planning/product-depth/cases.html) · [開發與驗收](../planning/product-depth/roadmap.html)

本次核對第一方檔案、頁面和已保存的執行摘要。以下數字描述現有案例與檢查範圍。未把新計畫中的任務算成既有功能，也未重新執行陌生網站試用。

## 網站與任務怎麼計算

| 來源 | 查核口徑 | 1.122.2 的結果 |
| --- | --- | --- |
| [產品操作摘要](../../benchmarks/products/acceptance.json) | 以 `sites[].id` 去重，按 `family` 及 `flows` 分組 | 11 個系列、86 站。81 站各登記一個主要任務，另五站各登記五條流程，共 106 條。這是可辨識的任務數量，網站內還有其他互動。 |
| [站內任務](../../library/extended/workflows.json)與[查詢摘要](../../benchmarks/products/adoption.json) | 對齊站號、任務、角色及保護欄位 | 81 條站內任務、86 列網站查詢和 25 條具名流程。不能將命中計為已採用。 |
| [操作重播方法](../../benchmarks/products/README.md) | 對每站的 `journeys` 加總，另查錯值對照 | 正常、恢復、返回各 172 次，合計 516 次及 86 個錯值對照。共 6,268 步、2,718 筆讀回、304 次下載及 700 筆截圖紀錄。此處以站和尺寸分組。 |
| [站點資料](../../skills/designweave/assets/product-cases.json)及操作摘要 | 保留資料的時效按 `retention` 分組 | 80 站使用記憶體，五站使用工作階段。紙上島 `paper-isle` 將閱讀進度保存在本機，任務另為暫存。重新整理後預期結果因站而異。 |

既有原案、站內任務和具名流程的重播另有 208、162、50 次。與 516 次產品旅程採不同方法。原圖放在本機證據目錄，公開摘要可以比對檔名與摘要值，無法單憑欄位還原完整畫面。[交付紀錄](../../benchmarks/products/README.md)保留量測條件、重拍及限制。

## 規格與對應關係

逐一讀取 [SP-01](../../gallery/specs/SP-01/data/spec.json) 到 [SP-16](../../gallery/specs/SP-16/data/spec.json) 的 `data/spec.json`。用 `flows` 計流程，`flows[].steps` 計轉換，`api` 計契約項目，`screens` 計示範畫面。

- 16 份各有一個具名流程，合計 145 個轉換。分支及重試已經存在。15 份有兩個示範畫面，一份有三個。
- 12 份各有三個 API，另四份各有四個，共 52 個。這是範例契約數，沒有連接正式服務。
- 檢視 16 份規格的 128 個 HTML 檔案，靜態 `href` 未出現指向 `examples/`、`flagships/` 或 `view=site` 的直接連結。這項檢查只涵蓋三種明確路徑。[總覽](../../index.html)和章節導覽仍可使用。
- [Beacon](../../examples/beacon/index.html#workbench) 的任務版為 1.2.5，版面版為 1.0.0。查詢用 `hostId` 與 `measuredAt`。[SP-07](../../gallery/specs/SP-07/data/spec.json) 的交班另涉及事件、版本及負責人。[FR-06](../../gallery/specs/SP-07/requirements.html#FR-06) 與 [AC-06](../../gallery/specs/SP-07/acceptance.html#AC-06) 要求保留舊草稿、讀回新負責人並阻止直接覆寫。兩者能對照做法，現有鍵不足以證實同一契約。

[Beacon 的本機測試規格](../../tests/fixtures/spec-beacon.json)也使用 SP-07 版型，文件代號是 `beacon-replay`，沒有 API。圖鑑裡的 [SP-07 港灣機房](../../gallery/specs/SP-07/index.html)使用 `harbor` 代號，有四份 API。兩份都有 FR-01，定義不同。本節的 16 份只計入圖鑑文件，未加入測試檔案。

## 四站的設計驗收還有哪些未知

[加入工作台後的設計檢查](../../benchmarks/qa/product-cases.json)記錄 Beacon、Keyring、Claims、Cutline。四站各通過兩個指定操作，每站 26 格檢查中有 6 格通過、20 格未驗證。合計 104 格中 24 格通過、80 格未驗證。檢查表可成功重播，仍有畫面需要覆核。

- 以站、尺寸、前後時點和規則分組，每個測點有四類嵌入內容、另有一類背景無法確定。合計 64 格涉及內嵌內容，16 格無法判定背景。這裡計的是規則格數，並非個別元件或缺陷數。
- Cutline 在 390 像素寬的檢查前另記錄七處文字裁切，與同一格的字體規則重疊。不能重加七格，也不能從總分看出實際影響。這批抽查不代表 86 站的整體通過率。
- [原有配色報告](../../benchmarks/results/site-colors.json)另有獨立分母。Filters 原生深色狀態的 240 格限制不可與這四站的量測混算。

## 優化結果的適用範圍

[公開示範與執行方法](../../benchmarks/optimization/README.md)和[陌生站試用](28-auto-optimization-evaluation.md)的題目不同。[試用摘要](../../benchmarks/optimization/trials.json)記錄 1.113.1 與 1.122.0、兩種口令及 16 個合成測試站，共 64 次工作。1.122.0 在兩種口令的必改題都辨識出 8/8 的指定問題，實際改善各 0/8。這批成績無法推論 1.122.2 的改善率。

多分支彈窗、單選群組的鍵盤操作、頁內定位及跨頁共用樣式都曾影響結果。固定題重播、範例資料完整、工具啟動、辨識問題和完成修正是不同的證據。這份盤點不包含任何私人試題、目標網站資料或可用的寫入授權。
