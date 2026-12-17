# 旗艦案例驗收紀錄

[產品與操作](../../docs/planning/flagships/products.html) · [設計採用](../../docs/planning/flagships/architecture.html) · [評測規則](../../docs/planning/flagships/roadmap.html)

## G0 基準

基準為 DesignWeave 1.65.0 的 `f208c9c`。公開的 [baseline.json](baseline.json) 保存 14 份來源指紋、5 個原有壓縮檔的摘要、原本 81 案的 391 個狀態與 120 組配色數量。舊版 Skill 有 86 個檔案。不得用更新後的產物覆蓋這份紀錄。

- 在更新版本前，以 `node --test --test-concurrency=4 tests/cases.test.mjs tests/colors*.test.mjs tests/qa-*.test.mjs tests/auto-*.test.mjs tests/redesign-*.test.mjs tests/spec*.test.mjs` 重跑 117 項，全部通過。
- `npm run bench:cases` 的動作檢索在 24 道正例中首選命中 23 道，前三名命中 24 道，負例正確略過 12 道。P03 仍含一筆不相關建議。關鍵字對照未達標。
- `npm run bench:colors` 的開發題，文字 24、精確 12、接近 12、限制 12 題通過。`npm run check:colors` 與 `npm run check:catalog` 核對發行索引。
- `node --test tests/flagship-baseline.test.mjs` 重新執行五句原文查詢，核對來源、流程和分組。`node benchmarks/flagships/protocol.mjs` 只核對公開項目。由獨立驗收端另給私人 JSON 路徑時才核對原始位元與格式。
- 獨立驗收端於開發前調整 12 站各自的結構，原題、判準與操作保持不變。對最終版本執行 390 與 1440 兩種寬度，24/24 功能重播通過，保留行動版待改善的原始版面。另用舊版安裝包在練習站驗到問題，修復副本後通過 4 個檢查點。以上只驗證試題可用。
- [seal.json](seal.json) 只登記獨立保留題的摘要與門檻。216 筆為待執行的配對數量，與 18 次限制檢查、30 次自然啟用檢查分開統計。沒有獨立判讀和原始證據，不能視為通過。

所有瀏覽器操作限本機合成資料。實際的模型輸入輸出、原始圖、驗收答案與還原副本不放在 Skill 或公開壓縮檔。

## G1 旗艦工作區與隔離副本

執行 `node benchmarks/flagships/legacy.mjs` 在新的私人目錄重新驗證原作，另可列出想查的案例 ID。工具先依原案例發布摘要核對資料，再只帶入核准的同站資源與 site.css、site.js，改寫兩個固定的相對路徑。每個檔案的原始路徑及前後指紋留在該次 mapping.json。

[逐站重播](legacy.json)共 81 站，104 個案例在 390 和 1440 各核對原頁及副本的導覽、控制項和既有逐步斷言，共 208 組。70 站通過 `readTree`。另 6 站有動態路由或匯入訊號，5 站含非 HTML 的位置，共 brine、cutline、drift、flowkit、forma、inbox、mixroom、night-wave、orbital、sprout、stockroom。這 11 站只作操作參考。所有站的 QA 和寫回欄位均維持未驗，不以本次等價比較取代。

`node --test tests/flagship-*.test.mjs` 涵蓋欄位和檔案限制、撤回、鍵盤選單、身分、取消延遲工作、重設、重整及無法儲存時的行為。

## G2 Northgrid 多機監控

使用 `node benchmarks/flagships/replay.mjs ops --shots` 重播。已核對三種尺寸、明暗兩種主題共 60 組檢視、30 組操作，另 5 個故障均在預期的結果斷言失敗。`node benchmarks/flagships/transfer.mjs` 在合成渲染站核對同數值不同卡、未選項與說明頁，再逆序復原。偵測到的四組資訊在開發測試由 188–189 px 收至 25 px。這是特定字體、環境與輸入的紀錄。

