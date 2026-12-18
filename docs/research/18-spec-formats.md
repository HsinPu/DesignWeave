# 18　規格怎麼寫到可以逐步核對

查閱日期為 2026-12-18。接續[端點、圖表與密度研究](17-spec-detail.md)。本文整理官方文件、公開範本與開源工具的做法。規劃與[版型比較](../planning/spec/layouts.html)另存為 HTML，實作細節見 [Skill 撰寫指南](../../skills/designweave/references/spec-writing.md)。

## 一件事可以有三張圖

以素材搜尋為例。使用者需要知道游標失效後要回何處，工程師要確認舊回應是否還能覆蓋清單，測試者要知道誰先發出下一頁請求。把這三種問題塞進一張圖，會讓「動作」「狀態」「訊息」共用同一種箭頭。

| 想回答的問題 | 參考依據 | 在 SP-06 怎麼核對 |
| --- | --- | --- |
| 下一步要做什麼？ | [Mermaid 的流程圖語法](https://mermaid.js.org/syntax/flowchart.html)區分節點形狀、方向與帶標籤的邊。[Camunda 排他閘道](https://docs.camunda.io/docs/components/modeler/bpmn/exclusive-gateways/)說明排他條件與無法匹配時的路徑。 | 在流程圖選 P03。游標失效走 B03，重查第一頁，虛線回 P02。權限不足可以走到另一個終點。 |
| 什麼狀態可以處理該事件？ | [W3C SCXML 的轉移語意](https://www.w3.org/TR/scxml/#transition)把來源、事件、條件和目標分開。 | 對照轉移表的前提和效果，確認重查時不混入舊頁。 |
| 誰先發出哪一筆訊息？ | [Mermaid 時序圖](https://mermaid.js.org/syntax/sequenceDiagram.html)用參與者、訊息方向與分支表達互動。 | 從時序圖開啟特定端點與錯誤碼，核對回應及重試限制。 |

[W3C WAI 的複雜圖像指南](https://www.w3.org/WAI/tutorials/images/complex/)強調簡短識別及完整的資訊替代。流程圖的節點、條件、下一步與返回目標也應有可順讀的版本。只在滑鼠提示內寫失敗原因，鍵盤和紙本閱讀者都會漏掉資訊。此處採原生 SVG 和同源的逐步說明。分支只表達一條主路徑、互斥處置與返回，未實作 BPMN 引擎、平行匯合或任意圖形語法。

## 同一個題目，依讀者換寫法

[Atlassian 的產品需求範本](https://www.atlassian.com/software/confluence/templates/product-requirements)適合整理問題、成果、範圍與未決事項。[Diátaxis](https://diataxis.fr/start-here/)提醒作者分清操作、查考與理解的需求。規格首頁因而可從讀者最常核對的資料開始。下列示例的營運門檻和數字均為原創情境設定。

### 條件重疊與時間邊界

- [Camunda 的決策表命中規則](https://docs.camunda.io/docs/components/modeler/dmn/decision-table-hit-policy/)將唯一命中與依順序取第一列等策略分開。UNIQUE 允許沒有命中。SP-09 的規則更嚴，四個布林欄位的 16 組輸入，每組必須恰好對到一列。優惠相同時用會員價並保留券。這個檢查只能發現重疊和缺口，仍要對照折抵金額與業務要求。匯出為組合 JSON。
- [Cucumber Gherkin 參考](https://cucumber.io/docs/gherkin/reference/)說明情境大綱如何以資料列替換參數。SP-10 以 10 時至 11 時的既有占用為固定前提。比較剛好結束、剛好開始、重疊、相同、包含、被包含六種結果。每列重設預約，避免上一筆成功污染下一列。能解析 `.feature` 和有步驟實作可執行是兩個查驗項目。

### 架構取捨與事件投遞

- [MADR 的決策紀錄](https://adr.github.io/madr/decisions/adr-template)保留問題、決策因素、可行方案、優缺點與結果。SP-11 用穩定的選項 ID 指定建議方案，調整顯示順序不改變決議。遇到高頻同段協作等新條件時，再重新比較限制。示意決議不會替專案作核准。
- [AsyncAPI 3.1](https://www.asyncapi.com/docs/reference/specification/v3.1.0)分離通道、操作、訊息及關聯資訊。[Stripe 對事件順序與重複投遞的說明](https://docs.stripe.com/webhooks#event-ordering)提供真實案例。SP-12 用工作 ID 定位工作，用事件 ID 去重，再用版本比較先後。不同事件可能指同一項工作，版本跳號要先補讀。此為案例協定，未連接事件服務。

### 資料來源與維運判斷

- [JSON Schema 物件](https://json-schema.org/understanding-json-schema/reference/object)與 [null](https://json-schema.org/understanding-json-schema/reference/null)分別處理欄位存在性與可接受值。SP-13 保留站號前導零，區分缺少欄位、值為 null 與零度用電。另列時區、單位換算、品質標記與拒收理由。結構相符後仍要核對轉換及跨欄條件。
- [Google SRE 的 SLO 文件範例](https://sre.google/workbook/slo-document/)與 [Prometheus Operator 的排查手冊](https://runbooks.prometheus-operator.dev/runbooks/kubernetes/kubepodcrashlooping/)分別提供指標和事故處置的寫法。SP-14 先核對觀測是否完整，再看 20,000 筆合格樣本中有 73 筆未達標。目標 99.5% 時可容許 100 筆，尚餘 27 筆。停止條件、升級與恢復判定皆另列，避免只憑數字執行重試。

### 分批上線與成效分母

- [Google SRE 金絲雀發布](https://sre.google/workbook/canarying-releases/)、[OpenFeature 評估上下文](https://openfeature.dev/specification/sections/evaluation-context/)與 [GitLab 分批背景遷移](https://docs.gitlab.com/development/database/batched_background_migrations/)分別說明比較、識別與資料變更的界線。SP-15 按工作區固定分組。旁路比對、5%、25%、50%、全量五個階段各有推進門檻。關閉新讀取路徑無法撤銷已投遞的公告。
- [Google Analytics 漏斗分析](https://support.google.com/analytics/answer/9327974?hl=en)區分開放與封閉漏斗。SP-16 採封閉式，完整起點 500、已選 360、定位 324、真正續看 270。續看占起點 54%，占定位成功者約 83.33%。只看後一個比例會忽略前段流失。相同分析單位、順序、去重與時間窗先寫清楚，不使用線上追蹤。

## 如何評估參考價值

1. 先找一個不同人會答出不同答案的邊界，例如剛好截止、版本舊一版或收到兩次。所選格式應能表達這個差異，並指出哪筆驗收能核對它。
2. 由讀者實際走一次反例。從分支到規則、端點或驗收，再由端點回原節點。下載後用對應格式的解析器核對檔案，檢查未選中的分支在列印後是否仍完整。
3. 對照[範例來源](../../skills/designweave/assets/spec-examples.json)及[測試範圍](../../tests/spec-writing.test.mjs)。這些案例使用合成資料，沒有接入真實服務、量測或部署。研究僅採納可驗證的結構與閱讀方式，未引入遠端圖表庫或照搬範例內容。
