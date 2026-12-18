# 從規格到交付的資訊密度

查閱日期 2026-12-18。以下是公開規格、可閱讀的 API 參考與元件範例。只採用表達方法，沒有匯入上游程式碼、樣式或案例資料。舊版八個案例的數字來自 DesignWeave 1.81.0 的離線圖鑑。

## 一份規格要能回答哪些問題

| 讀者的工作 | 公開資料與查閱方式 | 可用的做法 | 容易誤讀之處 |
| --- | --- | --- | --- |
| 開發人員重現一筆請求 | [GitHub Issues REST 文件](https://docs.github.com/en/rest/issues/issues#update-an-issue)的更新操作與[OpenAPI 3.1.1](https://spec.openapis.org/oas/v3.1.1.html#operation-object)的欄位定義 | 同一頁看方法、路徑、所需權限、參數位置、必填、格式、成功與例外。由同一份欄位定義產生可匯出的合約。 | 宣告資料型別無法證明伺服器遵守上限或授權範圍。 |
| 調查重新送出的影響 | [Stripe 重送語意](https://docs.stripe.com/api/idempotent_requests)與 [RFC 9110 的條件請求](https://datatracker.ietf.org/doc/html/rfc9110#section-13.1.1) | 逐一區分第一次操作、結果不明的重送、更動內容後的下一筆操作。明訂衝突要重讀的資源。 | 上游的金鑰保存期限、例外策略不能直接套用到別的產品。 |
| 處理介面錯誤 | [RFC 9457 §3](https://datatracker.ietf.org/doc/html/rfc9457#section-3)及其 JSON 示意 | 把 HTTP 狀態、可機讀類型、此次原因和畫面復原動作分開。示例中的 code 是應用程式的延伸欄位。 | 同一錯誤訊息可翻譯，不能讓前端解析句子決定分支。 |
| 追查送出後停在哪一層 | [arc42 執行期觀點](https://docs.arc42.org/section-6/)、Mermaid 的[狀態圖](https://mermaid.js.org/syntax/stateDiagram.html)和[時序圖](https://mermaid.js.org/syntax/sequenceDiagram.html)範例 | 狀態圖交代可達性、終點與回路。時序圖辨別參與方、請求、回應及例外。保留逐步文字，可用角色、條件和寫入結果重建操作。 | 圖上的重試箭頭不能代替重送契約。圖形由 DesignWeave 離線產生，沒有套用上游渲染器。 |
| 驗收可反駁的結果 | [Cucumber 的 Gherkin 參考](https://cucumber.io/docs/gherkin/reference/)與 [GOV.UK 使用者故事](https://www.gov.uk/service-manual/agile-delivery/writing-user-stories) | 描述可觀察的前提、動作和結果。在成功、錯誤、臨界值與重複送出之間保留可對照的主鍵。 | 可執行的文字和實際執行結果必須分開呈現。 |
| 核對單選控制項 | [WAI-ARIA Radio Group Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) 的鍵盤章節 | 說清楚 Tab 進出群組、方向鍵選項移動和空白鍵選取，另列售罄時的焦點回復規則。 | 一般單選群組和工具列內的群組有不同鍵盤行為。 |

## 密度與閱讀動線

[Redoc CE](https://redocly.com/docs/redoc) 的導覽、說明和範例分欄能減少對照參數時的來回捲動。[USWDS 表格](https://designsystem.digital.gov/components/table/)展示緊湊表列和局部捲動的取捨。[W3C 重排說明](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)可用於判斷哪些內容需要保留二維關係。密度應搬走重複標題和過大的框線內距，保留清楚的文字、鍵盤焦點、觸控面積和窄版閱讀順序。

舊版以 Chromium、繁體中文、正常縮放、1440 × 900 開啟 SP-05 的 workflows.html 及 SP-06 的 api.html，量測第一個正文面板相對視窗頂端的位置，兩頁都是 266 CSS 像素。SP-05 首屏能完整看到四列轉移。舊例的流程每步只列起點、事件和終點，API 以請求、成功和錯誤三段字串記錄。這解釋了為何即使有八個章節，開發者仍得猜測誰可以重送、收到衝突時要保留哪些欄位。

## 驗讀範例

1. 在請假流程從草稿走到補件，再回待審。查到決定對應的 API，核對補件有沒有換單號或重複扣假。
2. 在素材搜尋比較分頁、素材下架及加入集合。讀者能否分辨哪一條回應要清游標，哪一條要保留素材清單？
3. 在告警值班台由主機進入事件，對照兩張相同狀態的卡。查到重送和負責人衝突的處置，再從驗收條件返回畫面和合約。

每一筆數字、角色和時間窗都是原創示例的設計選擇。實際專案需由使用者需求或現有服務確認。研究資料到此為止，操作與建置方式見 [Skill 的規格工作流程](../../skills/designweave/references/spec.md)。
