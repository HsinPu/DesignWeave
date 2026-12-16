# 測試紀錄與重跑指南

以下為各階段執行當時的結果。執行命令時請從儲存庫根目錄開始。要重現特定版本，請核對 [變更紀錄](../CHANGELOG.md) 與提交。安裝依賴及瀏覽器的方法見[專案說明](../README.md)。比較題只使用合成資料。

## 紀錄與解讀

- [Design QA 驗證資料](qa/README.md)涵蓋 24 組合成對照、8 種產品情境的獨立看圖、四個既有案例及監控台修正前後比較。

- [1.0.0 的完整載入與移除紀錄](results/m5-host.json)包含指定與未指定的首輪請求、Chromium 版本和 React 四組操作。首輪是否載入正文無法測出模型之後會選擇哪種工具。

- [M4 宿主實測](results/m4-host.json)在 Windows 的 Codex CLI 0.177.1 驗證安裝、發現、工具執行和移除。以本機固定回應捕捉首個請求，明確指定技能時 8/8 含完整正文，未指定時 0/8。模型後續自然選用未知。
- [M0 校準](results/m0.json)中正常版 12/12，七種故障全被分辨。缺少瀏覽器會標為未驗證。
- [M1 路由](results/m1-selection.json)是本機 Qwen 只讀描述的模擬選用，8/8 符合預期。另一次 Codex 明確指定的獨立靜態審查找到兩項表單缺陷，未改動範例。
- [M1 跨頁實驗](results/m1.json)採相同 Qwen4、每組三次。無技能 3/3，僅指令 3/3，加入重跑要求 2/3。一次改到了客戶頁且未請求複驗。小樣本不支持技能較佳的結論。首次解析器預試有兩次因 JSON 前有文字未評分，修正解析後完整重跑九次，見[預試紀錄](results/preflight.json)。
- 選用的模型實驗只連線至本機。指定 `DW_ENDPOINT`（如 `http://127.0.0.1:8080`）與 `DW_MODEL`，必要時以 `DW_LOCAL_KEY` 傳入驗證值。依序執行 `npm run bench:select` 和 `npm run bench:pilot`。服務需支援 OpenAI 相容的 chat completions。模型僅能提出 CSS 及請求公開量測，私有評分不送回模型。使用固定種子分組打亂順序，每次新對話，溫度 0.3，每輪輸出上限 640 tokens，最多三輪，每次嘗試時間預算 180 秒，記錄服務回報的 token 數。重現歷史數據需使用該階段的提交和相同模型。
- [M2 保留題](results/m2.json)使用另一組文案和 CSS。公開檢查以 360、1280px 量測，獨立評分以 320、390、1440px 判定。指令組與強制複驗組各通過 3/3，後者有一次進入第二輪。不能由此推論品質提升。先前格式、渲染波動、未啟用寬度比對的[預試](results/m2-preflight.json)不納入本輪成績。執行 `npm run bench:holdout` 重跑，同樣需要本機模型，這組每輪上限為 1024 tokens。
- [M3 建立、改版、審查與跨對話](results/m3.json)分開記錄。預約頁通過四個寬度，後台由 4 步減至 3 步且保留同一組 14 筆結果。審查找出兩項問題，保留正常欄位，檔案無變更。兩份報表都重用操作列，僅有設計文件的組別保留指定的 CSV 提示。
- [額外比較](results/compare.json)只將五個上游專案的文字當作 CSS 生成參考，沒有執行它們的工具。第一次預約頁五組都截斷，第二次有一組使用禁止的 data URI，第三次明示限制後五組均完成兩種寬度的操作。兩名 AI 評審看過匿名截圖，都較偏好這次 DesignWeave 版的辨識度，也指出兩版的輔助文字偏淡。這只是一組畫面，沒有真人評分或跨工具排名。重跑時按 JSON 的 `sources` 將各固定版本的純文字存成 `.artifacts/upstream/<名稱>.md`，執行 `npm run bench:compare`，程式會檢查文字雜湊。
- [M4 檢索](results/search.json)用 36 道內部標註題，29 題有合適資料，7 題應略過。直接查表命中 18 題，別名和 BM25 各命中 29 題並各多帶出 1 筆無關結果，三者都正確略過 7 題。[票券修復](results/advice.json)及[含冷啟動的首輪](results/advice-cold.json)中，別名和 BM25 都通過，直接查表留下刪除線和低對比，第一輪還包含載入模型的時間。這組題目已知，不能推論新任務的成功率。Skill 採別名查表，BM25 僅用於比較。

## 如何重跑

