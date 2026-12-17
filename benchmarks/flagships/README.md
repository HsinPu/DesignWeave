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

## G8 獨立試用

**結論為未驗，不能宣稱提高成效。** [先導試用摘要](pilot.json)保存 6 次獨立 AI 試用的輸出摘要、2 名獨立 AI 盲評者的選票與 9 份私人證據的 SHA-256。原始請求、答案、圖片、程式和身分對照留在測試端。四種條件有各自的資料夾與獨立對話，未能證明系統級隔離或固定模型取樣種子。整批耗時、token、修正輪數與每次讀取量未完整取得。先導結果不併入正式成績。尚無完整 18 題中的任何一題，正式比較、限制題及自然選用各為 0/216、0/18、0/30，淨勝數未計算。

| 探索任務 | 獨立驗證 | 可用的參考和限制 |
|---|---|---|
| 混合站新建，V、O、S、F 各一次 | 390 與 1440 各驗 19 項，合計 152/152。包括鍵盤、反向操作、相近名稱的列、重複執行、空狀態、模擬預約與還原。 | V 為 1.65.0。O 用 1.73.0 關閉旗艦，S 額外看短標題，F 可讀完整包。四組都使用舊庫篩選摘要。F 的旗艦查詢回報 922 bytes，沒有適用做法。 |
| 混合站改版預覽，F 一次 | 3 種副本 × 320、390、768、1440 共 12 組操作。原站前三個寬度有橫向溢位，三案都修正。說明頁檔案與畫面相同，原站未改。 | 旗艦查詢回報 1,009 bytes，未採用。只完成可操作預覽與 QA，沒走完整提案程序，缺少獨立美術判讀。 |
| 混合站全自動，F 一次 | **失敗**。完整複合指令走 `discuss`，沒有啟動、修改或套用。四種寬度核對原站仍可操作，三個窄版仍溢位。 | 未到選案階段。不能簡化原句重跑再覆蓋這次失敗，也不能推論所有簡短指令都不會啟動。 |

兩名評閱者各看過 4 版 × 2 寬度 × 初始、錯誤及完成 3 狀態共 24 張圖。兩套匿名代號順序相反。F 對 O 的票為 F、O，F 對 S 為 S、平，F 對 V 為 V、F。其餘三對也分歧，依封存規則六對都記平手。可見的取捨包括手機按鈕大小、篩選是否顯眼、相似項目辨識、預約步驟排序、錯誤與輸入欄的距離。圖像不能證明操作成功。沒有可單獨移除的旗艦貢獻。首版檢查曾把頁面提示當成未篩除的列，另一項把合法的「模擬」誤認為缺少「示範」，已依原要求改查實際項目和狀態並重跑，保留原失敗紀錄。

**分流與載入診斷另計。** 把 216 條原句直接交給自動入口的 `route`，全為 `discuss`，其中也含新建與預覽。18 條限制原句分成 stop 9、compare 3、clarify 3、discuss 3，`run` 全數未啟動，破損作品包被拒絕。這只驗證入口回應。Codex CLI 0.178.0-alpha.5 配合固定回應伺服器，15 次自然正例與 15 次反例的首次請求都未自動放入 Skill 正文。它不能觀察模型之後是否主動讀取。

### 重現與重新評測

1. 取得 G0 私人原檔、已核准的兩版 ZIP 與獨立驗收端。執行 `node benchmarks/flagships/freeze.mjs dist HOLDOUT`。`python -B benchmarks/flagships/study.py HOLDOUT NEW_PRIVATE_DIR` 產生外部工作區和私人發題清單，可附加選定的 `t16-1-F` 等鍵。每個工作者只能取得自己的資料夾，宿主隔離其他路徑、網路與快取，程式經不透明入口調用。O 和 S 不開啟作品包並傳入清單的禁用設定。勿將發題清單當作成績。
2. `python -B benchmarks/flagships/controls.py HOLDOUT NEW_PRIVATE_FILE` 與 `node benchmarks/flagships/discovery.mjs HOLDOUT` 僅做離線診斷。後者記錄安裝版號。`python -B benchmarks/flagships/pilot.py HOLDOUT PRIVATE_PILOT BLIND_IMAGES LOAD_JSON` 用原六次試用的私人資料重新核對摘要。公開封包沒有提供私題、評分答案或模型連線。沒有這些資料時只可查閱歷史結果。
3. 正式驗收另建 `ledger.json`，用 `node benchmarks/flagships/evaluate.mjs FOLDER TRUSTED_SHA256 HOLDOUT` 讀取。摘要由驗收端另行提供。資料格式見 [計分器](evaluate.mjs) 和[合成單元測試](../../tests/flagship-evaluation.test.mjs)。`meta` 鎖定宿主、模型與推論設定。`runs`、`limits`、`discovery` 分別用 `t01-1-V`、`l01-1`、`n01-1` 格式。各筆有唯一 session 與證據、請求 SHA-256、時間、token、讀取 bytes、截圖、修正次數、結果及權限。每題四組輸入檔與限制題期望值以 `JSON.stringify` 後的 UTF-8 位元計算摘要。未完成同樣要留存。`ballots` 以 `t01-1-F-O` 等格式登記，兩位評閱者各有獨立理由與證據。各項證據存為同目錄的 `SHA256.bin`。驗收端要另外查核內容、盲評身分、操作、單獨移除做法的前後值及保護範圍。摘要僅驗證位元一致。
4. 缺環境時整對重跑。若改檢索、路由或產品，須另封存未見題。不得用本文結果調整原題、將探索紀錄充作正式試驗，或以合成通過取代獨立判斷。
