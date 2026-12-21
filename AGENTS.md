# DesignWeave 維護規範

## 案例總覽

- 網站資料若含行程、決策分支或問卷路徑，內部欄位要按用途命名。修改共用腳本或動態頁時跑 `node --test tests/products-delivery.test.mjs`，分別核對 HTML 入口、由資料建立的明細及真正的動態路由反例。P9 驗收請見 [執行順序](benchmarks/products/README.md)。

- 修改 `dw-section` 時以 `surfaces.mjs` 測五種寬度的初始畫面，再以 `replay.mjs` 進入有資料的狀態。兩者使用同一份 [控制項檢查](benchmarks/products/panels.mjs)。焦點和遮擋只在獨立版面測試檢查，避免主流程操作遭改變。
- 切換試聽、調整播放中音量及切換站內任務是三種行為。變更聲音控制後同時跑 `node --test tests/sites.test.mjs` 與 `npm run test:site-flows`，確認原站和深色預覽的音訊生命週期。
- 更新網站預覽時保留 192 MiB 案例包上限。`tools/capture-png.mjs` 僅重新壓縮 PNG 資料，逐張核對解壓內容和其他區塊。即使畫質不變也要重新審閱、核准、封包及驗證。`benchmarks/colors/layout-revisions.json` 逐筆保留原快照與經核准的版面更新。

- 根目錄 `index.html` 與 `gallery/` 提供唯一的完整案例總覽。81 個網站及五個多任務產品同屬「網站」，每站一張卡。Spec 和配色另列。可直接離線開啟，不把畫面裝進 Skill。站內任務沿用各站網址與 ID。規劃頁的動態連結須用瀏覽器開啟目標確認，不能只搜尋靜態 HTML 的 `id`。
- 專案升版、原始目錄或規格更新後跑 `npm run gallery:refresh`，檢查 `gallery/data.js` 與 `gallery/specs/` 的生成差異，移除經確認不再引用的舊資產。更新發布清單後跑 `npm run build:gallery`、`npm run check:gallery`。驗證時不可自動重建已追蹤檔。用 `DESIGNWEAVE_COLLECTION` 指定乾淨解壓的根目錄，`DESIGNWEAVE_GALLERY_ALL=1` 執行 `npm run test:collection` 逐頁確認入口。

## 專案工作流程

- SR 的基準與已執行檢查見 [結構重構驗證](benchmarks/structural/README.md)。保留測試輸入、評分器、私人截圖與站外副本均不隨安裝包發布。原句與明示載入分別計算，命令重播不算獨立助手。
- SR9 的 `run --structural --assistant` 只在站外產生副本。可信的合成測試才可用 `rehearse --assistant` 演練寫入和復原。助手只提交當次問題的資料，授權、驗收、檔案與預算由宿主掌握。先以 `node --test tests/structural-*.test.mjs`、`npm run demo:structural` 及 `npm run demo:structural -- monitor` 檢查。修改 Skill 後先核對 `tools/release.json`，再測全新安裝和跨版本復原。用 `node benchmarks/structural/installed.mjs SKILL interval` 驗證預設額度內的命令列寫入演練和還原。
- 變動結構副本的寫入或復原邏輯時，另跑 `npm run test:structural-faults`。測試在臨時站中止子程序，應核對復原後的原始位元、未解決的外部編輯及輸入站零改動。
- 更新產品結構對照要依 [驗證順序](benchmarks/structural/README.md) 重測、核閱並檢查 `npm run check:products`。模型試用前固定題本、三組封裝與計分規則。遇到介面問題保留原成績，修正版用新題另評。

