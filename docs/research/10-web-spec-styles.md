# 網頁式 Spec 的八種版型

2026-12-15 查閱。以產品需求、前端介面與工程交付為範圍。先看公開的文件頁、作者展示與範例，再比對六個儲存庫的固定版本。下方按讀者要完成的工作分類，同一份規格可以有多個視圖。

## 先看三個畫面

- **找畫面上的規則**　看 [PrdPrototype 的課程列表圖](https://github.com/jianghaotj/PrdPrototype/blob/98e92d4f9b95fa2d763257c57a0bced3559d3669/docs/images/course-mgmt-list.png)。左欄選頁，中間看原型，右欄列功能點。編號把規則和畫面位置對起來。再看[送出失敗的畫面](https://github.com/jianghaotj/PrdPrototype/blob/98e92d4f9b95fa2d763257c57a0bced3559d3669/docs/images/course-mgmt-create-validation.png)，比較同一表單的狀態。
- **寫規格時看結果**　[GitHub Spec Kit Editor 的編輯與預覽元件](https://github.com/dbbuilder/github-spec-kit-editor/blob/57de929e902f23608bf59448bb395194b549cf1d/src/components/MarkdownViewer.tsx#L596-L631)把編輯內容交給右側預覽。若要直接在瀏覽器試規格編輯，可看 [Swagger Editor](https://editor.swagger.io/) 的 API 編輯方式或 [Mermaid Live Editor](https://mermaid.live/) 的圖文對照。兩者的輸入格式各有專門用途。
- **查有沒有漏驗**　[Sphinx-Needs 咖啡機的追蹤報告](https://sphinx-needs-demo.readthedocs.io/en/latest/coffee-machine/traceability.html)把系統需求、軟體需求、元件和測試逐層連起來。可直接看「SW Requirements → Tests」及未連結項目，分辨有測試對應與已執行通過。

## 八種閱讀與編寫方式

| 版型 | 原站上看哪裡 | 適用情境與限制 |
| --- | --- | --- |
| 原型標註 | [PrdPrototype 的畫面與編號](https://github.com/jianghaotj/PrdPrototype/blob/98e92d4f9b95fa2d763257c57a0bced3559d3669/README.md#L45-L78)、[Interaction PRD 的對照與狀態頁](https://github.com/996pm/interaction-prd/blob/dc70edbf669773004479ddd6f035850b56e672e0/README.md#L108-L138)。常駐側欄可連續核對多個區域。[另一種抽屜做法](https://github.com/XiaoYongV5/prd-html-generator/blob/5b40d5a6df9c090fe2ed1fd31367e6793f4379d3/assets/style04_template.html#L1066-L1114)點條目時定位畫面。 | 適合後台、監控台、剪輯器。常駐欄會縮小原型，抽屜可能擋住標註目標。要能辨別畫面是哪個狀態。 |
| 分欄編寫 | [規格編輯器的三種閱讀模式](https://github.com/dbbuilder/github-spec-kit-editor/blob/57de929e902f23608bf59448bb395194b549cf1d/README.md#L115-L143)、[Mermaid 的編輯示例](https://mermaid.js.org/intro/getting-started.html)。一側輸入，另一側即時看排版或圖。 | 適合邊寫邊校對。即時預覽、儲存草稿、提交修訂是三件事。只提供閱讀的工具另外分類。 |
| 產品提案 | [Basecamp 的付款表單提案](https://basecamp.com/shapeup/1.5-chapter-06)把草圖插在需求段落，交代要解決的問題、投入上限、風險與排除項目。[Atlassian 的 PRD 範本](https://www.atlassian.com/software/confluence/templates/product-requirements)另重視目標與成功指標。 | 適合先確認要做什麼、為誰做。低精度草圖沒有指定的字級與間距，不能當成已確認的視覺值。 |
| 元件圖鑑 | IBM Carbon 把資料表的[使用方式與構造](https://carbondesignsystem.com/components/data-table/usage/)及[視覺規格](https://carbondesignsystem.com/components/data-table/style/)拆頁。[GOV.UK 通知範例](https://design-system.service.gov.uk/components/notification-banner/)可對照情境和程式碼。[Storybook Controls](https://storybook.js.org/docs/essentials/controls)說明如何調整元件輸入。 | 適合按鈕、通知、表格與表單。可加看 [WAI 按鈕範例](https://www.w3.org/WAI/ARIA/apg/patterns/button/examples/button/)的鍵盤行為。單一元件的預覽仍需搭配跨頁流程。 |
| 狀態流程 | [Mermaid 狀態圖](https://mermaid.js.org/syntax/stateDiagram.html)用節點和箭頭表示轉換。[Stately](https://stately.ai/docs/editor-states-and-transitions)補充條件與延遲。[arc42 的 HTML Sanity Checker](https://docs.arc42.org/examples/runtime-1/)提供跨元件的執行情境。 | 適合審批、失敗重試、取消、多人同時操作。畫面跳轉與資料狀態容易混淆，箭頭要說清楚觸發事件。 |
| API 對照 | [Redoc CE](https://redocly.com/docs/redoc/) 的[公開示例](https://redocly.github.io/redoc/)分成導覽、欄位與請求回應。[Stripe 建立客戶](https://docs.stripe.com/api/customers/create)可直接查欄位與回傳內容。 | 適合前後端確認資料格式、錯誤碼及前端對應行為。範例回應不能證明服務已部署。 |
| 驗收追蹤 | [Cucumber 情境語法](https://cucumber.io/docs/gherkin/reference/)分開前提、動作與可觀察結果。[Sphinx-Needs](https://sphinx-needs-demo.readthedocs.io/en/latest/basic_example/index.html)展示需求與測試的關聯。[StrictDoc](https://strictdoc.readthedocs.io/en/latest/latest/docs/strictdoc_21_l2_high_level_requirements.sdoc-TRACE.html)呈現跨層需求。 | 適合追查一項規則有哪些驗收條件，哪些沒有證據。資料表裡要分開顯示預期結果和實際結果。 |
| 編號條文 | [ReSpec](https://respec.org/docs/)示範如何組織章節、定義、註記和引用。[CommonMark](https://spec.commonmark.org/0.31.2/#example-1)把編號範例與輸入輸出放在一起。[WCAG 快速參考](https://www.w3.org/WAI/WCAG22/quickref/)和[狀態訊息說明](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)讓讀者從條文找到例子。 | 適合跨專案共用的設計規則與長期引用。要求、建議與示例應明確分開。 |

## 用同一個需求比較

以下用虛構的「值班人員接手主機告警」示範各版型的差異。範例代號、文案及回應碼僅供比較。

| 審閱時要回答的問題 | 最容易看出答案的呈現方式 |
| --- | --- |
| 接手是否代表故障已排除？ | 提案頁先劃清範圍，條文寫明接手只更新負責人，不更改故障狀態。 |
| 操作在哪裡？按下去以後會看到什麼？ | 原型在接手按鈕旁標記 R-01。元件頁並列可操作、送出中、已接手與已由他人接手。 |
| 兩人同時按下按鈕，誰負責？ | 狀態圖畫出從「送出中」分流的條件。API 頁把成功與衝突的例子並排，衝突例顯示目前負責人。 |
| 後送到的請求有沒有覆蓋前一個人？ | 驗收表將 R-02 連到 AC-02。甲已接手時，乙仍在舊畫面送出請求。預期顯示甲，且負責人未變。保留「未執行」直到有實際結果。 |

## 儲存庫與查核邊界

| 固定版本 | 本次查核 | 授權標示 |
| --- | --- | --- |
| [PrdPrototype](https://github.com/jianghaotj/PrdPrototype/blob/98e92d4f9b95fa2d763257c57a0bced3559d3669/README.md#L12-L43) | 作者說明與[課程管理的情境資料](https://github.com/jianghaotj/PrdPrototype/blob/98e92d4f9b95fa2d763257c57a0bced3559d3669/prd-prototype/examples/course-mgmt/prd/product.js#L1-L73)。範例有標明假設，不能據此推斷真實產品規則。 | [MIT](https://github.com/jianghaotj/PrdPrototype/blob/98e92d4f9b95fa2d763257c57a0bced3559d3669/LICENSE) |
| [prd-html-generator](https://github.com/XiaoYongV5/prd-html-generator/blob/5b40d5a6df9c090fe2ed1fd31367e6793f4379d3/README.md#L8-L25) | [實際 HTML 範本](https://github.com/XiaoYongV5/prd-html-generator/blob/5b40d5a6df9c090fe2ed1fd31367e6793f4379d3/assets/style04_template.html#L1066-L1114)以目標識別碼定位、標亮及開關規格抽屜。 | [Apache-2.0](https://github.com/XiaoYongV5/prd-html-generator/blob/5b40d5a6df9c090fe2ed1fd31367e6793f4379d3/LICENSE) |
| [GitHub Spec Kit Editor](https://github.com/dbbuilder/github-spec-kit-editor/blob/57de929e902f23608bf59448bb395194b549cf1d/README.md#L5-L21) | 第三方專案。分欄編輯與預覽可在上述元件原始碼查到。未測試儲存、帳號或協作功能。 | [MIT](https://github.com/dbbuilder/github-spec-kit-editor/blob/57de929e902f23608bf59448bb395194b549cf1d/LICENSE) |
| [spek](https://github.com/spekhq/spek/blob/c09d10f12b16cfdc7896d62f76fcec5637a061bb/README.md#L19-L50) | 作者提供 [OpenSpec 閱讀示例](https://spekterm.com/spek/demo/)。支援閱讀提案、規格和變更，作者明列為唯讀。 | [MIT](https://github.com/spekhq/spek/blob/c09d10f12b16cfdc7896d62f76fcec5637a061bb/LICENSE)，另見[品牌限制](https://github.com/spekhq/spek/blob/c09d10f12b16cfdc7896d62f76fcec5637a061bb/README.md#L180-L185) |
| [Tencent PRD Generator](https://github.com/Tencent/PRD-Generator/blob/521e14da0105875e93b5c10fbd4cf9caaeacc205/README.md#L12-L30) | 作者說明有 PRD、頁面截圖、流程圖與可離線開啟的原型。單檔原型和有規格側欄的原型分開比較。 | [MIT](https://github.com/Tencent/PRD-Generator/blob/521e14da0105875e93b5c10fbd4cf9caaeacc205/LICENSE) |
| [Interaction PRD](https://github.com/996pm/interaction-prd/blob/dc70edbf669773004479ddd6f035850b56e672e0/README.md#L108-L138) | 作者列出文件、原型對照、編號標註、頁面關係和狀態展示，另有[視覺規則](https://github.com/996pm/interaction-prd/blob/dc70edbf669773004479ddd6f035850b56e672e0/references/visual-system.md)。 | [README 標示 MIT](https://github.com/996pm/interaction-prd/blob/dc70edbf669773004479ddd6f035850b56e672e0/README.md#L209-L211)，此提交的根目錄 `LICENSE` 路徑未取得檔案。 |

以上為公開頁面、文件及選定原始碼的查閱紀錄。未安裝第三方套件、執行上游生成器或登入外部服務。線上示例可能更新或依賴腳本。授權欄僅反映查閱處的標示，不推及其他素材、商標或服務。本次僅整理方法與連結，未匯入外部程式、截圖或範本。

## 延伸閱讀

從[編寫與原型標註](11-web-spec-authoring.md)看 R-01 到 R-03 的完整示例，接著查[驗收追蹤表](12-spec-acceptance.md)如何區分條件與結果。[兩個監控台的本機實測](13-spec-case-study.md)另說明實際案例中已讀、認領及結案的差別。

[回研究索引](README.md) · [對照 DesignWeave 既有規劃頁](../planning/site-colors/index.html)
