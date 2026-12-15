# 怎麼讀網頁式 Spec 的驗收追蹤表

2026-12-15 查閱。從[撰寫規格](11-web-spec-authoring.md)往下看，用外部報表辨認關聯和執行紀錄，再用虛構情境練習判讀。DesignWeave 的實際驗證另見[兩個監控台案例](13-spec-case-study.md)。

**有多少需求連到測試？有多少測試留下結果？** 這兩個問題要分開統計。一條規格可以連到多個測試，同一個測試也能驗證多條規格。測試執行後，還要確認它查的是哪個版本、哪筆資料、哪個結果。

## 讀一次真實的公開報表

打開 [Sphinx-Needs 咖啡機示例](https://sphinx-needs-demo.readthedocs.io/en/latest/coffee-machine/traceability.html)，在同一頁搜尋 `TEST_E2E_BREWING`。下列為查閱當天從兩張表逐列計算的數字，示例資料會隨上游更新。

| 在哪裡看 | 怎麼數 | 可以回答的問題 |
| --- | --- | --- |
| SW Requirements → Tests | 五列軟體需求各連到 2、2、1、2、1 個測試。合計 **8 條關聯**，去重後為 **5 個測試**。 | 5 項需求都有測試連結。端對端沖煮測試同時列在濃度、按鈕與溫度三項需求之下。 |
| Test Case Summary | 對照上面的五個測試，執行欄分別有 1、1、0、2、2 個連結，合計 **6 條執行連結**，分屬 **4 個測試**。 | 端對端沖煮測試的執行欄為空。其餘四個測試有連結，仍需查看各次結果。 |

這一頁支持「5/5 項需求有關聯」和「4/5 個測試有執行連結」。單憑這兩個比值無法算出通過率，也無從判定空白欄是未執行、未匯入，或查詢範圍不同。`open` 是表裡顯示的狀態，不能直接換算成失敗。

[Sphinx-Needs 的表格說明](https://github.com/useblocks/sphinx-needs/blob/2c4431a21f48501d2407e710ccd5efc420653e0d/packages/sphinx-needs/docs/directives/needtable.rst#L6-L54)指出列可依條件篩選，欄位可指定。讀空表時先看篩選範圍。[StrictDoc 的關聯說明](https://github.com/strictdoc-project/strictdoc/blob/a57b92c9b807bc70b6684a86a1897f106a57d9da/docs/strictdoc_01_user_guide.sdoc#L2304-L2322)則把「細化」、「實作」、「驗證」分成不同關係。連到程式碼只回答在哪裡實作。

## 同一條規格為什麼要拆成兩個情境

沿用[告警接手的三條示意規則](11-web-spec-authoring.md)。依 [Cucumber 的 Gherkin 說明](https://cucumber.io/docs/gherkin/reference/)分開寫初始條件、動作、外部可觀察的結果。這是撰寫示例，**下列五個情境均未執行**，沒有對應到已上線的服務或專案測試編號。

| 條件與規則 | 前提 | 動作 | 預期看到什麼 |
| --- | --- | --- | --- |
| AC-01 → R-01 | 甲是值班人員，告警 A 尚無負責人 | 甲接手 A，收到成功回應後重新讀取 | A 顯示甲。重新開啟 A 仍顯示甲。 |
| AC-02 → R-02 | 乙的畫面仍顯示 A 無人接手，服務端已接受甲的操作 | 乙從舊畫面送出接手要求 | 乙看見已由甲接手。重新查詢 A，負責人仍為甲。 |
| AC-03 → R-01 | 訪客可讀取未指派的 A | 訪客開啟 A | 訪客可讀告警內容，畫面不提供可執行的接手操作。這只檢查介面。 |
| AC-04 → R-01、R-03 | A 的取樣為 20:35、714 ms、逾時 | 甲接手後檢視同一筆取樣 | 負責人改為甲。時間、數值及嚴重度都保持原值。 |
| AC-05 → R-02 | 甲乙都看見 A 無人接手，兩人共用同一份資料 | 讓兩個請求的處理期間重疊，等兩者完成後各自重新查詢 | 只有一次接手成功，雙方查得相同的負責人，與成功回應一致。不可預設甲獲勝。 |

**AC-02 的先後順序已知，AC-05 才涉及競爭。** 兩個分頁依序按完可以重現舊畫面。要主張發生競爭，還需要同一告警、兩個身分、請求確實重疊的紀錄及最終讀回結果。僅有一張「甲已接手」截圖，無法判斷乙是否也收到成功回應。

反向查閱同樣有用。若發現接手後歷史嚴重度變了，可從 AC-04 回查 R-03。若改的是訪客權限，則從 R-01 回看 AC-03，並查明其他身分的條件是否仍成立。

## 看到一筆結果時，還要看什麼

| 找到的資料 | 讀者可以寫下的結論 | 仍缺少的資訊 |
| --- | --- | --- |
| 有規格及情境文字 | 已描述預期行為 | 是否有實際檢查。即使 [Gherkin 可將每列 Examples 展開成個別情境](https://github.com/cucumber/gherkin/blob/c40260f3f645876eb430b44bb42ce3fef114efc3/README.md#L386-L394)，也不代表已跑過。 |
| 有測試連結，找不到紀錄 | 在所查範圍內未見執行證據 | 執行版本、時間、環境、是否略過及原因。僅在明知尚未執行時標為「未執行」。 |
| 有舊版通過的截圖 | 該版本曾觀察到特定畫面 | 規則或案例是否已改，截圖是否來自相同的步驟、資料和裝置。 |
| 第一次失敗，重試通過 | 保留初次結果與重試次數 | [Playwright Test 的分類](https://github.com/microsoft/playwright/blob/126d29c8ea93cd0771269d326f54238ba9858e87/docs/src/test-retries-js.md#L81-L84)會另列 `flaky`。這項分類僅適用於採用該測試執行器的結果。 |
| 有本次結果與附件 | 能查執行嘗試、斷言及操作前後的畫面 | 還須確定斷言指向正確的對象。[Beacon 的對照實驗](13-spec-case-study.md)有兩個不同動作得到同一個總數。 |

可對照 Playwright Test 的 [TestResult 欄位](https://playwright.dev/docs/api/class-testresult)和[操作追蹤檢視器](https://playwright.dev/docs/trace-viewer)。前者記錄每次嘗試的狀態、重試編號與附件，後者適合檢查操作前後的頁面。重試會增加嘗試次數，不會多出一條需求。公開分享時還需注意追蹤檔可能含有頁面資料。

## 查核範圍

查閱線上報表、官方文件及固定提交，未執行上游測試。儲存庫授權標示分別為 Sphinx-Needs [MIT](https://github.com/useblocks/sphinx-needs/blob/2c4431a21f48501d2407e710ccd5efc420653e0d/LICENSE)、StrictDoc [Apache-2.0](https://github.com/strictdoc-project/strictdoc/blob/a57b92c9b807bc70b6684a86a1897f106a57d9da/LICENSE)、Gherkin [MIT](https://github.com/cucumber/gherkin/blob/c40260f3f645876eb430b44bb42ce3fef114efc3/LICENSE)、Playwright [Apache-2.0](https://github.com/microsoft/playwright/blob/126d29c8ea93cd0771269d326f54238ba9858e87/LICENSE)。這些標示僅涵蓋各來源所載範圍，未另外取得示例素材或服務授權。本篇只整理判讀方法與連結。

[回研究索引](README.md) · [編寫與原型標註](11-web-spec-authoring.md) · [原作實測](13-spec-case-study.md)