| 命令 | 目的 | 額外條件 |
| --- | --- | --- |
| `npm test` | A–E、檢索、安裝與文件保護 | 本機 Chromium，案例 D、E 重播靜態輸出 |
| `npm run calibrate` | 單獨校準 A 的已知故障 | 本機 Chromium |
| `npm run check:host` | 發現、指定載入、已安裝工具、移除 | Codex CLI，本機模擬回應，無推論 |
| `npm run check:host -- --react` | 加入 React 19 報表預覽的滑鼠和鍵盤操作 | 先執行 `npm --prefix benchmarks/react ci --ignore-scripts` |
| `npm run bench:search` | 重算前三名命中、無關結果、耗時和 UTF-8 大小 | 無模型 |
| `npm run bench:select` | 描述選用模擬 | 本機模型 |
| `npm run bench:pilot` | M1 三組各三次 | 本機模型與 Chromium |
| `npm run bench:holdout` | M2 兩組各三次 | 本機模型與 Chromium |
| `npm run bench:compare` | M3 固定版本的文字參考比較 | 本機模型、Chromium、五份外部文件 |
| `npm run bench:advice` | M4 用 CSS 修復售罄文字 | 本機模型與 Chromium |

`npm run bench:compare` 的原始檔案命名為 `anthropic.md`、`taste.md`、`uipro.md`、`gstack.md` 和 `impeccable.md`。請按來源位置保存原始文字，包含模板語法。以 LF 換行、去掉首尾空白後計算 SHA-256。預試和後續格式的命令、限制及評審紀錄列於 [M3](results/m3.json)。執行順序與模型種子可從各程式核對。沒有服務或資料時，略過選用實驗並標記未驗證。

## 如何看證據

- 瀏覽器報告會分開記錄缺少工具、操作失敗及通過。若畫面與先前不同，請回到相同規格和測試資料重跑，先查差異再調整目標程式。
- `.artifacts/` 僅供本機診斷，可能含私有內容。需要分享時先去除識別資訊，保留檢查命令、版本與失敗原因。已提交的 JSON 是去識別的摘要。
- 本機模型的輸出及耗時可能隨執行環境變化，不能用單次結果推論一般性的優劣。

## 目前案例檢索 · 目錄 1.6.1

用 `npm run bench:cases` 對 81 個案例重跑原[固定題組](fixtures/case-queries.json)，保留原標註和歷史輸出。正例 24 題，負例 12 題。

| 方法 | 第一名命中 | 前三名命中 | 必要動作平均覆蓋 | 不相關推薦 | 應略過且正確略過 |
| --- | --- | --- | --- | --- | --- |
| 依命中標籤個數排序 | 23/24 | 24/24 | 100% | 52/82 | 8/12 |
| 動作優先，逐項補足 | 23/24 | 24/24 | 100% | 1/28 | 12/12 |

P03 的陶藝課查詢先選到新案 [clayroom](../examples/clayroom/index.html)，接著是 exhibition 和 market-cart。前者未列入原標註，計一次不相關推薦。正式排序的第一名命中分別是繁中 8/8、英文 8/8、混用 7/8。沒有重複家族、冗餘動作、禁止項或超限。新增的中英文操作查詢見[回歸測試](../tests/previews.test.mjs)，未納入固定題組。這次沒有以新增案例重做模型實驗。

## 八案檢索 · 目錄 1.1.0

下表與保存檔屬於原八案。目錄 1.2.0 加入三個圖片案例，指令會在目前索引重跑舊題。新增的查房、商品規格與播放器查詢另見[瀏覽測試](../tests/previews.test.mjs)，不計入舊版盲測。

在同一台電腦執行 `npm run bench:cases` 重跑[固定題組](fixtures/case-queries.json)，以[已保存摘要與逐題紀錄](results/case-search.json)對照。`-- --save` 才會重寫結果。計時為記憶體內的解讀與排名，未計讀檔。每次同時核對實際 Skill 查詢結果。時間僅供診斷，輸出位元組以 UTF-8 JSON 加換行計，兩種輸出欄位不同。

| 方法 | 第一名命中 | 前三名命中 | 必要動作平均覆蓋 | 不相關推薦 | 應略過且正確略過 |
| --- | --- | --- | --- | --- | --- |
| 依命中標籤個數排序 | 24/24 | 24/24 | 100% | 27/57 | 9/12 |
| 動作優先，逐項補足 | 24/24 | 24/24 | 100% | 0/27 | 12/12 |