- 開始與結束任務時檢查本檔、MEMORY.md、英文 README.md 與繁體中文 README.zh-TW.md。兩版相互連結，同步版本、功能、案例、操作指令與驗收限制。其餘開發文件沿用繁體中文。檔案使用 UTF-8 與相對內部連結。
- 兩版 README 面向讀者，MEMORY.md 保存經驗與決策依據。docs/research/ 使用 GitHub Flavored Markdown，僅放來源、方法、參考價值與限制，由 README.md 索引。
- 架構、規劃、優先順序和待執行的評測只在 docs/planning/ 維護為離線 HTML，不另存 Markdown 版。原版、cases/ 案例庫、colors/ 配色、site-colors/ 整站換色、spec/ 網頁規格書、redesign/ 既有網站重構、qa/ 設計品質檢查、auto-redesign/ 全自動重構、flagships/ 旗艦案例、auto-spec/ 全自動 Spec、product-cases/ 真實產品案例、structural-redesign/ 全站理解及結構重構、auto-optimize/ 全自動網站優化與 product-depth/ 真實產品案例 2.0 各四頁，入口皆為 index.html。調整跨組導覽時同步十四組頁首、研究索引與兩版 README，分開標示已交付功能和提案。
- 旗艦案例的規劃頁情境與採用資料是文件示意。G0 的原版摘要、測試組別與保留題雜湊在 benchmarks/flagships/，原題與判讀分開保管。禁止用新輸出覆蓋基準、用重播冒充模型試用。更動時用 `node --test tests/guide.test.mjs` 核對五組正反例、流程錨點、舊案例狀態、資料示例和階段。規劃數量不計入已發布圖庫、可用指令或驗收成績。
- [網站優化驗證](benchmarks/optimization/README.md)分開記錄公開開發站、站外保留題和已安裝版本。以 `node --test tests/optimization-*.test.mjs` 驗證，勿把測試站、答案或驗收報告放入 Skill。
- 優化的安裝驗證用 `npm run check:host -- --react` 與 `node benchmarks/optimization/installed.mjs SKILL HOST`，程序中斷用 `npm run test:optimization-faults`。前者的 Codex 回應由本機固定資料產生，只檢查第一筆請求。獨立試用另行封存，`node benchmarks/optimization/gates.mjs` 只核對去識別統計。普通專案的 `run` 不得寫回原站。
- 修改網站優化報告後，跑 `node --test tests/optimization-report.test.mjs` 和 `node benchmarks/optimization/installed-visit.mjs SKILL HOST`。依[安裝驗收](benchmarks/optimization/README.md)核對調整數量、點擊區尺寸、截圖時點及匿名輸出。
- 修改優化的重播或驗收時，跑 `npm run demo:optimization -- --press`，核對兩頁的預約、取消、返回與離線對照。`request.json` 僅供核對，不能憑此恢復授權。既有任務與測試檔由站外可信宿主對兩份副本逐一驗證，詳見[優化指引](skills/designweave/references/auto-optimize.md)。
- 更新[全自動網站優化規劃](docs/planning/auto-optimize/index.html)時以 `node --test tests/guide.test.mjs` 核對五種結果、按鈕實際淨距、請求對象、金額對齊和行高、三項攔截條件的所有組合與列印。規劃示意只切換文件，不能據此宣稱已交付優化口令或已完成網站驗收。
- 更新[真實產品案例 2.0 規劃](docs/planning/product-depth/index.html)時，核對 SP-07 原文、86 個唯一站號、16 份規格、分批數量及驗收條件。用 `node --test tests/guide.test.mjs` 驗證離線連結、鍵盤切換與列印。規劃的任務數、示意結果與未來試用不可當成已發布功能或實測成績。
- 更新 [結構重構規劃](docs/planning/structural-redesign/index.html) 時以 `node --test tests/guide.test.mjs` 檢查四個情境、缺欄位切換、計分、鍵盤、列印與跨組連結。現行查詢另用 `node --test tests/products-auto.test.mjs tests/products-skill.test.mjs`。分開記錄標題探測、案例固定題與整站試用。
- 全自動重構由 `skills/designweave/references/auto-redesign.md` 與 `scripts/auto-redesign.mjs` 進入。保留完整使用者指令，先做意圖判斷，再盤點、比較和選案。沿用 QA 和重構的單一寫入路徑，不得另寫覆蓋原站的捷徑。中止後只准檢查或按授權復原，不能用舊決定繼續寫回。
- 用 `node --test tests/guide.test.mjs` 檢查文件五種情境。備妥根目錄和 benchmarks/react 的相依後跑 `npm run demo:auto -- all`、`npm run test:auto-faults` 和 `npm run check:host -- --react`。分開記錄首次載入、助手獨立試用及命令重播。只在臨時合成站注入故障，保留凍結來源及失敗紀錄。驗收摘要放 benchmarks/auto/，完整報告、截圖和還原資料留在站外，不收入 Skill。
- 設計品質檢查的五組示意取自 docs/research/14-design-qa.md 的合成頁。用 `node --test tests/guide.test.mjs` 查導覽、鍵盤、列印及示意。實際驗收讀 skills/designweave/references/qa.md，執行 `npm run demo:qa`、`npm run test:qa-sites`、`npm run bench:qa` 與 `npm run check:host -- --react`。
- QA 計畫、基準、候選、鎖檔和復原紀錄都放在受測站以外的私人目錄。保留題及舊結果不能覆寫。實際看圖與重算記錄分開，測試及去識別摘要只收入來源包的 benchmarks/qa/。更動引擎後重建證據，勿沿用舊截圖作當前結果。
- 既有站重構從 `skills/designweave/references/redesign.md` 和 `scripts/redesign.mjs` 進入。維護時跑 `node --test tests/redesign-*.test.mjs`。用 `tests/guide.test.mjs` 檢查文件示意的情境切換、操作目標與健康狀態。故障只注入副本，不改核准原作或測試基準。
- 更新發布清單後跑 `npm run demo:redesign`，核對三案、同筆數反例、SP-07、復原前後位元和匿名報告。用 `npm run check:host -- --react` 驗證編譯版。原站與候選各自建置在不同的本機連接埠。區分測試來源目錄與載入專案 Playwright 的位置，勿把私人副本、網站備份或實測檔案裝入 Skill。
- 配色規劃頁的控制項只切換文件示意。修改時檢查三組色票的明暗值、鍵盤焦點與列印結果。勿將示意色寫入 tools/looks.py 或當成已核准的案例配色。
- 整站換色的規劃清單以 1.18.0 為基準。維護時分開核對腳本執行後的 `data-page`、案例操作狀態和實際驗證結果。執行 `node --test tests/guide.test.mjs` 核對導覽、示意色值、原作頁面、狀態與列印。保留研究基準，勿把提案寫成已發布支援。
- `npm run colors:inventory` 直接開啟原作，在兩個尺寸重播所有核准測點。F0 基線 `benchmarks/fixtures/site-colors.json` 和 `benchmarks/results/colors-c6.json` 是歷史資料，勿以候選重寫。各批與優先測點見 `benchmarks/colors/schedule.json`。
- 配色作者檔在 library/palettes/，對照放在 library/bindings/。只對預覽副本加上樣式，不改 examples/。檢查版本與撤回後以 `npm run build:colors` 產生索引，執行 `npm run check:colors`。精簡 Skill 不含網站、驗收題或截圖。
- 修改配色、原作、對照、圖鑑程式或量測程式（含共用的 `skills/designweave/scripts/check.mjs`）後，重建 `npm run colors:preview`，重跑三個介面測試與 `npm run colors:matrix -- --fresh`。核對 `.artifacts/colors/sites/<runtime>/all/` 的未測、人工、原生限制及失敗，先執行 `node tools/color-evidence.mjs --review`，再使用 `node tools/color-evidence.mjs --seal` 更新公開摘要。驗收只用 `npm run check:color-evidence`，不自動覆寫。凍結題及未命中結果要保留。
- 每批在 `library/site-colors/<id>/` 維護 coverage.json 與待審的 candidate.json。執行 `npm run colors:preview -- --candidate F2`，同一批號依序跑 `npm run colors:matrix -- --candidate F2 --mode smoke`、`series`、`all` 和 `npm run colors:captures -- --candidate F2`。同一候選執行 `test:site-navigation`、`test:site-content` 和 `test:site-flows`，分別驗證導覽、作品、原操作。表單流程要在輸入資料後換色，核對錯誤、焦點、返回後的值及停用條件。檢視後執行 `npm run colors:promote -- F2`，通過後加 `--apply` 才更新對照。正式重建需重查全部完整案例。審查並更新證據後，執行 `npm run colors:report` 產生逐案 HTML 的通過數，以 `npm run check:site-report` 核對。
- 舊版對照與逐案規則都必須限制在 `@media screen`，列印依核准原作。原生明暗切換案例另核對「原生亮色、預覽深色」與反向列印，驗證還原後的開關和輸入內容。
- 媒體工具用獨立的離線瀏覽器環境核對原作與四種顯示模式。作品有透明度或混色時，同時查核承載它的底色，取樣未選取與選取後的實際畫面。只在需要的匯出案例允許測試下載，比對檔名、長度與內容摘要。播放器在靜音下驗證開始次數，切換配色不得觸發播放。截圖使用完整重繪，模擬串流只在拍照時固定進度。
- 正式交付先在乾淨原始碼包執行 `npm run colors:preview` 和 `npm run colors:matrix -- --fresh`。在同一建置跑 `colors:captures`、`test:site-navigation`、`test:site-flows`、`test:site-content` 後執行 `npm run check:site-release`，核對完整矩陣、檔案、內容與目錄。單案、分批和候選重測使用獨立目錄，不得替換正式結果。以已核對來源的 1.10.0 與 1.18.0 分別執行 `test:color-upgrade`。
- 發行時保留既有三個標準 ZIP。另以 `npm run build:color-preview`、`npm run check:color-preview` 和 `npm run test:color-package` 驗證選用的離線圖鑑。新主題與對照限制同步至 README、DESIGN 和規劃頁的驗收表。
- 分開標示來源陳述、提案與實測。研究記錄查閱日期、原始連結和授權範圍，GitHub 檔案優先固定提交。不得從文件缺漏推論功能不存在。
- 查閱網頁規格書時，標明連結指向作者截圖、可操作示例、編輯器或原始碼。分開記錄示意條件、測試關聯與實際結果。引用本機測點時附案例、版本、狀態和重現步驟，說明另外做的對照與原有測試的差別。
- 全自動 Spec 的獨立評分規則與封存摘要在 `benchmarks/auto-spec/`。修改前跑 `node --test tests/auto-spec*.test.mjs`，保留題、答案及可還原個資的實測檔不進 Git 或安裝包。執行 `node benchmarks/auto-spec/report.mjs` 核算既有評閱和分母。四份量測 results.json、recheck.json、qualification.json、safety.json 依序對應 1.93.0 至 1.93.3。調整 HTML 通知、對話框、訊息名稱或欄位範本時，以 DW_SPEC_BROWSER=1 跑 tests/auto-spec-interaction.test.mjs，核對完整及合併分支。核算不會重新啟動助手。維護樣式盤點、明示路徑前綴、錯誤碼與角色交接時，先跑 tests/auto-spec-evidence.test.mjs。改過規則後保留原本結果，新結論需使用另一組獨立試題。
- 全自動 Spec 從 `skills/designweave/references/auto-spec.md` 和 `scripts/auto-spec.mjs` 進入。專案外建立 brief、readback 與每請求的工作目錄。以 `DW_SPEC_BROWSER=1` 跑 auto-spec 測試涵蓋實際系統瀏覽器和受控交付。四頁架構的情境切換只展示預期結果。維護時以 `node --test tests/guide.test.mjs` 檢查十一組導覽、六種情境、三張圖和階段。現行規格工具的實測放在 docs/research/。用 `node benchmarks/auto-spec/demo.mjs` 重現工具修正，用 `node benchmarks/auto-spec/report.mjs` 核算封存樣本。清單查詢、宿主載入、實際生成與產品驗收分開記錄。
- 規格書從 `skills/designweave/references/spec.md` 與 `scripts/spec.mjs` 進入。來源為 `data/spec.json`，生成物、舊來源及實測紀錄分開管理。更新後跑 `node --test tests/spec*.test.mjs` 和 `npm run check:host`，區分安裝發現、明示載入及實際撰寫試用。實測檔與產品私有資料不得加入 Skill。
- 規格書的結構化端點、流程圖、狀態圖、時序圖和品質門檻由同份來源產生。`references/spec-writing.md` 與 `spec.mjs pattern SP-xx` 說明專題及分支。新增專題要同步 `spec-writing-model.mjs` 的欄位、選案、呈現、匯出、修訂與 `tests/spec-writing.test.mjs`。檢查手機標籤、鍵盤返回、雙向跳轉、匯出檔與列印內容。維護時用 `tests/spec-detail.test.mjs` 核對圖表編號、錯誤代碼、舊格式、匯出內容、列印還原和離線導覽。調整範例數量時同步兩版 README、版型頁、`tools/check-host.mjs`、打包清單與測試。新增端點時，確認操作流程的節點、驗收與端點連結可雙向查閱。
- 更動規格書首頁、樣式或互動後，用 `node skills/designweave/scripts/spec.mjs gallery NEW-DIR --screenshots` 在新目錄拍攝十六例。先檢視桌機與手機，再以 `python tools/spec_package.py --review NEW-DIR` 比對 `tools/spec-previews.json`。同步核准的清單和 `docs/planning/spec/previews/`，不自動改寫參考圖。三個標準 ZIP 之外用 `npm run build:specs`、`npm run check:specs` 查驗離線圖鑑。
- UI 工作先檢查 DESIGN.md 並依實際介面維護。規劃介面的樣式不限制未來產品風格。HTML 檢查窄版、桌面、鍵盤、列印與相對連結。
- 實質程式變更遵守專案版本規則，預設採 SemVer。純文件不升版。提交前檢查連結、`git diff --cached --check` 與提交範圍，只提交本次變更，不自動推送。後續 Git commit 的標題與內文均使用英文。
- Node.js ESM 以 package.json 與 package-lock.json 鎖定版本。執行 npm test 檢查獨立評分。測試檔最多六份並行，避免大量瀏覽器同時啟動影響操作時限。examples/ledger 為人工查核的正常範例，benchmarks/ 在記憶體建立故障副本。不得用候選結果更新參考畫面。
- 每階段獨立驗收與本機提交。僅提交去識別的測試摘要，不提交 .artifacts、模型設定或原始追蹤資料。
- 技能只打包 skills/designweave/，不得混入評分答案。改動後執行 npm run check:host 驗證 Codex 發現能力。模型實驗需另外提供本機服務，禁止提交驗證值。
- skills/designweave/scripts/check.mjs 為可攜式公開檢查，依使用者專案提供的 Playwright 執行。benchmarks 的瀏覽器斷言與結果不得回傳給參賽模型。
- 案例 B、C 在 examples/。案例 D、E 的已去識別輸入和回應位於 benchmarks/fixtures/。重跑測試只驗證這批結果，重新抽樣請改用獨立對話與乾淨副本。不要將外部 Skill、測試金鑰或原始模型紀錄寫進 Git。
- 檢索資料在技能內的 assets/catalog.json。每筆保留類別、來源、日期、適用任務、別名及限制。測量資料與 BM25 留在 benchmarks/。
- 安裝工具只在指定專案操作。測試使用臨時副本，不改動真實主機設定。npm run check:host -- --react 另需獨立安裝 benchmarks/react 的測試依賴。
- 發布時同步 package.json、鎖檔、SKILL.md 的 metadata.version、README.md 與 CHANGELOG.md。兩份 MIT LICENSE 必須一致。檢查暫存清單後，以 `python tools/release.py --refresh` 依 Git 所列路徑及工作區內容更新 tools/release.json，逐項審核檔案及雜湊再提交。禁止加入未授權的素材和含個資的內容。
- 在乾淨副本執行 npm test、npm run check:host、npm run test:release、npm run build 及 `python tools/release.py --verify`。若含 React 驗收，傳入 --react。dist/ 僅存本機成品。

