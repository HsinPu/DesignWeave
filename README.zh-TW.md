# DesignWeave

[English](README.md) · 繁體中文 · [1.122.2](CHANGELOG.md) · [MIT](LICENSE)

DesignWeave 是給程式助理用的前端設計 Skill。你可以請它做出能操作的網頁、比較改版方案，或檢查改版後原本的操作還能不能用。

> $designweave 幫我重排手機版的主機清單。讀不到數值時顯示「無資料」，不要顯示 0。重試後要保留我選的主機，桌機版維持原樣。

[![Beacon 監控台：三座機房、九台主機的運作狀態](examples/previews/beacon-desktop.webp)](examples/previews/beacon-desktop.webp)

[Beacon 手機版](examples/previews/beacon-mobile.webp) · [會員登入頁](examples/previews/cove-desktop.webp) · [影片剪輯介面](library/flagships/cut/previews/mobile.webp)

## 先試玩案例

下載專案 ZIP，完整解壓縮後，用瀏覽器開啟最外層的 [index.html](index.html)。直接在 GitHub 點開只會看到原始碼。案例可離線操作，不用架伺服器，也不用先裝 Skill。

圖庫收錄 **86 個可操作的網站**、[16 份 HTML 規格書](gallery/specs/index.html)和 **120 套配色**。可以先打開 [Beacon](examples/beacon/index.html)，選一台主機，到「事件值班室」完成交班，再回首頁打開剛存的交班單。案例中的資料和服務都是模擬的。

## 安裝到你的專案

使用 Node.js 22 以上版本，在 DesignWeave 根目錄執行以下指令。把 `../my-project` 換成你現有的專案路徑。

```sh
node tools/install.mjs install "../my-project"
node tools/install.mjs status "../my-project"
```

也可以手動把整個 [skills/designweave](skills/designweave) 複製到目標專案的 `.agents/skills/designweave`。若已有同名資料夾，請先備份。確認 `.agents/skills/designweave/SKILL.md` 存在後，在 Codex 等支援 Skill 的程式助理中開新對話。

## 可以這樣下指令

| 用途 | 範例 |
| --- | --- |
| [製作網頁](skills/designweave/references/create.md) | `$designweave 做一個訂票頁。返回修改票數時，要保留已選的座位。` |
| [只檢查、不改檔](skills/designweave/references/qa.md) | `$designweave 試著只用鍵盤完成結帳，列出焦點卡住的位置，不要改檔案。` |
| [比較改版方案](skills/designweave/references/redesign.md) | `$designweave 做三個能操作的手機版派單畫面供我比較。只改副本，保留原站。` |
| [撰寫規格書](skills/designweave/references/spec-writing.md) | `$designweave 把結帳流程寫成離線 HTML 規格書，列出付款失敗、重試流程和驗收條件。` |

實際操作網頁需要程式助理有瀏覽器權限。[全自動優化](skills/designweave/references/auto-optimize.md)會保留原有風格，一般專案只改副本。套用前請先看前後對照，確認哪些流程還沒測過。詳見[實測結果](docs/research/28-auto-optimization-evaluation.md)。

[Skill 使用指南](skills/designweave/SKILL.md) · [配色查詢](skills/designweave/references/colors.md) · [研究資料](docs/research/README.md) · [開發規劃（離線 HTML）](docs/planning/index.html) · [第三方授權](THIRD_PARTY_NOTICES.md)

<details>
<summary>展開 81 個網站的桌機與手機截圖索引</summary>

**伺服器監控**

- [Beacon・多機監控牆](examples/beacon/index.html) · [桌機](examples/previews/beacon-desktop.webp) · [手機](examples/previews/beacon-mobile.webp)
- [Hostline・主機對照表](examples/hostline/index.html) · [桌機](examples/previews/hostline-desktop.webp) · [手機](examples/previews/hostline-mobile.webp)
- [RACKBAY・機櫃巡檢](examples/rackbay/index.html) · [桌機](examples/previews/rackbay-desktop.webp) · [手機](examples/previews/rackbay-mobile.webp)
- [Meshview・區域連線地圖](examples/meshview/index.html) · [桌機](examples/previews/meshview-desktop.webp) · [手機](examples/previews/meshview-mobile.webp)
- [greenbar・GPU 叢集終端](examples/greenbar/index.html) · [桌機](examples/previews/greenbar-desktop.webp) · [手機](examples/previews/greenbar-mobile.webp)

**登入頁面**

