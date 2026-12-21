# DesignWeave

[English](README.md) · **繁體中文**

DesignWeave 是給程式助手使用的前端設計 Skill。它能重構既有網站、撰寫離線 HTML 規格書、依現有設計規範建立或修改介面，協助重現操作問題、檢查其他頁面有沒有受到影響，也能只審查、列出證據，或整理專案的 `DESIGN.md`。

**1.122.2** · [MIT](LICENSE) · [變更紀錄](CHANGELOG.md) · [研究資料](docs/research/README.md) · [架構規劃](docs/planning/index.html) · [案例庫架構](docs/planning/cases/index.html) · [配色系統規劃](docs/planning/colors/index.html) · [整站換色規劃](docs/planning/site-colors/index.html) · [逐案結果](docs/planning/site-colors/coverage.html) · [網頁規格書規劃](docs/planning/spec/index.html) · [全自動 Spec 架構](docs/planning/auto-spec/index.html) · [既有網站重構](docs/planning/redesign/index.html) · [設計品質檢查](docs/planning/qa/index.html) · [全自動重構](docs/planning/auto-redesign/index.html) · [旗艦案例指南](docs/planning/flagships/index.html) · [86 站升級規劃](docs/planning/product-cases/index.html) · [全站理解與結構重構規劃](docs/planning/structural-redesign/index.html) · [全自動網站優化](docs/planning/auto-optimize/index.html) · [真實產品案例 2.0 規劃](docs/planning/product-depth/index.html)

**[開啟案例總覽](index.html)** · [直接看 16 份 Spec](gallery/specs/index.html)

下載原始碼或完整解壓 `DesignWeave-1.122.2-gallery.zip`，用瀏覽器開啟最外層的 `index.html`。可離線使用，無需安裝 Skill、執行建置或啟動伺服器。GitHub 檔案頁只顯示原始碼。

