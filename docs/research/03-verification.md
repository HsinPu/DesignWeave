# 新增研究二　瀏覽器、驗收與技能評測

2026-12-12 查閱。下列 11 個儲存庫延續[設計與審查](02-design-skills.md)的編號。這些工具解決的問題不同，不宜用同一個排名比較。授權依下列來源標示。

## 瀏覽器與驗收證據

| 專案 | 可借鏡的方法 | 不能單獨證明的事情 |
| --- | --- | --- |
| 10　[Microsoft Playwright CLI](https://github.com/microsoft/playwright-cli/blob/9d4d8e9a9070b2cb3438e64477b2f2674f52bce0/skills/playwright-cli/SKILL.md#L7-L55) · [Apache-2.0](https://github.com/microsoft/playwright-cli/blob/9d4d8e9a9070b2cb3438e64477b2f2674f52bce0/LICENSE) | 從快照找互動目標，操作後再讀取狀態，必要時截圖 | 一次成功操作不能代替可重跑的測試。CLI 和 Playwright Test 的用途要分開。 |
| 11　[Vercel Agent Browser](https://github.com/vercel-labs/agent-browser/blob/8e9f220d597179f9176e1b0c99f569fd2ef40f8e/skills/agent-browser/SKILL.md#L8-L50) · [Apache-2.0](https://github.com/vercel-labs/agent-browser/blob/8e9f220d597179f9176e1b0c99f569fd2ef40f8e/LICENSE) | 以無障礙樹和短識別碼操作頁面，適合研究如何縮小輸入 | 無障礙樹不呈現完整視覺細節。短識別碼也不適合直接存成跨次執行的永久定位條件。 |
| 12　[axe-core](https://github.com/dequelabs/axe-core/blob/6890d81f92f698fd384f967827ac65a9413af196/README.md#L15-L22) · [MPL-2.0](https://github.com/dequelabs/axe-core/blob/6890d81f92f698fd384f967827ac65a9413af196/LICENSE) | 自動判斷外另有 incomplete，讓不確定項目進入人工檢查 | 自動掃描零違規不能推論所有使用者都可操作。 |
| 13　[BackstopJS](https://github.com/garris/BackstopJS/blob/a11d3657788bbffebd7a2b2eb5212006696afbff/README.md#L62-L74) · [MIT](https://github.com/garris/BackstopJS/blob/a11d3657788bbffebd7a2b2eb5212006696afbff/LICENSE) | 把參考畫面、比較與核准更新分開，另有[情境及差異設定](https://github.com/garris/BackstopJS/blob/a11d3657788bbffebd7a2b2eb5212006696afbff/README.md#L177-L195) | 有差異可能是預期變更。錯誤的原圖也可能完全一致。 |
| 14　[Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci/blob/3f79c4033764531f68480d4744897ef150ad8fde/docs/configuration.md#L405-L420) · [Apache-2.0](https://github.com/GoogleChrome/lighthouse-ci/blob/3f79c4033764531f68480d4744897ef150ad8fde/LICENSE) | 重複量測，對特定稽核項目設[斷言等級](https://github.com/GoogleChrome/lighthouse-ci/blob/3f79c4033764531f68480d4744897ef150ad8fde/docs/configuration.md#L700-L719) | 實驗室跑分會受環境影響，不能直接代表真實使用者分布。 |
| 15　[e2e-skills](https://github.com/voidmatcha/e2e-skills/blob/fda9b739f7f414d649488b4d0615dafdd7e01a9f/README.md#L167-L201) · [Apache-2.0](https://github.com/voidmatcha/e2e-skills/blob/fda9b739f7f414d649488b4d0615dafdd7e01a9f/LICENSE) | 用定位器物件永遠存在的例子說明「假通過」，另有[故障探測注意事項](https://github.com/voidmatcha/e2e-skills/blob/fda9b739f7f414d649488b4d0615dafdd7e01a9f/README.md#L370-L374) | 靜態掃描能找可疑寫法，仍需證明錯誤版本確實會失敗。 |

### 一個容易忽略的差別

「已找到匯出按鈕」、「按鈕能點」、「點擊後產生正確內容」是三個不同主張。[Playwright 操作條件](https://playwright.dev/docs/actionability)涵蓋可見、穩定和能接收事件等條件。[可重試斷言](https://playwright.dev/docs/test-assertions)可等待預期結果。兩者都需要測試作者定義何謂正確內容。

[視覺比較文件](https://playwright.dev/docs/test-snapshots)說明環境差異會影響截圖。[無障礙測試說明](https://playwright.dev/docs/accessibility-testing)也提醒自動工具有涵蓋限制。可再對照 [WCAG 2.2 的重排條件與例外](https://www.w3.org/TR/WCAG22/#reflow)、[鍵盤操作](https://www.w3.org/TR/WCAG22/#keyboard)和[焦點可見](https://www.w3.org/TR/WCAG22/#focus-visible)。單一視窗寬度檢查不構成整站符合性結論。

## Skill 格式、分發與對照實驗

| 專案 | 已查到的機制 | 參考價值與邊界 |
| --- | --- | --- |
| 16　[Agent Skills](https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/docs/specification.mdx#L8-L31) · [程式 Apache-2.0、文件 CC BY 4.0](https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/README.md#L57-L59) | [驗證器](https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/skills-ref/src/skills_ref/validator.py#L22-L64)檢查名稱與目錄，[參考文件](https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/docs/specification.mdx#L200-L207)依需要載入 | 可區別格式有效、成功被選用、完成任務。第一項無法推出後兩項。 |
| 17　[Vercel Skills CLI](https://github.com/vercel-labs/skills/blob/d6a9216cb6f70efaec9906aa923dd4a3d4b1f5a3/README.md#L81-L112) · [MIT](https://github.com/vercel-labs/skills/blob/d6a9216cb6f70efaec9906aa923dd4a3d4b1f5a3/LICENSE) | 鎖檔記錄安裝內容雜湊與 Git 來源提交 | 有助重建比較環境。還要另記模型、宿主、瀏覽器與本地改動。 |
| 18　[NVIDIA SkillEvaluator](https://github.com/NVIDIA/SkillEvaluator/blob/e4738f5b1bfdf109198dd8fa6889116fb192cafe/README.md#L235-L249) · [Apache-2.0](https://github.com/NVIDIA/SkillEvaluator/blob/e4738f5b1bfdf109198dd8fa6889116fb192cafe/LICENSE) | 分開靜態檢查、內容重複和真實 Agent 評測 | 對多技能重疊問題有價值。後兩層可能涉及模型或沙箱，不能把只做靜態檢查寫成完整驗收。 |
| 19　[Superpowers writing-skills](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/writing-skills/SKILL.md#L14-L41) · [MIT](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/LICENSE) | 先觀察無指令時的失敗，再撰寫技能並驗證 | 能避免為不存在的錯誤增加規則。只重跑同一題會高估泛化效果。 |
| 20　[WebAppBench](https://github.com/modelence/webappbench/blob/32115b639024d5643217e06b825027ec9babbf6d/README.md#L19-L54) · [Apache-2.0](https://github.com/modelence/webappbench/blob/32115b639024d5643217e06b825027ec9babbf6d/LICENSE) | 分開逐題必要功能、瀏覽器定位與視覺評分 | 生成任務有可參考的分項。站點生成的加權總分無法直接回答既有頁面的修復成功率。 |

另見 [Agent Skills 官方格式](https://agentskills.io/specification)與[固定版本的評測說明](https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/docs/skill-creation/evaluating-skills.mdx#L48-L75)。對照實驗中的輸入、產出、計時、評分應能分別檢視。

[返回研究索引](README.md) · [原先四案](01-landscape.md)
