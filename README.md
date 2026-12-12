# DesignWeave

DesignWeave 是前端設計與驗證專案。目標是讓程式助手建立介面、延續設計規範、重現問題，並在修復後確認相關頁面仍然可用。

**目前版本 0.1.0**　M0 測試基準。正常版 12 組操作通過，七種故障及缺少瀏覽器的情形均能辨認。[校準摘要](benchmarks/results/m0.json)。Skill 入口尚未建立。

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
