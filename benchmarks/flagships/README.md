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

[G0 逐站重播](legacy.json)共 81 站，104 個案例在 390 和 1440 各核對原頁及副本的導覽、控制項和既有逐步斷言，共 208 組。70 站通過 `readTree`。另 6 站有動態路由或匯入訊號，5 站含非 HTML 的位置，共 brine、cutline、drift、flowkit、forma、inbox、mixroom、night-wave、orbital、sprout、stockroom。這 11 站只作操作參考。所有站的 QA 和寫回欄位均維持未驗，不以該次等價比較取代。

1.95.0 另以整合後的網站和獨立副本重做 208 組比對，頁面、導覽和控制項一致。80 個副本通過靜態盤點。Flowkit 依金額決定審核分支，掃描器將這段程式列為待確認的路徑。它仍可操作並用作設計參考。此測試不會對副本執行重構或寫回，也不更動 G0 結果。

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

從解壓的 `flagships/` 先核對完整檔案清單，再以 Chromium 156.0.8078.4 重播。1.73.0 的[摘要](matrix.json)記錄 300 個直達、重整、返回與焦點檢查，150 組完整操作、25 種原定故障及 6 種額外故障。保留 330 張前後和異常圖的原始證據於本機，公開包只收錄 20 張圖庫實拍。維護排程以管理員起步。任務起點與結果檢視可能不同，圖庫逐一核對起始角色、檢視和任務連結。

- 五站共 1,200 組用途與對比對照。12 個系列各一組代表色，依三種寬度和明暗兩版重播每站首要流程共 360 組，包含鍵盤焦點、切回原色與內容一致。此為抽驗，未把全部配色的所有頁面列為通過。
- 開發站 `mixed.mjs` 在三案兩種寬度逐一移除模型或裝置的規則共 12 次。只有被移除的組別失去改善。這是已知開發站的差異測試，與未見過的混合站分開。
- `npm run qualify:flagships -- <解壓的旗艦目錄>` 重跑上述瀏覽器矩陣，分別輸出操作和配色的本機資料夾。另以 `npm run test:flagship-focus -- <解壓的旗艦目錄>` 產生焦點紀錄。檢視原始證據後用 `node benchmarks/flagships/matrix.mjs --record <操作資料夾> <配色資料夾> <焦點資料夾>` 核對並更新[本版的五站摘要](gallery-matrix.json)，保留 G7 與 [G9](release-matrix.json) 的歷史紀錄。`npm run check:flagship-matrix` 僅比對既存摘要與來源身分。過程中若來源變更，整輪失效，不拼接部分結果。

`python -B -X utf8 benchmarks/flagships/install.py` 在臨時專案核對安裝與升級。請先備妥 G0 的 1.65.0 Skill、1.6.1 案例包及本版的標準包、作品包和配對的 1.7.1 案例包。案例包和 Skill 可分別更新或回退，兩者不符時只能使用內建摘要。G7 的無作品包文字查詢回報用量 1,558 bytes。無 Node 的宿主仍可讀原有靜態說明、直接查看作品，無法執行本機選案與自動驗收。安裝包不包含圖庫或試題。

[G7 封存清單](candidate.json)鎖定 1.73.0 安裝包、作品包、舊網站集和已核對矩陣。若要沿用相同身份，全部 99 個 Skill 檔案只容許 SKILL.md 的語意版本欄位不同。修改任何做法、路由或權限都應重新封存與評測。

## G8 獨立試用

**1.73.0 候選版的成效未驗，不能宣稱已改善。** [先導試用摘要](pilot.json)保存 6 次獨立 AI 試用的輸出摘要、2 名獨立 AI 盲評者的選票與 9 份私人證據的 SHA-256。原始請求、答案、圖片、程式和身分對照留在測試端。四種條件有各自的資料夾與獨立對話，未能證明系統級隔離或固定模型取樣種子。整批耗時、token、修正輪數與每次讀取量未完整取得。先導結果不併入正式成績。尚無完整 18 題中的任何一題，正式比較、限制題及自然選用各為 0/216、0/18、0/30，淨勝數未計算。

