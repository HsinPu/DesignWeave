# 如何挑一種主要寫法

先讀原始專案。每筆 `facts[]` 的 `attributes` 放已知的具體文字值。可以合併多筆同一行為的事實，不能把無關操作拼成新行為。沒有把握的欄位留空並列問題。寧可少計，不得從候選稿自行產生訊號。

| 寫法 | 必要屬性 | 補充屬性 | 注意 |
| --- | --- | --- | --- |
| SP-01 原型標註 | `screen region` 看得見畫面和可定位的區域 | `annotation` 區域能對照操作規則或註記 | 只有圖片無法推出服務端權限。 |
| SP-02 分欄編寫 | `editor draft` 任務包含逐條起草或編修需求 | `preview` 有可比對草稿與預覽行為 | 網站有文字欄位不足以選這案。 |
| SP-03 產品提案 | `audience problem outcome` 能描述讀者、問題與預期成果 | `scope` 範圍、里程碑或衡量已有來源 | 提案尚未發生的行為標為目標。 |
| SP-04 元件規格 | `component behavior` 有可辨識的元件及對外行為 | `keyboard` 焦點、鍵盤或狀態切換可核對 | 只看到元件檔名不計分。 |
| SP-05 狀態流程 | `initial event result` 找到起始狀態、事件和結果 | `recovery` 前提、拒絕或恢復路徑完整 | 單一靜態畫面不能推出狀態機。 |
| SP-06 API 對照 | `method path` 能核實 HTTP 方法和路徑 | `parameters success failure` 參數、成功與失敗處置可對照 | 只有發送端時標明未見服務約束。 |
| SP-07 驗收追蹤 | `requirement criterion` 需求可連到具體驗收條件 | `stableId test` 有穩定識別碼及對應測試或計畫 | 檔案一致不代表產品已通過。 |
| SP-08 編號條文 | `clause wording` 有固定規則編號及條文明細 | `revision crossReference` 條文之間有引用與版本關係 | 自動補的編號不能反過來得分。 |
| SP-09 決策表 | `conditions decision` 有多個條件共同決定結果 | `combinations` 能列出完整組合與唯一結果 | 條件重疊或缺列時不能宣稱完備。 |
| SP-10 情境大綱 | `scenario examples` 同一行為可套入多筆不同參數 | `boundaries` 邊界與反例都能對照預期 | 避免把不同任務硬併成一個句型。 |
| SP-11 架構決策 | `motivation options` 有決策動機及至少兩個方案 | `tradeoff choice revisit` 取捨、決定與重議條件可查 | 尚未選定就保留比較，禁止替人拍板。 |
| SP-12 事件契約 | `channel direction message` 能核對通道、方向與訊息 | `correlation redelivery delivery` 關聯欄位、重送和投遞結果完整 | 畫面的點擊事件不能直接當成訊息通道。 |
| SP-13 資料字典 | `sourceField destination field` 有資料來源、目的及欄位 | `transform invalid` 每個欄位可對照轉換與無效值處理 | 不能從型別猜測保存期限。 |
| SP-14 維運手冊 | `alert procedure` 有明確警訊與逐步處置 | `owner window threshold stop` 有責任人、量測窗、門檻與停止條件 | 沒有樣本不得編造服務水準。 |
| SP-15 上線計畫 | `unit stages` 有分批切換的單位與階段 | `percent promote halt rollback` 可查比例、推進、停止和回復條件 | 操作說明不授予實際部署權。 |
| SP-16 衡量計畫 | `events analysisUnit` 有可排序的成效事件與分析單位 | `denominator dedup exclude period` 分母、去重、排除與觀察期間明確 | 開放式流量不可硬套封閉漏斗。 |

- 計分為 `4F + 2M + C + B`。F 是使用者明示的重點，原句全部為零。M 是必要與補充兩組完整訊號的數目。必要訊號缺一就排除。
- 只有能指認兩個獨立來源，才給各自的 `independent` 群組名。同源檔案、複製或衍生碼共用一個群組。兩組印證相同核心行為才有 C。具體反例以 `counterexample: {input, when, then}` 提供三項文字供 B 判讀。
- 自動候選至少四分。同分依 M、C、仍適用的舊版型與編號排序。明示版型不合時保留偏好並列缺口。SP-07 回退只能交待確認稿。
- SP-09 至 SP-16 需能通過對應 [專題](spec-writing.md) 結構驗證。若只有部分資料，先寫已知項目並列待確認。另有必要的閱讀問題才用 `extras: [{layout,question,requirements,acceptance}]` 附上關聯編號。最多兩項輔助，必要端點、圖與例外仍須保留。
- 閱讀入選案的章節安排，例如 `node .agents/skills/designweave/scripts/spec.mjs pattern SP-06`。示例中的值、角色、頻率與結果不得移植到產品中。