- library/cases/<id>/case.json 引用 examples/<id>/ 唯一原作。先以 review 狀態跑 tools/library.py capture 並用 tests/examples.test.mjs 驗證公開操作計畫，檢查每張狀態圖與權利後才 approve。修改核准內容要升案例版本。原始狀態 PNG 留在 .artifacts/，核准摘要入 Git。詞表語意變更要同步重審。只新增案例時可用 `--ids` 限定擷取與核准，和未變動案例的可信截圖合併後，對完整目錄執行 `python tools/library.py verify <截圖目錄>`。
- 網站共用 examples/site.css 與 site.js，內頁由 data-page 和網址片段切換。只在各案目錄定義品牌、內容與業務操作。共用檔變更會使所有依賴案例的核准失效，須同步升版、重跑和重審。
- 原作 WebP 限各案的 hero.webp 與 plates.webp，逐檔填來源。以 tools/looks.py 維護兩種圖庫的順序、風格、代表色與可直接開啟的內頁。從已核准的初始截圖執行 `python tools/previews.py build <截圖目錄>` 產生 examples/index.html、桌機和手機 WebP 與清單。以 NEW 標記本期新增作品，分類和新增條件分開處理。同步兩版 README 的雙尺寸預覽與指令，執行 `npm run check:previews`。勿將圖檔裝進精簡 Skill。輕量網站集由 tools/release.py 建置，解壓後可設 DESIGNWEAVE_TEST_SITES 為該目錄，再執行 `node --test tests/sites.test.mjs`。
- `library/catalog.json` 管理目錄版本與撤回清單。發布新內容前升目錄版，執行 `python tools/catalog.py` 編目，再以 `npm run check:catalog` 驗證。切勿手改 Skill 的 cases.json 或鎖檔。
- 透過 reading.json 指定原始碼片段及重現步驟。案例包先以 tools/build_cases.py preview 產生，通過 tests/gallery.mjs 後再 seal。審查 tools/pack-trust.json 和技能的 cases-lock.json，切勿信任包內自述的來源。build 與 verify 不得改寫信任清單。管理工具測試使用臨時專案。
- 擷取前先檢查新檔與已追蹤檔的尾端空白。核准後即使只變更一行空白，仍需更新該案版本並重新擷取。
- 監控和登入原作使用本機示範資料。驗證缺值、事件確認後的原始狀態、登出、直接進入內頁與重新整理，不接觸實際主機、帳號或驗證服務。
- 新增工作區後測試單獨開啟的內頁、手機操作與回到圖鑑的分類。五站包單獨解壓時要能回到包內列表，完整圖鑑的連結則回到同一網站卡。匯出功能須實際讀回檔案，比對時間、內容或聲道。用合成片段測試本機匯入，避免將私有素材放入發布清單。
- 圖表與排程使用實際資料層的點、曲線、分欄及比例做回歸檢查。在 `tests/site-content.mjs` 以相同輸入核對換色前後的數字、時間、單位與選取。新增重要圖形時把對應底色和最低對比納入 `benchmarks/colors/audit.mjs`。
- 圖鑑以 tools/looks.py 的 search_terms 彙整名稱和操作詞，Skill 另依任務排名。同步驗證兩種圖鑑的中英文篩選、舊網址及單筆預覽。
- 詞表新增鍵值前比對現有別名與分類。既有詞義不變時保留 semanticVersion。案例包容量由 tools/cases.py 統一定義，新增截圖後先量測封裝前後大小，再以建置和安裝測試核對限制。
- 以 `npm run bench:cases` 重跑凍結查詢。評測檔、標註和基準不得進入技能或案例包。不按測試題反向調詞。圖庫測試靠案例身分定位，避免依賴展出順序。
- M10 的模型試驗在 benchmarks/design/。提示、評分和匿名評閱分開，固定條件不按結果修改。只在可用的本機服務明確執行生成。日常驗收執行 `npm run bench:design` 重算已存分數，不需要也不會呼叫模型。憑證、原始對話、逐次圖片及原始產物留在 Git 之外。