- **86 站**都可操作。試試[分批履約](examples/filters/index.html)或[區間剪輯](examples/cutline/index.html)。在[逐站驗收表](docs/planning/product-cases/sites.html)展開「驗收紀錄」，可查看兩種尺寸的核對值、復原路徑和錯值對照。服務與資料均為離線模擬。
- 搜尋 **86 個網站** 和 16 份八章規格書，共 102 個案例，另可瀏覽 120 套配色。每站只列一次，81 站的操作已併入網站，另五個多任務產品依用途放在同一分類。
- 搜尋「交班」試看跨類別結果，或選 **Spec 規格書** 後搜尋「游標有效」。點名稱直接開啟，點截圖切換桌機與手機、查看操作及章節連結。左右鍵切換篩選結果，Esc 返回。書籤存於本機瀏覽器，停用儲存時只保留到離開頁面。
- 配色可查看明暗兩版及複製 CSS 變數。需要把色票套到實際網站時，請用[整站配色圖鑑](#先試配色)。瀏覽圖鑑不會變更 Skill 的選案與寫入規則。

[安裝 Skill](#快速開始) · [保留風格優化網站](#保留風格優化既有網站) · [重構網站](#既有網站重構) · [網頁規格書](#網頁規格書) · [瀏覽網站](#先看風格) · [離線查案例](#離線找設計案例) · [開發與驗證](#開發與驗證)

試試 [Beacon](examples/beacon/index.html)。在監控牆選交班主機，進入「事件值班室」核對取樣、完成交班，再回首頁開啟剛存的交班單。重新整理會清除本次操作紀錄。

在[網站](index.html?view=site)依用途找案例。例如多主機維運可直接試用 [Northgrid](library/flagships/ops/site/index.html)。五個多任務產品共有 25 條流程、50 個檢視、20 張截圖和 120 套選用配色。

[Skill](skills/designweave/references/flagships.md) 內建操作做法與規格引用。[交付驗收](docs/planning/flagships/roadmap.html#delivery)涵蓋預設流程與代表配色。1.73.0 的[六次先導試用](benchmarks/flagships/README.md#g8-獨立試用)尚無法證明設計成效提升，有一條複合全自動指令未啟動。

## 從首頁開始操作

在[案例總覽](index.html?view=site)搜尋 `server 交班`。點名稱開啟網站，點任務名稱直達站內操作頁。點截圖可在首頁與任務間切換，並查看桌機和手機畫面。也可以在[霧棲山居](examples/mist-lodge/index.html)選入住日期、晚數與人數，再用同站的連住日曆處理滿房。

<details>
<summary>對照十個系列的桌機與手機截圖</summary>

| 系列 | 操作案例 | 畫面預覽 |
| --- | --- | --- |
| 伺服器監控 | [Beacon · 事件值班室](examples/beacon/index.html#workbench) | [桌機](examples/extended/previews/beacon-desktop.webp) · [手機](examples/extended/previews/beacon-mobile.webp) |
| 登入頁面 | [Keyring · 備援復原](examples/keyring/index.html#workbench) | [桌機](examples/extended/previews/keyring-desktop.webp) · [手機](examples/extended/previews/keyring-mobile.webp) |
| 影音製作 | [Cutline · 精剪輸出區間](examples/cutline/index.html#workbench) | [桌機](examples/extended/previews/cutline-desktop.webp) · [手機](examples/extended/previews/cutline-mobile.webp) |
| 後台管理 | [Stockroom · 跨倉調撥](examples/stockroom/index.html#workbench) | [桌機](examples/extended/previews/stockroom-desktop.webp) · [手機](examples/extended/previews/stockroom-mobile.webp) |
| 企業官網 | [ARC / SPAN · 橋跨配置研究](examples/arcspan/index.html#workbench) | [桌機](examples/extended/previews/arcspan-desktop.webp) · [手機](examples/extended/previews/arcspan-mobile.webp) |
| SaaS | [Slotty · 共同空檔](examples/slotty/index.html#workbench) | [桌機](examples/extended/previews/slotty-desktop.webp) · [手機](examples/extended/previews/slotty-mobile.webp) |
| 生活風格 | [Sonata · 連席選位](examples/sonata/index.html#workbench) | [桌機](examples/extended/previews/sonata-desktop.webp) · [手機](examples/extended/previews/sonata-mobile.webp) |
| 影像主視覺 | [Nightwave · 深夜歌單](examples/night-wave/index.html#workbench) | [桌機](examples/extended/previews/night-wave-desktop.webp) · [手機](examples/extended/previews/night-wave-mobile.webp) |
| 插畫與海報 | [風來啦 · 風箏工坊](examples/kite/index.html#workbench) | [桌機](examples/extended/previews/kite-desktop.webp) · [手機](examples/extended/previews/kite-mobile.webp) |
| 工作介面 | [潮汐商行 · 分批履約](examples/filters/index.html#workbench) | [桌機](examples/extended/previews/filters-desktop.webp) · [手機](examples/extended/previews/filters-mobile.webp) |

</details>

> 使用 DesignWeave，參考 Beacon 重構我們的主機清單。缺少取樣時保留已選主機，提供重試，並驗證其他主機的讀值不受影響。

跨頁調整可以說「使用 DesignWeave 比較訂單配貨案例，保留原站唯讀權限，核對兩筆同名明細」。[產品案例查詢](skills/designweave/references/cases.md)涵蓋 86 站。選案後使用目標的資料主鍵，記錄要保留的行為。允許比較不會授權寫入。想知道具體參考了哪一站，可補上「請先查一個相關案例，說明採用與捨棄的做法」。[隔離試用](docs/research/25-product-case-validation.md)分開記錄未查詢與未命中。

[安裝後的 Skill](skills/designweave/references/cases.md) 可離線查詢操作、錯誤復原、設計取捨與驗收要點。在原始碼根目錄執行 `node skills/designweave/scripts/extended-cases.mjs --case beacon` 即可查看文字摘要。瀏覽原作與驗收目標專案需另行實測。[逐案目標](docs/planning/cases/roadmap.html#extended)列出完整 81 案。各站皆以繁體中文和模擬資料示範。

## 試用五個多任務產品

從[網站](index.html?view=site)選擇產品，試試錯誤、恢復和重設。五站皆用合成資料，不接真實主機、帳務、模型推論或影片編碼服務。

| 工作區 | 建議試用 | 操作說明 |
| --- | --- | --- |
| [Northgrid](library/flagships/ops/site/index.html) | 多機與 GPU 監控 | [5 條流程](docs/planning/flagships/products.html#ops) |
| [Ledgerly](library/flagships/admin/site/index.html) | 費用覆核與 CSV 匯出 | [5 條流程](docs/planning/flagships/products.html#admin) |
| [Orbitlane](library/flagships/work/site/index.html) | 任務看板與編輯衝突 | [5 條流程](docs/planning/flagships/products.html#work) |
| [Takeframe](library/flagships/cut/site/index.html) | 多軌剪輯、字幕與審片 | [5 條流程](docs/planning/flagships/products.html#cut) |
| [Modelbay](library/flagships/ai/site/index.html) | 模型切換、記憶體限制與對話 | [5 條流程](docs/planning/flagships/products.html#ai) |

<details>
<summary>比較五個工作區的 20 張實拍</summary>

| 工作區與狀態 | 桌機預覽 |
| --- | --- |
| **Northgrid**<br>[手機](library/flagships/ops/previews/mobile.webp) · [操作中](library/flagships/ops/previews/active.webp) · [異常與恢復](library/flagships/ops/previews/error.webp) | [![機群負載與異常主機](library/flagships/ops/previews/desktop.webp)](library/flagships/ops/previews/desktop.webp) |
| **Ledgerly**<br>[手機](library/flagships/admin/previews/mobile.webp) · [操作中](library/flagships/admin/previews/active.webp) · [異常與恢復](library/flagships/admin/previews/error.webp) | [![待審清單、金額分布和近期異動](library/flagships/admin/previews/desktop.webp)](library/flagships/admin/previews/desktop.webp) |
| **Orbitlane**<br>[手機](library/flagships/work/previews/mobile.webp) · [操作中](library/flagships/work/previews/active.webp) · [異常與恢復](library/flagships/work/previews/error.webp) | [![第 4 週期的四個工作欄與分工](library/flagships/work/previews/desktop.webp)](library/flagships/work/previews/desktop.webp) |
| **Takeframe**<br>[手機](library/flagships/cut/previews/mobile.webp) · [操作中](library/flagships/cut/previews/active.webp) · [異常與恢復](library/flagships/cut/previews/error.webp) | [![來源及成片監看與剪輯時間軸](library/flagships/cut/previews/desktop.webp)](library/flagships/cut/previews/desktop.webp) |
| **Modelbay**<br>[手機](library/flagships/ai/previews/mobile.webp) · [操作中](library/flagships/ai/previews/active.webp) · [異常與恢復](library/flagships/ai/previews/error.webp) | [![對話、目的模型與兩張 GPU 的用量](library/flagships/ai/previews/desktop.webp)](library/flagships/ai/previews/desktop.webp) |

</details>

> $designweave 參考旗艦案例，直接做一個可以操作的 GPU 監控台。手機要把裝置、讀值、取樣時間放在一起，缺值不能當零。用模擬資料，測兩張讀值相同的卡。

新建、一般改版和規格書可明說參考案例，或由專案啟用。也能直接點名圖庫情境，例如「參考旗艦案例的並排檢查過期單據，保留現有的覆核權限」。結構預覽涵蓋 81 站的站內任務及另外五個產品的 25 條具名流程。原有的樣式模式仍能辨認[六種可見欄位關係](skills/designweave/references/flagships.md)。查到案例不會授予寫入權限。

## 設計品質檢查

使用 [Design QA](skills/designweave/references/qa.md) 檢查新站、修復、重構或換色後的畫面。已安裝 Skill 時，可直接提出唯讀審查需求。

> $designweave 幫我檢查既有監控台的手機版與桌面版。找出文字對比不足、按鈕太近、文字被截斷和鍵盤操作問題。確認接手 db-02 不會改到 db-01。給我本機報告，保留原站不動。

準備好 Playwright 與 Chromium 後，從原始碼根目錄執行以下指令，即可試用模擬值班台並開啟修正前後報告。

```sh
npm run demo:qa
```

檢查自己的網站時，先用 `node skills/designweave/scripts/qa.mjs draft index.html --root SITE` 或 `init CHECK.json` 起草計畫。把 JSON 存在站外，補上操作及結果斷言，確認使用合成資料，再[執行檢查及產生私人 HTML 報告](skills/designweave/references/qa.md)。缺少證據會列為未驗證，看圖需要能讀圖的宿主。自動修正限副本上的特定靜態樣式，寫回原站需另有授權並分步執行。

[重跑驗收](benchmarks/qa/README.md)時，`npm run bench:qa` 檢查 24 組合成對照，`npm run test:qa-sites` 重播四個既有案例並列出仍需覆核的項目。

## 保留風格優化既有網站

> 使用 DesignWeave 全自動優化網站

想在 Codex 第一次請求就明確載入 Skill，可用 `$designweave 全自動優化網站`。本機以 Codex CLI 0.179.0-alpha.5.1 測試，普通原句需要助手後續讀取 Skill，兩種口令載入後都進入優化流程。

[安裝後的流程](skills/designweave/references/auto-optimize.md)會盤點本機頁面、操作、斷點與原站設計規則。先記錄改善建議，再於隔離副本修正，逐項核對原有操作、保護區畫面和實際改善。未測角色或操作會列出缺口。一般專案保留原站，只有獲授權的拋棄式合成站可演練自動寫回。

[64 次獨立試用](docs/research/28-auto-optimization-evaluation.md)中，1.122.0 的 8 個必改站以普通原句通過 0 站，以明示口令通過 0 站。未達一般網站自動寫回門檻。

備好本機瀏覽器工具後，在本專案執行 `npm run demo:optimization`。開啟輸出的 `report` 可看離線前後對照。報告會列出副本已調整和保留的項目，區分實測點擊範圍與建議尺寸，並標示每張圖的檢查時點。獨立的 `anonymous` 摘要只列統計與判定。另見[執行架構](docs/planning/auto-optimize/index.html)與[驗收紀錄](benchmarks/optimization/README.md)。

可用 `npm run demo:optimization -- --press` 體驗兩頁式印刷工作室。從輸出的 `comparison` 開啟對照頁，前後版本都可以預約、取消、重新選時段與返回上一頁。停用儲存時，選擇只在當頁有效。報告可以按路由核對畫面，查看間距、文字對比、鍵盤和資料保存結果。

瀏覽器操作只在可重置、已確認使用合成資料的本機環境執行。缺少工具時先回傳盤點與缺口。既有專案測試由可信宿主在兩份副本上檢查。未完成的項目不會列為通過。

## 既有網站重構

在本機網站專案[安裝 Skill](#快速開始)後，可以用一句話委託助手盤點、比較、改寫副本與驗收。

> 使用 DesignWeave 全自動重構網站

[全自動重構](skills/designweave/references/auto-redesign.md)會盤點路由、來源元件和控制項。助手提出任務和刻意選錯的反例，工具以本機合成資料實際重播，再從 86 站分別比對設計和操作。確認有改版需求後，產生三個可操作副本，核對原有結果、保護頁、鍵盤返回和六種寬度，合計最多修正三輪。

**SR9**　[全站理解與結構重構](docs/planning/structural-redesign/index.html#try) · 預覽能重整 HTML 或 React 元件、串接操作區域，並將焦點帶回正確資料。**使用者原站維持不變**。結構寫回及復原演練僅限新建的拋棄式副本。詳見[實測紀錄和開放條件](benchmarks/structural/README.md)。

想先看效果，可在[備妥開發環境](#開發與驗證)的原始碼目錄執行 `npm run demo:structural`。開啟終端列出的 `interactive`，可在[配貨示範](benchmarks/structural/demo.mjs)的同一個離線頁面切換原站、三個可操作版本、手機寬度與驗收報告。選第二筆同名品項，確認讀回 `C91-02`，再測試返回與取消。

也可以執行 `npm run demo:structural -- monitor`，在[監控示範](benchmarks/structural/monitor/index.html)比較兩台 GPU 使用率都是 82% 的主機。點 `tw-12`，應顯示取樣 `S743` 與 89 °C，清除後回到同一台主機。這一站只採用 Northgrid 的操作對照，保留自己的淺色外觀。

兩個示範指令使用預先提供的任務。[264 次獨立試用](docs/research/27-structural-redesign-evaluation.md)中，凍結版 1.113.0 的完整候選在兩種口令下各有 0／22 個必改網站通過驗收。1.113.1 修正了演練參數，尚未以新題完成獨立盲測。

保留完整私人目錄，開啟 `report.html` 查看前後截圖、實際讀回結果、選案理由、未驗項及停止原因。路由未明、工具不足、角色無法確認或超出額度時，可能無法產生完整預覽。結構重構不會自動降為樣式修改。明確限定樣式的專案仍可使用原有的 CSS 套用與復原流程。先前的[九次助手試用](benchmarks/auto/README.md)涵蓋該流程。

適用於有單一 HTML 入口、使用本機資源與可重置測試資料的網站。站外可信工具需有 Node.js 22 以上、Playwright、Chromium、parse5 8.0.1 與 TypeScript 6.0.3。React JSX 或 TSX 另需 esbuild、React 和 React DOM。型別宣告、助手交接、專案檢查和看圖要求詳見[執行指南](skills/designweave/references/structural-redesign.md)。在本次測試的 Codex CLI 建議用 `$designweave 全自動重構網站`。[本機載入檢查](tools/probe.mjs)只在明示呼叫時看見第一個請求帶有完整 Skill 內文。後續有無載入與能否完成任務需另外驗證。流程不會安裝依賴、提交、推送或部署。

在現有專案[安裝 Skill](#快速開始) 後，可以先請助手做可操作的提案。

> $designweave 幫我重構出貨台手機版。同一位客戶可能有兩張訂單，容易出錯單。先給我三個能實際操作的方案。桌面版、說明頁和出貨流程都要保留，等我選好再改原站。

助手會從現有路由與共用元件找出受影響的頁面，依實際操作撰寫測試，再用相同資料與尺寸製作獨立副本。方向已確定時可只做一案。只審查或修復局部問題時，沿用各自的簡短流程。

| 階段 | 可以看到什麼 |
| --- | --- |
| 盤點與保護 | 原站清單、要維持的頁面或尺寸、可重跑的基準，還能刻意點錯訂單，確認測試能抓出差異。 |
| 比較與選案 | 打開本機比較頁核對截圖及實際操作。選案後固定候選檔、SP-07 規格書與分批計畫。預覽模式仍須另外授權才能修改原站。 |
| 實作與驗收 | 逐批檢查再寫入，套用和復原後各自重測。私人報告列出前後對照、人工項目、缺漏與過期證據，可另匯出匿名統計。 |

參閱[操作流程與輸入範例](skills/designweave/references/redesign.md)和[命令列工具](skills/designweave/scripts/redesign.mjs)。瀏覽器驗證需要可信任的本機專案、Node.js 22 以上、Playwright 與 Chromium。需編譯的專案應為每個版本提供獨立本機服務。備份、畫面及工作目錄請勿公開。只有截圖或網址時，無法驗證實際改動。

**試跑監控台範例**　依[開發與驗證](#開發與驗證)準備環境後，執行 `npm run demo:redesign`。每次都在 `.artifacts/` 新建 Beacon 副本並安裝 Skill。開啟輸出的三案比較、SP-07 及報告路徑。範例用固定的資料庫主機演練 C 案套用、復原及重新套用，全程使用本機模擬資料。

## 網頁規格書

> **[全自動 Spec](docs/planning/auto-spec/index.html#start)**　在載入 Skill 後說「使用 DesignWeave 寫 spec」。[全自動規格指南](skills/designweave/references/auto-spec.md)說明來源、選案、檢查、修正與交付。

### 在既有專案說一句話

> 使用 DesignWeave 寫 spec

在裝有 Skill 的目標專案中提出要求。若宿主沒有自動載入，可明示 `$designweave 寫 spec`。助手會盤點來源、比較 16 種寫法、撰寫私人草稿，核對適用的圖表、API 例外和匯出資料，再逐條複讀驗收條件。一次請求最多修正三輪。完整離線檢查需要 Node.js 22 以上和系統安裝的 Chrome、Edge 或 Chromium。內容撰寫與語意判讀由助手負責。

從原始碼根目錄執行 `node benchmarks/auto-spec/demo.mjs`，開啟輸出的路徑即可看八章示範與修正後的分頁流程。示範使用固定資料及複讀紀錄，需要可用的系統瀏覽器。

新稿通過後可開啟 `docs/spec/index.html`。已有文件時預設保留原稿，明示要求更新才會進入受控寫入。證據不足、來源衝突或瀏覽器不可用時會保留待確認稿。無法結構化的端點保留文字說明，不列入 OpenAPI 匯出。多個獨立網站無法區分時會先詢問範圍。文件檢查不會執行產品測試。詳見[首輪安裝驗收與限制](docs/research/20-auto-spec-evaluation.md)。

**[1.93.3 安裝試用](docs/research/23-auto-spec-safety.md)**　提供 Skill 位置後，原句 11/18、明示 9/18 符合預期。應交完整文件的任務，原句通過 5/12、明示通過 4/12。對照組通過 12/12。原本的選案訊號仍命中 32/32。實際寫入的 15 份中，複核發現 6 份有缺口。採用前請對照來源檢查契約、復原分支和無障礙設定。

[1.93.2 試用](docs/research/22-auto-spec-qualification.md)使用另一批專案。兩組各有 6/18 符合預期，完整文件各通過 0/12。12 次對照均未啟動 Spec，原檔未變 10/12。四份寫入文件另做看圖複核，有一份獲兩位評閱者認可。

[1.93.1 試用](docs/research/21-auto-spec-recheck.md)使用另一批專案。兩組各有 7/18 符合預期，完整文件各通過 1/12，非啟動請求為 12/12。

### 手動撰寫與範例

已知特定需求時，也可以使用[一般規格書流程](skills/designweave/references/spec.md)。

> $designweave 幫我寫多台伺服器監控台的離線 HTML 規格書。確認單筆告警時要保留主機健康狀態。列出畫面規則、含例外與返回路徑的流程圖、狀態圖、服務時序、已知 API 欄位、例外復原、可測試的驗收條件與待確認事項。只做文件。

收錄 [16 份原創規格書](docs/planning/spec/layouts.html)，每份八章。可先比較 SP-07 的[桌面](docs/planning/spec/previews/SP-07-desktop.webp)與[手機](docs/planning/spec/previews/SP-07-mobile.webp)預覽。[案例來源](skills/designweave/assets/spec-examples.json)共有 130 條需求、145 條狀態轉移、52 個 API 端點、168 個錯誤情境與 165 條驗收條件。32 項量測門檻均為示意，驗收從未執行開始。

**先走一次流程圖。** 在圖鑑上方「桌面」「手機」旁選「流程圖」，同時比較 16 案。可搜尋角色或節點，點選就能進入該步驟。也能從卡片的「流程圖」進入，選一個菱形判斷點，沿不同結果前進或回到修正步驟。每步都能查需求與驗收，整張圖可下載 SVG。切換狀態圖看資料變化，切到時序圖核對誰先發送訊息。在 **SP-03** 比較 `SLOT_FULL` 和 `MEAL_SHORT` 兩種 409 回應，在 **SP-06** 從端點跳到流程節點，或匯出 OpenAPI 3.1 JSON。

| 讀者要解決的問題 | 可以直接試的版型 |
| --- | --- |
| 條件重疊怎麼算？邊界怎麼測？ | SP-09 決策表、SP-10 情境大綱與 Gherkin 匯出 |
| 為什麼選這個設計？訊息晚到怎麼辦？ | SP-11 架構決策、SP-12 事件契約與 AsyncAPI 3.1 匯出 |
| 哪些資料能寫入？何時需要值班員處理？ | SP-13 資料字典與 JSON Schema、SP-14 維運手冊與錯誤預算 |
| 哪個階段可以回退？效果該怎麼量？ | SP-15 分批上線計畫、SP-16 封閉式漏斗 |

前八個版型也各有一份對應專題，能依[寫法指南](skills/designweave/references/spec-writing.md)混用。圖鑑可離線操作，匯出涵蓋結構化項目，既有文字說明仍可閱讀。另見 [API 細節研究](docs/research/17-spec-detail.md)與[寫法及流程圖研究](docs/research/18-spec-formats.md)。

以下指令使用 Node.js 22 以上，從原始碼根目錄執行。安裝後將 `skills/designweave` 換成 `.agents/skills/designweave`。使用新的輸出目錄，在本機開啟產生的 `index.html`。圖鑑預設直接預覽離線頁面，`gallery` 另加 `--screenshots` 可使用專案的 Playwright 與 Chromium 擷取 WebP。

```sh
node skills/designweave/scripts/spec.mjs list
node skills/designweave/scripts/spec.mjs pattern SP-12
node skills/designweave/scripts/spec.mjs gallery spec-library
node skills/designweave/scripts/spec.mjs example SP-07 spec-demo
```

### 撰寫專案規格書

```sh
node skills/designweave/scripts/spec.mjs init docs/spec --id portal --title "Portal" --layout SP-07
node skills/designweave/scripts/spec.mjs build docs/spec
node skills/designweave/scripts/spec.mjs check docs/spec
```

`pattern` 唯讀顯示寫法、流程節點和驗收關聯的範例節錄。在 `init` 和 `build` 之間編寫 `docs/spec/data/spec.json`。既有來源用 `create SOURCE.json NEW-DIR`，試分欄編輯用 `example SP-02 NEW-DIR`。匯出的草稿用 `update DIR DRAFT.json` 比較，確定套用時再加 `--apply`。工具會保護手改的生成檔。`check` 核對文件一致性，產品行為須另驗。

在 `init` 後加上 `--case beacon:host-ack --palette deep-tide --theme dark`，即可引用指定案例狀態並設定文件配色。可重複使用 `--case`。規格書會固定版本、列出參考限制，切換明暗時同步更新色票。驗收項目仍從未執行開始。

用 `diff BEFORE.json AFTER.json` 比較兩份來源。`changelog.html` 會分列新增、修改、移除及排序，並連到 `data/history/` 中的舊來源。重建相同內容不會增加紀錄。

### 重跑一項驗收

在已備妥 Playwright 與 Chromium 的原始碼目錄，用[這份規格](tests/fixtures/spec-beacon.json)查驗 Beacon 本機示範站的兩個尺寸。

```sh
node skills/designweave/scripts/spec.mjs create tests/fixtures/spec-beacon.json beacon-spec
node skills/designweave/scripts/spec.mjs verify beacon-spec examples/beacon/check.json
node skills/designweave/scripts/spec.mjs check beacon-spec --plan examples/beacon/check.json
```

開啟 `beacon-spec/acceptance.html#AC-01` 可查看操作前後截圖。用 `acceptance[].test` 對應可信任的[本機測試計畫](skills/designweave/references/browser.md)情境。只有 `verify` 會執行測試。`check` 核對保存的紀錄，加上 `--plan` 會再查當前的靜態檔案。規格有變動則需重驗。分享前請檢查報告和截圖中的私人資料。

## 先試配色

**整站換色進度**　F7 · 全部 81 站都能整站換色。[逐案清單](docs/planning/site-colors/coverage.html)列出實測範圍和限制。可[重建配色圖鑑](#重建配色圖鑑)並瀏覽桌機、手機對照圖。

配色和網站可以分開挑選。**12 個配色系列各 10 套**，每套都有淺色、深色兩版。圖鑑可切換監控台、登入頁和剪輯台縮圖。**81 個網站**支援整站預覽，涵蓋導覽、內文與操作元件。照片、影片畫面和使用者選定的作品色保留原貌。列印沿用原作樣式。

1. 解開 `DesignWeave-1.122.2-colors.zip`，保留同層檔案與 `sites/`，用瀏覽器開啟 `index.html`。不用安裝 Skill 或啟動伺服器。若使用原始碼，請參考[重建配色圖鑑](#重建配色圖鑑)。
2. 輸入「海松綠」或 `#1C5144`。精確找不到時可自行選「近似」。選好網站後點卡片，可在原色、淺色和深色間切換。桌面可並排查看原色快照，右側畫面可以操作。
3. 開啟「色票與匯出」查看各角色、複製 HEX、產生品牌草稿或下載 CSS、JSON、DTCG 顏色檔。若雙鎖無解，畫面會保留前一次有效配色並停用下載。
4. 也可以從預覽包的「網站風格」進入，點網站下方的「選配色」。原作獨立保留。全部使用虛構示範資料，不要輸入真實密碼或客戶資料。

例如可對助手說「用 `$designweave` 幫我比較多機監控台的深色配色，保留品牌綠，先列出按鈕與警告文字對比，不要改檔」。要限定實測組合，請一併指定網站版本、狀態、明暗模式和裝置。

## 先看風格

[開啟風格圖鑑](examples/index.html) · [比較操作狀態](#瀏覽和安裝完整案例包) · [開發與驗證](#開發與驗證)

[案例總覽](index.html?view=site)收錄 86 站。下表列出其中 10 個系列的 81 站，共有 382 個既有檢視與 81 條站內操作。只需這批網站時，可將 `DesignWeave-1.122.2-sites.zip` 完整解壓後開啟 `index.html`，功能相同。GitHub 檔案頁可直接看下方截圖。

| [伺服器監控 · Beacon](examples/beacon/index.html) | [登入頁面 · Cove](examples/cove/index.html) |
| --- | --- |
| [![九台主機的狀態、用量和趨勢](examples/previews/beacon-desktop.webp)](examples/previews/beacon-desktop.webp) | [![海灣攝影與旅宿會員登入表單](examples/previews/cove-desktop.webp)](examples/previews/cove-desktop.webp) |

- 在圖鑑選系列，或搜尋 `server`、`login`、`GPU`、`OTP`、`SSO`。勾「只看新增」看 1.10.0 新增的 50 個，選定系列後即剩該系列新增的 5 個。系列、裝置、關鍵字和新增條件會保留在網址。舊分頁可重新整理後切換分類。
- 點截圖可放大整頁、切換手機和桌面。左右鍵只切換符合條件的案例，Esc 關閉。點名稱進入網站，也可以從卡片下方共 239 個捷徑進入內頁，再用瀏覽器回上一頁。每站有獨立 HTML 入口。
- 網站互動需要 JavaScript。截圖由 Chromium 實際擷取，[部分影像](THIRD_PARTY_NOTICES.md)由 AI 生成。資料、預訂、交易和表單皆為本機示範，請使用虛構資料。書店會嘗試在瀏覽器保存書架和頁碼。

### 伺服器監控

想同時看多台主機，可先開 Beacon，點「離線」或「警告」，再選一台查看讀值和事件。所有主機和取樣都在瀏覽器模擬，不會連線、下指令或送出通知。

| 網站 | 風格 | 可以試的操作 | 截圖 |
| --- | --- | --- | --- |
| [Beacon・多機監控牆](examples/beacon/index.html) | 深色多機牆 | 在三座機房的九台伺服器間檢視 CPU、RAM、磁碟和網路，直接追查異常與確認事件 | [桌面](examples/previews/beacon-desktop.webp) · [手機](examples/previews/beacon-mobile.webp) |
| [Hostline・主機對照表](examples/hostline/index.html) | 白底對照表 | 在主機清冊篩選環境、排序資源，將三台伺服器並排，逐時檢查回報狀況 | [桌面](examples/previews/hostline-desktop.webp) · [手機](examples/previews/hostline-mobile.webp) |
| [RACKBAY・機櫃巡檢](examples/rackbay/index.html) | 機櫃立面 | 按實體位置核對兩櫃十二台伺服器的溫度、風扇與用電量，記錄本班待辦 | [桌面](examples/previews/rackbay-desktop.webp) · [手機](examples/previews/rackbay-mobile.webp) |
| [Meshview・區域連線地圖](examples/meshview/index.html) | 跨區拓撲 | 從五個區域檢查十五台主機的在線比例、封包遺失與延遲，對照備援路徑 | [桌面](examples/previews/meshview-desktop.webp) · [手機](examples/previews/meshview-mobile.webp) |
| [greenbar・GPU 叢集終端](examples/greenbar/index.html) | GPU 終端 | 查看八台 GPU 伺服器的負載、VRAM 與等待量，演練暫停接單和重新分派 | [桌面](examples/previews/greenbar-desktop.webp) · [手機](examples/previews/greenbar-mobile.webp) |

### 登入頁面

五種入口都能操作成功與返回流程。請依畫面提供的示範資料試用，勿輸入真實密碼。沒有寄信、呼叫裝置驗證、連接企業身分服務或建立真實帳戶。

| 網站 | 風格 | 可以試的操作 | 截圖 |
| --- | --- | --- | --- |
| [Cove・旅人會員登入](examples/cove/index.html) | 海灣帳密 | 從旅宿會員的帳密登入頁顯示密碼、修正錯誤並開啟行程，也可演練重設 | [桌面](examples/previews/cove-desktop.webp) · [手機](examples/previews/cove-mobile.webp) |
| [Keyring・通行密鑰登入](examples/keyring/index.html) | 星環密鑰 | 體驗通行密鑰登入、取消與改用一次性備用碼，再鎖定個人空間 | [桌面](examples/previews/keyring-desktop.webp) · [手機](examples/previews/keyring-mobile.webp) |
| [Daypost・郵件驗證碼](examples/daypost/index.html) | 插畫驗證碼 | 領取信箱驗證碼，重發後嘗試舊碼，再用最新的一組登入 | [桌面](examples/previews/daypost-desktop.webp) · [手機](examples/previews/daypost-mobile.webp) |
| [Portico・企業單一登入](examples/portal/index.html) | 企業分步登入 | 尋找工作區，確認組織與企業身分，再檢查面向內部成員和協作夥伴的應用清單 | [桌面](examples/previews/portal-desktop.webp) · [手機](examples/previews/portal-mobile.webp) |
| [Hearth・家庭共讀登入](examples/hearth/index.html) | 玻璃面板 PIN | 從家庭成員頭像選擇讀者，按數字鍵盤輸入示範 PIN，開啟對應書架並鎖定 | [桌面](examples/previews/hearth-desktop.webp) · [手機](examples/previews/hearth-mobile.webp) |

### 其他八個系列

展開系列可直接看桌機與手機截圖。每組最前面五項是 1.10.0 新增的案例。

<details>
<summary>影音製作 · 9 個</summary>

| 網站 | 風格 | 可以試的操作 | 截圖 |
| --- | --- | --- | --- |
| [Chroma・逐鏡調色台](examples/chroma/index.html) | 逐鏡調色 | 為四個電影靜幀逐鏡調整色彩、收藏參數，滑動分割線比較前後效果 | [桌面](examples/previews/chroma-desktop.webp) · [手機](examples/previews/chroma-mobile.webp) |
| [Subtext・雙語字幕室](examples/subtext/index.html) | 雙語字幕 | 校對中英字幕、修正時碼重疊、設定預覽語言，下載 WebVTT | [桌面](examples/previews/subtext-desktop.webp) · [手機](examples/previews/subtext-mobile.webp) |
| [Aircut・播客文字剪輯](examples/aircut/index.html) | 播客文字剪輯 | 用逐字稿剪除訪談雜句、改變敘事順序，重計章節時碼並試讀 | [桌面](examples/previews/aircut-desktop.webp) · [手機](examples/previews/aircut-mobile.webp) |
| [LUMOS・舞台燈控台](examples/lumos/index.html) | 劇場燈控 | 操作六軌舞台光束、總亮度與全暗鍵，儲存並切換演出場景 | [桌面](examples/previews/lumos-desktop.webp) · [手機](examples/previews/lumos-mobile.webp) |
| [Renderbay・算圖佇列](examples/renderbay/index.html) | 算圖佇列 | 管理四個三維作品的影格進度、暫停與恢復分派，查看兩台工作站的負載 | [桌面](examples/previews/renderbay-desktop.webp) · [手機](examples/previews/renderbay-mobile.webp) |
| [Cuecast・現場導播台](examples/cuecast/index.html) | 雙屏導播 | 在雙監看視窗選擇機位、直切播出、修改節目字卡，再檢視單獨的輸出畫面 | [桌面](examples/previews/cuecast-desktop.webp) · [手機](examples/previews/cuecast-mobile.webp) |
| [Cutline・影片剪輯台](examples/cutline/index.html) | 多軌剪輯 | 在時間軸分割片段、調整字幕、變更順序，最後核對 SRT 字幕和 JSON 剪輯單 | [桌面](examples/previews/cutline-desktop.webp) · [手機](examples/previews/cutline-mobile.webp) |
| [Takebook・導演分鏡本](examples/takebook/index.html) | 手繪分鏡 | 調整分鏡秒數、勾選已拍鏡頭，篩出待拍清單，將進度與片長帶入通告單 | [桌面](examples/previews/takebook-desktop.webp) · [手機](examples/previews/takebook-mobile.webp) |
| [Mixroom・四軌混音台](examples/mixroom/index.html) | 硬體混音 | 獨聽鼓組、調整步進節奏和速度、保存混音快照，輸出雙聲道 WAV | [桌面](examples/previews/mixroom-desktop.webp) · [手機](examples/previews/mixroom-mobile.webp) |

Cuecast 用四張定格圖排練導播，按 `1` 到 `4` 預選，再點「CUT」播出。Cutline 內建四張定格圖，也能匯入瀏覽器可解碼、具有時長資訊且最長 10 分鐘的本機短片。移動播放頭按 `S` 分割，修改字幕後按「套用片段」。可下載 SRT 字幕和 JSON 剪輯單，未提供成片轉檔。Mixroom 使用合成聲音，按播放後才會出聲。

</details>

<details>
<summary>後台管理 · 9 個</summary>

| 網站 | 風格 | 可以試的操作 | 截圖 |
| --- | --- | --- | --- |
| [簽閱・費用審核台](examples/claims/index.html) | 紙本簽核 | 逐筆核對部門費用、預算和收據，核准或退回補件並撤銷 | [桌面](examples/previews/claims-desktop.webp) · [手機](examples/previews/claims-mobile.webp) |
| [街配・同城調度台](examples/dispatch/index.html) | 街區調度 | 從地圖或站點清單選擇貨件，檢查剩餘容量並產生依時段排列的出車表 | [桌面](examples/previews/dispatch-desktop.webp) · [手機](examples/previews/dispatch-mobile.webp) |
| [麥角・烘焙門市收銀](examples/counter/index.html) | 烘焙收銀 | 從商品圖加購麵包與紙袋，模擬收款、找零、查看收據與當班銷售 | [桌面](examples/previews/counter-desktop.webp) · [手機](examples/previews/counter-mobile.webp) |
| [Shiftbook・員工班表](examples/shiftbook/index.html) | 深色輪班 | 在六人七日班表調整早晚班和休假，核對個人工時及不足人力 | [桌面](examples/previews/shiftbook-desktop.webp) · [手機](examples/previews/shiftbook-mobile.webp) |
| [Remit・收款對帳](examples/remit/index.html) | 雙欄對帳 | 用一筆匯款配對同一客戶的多張應收單，檢查差額、撤銷及查看未配對項目 | [桌面](examples/previews/remit-desktop.webp) · [手機](examples/previews/remit-mobile.webp) |
| [Stockroom・山集庫存管理](examples/stockroom/index.html) | 倉儲後台 | 從低庫存清單進到分批驗收，區分實收和拒收，核對可用量、待收量並留下盤點紀錄 | [桌面](examples/previews/stockroom-desktop.webp) · [手機](examples/previews/stockroom-mobile.webp) |
| [Daymark・場地排程](examples/daymark/index.html) | 柔彩排程 | 在攝影棚週曆檢查時段衝突，儲存新預約，核對草稿並模擬發布整份班表 | [桌面](examples/previews/daymark-desktop.webp) · [手機](examples/previews/daymark-mobile.webp) |
| [Gatehouse・角色權限管理](examples/gatehouse/index.html) | 權限矩陣 | 調整內容角色的權限矩陣，核對受影響人數，套用後從成員視角與異動記錄複查 | [桌面](examples/previews/gatehouse-desktop.webp) · [手機](examples/previews/gatehouse-mobile.webp) |
| [Pulsegrid・服務監控](examples/pulsegrid/index.html) | 深色監控 | 切換 P95 延遲趨勢的時間範圍、檢查告警、選擇負責人，填寫摘要並結案 | [桌面](examples/previews/pulsegrid-desktop.webp) · [手機](examples/previews/pulsegrid-mobile.webp) |

後台操作使用分頁內的示範資料，重新整理即可重設。班表發布、角色授權和告警處理均為本機模擬。各案例的參考資料與設計取捨見[影音製作與後台管理研究](docs/research/06-production-admin.md)。

</details>

<details>
<summary>企業官網 · 9 個</summary>

| 網站 | 風格 | 可以試的操作 | 截圖 |
| --- | --- | --- | --- |
| [STRATA・層野營造](examples/strataworks/index.html) | 公共工程 | 瀏覽公共工程攝影、切換工程領域，依參考專案和進度整理合作摘要 | [桌面](examples/previews/strataworks-desktop.webp) · [手機](examples/previews/strataworks-mobile.webp) |
| [Lenslab・光學模組選型](examples/lenslab/index.html) | 精密光學 | 收合鏡片分層圖，從取像環境選擇虛構光學模組，整理樣品需求 | [桌面](examples/previews/lenslab-desktop.webp) · [手機](examples/previews/lenslab-mobile.webp) |
| [loopmill・再生材料樣板室](examples/loopmill/index.html) | 再生材料 | 在三款再生板材中切換近照，挑選樣品並整理可列印的樣盒 | [桌面](examples/previews/loopmill-desktop.webp) · [手機](examples/previews/loopmill-mobile.webp) |
| [ARC / SPAN・橋梁設計研究所](examples/arcspan/index.html) | 工程藍圖 | 切換橋梁立面圖註、探索三個局部視角，依現場導覽餘額製作參觀證 | [桌面](examples/previews/arcspan-desktop.webp) · [手機](examples/previews/arcspan-mobile.webp) |
| [Ember & Co.・餘燼咖啡供應](examples/roastery/index.html) | 烘焙供應 | 挑選咖啡配方，從門市杯數、營業天數與單杯用量換算每週整包需求 | [桌面](examples/previews/roastery-desktop.webp) · [手機](examples/previews/roastery-mobile.webp) |
| [Aerfield・沿風能源](examples/aerfield/index.html) | 海上風場 | 從能源場址帶入電源，依年用電量和目標比例試算、儲存及修改綠電提案 | [桌面](examples/previews/aerfield-desktop.webp) · [手機](examples/previews/aerfield-mobile.webp) |
| [Hushform・序作辦公艙](examples/hushform/index.html) | 工業型錄 | 按人數篩選辦公艙，比較容量與外徑，建立多款產品的列印詢價單 | [桌面](examples/previews/hushform-desktop.webp) · [手機](examples/previews/hushform-mobile.webp) |
| [Portlane・泊程物流](examples/portlane/index.html) | 海運調度 | 按起訖港和日期查船期，排列航程、暫存班次並查示範貨態 | [桌面](examples/previews/portlane-desktop.webp) · [手機](examples/previews/portlane-mobile.webp) |
| [Margin・餘白策略](examples/margin/index.html) | 顧問誌 | 依產業閱讀顧問案例，帶入服務主題和人數，安排或調整工作坊議程 | [桌面](examples/previews/margin-desktop.webp) · [手機](examples/previews/margin-mobile.webp) |

</details>

<details>
<summary>SaaS · 9 個</summary>

| 網站 | 風格 | 可以試的操作 | 截圖 |
| --- | --- | --- | --- |
| [Dealroom・銷售漏斗](examples/dealroom/index.html) | 珊瑚漏斗 | 從銷售漏斗選取商機，更新客戶階段和備註，確認季度加權預測 | [桌面](examples/previews/dealroom-desktop.webp) · [手機](examples/previews/dealroom-mobile.webp) |
| [Slotty・跨時區會議](examples/slotty/index.html) | 天空時鐘 | 從台北時間同步檢視東京與倫敦日期，建立半小時的本機會議，再取消釋出時段 | [桌面](examples/previews/slotty-desktop.webp) · [手機](examples/previews/slotty-mobile.webp) |
| [Ledgerly・訂閱營收分析](examples/ledgerly/index.html) | 薄荷營收 | 從月收入圖走到方案和單月增減明細，比較兩種訂閱的帳戶數 | [桌面](examples/previews/ledgerly-desktop.webp) · [手機](examples/previews/ledgerly-mobile.webp) |
| [Babelly・介面翻譯平台](examples/polyglot/index.html) | 語言泡泡 | 切換產品語系，修改介面字串並檢查變數，代入示範資料核對 JSON | [桌面](examples/previews/polyglot-desktop.webp) · [手機](examples/previews/polyglot-mobile.webp) |
| [Flowkit・節點流程編輯器](examples/flowkit/index.html) | 節點流程 | 用節點圖編輯請購分流條件，輸入金額試跑，保留當下的規則版本與路徑 | [桌面](examples/previews/flowkit-desktop.webp) · [手機](examples/previews/flowkit-mobile.webp) |
| [Relay・專案協作](examples/relay/index.html) | 協作看板 | 從產品首頁進入專案工作區，新增任務、指派負責人、切換看板與清單並檢視活動 | [桌面](examples/previews/relay-desktop.webp) · [手機](examples/previews/relay-mobile.webp) |
| [Signal・產品分析](examples/signal/index.html) | 深色數據 | 按裝置與期間檢視用戶趨勢，切換漏斗比較基準，收藏可以重開的報表 | [桌面](examples/previews/signal-desktop.webp) · [手機](examples/previews/signal-mobile.webp) |
| [Sunday・共享客服信箱](examples/sunday/index.html) | 插畫客服 | 從共享信箱指派來信，分別保留回覆與內部便條，套用範本再結案、重開 | [桌面](examples/previews/sunday-desktop.webp) · [手機](examples/previews/sunday-mobile.webp) |
| [Foldform・表單工房](examples/foldform/index.html) | 撞色表單 | 挑選問卷範本、自訂問題與配色，試填條件追問，再分版統計回覆 | [桌面](examples/previews/foldform-desktop.webp) · [手機](examples/previews/foldform-mobile.webp) |

</details>

<details>
<summary>生活風格 · 9 個</summary>

| 網站 | 風格 | 可以試的操作 | 截圖 |
| --- | --- | --- | --- |
| [日茶所・四時茶帖](examples/tea-day/index.html) | 節氣茶帖 | 以台灣山茶品牌導覽節氣茶單，依茶種與沖次計時並寫下試飲記錄 | [桌面](examples/previews/tea-day-desktop.webp) · [手機](examples/previews/tea-day-mobile.webp) |
| [stillwood・弧木家居](examples/stillwood/index.html) | 北歐選品 | 在弧背椅型錄切換木色示意圖，量桌腳間距並彙整不同張數和價格 | [桌面](examples/previews/stillwood-desktop.webp) · [手機](examples/previews/stillwood-mobile.webp) |
| [土曜日・捏陶俱樂部](examples/clayroom/index.html) | 陶藝手作 | 在手捏陶教室配器型和釉色，依人數過濾課程，製作或取消陶票 | [桌面](examples/previews/clayroom-desktop.webp) · [手機](examples/previews/clayroom-mobile.webp) |
| [PEDAL・週日自由車隊](examples/pedal/index.html) | 公路車隊 | 挑單車路線、查剖面海拔、依時速和休息估抵達時間，再勾選騎乘卡 | [桌面](examples/previews/pedal-desktop.webp) · [手機](examples/previews/pedal-mobile.webp) |
| [Sonata・弦樂之夜](examples/sonata/index.html) | 弦樂夜曲 | 用音樂季海報瀏覽節目單、切換場次，從音樂廳座位圖預選兩席並核對票價 | [桌面](examples/previews/sonata-desktop.webp) · [手機](examples/previews/sonata-mobile.webp) |
| [Tavola・大桌義式小館](examples/tavola/index.html) | 義式餐桌 | 挑選餐點、估算餐費，依人數檢查剩餘座位，核對或修改訂位 | [桌面](examples/previews/tavola-desktop.webp) · [手機](examples/previews/tavola-mobile.webp) |
| [野岸・步道計畫](examples/wild-coast/index.html) | 戶外紀實 | 篩選虛構步道、查看高度圖、編排行程並核對行李 | [桌面](examples/previews/wild-coast-desktop.webp) · [手機](examples/previews/wild-coast-mobile.webp) |
| [FORMA・方序建築](examples/forma/index.html) | 建築編輯 | 按空間類別找建築作品，帶入參考設計，再列印洽談需求單 | [桌面](examples/previews/forma-desktop.webp) · [手機](examples/previews/forma-mobile.webp) |
| [紙上島・海邊書店](examples/paper-isle/index.html) | 紙本拼貼 | 搜尋書名、翻頁試讀，收藏後從書架接續閱讀，也能報名共讀 | [桌面](examples/previews/paper-isle-desktop.webp) · [手機](examples/previews/paper-isle-mobile.webp) |

</details>

<details>
<summary>影像主視覺 · 8 個</summary>

| 網站 | 風格 | 可以試的操作 | 截圖 |
| --- | --- | --- | --- |
| [brine・潮汐浪校](examples/brine/index.html) | 海浪光影 | 衝浪學校以浪管攝影引導選日期、看潮位曲線，搭配教練課和出發清單 | [桌面](examples/previews/brine-desktop.webp) · [手機](examples/previews/brine-mobile.webp) |
| [Nótt・極夜攝影營](examples/aurora/index.html) | 極夜星空 | 從極光攝影營選一個夜晚，調整模擬曝光，將多組感光度和快門設定留在取景簿 | [桌面](examples/previews/aurora-desktop.webp) · [手機](examples/previews/aurora-mobile.webp) |
| [Miette・花信香水](examples/parfum/index.html) | 香氛靜物 | 透過香水靜物、三段香調與緞帶配色，組出可列印的個人禮物卡 | [桌面](examples/previews/parfum-desktop.webp) · [手機](examples/previews/parfum-mobile.webp) |
| [DRIFT・城市跑鞋](examples/drift/index.html) | 飛速跑鞋 | 以跑鞋大圖的標記探索結構，透過腳長和楦寬找鞋碼並加入試穿清單 | [桌面](examples/previews/drift-desktop.webp) · [手機](examples/previews/drift-mobile.webp) |
| [Orbital・環耳聲學](examples/orbital/index.html) | 鈦金聲學 | 從耳罩式耳機形象頁試聽三層合成音，自訂低中高頻的音量比例，儲存與套用音色 | [桌面](examples/previews/orbital-desktop.webp) · [手機](examples/previews/orbital-mobile.webp) |
| [霧棲山居・森林旅宿](examples/mist-lodge/index.html) | 山林攝影 | 比較客房、確認連住空房，遇到客滿時換日期，保留人數、餐食和接駁 | [桌面](examples/previews/mist-lodge-desktop.webp) · [手機](examples/previews/mist-lodge-mobile.webp) |
| [SUNZIP・甜橙商店](examples/sunzip/index.html) | 普普撞色 | 挑規格、換算調飲、混搭購物袋，依箱數和配送方式試算運費並模擬結帳 | [桌面](examples/previews/sunzip-desktop.webp) · [手機](examples/previews/sunzip-mobile.webp) |
| [Nightwave・深夜試聽室](examples/night-wave/index.html) | 霓虹光影 | 試聽合成短曲、拖移進度、調整音量、收藏和排序播放佇列 | [桌面](examples/previews/night-wave-desktop.webp) · [手機](examples/previews/night-wave-mobile.webp) |

霧棲山居可選客房、查空房、安排早餐接駁和散步。SUNZIP 可調整飲料配方、混搭包裝、試算運費及模擬結帳。Nightwave 提供三段本機合成的短曲、收藏和佇列排序。另有[插畫、服務網站與工作介面](#範例與設計規則)。

</details>

<details>
<summary>插畫與海報 · 9 個</summary>

| 網站 | 風格 | 可以試的操作 | 截圖 |
| --- | --- | --- | --- |
| [風來啦・草地風箏節](examples/kite/index.html) | 風箏慶典 | 逛風箏節節目表，處理時間重疊，再從自選行程查看活動場地 | [桌面](examples/previews/kite-desktop.webp) · [手機](examples/previews/kite-mobile.webp) |
| [小港漫遊・夏日集章散步](examples/parade/index.html) | 港町手帖 | 沿海港小鎮漫遊三個插畫地點，讀短篇、蓋紀念章並解鎖來信 | [桌面](examples/previews/parade-desktop.webp) · [手機](examples/previews/parade-mobile.webp) |
| [音檢中・地下音樂夜](examples/soundcheck/index.html) | 地下音樂 | 從音樂海報依曲風追蹤樂團，用模擬舞台時鐘查演出與換場，整理個人夜場清單 | [桌面](examples/previews/soundcheck-desktop.webp) · [手機](examples/previews/soundcheck-mobile.webp) |
| [種子會・交換植物圖譜](examples/sprout/index.html) | 植物銅版 | 透過植物圖鑑篩選花卉與香草，選擇三包以內的種子，產生可列印交換存根 | [桌面](examples/previews/sprout-desktop.webp) · [手機](examples/previews/sprout-mobile.webp) |
| [Moonmail・月球郵便局](examples/moonmail/index.html) | 太空郵便 | 在月球郵便局混搭主題和套色、收藏設計，將選中的郵票下載為獨立 SVG | [桌面](examples/previews/moonmail-desktop.webp) · [手機](examples/previews/moonmail-mobile.webp) |
| [海岸美術館・潮間帶](examples/exhibition/index.html) | 幾何海報 | 瀏覽展間作品、選票與場次，返回修改，將觀展清單和模擬票券放在一起 | [桌面](examples/previews/exhibition-desktop.webp) · [手機](examples/previews/exhibition-mobile.webp) |
| [島的側影・作品集](examples/folio/index.html) | 復古版畫 | 放大三幅版畫，閱讀創作過程與故事，選定尺寸後整理並列印委託單 | [桌面](examples/previews/folio-desktop.webp) · [手機](examples/previews/folio-mobile.webp) |
| [小暑花房・花藝服務](examples/studio/index.html) | 植物插畫 | 查看花作、按週數或桌數試算，將方案帶進詢問表單並修正內容 | [桌面](examples/previews/studio-desktop.webp) · [手機](examples/previews/studio-mobile.webp) |
| [日常土器・器物商店](examples/market-cart/index.html) | 暖色器物 | 從單件器物或早餐組合選購，調整數量與取貨方式，核對運費與庫存 | [桌面](examples/previews/market-cart-desktop.webp) · [手機](examples/previews/market-cart-mobile.webp) |

</details>

<details>
<summary>工作介面 · 9 個</summary>

| 網站 | 風格 | 可以試的操作 | 截圖 |
| --- | --- | --- | --- |
| [Sticky・靈感牆](examples/noteboard/index.html) | 共創便條 | 在三區便利貼牆新增和編輯想法，搜尋文字，進行三票點選並按結果排序 | [桌面](examples/previews/noteboard-desktop.webp) · [手機](examples/previews/noteboard-mobile.webp) |
| [Diffdesk・雙欄校稿](examples/diffdesk/index.html) | 並排校稿 | 並排比對專欄兩版文字，逐段接受或保留、留下校稿註記、讀整合稿和復原決定 | [桌面](examples/previews/diffdesk-desktop.webp) · [手機](examples/previews/diffdesk-mobile.webp) |
| [Mellow・一週習慣手帳](examples/habitbox/index.html) | 柔彩打卡 | 切換日期記錄習慣，到週曆補登，自訂每週目標天數並查看各天進度 | [桌面](examples/previews/habitbox-desktop.webp) · [手機](examples/previews/habitbox-mobile.webp) |
| [Pathways・城市路線編排](examples/cartograph/index.html) | 街區地圖 | 在城市地圖選取停靠點、篩選地點庫、重排走訪次序並按出發時間產生行程表 | [桌面](examples/previews/cartograph-desktop.webp) · [手機](examples/previews/cartograph-mobile.webp) |
| [Letterly・信件分流工作台](examples/inbox/index.html) | 紫藤信箱 | 在三欄信箱中搜尋與加星、按主旨試套標籤規則，為不同來信撰寫獨立回覆草稿 | [桌面](examples/previews/inbox-desktop.webp) · [手機](examples/previews/inbox-mobile.webp) |
| [分格・素材庫](examples/file-desk/index.html) | 深色多欄 | 從兩個資料夾搜尋與預覽素材，標記星號，跨資料夾批次移除後逐筆或整批還原 | [桌面](examples/previews/file-desk-desktop.webp) · [手機](examples/previews/file-desk-mobile.webp) |
| [流光筆記・整理助手](examples/assistant/index.html) | 柔和留白 | 從活動筆記帶入提問，停止或重送示範回覆，查閱來源、保存整理並追蹤待辦 | [桌面](examples/previews/assistant-desktop.webp) · [手機](examples/previews/assistant-mobile.webp) |
| [潮汐商行・訂單管理](examples/filters/index.html) | 密集表格 | 查詢訂單、重試失敗的搜尋並在明細調整出貨，核對各店進度和異動紀錄 | [桌面](examples/previews/filters-desktop.webp) · [手機](examples/previews/filters-mobile.webp) |
| [輕舟・團隊管理](examples/team-setup/index.html) | 分步導覽 | 邀請夥伴加入工作區，核對身分限制、調整成員角色並回查活動紀錄 | [桌面](examples/previews/team-setup-desktop.webp) · [手機](examples/previews/team-setup-mobile.webp) |

</details>

## 快速開始

只想使用 Skill 時，解壓縮 `DesignWeave-1.122.2-skill.zip`，將整個 `designweave` 資料夾放入目標專案的 `.agents/skills/`。確認入口是 `.agents/skills/designweave/SKILL.md`，不要覆蓋既有同名目錄。手動副本需自行備份和移除。

重新載入宿主或開新對話後，選用下方範例。專案有多個網站時，可在全自動優化或全自動重構的原句最後加空格和相對子目錄，例如 `./frontend`。文字指令不需要 npm，實際操作能力依宿主工具和權限而定。

使用能寫入專案檔案的程式助手時，只裝 Skill 就能開始做前端。請明確要求「**直接實作可操作的網頁**」，並說明要能完成哪些操作。完整案例包可選裝。想讓助手查詢案例或推薦配色時，請在需求中明說。

| 用途 | 請求範例 |
| --- | --- |
| 找設計 | `$designweave 請用案例庫比較多台伺服器的監控介面，特別檢查手機怎麼辨認離線和超載。` |
| 建立 | `$designweave 設計展覽預約頁，讓訪客選場、選票、返回修改及確認模擬預約。` |
| [保留風格優化](#保留風格優化既有網站) | `使用 DesignWeave 全自動優化網站` |
| 全自動重構 | `使用 DesignWeave 全自動重構網站` |
| 重構 | `$designweave 幫我比較三種監控台手機版面，保留告警確認和桌面圖表。只在副本製作提案。` |
| 修復 | `$designweave 修正手機版操作列溢出，保留桌面與其他頁面的匯出行為。` |
| 審查 | `$designweave 只審查結帳流程的鍵盤可用性，列出位置和依據，不改檔案。` |
| 設計整理 | `$designweave 核對操作列的共用規則與頁面例外，先給我 DESIGN.md 差異預覽。` |

## 用原始碼包管理安裝

若需要升級和回退，選用 `DesignWeave-1.122.2-source.zip` 或這份儲存庫。從來源根目錄執行命令，將範例路徑換成現有專案根目錄。安裝工具使用 Node.js 22 以上，無需另裝套件。

```sh
node tools/install.mjs install "../my-project"
node tools/install.mjs status "../my-project"
```

安裝前會檢查技能來源清單及雜湊。請選用可信的來源，核對下載檔和 `SHA256SUMS.txt`。清單用於檢查完整性，未提供發布者數位簽章。

| 後續操作 | 行為 |
| --- | --- |
| `node tools/install.mjs upgrade "../my-project"` | 從較新版本的來源執行，保留上一版 |
| `node tools/install.mjs rollback "../my-project"` | 回到上一版，使用一次後清除回退資料 |
| `node tools/install.mjs remove "../my-project"` | 移除管理工具安裝的 Skill 及備份，保留專案文件和驗收資料 |

工具在專案的 `.agents/` 內暫存與替換檔案。勿同時修改安裝目錄，並保留其中的 `.designweave.json`。升級後請用這一版安裝工具管理。若上版內容使紀錄超過單檔上限，安裝工具會在同一檔案壓縮備份。較舊的安裝工具無法讀取此格式。手動副本、修改過的檔案、額外內容、連結或損壞的安裝紀錄會中止操作。

## 選用工具與範例

### 查詢配色

配色工具為選用功能，沒有自動變更專案的權限。從儲存庫根目錄可直接執行下列命令。安裝後請將技能路徑換成目標專案的安裝位置。

```sh
node skills/designweave/scripts/colors.mjs "深海薄荷 監控"
node skills/designweave/scripts/colors.mjs "#1C5144"
```

[完整查詢、品牌鎖定和匯出合約](skills/designweave/references/colors.md)支援按角色查詢，另可指定驗收範圍。網站只有在指定案例版本、狀態、配色、模式與尺寸都有相符證據時才會通過 `verifiedOnly` 篩選。抽驗及純色結果不能推論所有畫面或外部網站的可讀性。

### 查詢設計建議

在來源根目錄試用 `node skills/designweave/scripts/search.mjs "售罄票券顏色太淡"`。安裝後從目標專案執行時，把 `skills/designweave` 換成 `.agents/skills/designweave`。文字上限 160 字，離線回傳最多三筆建議、來源及限制。若專案已有明確規則，優先遵守該規則。傳入 `--project-rule` 可跳過建議。

### 離線找設計案例

案例功能採明確選用。可向助手說「用 DesignWeave 的案例庫比較手機選場，說明打算參考的狀態和如何驗證」。沒有完整包時，Skill 會使用內建的 81 案索引。

```sh
node skills/designweave/scripts/cases.mjs "手機版陶藝工作坊報名，按地點篩選，查詢失敗可重試，選場時辨識額滿，核對材料費，返回保留選擇，淺色"
```

輸出為本機 JSON。上例依序選用展覽預約的場次、購物袋的費用明細與訂單篩選的重試。每案提供採用限制、命中理由和可追查的狀態。裝置、動作與排除條件可用 [JSON 格式](skills/designweave/references/cases.md) 指定。工具唯讀，不需要第三方相依套件。只有摘要時不能當成看過原作。

**伺服器與登入**　試試「管理好幾台 server，查看 server 的狀況」、「伺服器比較」、「機櫃巡檢」、「跨區延遲」、「GPU 監控」、「登入頁面」、「通行密鑰」、「OTP 登入」、「SSO 登入」或「PIN 登入」。[風格圖鑑](examples/index.html)可看整組，Skill 會依任務選案。

**影音製作與後台管理**　可查「導演台切換鏡位」、「影片剪輯與匯出字幕」、「分鏡表與通告單」、「混音台匯出音訊」、「庫存管理與到貨驗收」、「場地排程與時段衝突」、「角色權限與稽核記錄」或「監控儀表板與告警認領」。單看分類請用風格圖鑑，查詢工具需要辨識到具體任務。

**企業與 SaaS 查詢範例**　試試「辦公艙規格比較與詢價單」、「海運查船期與貨態追蹤」、「SaaS 專案看板與指派任務」或「共享信箱分派信件與內部便條」。可從[設計參考](docs/research/05-business-sites.md)查閱各案的任務由來。

**圖片案例的查詢範例**　可試 `node skills/designweave/scripts/cases.mjs "手機旅宿查詢空房，客滿改查日期"`、`"氣泡飲商品頁切換規格，加入購物袋"` 或 `"音樂播放器切換曲目，調整播放進度"`。也能查「餐廳訂位剩餘座位」、「步道篩選與裝備清單」、「建築作品集篩選作品、洽談專案」或「書店搜尋書名與收藏頁碼」。純看風格時，直接開[圖鑑](examples/index.html)。

**本版檢索**　用案例庫 1.8.5 重跑[固定題組](benchmarks/README.md)，第一名命中 23/24，前三名命中 24/24，正確略過 12/12。混合語言的陶藝課題目會先找到新加入的土曜日，原標註中的展覽和購物車排在後面。

**採用範圍**　目錄 1.1.0 的[本機比較](docs/planning/cases/roadmap.html#results)中，原流程、只讀摘要、完整案例分別通過 20、21、20 次，各組 24 次。未達預設啟用門檻。這是固定元件與單一模型的結果。使用者可按需啟用案例，原有設計、建議、修復和審查流程不依賴圖庫。

### 瀏覽和安裝完整案例包

完整解壓 `DesignWeave-cases-1.8.5.zip` 後開啟 `index.html`。包含相同的 81 站、391 個狀態說明與 782 張核准截圖。可以篩選、比較兩到三個網站、檢視雙尺寸狀態和程式片段，再依「重現方式」操作。停用 JavaScript 仍可閱讀詳頁和圖片。

要讓助手讀取完整案例，從**可信任且配對的原始碼包**執行下列命令。案例包工具使用 Python 3.10 以上標準函式庫。將範例路徑換成現有專案及 ZIP 位置。

```sh
python tools/cases.py preview "../my-project" "dist/DesignWeave-cases-1.8.5.zip"
python tools/cases.py install "../my-project" "dist/DesignWeave-cases-1.8.5.zip"
python tools/cases.py status "../my-project"
node skills/designweave/scripts/cases.mjs --project "../my-project" --state filters/retry "手機訂單篩選與重試"
```

`preview` 唯讀。安裝在目標的 `.designweave/cases/`，獨立於 Skill。先看預覽中的版本與摘要，確認來源及 `.sha256`。工具比對發行清單，沒有發布者數位簽章。手動解開的網頁不由管理工具接管。`status` 顯示與**目前執行工具的來源索引**是否相符，實際讀取仍依助手使用的 Skill 版本校驗。

| 動作 | 用法 |
| --- | --- |
| 使用新版來源升級 | `python tools/cases.py upgrade "../my-project" "新版案例包.zip"` |
| 與前一版互換 | `python tools/cases.py rollback "../my-project"` |
| 只移除未修改的受管案例 | `python tools/cases.py remove "../my-project"` |

升級中斷時先檢查狀態，勿自行覆蓋已修改或被鎖定的目錄。撤回資訊需隨可信來源更新，舊離線副本無法自動得知撤回。錯版或缺包仍可使用完整性檢查通過的摘要。未提供 `--project` 時不會查找專案的案例包。

### 重跑前端驗收

先依下方開發步驟準備 Playwright 及 Chromium，從來源根目錄執行下列命令。範例已是正常版本，可直接重跑。實際修復時，在兩次量測之間修改目標程式。每次使用新的證據目錄。

```sh
node skills/designweave/scripts/check.mjs capture examples/ledger/check.json .artifacts/before
node skills/designweave/scripts/check.mjs verify examples/ledger/check.json .artifacts/after .artifacts/before
```

[瀏覽器檢查說明](skills/designweave/references/browser.md)包含 JSON 格式、斷言、保護範圍和網路限制。可指定本機靜態檔案或隔離的本機測試站。工具只做量測，修改程式與是否繼續修復由使用 Skill 的 Agent 按證據決定。證據目錄含截圖，不要上傳私人資料。

### 範例與設計規則

[潮間帶](examples/exhibition/index.html)可將展間作品加入觀展清單，預約完成後併入票券頁。[潮汐商行](examples/filters/index.html)支援深色模式、訂單篩選、出貨與門市報表。在後台網址加上 `?original` 可對照舊流程，`?failure` 會模擬一次失敗。另可從[日常土器](examples/market-cart/index.html)逛商品、選早餐兩件組，驗證數量、庫存限制、取貨方式、核對與返回。所有資料均為本機示例。

| 其他原創案例 | 可試的操作 |
| --- | --- |
| [島的側影](examples/folio/index.html) | 鍵盤讀作品故事、關閉回到縮圖、選尺寸和整理委託單、[缺圖示範](examples/folio/index.html?missing=1) |
| [小暑花房](examples/studio/index.html) | 從花作試算費用、帶入方案、補填錯誤欄位 |
| [輕舟](examples/team-setup/index.html) | 切換唯讀、保留角色、接受或撤回邀請、檢視活動紀錄 |
| [流光筆記](examples/assistant/index.html) | 停止模擬串流、保留草稿、重送、查來源、保存回覆與追蹤待辦 |
| [分格](examples/file-desk/index.html) | 搜尋預覽、加星號、跨資料夾多選、批次移除、逐筆還原與復原 |

每案都有自己的 `check.json`，共用 `examples/site.css` 和 `examples/site.js`，請保留上層目錄。以下三份可直接試跑。

```sh
node skills/designweave/scripts/check.mjs verify examples/exhibition/check.json .artifacts/booking
node skills/designweave/scripts/check.mjs verify examples/filters/check.json .artifacts/filters
node skills/designweave/scripts/check.mjs verify examples/market-cart/check.json .artifacts/cart
```

用 [DESIGN.md 指南](skills/designweave/references/memory.md)的 JSON 範例，把已核准的規則存成 `rule.json`。執行 `node skills/designweave/scripts/design.mjs DESIGN.md rule.json` 預覽。確認範圍後才附加 `--apply 預覽識別碼`。更新含 YAML 檔首的文件需要專案提供 yaml 2.x。手動改過的受管區塊、預覽後的來源變更與不支援的 YAML 會中止寫入。

## 支援範圍與權限

- Windows 的 Codex CLI 0.179.0-alpha.5.1 在本機固定回應測試中，明確指定 `$designweave` 時，首次請求含完整 Skill 正文的比例為 15/15，未指定時為 0/15。這一組新增自動 Spec 和保留風格優化，和 0.178.0-alpha.5 的 13/13、0/13 分開計算。這項檢查只觀察第一次請求。Chromium 另驗證 HTML、CSS、JavaScript 範例和兩個 React 19.3.1 測試案例。
- 只在可信任的專案中執行工具。檢查腳本會載入目標專案提供的套件及頁面程式，並在指定新目錄寫入報告與截圖。使用隔離資料和模擬動作。請勿提交憑證、私人頁面或未去識別化的紀錄。
- 驗收限於指定案例。沒有瀏覽器或缺少必要資料時應列為未驗證。缺少必要的樣式、圖片、腳本或字型時，報告會列出未載入的種類。自動化結果不能代表所有裝置、輔助科技或真人偏好。詳見[實測、預試與重跑指南](benchmarks/README.md)。

## 開發與驗證

用 `npm run demo:auto` 試跑靜態站，或用 `npm run demo:auto -- all` 跑三個獨立安裝的範例。三站跑完會列出離線對照頁路徑，可切換原版與三個初案或套用成果、手機與桌機、操作前後。`npm run test:auto-faults` 會檢驗中斷及還原。這些命令只對臨時合成網站執行。React 案例需要 `benchmarks/react` 的獨立相依套件。

在專案根目錄使用 Node.js 22 以上及 npm。本機已測 Windows 10、Node.js 24、Playwright 1.64.1。首次取得依賴和 Chromium 需要網路或已有快取。

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm test
```

`npm run calibrate` 單獨執行案例 A。開啟[訂單頁](examples/ledger/orders.html)或[客戶頁](examples/ledger/customers.html)可操作正常版。所有匯出只發出本機模擬事件。

評分工具逐次載入獨立頁面，測試兩頁、三種尺寸及滑鼠與鍵盤。比較按鈕初始位置、焦點、匯出次數、CSV 選取內容，以及客戶頁和桌面版的畫面與位置。每次在相同瀏覽器由只讀正常範例產生對照，不用候選版本更新基準。詳細報告和圖片寫入 `.artifacts/`，不進 Git。沒有瀏覽器時不會判定成功。

- `npm run check:host` 另需 Codex CLI。它在隔離專案使用本機固定回應，不需要登入或付費模型。用安裝後的工具核對模式分流、離線查詢、規格書和 12 組靜態頁操作，再驗證移除。
- 可選用 `npm --prefix benchmarks/react ci --ignore-scripts` 後執行 `npm run check:host -- --react`，測試 React 19.3.1 報表元件和分開建置的 JSX 改版，並注入舊回應、重複事件和唯讀介面錯誤。其他框架和宿主、實體裝置與螢幕閱讀器不在此項驗收內。
- `npm run bench:search` 可離線重跑檢索。另以本機模型執行 `npm run bench:advice` 可重跑票券對比實驗。

### 重建配色圖鑑

開發或重新打包需 Node.js 22 以上、Python 3.10 以上與 [Python 相依套件](tools/requirements.txt)。照前段準備 Playwright 後執行以下命令。只想從來源開啟圖鑑，完成前四行即可。

```sh
python -m pip install -r tools/requirements.txt
npm run colors:baseline
npm run check:colors
npm run colors:preview
npm run test:colors
npm run test:color-special
npm run test:color-interactions
npm run test:site-navigation
npm run test:site-content
npm run test:site-flows
npm run bench:colors -- dev
npm run bench:colors -- holdout
npm run colors:inventory
npm run colors:matrix
npm run colors:captures
npm run test:color-faults
npm run check:site-report
npm run check:site-release
```

瀏覽器開啟 `dist/colors/index.html`。離線檢查解壓後的成品時，可設 `DW_COLORS` 為其根目錄，再執行 `test:colors`、`test:color-special` 和 `test:color-interactions`。正式交付檢查先取消這項設定，使用本機建置。以 `npm run colors:matrix -- --fresh` 略過快取。不同環境或瀏覽器須另行審查[實測結果](benchmarks/results/site-colors.json)。保留 [1.18.0 抽驗](benchmarks/results/colors-c6.json)供對照。

執行 `colors:captures` 後，依終端機顯示的目錄開啟 `.artifacts/colors/sites/<runtime>/screens/index.html`。輸入網站名稱、代號或操作狀態，再選桌機或手機。648 張截圖以「深海薄荷」示範每站一個狀態的原色、亮色、深色與還原。全套配色另以實際樣式和操作檢查驗證。`test:site-content` 在兩種尺寸比對 110 組作品取樣，包含剪輯台的主畫面與半透明縮圖。原始截圖只留在本機。

執行 `npm run colors:inventory`，可在兩種尺寸檢查原作是否仍與[頁面與狀態基線](benchmarks/fixtures/site-colors.json)一致。

### 維護原創案例

案例描述位於 `library/cases/`，實作與驗收計畫在 `examples/`。檢查案例需要 Python 3.10 以上、[開發相依套件](tools/requirements.txt)與前述 Playwright 環境。安裝 Skill 無需這些套件。

```sh
python -m pip install -r tools/requirements.txt
python tools/library.py check
npm run test:library
npm run check:catalog
npm run check:previews
npm run bench:cases
npm run bench:design
python tools/library.py capture .artifacts/review-01 --sites
python tools/library.py verify .artifacts/review-01 --sites
```

`npm run bench:design` 僅重算已存的比較結果。使用本機模型重新抽樣和產生比較頁，請參考[試驗說明](benchmarks/README.md)。

每次擷取使用新目錄。核對瀏覽器、字型、授權與來源變動。若要修改版面參考資料，另以不帶 `--sites` 的審核流程和 `--ids` 限定範圍。網站內容變動時先在 `library/extended/sites.json` 提升受影響的版本，以 `python tools/extended.py --catalog` 重建 `examples/site.js`，重新擷取全站。檢視畫面後執行 `python tools/library.py approve .artifacts/review-01 --sites --reviewer 名稱`，最後驗證擷取紀錄。

**預覽圖** 經核准後，執行 `python tools/previews.py build .artifacts/review-01 --replace-reviewed`，透過 FFmpeg 和 libwebp 更新首頁 WebP。用 `npm run check:previews` 核對。站內操作圖另依[維護流程](AGENTS.md)審核。

### 重建案例總覽

從原始碼執行 `npm run build:gallery`，再以 `npm run check:gallery` 比對 `dist/` 內的整合 ZIP 與 SHA-256。需要 Node.js 22 以上和 Python 3.10 以上。用 `npm run test:collection` 執行瀏覽器測試。設定 `DESIGNWEAVE_COLLECTION` 可指定解壓後的根目錄，`DESIGNWEAVE_GALLERY_ALL=1` 加測所有網站、旗艦情境及規格書章節入口。

專案升版、修改已核准目錄或規格來源後執行 `npm run gallery:refresh`，檢查 `gallery/data.js` 和 `gallery/specs/` 的差異及不再引用的資產，再更新發布清單。從原始碼開啟或閱讀離線包不需這個步驟。

[產品驗收說明](benchmarks/products/README.md)分列 516 次旅程、86 個錯值對照及 420 次舊操作。`node benchmarks/products/acceptance.mjs` 檢查已保存的證據。要重新操作網站，請依說明執行瀏覽器測試。

### 重建壓縮包

打包另需 Python 3.10 以上的標準函式庫。解壓完整原始碼包，在乾淨目錄依上方步驟安裝及測試，再執行以下命令。

```sh
npm run test:release
npm run build
python tools/release.py --verify
```

`dist/` 會產生 Skill、輕量網站集、原始碼三個 ZIP 及 `SHA256SUMS.txt`。用同一份來源重建後可直接比較兩份校驗檔。Windows 亦可用 `Get-FileHash -Algorithm SHA256 -Path .\dist\*.zip` 檢查。

`build:extended` 是相容指令，產生同一份 `DesignWeave-1.122.2-gallery.zip`。舊的任務網址會導向對應網站的站內操作。

```sh
npm run check:extended
npm run build:extended
npm run check:extended-pack
npm run test:extended-pack
npm run test:extended-offline
npm run audit:extended -- --all-colors
```

離線測試在每站首頁修改設定，進入任務核對選擇，再回首頁確認保留值，並在桌機和手機重播完整流程。畫面檢查涵蓋六種寬度、列印、鍵盤樣本、配色角色與草稿保留。另用配色矩陣核對已列入規格的頁面與狀態組合。

若安裝環境只需要五個多任務產品，標準建置後可另外產生較小的作品包並驗證。這五個網站也收錄在完整圖鑑中。點「案例總覽」會回到原本的網站卡片，單獨使用五站包時則回到包內列表。

```sh
npm run build:flagships
npm run check:flagships
npm run check:flagship-delivery
npm run test:flagship-rebuild
```

將 `dist/DesignWeave-1.122.2-flagships.zip` 解壓到新目錄，例如 `demo/`。`library/flagships/` 是完整圖鑑保留的路徑。向可信來源查對 `.zip.sha256`。從原始碼根目錄執行 `node skills/designweave/scripts/flagships.mjs --verify-gallery "../flagships"`，把最後一項換成實際解出的目錄，通過後開啟 `flagships/index.html`。搬移時保留整個資料夾。即使退版也不要再用已撤回的包。若要重跑窄版、桌機和焦點遮擋檢查，執行 `npm run test:flagship-focus -- "../flagships"`。[交付檢查](benchmarks/flagships/README.md)核對既有證據，若在該指令後加 `-- --require-publication`，便要求對本版以新封存的試題完成獨立驗收，目前會以狀態碼 2 擋下。

另可用 `npm run build:specs` 和 `npm run check:specs` 產生並核對 `dist/DesignWeave-1.122.2-specs.zip` 與獨立的 `.zip.sha256`。打包使用 Node.js、Python 與已檢查的 32 張預覽。完整解壓後，直接開啟 `index.html` 即可閱讀，不需伺服器、瀏覽器驅動程式或安裝 Skill。

另選配色圖鑑時，先準備[配色相依套件](#重建配色圖鑑)和前述三個 ZIP，再執行以下命令。配色 ZIP 使用獨立的 `DesignWeave-1.122.2-colors.sha256`，內含的 `verification.json` 列出已驗證的操作範圍與原生模式限制。

```sh
npm run build:color-preview
npm run check:color-preview
npm run test:color-package
```

用已核對校驗檔並解壓的原始碼測試升級。執行 `npm run test:color-upgrade -- "../DesignWeave-1.18.0"` 檢查第一版證據的升級，另以 `npm run test:color-upgrade -- "../DesignWeave-1.10.0"` 從未加入配色的版本開始。兩條路徑都在隔離專案中檢查資源缺漏、損毀、回復與移除。

完整案例包另外建置，校驗檔為 `DesignWeave-cases-1.8.5.sha256`。從已有的核准截圖目錄重建，或用可信案例包解開後含 `previews/` 的目錄代替 `.artifacts/review-01`。不同環境重新截圖可能無法符合既有核准值。

```sh
python tools/build_cases.py build .artifacts/review-01
python tools/build_cases.py verify .artifacts/review-01
npm run test:packs
npm run test:gallery -- dist/DesignWeave-cases-1.8.5
npm run test:bundle -- dist/DesignWeave-cases-1.8.5.zip
```

## 閱讀文件

| 目的 | 入口 |
| --- | --- |
| 查公開專案、原始碼、授權與參考價值 | [研究索引](docs/research/README.md) · [原先四案](docs/research/01-landscape.md) · [設計工具](docs/research/02-design-skills.md) · [評測工具](docs/research/03-verification.md) · [預製案例研究](docs/research/04-case-libraries.md) · [企業與 SaaS](docs/research/05-business-sites.md) · [影音與後台](docs/research/06-production-admin.md) |
| 檢視系統架構、開發順序與測試計畫 | [規劃總覽](docs/planning/index.html) · [系統架構](docs/planning/architecture.html) · [開發路線](docs/planning/roadmap.html) · [驗收與實驗](docs/planning/evaluation.html) |
| 閱讀設計案例庫架構與驗收規劃 | [案例庫架構](docs/planning/cases/index.html) · [案例製作與格式](docs/planning/cases/catalog.html) · [AI 選案試算](docs/planning/cases/selection.html#walkthrough) · [分發與驗收](docs/planning/cases/roadmap.html) · [交付決策](docs/planning/cases/roadmap.html#results) |
| 配色系統的資料、操作與驗收 | [配色示意](docs/planning/colors/index.html#preview) · [資料模型](docs/planning/colors/model.html) · [搜尋與套用](docs/planning/colors/workflow.html) · [里程碑與驗收](docs/planning/colors/roadmap.html) · [開源參考](docs/research/07-color-systems.md) |
| 整站換色 | [目標與互動示意](docs/planning/site-colors/index.html) · [換色架構](docs/planning/site-colors/architecture.html) · [65 案移轉結果](docs/planning/site-colors/coverage.html) · [F0 至 F7 驗收](docs/planning/site-colors/roadmap.html) · [1.18.0 基線實測](docs/research/09-site-colors.md) |
| 網頁規格書 | [目標](docs/planning/spec/index.html) · [架構](docs/planning/spec/architecture.html) · [十六種版型](docs/planning/spec/layouts.html) · [開發與驗收](docs/planning/spec/roadmap.html) |
| 全自動 Spec | [六種情境](docs/planning/auto-spec/index.html#start) · [架構與三種圖](docs/planning/auto-spec/architecture.html#walkthrough) · [選案與修正](docs/planning/auto-spec/rules.html) · [AS0 至 AS9 驗收](docs/planning/auto-spec/roadmap.html) · [本機對照](docs/research/19-auto-spec-baseline.md) |
| 既有網站重構 | [目標與範圍](docs/planning/redesign/index.html) · [功能保護條件](docs/planning/redesign/architecture.html#contract) · [比較三案](docs/planning/redesign/preview.html#try) · [分階段成果與限制](docs/planning/redesign/roadmap.html#results) |
| 設計品質檢查 | [五組告警對照](docs/planning/qa/index.html#try) · [12 類規則與 8 種情境](docs/planning/qa/rules.html) · [架構與修正](docs/planning/qa/architecture.html) · [Q0 至 Q9 驗收](docs/planning/qa/roadmap.html) · [1.45.0 本機實測](docs/research/14-design-qa.md) |
| 全自動重構 | [一句話啟動](docs/planning/auto-redesign/index.html) · [架構與流程](docs/planning/auto-redesign/architecture.html) · [選案與驗收](docs/planning/auto-redesign/rules.html) · [A0 至 A9 開發與測試](docs/planning/auto-redesign/roadmap.html) |
| 全站理解與結構重構 | [四種情境](docs/planning/structural-redesign/index.html#try) · [網站地圖與證據](docs/planning/structural-redesign/architecture.html) · [86 站選案與改寫](docs/planning/structural-redesign/selection.html) · [SR0 至 SR9 與驗收](docs/planning/structural-redesign/roadmap.html) · [標題查詢實測](docs/research/26-structural-redesign-baseline.md) |
| 全自動網站優化 | [五種結果](docs/planning/auto-optimize/index.html#try) · [執行架構](docs/planning/auto-optimize/architecture.html) · [風格與功能保護](docs/planning/auto-optimize/rules.html) · [OP0 至 OP9](docs/planning/auto-optimize/roadmap.html) |
| 86 站產品案例升級與驗收 | [六站先導](docs/planning/product-cases/index.html#pilot) · [資料架構與 Skill 選案](docs/planning/product-cases/architecture.html) · [86 站逐站清單](docs/planning/product-cases/sites.html) · [P0 至 P9 開發與驗收](docs/planning/product-cases/roadmap.html) · [現況盤點](docs/research/24-product-case-audit.md) |
| 真實產品案例 2.0 提案 | [驗收示例與五站試點](docs/planning/product-depth/index.html) · [任務對應與 Skill 選案](docs/planning/product-depth/architecture.html) · [86 站與 16 份規格](docs/planning/product-depth/cases.html) · [PC0 至 PC9 開發與驗收](docs/planning/product-depth/roadmap.html) · [現況盤點](docs/research/29-product-depth-audit.md) |
| 五個旗艦案例 | [互動總覽](docs/planning/flagships/index.html) · [25 條工作流程](docs/planning/flagships/products.html) · [Skill 如何運用案例](docs/planning/flagships/architecture.html) · [G0 至 G9 與成效驗收](docs/planning/flagships/roadmap.html) |
| 旗艦案例研究 | [12 個產品儲存庫](docs/research/15-flagship-products.md) · [5 個工具與方法、本機基準](docs/research/16-flagship-skills.md) |

**離線閱讀**　保留完整目錄，以瀏覽器開啟 `docs/planning/index.html`。十四組規劃各四頁，使用本機樣式，不需要伺服器或安裝套件。既有網站重構、設計品質檢查、全自動重構、旗艦案例、全自動 Spec、真實產品案例、結構重構、全自動網站優化與真實產品案例 2.0 頁的切換只改變示意。[86 站升級基準](benchmarks/products/README.md)已封存。開啟[案例總覽](index.html?view=site)可以一起瀏覽 86 個網站，每站只有一筆，操作流程就在各站內。實際量測、評分和修正請使用[設計品質檢查](#設計品質檢查)。若要操作獨立網站副本，請[試跑監控台範例](#既有網站重構)。若 GitHub 顯示 HTML 原始碼，請下載完整儲存庫後在本機開啟。研究頁是 Markdown，可在 GitHub 或支援 Markdown 的編輯器閱讀。

**配色狀態**　[瀏覽器報告](benchmarks/results/site-colors.json)涵蓋 81 站、382 頁及 391 個操作狀態，逐一測試 120 套配色、兩種明暗模式及兩種尺寸。370,800 格通過，另有 240 格受限於 Filters 原生深色狀態，不能強制切到亮色。配色搜尋開發組 60／60、保留組 59／60。

## 貢獻與支援

新增資料時請附原始來源、查閱日期、版本與適用範圍。若有實測，請附重現步驟、環境、失敗案例與限制，並移除敏感資訊。開發提案與研究證據分開維護。

回報問題時請附版本、作業系統、宿主、最小重現步驟、預期與實際結果。若儲存庫開放 Issues，可在該處附上去識別的報告。修改技能時請閱讀[維護規範](AGENTS.md)，並保留正常案例與已知故障的測試。

## 授權

DesignWeave 的原創內容採用 [MIT](LICENSE)。第三方依賴及外部研究來源見[授權與來源清單](THIRD_PARTY_NOTICES.md)。