- [Cove・旅人會員登入](examples/cove/index.html) · [桌機](examples/previews/cove-desktop.webp) · [手機](examples/previews/cove-mobile.webp)
- [Keyring・通行密鑰登入](examples/keyring/index.html) · [桌機](examples/previews/keyring-desktop.webp) · [手機](examples/previews/keyring-mobile.webp)
- [Daypost・郵件驗證碼](examples/daypost/index.html) · [桌機](examples/previews/daypost-desktop.webp) · [手機](examples/previews/daypost-mobile.webp)
- [Portico・企業單一登入](examples/portal/index.html) · [桌機](examples/previews/portal-desktop.webp) · [手機](examples/previews/portal-mobile.webp)
- [Hearth・家庭共讀登入](examples/hearth/index.html) · [桌機](examples/previews/hearth-desktop.webp) · [手機](examples/previews/hearth-mobile.webp)

**影音製作**

- [Chroma・逐鏡調色台](examples/chroma/index.html) · [桌機](examples/previews/chroma-desktop.webp) · [手機](examples/previews/chroma-mobile.webp)
- [Subtext・雙語字幕室](examples/subtext/index.html) · [桌機](examples/previews/subtext-desktop.webp) · [手機](examples/previews/subtext-mobile.webp)
- [Aircut・播客文字剪輯](examples/aircut/index.html) · [桌機](examples/previews/aircut-desktop.webp) · [手機](examples/previews/aircut-mobile.webp)
- [LUMOS・舞台燈控台](examples/lumos/index.html) · [桌機](examples/previews/lumos-desktop.webp) · [手機](examples/previews/lumos-mobile.webp)
- [Renderbay・算圖佇列](examples/renderbay/index.html) · [桌機](examples/previews/renderbay-desktop.webp) · [手機](examples/previews/renderbay-mobile.webp)
- [Cuecast・現場導播台](examples/cuecast/index.html) · [桌機](examples/previews/cuecast-desktop.webp) · [手機](examples/previews/cuecast-mobile.webp)
- [Cutline・影片剪輯台](examples/cutline/index.html) · [桌機](examples/previews/cutline-desktop.webp) · [手機](examples/previews/cutline-mobile.webp)
- [Takebook・導演分鏡本](examples/takebook/index.html) · [桌機](examples/previews/takebook-desktop.webp) · [手機](examples/previews/takebook-mobile.webp)
- [Mixroom・四軌混音台](examples/mixroom/index.html) · [桌機](examples/previews/mixroom-desktop.webp) · [手機](examples/previews/mixroom-mobile.webp)

**後台管理**

- [簽閱・費用審核台](examples/claims/index.html) · [桌機](examples/previews/claims-desktop.webp) · [手機](examples/previews/claims-mobile.webp)
- [街配・同城調度台](examples/dispatch/index.html) · [桌機](examples/previews/dispatch-desktop.webp) · [手機](examples/previews/dispatch-mobile.webp)
- [麥角・烘焙門市收銀](examples/counter/index.html) · [桌機](examples/previews/counter-desktop.webp) · [手機](examples/previews/counter-mobile.webp)
- [Shiftbook・員工班表](examples/shiftbook/index.html) · [桌機](examples/previews/shiftbook-desktop.webp) · [手機](examples/previews/shiftbook-mobile.webp)
- [Remit・收款對帳](examples/remit/index.html) · [桌機](examples/previews/remit-desktop.webp) · [手機](examples/previews/remit-mobile.webp)
- [Stockroom・山集庫存管理](examples/stockroom/index.html) · [桌機](examples/previews/stockroom-desktop.webp) · [手機](examples/previews/stockroom-mobile.webp)
- [Daymark・場地排程](examples/daymark/index.html) · [桌機](examples/previews/daymark-desktop.webp) · [手機](examples/previews/daymark-mobile.webp)
- [Gatehouse・角色權限管理](examples/gatehouse/index.html) · [桌機](examples/previews/gatehouse-desktop.webp) · [手機](examples/previews/gatehouse-mobile.webp)
- [Pulsegrid・服務監控](examples/pulsegrid/index.html) · [桌機](examples/previews/pulsegrid-desktop.webp) · [手機](examples/previews/pulsegrid-mobile.webp)

**企業官網**

