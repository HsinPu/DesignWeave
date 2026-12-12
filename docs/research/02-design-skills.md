# 新增研究一　設計、審查與元件

2026-12-12 查閱。以下 9 個儲存庫涵蓋可直接比較的前端技能、設計格式及配套工具。各節先列上游證據，再說明可借鏡之處與邊界。未安裝或執行上游專案。

## 最接近原始構想的兩個專案

### 01　gstack

[design-review 範本](https://github.com/garrytan/gstack/blob/ecdae54566588522b9f31eb58e45e75450f1aeec/design-review/SKILL.md.tmpl#L1-L33)與[完整指令](https://github.com/garrytan/gstack/blob/ecdae54566588522b9f31eb58e45e75450f1aeec/design-review/SKILL.md#L365-L375)顯示有受影響頁面、不同檢查深度和回歸模式。[修復後檢查](https://github.com/garrytan/gstack/blob/ecdae54566588522b9f31eb58e45e75450f1aeec/design-review/SKILL.md#L944-L965)要求重新檢視受影響頁面，[報告](https://github.com/garrytan/gstack/blob/ecdae54566588522b9f31eb58e45e75450f1aeec/design-review/SKILL.md#L1005-L1012)記錄每項問題的修復狀態和前後截圖。授權標示為 [MIT](https://github.com/garrytan/gstack/blob/ecdae54566588522b9f31eb58e45e75450f1aeec/LICENSE)。

**參考價值很高。** 這是「檢查、修改、複驗」最直接的比較對象。它還會讀取專案設計系統。只比較截圖張數或是否有迴圈，區辨力很低。更有意義的比較是能否抓到畫面相同但資料錯誤、未列入變更清單的共用元件回歸，以及修復失敗後如何報告。各工具的提交策略與瀏覽器相依需另記。

### 02　Google Labs DESIGN.md

[格式規格](https://github.com/google-labs-code/design.md/blob/326ec860e51fce0241ce4d750df0fe880a374759/docs/spec.md#L1-L16)將設計理由與機器可讀的設計變數放在同一份文件，本次讀取的版本標為 alpha。[檢查及差異功能](https://github.com/google-labs-code/design.md/blob/326ec860e51fce0241ce4d750df0fe880a374759/README.md#L54-L93)涵蓋引用、對比與結構差異。[衝突案例](https://github.com/google-labs-code/design.md/blob/326ec860e51fce0241ce4d750df0fe880a374759/docs/spec.md#L615-L620)列出巢狀名稱和扁平名稱的碰撞。授權標示為 [Apache-2.0](https://github.com/google-labs-code/design.md/blob/326ec860e51fce0241ce4d750df0fe880a374759/LICENSE)。

**參考價值很高。** 同名的 DESIGN.md 可能只是人工撰寫的說明，也可能含結構化資料。這份規格可用來研究如何保存設計理由、檢查引用和比較修訂。格式仍會演進，讀取和回寫是兩種不同能力，不能因成功解析一個範例就宣稱相容。

## 從需求或現有資產建立設計

| 專案與授權標示 | 查到的做法 | 參考價值與限制 |
| --- | --- | --- |
| 03　[Google Stitch Skills](https://github.com/google-labs-code/stitch-skills/blob/953d8f86cb1d19517afc93350e376b56778ee73e/plugins/stitch-utilities/skills/design-md/SKILL.md#L33-L76) · [Apache-2.0](https://github.com/google-labs-code/stitch-skills/blob/953d8f86cb1d19517afc93350e376b56778ee73e/LICENSE) | design-md 先辨識工具版本，再蒐集畫面、HTML 與主題，整理色彩及語意 | 適合研究如何把多個畫面歸納成規則。原工作流程依賴 Stitch，不能假設所有本機專案都有該服務。 |
| 04　[Taste Skill](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/README.md#L138-L161) · [MIT](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/LICENSE) | 將配色、字體、版型選擇與瀏覽器內的一致性、效能及分區截圖結合 | 適合作品牌頁的生成對照。[環境依賴](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/README.md#L98-L100)及照片、字體的取得條件會影響離線比較。 |
| 05　[RC’s Frontend Skill](https://github.com/RitvikChunamari/rcs-frontend-skill/blob/18663cfff2564a306431663e7c4d151400b104bb/SKILL.md#L20-L45) · [MIT](https://github.com/RitvikChunamari/rcs-frontend-skill/blob/18663cfff2564a306431663e7c4d151400b104bb/LICENSE) | 依修改範圍選擇工作深度，納入鍵盤、縮放、動態偏好和實際流程。[互動設計範圍](https://github.com/RitvikChunamari/rcs-frontend-skill/blob/18663cfff2564a306431663e7c4d151400b104bb/README.md#L25-L30)提及中斷與復原 | 適合比較小修與完整新站的工作量。檢查清單存在不能保證每種互動都已測過。 |

## 既有專案中的元件與品質

| 專案與授權標示 | 查到的做法 | 參考價值與限制 |
| --- | --- | --- |
| 06　[shadcn/ui Skill](https://github.com/shadcn-ui/ui/blob/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/skills/shadcn/SKILL.md#L10-L39) · [MIT](https://github.com/shadcn-ui/ui/blob/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/LICENSE.md) | 讀取已安裝元件與設定，優先使用既有變體與語意色彩 | 最適合研究如何避免重造按鈕和硬寫顏色。框架、登錄庫和命令列環境有前提。 |
| 07　[Web Quality Skills](https://github.com/addyosmani/web-quality-skills/blob/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/web-quality-audit/SKILL.md#L19-L38) · [MIT](https://github.com/addyosmani/web-quality-skills/blob/afa8da942115f2961fdbfa80807ea0b232ff6c00/LICENSE) | 先取得可運行頁面的量測基準，依使用者影響與信心整理結果 | 可區分「猜測效能差」與「量到退步」。[專案定位](https://github.com/addyosmani/web-quality-skills/blob/afa8da942115f2961fdbfa80807ea0b232ff6c00/README.md#L1-L6)標明非官方，工具可讀取的指標亦有差異。 |
| 08　[Style Dictionary](https://github.com/style-dictionary/style-dictionary/blob/795233d9bee6a7b5787d685d75d626df3399d24d/README.md#L19-L25) · [Apache-2.0](https://github.com/style-dictionary/style-dictionary/blob/795233d9bee6a7b5787d685d75d626df3399d24d/LICENSE) | 以同一套設計變數產生[不同輸出格式](https://github.com/style-dictionary/style-dictionary/blob/795233d9bee6a7b5787d685d75d626df3399d24d/README.md#L94-L108) | 適合研究多目標輸出及來源追蹤。若專案已用 CSS 變數且只需網頁，增加轉換層的效益有待驗證。 |
| 09　[Storybook 互動測試](https://github.com/storybookjs/storybook/blob/c2f5739fdc8f61c9769eaf6fb7adfad336f1c588/docs/writing-tests/interaction-testing.mdx#L7-L29) · [MIT](https://github.com/storybookjs/storybook/blob/c2f5739fdc8f61c9769eaf6fb7adfad336f1c588/LICENSE) | 以 story 準備元件狀態，play 函式模擬操作並驗證 DOM 或函式呼叫 | 可隔離長標題、停用、錯誤及載入中等狀態。孤立元件通過仍可能在整頁受容器或其他元件干擾。 |

[返回研究索引](README.md) · [瀏覽器與評測工具](03-verification.md)
