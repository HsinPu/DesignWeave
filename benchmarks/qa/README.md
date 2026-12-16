# Design QA 驗證資料

這裡只放可重現的合成測試與去識別結果。題目、評閱記錄、測試程式均不裝入 Skill。原站、候選、私人證據、備份與模型對話不提交。

## 實測範圍

- `alerts.mjs` 固定[第 14 篇實驗](../../docs/research/14-design-qa.md)的 A 至 E。`node --test tests/qa-scope.test.mjs tests/qa-task.test.mjs` 可分別重播既有程式與指定目標、可見辨識、鍵盤路徑。
- `reserve.json` 在 Q0 封存十二類的二十四組缺陷、產品任務、重跑次數與辨識目標。相同家族的正常與故障版不可跨組使用。
- 視覺試用只測看圖選取單一對象。每種情境一組正常和一組故障，第一份看整頁，第二份看局部。評閱者只見假資料、目標及無答案的圖號，回覆附原始像素位置。每次獨立啟動同型宿主模型，無共用對話，也沒有冒充人類評閱。這項試用不能衡量審美、品牌適切性或真實使用者偏好。
- `vision-pilot.json` 是第一版提示的兩次標註。兩次各 12/16 可判讀，另外四張文字缺失，評閱有指出原因但標為未知。保留原結果。`screen-2` 將可觀察的缺失與無法看清分開。`vision.mjs` 中的第二套題目另換內容、位置和設計，靠 `vision-results.json` 核對。兩套題目不共用截圖。

## 重做視覺試用

在有 Playwright 的來源根目錄執行 `node benchmarks/qa/vision.mjs NEW-DIR a b c d e`。這只產生盲讀資料。前兩位獨立評閱，先確認可觀察事實並釐清分歧，再開三次獨立試用。各自依 [看圖規則](../../skills/designweave/references/qa-vision.md)實際檢視分配到的 full 圖，保存 first.json。從自己的目錄執行 `node SKILL/scripts/qa.mjs detail ../observed first.json detail`，依局部圖寫 second.json。執行 `node benchmarks/qa/vision-score.mjs NEW-DIR a b c d e` 重算，保留新的一批，不覆寫舊紀錄。比較結果以目標可否識別為準，並另外檢查所指區域。既有測試只復核已記錄的結果，不重新呼叫模型。

本次 `screen-2` 的兩份獨立標註對 16 項可否辨識的判斷相同。後三輪各 16/16 與預期一致。五次均為 GPT-6，保留每次兩組題序摘要、回答摘要、全景及局部位置和每次判定。這些是合成畫面上的模型試用，尚無獨立真人樣本。