- [STRATA・層野營造](examples/strataworks/index.html) · [桌機](examples/previews/strataworks-desktop.webp) · [手機](examples/previews/strataworks-mobile.webp)
- [Lenslab・光學模組選型](examples/lenslab/index.html) · [桌機](examples/previews/lenslab-desktop.webp) · [手機](examples/previews/lenslab-mobile.webp)
- [loopmill・再生材料樣板室](examples/loopmill/index.html) · [桌機](examples/previews/loopmill-desktop.webp) · [手機](examples/previews/loopmill-mobile.webp)
- [ARC / SPAN・橋梁設計研究所](examples/arcspan/index.html) · [桌機](examples/previews/arcspan-desktop.webp) · [手機](examples/previews/arcspan-mobile.webp)
- [Ember & Co.・餘燼咖啡供應](examples/roastery/index.html) · [桌機](examples/previews/roastery-desktop.webp) · [手機](examples/previews/roastery-mobile.webp)
- [Aerfield・沿風能源](examples/aerfield/index.html) · [桌機](examples/previews/aerfield-desktop.webp) · [手機](examples/previews/aerfield-mobile.webp)
- [Hushform・序作辦公艙](examples/hushform/index.html) · [桌機](examples/previews/hushform-desktop.webp) · [手機](examples/previews/hushform-mobile.webp)
- [Portlane・泊程物流](examples/portlane/index.html) · [桌機](examples/previews/portlane-desktop.webp) · [手機](examples/previews/portlane-mobile.webp)
- [Margin・餘白策略](examples/margin/index.html) · [桌機](examples/previews/margin-desktop.webp) · [手機](examples/previews/margin-mobile.webp)

**SaaS**

- [Dealroom・銷售漏斗](examples/dealroom/index.html) · [桌機](examples/previews/dealroom-desktop.webp) · [手機](examples/previews/dealroom-mobile.webp)
- [Slotty・跨時區會議](examples/slotty/index.html) · [桌機](examples/previews/slotty-desktop.webp) · [手機](examples/previews/slotty-mobile.webp)
- [Ledgerly・訂閱營收分析](examples/ledgerly/index.html) · [桌機](examples/previews/ledgerly-desktop.webp) · [手機](examples/previews/ledgerly-mobile.webp)
- [Babelly・介面翻譯平台](examples/polyglot/index.html) · [桌機](examples/previews/polyglot-desktop.webp) · [手機](examples/previews/polyglot-mobile.webp)
- [Flowkit・節點流程編輯器](examples/flowkit/index.html) · [桌機](examples/previews/flowkit-desktop.webp) · [手機](examples/previews/flowkit-mobile.webp)
- [Relay・專案協作](examples/relay/index.html) · [桌機](examples/previews/relay-desktop.webp) · [手機](examples/previews/relay-mobile.webp)
- [Signal・產品分析](examples/signal/index.html) · [桌機](examples/previews/signal-desktop.webp) · [手機](examples/previews/signal-mobile.webp)
- [Sunday・共享客服信箱](examples/sunday/index.html) · [桌機](examples/previews/sunday-desktop.webp) · [手機](examples/previews/sunday-mobile.webp)
- [Foldform・表單工房](examples/foldform/index.html) · [桌機](examples/previews/foldform-desktop.webp) · [手機](examples/previews/foldform-mobile.webp)

**生活風格**

- [日茶所・四時茶帖](examples/tea-day/index.html) · [桌機](examples/previews/tea-day-desktop.webp) · [手機](examples/previews/tea-day-mobile.webp)
- [stillwood・弧木家居](examples/stillwood/index.html) · [桌機](examples/previews/stillwood-desktop.webp) · [手機](examples/previews/stillwood-mobile.webp)
- [土曜日・捏陶俱樂部](examples/clayroom/index.html) · [桌機](examples/previews/clayroom-desktop.webp) · [手機](examples/previews/clayroom-mobile.webp)
- [PEDAL・週日自由車隊](examples/pedal/index.html) · [桌機](examples/previews/pedal-desktop.webp) · [手機](examples/previews/pedal-mobile.webp)
- [Sonata・弦樂之夜](examples/sonata/index.html) · [桌機](examples/previews/sonata-desktop.webp) · [手機](examples/previews/sonata-mobile.webp)
- [Tavola・大桌義式小館](examples/tavola/index.html) · [桌機](examples/previews/tavola-desktop.webp) · [手機](examples/previews/tavola-mobile.webp)
- [野岸・步道計畫](examples/wild-coast/index.html) · [桌機](examples/previews/wild-coast-desktop.webp) · [手機](examples/previews/wild-coast-mobile.webp)
- [FORMA・方序建築](examples/forma/index.html) · [桌機](examples/previews/forma-desktop.webp) · [手機](examples/previews/forma-mobile.webp)
- [紙上島・海邊書店](examples/paper-isle/index.html) · [桌機](examples/previews/paper-isle-desktop.webp) · [手機](examples/previews/paper-isle-mobile.webp)

**影像主視覺**