| 探索任務 | 獨立驗證 | 可用的參考和限制 |
|---|---|---|
| 混合站新建，V、O、S、F 各一次 | 390 與 1440 各驗 19 項，合計 152/152。包括鍵盤、反向操作、相近名稱的列、重複執行、空狀態、模擬預約與還原。 | V 為 1.65.0。O 用 1.73.0 關閉旗艦，S 額外看短標題，F 可讀完整包。四組都使用舊庫篩選摘要。F 的旗艦查詢回報 922 bytes，沒有適用做法。 |
| 混合站改版預覽，F 一次 | 3 種副本 × 320、390、768、1440 共 12 組操作。原站前三個寬度有橫向溢位，三案都修正。說明頁檔案與畫面相同，原站未改。 | 旗艦查詢回報 1,009 bytes，未採用。只完成可操作預覽與 QA，沒走完整提案程序，缺少獨立美術判讀。 |
| 混合站全自動，F 一次 | **失敗**。完整複合指令走 `discuss`，沒有啟動、修改或套用。四種寬度核對原站仍可操作，三個窄版仍溢位。 | 未到選案階段。不能簡化原句重跑再覆蓋這次失敗，也不能推論所有簡短指令都不會啟動。 |

兩名評閱者各看過 4 版 × 2 寬度 × 初始、錯誤及完成 3 狀態共 24 張圖。兩套匿名代號順序相反。F 對 O 的票為 F、O，F 對 S 為 S、平，F 對 V 為 V、F。其餘三對也分歧，依封存規則六對都記平手。可見的取捨包括手機按鈕大小、篩選是否顯眼、相似項目辨識、預約步驟排序、錯誤與輸入欄的距離。圖像不能證明操作成功。沒有可單獨移除的旗艦貢獻。首版檢查曾把頁面提示當成未篩除的列，另一項把合法的「模擬」誤認為缺少「示範」，已依原要求改查實際項目和狀態並重跑，保留原失敗紀錄。

**分流與載入診斷另計。** 把 216 條原句直接交給自動入口的 `route`，全為 `discuss`，其中也含新建與預覽。18 條限制原句分成 stop 9、compare 3、clarify 3、discuss 3，`run` 全數未啟動，破損作品包被拒絕。這只驗證入口回應。Codex CLI 0.178.0-alpha.5 配合固定回應伺服器，15 次自然正例與 15 次反例的首次請求都未自動放入 Skill 正文。它不能觀察模型之後是否主動讀取。

### 整合網站入口

DesignWeave 1.95.0 的產品目錄 1.5.3 以同一份網站程式支援完整圖鑑和五站包。原始碼與整合 ZIP 使用 `library/flagships/`，舊書籤和站內「案例總覽」返回根目錄的對應卡片。只需要五站時，解壓後保留獨立的 `flagships/` 路徑，置於非 `library/` 目錄下。瀏覽器驗收摘要與過去的封存版本分開存放。新導覽與本機重播不提供模型成效的證據。

### 重現與重新評測