兩組繁中、英文、混用各命中 8/8。共同使用相同詞表、候選與硬條件。關鍵字組讓每個動作、頁型、產業、裝置、風格同權，不要求命中動作，30 筆未補足新動作。正式排序沒有重複家族、禁止項、超限或無新增動作。負例中有六題用明確旗標表示使用者略過或已有規範，不能推論程式能自行讀懂所有自然語言限制。

問題在執行前固定並以 SHA-256 校驗。由同一專案作者依既有詞表與規格整理，沒有盲抽外部查詢。測得的差異僅反映這批問題中的額外推薦與略過，無法推論一般設計成品的品質。

## 案例對設計的影響 · M10

用 `npm run bench:design` 核對[已保存的逐次紀錄](results/design-trial.json)，不需要模型或 API 金鑰。決定維持原流程。新增案例參考時，讓使用者或專案明確選用。詳細結果與門檻見[驗收頁](../docs/planning/cases/roadmap.html#results)。

| 模式 | 兩種尺寸均完成操作 | 通過所有必要條件 | 生成中位時間 | 中位總用量 | 匿名偏好相對 A |
| --- | --- | --- | --- | --- | --- |
| A 原流程 | 23/24 | 20/24 | 6.71 秒 | 2,479.5 | 基準 |
| B 案例摘要 | 24/24 | 21/24 | 7.20 秒 | 2,708 | 2 勝、9 平、1 負 |
| C 摘要、片段和圖 | 24/24 | 20/24 | 8.09 秒 | 3,253.5 | 2 勝、5 平、5 負 |

- 執行環境為 Windows、Node 24.15.0、Chromium 156.0.8078.4，使用本機 Strata、`qwen4-35b-a3b-ud-q8_k_xl` 與影像編碼器。題目採用 M9 的 Skill 1.4.0（`1e87b78`），配對 1.1.0 案例目錄。分支更新後核對來源雜湊。1.5.0 的 Skill 版本欄位已調整。
- [12 份簡報](design/briefs.json)涵蓋六種操作。每題兩輪，每輪三種條件，輪替先後。單次請求，溫度 0.3，要求種子 109、521，回應最多 768 tokens，180 秒截止。相同 Skill 與模式文件、文字建議和元件。服務是否完整採用種子與快取策略沒有獨立驗證。時間含查詢、載入圖片和模型請求，不含瀏覽器及評閱時間。
- A 不取案例，B 和 C 的 ID、排序與狀態相同。C 在每一個入選案例讀一個狀態的文字片段，另傳需求裝置的核准 PNG，共 30 張。B、C 各 24 次回報至少一項有效採用。這是自述，無法測量實際注意力。取捨說明超過 180 字的提醒在 A、B、C 各有 17、19、15 次，未列入畫面或操作失敗。
- [原生元件](design/client.mjs)提供固定操作與圖形，模型選擇文案、視覺與行為。每次建立新的離線頁面，僅接收允許的設定，拒絕執行模型程式。不同群組從未讀取其他輸出或評分。串流測試使用模擬時鐘。保護測試只涵蓋同一文件切換到記錄頁後的畫面和按鈕。
- [獨立檢查](design/browser.mjs)和[事前條件](design/criteria.mjs)逐項判斷。A 的 T04 第二輪未保留跨欄選取。T03、T07、T10 有些結果低於固定色彩對比門檻。T06 的「圓角」在 A、B 兩輪都是 soft，計分要求 round。移除這條歧義後 A、B、C 分別為 22、23、20 次通過，未取代原結果。
- 同模型家族的兩個 AI 在獨立對話中閱讀 12 張匿名對照表。評審只得到需求和每輪重排的三張初始畫面。不同意即記平手，按兩輪合併為一題。文字比對檢查專屬名稱與 12 字連續片段，無命中。原作圖片和程式無法經由受限元件直接套用。無法據此保證所有概念均原創或代表真實使用者偏好。

### 重新抽樣

需先在獨立的本機測試專案安裝配對案例包，並設定 `DW_MODEL`、`DW_ENDPOINT` 和必要時的 `DW_LOCAL_KEY`。只接受 HTTP loopback，請使用能讀取 PNG 的服務。下列命令的 `trial-local` 必須為新的試驗名稱，第一個命令會發出 72 次本機推論請求。其他命令只使用本機檔案。

```sh
node benchmarks/design/generate.mjs "../trial-project" trial-local
node benchmarks/design/measure.mjs trial-local
node benchmarks/design/blind.mjs trial-local
```

中斷時，核對同一來源與模型後在生成命令末尾加 `--resume`，只補缺少的檔案。只把 `.artifacts/trial-local/anonymous/` 給獨立評閱者。兩位各自為 T01 至 T12 排序，1、2、3 代表畫面左、中、右。每題兩列各排一次，例如 `["2>1=3","1=2=3"]`。依[結果檔](results/design-trial.json)的 `votes.reviewers` 形狀將兩筆資料放入 `.artifacts/trial-local/reviews.json`。不提供對應組別、評分資料或其他人的意見。

```sh
node benchmarks/design/report.mjs trial-local
node benchmarks/design/viewer.mjs trial-local
npm run test:comparison -- .artifacts/trial-local/comparison
```

開啟 `.artifacts/trial-local/comparison/index.html` 可切換題目、輪次、尺寸及操作前後。畫面為原始瀏覽器輸出，失敗時保留缺圖。測試紀錄只留在本機。明確給 `report.mjs trial-local --save` 才會替換儲存庫的去識別結果。若要做獨立新評估，另備未見過的題目與評分，不能反覆調整已揭露題再當成新證據。

### 版本切換驗收

可從已信任的 1.0.0、1.3.0 來源及兩份案例包重跑 `npm run test:versions -- "../source-1.0.0" "../source-1.3.0" "../DesignWeave-cases-1.0.0.zip" "../DesignWeave-cases-1.2.0.zip"`。測試會在臨時專案執行各版安裝工具，核對舊 Skill、錯配時的摘要、兩種回退順序及移除後專案資料。舊版來源與圖片不隨本版原始碼包附送。

## 既有網站重構

- `npm run demo:redesign` 在新的 `.artifacts/beacon-redesign-…` 專案安裝 Skill 並複製五份核准檔案。查看控制台列出的 comparison、spec、report 和 summary。示範中的選案授權只適用這個副本。確認第一筆取樣保留其他主機狀態，檢查錯誤主機的反例，以及套用、復原、再次套用的三輪紀錄。
- `node --test tests/redesign-*.test.mjs` 涵蓋範圍、盤點、保護條件、提案、規格、變更、證據和復原。`redesign-pilot.test.mjs` 在副本注入警告誤標正常及相鄰頁偏移。保護條件的事件檢查與指定失敗步驟可同時回報。
- `npm run check:host -- --react` 使用 [React 測試專案](react/redesign.mjs) 單獨建置原始 JSX 和改版 JSX，兩個本機服務只回應固定資料。先跑有效版，再注入回應次序、事件與唯讀顯示錯誤，最後還原。另核對連按、重試、返回及重新整理。正式帳號和後端資料權限另驗。
- [本機實測與限制](../docs/planning/redesign/roadmap.html#results)區分固定示範、編譯後測試與安裝驗證。只有主程式接收的首次請求能由固定回應確認，無法從這項檢查推論助手會自行產生正確提案。

## 整站換色驗證

[1.18.0 原作清冊](fixtures/site-colors.json)分開記錄 382 個直達頁與 391 個核准操作狀態。用 `npm run colors:inventory` 比對原作，勿從換色版重錄。重建方式見[離線圖鑑](../README.zh-TW.md#重建配色圖鑑)。[正式驗證摘要](results/site-colors.json)按案例分列直達和操作結果，不能用圖鑑的完整對照標籤取代量測。

- 在 `npm run colors:preview` 之後執行 `npm run colors:matrix -- --fresh`。每格由案例、頁面或狀態、尺寸、配色和要求模式識別。Filters 原生深色狀態排除強制亮色，仍量測其餘組合。
- `npm run colors:captures` 為每站拍攝一個優先狀態。截圖只使用深海薄荷。切色與還原比較相同頁面、內容、焦點、捲動與輸入值。原色與還原圖不同時保留兩份原檔，每通道差最多 2，像素數同時受 96 個和畫面 0.01% 限制。作品內部的獨立取樣採完全相同判定。
- 導覽、作品、深色原作流程及截圖分別保存本機紀錄。以 `npm run check:site-release` 核對建置、測試程式摘要、完整清單、截圖及匯出內容摘要。瀏覽器或量測環境變更後須重新審查。精簡 Skill 只收錄查詢所需的狀態證據。

## 配色基準

以 `npm run colors:baseline` 比對 [1.10.0 原作](fixtures/color-baseline.json)。不在日常測試重建基準。以 Chromium 在空白文件逐案載入原作 CSS，不執行網站腳本。字面色碼與媒體旗標只標示稽核線索。以 `node --test tests/colors-baseline.test.mjs` 執行正常和故障副本。查詢題組與獨立評分只留在 benchmarks，與 Skill 和案例包隔離。
