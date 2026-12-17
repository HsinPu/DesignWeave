# 五種工作介面的開源參考

查閱日期 2026-12-17。從公開專案的說明、型別、實作和測試，比較同一個操作涉及哪些資料、畫面和限制。專案名稱連至固定提交，授權文字取自該版檔案，段落連至所讀行號。兩個 OpenCut 儲存庫分開列示。這是原始碼與文件查閱，未安裝上游服務、實測效能或重製其介面。

[研究索引](README.md) · [如何判斷 Skill 用過案例](16-flagship-skills.md) · [五站規劃（離線 HTML）](../planning/flagships/index.html)

## 多台 Server 與 GPU 監控

### [Beszel](https://github.com/henrygd/beszel/commit/0e0bda2d02f079025d396bb6efc103a4b6db7593) · [MIT](https://github.com/henrygd/beszel/blob/0e0bda2d02f079025d396bb6efc103a4b6db7593/LICENSE)

- [Hub、Agent 和監測範圍](https://github.com/henrygd/beszel/blob/0e0bda2d02f079025d396bb6efc103a4b6db7593/readme.md#L17-L32)把集中檢視、節點收集、容器統計與通知區分開來。[主機表格的狀態](https://github.com/henrygd/beszel/blob/0e0bda2d02f079025d396bb6efc103a4b6db7593/internal/site/src/components/systems-table/systems-table.tsx#L51-L67)另保存篩選、排序、分頁等狀態。
- 參考價值在從總覽到單機再返回的連續性。使用者縮小機群、改變排序、檢查異常節點後，還能找到原來的位置。這份表格程式無法證明多張 GPU 的時間序列都取自同一個裝置。

### [NVIDIA DCGM Exporter](https://github.com/NVIDIA/dcgm-exporter/commit/517dd340bea6a7af9688a0f39992b203aec21bfe) · [Apache-2.0](https://github.com/NVIDIA/dcgm-exporter/blob/517dd340bea6a7af9688a0f39992b203aec21bfe/LICENSE)

- [預設計數器與單位](https://github.com/NVIDIA/dcgm-exporter/blob/517dd340bea6a7af9688a0f39992b203aec21bfe/etc/default-counters.csv#L15-L29)區分溫度、瞬時功率及累積能耗。另見[利用率](https://github.com/NVIDIA/dcgm-exporter/blob/517dd340bea6a7af9688a0f39992b203aec21bfe/etc/default-counters.csv#L45-L49)與[顯存欄位](https://github.com/NVIDIA/dcgm-exporter/blob/517dd340bea6a7af9688a0f39992b203aec21bfe/etc/default-counters.csv#L74-L79)。
- 這份證據能用來核對圖例、資料型別和量綱。功率與能量不能共用一條無單位的刻度，最後一筆讀值也不代表目前仍有回報。匯出器提供指標，沒有定義值班人員確認告警後的產品行為。

## 企業後台

### [React-admin](https://github.com/marmelab/react-admin/commit/179c38fe9dbbae23b2d7ac61ba7fa75e7f49b475) · [MIT](https://github.com/marmelab/react-admin/blob/179c38fe9dbbae23b2d7ac61ba7fa75e7f49b475/LICENSE.md)

- [資料列選取和批次操作](https://github.com/marmelab/react-admin/blob/179c38fe9dbbae23b2d7ac61ba7fa75e7f49b475/docs/Datagrid.md#L148-L168)讓選取集合有別於目前顯示的列。[更新時機](https://github.com/marmelab/react-admin/blob/179c38fe9dbbae23b2d7ac61ba7fa75e7f49b475/docs/useUpdate.md#L236-L243)區分等待回應、預先反映和可撤回的操作。
- 適合研究全選的範圍、送出時機與使用者能否反悔。清空選取數並不能證明選對了資料。批次中有一筆喪失權限時的處置仍取決於目標系統的交易規則。

### [Ant Design ProComponents](https://github.com/ant-design/pro-components/commit/9e75c607d1ad95011a7eab7a774d106ba2634906) · [MIT](https://github.com/ant-design/pro-components/blob/9e75c607d1ad95011a7eab7a774d106ba2634906/LICENSE.md)

- [ProTable 的查詢參數](https://github.com/ant-design/pro-components/blob/9e75c607d1ad95011a7eab7a774d106ba2634906/guidelines/components/pro-table.md#L14-L26)分開處理查詢、排序和篩選。[分頁中的總數更新](https://github.com/ant-design/pro-components/blob/9e75c607d1ad95011a7eab7a774d106ba2634906/src/table/useFetchData.tsx#L173-L183)提供檢查回應更新範圍的實例。
- 查詢條件描述目前資料集，分頁描述視窗，選取集合則描述即將受影響的對象。這三者在返回、重整和延遲回應時可能分開變動。單看元件 API 不能證明後端阻擋越權。

## SaaS 專案管理

### [Plane](https://github.com/makeplane/plane/commit/488355438d88a82de8a806e7e19c5eef295124df) · [AGPL-3.0](https://github.com/makeplane/plane/blob/488355438d88a82de8a806e7e19c5eef295124df/LICENSE.txt)

- [週期、模組與自訂檢視](https://github.com/makeplane/plane/blob/488355438d88a82de8a806e7e19c5eef295124df/README.md#L51-L61)展示不同角度的工作管理。[議題的識別和關聯欄位](https://github.com/makeplane/plane/blob/488355438d88a82de8a806e7e19c5eef295124df/packages/types/src/issues/issue.ts#L48-L71)能追查專案、狀態和負責人等關聯。
- 可研究同一個工作項目在看板、列表和週期中的身份。拖曳完成後，卡片位置之外還有查詢結果和彙總值可核對。欄位存在無法證明跨使用者的更新時序或衝突處理。此處僅研究產品概念與公開型別。

### [Kanboard](https://github.com/kanboard/kanboard/commit/74d0b1205eabc93226e9f0f5756fe4e8d82dff42) · [MIT](https://github.com/kanboard/kanboard/blob/74d0b1205eabc93226e9f0f5756fe4e8d82dff42/LICENSE)

- [欄位的工作量限制](https://github.com/kanboard/kanboard/blob/74d0b1205eabc93226e9f0f5756fe4e8d82dff42/app/Model/ColumnModel.php#L178-L190)與[依專案、泳道、欄和相對位置移動](https://github.com/kanboard/kanboard/blob/74d0b1205eabc93226e9f0f5756fe4e8d82dff42/app/Model/TaskPositionModel.php#L15-L45)說明容量與排序是兩個獨立問題。
- 可用來分辨「移動到哪個欄」與「落在誰的前後」。只讀到上限欄位，無法推斷超額時採警示或強制拒絕，更不能假定每一個產品的規則相同。

## 專業影片剪輯

### [OpenCut](https://github.com/OpenCut-app/OpenCut/commit/e668010778568641babef2cc40be4703ae6916d6) · [MIT](https://github.com/OpenCut-app/OpenCut/blob/e668010778568641babef2cc40be4703ae6916d6/LICENSE)

- [主線重寫說明和舊版入口](https://github.com/OpenCut-app/OpenCut/blob/e668010778568641babef2cc40be4703ae6916d6/README.md#L17-L28)說明新舊專案的關係。路線圖適合觀察剪輯器拆分問題的順序。勾選狀態或規劃文字不足以當成可執行功能的證據。

### [OpenCut Classic](https://github.com/OpenCut-app/opencut-classic/commit/cf5e79e919144200294fb9fed22a222592a0aeea) · [MIT](https://github.com/opencut-app/opencut-classic/blob/cf5e79e919144200294fb9fed22a222592a0aeea/LICENSE)

- [舊版保存狀態](https://github.com/opencut-app/opencut-classic/blob/cf5e79e919144200294fb9fed22a222592a0aeea/README.md#L1-L5)提供版本脈絡。[核心管理模組](https://github.com/opencut-app/opencut-classic/blob/cf5e79e919144200294fb9fed22a222592a0aeea/apps/web/src/core/index.ts#L1-L12)與[分割操作](https://github.com/opencut-app/opencut-classic/blob/cf5e79e919144200294fb9fed22a222592a0aeea/apps/web/src/core/managers/timeline-manager.ts#L187-L203)顯示操作如何帶入軌道、片段和時間。
- 操作前後可比對分割位置、相鄰片段和軌道歸屬。這是封存版本的實作線索，不能推定現行主線採用相同介面或擁有相同功能。

### [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO/commit/fc952d1749909d79824249453f9e65fa505562af) · [Apache-2.0](https://github.com/AcademySoftwareFoundation/OpenTimelineIO/blob/fc952d1749909d79824249453f9e65fa505562af/LICENSE.txt)

- [格式用途](https://github.com/AcademySoftwareFoundation/OpenTimelineIO/blob/fc952d1749909d79824249453f9e65fa505562af/README.md#L44-L47)和[時間軸結構](https://github.com/AcademySoftwareFoundation/OpenTimelineIO/blob/fc952d1749909d79824249453f9e65fa505562af/docs/tutorials/otio-timeline-structure.md#L31-L43)區分軌道堆疊及內容。[媒體可用範圍與裁切範圍](https://github.com/AcademySoftwareFoundation/OpenTimelineIO/blob/fc952d1749909d79824249453f9e65fa505562af/docs/tutorials/time-ranges.md#L24-L58)解釋原始素材、採用片段和可見區間的關係。
- 適合核對幀率、來源時間與成片時間。描述剪輯決策、在瀏覽器預覽和編碼輸出影片是三種能力，各自都需要證據。

## AI 模型管理與對話

### [Jan](https://github.com/janhq/jan/commit/49a84bdeaebdfc0f36c00f252eb638f516a48432) · [Apache-2.0](https://github.com/janhq/jan/blob/49a84bdeaebdfc0f36c00f252eb638f516a48432/LICENSE)

- [硬體適配和下載管理](https://github.com/janhq/jan/blob/49a84bdeaebdfc0f36c00f252eb638f516a48432/docs/src/pages/docs/desktop/manage-models.mdx#L40-L54)把裝置條件、下載進度和中止或重試分開呈現。
- 可研究「可能適用」「檔案可用」「推論中」之間的落差。硬體估算只適合輔助決策，不能保證某個上下文長度與同時工作數一定能載入。

### [llama.cpp](https://github.com/ggml-org/llama.cpp/commit/0c4e8c850d34eaa7e6db4760ed764a3ade667f28) · [MIT](https://github.com/ggml-org/llama.cpp/blob/0c4e8c850d34eaa7e6db4760ed764a3ade667f28/LICENSE)

- [伺服器的模型狀態](https://github.com/ggml-org/llama.cpp/blob/0c4e8c850d34eaa7e6db4760ed764a3ade667f28/tools/server/README.md#L2404-L2440)區分未載入、載入中、失敗等結果。另見[載入與卸載](https://github.com/ggml-org/llama.cpp/blob/0c4e8c850d34eaa7e6db4760ed764a3ade667f28/tools/server/README.md#L2482-L2523)和[狀態事件](https://github.com/ggml-org/llama.cpp/blob/0c4e8c850d34eaa7e6db4760ed764a3ade667f28/tools/server/README.md#L2524-L2573)。
- 適合區分已要求的模型與實際能服務的模型，並追查事件的來源。此處只讀取該版伺服器的文件，沒有把特定端點或狀態名稱視為所有供應商的通用約定。

### [LibreChat](https://github.com/LibreChat-AI/LibreChat/commit/b3701195f68d16235f869d5ad83e0fd2b5adffb7) · [MIT](https://github.com/LibreChat-AI/LibreChat/blob/b3701195f68d16235f869d5ad83e0fd2b5adffb7/LICENSE)

- [對話功能說明](https://github.com/LibreChat-AI/LibreChat/blob/b3701195f68d16235f869d5ad83e0fd2b5adffb7/README.md#L114-L120)搭配[從較早分支再生回答的模擬測試](https://github.com/LibreChat-AI/LibreChat/blob/b3701195f68d16235f869d5ad83e0fd2b5adffb7/e2e/specs/mock/scenarios/turn-regenerate.spec.ts#L31-L61)。測試回到前一個回答後再產生一份，核對顯示中的分支與分支序號。
- 這類測試能辨認「分支數增加，但使用者仍看到舊回答」的錯誤。模擬回應可驗證前端的對話關係，無法衡量推論品質、硬體負載或真實連線可靠性。

## 如何閱讀授權與證據

授權連結只標示所查快照隨附的文字，未逐一清查第三方圖像、商標、字型或相依套件。本文沒有匯入程式、畫面、品牌、資料、模型或媒體。若日後需要重用上游內容，須另查實際檔案的來源與條款。以上結論僅限所列版本及檔案，未把不同專案的能力合併宣稱為單一產品的現況。
