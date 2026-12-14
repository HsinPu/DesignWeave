# 讀懂配色檢查的範圍

2026-12-14 查閱，與[開源實作比較](07-color-systems.md)分開計算。前兩節依據官方規格與解說，第三節記錄本機盤點的量測方法和限制。

## 文字、操作與圖表

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) 是 W3C 建議標準。下列整理只涉及部分成功準則。WAI 的 Understanding 頁面有助解讀情境，完整要求仍以規範正文為準。

| 檢查問題 | 依據 | 判讀限制 |
| --- | --- | --- |
| 字在所在表面上看得清楚嗎？ | [1.4.3 文字最低對比](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) 的 AA 要求一般文字至少 4.5∶1，大型文字至少 3∶1。閾值不先四捨五入。 | 大型文字以 18 pt 或 14 pt 粗體等條件判斷，繁中需考慮字型的相當尺寸。標誌、裝飾和非作用中控制項等有各自的適用例外。 |
| 哪個邊框或圖形需要 3∶1？ | [1.4.11 非文字對比](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) 關注辨識控制項、其狀態及理解圖形所需的視覺資訊，與相鄰顏色比較。 | 不代表所有裝飾線都要達標，也不能將正常與懸停兩個不同時間的畫面直接當作一對相鄰顏色。 |
| 紅與綠之外有其他辨識方式嗎？ | [1.4.1 色彩使用](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) 要求資訊、操作和差異有顏色以外的線索。 | 狀態詞、數值、不同標記或線型都可提供線索。只計算色差無法回答「離線」和「正常」是否容易分辨。 |
| 鍵盤移動時能追蹤位置嗎？ | [2.4.7 焦點可見](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) 與 [2.4.11 焦點未被完全遮蔽](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) 檢查不同問題。 | 焦點指示器可見、必要狀態的非文字對比、元件有沒有被內容遮住，需分別檢查。存在 outline 屬性不足以推論畫面結果。 |

### 一個可以重算的例子

依 [sRGB 相對亮度](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance) 將每通道除以 255 得到 c。若 c ≤ 0.04045，線性值為 c / 12.92，否則為 ((c + 0.055) / 1.055) 的 2.4 次方。線性三通道依 0.2126、0.7152、0.0722 加權得到亮度 L。[對比度](https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio) 為 (較亮 L + 0.05) / (較暗 L + 0.05)。

本機依上式獨立計算，白底上 `#777777` 約 4.4781，`#767676` 約 4.5422。顯示時兩者都能被捨入成 4.5，只有後者達一般文字門檻。這個例子假設兩色完全不透明。[合成規格](https://www.w3.org/TR/compositing-1/) 另外定義透明度、疊層和混合。照片、視訊、漸層及半透明覆蓋物不能只拿一個背景變數代入。

## 色彩運算與交換格式

| 來源 | 可借鏡的部分 | 限制 |
| --- | --- | --- |
| [CSS Color 4](https://www.w3.org/TR/css-color-4/) | Oklab 適合描述色差，OKLCH 分開明度、彩度及色相。規格討論把目標色域外的顏色映射回可表示範圍。 | 不同演算法或輸出精度可能改變最終色值。明度數字相近無法替代 sRGB 相對亮度的對比檢查。 |
| [CSS Color Adjustment](https://www.w3.org/TR/css-color-adjust-1/) | 使用者代理可以依偏好或強制色彩模式調整畫面。 | 品牌配色、網頁的明暗設定與作業系統強制色彩各有作用範圍。模擬一次不能證明所有平台皆可用。 |
| [DTCG Format 2025.10](https://www.designtokens.org/tr/2025.10/format/) | 分組、型別、值、參照與循環錯誤有各自的規則。 | 一般 JSON 能解析不代表參照存在，也不代表支援所有格式特性。 |
| [DTCG Color 2025.10](https://www.designtokens.org/tr/2025.10/color/) | 顏色有色彩空間與分量，另可帶透明度以及六位 HEX 備用值。 | 單一 HEX 字串無法完整表達該模組的顏色物件。 |
| [DTCG Resolver 2025.10](https://www.designtokens.org/tr/2025.10/resolver/) | 用情境、來源順序和覆寫規則處理明暗等變化。 | 分開提供淺、深兩份已解析顏色檔，不表示可以讀寫任意 Resolver 文件。 |

DTCG 三份文件是 Design Tokens Community Group 的社群報告，與 W3C 建議標準的身分不同。此處只摘要規格概念，未重製規格文件或範例資料。

## DesignWeave 1.10.0 本機盤點

基線為提交 `dd2be9e`、目錄 `1.6.1`。使用 Windows、Node.js 24.15.0、Playwright 1.64.1、Chromium 156.0.8078.4、Python 3.12.10。以下是原始碼與隔離樣式檢查，不含重新核准任何案例。

1. 依 [Skill 目錄](../../skills/designweave/assets/cases.json) 的 81 個 id 讀取各案的 `design.palette`，全部有描述。逐筆對照 [LOOKS](../../tools/looks.py) 產生的三枚代表色與[風格圖鑑](../../examples/index.html)，81 筆皆能找到，合計 243 個不同色碼。
2. 在 1440 × 900、偏好淺色、阻擋網路的空白頁，每次以該案唯一的 CSS 取代上一案樣式。讀取根元素的 `getComputedStyle`，分別檢查 `--bg`、`--panel`、`--ink`、`--muted`、`--line`、`--accent` 非空。58 案六項齊全，23 案缺至少一個同名變數。沒有執行各案腳本、載入共用 CSS 或模擬所有狀態。
3. [Cove](../../examples/cove/style.css) 主要按鈕以強調色配白字。[Beacon](../../examples/beacon/style.css) 根層強調色為 `#ACB6FF`，但主要動作另有 `#99A6FF` 底和 `#0B102A` 字。[Filters](../../examples/filters/filters.css) 用 `--paper` 與 `--edge`，且能切換明暗。[霧棲山居](../../examples/mist-lodge/style.css) 的首屏有照片與漸層。上述差異說明，缺同名變數不代表沒有配色，六項齊全也無法證明整頁能換色。
4. `node skills/designweave/scripts/search.mjs "配色"` 命中 `theme`。以 `node skills/designweave/scripts/cases.mjs "#1C5144"` 查得 `no-match / no-task`。[案例編目](../../tools/catalog.py) 未輸出完整 design 欄位，[案例排名](../../skills/designweave/scripts/cases.mjs) 需要動作匹配。現有目錄 108,706 bytes，編目上限 256 KiB。
5. [獨立評分](../../benchmarks/design/assess.mjs) 有限定配對的對比檢查，[公開檢查](../../skills/designweave/scripts/check.mjs) 涵蓋鍵盤焦點等行為。這些證據只涉及指定問題，未對 81 案宣告無障礙合規。

[回到研究索引](README.md) · [配色系統規劃](../planning/colors/index.html)
