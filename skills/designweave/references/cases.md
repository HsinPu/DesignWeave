# 依任務找案例

只查問題所需的資料。在有執行權限的本機環境以 Node.js 22 以上執行。將 SKILL 換成實際技能目錄。

```sh
node SKILL/scripts/cases.mjs "手機版工作坊報名，選場、額滿、保留選擇、查詢重試、材料費明細"
```

也可用 `--json` 從標準輸入傳入單一 UTF-8 物件。文字至多 160 個 Unicode 碼點。複雜的否定條件使用明確欄位。可用動作、頁型、產業、裝置及風格見[索引詞表](../assets/cases.json)。

```json
{
  "schemaVersion": 1,
  "mode": "create",
  "page": "booking",
  "industry": "culture",
  "primaryDevice": "mobile",
  "requiredDevices": ["mobile"],
  "actions": ["choose-slot", "show-full", "restore-choice", "fee-breakdown", "filter-list", "retry"],
  "excludeActions": [],
  "style": ["light"],
  "limit": 5
}
```

- 可傳 `text` 自動辨認別名。明確的欄位優先，排除清單與可識別的否定詞合併，含禁用動作的整案不參選。不要傳入原始專案、使用者資料或密鑰。
- `create`、`redesign` 允許查詢。局部 `fix` 和 `audit` 只有在需要參考、可讀取且 `compare: true` 時才查，`memory` 跳過。明確禁用傳 `skip: true`，規則完整決定方案傳 `projectRule: true`。命令列可用 `--skip`、`--project-rule`。
- `matched` 回傳身分、版本、分數、命中動作和每案新增的動作 `adds`。以每案的 `states` 找證據，優先看適用和排除限制。預設最多五個不同家族，每案都要補上一項未覆蓋的需求。少於三案照實列出。
- `no-match`、`skipped`、`project-rule` 是正常空清單。檢查 `uncovered` 與 `truncated`，說明缺口。`invalid-query`、`index-unavailable` 以退出碼 2 表示無法查詢，沿用目標專案證據。
- `summary-only` 僅代表讀到摘要。不要宣稱已看過圖片或操作過原作。紀錄採用與捨棄、目標元件和驗證方法。沿用專案現有設計，不整頁移植程式、品牌或文案。
