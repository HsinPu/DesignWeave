# 研究與決策紀錄

## 2026-12-12

- [原先四案](docs/research/01-landscape.md)確認 Impeccable 能生成 DESIGN.md 並檢查渲染結果，Anthropic frontend-design 在環境允許時建議截圖自評，UI UX Pro Max 已有繁中別名與分頁覆寫。比較時要記錄實際載入的規則及工具使用情形。
- [新增來源](docs/research/02-design-skills.md)確認 gstack 已有受影響頁面、回歸與修復後檢查。截圖與修復循環本身不足以證明獨特性。Google 的 DESIGN.md 規格在所查版本標為 alpha，不能假設所有同名文件都能按該格式重寫。
- [驗收依據](docs/research/03-verification.md)顯示定位器存在、元素可操作和輸出正確是不同主張。原始畫面可能帶有缺陷，像素相似度不能單獨證明修復成功。
- 依使用者決定，研究與規劃分開保存。[HTML 規劃](docs/planning/index.html)接替初版研究目錄中的工作流程與實驗計畫，原始版本可由 Git 提交 `dc1c3fb` 追溯。

## 瀏覽器評分

- Chromium 可能在互動前自動捲動，應先量測可視邊界和遮擋，再執行一般點擊與 Tab、Enter。相同像素也可能有透明遮罩。匯出完成要等模擬佇列清空後再比對事件次數與內容。
- M1 中只有文字重跑要求的一組仍有一次跳過檢查並造成客戶頁回歸。公開量測、獨立評分與技能載入紀錄必須分開。模型回應可能包含說明，僅接受唯一 JSON 區塊，拒絕多個候選。