1. 取得 G0 私人原檔、已核准的兩版 ZIP 與獨立驗收端。執行 `node benchmarks/flagships/freeze.mjs dist HOLDOUT`。`python -B benchmarks/flagships/study.py HOLDOUT NEW_PRIVATE_DIR` 產生外部工作區和私人發題清單，可附加選定的 `t16-1-F` 等鍵。每個工作者只能取得自己的資料夾，宿主隔離其他路徑、網路與快取，程式經不透明入口調用。O 和 S 不開啟作品包並傳入清單的禁用設定。勿將發題清單當作成績。
2. `python -B benchmarks/flagships/controls.py HOLDOUT NEW_PRIVATE_FILE` 與 `node benchmarks/flagships/discovery.mjs HOLDOUT` 僅做離線診斷。後者記錄目前實際安裝的版號與指紋，不能替換先導試用的原始診斷。`python -B benchmarks/flagships/pilot.py HOLDOUT PRIVATE_PILOT BLIND_IMAGES LOAD_JSON` 用原六次試用的私人資料重新核對摘要。公開封包沒有提供私題、評分答案或模型連線。沒有這些資料時只可查閱歷史結果。
3. 正式驗收另建 `ledger.json`，用 `node benchmarks/flagships/evaluate.mjs FOLDER TRUSTED_SHA256 HOLDOUT` 讀取。摘要由驗收端另行提供。資料格式見 [計分器](evaluate.mjs) 和[合成單元測試](../../tests/flagship-evaluation.test.mjs)。`meta` 鎖定宿主、模型與推論設定。`runs`、`limits`、`discovery` 分別用 `t01-1-V`、`l01-1`、`n01-1` 格式。各筆有唯一 session 與證據、請求 SHA-256、時間、token、讀取 bytes、截圖、修正次數、結果及權限。每題四組輸入檔與限制題期望值以 `JSON.stringify` 後的 UTF-8 位元計算摘要。未完成同樣要留存。`ballots` 以 `t01-1-F-O` 等格式登記，兩位評閱者各有獨立理由與證據。各項證據存為同目錄的 `SHA256.bin`。驗收端要另外查核內容、盲評身分、操作、單獨移除做法的前後值及保護範圍。摘要僅驗證位元一致。
4. 缺環境時整對重跑。若改檢索、路由或產品，須另封存未見題。不得用本文結果調整原題、將探索紀錄充作正式試驗，或以合成通過取代獨立判斷。

## G9 本機交付與重建

1.75.0 的 [G9 封存清單](revision.json)保留 G7 的關鍵字、原有做法和原 81 站，新增完整任務名稱查詢，另用[新驗收摘要](release-matrix.json)記錄圖庫 1.5.2。Takeframe 1.0.1 修正了手機版字幕錯誤時遮住按鈕的重複通知。回歸測試在 320、390 和 1440 像素的明暗版即時檢查錯誤、重試焦點、改正後的提示和 SRT 匯出。完整截圖回到頁首擷取，隨後還原原本的捲動位置。核對 99 個 Skill 檔案時，版本欄位以外的變更限於封存中列明的 8 個檔案，包含查詢程式和使用指南。先導結果仍歸原版。

- `tests/flagship-integration.test.mjs` 在 320 與 1440 像素檢查搜尋後立刻打開原圖的操作順序。按 Esc 須回到原按鈕，在原圖開啟時用瀏覽器返回另一個產品須關閉舊圖，並把焦點交給新的產品連結。
- 原始視窗檢查覆蓋 25 條流程、320 × 640、390 × 844、1024 × 768 和 1440 × 900 四種大小、明暗兩版。共 200 組、1,122 個檢查點，逐次檢查流程中的指定操作、異常狀態與結束狀態。記錄焦點控制項是否在視窗內、有無遭通知遮住、提示重複及通知覆蓋超過 92% 的其他控制項。只涵蓋指定檢查點，非所有時間點或所有類型的遮擋。
- 可選用本機已安裝的瀏覽器執行 `node benchmarks/flagships/browser-smoke.mjs PATH chrome` 或將最後一項改為 `msedge`。PATH 是解壓的作品目錄。以一次性設定檔在 Chrome 158.0.8127.109 和 Edge 159.0.4402.55 驗了 390 × 844 亮色及 1440 × 900 暗色，各 50 組操作。兩者同屬 Chromium。第一次各有 1 組在重設看板時讀到過渡狀態。核實卡片在路由事件後還原，改為等 W-12 回到待處理並核對兩欄完整順序，重跑各 50/50。
- `node --test tests/flagship-reader.test.mjs` 將 25 個公開名稱各查兩次，分別提供和省略已核實欄位。舊索引各有 22 個第一順位正確，漏掉延遲取樣和中斷下載，過期單據可能誤判為監控問題。新版各 25 個正確，指定功能不足、角色不符或排除時維持阻擋。`npm run test:flagship-rebuild` 對獨立解出的 Skill 另跑 75 次命令列檢查，按名稱與代號查詢各 25 次正確，25 次缺少全部必要欄位都停止採用。這是已知名稱的檢索驗證，不推論未見任務的表現。

