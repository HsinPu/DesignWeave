# 前端 Skill 研究索引

2026-12-12 首輪查閱 24 個儲存庫。原先四個專案按儲存庫計算，同一庫中的多個子技能只算一次。新增的 20 個包含技能、工具、規格與評測專案。以下是文件及原始碼查核，尚未進行工具間的執行比較。

| 閱讀目的 | 文件 | 建議先看 |
| --- | --- | --- |
| 重查先前推薦的四個專案 | [原先四案的參考價值](01-landscape.md) | Impeccable 的渲染檢查、UI UX Pro Max 的繁中處理、Anthropic 的設計自評、Vercel 的規則快照 |
| 研究設計工作與共用元件 | [新增 01–09，設計與審查](02-design-skills.md) | gstack 的修復與回歸、Google 的 DESIGN.md 格式、shadcn 的元件重用 |
| 建立能判斷修復成敗的測試 | [新增 10–20，驗收與評測](03-verification.md) | e2e-skills 的假通過案例、Agent Skills 的格式驗證、WebAppBench 的分項評分 |
| 查哪些專案先做好案例供人或助手參考 | [預製設計案例的四種用途](04-case-libraries.md) | 展示頁、作品截圖、可查程式碼、可測元件狀態的證據差異 |

## 企業與產品網站

2026-12-13 另查閱八個公開網站與操作文件。見[企業官網與 SaaS 的八個設計參考](05-business-sites.md)，對照選型、詢價、跨頁工作區、資料圖表與問卷分版。這批來源和上方 24 個儲存庫分開計算。

## 影音製作與後台管理

2026-12-14 另查閱[十份產品與操作參考](06-production-admin.md)，涵蓋導播、剪輯、分鏡、混音、庫存驗收、場地排程、角色權限和服務監控。這些公開文件與產品介紹不列入上方的開源儲存庫統計。

## 配色與主題

2026-12-14 對照[14 個開源專案的角色、查色、匯出與檢查做法](07-color-systems.md)，含重新查核的 UI UX Pro Max、shadcn/ui。這批與首輪有重疊，不直接加總。另見[色彩與無障礙規格及 1.10.0 本機盤點](08-color-standards.md)。[配色系統架構](../planning/colors/index.html)另存為離線 HTML。

## 整站換色的本機盤點

2026-12-15 核對 1.18.0 的[局部對照、直達頁面、操作狀態與證據容量](09-site-colors.md)。內含 65 案的離線瀏覽器觀察與重現方法。下一階段的[目標、架構與逐案規劃](../planning/site-colors/index.html)另外存放。

## 網頁式規格書

2026-12-15 查閱。想看版面可先讀第 10 篇，想直接操作本機案例可從第 13 篇開始。[規格書系統的目標與架構](../planning/spec/index.html)另存為離線 HTML。

| 要回答的問題 | 閱讀入口 |
| --- | --- |
| 哪種版面適合這份規格？ | [10 · 八種網頁式 Spec 版型](10-web-spec-styles.md)比較原型標註、分欄編寫、提案、元件、流程、API、驗收與條文。 |
| 怎麼把規則寫到畫面旁邊？ | [11 · 編寫與原型標註](11-web-spec-authoring.md)實際操作三個網站，再比較規格範本、變更提案與標註位置。 |
| 每條規則都連到測試就算通過嗎？ | [12 · 驗收追蹤](12-spec-acceptance.md)逐列解讀公開報表，將告警接手拆成五個示意情境。 |
| 真實案例要連到哪一步？ | [13 · Beacon 與 Pulsegrid 實測](13-spec-case-study.md)包含桌面與手機預覽、操作對照、81 案統計與重現方法。 |

