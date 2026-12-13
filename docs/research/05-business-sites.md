# 企業官網與 SaaS 的八個設計參考

2026-12-13 查閱八個品牌的公開官網、產品頁與操作文件。下表左欄連到原始出處，中欄記錄觀察，右欄連到 DesignWeave 的獨立實作。這些網站未計入開源儲存庫數量。

## 企業官網

| 來源 | 值得參考的安排 | 在範例中如何驗證 |
| --- | --- | --- |
| [Vestas](https://www.vestas.com/en) | 首頁把陸域與離岸風力分成訪客可辨認的選項，場景能幫助讀者區分方案。 | [沿風能源](../../examples/aerfield/index.html)用海面與風機交代產業。選擇場址後，電源直接帶到試算頁，印出的提案列出用電量及比例。 |
| [Framery](https://framery.com/en/) | 產品系列用可容納人數說明不同辦公艙，讓採購者有型號之外的選擇依據。 | [序作辦公艙](../../examples/hushform/index.html)先依人數篩選，再並列外徑與價格。調整多個型號的數量，核對整批服務費。 |
| [Maersk 船期說明](https://www.maersk.com/support/faqs/how-to-find-schedules) | 起訖點、港口掛靠和指定船舶是不同的查詢入口。先分清使用者手上的條件。 | [泊程物流](../../examples/portlane/index.html)首頁分開船期搜尋和貨件追蹤。選較晚日期觸發空結果，再提前查詢，保留原本的港口。 |
| [IDEO 作品](https://www.ideo.com/work) | 作品目錄以具體客戶問題或改變簡介各案，讓讀者從情境找到服務。 | [餘白策略](../../examples/margin/index.html)從三種產業的現場觀察帶到不同工作坊。切換產業後，預約單使用相應的議程。 |

## SaaS

| 來源 | 值得參考的安排 | 在範例中如何驗證 |
| --- | --- | --- |
| [Linear 看板檢視](https://linear.app/docs/board-layout) | 看板和清單可以是同一組工作的不同檢視，切換時應保留工作內容。 | [Relay](../../examples/relay/index.html)在首頁放可開啟的任務。建立並指派後，在看板、清單和活動紀錄核對同一張任務。 |
| [PostHog 轉換漏斗](https://posthog.com/docs/product-analytics/funnels) | 讀者需要知道每一步流失多少人，以及統計使用的群體。 | [Signal](../../examples/signal/index.html)選手機與後七天。686 人發佈，占 5,710 位到站者的 12.0%，也占 2,284 位註冊者的 30.0%。切換分母時人數不變。 |
| [Intercom 共享收件匣](https://www.intercom.com/helpdesk/inbox) | 客服工具把收件、指派和團隊協作集中在對話脈絡內。 | [Sunday](../../examples/sunday/index.html)用不同底色、受眾文字與按鈕區分內部便條和回覆。切換信件再回來，兩種草稿應各自保留。 |
| [Tally](https://tally.so/) | 表單製作入口直接展示編輯與題型，降低理解填答方式的成本。 | [Foldform](../../examples/foldform/index.html)讓訪客在首頁先選答案，進編輯器再看即時預覽。只改配色保留回覆，改題或改追問條件分版統計。 |

## 使用範圍

參考的是資訊層級、版面重點與任務設計。右欄的情境、名稱、介面與數字為本機示範，不代表左欄品牌提供相同流程。未登入付費後台，也未比較真實服務效能。

沒有匯入來源網站的程式、文案、商標圖檔、照片或介面截圖。來源內容的權利由原權利人保有。專案使用的生成圖與截圖見[素材說明](../../THIRD_PARTY_NOTICES.md)，實作與驗收見[案例庫文件](../planning/cases/catalog.html#coverage)。