- 旗艦來源用 library/flagships/，操作重播用 benchmarks/flagships/。發布前執行 `node --test tests/flagship-*.test.mjs`，變更網站共用程式、盤點方式或隔離方式後，重跑 `node benchmarks/flagships/legacy.mjs`。歷史實測和本版結果分開記錄。保留實際命中、失敗與未驗的差異。

- 旗艦圖庫以 `node benchmarks/flagships/capture.mjs ops` 等指令從本機工作區拍攝。先檢視實圖與操作，查對 `node tools/flagship-build.mjs --review`，再明示 `--approve SHA256` 核准當次內容。`npm run build:flagships` 與 `npm run check:flagships` 只讀核准資料。新增案例時同步目錄與獨立檔案清單。

- 旗艦整合回歸使用 `npm run qualify:flagships -- 路徑`，指定解壓後含 index.html 的 flagships/ 目錄。`npm run check:flagship-matrix` 僅核對既有摘要。共用介面改動須另以 `npm run test:flagship-focus -- 路徑` 核對原始視窗中的通知和焦點。圖庫情境的完整名稱應能查回原流程，不能跳過既有的限制條件。任務的起始檢視由 `context.start` 指定，與目標狀態的檢視分開。

- 旗艦先導、入口診斷與獨立驗收分開記錄。G7 後用 `node benchmarks/flagships/freeze.mjs` 核對候選內容，變更判定策略、做法、作品或提示時須更新封存並換未見保留題。原始評測保留 candidate.json 與 matrix.json。G9 的 revision.json 和 release-matrix.json 獨立驗證，先以可信來源核對封存摘要。

