# 實測兩個監控台，規格連到哪一步才有用

2026-12-15 在 DesignWeave 1.26.0、提交 `9080ae1` 的原作查核。Beacon 和 Pulsegrid 案例版本皆為 1.0.0。這是離線示範資料，沒有連接監控服務。

**「確認」、「認領」和「結案」會改變不同的資料。** Beacon 的確認表示已讀。Pulsegrid 的認領會指定負責人，轉派會更換負責人，結案則會改變待處理清單。這些操作都無法證明主機已恢復。[先接手者優先](12-spec-acceptance.md)是另一個虛構例子，不能套用到這兩個案例。

| 先看原作 | 首頁預覽 | 在電腦上重現 |
| --- | --- | --- |
| Beacon 多機監控牆 | [桌面](../../examples/previews/beacon-desktop.webp) · [手機](../../examples/previews/beacon-mobile.webp) | 在瀏覽器開啟 [Beacon](../../examples/beacon/index.html)，進入「異常事件」 |
| Pulsegrid 服務監控 | [桌面](../../examples/previews/pulsegrid-desktop.webp) · [手機](../../examples/previews/pulsegrid-mobile.webp) | 在瀏覽器開啟 [Pulsegrid](../../examples/pulsegrid/index.html)，從「待處理告警」進入 PG-104 |

GitHub 會將 HTML 顯示為原始碼。要操作請在本機保留整個 `examples/` 目錄，開啟對應的 `index.html`。上表的 WebP 是既有預覽，以下結果來自另外重播的操作。

## Beacon 的對照實驗

**問題**　如果規格只寫「確認後待辦從三筆降為兩筆」，能發現按錯主機嗎？

[既有步驟](../../examples/beacon/check.json)先篩選警告，查看 `db-tpe-01` 趨勢，再進入事件列表。第 7 步點第一顆確認按鈕，第 8 步查 `#open` 的數字。實驗在兩個獨立的瀏覽器環境分別重播前六步。第二次只替換第 7 步的目標，兩次都執行相同的第 8 步。

| 第 7 步實際確認的主機 | 待確認 | `db-tpe-01` 按鈕 | `jobs-khh-02` 按鈕 | 狀態訊息 |
| --- | --- | --- | --- | --- |
| `db-tpe-01`（原本順序） | 2 筆 | 已確認，停用 | 確認事件 | 已確認 db-tpe-01 |
| `jobs-khh-02`（對照） | 2 筆 | 確認事件 | 已確認，停用 | 已確認 jobs-khh-02 |

兩次第 8 步均通過，兩台主機仍顯示「警告」。若要手動比對，開啟「異常事件」，先確認第一台，重新載入回到三筆後改確認第二台，觀察兩列的按鈕與總數。這項實驗量到的是單一斷言能辨認的差異，沒有改動原本的測試。

**較精確的規格寫法**　確認 `db-tpe-01` 後，該列改為「已確認」且不可重按，`jobs-khh-02` 仍可確認，待確認剩兩筆。取樣未變時，兩列仍為警告。這樣就能從錯誤列、錯誤數量和誤改健康狀態三個方向找問題。

對照[案例測點 `host-ack`](../../library/cases/beacon/case.json)、[確認與重新繪製](../../examples/beacon/app.js)及[已讀的頁面說明](../../examples/beacon/index.html)。`#alerts` 只會開啟列表，重新載入不會保留剛才確認過的列。

## Pulsegrid 的同一頁有兩個狀態

先看[案例測點](../../library/cases/pulsegrid/case.json)和[原始步驟](../../examples/pulsegrid/check.json)。操作時選「1 小時」，再進入 PG-104「閘道回應逾時」。

| 測點 | 步驟與頁面 | 既有斷言看什麼 |
| --- | --- | --- |
| `alert-detail` | 第 4 步，`#incident` | `#context` 顯示 API Gateway、20:35、714 ms。 |
| `alert-ack` | 第 7 步，`#incident` | 選張立可並按「認領告警」後，`#result` 顯示「處理中 · 張立可」。 |
| `alert-closed` | 第 12 步，`#log` | 結案後，最新紀錄的摘要與原填寫內容一致。另有第 10 步檢查剩 1 件告警。 |

直接開 `#incident` 會看到 PG-104「待認領」。只有頁面網址無法還原第 7 步的負責人。直接開 `#log` 也不會自動生成第 12 步的結案紀錄。

**另做的轉派對照**　重播到第 7 步後，插入以下操作，再接回第 8 至 12 步。這些插入動作不在原本的 `check.json` 內。