旗艦索引 9,510 bytes，各站資料依 ops、admin、work、cut、ai 順序為 6,599、6,577、6,500、6,383、6,985 bytes。安裝包不帶 HTML、圖庫或試題。作品包清單含 44 檔，獨立於原本 81 站。沒有作品包仍可查詢文字做法。實際驗證範圍見[交付表](../../docs/planning/flagships/roadmap.html#delivery)。

- `npm run check:host -- --react` 在獨立專案安裝後，檢查離線驗證、規格書和回退。Codex CLI 0.178.0-alpha.5 以固定回應測試首次請求，明確指定 `$designweave` 的 13 次都有載入正文，未點名的 13 次均未預載。本項沒有觀察後續模型選擇，亦不替代 G8 試用。
- 先執行 `npm run build`、`npm run build:flagships` 與 `npm run check:flagships`。標準原始碼包也核對五站的圖庫和來源摘要。`npm run test:release` 驗證圖片尺寸錯誤、等尺寸換圖和未核准的檔案都會被拒絕。解壓後用 `node skills/designweave/scripts/flagships.mjs --verify-gallery PATH` 核對整個目錄。只在驗過的本機副本開啟 `index.html`。若需移除，將整個可選資料夾移開。升級、回退和解除使用[受管理的安裝方式](../../README.zh-TW.md#用原始碼包管理安裝)。舊版無法辨識較新的撤回事項，不可用舊版重新開啟已撤回的案例。
- `npm run test:flagship-rebuild` 在全新目錄離線重建三個標準 ZIP 和旗艦 ZIP，逐位元核對校驗檔並用解壓版 Skill 檢查作品。若備有 G0 與 1.75.0 的可信封存檔，並且已在 `dist/` 建置當前案例包，可加 `-- --baseline dist`，一併重跑安裝、破損、搬移、模擬撤回、案例包升級、版本錯配與回退等 15 項。撤回情境使用獨立的合成信任資料，不修改公開核准清單。另用合成題測試四種條件的分發，舊摘要與不符摘要均須被拒絕，空白驗收不能通過，紀錄遭修改時必須報錯。這不會呼叫模型。另加 `--keep --offline-deps`，會保留解出的新目錄並用本機快取安裝測試相依，供重跑 `npm test` 和其他瀏覽器驗證。
- `npm run check:flagship-delivery` 核對封存身分、文件、產品、門檻及探索紀錄。`npm run check:flagship-delivery -- --require-publication` 在沒有足夠正式證據時以狀態碼 2 結束。獨立驗收端可另傳 `--ledger FOLDER --hash TRUSTED_SHA256 --holdout HOLDOUT` 核對 1.73.0 的私人正式紀錄，這些結果不計入新版。此命令不進行網路發布，不會自行核准、補分或覆蓋歷史判定。

### 以新題驗收 1.75.0

獨立驗收端先確認題目、起始檔案與答案未曝光，按 G0 的格式準備新題並事先保管其 SHA-256（下方的 `NEW_SEAL`）。題目數、門檻與分組不變。操作端必須從可信的驗收端另取試題與正式紀錄的摘要，不能取自待檢檔案。程式可核對摘要、版本及重複原句，題目是否真為全新仍需驗收端把關。

1. 準備 1.65.0 Skill 和 [1.75.0 的三個 ZIP](revision.json)，用 `node benchmarks/flagships/freeze.mjs dist NEW_HOLDOUT NEW_SEAL` 核對。新指紋同時綁定本次版本與題組。不可再次使用 G0 原題或改寫舊摘要來補成績。
2. 以 `python -B benchmarks/flagships/study.py NEW_HOLDOUT NEW_PRIVATE_DIR --release-seal NEW_SEAL` 建立四組隔離輸入。依上節的獨立試驗規則執行。拿分發清單的 `freeze` 值建立另一份正式紀錄，分發清單本身不可拿來計分。
3. 以 `npm run check:flagship-delivery -- --require-publication --ledger FOLDER --hash TRUSTED_SHA256 --holdout NEW_HOLDOUT --release-seal NEW_SEAL` 複核。省略新摘要只會查核歷史候選版。`external` 顯示此次外部比對結果，原有的先導紀錄不變。
