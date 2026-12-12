# 現有專案與證據

2026-12-12 查閱。下列連結指向上游維護中的內容，正式比較前需固定各自的 commit。授權欄僅記錄所引範圍的標示，沒有匯入第三方程式或素材。

| 專案與來源 | 文件可確認的做法 | 對 DesignWeave 的啟示 |
| --- | --- | --- |
| [Impeccable](https://github.com/pbakaus/impeccable) · Apache-2.0 | 以 PRODUCT.md 記錄產品背景，document 可寫入 DESIGN.md。critique、audit、polish 分別支援評析、審查與精修。 | 把產品目標與可重用的視覺規則分開，測試第二次修改能否沿用規則。 |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) · MIT | 提供產品類型、風格、產業配色及字體搭配資料，支援 Codex。 | 新產品可用推薦縮小候選範圍。既有產品應先查元件與設計變數。 |
| [Anthropic frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) · [該 Skill 授權](https://github.com/anthropics/skills/blob/main/skills/frontend-design/LICENSE.txt) Apache-2.0 | 指引涵蓋視覺方向、配色及製作過程中的截圖自評。 | 將截圖自評納入對照組，另外測量可執行斷言帶來的效果。 |
| [Vercel Agent Skills](https://github.com/vercel-labs/agent-skills) · [React 子技能](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/SKILL.md) 標示 MIT | React 與 Next.js 效能規則、網頁介面審查分成不同技能。 | 依框架選擇工程規則。避免用 React 專屬要求評分純 HTML。 |

## 需要實測的差異

以「修正手機版操作列」為例，截圖能顯示按鈕位置，實際點擊才能驗證按鈕是否被透明遮罩擋住。共用元件還可能改變另一頁的排版。比較各工具時應分別記錄下列證據。

1. 修改前能否重現使用者遇到的問題？
2. 修改後是否用相同資料、視窗與操作再次驗證？
3. 是否檢查共用元件的其他使用頁面？
4. 缺少瀏覽器或測試資料時，是否如實列出未驗證項目？

現有資料不足以判定哪個工具效果最好，也無法由 README 未提及某能力推論該工具不支援。詳見[對照實驗](03-evaluation.md)。
