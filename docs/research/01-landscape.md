# 原先四個專案的參考價值

查閱日期為 2026-12-12。原始碼連結固定在本次讀取的 Git 提交。下列「價值」是方法與研究問題的關聯，未執行工具或比較成品品質。另見[新找到的設計與審查工具](02-design-skills.md)和[測試與評測工具](03-verification.md)。

## 快速比較

| 研究問題 | 優先閱讀 | 最值得拆解的地方 | 容易誤判之處 |
| --- | --- | --- | --- |
| 如何延續既有介面？ | Impeccable | 產品背景、視覺規則與審查任務的分工 | 有設計文件不代表下一輪會遵守 |
| 如何搜尋設計資料？ | UI UX Pro Max | 繁中詞彙、檢索排序、全域與分頁規則 | 搜尋命中不等於符合產業或可讀性需求 |
| 如何從空白做出不同風格？ | Anthropic | 動手前先用需求檢查構想，完成後看實際畫面 | 視覺自評無法驗證匯出資料正確 |
| 如何做可定位的程式審查？ | Vercel | 可追溯的規則快照與檔案行號，分開框架規則 | 靜態規則無法證明真實裝置上的行為 |

## 1. Impeccable

- **證據**　[工作模式](https://github.com/pbakaus/impeccable/blob/66b4191885c0b9bbda07247e85fc13d55e624470/README.md#L41-L62)區分產品背景 PRODUCT.md、設計規則 DESIGN.md 與元件萃取。[Skill 入口](https://github.com/pbakaus/impeccable/blob/66b4191885c0b9bbda07247e85fc13d55e624470/.agents/skills/impeccable/SKILL.md#L10-L21)要求查看交付尺寸的渲染結果，集中修正後再查看。[掃描範圍](https://github.com/pbakaus/impeccable/blob/66b4191885c0b9bbda07247e85fc13d55e624470/README.md#L105-L112)也區分原始碼規則與需渲染頁面的檢查。授權標示為 [Apache-2.0](https://github.com/pbakaus/impeccable/blob/66b4191885c0b9bbda07247e85fc13d55e624470/LICENSE)。
- **參考價值**　很適合研究「使用者是誰」和「介面怎麼長」應如何分開記錄。技術審查和視覺評析有不同證據，能避免把個人偏好寫成缺陷。
- **比較限制**　只讀 README 或只餵一段提示，會略過指令路由和實際渲染檢查。應記錄有無執行瀏覽器步驟及載入的上下文。

## 2. UI UX Pro Max

- **證據**　[搜尋核心](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/24355cfcc5296872bd9ebda9fe523f8b92230075/src/ui-ux-pro-max/scripts/core.py#L308-L381)含繁體中文與地區用語別名，另有 [BM25 實作](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/24355cfcc5296872bd9ebda9fe523f8b92230075/src/ui-ux-pro-max/scripts/core.py#L446-L485)。[命令列參數](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/24355cfcc5296872bd9ebda9fe523f8b92230075/src/ui-ux-pro-max/scripts/search.py#L24-L32)區分主規則和頁面覆寫。[寫入邏輯](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/24355cfcc5296872bd9ebda9fe523f8b92230075/src/ui-ux-pro-max/scripts/design_system.py#L1597-L1658)可保留既有主檔，分頁另存。授權標示為 [MIT](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/24355cfcc5296872bd9ebda9fe523f8b92230075/LICENSE)。
- **參考價值**　把語彙正規化、檢索排序與檔案保存分開，才看得出改善來自繁中同義詞、排序演算法，還是更完整的資料。
- **比較限制**　支援若干別名無法證明整體繁中召回率。主檔存在與頁面例外被正確套用也要分別觀察。其 MASTER.md 與本機專案既有的 DESIGN.md 不能假定互通。

## 3. Anthropic Skills

同一儲存庫有三個不同用途的樣本。授權只按各子目錄列出。

| 子技能 | 已查到的機制 | 參考價值與限制 |
| --- | --- | --- |
| [frontend-design](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/SKILL.md#L36-L69) · [Apache-2.0](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/LICENSE.txt) | 先對照需求檢查構想是否流於制式，環境支援時以截圖自評，考慮鍵盤、減少動態與空狀態 | 適合作新站創意基準。截圖是有條件的建議，不能把每次執行都算為已看圖。 |
| [webapp-testing](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/webapp-testing/SKILL.md) · [Apache-2.0](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/webapp-testing/LICENSE.txt) | 依靜態與動態頁面分流。[伺服器輔助程式](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/webapp-testing/scripts/with_server.py#L1-L34)負責啟動、等候與清理 | 可研究測試環境生命週期。連接埠開啟後，頁面資料仍可能未載入。 |
| [skill-creator](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md#L169-L188) · [Apache-2.0](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/LICENSE.txt) | 有無技能的對照、[容易誤觸的反例](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md#L350-L358)與[評分欄位](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/references/schemas.md#L93-L114) | 可分辨「選錯工具」和「選對但沒做好」。評分格式仍需搭配獨立的行為驗證。 |

## 4. Vercel Agent Skills

| 子技能 | 來源觀察 | 參考價值與限制 |
| --- | --- | --- |
| [web-design-guidelines](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines/SKILL.md#L9-L30) | 讀取隨包附帶的[介面規則](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines/references/command.md)，標示上游提交與校驗值，以檔案及行號回報 | 適合研究離線審查與規則追溯。行號在改版後可能失效，不能單靠舊行號重現。 |
| [vercel-react-best-practices](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices/SKILL.md#L1-L42) | 將資料請求瀑布、包體積等問題按影響分類，檔首標示 MIT | 適合 React 或 Next.js 的效能案例，無法直接證明實際速度提升。 |
| [vercel-composition-patterns](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/composition-patterns/SKILL.md#L1-L60) | 以組合與明確變體處理元件分支，檔首標示 MIT | 適合研究共用元件變更的影響範圍。純 HTML 案例無需套用 React 模型。 |

本次未從 web-design-guidelines 檔首確認獨立授權，不將另外兩個子技能的 MIT 標示延伸到整個儲存庫。另見 [Vercel Skills CLI 的鎖檔方法](03-verification.md)，屬於另一個儲存庫。
