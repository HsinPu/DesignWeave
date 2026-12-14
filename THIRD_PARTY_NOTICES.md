# 授權與來源

DesignWeave 的原創程式、文件、範例、圖形與設計建議使用 [MIT](LICENSE)。技能目錄內另附[相同授權](skills/designweave/LICENSE)。Skill、原始碼、網站集與離線案例包都不含第三方 npm 套件、瀏覽器二進位檔、模型權重或外部 Skill 全文。專案名稱僅供辨識來源。

## 圖片與聲音

[山居](examples/mist-lodge/hero.webp)、[甜橙氣泡飲](examples/sunzip/hero.webp)、[光纖封面](examples/night-wave/hero.webp)由 OpenAI 內建 imagegen 依文字描述生成。場景、商品與試聽專輯均為示範。[義式小館](examples/tavola/index.html)、[步道計畫](examples/wild-coast/index.html)、[方序建築](examples/forma/index.html)和[紙上島](examples/paper-isle/index.html)的主圖與分圖，以及山居、甜橙、試聽室、[花房](examples/studio/index.html)、[土器](examples/market-cart/index.html)的分圖亦由內建 imagegen 生成。

[沿風能源](examples/aerfield/index.html)、[序作辦公艙](examples/hushform/index.html)、[泊程物流](examples/portlane/index.html)與[餘白策略](examples/margin/index.html)的主圖和內頁分圖，以及 [Sunday](examples/sunday/index.html) 的插畫主圖同樣由內建 imagegen 生成。各站使用虛構情境和本機資料。[企業與 SaaS 研究](docs/research/05-business-sites.md)只作設計參考，沒有匯入外站素材。

[Cuecast 的演出鏡位](examples/cuecast/plates.webp)、[Cutline 的海岸素材](examples/cutline/plates.webp)、[Takebook 的紅傘分鏡](examples/takebook/plates.webp)、[Stockroom 的商品圖](examples/stockroom/plates.webp)均由 OpenAI 內建 imagegen 生成。演出與商品為虛構示意。[影音與後台研究](docs/research/06-production-admin.md)所列的第三方畫面與程式未隨包分發。

本版新增的八張主圖和十一組分圖均以 OpenAI 內建 imagegen 依文字描述生成，內容為虛構情境。

- 主圖包括[Cove](examples/cove/hero.webp)、[Hearth](examples/hearth/hero.webp)、[PEDAL](examples/pedal/hero.webp)、[brine](examples/brine/hero.webp)、[Nótt](examples/aurora/hero.webp)、[Miette](examples/parfum/hero.webp)、[DRIFT](examples/drift/hero.webp)、[Orbital](examples/orbital/hero.webp)。
- 分圖包括[Chroma](examples/chroma/plates.webp)、[Subtext](examples/subtext/plates.webp)、[Renderbay](examples/renderbay/plates.webp)、[麥角](examples/counter/plates.webp)、[STRATA](examples/strataworks/plates.webp)、[loopmill](examples/loopmill/plates.webp)、[Ember & Co.](examples/roastery/plates.webp)、[日茶所](examples/tea-day/plates.webp)、[stillwood](examples/stillwood/plates.webp)、[小港漫遊](examples/parade/plates.webp)、[種子會](examples/sprout/plates.webp)。

全庫共 20 個 hero.webp 與 28 個 plates.webp，來源逐檔記錄在各案的 [case.json（以義式小館為例）](library/cases/tavola/case.json)及網站集的 CREDITS.txt。

三段短曲由[播放程式](examples/night-wave/app.js)在瀏覽器內合成，沒有引用音檔。[剪輯台的海浪底音](examples/cutline/app.js)、[混音台的四條音軌](examples/mixroom/app.js)和[耳機試聽的三層音色](examples/orbital/app.js)也由本機程式合成。發行包不含使用者匯入的影片。

圖鑑的 WebP 來自本專案案例的 Chromium 截圖。每張對應的核准 PNG 和預覽摘要見[預覽清單](examples/previews/shots.json)。FFmpeg 與 libwebp 僅用於本機轉檔，未隨包分發。

## 開發與測試依賴

版本及授權識別取自本次安裝的套件、[根鎖檔](package-lock.json)與 [React 測試鎖檔](benchmarks/react/package-lock.json)。套件及隨附材料各自保留上游授權。若另行分發相關材料，請一併查閱實際版本隨附的授權與聲明。

| 名稱 | 版本 | 套件授權 | 使用位置 |
| --- | --- | --- | --- |
| playwright、playwright-core | 1.64.1 | Apache-2.0 | 開發測試與選用的瀏覽器量測 |
| jsonschema（Python） | 4.26.0 | MIT | 開發者檢查案例格式，未隨包分發 |
| yaml | 2.9.1 | ISC | 含 YAML 檔首的 DESIGN.md 保護檢查 |
| react、react-dom | 19.3.1 | MIT | 獨立 React 測試專案 |
| scheduler | 0.28.0 | MIT | React 間接依賴 |
| esbuild、對應平台的 @esbuild 套件 | 0.28.2 | MIT | 建置 React 測試頁 |

Node.js、Python 標準函式庫、Codex CLI、Playwright 的 Chromium 與本機模型服務由執行環境另行提供。使用者專案中的設計資產、資料、字型與截圖都不在本專案的授權範圍內。

## 研究及比較

[研究索引](docs/research/README.md)分開記錄上游專案及查閱範圍。額外 CSS 比較只讀取指定提交的文字，有關來源及輸入雜湊見[比較紀錄](benchmarks/results/compare-preflight.json)。專案未捆綁這些上游指令或模型原始追蹤資料。
