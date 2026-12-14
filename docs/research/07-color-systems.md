# 配色系統的 14 個開源參考

2026-12-14 查閱。從「選色、產生、套用、驗證、匯出」追到實際檔案，按儲存庫計數。重訪的 UI UX Pro Max 與 shadcn/ui 各算一次，這份名單與[早期調查](01-landscape.md)有重疊。這裡記錄上游做法與限制，取捨另見[配色規劃](../planning/colors/index.html)。

## 怎麼判斷值得參考

以可定位的實作、資料欄位或條件分支為依據。下表第一欄連到本次讀取的提交和授權，第二欄是可觀察到的做法，第三欄是評估。沒有安裝或執行這些第三方專案，也沒有匯入它們的色值、範本、程式碼或商標。線上文件會更新，提交連結只代表該快照。

## 從需求找到顏色

| 專案及證據 | 查到的做法 | 參考價值與限制 |
| --- | --- | --- |
| 01　[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/dc798091282c826f85948d65968ac75492e62b9d/src/ui-ux-pro-max/scripts/core.py#L34-L38) · [MIT](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/dc798091282c826f85948d65968ac75492e62b9d/LICENSE) | 色彩有獨立搜尋領域，搜尋產品類別和備註，回傳主色與前景、卡片、邊線、危險動作及焦點等[欄位](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/dc798091282c826f85948d65968ac75492e62b9d/src/ui-ux-pro-max/data/colors.csv#L1)。 | 將「想做什麼」與「結果帶回哪些角色」分開，很適合 Skill。這份搜尋欄位設定本身無法證明支援近似色或繁中同義詞。 |
| 02　[Radix Colors](https://github.com/radix-ui/colors/blob/dbdb85470547c7d34b9001f48fddb08ded335979/src/light.ts#L1-L30) · [MIT](https://github.com/radix-ui/colors/blob/dbdb85470547c7d34b9001f48fddb08ded335979/LICENSE) | 淺色、透明色與[深色](https://github.com/radix-ui/colors/blob/dbdb85470547c7d34b9001f48fddb08ded335979/src/dark.ts#L1-L30)分組。[用途表](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)區分表面、互動、邊線與文字。 | 設計師可以解釋每個階調的用處。換到自己的背景或透明疊層後，原本的階數不保證對比。 |
| 03　[tweakcn](https://github.com/jnsahaj/tweakcn/blob/a3b47b37cba97dd637de517aab52c45ec0f83456/types/theme.ts#L5-L35) · [Apache-2.0](https://github.com/jnsahaj/tweakcn/blob/a3b47b37cba97dd637de517aab52c45ec0f83456/LICENSE) | [視覺編輯器說明](https://github.com/jnsahaj/tweakcn/blob/a3b47b37cba97dd637de517aab52c45ec0f83456/README.md#L22-L28)配合同一份主題型別。卡片、浮層、主要動作各有前景，另含圖表色。[明暗模式](https://github.com/jnsahaj/tweakcn/blob/a3b47b37cba97dd637de517aab52c45ec0f83456/types/theme.ts#L70-L73)共用型別。 | 用同一組元件檢視不同主題很直觀。字串欄位通過型別檢查，仍可能不是可用色值或可讀配對。 |

## 從品牌色產生可用的組合

| 專案及證據 | 查到的做法 | 參考價值與限制 |
| --- | --- | --- |
| 04　[Material Color Utilities](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa20d9a820aa11598a020e04ff9aa1/typescript/scheme/scheme_tonal_spot.ts#L29-L48) · [Apache-2.0](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa20d9a820aa11598a020e04ff9aa1/LICENSE) | 輸入 HCT 來源色、深淺模式、對比等級及規格版本。[動態角色](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa20d9a820aa11598a020e04ff9aa1/typescript/dynamiccolor/dynamic_color.ts#L30-L63)可指定背景、第二背景與對比曲線。 | 品牌色和元件色可以有穩定的推導關係。HCT 與 OKLCH 的座標、演算法和版本不同，不能直接搬用數值。 |
| 05　[Adobe Leonardo](https://github.com/adobe/leonardo/blob/eb6481da40df27654ac8efa42038007f6fad2431/packages/contrast-colors/lib/theme.js#L18-L72) · [Apache-2.0](https://github.com/adobe/leonardo/blob/eb6481da40df27654ac8efa42038007f6fad2431/LICENSE) | 主題需要背景，改變亮度或對比後重新找色。[色彩輸入](https://github.com/adobe/leonardo/blob/eb6481da40df27654ac8efa42038007f6fad2431/packages/contrast-colors/lib/color.js#L16-L28)把關鍵色與目標比值分開。 | 能由文字所在表面反推合適的色階。求出純色組合仍無法判定照片或混合模式中的實際可讀性。 |
| 06　[Color.js](https://github.com/color-js/color.js/blob/2bb2ad05310b485f0f0f68676c5db4f965beda61/src/toGamut.js#L93-L130) · [MIT](https://github.com/color-js/color.js/blob/2bb2ad05310b485f0f0f68676c5db4f965beda61/LICENSE) | 先辨認顏色是否落在目標色域，再分派映射方法。[ΔEOK](https://github.com/color-js/color.js/blob/2bb2ad05310b485f0f0f68676c5db4f965beda61/src/deltaE/deltaEOK.js#L11-L22)以 Oklab 三軸距離比較顏色。 | 適合區分「顏色接近」和「可在螢幕表示」。[色域映射可能損失資訊](https://colorjs.io/docs/gamut-mapping)，色差也不等於文字對比度。 |
| 07　[Ant Design](https://github.com/ant-design/ant-design/blob/8fd0248249797efec489c699a1a6840dcd54cae5/components/theme/themes/shared/genColorMapToken.ts#L15-L64) · [MIT](https://github.com/ant-design/ant-design/blob/8fd0248249797efec489c699a1a6840dcd54cae5/LICENSE) | 由主色、成功、警告、錯誤與中性色分別推導表面、邊框、懸停、按下等用途。[深色演算法](https://github.com/ant-design/ant-design/blob/8fd0248249797efec489c699a1a6840dcd54cae5/components/theme/themes/dark/index.ts#L10-L33)另給生成方法。 | 同色家族能涵蓋互動過程。元件狀態和階數對應依賴該系統，無法直接認定所有背景適用。 |

## 接上既有元件與工程流程

| 專案及證據 | 查到的做法 | 參考價值與限制 |
| --- | --- | --- |
| 08　[Primer Primitives](https://github.com/primer/primitives/blob/e484b61007d251589f298829ab5a817707023072/scripts/themes.config.ts#L3-L35) · [MIT](https://github.com/primer/primitives/blob/e484b61007d251589f298829ab5a817707023072/LICENSE) | 以基礎色、功能色、元件定義組裝主題。[主題文件](https://github.com/primer/primitives/blob/e484b61007d251589f298829ab5a817707023072/README.md#L46-L73)列出明暗、高對比及不同辨色情境。 | 能追溯一個角色由哪一層覆寫。只有明暗兩版，不能聲稱已測過所有辨色或高對比情境。 |
| 09　[shadcn/ui](https://github.com/shadcn-ui/ui/blob/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/skills/shadcn/SKILL.md#L27-L39) · [MIT](https://github.com/shadcn-ui/ui/blob/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/LICENSE.md) | 技能指引用語意色。[按鈕](https://github.com/shadcn-ui/ui/blob/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/button.tsx#L6-L21)用主色與對應前景，另有懸停、危險和焦點效果。[主題樣式](https://github.com/shadcn-ui/ui/blob/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/app/globals.css#L111-L174)分別定義預設和深色。 | 讀技能之外也要看實際元件，透明度或明定的白字會影響換色。無法由一個框架的變數名稱推知另一套元件的意思。 |
| 10　[daisyUI](https://github.com/saadeghi/daisyui/blob/6b542047b900ec4c5a864c8397afc7486883b8be/packages/daisyui/src/themes/light.css#L1-L21) · [MIT](https://github.com/saadeghi/daisyui/blob/6b542047b900ec4c5a864c8397afc7486883b8be/LICENSE) | 淺色與[深色](https://github.com/saadeghi/daisyui/blob/6b542047b900ec4c5a864c8397afc7486883b8be/packages/daisyui/src/themes/dark.css#L1-L21)都為主色、提示、成功、警告、錯誤另配內容色。 | 可用「底色是否有配對文字色」審查完整性。兩個欄位都有值，也要驗算文字及控制項對比。 |
| 11　[Style Dictionary](https://github.com/style-dictionary/style-dictionary/blob/795233d9bee6a7b5787d685d75d626df3399d24d/lib/common/formats.js#L144-L174) · [Apache-2.0](https://github.com/style-dictionary/style-dictionary/blob/795233d9bee6a7b5787d685d75d626df3399d24d/LICENSE) | CSS 生成可選擇作用範圍及是否保留參照。[JSON 輸出](https://github.com/style-dictionary/style-dictionary/blob/795233d9bee6a7b5787d685d75d626df3399d24d/lib/common/formats.js#L1552-L1575)另有巢狀及扁平格式。 | 可將色彩來源和輸出格式分離。[輸出選項](https://styledictionary.com/reference/hooks/formats/predefined/)會影響引用保留，能產生 JSON 並不等同通過指定版本的交換格式。 |

## 圖表、監控與瀏覽器驗證

| 專案及證據 | 查到的做法 | 參考價值與限制 |
| --- | --- | --- |
| 12　[D3 Scale Chromatic](https://github.com/d3/d3-scale-chromatic/blob/cce6eb39317f0bb71a1b243ef6a4861cd5ce4733/src/index.js#L1-L29) · [ISC 與 ColorBrewer 條款](https://github.com/d3/d3-scale-chromatic/blob/cce6eb39317f0bb71a1b243ef6a4861cd5ce4733/LICENSE) | 匯出分類、發散及順序色階，另有插值函式。[官方說明](https://d3js.org/d3-scale-chromatic)交代了資料來源。 | 主機識別、單向負載和相對基準的偏差各需要不同的表達。授權檔另列 ColorBrewer 軟體與配色的 Apache-2.0 條款。 |
| 13　[Grafana](https://github.com/grafana/grafana/blob/0527e7f68be33b8e435df0ea4a2861753d2c949f/packages/grafana-data/src/field/thresholds.ts#L7-L32) · [目錄授權](https://github.com/grafana/grafana/blob/0527e7f68be33b8e435df0ea4a2861753d2c949f/LICENSING.md#L5-L15) | 在有序門檻中按數值找出適用區間，百分比模式另處理。[欄位配色](https://github.com/grafana/grafana/blob/0527e7f68be33b8e435df0ea4a2861753d2c949f/packages/grafana-data/src/field/fieldColor.ts#L23-L47)也列出分類色。 | 「告警等級」和「辨認是哪台主機」是不同資訊。庫的預設授權為 [AGPL-3.0-only](https://github.com/grafana/grafana/blob/0527e7f68be33b8e435df0ea4a2861753d2c949f/LICENSE)，所查的 `packages/grafana-data/` 目錄另標 Apache-2.0。這段數值判斷未定義離線缺值的呈現。 |
| 14　[axe-core](https://github.com/dequelabs/axe-core/blob/6890d81f92f698fd384f967827ac65a9413af196/lib/checks/color/color-contrast-evaluate.js#L127-L187) · [MPL-2.0](https://github.com/dequelabs/axe-core/blob/6890d81f92f698fd384f967827ac65a9413af196/LICENSE) | 以實際前景、背景、字級、粗細及要求比值產生檢查資料。有些情況回傳無法判定。[規則](https://github.com/dequelabs/axe-core/blob/6890d81f92f698fd384f967827ac65a9413af196/lib/rules/color-contrast.json#L1-L11)標出所屬條件。 | 可區分有證據的通過與需要人工查核的狀態。通過文字檢查不能涵蓋圖例、焦點或所有互動狀態。 |

## 來源邊界

- 授權欄只說明上述提交的專案或指定目錄標示，第三方資產、資料集、品牌與相依套件需另核對。表格不構成重新散布任何素材的許可判定。
- [色彩與無障礙規格](08-color-standards.md)列出判讀色差、對比和交換格式的依據。[研究索引](README.md)提供前幾輪的 Skill 與案例研究。
