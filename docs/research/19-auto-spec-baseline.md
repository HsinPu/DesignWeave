# 19　單句寫規格的本機對照

2026-12-18 在 Windows、Node.js 24.15.0，以 DesignWeave 1.83.0（`29e55d9bc9a19947b1118bca7dbdaeaa0d99e211`）原始碼包的獨立副本檢查。這是現有工具的行為紀錄。新模式的[架構與資料](../planning/auto-spec/architecture.html)、[選案與修正](../planning/auto-spec/rules.html)及[開發與驗收](../planning/auto-spec/roadmap.html)另存於 HTML。

## 如何重現

從原始碼根目錄操作。以下用到的兩個輸出資料夾都必須尚未存在。測試呼叫 [spec.mjs](../../skills/designweave/scripts/spec.mjs) 的 `main`，以下列出等價的命令列形式。全程使用合成資料，沒有讀取其他產品、呼叫正式服務或進行模型推論。

```sh
node skills/designweave/scripts/spec.mjs list
node skills/designweave/scripts/spec.mjs list "使用 DesignWeave 寫 spec"
node skills/designweave/scripts/spec.mjs list API
node skills/designweave/scripts/spec.mjs list 事件契約
node skills/designweave/scripts/spec.mjs pattern SP-06
node skills/designweave/scripts/spec.mjs init probe-blank
node skills/designweave/scripts/spec.mjs check probe-blank
```

| 觀察點 | 結果 | 可支持的判斷 |
| --- | --- | --- |
| 空白查詢 | 16 筆，SP-07 在前 | 代表[目錄順序](../../skills/designweave/scripts/spec-gallery.mjs)。沒有讀取目標專案。 |
| 完整啟動句當成查詢 | 0 筆 | 清單是文字篩選。這個結果無法判斷助手收到原句後會不會選用 Skill。 |
| API 與事件契約 | 前者依序為 SP-06、SP-12，後者為 SP-12、SP-06 | 顯示關鍵字可找相近寫法，同一對候選可能交換順序。 |
| 逐筆讀取 pattern | 16 份都回傳專題、流程節點及驗收關聯，沒有完整 api 清單 | [原始案例](../../skills/designweave/assets/spec-examples.json)有 16 條同時具備三種圖的流程及 52 個結構化端點。節選不等於完整來源。 |
| 初始文件 | SP-07，需求、驗收、流程、端點都是 0。`consistent` 為 true，`uncovered` 為空 | [空白來源與關聯檢查](../../skills/designweave/scripts/spec-model.mjs)只計算輸入中已存在的需求。 |

另將 `probe-blank/data/spec.json` 的 `requirements` 設為下列陣列，保留空的 `acceptance`。執行 `build probe-blank` 和 `check probe-blank` 後，`consistent` 仍為 true，`uncovered` 則列出 FR-01。兩個欄位回答不同問題。

```json
[{"id":"FR-01","priority":"P0","title":"預約","rule":"同一人每場限訂一席。"}]
```

## 保持所有編號相同，只改一個動作

```sh
node skills/designweave/scripts/spec.mjs example SP-06 probe-cursor
```

在副本的 `probe-cursor/data/spec.json` 找到 FL-01 的 P03，把 B03 的 `branch.detail` 改為「清空搜尋條件後，直接要求下一頁。」其餘不變。原始輸入是 `flows[0].process[2].branch.detail`，維護時仍應按識別碼核對。

```sh
node skills/designweave/scripts/spec.mjs build probe-cursor
node skills/designweave/scripts/spec.mjs check probe-cursor
```

- FR-07 仍要求保留條件和可讀結果。API-01 的 CURSOR_EXPIRED 要保留清單。AC-07 要求先提示，重查移除 P2，成功後才替換。
- 實測為 8 條需求、10 條驗收，`consistent` 為 true，`uncovered` 為空。這次修改沒有破壞既有引用，也沒有造成產物與來源不一致。[檢查器](../../skills/designweave/scripts/spec-project.mjs)沒有據此報出文字矛盾。
- 此例只證明同一個受控錯誤可通過既有檢查。不能據此推斷所有語意衝突的偵測率。也沒有證明真實伺服器會回傳某一種錯誤。

## 相同案例代號的兩個入口

用 Chromium 離線開啟下列兩個文件。這是畫面內容核對，沒有送出真實訂單。

| 入口 | 實際可見內容 | 識別限制 |
| --- | --- | --- |
| [霧棲山居原作](../../examples/mist-lodge/index.html) 開啟「我的行程」 | 無預訂提示、安排林間散步、預訂住宿與列印行程 | 網址片段為 `#trip`，行程只保留在本頁。 |
| [霧棲山居進階版](../../examples/extended/index.html?case=mist-lodge) | 查空房、核對行程、住宿紀錄及連住日曆 | 以 `case=mist-lodge` 指定工作流程。[操作資料](../../library/extended/workflows.json)另列跨滿房日與退房日的檢查。 |

[原作目錄](../../library/catalog.json)的 `catalogVersion` 是 1.6.1。它和專案 1.83.0 使用不同的版本欄位。[原作風格圖鑑](../../examples/index.html)列 81 個網站與工作區，[進階圖鑑](../../examples/extended/index.html)沿用同一批代號。只比對標題或代號，無法分辨這兩個入口的功能。