- 標準來源包和獨立旗艦包都要比對核准的圖庫檔案與摘要。以 `npm run test:release` 檢查同尺寸換圖、錯置尺寸與未核准檔案。旗艦交付執行 `npm run check:flagship-delivery`、`npm run test:flagship-rebuild`。需要相容性演練時加 `-- --baseline dist`。一般檢查只核對既有證據，`--require-publication` 須有符合原門檻的獨立紀錄。不得因離線建置成功而解除發布限制。

## 整合網站

- `tools/install.mjs` 保留 2,000,000 位元組以下的單檔限制。升級時，未壓縮的舊版備份使安裝紀錄超限才使用 `designweave/2`。解壓上限為 4,000,000 位元組。測試須包含 v1 格式、損壞與回復後位元比對。

- [產品驗收程序](benchmarks/products/README.md)以乾淨案例總覽為入口。`node benchmarks/products/acceptance.mjs` 只驗保存的紀錄。要新測請另建目錄執行 `legacy.mjs`、`replay.mjs` 及 `profile.mjs`，確認包與原始碼一致後才用 `--record`。登入站的輸入與選取器不得放入驗收紀錄。

- 86 站的方法維護在 `library/products/relationships.json`。先用 `python tools/product_index.py --write` 產生供審查的文字索引，核對來源、版號與欄位後才更新 `scripts/product-cases.mjs` 的簽章。日常只執行 `npm run check:products`。查詢輸入、對照答案與獨立試用材料不可置入 Skill。同義詞需有物件與動作兩個線索。唯讀比較只提供對照方法，禁止查例或完整專案規則優先。

