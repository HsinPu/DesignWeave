# DesignWeave 維護規範

- 目前僅有研究文件。根目錄 README.md 面向讀者，docs/research/README.md 維護研究索引，MEMORY.md 保存經驗與決策依據。
- 開始與結束任務時檢查上述文件及本檔。使用繁體中文、UTF-8、GitHub Flavored Markdown 與相對內部連結。
- 分開標示來源陳述、提案與實測。新研究附查閱日期與原始連結，不能從文件缺漏推論功能不存在。
- 涉及 UI 實作時先檢查 DESIGN.md，依實際介面及確認需求維護。研究提案不構成既定視覺規範。
- 實質程式變更遵守專案版本規則，預設採 SemVer。純文件不升版。檢查連結、git diff --cached --check 與提交範圍，僅提交本次變更，不自動推送。
