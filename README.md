# DesignWeave

DesignWeave 是前端設計與驗證專案。目標是讓程式助手建立介面、延續設計規範、重現問題，並在修復後確認相關頁面仍然可用。

**目前版本 0.4.0**　M3 支援建立、修改、唯讀審查與設計規則整理。

## 使用 Skill

將完整的 [skills/designweave](skills/designweave/SKILL.md) 目錄複製到目標專案的 `.agents/skills/designweave/`，不要覆蓋既有同名技能。重新載入宿主或開新對話後可試用下列請求。

- 「$designweave 修正手機版操作列溢出，保留桌面與其他頁面行為。」
- 「$designweave 只審查結帳流程的鍵盤可用性，列出位置和依據，不改檔案。」

Skill 的文字指令不需要 npm。是否能操作瀏覽器、產生截圖或執行命令取決於宿主權限。專案內的測試與選用工具另有依賴。

### 重跑前端驗收

從專案根目錄執行以下範例，在兩條命令之間進行目標修復。每次使用新的證據目錄。

```sh
node skills/designweave/scripts/check.mjs capture examples/ledger/check.json .artifacts/before
node skills/designweave/scripts/check.mjs verify examples/ledger/check.json .artifacts/after .artifacts/before
```

[瀏覽器檢查說明](skills/designweave/references/browser.md)包含 JSON 格式、斷言、保護範圍和網路限制。可指定本機靜態檔案或隔離的本機測試站。工具只做量測，修改程式與是否繼續修復由使用 Skill 的 Agent 按證據決定。證據目錄含截圖，不要上傳私人資料。

### 範例與設計規則

直接開啟[展覽預約](examples/exhibition/index.html)操作額滿、選票、核對和返回修改，或用[後台查詢](examples/filters/index.html)試深色模式與篩選。在後台網址加上 `?original` 可對照舊流程，`?failure` 會模擬一次失敗。所有資料均為本機示例。

用 [DESIGN.md 指南](skills/designweave/references/memory.md)的 JSON 範例，把已核准的規則存成 `rule.json`。執行 `node skills/designweave/scripts/design.mjs DESIGN.md rule.json` 預覽。確認範圍後才附加 `--apply 預覽識別碼`。更新含 YAML 檔首的文件需要專案提供 yaml 2.x。手動修改、來源變更與無法解析的資料會中止寫入。

## 實驗與限制

- `npm run check:host` 使用本機 Codex CLI 的 app-server 在隔離目錄查詢 skills/list。已以 Windows 上的 CLI 0.177.1 確認發現、啟用與介面名稱。這不代表所有提示都會自動觸發。
- [M0 校準](benchmarks/results/m0.json)中正常版 12/12，七種故障全被分辨。缺少瀏覽器會標為未驗證。
- [M1 路由](benchmarks/results/m1-selection.json)是本機 Qwen 只讀描述的模擬選用，8/8 符合預期。另一次 Codex 明確指定的獨立靜態審查找到兩項表單缺陷，未改動範例。
- [M1 跨頁實驗](benchmarks/results/m1.json)採相同 Qwen4、每組三次。無技能 3/3，僅指令 3/3，加入重跑要求 2/3。一次改到了客戶頁且未請求複驗。小樣本不支持技能較佳的結論。首次解析器預試有兩次因 JSON 前有文字未評分，修正解析後完整重跑九次，見[預試紀錄](benchmarks/results/preflight.json)。
- 選用的模型實驗只連線至本機。指定 `DW_ENDPOINT`（如 `http://127.0.0.1:8080`）與 `DW_MODEL`，必要時以 `DW_LOCAL_KEY` 傳入驗證值。依序執行 `npm run bench:select` 和 `npm run bench:pilot`。服務需支援 OpenAI 相容的 chat completions。模型僅能提出 CSS 及請求公開量測，私有評分不送回模型。使用固定種子分組打亂順序，每次新對話，溫度 0.3，每輪輸出上限 640 tokens，最多三輪，每次嘗試時間預算 180 秒，記錄服務回報的 token 數。重現歷史數據需使用該階段的提交和相同模型。
- [M2 保留題](benchmarks/results/m2.json)使用另一組文案和 CSS。公開檢查以 360、1280px 量測，獨立評分以 320、390、1440px 判定。指令組與強制複驗組各通過 3/3，後者有一次進入第二輪。不能由此推論品質提升。先前格式、渲染波動、未啟用寬度比對的[預試](benchmarks/results/m2-preflight.json)不納入本輪成績。執行 `npm run bench:holdout` 重跑，同樣需要本機模型，這組每輪上限為 1024 tokens。
- [M3 建立、改版、審查與跨對話](benchmarks/results/m3.json)分開記錄。預約頁通過四個寬度，後台由 4 步減至 3 步且保留同一組 14 筆結果。審查找出兩項問題，保留正常欄位，檔案無變更。兩份報表都重用操作列，僅有設計文件的組別保留指定的 CSV 提示。
- [額外比較](benchmarks/results/compare.json)只將五個上游專案的文字當作 CSS 生成參考，沒有執行它們的工具。第一次預約頁五組都截斷，第二次有一組使用禁止的 data URI，第三次明示限制後五組均完成兩種寬度的操作。兩名 AI 評審看過匿名截圖，都較偏好這次 DesignWeave 版的辨識度，也指出兩版的輔助文字偏淡。這只是一組畫面，沒有真人評分或跨工具排名。重跑時按 JSON 的 `sources` 將各固定版本的純文字存成 `.artifacts/upstream/<名稱>.md`，執行 `npm run bench:compare`，程式會檢查文字雜湊。

## 開發與驗證

在專案根目錄使用 Node.js 22 以上及 npm。本機已測 Windows 10、Node.js 24、Playwright 1.64.1。首次取得依賴和 Chromium 需要網路或已有快取。

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm test
```

`npm run calibrate` 單獨執行案例 A。開啟[訂單頁](examples/ledger/orders.html)或[客戶頁](examples/ledger/customers.html)可操作正常版。所有匯出只發出本機模擬事件。

評分工具逐次載入獨立頁面，測試兩頁、三種尺寸及滑鼠與鍵盤。比較按鈕初始位置、焦點、匯出次數、CSV 選取內容，以及客戶頁和桌面版的畫面與位置。每次在相同瀏覽器由只讀正常範例產生對照，不用候選版本更新基準。詳細報告和圖片寫入 `.artifacts/`，不進 Git。沒有瀏覽器時不會判定成功。

## 閱讀文件

| 目的 | 入口 |
| --- | --- |
| 查公開專案、原始碼、授權與參考價值 | [研究索引](docs/research/README.md) · [原先四案](docs/research/01-landscape.md) · [設計工具](docs/research/02-design-skills.md) · [評測工具](docs/research/03-verification.md) |
| 檢視候選架構、開發順序與測試計畫 | [規劃總覽](docs/planning/index.html) · [系統架構](docs/planning/architecture.html) · [開發路線](docs/planning/roadmap.html) · [驗收與實驗](docs/planning/evaluation.html) |

**離線閱讀**　保留完整目錄，以瀏覽器開啟 `docs/planning/index.html`。四頁 HTML 共用同目錄的 `style.css`，不需要伺服器或安裝套件。若 GitHub 顯示 HTML 原始碼，請下載完整儲存庫後在本機開啟。研究頁是 Markdown，可在 GitHub 或支援 Markdown 的編輯器閱讀。

## 參與研究

新增資料時請附原始來源、查閱日期、版本與適用範圍。若有實測，請附重現步驟、環境、失敗案例與限制，並移除敏感資訊。開發提案與研究證據分開維護。