- 在 `library/products/sites/<id>.js` 延伸對應的案例，列入 `tools/site_runtime.py`。用 `python -B -X utf8 tools/extended.py --catalog` 重新編譯，勿手改 `examples/site.js`。共用依賴變更影響 81 站，批次測試通過不代表舊的截圖或封裝核准仍有效。

- 產品案例沿用網站 ID。保留 `benchmarks/products/baseline.json` 的 1.95.0 實測與逐站目標，以 `node --test tests/products-baseline.test.mjs` 核對。後續截圖、計時與旅程測試分開產生，不得覆寫先前證據。

- `docs/planning/product-cases/` 按站 ID 將逐站要求對應到 P2–P7 各一個批次。修改清單後跑 `node --test tests/guide.test.mjs`，核對現行網站、站內任務、具名流程與雙向連結。規劃測試不計為網站通過。現況依據單獨維護在 `docs/research/24-product-case-audit.md`。
- 檢查站內任務時，先在網站選取或修改一筆資料，再循導覽進入任務。比對同一筆資料的識別碼、品項、數量、單位與狀態。從任務返回後再進入一次，分開檢查未送出的草稿和已確認的資料。若場景刻意切換到另一組示範資料，檢查入口是否說明切換。單頁重播和跨頁比對分開記錄。
- `library/extended/workflows.json` 和 `tools/looks.py` 提供網站資料。共用導覽來源為 `library/extended/navigation.js`。修改 `examples/extended/` 下的站內元件後用 `python -B -X utf8 tools/extended.py --catalog` 重建 `examples/site.js`。舊網址僅轉址，勿增加平行入口或第二份網站。
- 每個案例的真實按鈕、例外、復原、結果與下載檢查放在 benchmarks/extended/scenarios.json。先跑 `npm run test:extended`，再以 `npm run capture:extended -- NEW-FOLDER [id ...]` 拍攝至新目錄。逐張核對兩種寬度後，執行 `python tools/extended.py --review NEW-FOLDER`，對照變更及摘要，加上 `--approve SHA256` 核准，平時只跑 `npm run check:extended`。
- G9 後新的版本、封存來源和安裝包摘要另放 benchmarks/extended/runtime.json。整合網站入口後的五站重播結果使用 benchmarks/flagships/gallery-matrix.json。保留 G9 原檔與全部歷史校驗。後續版本不能用先前的獨立試用宣稱效果。
- Skill 依同一 ID 查操作與驗收。核對更新後的摘要與限制，更新 `scripts/extended-cases.mjs` 的 SHA-256。逐筆測試已安裝的選案識別碼、略過條件與禁用動作。不要把獨立測試資料放入技能。
- `npm run audit:extended -- --all-colors` 檢查六種寬度、兩種模式、列印、鍵盤樣本及配色。以 `npm run build:gallery` 建置，再跑 `npm run check:gallery`、`npm run test:extended-pack` 及 `npm run test:extended-offline`。相容指令 `build:extended` 產生同一檔。
- 版面與互動的來源摘要分開核對。網站共用程式改變時，提高 `library/extended/sites.json` 中受影響的版本，以 `python tools/library.py capture NEW-FOLDER --sites` 重跑實際網站。檢視截圖後依序執行 `approve NEW-FOLDER --sites --reviewer NAME`、`verify NEW-FOLDER --sites` 及 `python tools/previews.py build NEW-FOLDER --replace-reviewed`。完整案例包與網站 ZIP 必須包含同一份網站程式。
