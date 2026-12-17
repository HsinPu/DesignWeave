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
