# 影音製作與後台管理的操作參考

2026-12-14 查閱十份第一方公開文件或產品介紹。此處比較使用者在畫面中如何判斷狀態與完成操作，未安裝各產品或評估其效能。Odoo 使用官方文件的搜尋摘要。以下連結指向線上版本，內容可能隨產品更新。

## 影音製作

| 參考資料 | 值得觀察的做法 | DesignWeave 的取捨 |
| --- | --- | --- |
| [OBS Studio 工作室模式](https://obsproject.com/kb/OBS-Studio-Overview) | 先修改預覽場景，確認後執行轉場，觀眾只看見播出結果。 | [Cuecast](../../examples/cuecast/index.html) 把預覽與播出分成兩個視窗，選機位只影響預覽。 |
| [Blackmagic Design ATEM](https://www.blackmagicdesign.com/products/atemtelevisionstudio/features) | 多畫面監看讓導播同時掌握來源，直切與混合轉場的時序不同。 | 四個虛構演出鏡位使用靜態圖。混合期間鎖住切換控制，另設字卡與輸出檢查頁。 |
| [Kdenlive 剪輯手冊](https://docs.kdenlive.org/en/cutting_and_assembling/editing.html) | 在時間軸切分素材，調整片段邊界，再決定保留的內容。 | [Cutline](../../examples/cutline/index.html) 以整數影格記錄片段。入點包含、出點不包含，畫面、字幕與剪輯單共用相同邊界。 |
| [StudioBinder 拍攝清單](https://www.studiobinder.com/shot-list-software/) | 讓劇組能從鏡頭圖像、拍攝規格和清單整理工作。 | [Takebook](../../examples/takebook/index.html) 用固定鏡號連結分鏡、待拍清單、預演與通告單，重排後仍能找回註記。 |
| [Ardour 混音通道](https://manual.ardour.org/ardours-interface/audio-midi-mixer-strips/) | 各音軌在一致位置提供聲像、推桿及獨聽等控制。 | [Mixroom](../../examples/mixroom/index.html) 用四條合成音軌示範左右聲道、獨聽與靜音。快照與 WAV 輸出使用同一組參數。 |

## 後台管理

| 參考資料 | 值得觀察的做法 | DesignWeave 的取捨 |
| --- | --- | --- |
| [Filament 資料表](https://filamentphp.com/docs/5.x/tables/overview) | 清單支援欄位、搜尋、篩選與列操作。 | [Stockroom](../../examples/stockroom/index.html) 在每列放單品盤點。手機把表格換成附欄名的卡片，保留商品編號。 |
| [Shopify 分批收貨](https://help.shopify.com/en/manual/inventory-and-locations/inventory-transfers/receiving-and-managing-transfers) | 收貨時將接受、拒收與尚未驗收的數量分開處理。 | 只有實收會增加現有庫存，實收和拒收一起扣減待收數。同頁保留其他品項尚未提交的輸入。 |
| [Odoo 資源排程](https://www.odoo.com/documentation/master/applications/services/planning.html) | 排程依資源展開，已發布與未發布有不同標記。 | [Daymark](../../examples/daymark/index.html) 將同一空間的時段衝突、尚未發布的草稿與公開班表分開。虛線表示草稿，核對頁另列增刪明細。 |
| [Directus 存取控制](https://directus.io/docs/guides/auth/access-control) | 權限可按資源和動作檢視，角色可組合多項政策。 | [Gatehouse](../../examples/gatehouse/index.html) 採較簡單的單一角色模型，使用自訂的檢視、編輯、發布三級包含關係。可預覽成員套用後的結果。 |
| [Grafana 儀表板](https://grafana.com/docs/grafana/latest/visualizations/dashboards/use-dashboards/) | 時間範圍與篩選條件會影響儀表板的判讀。 | [Pulsegrid](../../examples/pulsegrid/index.html) 讓折線和歷史格共用時間範圍。結案只更新告警佇列，原先的延遲尖峰仍可查。 |

## 素材與限制

各產品的品牌、原始畫面、程式與素材權利屬於各自權利人。本次僅整理設計方法和連結，沒有重製上游介面或匯入第三方素材。演出、海岸、紅傘與商品圖以 OpenAI imagegen 生成，聲音由本機程式合成。使用者自行選取的短片只在該分頁預覽，未收進專案。詳見[授權與來源](../../THIRD_PARTY_NOTICES.md)。

設計取捨可從[案例庫目錄](../planning/cases/catalog.html#coverage)對照。受測範圍為離線互動與檔案輸出，沒有直播推流、影片編碼、資料庫、真實授權或監控服務。