- [brine・潮汐浪校](examples/brine/index.html) · [桌機](examples/previews/brine-desktop.webp) · [手機](examples/previews/brine-mobile.webp)
- [Nótt・極夜攝影營](examples/aurora/index.html) · [桌機](examples/previews/aurora-desktop.webp) · [手機](examples/previews/aurora-mobile.webp)
- [Miette・花信香水](examples/parfum/index.html) · [桌機](examples/previews/parfum-desktop.webp) · [手機](examples/previews/parfum-mobile.webp)
- [DRIFT・城市跑鞋](examples/drift/index.html) · [桌機](examples/previews/drift-desktop.webp) · [手機](examples/previews/drift-mobile.webp)
- [Orbital・環耳聲學](examples/orbital/index.html) · [桌機](examples/previews/orbital-desktop.webp) · [手機](examples/previews/orbital-mobile.webp)
- [霧棲山居・森林旅宿](examples/mist-lodge/index.html) · [桌機](examples/previews/mist-lodge-desktop.webp) · [手機](examples/previews/mist-lodge-mobile.webp)
- [SUNZIP・甜橙商店](examples/sunzip/index.html) · [桌機](examples/previews/sunzip-desktop.webp) · [手機](examples/previews/sunzip-mobile.webp)
- [Nightwave・深夜試聽室](examples/night-wave/index.html) · [桌機](examples/previews/night-wave-desktop.webp) · [手機](examples/previews/night-wave-mobile.webp)

**插畫與海報**

- [風來啦・草地風箏節](examples/kite/index.html) · [桌機](examples/previews/kite-desktop.webp) · [手機](examples/previews/kite-mobile.webp)
- [小港漫遊・夏日集章散步](examples/parade/index.html) · [桌機](examples/previews/parade-desktop.webp) · [手機](examples/previews/parade-mobile.webp)
- [音檢中・地下音樂夜](examples/soundcheck/index.html) · [桌機](examples/previews/soundcheck-desktop.webp) · [手機](examples/previews/soundcheck-mobile.webp)
- [種子會・交換植物圖譜](examples/sprout/index.html) · [桌機](examples/previews/sprout-desktop.webp) · [手機](examples/previews/sprout-mobile.webp)
- [Moonmail・月球郵便局](examples/moonmail/index.html) · [桌機](examples/previews/moonmail-desktop.webp) · [手機](examples/previews/moonmail-mobile.webp)
- [潮間帶](examples/exhibition/index.html) · [桌機](examples/previews/exhibition-desktop.webp) · [手機](examples/previews/exhibition-mobile.webp)
- [島的側影](examples/folio/index.html) · [桌機](examples/previews/folio-desktop.webp) · [手機](examples/previews/folio-mobile.webp)
- [小暑花房](examples/studio/index.html) · [桌機](examples/previews/studio-desktop.webp) · [手機](examples/previews/studio-mobile.webp)
- [日常土器](examples/market-cart/index.html) · [桌機](examples/previews/market-cart-desktop.webp) · [手機](examples/previews/market-cart-mobile.webp)

**工作介面**

- [Sticky・靈感牆](examples/noteboard/index.html) · [桌機](examples/previews/noteboard-desktop.webp) · [手機](examples/previews/noteboard-mobile.webp)
- [Diffdesk・雙欄校稿](examples/diffdesk/index.html) · [桌機](examples/previews/diffdesk-desktop.webp) · [手機](examples/previews/diffdesk-mobile.webp)
- [Mellow・一週習慣手帳](examples/habitbox/index.html) · [桌機](examples/previews/habitbox-desktop.webp) · [手機](examples/previews/habitbox-mobile.webp)
- [Pathways・城市路線編排](examples/cartograph/index.html) · [桌機](examples/previews/cartograph-desktop.webp) · [手機](examples/previews/cartograph-mobile.webp)
- [Letterly・信件分流工作台](examples/inbox/index.html) · [桌機](examples/previews/inbox-desktop.webp) · [手機](examples/previews/inbox-mobile.webp)
- [分格](examples/file-desk/index.html) · [桌機](examples/previews/file-desk-desktop.webp) · [手機](examples/previews/file-desk-mobile.webp)
- [流光筆記](examples/assistant/index.html) · [桌機](examples/previews/assistant-desktop.webp) · [手機](examples/previews/assistant-mobile.webp)
- [潮汐商行](examples/filters/index.html) · [桌機](examples/previews/filters-desktop.webp) · [手機](examples/previews/filters-mobile.webp)
- [輕舟](examples/team-setup/index.html) · [桌機](examples/previews/team-setup-desktop.webp) · [手機](examples/previews/team-setup-mobile.webp)

</details>