第 13 篇的同筆數反例也用於[既有網站重構指南](../planning/redesign/index.html)。[三案比較](../planning/redesign/preview.html#try)為設計示意，原站的實測步驟與結果保留在研究頁。

## 設計品質檢查

2026-12-16 以 1.45.0 重跑[第 14 篇的五組告警對照](14-design-qa.md)。分開核對目標尺寸、間距、文字對比、可見名稱和實際改變的主機。含判讀依據、重現程式與限制。[設計品質檢查](../planning/qa/index.html)另存為離線 HTML。[後續合成測試](../../benchmarks/qa/README.md)記錄 Design QA 的交付範圍與限制。

[全自動重構規劃](../planning/auto-redesign/index.html)沿用上述告警情境與[宿主載入測試](../../benchmarks/qa/README.md)。五個結果是流程示意。[1.65.0 的獨立試用](../../benchmarks/auto/README.md)另記錄原句、自動套用、操作複驗與失敗情境。

[全自動網站優化規劃](../planning/auto-optimize/index.html)沿用設計品質檢查、[跨頁試用紀錄](27-structural-redesign-evaluation.md)與既有站驗收經驗。另見[執行架構](../planning/auto-optimize/architecture.html)、[風格與功能保護](../planning/auto-optimize/rules.html)及[開發計畫](../planning/auto-optimize/roadmap.html)。[網站優化的實測與限制](28-auto-optimization-evaluation.md)分開記錄宿主載入、已安裝工具、陌生站試用及看圖核對。

## 五個旗艦案例

2026-12-17 核對 17 個公開儲存庫，含重新查閱的工具，與前文有重疊。OpenCut 主線和封存版依儲存庫分列。這批以文件、型別、程式和測試為依據，沒有執行上游產品。

- [五種工作介面的開源參考](15-flagship-products.md)整理 12 個儲存庫，對照多機與 GPU 監控、企業後台、SaaS 專案、剪輯時間軸、模型與對話。
- [從找到案例到證明有用](16-flagship-skills.md)整理 5 個工具與方法，附 DesignWeave 1.65.0 的五句查詢、81 案來源盤點及重播程式。

[互動總覽](../planning/flagships/index.html)、[五站工作流程](../planning/flagships/products.html)、[Skill 架構](../planning/flagships/architecture.html)及[分期驗收](../planning/flagships/roadmap.html)另存為規劃文件。

## 網站內容與跨頁資料

[陌生站的結構重構試用](27-structural-redesign-evaluation.md)記錄 44 站、三組安裝及兩種口令，分開檢視啟動、操作驗收、限制與開放條件。

[自動重構的標題查詢實測](26-structural-redesign-baseline.md)在 1.104.0 比較首頁、元件內標題和作者描述。量測範圍限標題查詢。另讀[全站理解與結構重構目標](../planning/structural-redesign/index.html)、[網站地圖](../planning/structural-redesign/architecture.html)、[選案與改寫](../planning/structural-redesign/selection.html)及[分期驗收](../planning/structural-redesign/roadmap.html)。

[產品案例的選案與使用試驗](25-product-case-validation.md)比較允許參考、要求先查例以及明示保留原站的情況。逐題紀錄分開列出未查、未命中、採用及實際完成。

[1.95.0 的 86 站盤點](24-product-case-audit.md)整理主要畫面、既有操作重播和另外核對的六站，包含同號訂單的品項差異。[升級目標](../planning/product-cases/index.html)、[資料與選案](../planning/product-cases/architecture.html)、[逐站清單](../planning/product-cases/sites.html)和[分期驗收](../planning/product-cases/roadmap.html)另列為規劃。

[1.122.2 的任務與驗收盤點](29-product-depth-audit.md)分開統計網站任務、規格流程、四站的設計檢查及陌生站試用。另見真實產品案例 2.0 的[升級目標](../planning/product-depth/index.html)、[資料架構](../planning/product-depth/architecture.html)、[逐案清單](../planning/product-depth/cases.html)與[開發及驗收](../planning/product-depth/roadmap.html)。

## 規格書的工程細節

[從規格到交付的資訊密度](17-spec-detail.md)記錄 API 欄位、重送、錯誤、狀態圖、時序圖與密度的參考來源，並保留 1.81.0 離線範例的首屏量測方式。

[專題寫法與流程圖](18-spec-formats.md)比較流程、狀態與時序三種圖，並按決策、情境、架構、事件、資料、維運、遷移及衡量整理可逐步核對的例子。

[對話框、狀態通知和安裝驗收](23-auto-spec-safety.md)說明正反例、第四批試用與適用範圍。

[樣式、角色交接與第三輪驗收](22-auto-spec-qualification.md)列出來源檢查、安裝試用及適用範圍。

[分支檢查與第二輪試用](21-auto-spec-recheck.md)記錄修正後的獨立專案、主要缺口與適用限制。

[全自動 Spec 安裝驗收與限制](20-auto-spec-evaluation.md)分列選案、實際撰寫、宿主辨識與文件品質。

[單句寫規格的本機對照](19-auto-spec-baseline.md)記錄 1.83.0 的文字篩選、空文件、語意反例與同名網站入口。另見[全自動 Spec 規劃](../planning/auto-spec/index.html)、[架構](../planning/auto-spec/architecture.html)、[選案與修正](../planning/auto-spec/rules.html)及[分階段驗收](../planning/auto-spec/roadmap.html)。

## 如何解讀

- 檢索重點為前端設計技能、設計文件、瀏覽器修復、無障礙、視覺回歸與技能評測。由公開搜尋找到候選，再回原儲存庫讀取對應檔案。以能解釋一項具體做法、可定位來源且能辨認授權範圍為優先。
- GitHub 連結使用完整提交識別碼，部分附行號。官方網頁可能更新。上游自述、原始碼行為和本機驗證的證據強度不同。未見記載的功能一律視為未確認。
- 各檔列出的授權為該快照標示，不涵蓋所有外部字型、照片、資料集、商標或連線服務。本次僅整理方法與連結，沒有匯入上游實作或素材。
- [架構與規劃](../planning/index.html)另存為 HTML。請保留目錄結構，在本機以瀏覽器開啟。
