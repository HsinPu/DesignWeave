# 網頁式 Spec 怎麼寫，怎麼對到原型

2026-12-15 查閱。延續[八種版型](10-web-spec-styles.md)的虛構告警情境，對照上游規格範本、網頁編輯器、唯讀檢視器及原型標註的做法。文中的 R 編號只用來比較寫法。DesignWeave 既有案例的行為另見[本機觀察](13-spec-case-study.md)。

**最容易漏掉的是改了哪一條規則。** 把「認領」改成「接手」，可能只是改文案。把「可以轉派」改成「不能覆蓋前一位接手者」，則連預期結果都變了。只對照兩張長得相同的畫面，很難看出這個差別。

## 三個可直接操作的網頁

在 1280 × 720 的瀏覽器視窗，以各站自己的示例操作。第一站的右欄預覽成稿，第二站的右欄提示哪些句子需要修改，第三站用分頁切換同一筆變更的不同文件。

| 網頁與操作 | 實際看到的結果 | 值得參考之處 |
| --- | --- | --- |
| [openWorkstand 的 PRD 表單](https://www.openworkstand.com/prd-template-builder) → Sample → 左欄 What 下的 Requirements | 右欄預覽把四行需求排成編號、內容、優先順序三欄。將前兩行對調後，R1 從自動儲存購物車變成跨裝置還原，R2 也互換。 | 逐欄填寫能直接看到成稿。若討論只引用 R1，重新排序後可能指到另一條需求。 |
| [AssertThat 情境編輯器](https://assertthat.com/online-gherkin-editor) → Load an example → Product search | 左邊寫情境，右邊的 Problems 完成分析後有 2 個錯誤、4 個警告和 5 個提示。點選第 22 行的拼字錯誤，游標回到第 22 行第 5 欄。 | 就地改字比在報表和編輯器間來回找行號容易。語法與撰寫檢查沒有執行產品操作。 |
| [spek 的封存變更](https://spekterm.com/spek/demo/#/changes/2026-10-11-demo-requests-nothing-remote?tab=specs) → Specs | 同一筆變更可切換 Tasks、Specs、Design、Proposal。規格頁列出修改的需求，網址也記錄所選分頁。 | 分享時可直接帶人到變更內容。任務是否勾選、規格如何變更、測試結果為何，分別回答不同的問題。 |

兩個編輯器都已還原原站示例。這裡比較操作方式，沒有測試匯出、協作或資料隱私，也不據此判斷網站是否開源。

## 同一個動作，三種文件各寫什麼

| 讀者正在做什麼 | 可直接查閱的來源 | 對「接手告警」的啟發 |
| --- | --- | --- |
| 釐清需求 | GitHub Spec Kit 的[情境與獨立驗證](https://github.com/github/spec-kit/blob/88a1d6ca2c67abb2b0069bd3e77b1d869582a76d/templates/spec-template.md#L11-L39)、[未決問題與成功指標](https://github.com/github/spec-kit/blob/88a1d6ca2c67abb2b0069bd3e77b1d869582a76d/templates/spec-template.md#L88-L116) | 將「值班人員可以接手」寫成一段可單獨檢查的情境。誰有權轉派等未決事項另列。成功指標需要量測，不能用「按鈕出現」代替。 |
| 審閱一項變更 | OpenSpec 的[現行規格與提案](https://github.com/Fission-AI/OpenSpec/blob/3a369962f6b0345c59a553a38c7d1fe4ffe85aa0/docs/concepts.md#L31-L51)、[變更類別及情境格式](https://github.com/Fission-AI/OpenSpec/blob/3a369962f6b0345c59a553a38c7d1fe4ffe85aa0/schemas/spec-driven/schema.yaml#L96-L109) | 並列原有規則和修改後的完整規則。區分新增、修改、移除與更名，保留仍有效的情境，才看得出哪個舊行為不應消失。 |
| 核對具體畫面 | PrdPrototype 的[課程管理示例資料](https://github.com/jianghaotj/PrdPrototype/blob/98e92d4f9b95fa2d763257c57a0bced3559d3669/prd-prototype/examples/course-mgmt/prd/product.js#L1-L32)、[原型圖與其他範例](10-web-spec-styles.md) | 產品層交代目標與範圍，頁面層標記操作位置和狀態。仿照作者對假設的標示，明寫告警規則的來源及待確認處。 |

### 一段規格的改寫示例

> **原句**　值班人員按一下就能接手告警，畫面要即時更新。

| 放在規格哪裡 | 改寫後的內容（全部為示意） |
| --- | --- |
| R-01　資格與結果 | 值班人員可接手尚未指派的告警。成功後該筆顯示接手者姓名。訪客僅可查看。 |
| R-02　發生衝突 | 以服務端先接受的接手操作為準。後送者看見已接手者的姓名，原負責人保持不變。 |
| R-03　保留觀測資料 | 接手只改變處理責任。保留同一筆取樣的時間、數值和嚴重度。 |
| 待釐清 | 「即時」是指送出後顯示進度、本人看見結果，還是其他人也收到更新？起算點、時間上限和斷線處理均未定。正式轉派也需另行定義。 |

將 R-02 展開成[舊畫面送出與同時送出兩種驗收情境](12-spec-acceptance.md)。即使規格已寫清楚，也還需要獨立的執行證據。這點可對照 [Spec Kit 對撰寫品質清單的界定](https://github.com/github/spec-kit/blob/88a1d6ca2c67abb2b0069bd3e77b1d869582a76d/templates/commands/checklist.md#L9-L35)。

## 分欄畫面能做什麼

| 操作 | 來源中看得到的行為 | 判讀限制 |
| --- | --- | --- |
| 編寫與預覽 | 第三方 GitHub Spec Kit Editor 的[分欄元件](https://github.com/dbbuilder/github-spec-kit-editor/blob/57de929e902f23608bf59448bb395194b549cf1d/src/components/MarkdownViewer.tsx#L596-L631)提供編輯區和預覽，兩者使用同一份編輯內容。 | 能看見改字後的排版，仍需查儲存路徑才能判斷資料去哪裡。這個專案與 GitHub 的規格範本分屬不同儲存庫。 |
| 草稿與提交 | 同一元件的[儲存處理](https://github.com/dbbuilder/github-spec-kit-editor/blob/57de929e902f23608bf59448bb395194b549cf1d/src/components/MarkdownViewer.tsx#L360-L397)把路徑、內容與提交訊息送往服務端。成功回應後清除本機草稿。 | 只讀取前端程式。未核實服務端授權、寫入成功或多人同時修改的結果。 |
| 讀取與比較 | [spek 的作者說明](https://github.com/spekhq/spek/blob/c09d10f12b16cfdc7896d62f76fcec5637a061bb/README.md#L6-L25)和[線上展示](https://spekterm.com/spek/demo/)可從變更查閱提案、設計、任務與規格差異。 | [作者標示唯讀](https://github.com/spekhq/spek/blob/c09d10f12b16cfdc7896d62f76fcec5637a061bb/README.md#L46-L51)。審查差異與直接改寫規格是兩種需求。 |

## 點選標註後，到底指到哪裡

[prd-html-generator 的 HTML 範本](https://github.com/XiaoYongV5/prd-html-generator/blob/5b40d5a6df9c090fe2ed1fd31367e6793f4379d3/assets/style04_template.html#L1069-L1115)示範依目標識別碼查找元素、展開隱藏的對話框、捲動與短暫標亮。找不到時會顯示訊息。這段程式使用 `querySelector` 取第一個相符元素，閱讀重複列表時還要檢查資料列。

| 指向的對象 | 對照方式 | 容易發生的誤讀 |
| --- | --- | --- |
| 規則本身 | 規格引用 R-01。畫面圓點「②」只代表當前標註順序。可參考 [StrictDoc 的 UID 與 MID](https://github.com/strictdoc-project/strictdoc/blob/a57b92c9b807bc70b6684a86a1897f106a57d9da/docs/strictdoc_01_user_guide.sdoc#L1458-L1493)，比較人讀的代號和跨改名追蹤。 | 插入新標註導致重新編號，舊討論中的「②」指到別處。 |
| 某次呈現的內容 | [W3C Web Annotation](https://www.w3.org/TR/annotation-model/) 第 4.2 節提供 CSS、引文及文字位置等選取方式，第 4.3 節討論如何指定資源在某個時間的版本或呈現方式。 | 改版會影響選取位置。只知道文件的版本，也無法得知使用者已開啟哪個對話框。 |
| 某筆資料上的動作 | [Playwright 的列表定位示例](https://github.com/microsoft/playwright/blob/126d29c8ea93cd0771269d326f54238ba9858e87/docs/src/locators.md#L812-L858)先縮小範圍。以告警為例，先找到指定主機那一列，再找該列的「確認事件」。 | 照順序點第一顆，換排序就可能點到另一台。[Beacon 的兩次操作](13-spec-case-study.md)顯示只核對總數會漏掉這種差異。 |

**窄螢幕的取捨**　常駐欄便於來回對照，卻會擠壓原型。依 [WCAG 的重排說明](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)，可檢查一般縱向閱讀的文字在 320 CSS 像素寬時能否重排。需要二維布局的圖表可獨立處理，周邊說明仍要能閱讀。若抽屜以模態對話框開啟，[WAI 的對話框模式](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)提供進入焦點、Tab 循環、Escape 關閉及返回焦點的判準。可同時操作的並列欄位則要保留跨欄移動能力。

## 來源與查核範圍

除上述三個網站的操作外，其他比較來自文件與固定提交的原始碼，未安裝上游套件。GitHub Spec Kit 標示 [MIT](https://github.com/github/spec-kit/blob/88a1d6ca2c67abb2b0069bd3e77b1d869582a76d/LICENSE)，OpenSpec 標示 [MIT](https://github.com/Fission-AI/OpenSpec/blob/3a369962f6b0345c59a553a38c7d1fe4ffe85aa0/LICENSE)。其餘儲存庫的授權範圍見[版型來源](10-web-spec-styles.md)與[驗收工具](12-spec-acceptance.md)。官方網頁及線上展示會更新。此處只摘述方法，未引入程式、素材或服務。

[回研究索引](README.md) · [驗收追蹤](12-spec-acceptance.md) · [原作實測](13-spec-case-study.md)
