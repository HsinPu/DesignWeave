# DesignWeave 維護規範

- 開始與結束任務時檢查本檔、MEMORY.md 和根目錄 README.md。使用繁體中文、UTF-8 與相對內部連結。
- README.md 面向讀者，MEMORY.md 保存經驗與決策依據。docs/research/ 使用 GitHub Flavored Markdown，僅放來源、方法、參考價值與限制，由 README.md 索引。
- 架構、規劃、優先順序和待執行的評測只在 docs/planning/ 維護為離線 HTML，入口為 index.html。不要另存 Markdown 版規劃。1.0.0 規劃與 cases/ 案例庫文件各四頁。調整導覽時同步所屬四頁、兩組入口及根目錄說明，分開標示已交付功能和提案。
- 分開標示來源陳述、提案與實測。研究記錄查閱日期、原始連結和授權範圍，GitHub 檔案優先固定提交。不得從文件缺漏推論功能不存在。
- UI 工作先檢查 DESIGN.md 並依實際介面維護。規劃介面的樣式不限制未來產品風格。HTML 檢查窄版、桌面、鍵盤、列印與相對連結。
- 實質程式變更遵守專案版本規則，預設採 SemVer。純文件不升版。提交前檢查連結、`git diff --cached --check` 與提交範圍，只提交本次變更，不自動推送。
- Node.js ESM 以 package.json 與 package-lock.json 鎖定版本。執行 npm test 檢查獨立評分。examples/ledger 為人工查核的正常範例，benchmarks/ 在記憶體建立故障副本。不得用候選結果更新參考畫面。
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
- 原作 WebP 限各案的 hero.webp 與 plates.webp，逐檔填來源。以 tools/looks.py 維護兩種圖庫的順序、風格、代表色與可直接開啟的內頁。從已核准的初始截圖執行 `python tools/previews.py build <截圖目錄>` 產生 examples/index.html、桌機和手機 WebP 與清單。以 NEW 標記本期新增作品，分類和新增條件分開處理。同步 README 的雙尺寸預覽，執行 `npm run check:previews`。勿將圖檔裝進精簡 Skill。輕量網站集由 tools/release.py 建置，解壓後可設 DESIGNWEAVE_TEST_SITES 為該目錄，再執行 `node --test tests/sites.test.mjs`。
- `library/catalog.json` 管理目錄版本與撤回清單。發布新內容前升目錄版，執行 `python tools/catalog.py` 編目，再以 `npm run check:catalog` 驗證。切勿手改 Skill 的 cases.json 或鎖檔。
- 透過 reading.json 指定原始碼片段及重現步驟。案例包先以 tools/build_cases.py preview 產生，通過 tests/gallery.mjs 後再 seal。審查 tools/pack-trust.json 和技能的 cases-lock.json，切勿信任包內自述的來源。build 與 verify 不得改寫信任清單。管理工具測試使用臨時專案。
- 擷取前先檢查新檔與已追蹤檔的尾端空白。核准後即使只變更一行空白，仍需更新該案版本並重新擷取。
- 監控和登入原作使用本機示範資料。驗證缺值、事件確認後的原始狀態、登出、直接進入內頁與重新整理，不接觸實際主機、帳號或驗證服務。
- 新增工作區後測試單獨開啟的內頁、手機操作與回到圖鑑的分類。匯出功能須實際讀回檔案，比對時間、內容或聲道。用合成片段測試本機匯入，避免將私有素材放入發布清單。
- 圖鑑以 tools/looks.py 的 search_terms 彙整名稱和操作詞，Skill 另依任務排名。同步驗證兩種圖鑑的中英文篩選、舊網址及單筆預覽。
- 詞表新增鍵值前比對現有別名與分類。既有詞義不變時保留 semanticVersion。案例包容量由 tools/cases.py 統一定義，新增截圖後先量測封裝前後大小，再以建置和安裝測試核對限制。
- 以 `npm run bench:cases` 重跑凍結查詢。評測檔、標註和基準不得進入技能或案例包。不按測試題反向調詞。圖庫測試靠案例身分定位，避免依賴展出順序。
- M10 的模型試驗在 benchmarks/design/。提示、評分和匿名評閱分開，固定條件不按結果修改。只在可用的本機服務明確執行生成。日常驗收執行 `npm run bench:design` 重算已存分數，不需要也不會呼叫模型。憑證、原始對話、逐次圖片及原始產物留在 Git 之外。
