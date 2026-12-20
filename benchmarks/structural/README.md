# 全站理解與結構重構驗證

## SR0 原始基準

2026-12-20 在獨立副本自本機提交 `49dda3a` 重建並驗證三個 1.104.0 封裝。它比上一筆多規劃文件及測試，產品程式與 86 站包均未改變。[固定摘要](frozen.json)保留各包的 SHA-256、環境、舊 QA 預設額度、已知原站波動與分母。這些數字只供重現，不能當作新版成績。

1. 先核對來源 ZIP 摘要，完整解開。以備妥 Playwright 的開發目錄執行 `node benchmarks/structural/baseline.mjs 舊版根目錄`。它只對本機合成站讀取，工具與資料均來自該副本。
2. 本次重跑兩個尺寸各 81 站，首頁 1、外層工作區 0、開放元件 6、兩標題合併 7、作者動作與復原描述 41 站對回原 ID。兩個尺寸逐站分類一致。工作區外層沒有標題的 81 站另計。見[量測方法與限制](../../docs/research/26-structural-redesign-baseline.md)。
3. `node --test tests/products-auto.test.mjs tests/products-skill.test.mjs tests/auto-intent.test.mjs` 共 10 項通過，涵蓋已安裝的固定題、禁止查例、三個候選、舊模式寫回及復原。`node --test tests/structural-baseline.test.mjs` 另 2 項通過，直接測試舊候選拒絕結構變更與新增檔。
4. [開放標準](../../docs/planning/structural-redesign/roadmap.html#thresholds)分開檢驗原句與明示呼叫。獨立評閱者先封存抽樣規格與種子，公開承諾記在 `holdout.frame` 和 `holdout.spec`，私有題本及評分資料不在此目錄。真實助手的單次工作、程式重播及固定回應測試分開。未執行不視為通過。

## SR1 來源與影響範圍

`node skills/designweave/scripts/auto-redesign.mjs map --root SITE --parser HOST` 只盤點。HOST 使用開發目錄鎖定的 parse5 8.0.1 與 TypeScript 6.0.3，未提供可信工具就列入未知。不得以陌生網站的設定或編譯外掛代替。輸出包含相對路徑，留在本機。圖上的欄位與事件代表原始碼線索，未證實使用者可以執行。

`node --test tests/structural-*.test.mjs tests/auto-intent.test.mjs` 共 7 項通過。涵蓋共享和循環依賴、JSX 文件相對連結、行尾與表情符號位移、壞語法、重複入口、條件權限及動態路徑。獨立閱卷方完成 44 站原始檢查，保留題公開清單 SHA-256 為 `5051effaefdfd18764f0d5f2c0cbda5f2b9ed8999d2182fe32ed07349e345fd7`。這是準備紀錄。

## SR2 瀏覽器探索

在已核對的合成站執行 `node SKILL/scripts/auto-redesign.mjs explore --request "使用 DesignWeave 全自動重構網站" --synthetic --driver HOST --root SITE`。依需要以 `--toolchain` 指定可信 React 工具。私人目錄內的 scope、site-map 與 tasks 紀錄只供同一次檢查。初步觀察不是最終驗收，明確的行為測試與自動探索另計。

`node --test tests/structural-*.test.mjs tests/auto-intent.test.mjs` 共 12 項通過。第一輪找出開放元件焦點位於元件內部，已補上深層檢查及鍵盤反例。另有同源框、JSX 編譯、相同按鈕名稱、連續展開與返回、阻擋外部來源、指定模擬請求、舊答覆及不可執行任務。測試中的推理回應由測試端提供。

## SR3 產品對照

`node tools/structural-profiles.mjs NEW.json` 以離線 Chromium 擷取首頁、站內工作區與各具名流程的入口。指定未存在的審查檔，在同一台機器重跑一次。確認來源、版本和差異後才更新 [量測](../../library/products/surfaces.json)，用 `python tools/product_index.py --write` 產生待審資料，核對來源後更新 [讀取程式](../../skills/designweave/scripts/sr-catalog.mjs) 的固定摘要。平時 `npm run check:products` 只核對。

本輪兩次各 384 個畫面，原始 JSON 完全一致。81 站各兩種情境，五個產品各六種情境，每個情境量 1440 × 900 和 390 × 844。首屏控制項為視窗內可見的控制元素數量，位置取首個可見導覽區，明暗以標題前景估計，字級與控制項高度以 CSS 像素計。這些資料不證明特定使用者偏好或操作正確。原作品、標題探測、操作重播分開處理。

## SR4 · Separate design and operation decisions

Use `auto-redesign.mjs match` with the same local host and direct request as `explore`. Private `matches.json` records 86 decisions per need, exclusions, intervals, direct page witnesses, local and site choices, references read and rejected. A repeated page type has one vote. A strong home page cannot cover up a weak required section. The five factors use 30/25/20/15/10, with a lower bound of 70 and a margin of 8 against the next upper bound. These are conservative heuristics, not success probabilities. A single clarification can provide source-grounded aliases. Rejection never promotes an unread runner-up.

`tests/structural-match.test.mjs` covers the same title with a GPU time window, partial order fulfillment and a timeline, a different title with the same workflow, missing keys, reused keys, roles, cross-page ties, explicit restrictions and cumulative 5-site / 12 KiB / 3-reference limits. One interactive order fixture was replayed at both sizes with a failing substitution. The command leaves source bytes unchanged. These are development checks, separate from holdout evaluation.

## SR5 · Source-bound structure and task proposals

`plan` adds `blueprint.json` to a fresh private session. The three designs share the original files, fields, proof steps, roles, consumers and six widths. The generated inventory describes the current and proposed content hierarchy, entry, related region, return strategy and inverse for each file. A task reference requires a witnessed action and bound fields. A local choice is allowed when there is no safe reference. No action or identity is imported from an example.

Both synthetic warehouse implementations in `sites.mjs` distinguish two lines with the same product, test the wrong line, cancel and retain the reading page. `tests/structural-plan.test.mjs` also checks shared consumers, repeated React children, malformed advice, duplicate proposals and preservation. The multi-page test exposed an empty result sorting error for sections with no eligible operation. That case now has dedicated coverage. A protected page in the fixture uses its own URL so the existing help link still has an observable outcome. Only a single verified main landmark and two to nine distinct navigable regions are proposed. Unresolved component boundaries remain blocked.

## SR6 · Isolated, reproducible source edits

`draft` creates `copies/A`, `copies/B`, `copies/C` and per-variant manifests in the private directory. Static markup uses a local stylesheet and script. The JSX/TSX adapter adds a scoped React child. Both preserve the original child bytes, handlers, destination URLs and form ownership. Host-only compilation uses the snapshot and pinned tools. The in-memory type check uses TypeScript 6.0.3 and the host's React and React DOM 19.3.0 declarations. It does not replace a required project build or test. A host can supply trusted project checks. Missing required checks are itemized.

`tests/structural-draft.test.mjs` builds 3 × 3 variants in fresh static, JSX and TSX sites. It checks data, the wrong row, simultaneous same-name actions, keyboard destinations and Escape, changed keys, cancel, help and back. An invalid type, extra source, out-of-scope path and modified stylesheet must fail. Compiler validation caught a string-valued JSX tab index. The generator now emits a numeric JSX value. A separate 320 / 1440 layout, color and focus smoke check of B exposed an unreadable color representation. An explicit translucent RGB backdrop was measurable in both sizes. Original bytes remain untouched in this phase.

## SR7 · Frozen verification and offline comparison

`verify` records the matrix before any copies exist, compares two cold original runs, and tests A, B and C at 320, 390, 768, 1024, 1440 and 1920 CSS pixels. It preserves every original assertion and counterexample, takes screenshots of distinct declared outcomes, and replays keyboard navigation separately from ordinary Tab traversal. Outside the editable landmark, record visible sibling geometry on the actual page and compare screenshots normalized to the original main height. Unchanged pages and exact rebuilds use whole-page comparisons. The existing pixel threshold and QA layout, color, focus and weighted rule evaluator are reused. Optional two-pass review uses the existing blinded review packets. Missing independent visual evidence is reported, never manufactured.

- On the synthetic React order site, two originals and three copies used 210 captures. All three had 18 additional working destinations across the six widths. B and C returned to the original control at six widths. B also kept the related pair side by side at two wider sizes. The selection was B, a technical preview with independent visual review outstanding.
- The reading fixture selected A. A collapsed 16 px bottom margin and cross-test focus interference were found and corrected. The local HTML report was opened offline at 320 and 1440 with working image links. The contrast fault initially rejected all three, then a bounded repair passed against the same original and six widths. No target was written.
- `tests/structural-verify.test.mjs` challenges identity, repeated submissions, unauthorized requests, changed disabled state, a substituted screenshot, an unstable baseline, missing coverage, low budgets and a fake improvement. Timing is five fresh local context loads and the first observed action when available. Values include the test harness and imply no production speedup.

## SR8 · Disposable batches and recovery

`rehearse` copies the inspected input into a fresh private `trial` sibling. `session` contains the original declaration, approvals, independent lookup evidence, selected source hashes, the batch journal and backups. The command returns `rehearsed` only after disk readback and a full original-task replay of the installed result. `files` on the input stays empty. The existing job lock, mutation lock, sealed event chain and replacement primitive also serve the synthetic batch. New children are staged with exclusive creation, then published without clobbering a name. Their identity is recorded before publication. Explicit inspection of `restore-structural` is read-only. Recovery requires the matching disposable root, private session, separate host tools and `--write`. It never resumes a decision.

- Static exercise and `tests/structural-transaction.test.mjs` verified a fresh static edit and a compiled React warehouse, unchanged independent work, actual rebuild, stop and lock checks, exact original bytes and permissions, and removal of only the correct child. The larger React case explicitly supplied a 360-screen test limit for seven runs. Production defaults are unchanged. The first static recovery found restored bytes but lacked the original project inventory for the final replay. A fresh inventory fixed the omission and the full repeat returned `restored`.
- `tests/structural-faults.test.mjs` ends an independent child process after linking a new file but before recording completion. It also covers a stopped writer and stopped rollback, same-name replacement with the original content, a late user edit, failed host verification, another creator, spelling collisions, hard links and traversal. Conflicting files survived recovery. These checks authorize no deployment or general site writes.
