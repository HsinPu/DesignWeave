# 全自動網站優化驗證

## OP0 原始基準

2026-12-20 從本機提交 `04dee9f` 另建乾淨目錄，以 `python -B -X utf8 tools/release.py` 及 `--verify` 重建並驗證 1.113.1。三個 ZIP、鎖檔、發布清單與[原始計畫](../../docs/planning/auto-optimize/roadmap.html)的摘要保存在 [frozen.json](frozen.json)。封裝與保留題都在版本庫外。重新生成的摘要不能覆蓋既有基準。

`node --test tests/optimization-baseline.test.mjs tests/auto-intent.test.mjs` 在 Windows 上通過 4 項。以合成費用台重播五個寬度與兩種角色，兩輪十個測點相同。只加大兩個按鈕的間距通過，另四份改錯對象、換掉品牌色、縮小字級及漏測角色的副本均遭攔截。此測試直接量實際邊界和原站操作結果，只校驗開發用對照，不是已安裝 Skill 的成績。

獨立試用須分開保存站點、口令、版本與工作識別，未啟動、未執行和未驗證都保留在原分母。固定命令、助手自己提供的成功訊息、相同的來源雜湊都無法單獨證明做對了事。

## OP1 · 1.114.0

分開辨識優化與重構，支援完整原句、指定子目錄、唯讀及預覽。此階段只判斷範圍。

`node --test tests/optimization-intent.test.mjs tests/auto-intent.test.mjs` 通過 4 項。包含取消、子目錄大小寫、歧義、權限撤回及非使用者來源。

## OP2 · 1.115.0

唯讀盤點全站路由、共用樣式、實際控制項、角色缺口和斷點。尚未開放套用。

`node --test tests/optimization-scope.test.mjs tests/optimization-intent.test.mjs` 通過 4 項。含共用樣式雙頁 16 個測點、缺少角色、開放 Shadow DOM 及未確認測試資料的情境。

## OP3 · 1.116.0

從原站設計規範或同類元件建立風格基準，查驗跨頁樣式及位置變化。僅供檢視。

`node --test tests/optimization-style.test.mjs` 通過 2 項，含兩次未改版觀察、實際改距、品牌色和字型退步、矛盾規範與無設計文件的金額對齊。

## OP4 · 1.117.0

自動建立原站基準，輸出附位置、依據、風險和複驗方法的改善建議。

`node --test tests/optimization-audit.test.mjs tests/optimization-style.test.mjs` 共 4 項通過。五種寬度的實際按鈕間距都是 2 px。未授權修正時只有基準與建議，確認缺失資料不顯示為通過。

## OP5 · 1.118.0

依據原站規範在隔離副本微調樣式，每輪重測並保留來源差異。尚未寫回原站。

`node --test tests/optimization-repair.test.mjs tests/optimization-audit.test.mjs` 通過 4 項。確認預覽只變更授權的單一宣告，拒絕重複宣告、全域選擇器、越界內容及沒有原站依據的值。

## OP6 · 1.119.0

以操作重播、功能結果和保護區截圖逐項驗收候選，尚未寫回原站。

合成雙按鈕站完成 29/29 個重播項目與 10 組截圖比對，保護區差異 0 像素。修正、錯列、重複事件、鍵盤失效與驗收條件測試合計 4 項通過。獨立保留集已封存，封存摘要為 `787bd8bfc0717357406f73735c39ccc0f35c88eb1ed7116250e54db874e62864`。準備材料不計入盲測成績。

## OP7 · 1.120.0

提供離線前後畫面、改善建議、操作證據與獨立匿名摘要，目前原站保留不動。

`npm run demo:optimization` 在站外建立合成預覽。兩項瀏覽器與防洩漏測試通過，涵蓋 320、390、768、1440px、20 張原圖、鍵盤、列印、證據失效、文字遮蔽及匿名目錄。

## OP8 · 1.121.0

可在拋棄式合成站演練單案寫入、現場重播與復原。一般原站仍保留不動。

5 項交易測試通過，另以 npm run test:optimization-faults 在備份、首檔、末檔、建置、最終驗收與復原途中實際終止寫入程序，6 次均核對原始檔雜湊與鎖。第一輪完整套用和復原均驗證 29 項操作。重複復原不再改檔，外部修改保留待處理。
