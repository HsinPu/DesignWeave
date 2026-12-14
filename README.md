# DesignWeave

DesignWeave 是給程式助手使用的前端設計 Skill。它能依現有設計規範建立或修改介面，協助重現操作問題、檢查其他頁面有沒有受到影響，也能只審查、列出證據，或整理專案的 `DESIGN.md`。

**1.9.0** · [MIT](LICENSE) · [變更紀錄](CHANGELOG.md) · [研究資料](docs/research/README.md) · [架構規劃](docs/planning/index.html) · [案例庫架構](docs/planning/cases/index.html)

## 先看風格

[開啟風格圖鑑](examples/index.html) · [比較操作狀態](#瀏覽和安裝完整案例包) · [開發與驗證](#開發與驗證)

收錄 **31 個網站與工作區，共 182 個可切換的頁面視圖**。下載原始碼後直接開啟 `examples/index.html`。若已有 `DesignWeave-1.9.0-sites.zip`，請完整解壓再開啟最外層的 `index.html`。不需要伺服器或安裝 Skill。GitHub 檔案頁可看截圖，互動請使用本機瀏覽器。

先選「影音製作」或「後台管理」，再切換桌面與手機。保留舊分類的分頁請重新整理，再選新分類或「全部」。點截圖看整頁，按左右鍵換作品。點「進入網站」或「開啟工作區」從首頁開始，也能用卡片下方共 89 個捷徑直接進入內頁。每站使用獨立 HTML 入口，支援網址片段與瀏覽器上一頁。

### 影音製作

| 雙屏導播 | 多軌剪輯 | 手繪分鏡 | 硬體混音 |
| --- | --- | --- | --- |
| [![Cuecast・現場導播台的桌面截圖](examples/previews/cuecast-desktop.webp)](examples/previews/cuecast-desktop.webp) | [![Cutline・影片剪輯台的桌面截圖](examples/previews/cutline-desktop.webp)](examples/previews/cutline-desktop.webp) | [![Takebook・導演分鏡本的桌面截圖](examples/previews/takebook-desktop.webp)](examples/previews/takebook-desktop.webp) | [![Mixroom・四軌混音台的桌面截圖](examples/previews/mixroom-desktop.webp)](examples/previews/mixroom-desktop.webp) |
| [Cuecast・現場導播台](examples/cuecast/index.html) · [手機](examples/previews/cuecast-mobile.webp) | [Cutline・影片剪輯台](examples/cutline/index.html) · [手機](examples/previews/cutline-mobile.webp) | [Takebook・導演分鏡本](examples/takebook/index.html) · [手機](examples/previews/takebook-mobile.webp) | [Mixroom・四軌混音台](examples/mixroom/index.html) · [手機](examples/previews/mixroom-mobile.webp) |
| 預選四個機位、直切或混合、套用字卡 | 匯入本機短片、切割、裁切與匯出字幕 | 調整鏡次與秒數、預演、列印通告 | 獨聽、調音量與聲像、編曲並輸出 WAV |

Cuecast 用四張定格圖排練導播，按 `1` 到 `4` 預選，再點「CUT」播出。Cutline 內建四張定格圖，也能匯入瀏覽器可解碼、具有時長資訊且最長 10 分鐘的本機短片。移動播放頭按 `S` 分割，修改字幕後按「套用片段」。可下載 SRT 字幕和 JSON 剪輯單，未提供成片轉檔。Mixroom 使用合成聲音，按播放後才會出聲。

### 後台管理

| 倉儲後台 | 柔彩排程 | 權限矩陣 | 深色監控 |
| --- | --- | --- | --- |
| [![Stockroom・山集庫存管理的桌面截圖](examples/previews/stockroom-desktop.webp)](examples/previews/stockroom-desktop.webp) | [![Daymark・場地排程的桌面截圖](examples/previews/daymark-desktop.webp)](examples/previews/daymark-desktop.webp) | [![Gatehouse・角色權限管理的桌面截圖](examples/previews/gatehouse-desktop.webp)](examples/previews/gatehouse-desktop.webp) | [![Pulsegrid・服務監控的桌面截圖](examples/previews/pulsegrid-desktop.webp)](examples/previews/pulsegrid-desktop.webp) |
| [Stockroom・山集庫存管理](examples/stockroom/index.html) · [手機](examples/previews/stockroom-mobile.webp) | [Daymark・場地排程](examples/daymark/index.html) · [手機](examples/previews/daymark-mobile.webp) | [Gatehouse・角色權限管理](examples/gatehouse/index.html) · [手機](examples/previews/gatehouse-mobile.webp) | [Pulsegrid・服務監控](examples/pulsegrid/index.html) · [手機](examples/previews/pulsegrid-mobile.webp) |
| 低庫存篩選、分批驗收與盤點 | 檢查撞期、改期、核對並發布班表 | 調整角色權限、預覽成員視角與查異動 | 查趨勢與告警、指派負責人並結案 |

後台操作使用分頁內的示範資料，重新整理即可重設。班表發布、角色授權和告警處理均為本機模擬。各案例的參考資料與設計取捨見[影音製作與後台管理研究](docs/research/06-production-admin.md)。

### 企業官網

| 海上風場 | 工業型錄 | 海運調度 | 顧問誌 |
| --- | --- | --- | --- |
| [![Aerfield・沿風能源的桌面截圖](examples/previews/aerfield-desktop.webp)](examples/previews/aerfield-desktop.webp) | [![Hushform・序作辦公艙的桌面截圖](examples/previews/hushform-desktop.webp)](examples/previews/hushform-desktop.webp) | [![Portlane・泊程物流的桌面截圖](examples/previews/portlane-desktop.webp)](examples/previews/portlane-desktop.webp) | [![Margin・餘白策略的桌面截圖](examples/previews/margin-desktop.webp)](examples/previews/margin-desktop.webp) |
| [Aerfield・沿風能源](examples/aerfield/index.html) · [手機](examples/previews/aerfield-mobile.webp) | [Hushform・序作辦公艙](examples/hushform/index.html) · [手機](examples/previews/hushform-mobile.webp) | [Portlane・泊程物流](examples/portlane/index.html) · [手機](examples/previews/portlane-mobile.webp) | [Margin・餘白策略](examples/margin/index.html) · [手機](examples/previews/margin-mobile.webp) |
| 篩選風場、調整目標、列印綠電提案 | 依人數選型、比較規格、試算詢價單 | 查船期、收藏航程、追蹤模擬貨件 | 依產業找案例、調整工作坊預約 |

### SaaS

| 協作看板 | 深色數據 | 插畫客服 | 撞色表單 |
| --- | --- | --- | --- |
| [![Relay・專案協作的桌面截圖](examples/previews/relay-desktop.webp)](examples/previews/relay-desktop.webp) | [![Signal・產品分析的桌面截圖](examples/previews/signal-desktop.webp)](examples/previews/signal-desktop.webp) | [![Sunday・共享客服信箱的桌面截圖](examples/previews/sunday-desktop.webp)](examples/previews/sunday-desktop.webp) | [![Foldform・表單工房的桌面截圖](examples/previews/foldform-desktop.webp)](examples/previews/foldform-desktop.webp) |
| [Relay・專案協作](examples/relay/index.html) · [手機](examples/previews/relay-mobile.webp) | [Signal・產品分析](examples/signal/index.html) · [手機](examples/previews/signal-mobile.webp) | [Sunday・共享客服信箱](examples/sunday/index.html) · [手機](examples/previews/sunday-mobile.webp) | [Foldform・表單工房](examples/foldform/index.html) · [手機](examples/previews/foldform-mobile.webp) |
| 建任務、指派同事、切換看板與清單 | 查趨勢、改漏斗分母、重開報表 | 分派信件、寫便條、回覆與結案 | 編輯問卷、條件追問、分版看統計 |

### 生活風格

| 義式餐桌 | 戶外紀實 | 建築編輯 | 紙本拼貼 |
| --- | --- | --- | --- |
| [![Tavola 的義式餐桌](examples/previews/tavola-desktop.webp)](examples/previews/tavola-desktop.webp) | [![野岸的海崖步道](examples/previews/wild-coast-desktop.webp)](examples/previews/wild-coast-desktop.webp) | [![FORMA 的海邊住宅](examples/previews/forma-desktop.webp)](examples/previews/forma-desktop.webp) | [![紙上島的海邊書店](examples/previews/paper-isle-desktop.webp)](examples/previews/paper-isle-desktop.webp) |
| [Tavola 義式小館](examples/tavola/index.html) · [手機](examples/previews/tavola-mobile.webp) | [野岸步道計畫](examples/wild-coast/index.html) · [手機](examples/previews/wild-coast-mobile.webp) | [FORMA 方序建築](examples/forma/index.html) · [手機](examples/previews/forma-mobile.webp) | [紙上島書店](examples/paper-isle/index.html) · [手機](examples/previews/paper-isle-mobile.webp) |
| 挑菜、試算、查席次、修改訂位 | 篩選路線、讀高度圖、排行程、勾選裝備 | 看專案、帶入設計參考、列印空間需求單 | 搜尋三篇短篇、翻頁、收藏續讀、報名共讀 |

### 影像主視覺

| 山林攝影 | 普普撞色 | 霓虹光影 |
| --- | --- | --- |
| [![霧棲山居的山林攝影桌面截圖](examples/previews/mist-lodge-desktop.webp)](examples/previews/mist-lodge-desktop.webp) | [![SUNZIP 甜橙氣泡飲的普普撞色桌面截圖](examples/previews/sunzip-desktop.webp)](examples/previews/sunzip-desktop.webp) | [![Nightwave 試聽室的霓虹光影桌面截圖](examples/previews/night-wave-desktop.webp)](examples/previews/night-wave-desktop.webp) |
| [霧棲山居](examples/mist-lodge/index.html) · [手機](examples/previews/mist-lodge-mobile.webp) | [SUNZIP 甜橙氣泡飲](examples/sunzip/index.html) · [手機](examples/previews/sunzip-mobile.webp) | [Nightwave 試聽室](examples/night-wave/index.html) · [手機](examples/previews/night-wave-mobile.webp) |

霧棲山居可選客房、查空房、安排早餐接駁和散步。SUNZIP 可調整飲料配方、混搭包裝、試算運費及模擬結帳。Nightwave 提供三段本機合成的短曲、收藏和佇列排序。另有[插畫、服務網站與工作介面](#範例與設計規則)。

所有畫面由 Chromium 實際截取，[部分影像](THIRD_PARTY_NOTICES.md)由 AI 生成。資料、庫存、預訂、表單與交易均為本機示範，請使用虛構資料。書店會嘗試在瀏覽器儲存書架與頁碼，其他操作重新整理後重設。互動需要 JavaScript。

## 快速開始

只想使用 Skill 時，解壓縮 `DesignWeave-1.9.0-skill.zip`，將整個 `designweave` 資料夾放入目標專案的 `.agents/skills/`。確認入口是 `.agents/skills/designweave/SKILL.md`，不要覆蓋既有同名目錄。手動副本需自行備份和移除。

重新載入宿主或開新對話後，可直接指定技能。文字指令不需要 npm，實際操作能力依宿主工具和權限而定。

| 用途 | 請求範例 |
| --- | --- |
| 建立 | `$designweave 設計展覽預約頁，讓訪客選場、選票、返回修改及確認模擬預約。` |
| 修復 | `$designweave 修正手機版操作列溢出，保留桌面與其他頁面的匯出行為。` |
| 審查 | `$designweave 只審查結帳流程的鍵盤可用性，列出位置和依據，不改檔案。` |
| 設計整理 | `$designweave 核對操作列的共用規則與頁面例外，先給我 DESIGN.md 差異預覽。` |

## 用原始碼包管理安裝

若需要升級和回退，選用 `DesignWeave-1.9.0-source.zip` 或這份儲存庫。從來源根目錄執行命令，將範例路徑換成現有專案根目錄。安裝工具使用 Node.js 22 以上，無需另裝套件。

```sh
node tools/install.mjs install "../my-project"
node tools/install.mjs status "../my-project"
```

安裝前會檢查技能來源清單及雜湊。請選用可信的來源，核對下載檔和 `SHA256SUMS.txt`。清單用於檢查完整性，未提供發布者數位簽章。

| 後續操作 | 行為 |
| --- | --- |
| `node tools/install.mjs upgrade "../my-project"` | 從較新版本的來源執行，保留上一版 |
| `node tools/install.mjs rollback "../my-project"` | 回到上一版，使用一次後清除回退資料 |
| `node tools/install.mjs remove "../my-project"` | 移除管理工具安裝的 Skill 及備份，保留專案文件和驗收資料 |

工具在專案的 `.agents/` 內暫存與替換檔案。勿同時修改安裝目錄，並保留其中的 `.designweave.json`。手動副本、修改過的檔案、額外內容、連結或損壞的安裝紀錄會中止操作。

## 選用工具與範例

### 查詢設計建議

在來源根目錄試用 `node skills/designweave/scripts/search.mjs "售罄票券顏色太淡"`。安裝後從目標專案執行時，把 `skills/designweave` 換成 `.agents/skills/designweave`。文字上限 160 字，離線回傳最多三筆建議、來源及限制。若專案已有明確規則，優先遵守該規則。傳入 `--project-rule` 可跳過建議。

### 離線找設計案例

案例功能採明確選用。可向助手說「用 DesignWeave 的案例庫比較手機選場，說明打算參考的狀態和如何驗證」。沒有完整包時，Skill 會使用內建的 31 案索引。

```sh
node skills/designweave/scripts/cases.mjs "手機版陶藝工作坊報名，按地點篩選，查詢失敗可重試，選場時辨識額滿，核對材料費，返回保留選擇，淺色"
```

輸出為本機 JSON。上例依序選用展覽預約的場次、購物袋的費用明細與訂單篩選的重試。每案提供採用限制、命中理由和可追查的狀態。裝置、動作與排除條件可用 [JSON 格式](skills/designweave/references/cases.md) 指定。工具唯讀，不需要第三方相依套件。只有摘要時不能當成看過原作。

**影音製作與後台管理**　可查「導演台切換鏡位」、「影片剪輯與匯出字幕」、「分鏡表與通告單」、「混音台匯出音訊」、「庫存管理與到貨驗收」、「場地排程與時段衝突」、「角色權限與稽核記錄」或「監控儀表板與告警認領」。單看分類請用風格圖鑑，查詢工具需要辨識到具體任務。

**企業與 SaaS 查詢範例**　試試「辦公艙規格比較與詢價單」、「海運查船期與貨態追蹤」、「SaaS 專案看板與指派任務」或「共享信箱分派信件與內部便條」。可從[設計參考](docs/research/05-business-sites.md)查閱各案的任務由來。

**圖片案例的查詢範例**　可試 `node skills/designweave/scripts/cases.mjs "手機旅宿查詢空房，客滿改查日期"`、`"氣泡飲商品頁切換規格，加入購物袋"` 或 `"音樂播放器切換曲目，調整播放進度"`。也能查「餐廳訂位剩餘座位」、「步道篩選與裝備清單」、「建築作品集篩選作品、洽談專案」或「書店搜尋書名與收藏頁碼」。純看風格時，直接開[圖鑑](examples/index.html)。

**採用範圍**　目錄 1.1.0 的[本機比較](docs/planning/cases/roadmap.html#results)中，原流程、只讀摘要、完整案例分別通過 20、21、20 次，各組 24 次。未達預設啟用門檻。這是固定元件與單一模型的結果。使用者可按需啟用案例，原有設計、建議、修復和審查流程不依賴圖庫。

### 瀏覽和安裝完整案例包

解開 `DesignWeave-cases-1.5.0.zip` 到獨立目錄，直接開啟 `index.html`。收錄 31 案共 180 個狀態、360 張核准畫面。完整包約 102.2 MiB，若只想操作網站，可用約 19.5 MiB 的輕量網站集。可以篩選、比較兩到三個案例、檢視雙尺寸狀態和程式片段，再依「重現方式」操作模擬頁。不需要伺服器。停用 JavaScript 仍可閱讀詳頁和圖片。

要讓助手讀取完整案例，從**可信任且配對的原始碼包**執行下列命令。案例包工具使用 Python 3.10 以上標準函式庫。將範例路徑換成現有專案及 ZIP 位置。

```sh
python tools/cases.py preview "../my-project" "dist/DesignWeave-cases-1.5.0.zip"
python tools/cases.py install "../my-project" "dist/DesignWeave-cases-1.5.0.zip"
python tools/cases.py status "../my-project"
node skills/designweave/scripts/cases.mjs --project "../my-project" --state filters/retry "手機訂單篩選與重試"
```

`preview` 唯讀。安裝在目標的 `.designweave/cases/`，獨立於 Skill。先看預覽中的版本與摘要，確認來源及 `.sha256`。工具比對發行清單，沒有發布者數位簽章。手動解開的網頁不由管理工具接管。`status` 顯示與**目前執行工具的來源索引**是否相符，實際讀取仍依助手使用的 Skill 版本校驗。

| 動作 | 用法 |
| --- | --- |
| 使用新版來源升級 | `python tools/cases.py upgrade "../my-project" "新版案例包.zip"` |
| 與前一版互換 | `python tools/cases.py rollback "../my-project"` |
| 只移除未修改的受管案例 | `python tools/cases.py remove "../my-project"` |

升級中斷時先檢查狀態，勿自行覆蓋已修改或被鎖定的目錄。撤回資訊需隨可信來源更新，舊離線副本無法自動得知撤回。錯版或缺包仍可使用完整性檢查通過的摘要。未提供 `--project` 時不會查找專案的案例包。

### 重跑前端驗收

先依下方開發步驟準備 Playwright 及 Chromium，從來源根目錄執行下列命令。範例已是正常版本，可直接重跑。實際修復時，在兩次量測之間修改目標程式。每次使用新的證據目錄。

```sh
node skills/designweave/scripts/check.mjs capture examples/ledger/check.json .artifacts/before
node skills/designweave/scripts/check.mjs verify examples/ledger/check.json .artifacts/after .artifacts/before
```

[瀏覽器檢查說明](skills/designweave/references/browser.md)包含 JSON 格式、斷言、保護範圍和網路限制。可指定本機靜態檔案或隔離的本機測試站。工具只做量測，修改程式與是否繼續修復由使用 Skill 的 Agent 按證據決定。證據目錄含截圖，不要上傳私人資料。

### 範例與設計規則

| 插畫與海報 | 工作介面 |
| --- | --- |
| [![潮間帶的幾何海報桌面截圖](examples/previews/exhibition-desktop.webp)](examples/previews/exhibition-desktop.webp) | [![分格素材庫的深色多欄桌面截圖](examples/previews/file-desk-desktop.webp)](examples/previews/file-desk-desktop.webp) |
| [潮間帶](examples/exhibition/index.html) · 幾何海報 · [手機](examples/previews/exhibition-mobile.webp) | [分格素材庫](examples/file-desk/index.html) · 深色多欄 · [手機](examples/previews/file-desk-mobile.webp) |
| [![島的側影的復古版畫桌面截圖](examples/previews/folio-desktop.webp)](examples/previews/folio-desktop.webp) | [![流光筆記的柔和留白桌面截圖](examples/previews/assistant-desktop.webp)](examples/previews/assistant-desktop.webp) |
| [島的側影](examples/folio/index.html) · 復古版畫 · [手機](examples/previews/folio-mobile.webp) | [流光筆記](examples/assistant/index.html) · 柔和留白 · [手機](examples/previews/assistant-mobile.webp) |
| [![小暑花房的植物插畫桌面截圖](examples/previews/studio-desktop.webp)](examples/previews/studio-desktop.webp) | [![潮汐商行的密集表格桌面截圖](examples/previews/filters-desktop.webp)](examples/previews/filters-desktop.webp) |
| [小暑花房](examples/studio/index.html) · 植物插畫 · [手機](examples/previews/studio-mobile.webp) | [潮汐商行](examples/filters/index.html) · 密集表格 · [手機](examples/previews/filters-mobile.webp) |
| [![日常土器的暖色器物桌面截圖](examples/previews/market-cart-desktop.webp)](examples/previews/market-cart-desktop.webp) | [![輕舟的分步導覽桌面截圖](examples/previews/team-setup-desktop.webp)](examples/previews/team-setup-desktop.webp) |
| [日常土器](examples/market-cart/index.html) · 暖色器物 · [手機](examples/previews/market-cart-mobile.webp) | [輕舟](examples/team-setup/index.html) · 分步導覽 · [手機](examples/previews/team-setup-mobile.webp) |

[潮間帶](examples/exhibition/index.html)可將展間作品加入觀展清單，預約完成後併入票券頁。[潮汐商行](examples/filters/index.html)支援深色模式、訂單篩選、出貨與門市報表。在後台網址加上 `?original` 可對照舊流程，`?failure` 會模擬一次失敗。另可從[日常土器](examples/market-cart/index.html)逛商品、選早餐兩件組，驗證數量、庫存限制、取貨方式、核對與返回。所有資料均為本機示例。

| 其他原創案例 | 可試的操作 |
| --- | --- |
| [島的側影](examples/folio/index.html) | 鍵盤讀作品故事、關閉回到縮圖、選尺寸和整理委託單、[缺圖示範](examples/folio/index.html?missing=1) |
| [小暑花房](examples/studio/index.html) | 從花作試算費用、帶入方案、補填錯誤欄位 |
| [輕舟](examples/team-setup/index.html) | 切換唯讀、保留角色、接受或撤回邀請、檢視活動紀錄 |
| [流光筆記](examples/assistant/index.html) | 停止模擬串流、保留草稿、重送、查來源、保存回覆與追蹤待辦 |
| [分格](examples/file-desk/index.html) | 搜尋預覽、加星號、跨資料夾多選、批次移除、逐筆還原與復原 |

每案都有自己的 `check.json`，共用 `examples/site.css` 和 `examples/site.js`，請保留上層目錄。以下三份可直接試跑。

```sh
node skills/designweave/scripts/check.mjs verify examples/exhibition/check.json .artifacts/booking
node skills/designweave/scripts/check.mjs verify examples/filters/check.json .artifacts/filters
node skills/designweave/scripts/check.mjs verify examples/market-cart/check.json .artifacts/cart
```

用 [DESIGN.md 指南](skills/designweave/references/memory.md)的 JSON 範例，把已核准的規則存成 `rule.json`。執行 `node skills/designweave/scripts/design.mjs DESIGN.md rule.json` 預覽。確認範圍後才附加 `--apply 預覽識別碼`。更新含 YAML 檔首的文件需要專案提供 yaml 2.x。手動改過的受管區塊、預覽後的來源變更與不支援的 YAML 會中止寫入。

## 支援範圍與權限

- 已在 Windows 上驗證 Codex CLI 0.177.3 的發現與明確載入，以及 Chromium 中的 HTML、CSS、JavaScript 範例和一個 React 19.3.1 報表元件。使用固定本機回應測得明確指定 8/8 載入，未指定時首個請求 0/8 含正文。模型後續自然選用未知。
- 只在可信任的專案中執行工具。檢查腳本會載入目標專案提供的套件及頁面程式，並在指定新目錄寫入報告與截圖。使用隔離資料和模擬動作。請勿提交憑證、私人頁面或未去識別化的紀錄。
- 驗收限於指定案例。沒有瀏覽器或缺少必要資料時應列為未驗證。缺少必要的樣式、圖片、腳本或字型時，報告會列出未載入的種類。自動化結果不能代表所有裝置、輔助科技或真人偏好。詳見[實測、預試與重跑指南](benchmarks/README.md)。

## 開發與驗證

在專案根目錄使用 Node.js 22 以上及 npm。本機已測 Windows 10、Node.js 24、Playwright 1.64.1。首次取得依賴和 Chromium 需要網路或已有快取。

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm test
```

`npm run calibrate` 單獨執行案例 A。開啟[訂單頁](examples/ledger/orders.html)或[客戶頁](examples/ledger/customers.html)可操作正常版。所有匯出只發出本機模擬事件。

評分工具逐次載入獨立頁面，測試兩頁、三種尺寸及滑鼠與鍵盤。比較按鈕初始位置、焦點、匯出次數、CSV 選取內容，以及客戶頁和桌面版的畫面與位置。每次在相同瀏覽器由只讀正常範例產生對照，不用候選版本更新基準。詳細報告和圖片寫入 `.artifacts/`，不進 Git。沒有瀏覽器時不會判定成功。

- `npm run check:host` 另需 Codex CLI。它在隔離專案使用本機固定回應，不需要登入或付費模型。用安裝後的工具執行 12 組靜態頁操作並驗證移除。
- 可選用 `npm --prefix benchmarks/react ci --ignore-scripts` 後執行 `npm run check:host -- --react`，增加 React 19.3.1 單頁元件的控制項、非同步狀態與重新渲染測試。React 只驗證此案例。其他框架、宿主、瀏覽器、實體裝置與螢幕閱讀器尚未驗證。
- `npm run bench:search` 可離線重跑檢索。另以本機模型執行 `npm run bench:advice` 可重跑票券對比實驗。

### 維護原創案例

案例描述位於 `library/cases/`，實作與驗收計畫在 `examples/`。檢查案例需要 Python 3.10 以上、[開發相依套件](tools/requirements.txt)與前述 Playwright 環境。安裝 Skill 無需這些套件。

```sh
python -m pip install -r tools/requirements.txt
python tools/library.py check
npm run test:library
npm run check:catalog
npm run check:previews
npm run bench:cases
npm run bench:design
python tools/library.py capture .artifacts/review-01
python tools/library.py verify .artifacts/review-01
```

`npm run bench:design` 僅重算已存的比較結果。使用本機模型重新抽樣和產生比較頁，請參考[試驗說明](benchmarks/README.md)。

每次擷取請用新目錄。先比對輸出、畫面、授權、來源和版本。瀏覽器或字型不同可能改變 PNG 的位元組，校驗失敗請分開保留結果。新增或改版時，將對應描述設為 `review`、調整案例版本，以 `--ids` 限定重跑的案例。人工或工具審查者確認後才執行 `python tools/library.py approve .artifacts/review-01 --ids market-cart --reviewer 名稱`。已核准版本不會就地重寫。

**維護預覽圖**　核准畫面後，`python tools/previews.py build .artifacts/review-01` 使用本機 FFmpeg 的 libwebp 編碼初始畫面。再執行 `npm run check:previews` 檢查預覽、來源與圖鑑是否成套。不同的既有圖片會中止建置，改版時先審查並備份要更換的圖檔。一般瀏覽與校驗不需要 FFmpeg。

### 重建壓縮包

打包另需 Python 3.10 以上的標準函式庫。解壓完整原始碼包，在乾淨目錄依上方步驟安裝及測試，再執行以下命令。

```sh
npm run test:release
npm run build
python tools/release.py --verify
```

`dist/` 會產生 Skill、輕量網站集、原始碼三個 ZIP 及 `SHA256SUMS.txt`。用同一份來源重建後可直接比較兩份校驗檔。Windows 亦可用 `Get-FileHash -Algorithm SHA256 -Path .\dist\*.zip` 檢查。

完整案例包另外建置，校驗檔為 `DesignWeave-cases-1.5.0.sha256`。從已有的核准截圖目錄重建，或用可信案例包解開後含 `previews/` 的目錄代替 `.artifacts/review-01`。不同環境重新截圖可能無法符合既有核准值。

```sh
python tools/build_cases.py build .artifacts/review-01
python tools/build_cases.py verify .artifacts/review-01
npm run test:packs
npm run test:gallery -- dist/DesignWeave-cases-1.5.0
npm run test:bundle -- dist/DesignWeave-cases-1.5.0.zip
```

## 閱讀文件

| 目的 | 入口 |
| --- | --- |
| 查公開專案、原始碼、授權與參考價值 | [研究索引](docs/research/README.md) · [原先四案](docs/research/01-landscape.md) · [設計工具](docs/research/02-design-skills.md) · [評測工具](docs/research/03-verification.md) · [預製案例研究](docs/research/04-case-libraries.md) · [企業與 SaaS](docs/research/05-business-sites.md) |
| 檢視系統架構、開發順序與測試計畫 | [規劃總覽](docs/planning/index.html) · [系統架構](docs/planning/architecture.html) · [開發路線](docs/planning/roadmap.html) · [驗收與實驗](docs/planning/evaluation.html) |
| 閱讀設計案例庫架構與驗收規劃 | [案例庫架構](docs/planning/cases/index.html) · [案例製作與格式](docs/planning/cases/catalog.html) · [AI 選案試算](docs/planning/cases/selection.html#walkthrough) · [分發與驗收](docs/planning/cases/roadmap.html) · [交付決策](docs/planning/cases/roadmap.html#results) |

**離線閱讀**　保留完整目錄，以瀏覽器開啟 `docs/planning/index.html`。原版規劃和 `cases/` 下的案例庫文件各四頁，使用本機樣式，不需要伺服器或安裝套件。若 GitHub 顯示 HTML 原始碼，請下載完整儲存庫後在本機開啟。研究頁是 Markdown，可在 GitHub 或支援 Markdown 的編輯器閱讀。

## 貢獻與支援

新增資料時請附原始來源、查閱日期、版本與適用範圍。若有實測，請附重現步驟、環境、失敗案例與限制，並移除敏感資訊。開發提案與研究證據分開維護。

回報問題時請附版本、作業系統、宿主、最小重現步驟、預期與實際結果。若儲存庫開放 Issues，可在該處附上去識別的報告。修改技能時請閱讀[維護規範](AGENTS.md)，並保留正常案例與已知故障的測試。

## 授權

DesignWeave 的原創內容採用 [MIT](LICENSE)。第三方依賴及外部研究來源見[授權與來源清單](THIRD_PARTY_NOTICES.md)。