1. 填入非空白摘要，改選紀青，先不按「更換負責人」。結果仍顯示張立可，「確認結案」停用。
2. 按「更換負責人」，結果改為紀青。只填空白仍不能結案。填回原定摘要，按「確認結案」並開啟「查看處理紀錄」。
3. 由新到舊看到紀青結案、紀青接手自張立可、張立可認領。回總覽比對相同的 20:00–21:00，折線座標與處理前一致，第一個服務仍顯示「逾時」。重載紀錄頁後，處理紀錄清空。

[實作](../../examples/pulsegrid/app.js)把下拉選項、已確認的負責人及結案旗標分開。比較折線時要固定時間範圍。初次將預設的六小時與一小時相比，座標不同。改用相同的一小時才排除選取範圍造成的差異。這裡驗證的是單一瀏覽器內的轉派與顯示，無法推論跨使用者的競爭處理、權限或持久化。

## 81 個案例裡，頁面和測點怎麼對應

以下依[核准案例](../../tools/library.py)、[步驟重播](../../benchmarks/colors/replay.mjs)及[盤點基準](../../benchmarks/fixtures/site-colors.json)計數。以案例為單位區分同名頁面，兩個尺寸只計一次。

| 查核對象 | 本次觀察 | 引用規格時的意義 |
| --- | --- | --- |
| 案例與狀態 | 81 案有 391 個指定測點，狀態名稱去重後只有 291 種。`start` 出現 81 次。 | 同一版本內以「案例＋狀態」可區分 391 筆。跨版本還要核對案例版本及來源摘要。 |
| 直達頁面 | 382 頁可直達，275 頁有測點落在該頁，其中 60 頁對應多個測點。其餘 107 頁分布於 56 案。 | 107 頁也有直達檢查。某頁可能是流程的中繼頁，沒有指定停下來觀察的狀態。 |
| 測試與步驟 | 104 組測試共 1,222 步，其中 485 步屬於檢查結果的操作。391 個測點包含 81 個起始點與 310 個後續步驟。 | 第 0 步取首次可見條件。後續測點對應測試中編號從 1 起算的步驟。測點數、步驟數和通過數各有不同含義。 |
| 程式碼定位 | 在各測點指定的來源檔內，以原文搜尋 `reading.json` 的定位字串，386 筆命中一次，5 筆命中兩次。 | [原始碼摘錄工具](../../tools/detail.py)從第一個相符行附近取片段。例見 [Filters 的提示](../../library/cases/filters/reading.json)，`orders.filter` 在[程式中](../../examples/filters/filters.js)分別用來篩訂單及分組。多次命中本身無法判定片段有誤。 |

## 如何重現與核對範圍

本次使用 Node.js 24.15.0、Playwright 1.64.1 與 Chromium 156.0.8078.4。依[開發環境說明](../../README.zh-TW.md)準備相依套件，在專案根目錄執行。第一行重播原作的直達頁與指定測點，第二行只選取原有的兩個測試。上文替換主機與插入轉派的對照屬於另外進行的操作。

```sh
npm run colors:inventory
node --test --test-name-pattern="pulsegrid keeps|fleet consoles distinguish" tests/sites.test.mjs
```

[盤點程式](../../benchmarks/colors/inventory.mjs)在 390 × 844 和 1440 × 900 通過既有比對，兩個[指定測試](../../tests/sites.test.mjs)皆通過。兩組另做的對照也在這兩種尺寸各重播一次，使用獨立離線環境。以下 Python 片段可在根目錄以標準函式庫重算表中前兩列。

```python
from collections import Counter
from pathlib import Path
import json

cases = json.loads(Path("benchmarks/fixtures/site-colors.json").read_bytes())["inventory"]
ids = Counter(key for c in cases for key in c["states"])
pages = Counter((c["id"], v) for c in cases for v in c["states"].values())
all_pages = {(c["id"], v) for c in cases for v in c["routes"]}
missing = all_pages.difference(pages)
print(len(cases), sum(ids.values()), len(ids), ids["start"])
print(len(all_pages), len(pages), sum(n > 1 for n in pages.values()))
print(len(missing), len({site for site, _ in missing}))
```

三行輸出依序為 `81 391 291 81`、`382 275 60`、`107 56`。基準檔標示 1.18.0，這次用 1.26.0 的原作重跑並核對來源摘要與路由。另查核 391 個測點各兩種尺寸的 782 筆 PNG 摘要欄位，未重新比對 782 個原始圖檔的像素，也未重跑整站配色矩陣。

[回研究索引](README.md) · [八種版型](10-web-spec-styles.md) · [編寫與原型標註](11-web-spec-authoring.md) · [驗收追蹤](12-spec-acceptance.md)