## G3 Ledgerly 企業後台

`node benchmarks/flagships/replay.mjs admin --shots` 通過三尺寸和雙主題的 60 組檢視與 30 組操作。5 個故障在指定斷言被識別。實際下載後解析 CSV。`node --test tests/flagship-admin.test.mjs` 另以原生 HTML 和已編譯的 React 表格各做三個候選，檢查金額欄、相同金額的不同主鍵、操作數與來源未改。此項測候選，未寫回表格站。

## G4 Orbitlane 專案看板

`node benchmarks/flagships/replay.mjs work --shots` 通過 60 組檢視、30 組操作及 5 個故障。桌機和平板以滑鼠拖放，重設後以鍵盤重新移動。每次重設會回到原生主題，因此重設後須重新套用測試外觀。`node --test tests/flagship-work.test.mjs` 另在 Chromium 觸控模擬環境點按移動，核對欄位切換、同一主鍵及焦點。

## G5 Takeframe 專業剪輯工作台

`node benchmarks/flagships/replay.mjs cut --shots` 重播三尺寸、雙主題的 60 組檢視與 30 組操作。5 個故障均由指定結果攔截。`node --test tests/flagship-cut.test.mjs` 核對播放中換色、暫停幀像素、面板比例、審片權限、專案隔離及來源位置。實際解析字幕和剪輯決策 JSON。未測實體音訊設備，不做影片轉碼。

## G6 Modelbay 模型與對話

`node benchmarks/flagships/replay.mjs ai --shots` 重播 60 組檢視、30 組操作，攔下 5 個故障。`node --test tests/flagship-ai.test.mjs` 另驗證切換卡片後的本機串流與跨站查詢。所有事件為合成資料，沒有連接模型或下載模型檔案。

## G7 整合驗收與規格引用

從解壓的 `flagships/` 先核對完整檔案清單，再以 Chromium 156.0.8078.4 重播。最終[摘要](matrix.json)記錄 300 個直達、重整、返回與焦點檢查，150 組完整操作、25 種原定故障及 6 種額外故障。保留 330 張前後和異常圖的原始證據於本機，公開包只收錄 20 張圖庫實拍。維護排程以管理員起步。任務起點與結果檢視可能不同，圖庫逐一核對起始角色、檢視和任務連結。

- 五站共 1,200 組用途與對比對照。12 個系列各一組代表色，依三種寬度和明暗兩版重播每站首要流程共 360 組，包含鍵盤焦點、切回原色與內容一致。此為抽驗，未把全部配色的所有頁面列為通過。
- 開發站 `mixed.mjs` 在三案兩種寬度逐一移除模型或裝置的規則共 12 次。只有被移除的組別失去改善。這是已知開發站的差異測試，與未見過的混合站分開。
- `npm run qualify:flagships -- <解壓的旗艦目錄>` 重跑上述瀏覽器矩陣，分別輸出操作和配色的本機資料夾。檢視原始證據後用 `node benchmarks/flagships/matrix.mjs --record <操作資料夾> <配色資料夾>` 核對並更新摘要。`npm run check:flagship-matrix` 僅比對既存摘要與來源身分。過程中若來源變更，整輪失效，不拼接部分結果。

`python -B -X utf8 benchmarks/flagships/install.py` 在臨時專案，用 G0 的 1.65.0 原包與原 1.6.1 案例包核對升級鎖、無包、單包、雙包、損壞包、回退與修改保護等 10 項。G7 的無作品包文字查詢回報用量 1,558 bytes。無 Node 的宿主仍可讀原有靜態說明、直接查看作品，無法執行本機選案與自動驗收。安裝包不包含圖庫或試題。

[G7 封存清單](candidate.json)鎖定 1.73.0 安裝包、作品包、舊網站集和已核對矩陣。後續版本核對全部 99 個 Skill 檔案時只容許 SKILL.md 的語意版本欄位不同。修改任何做法、路由或權限都應重新封存與評測。
