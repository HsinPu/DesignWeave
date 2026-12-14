"""Presentation order, visible style names and representative colors for both galleries."""
# Group, style, three swatches. These labels do not change task ranking.
LOOKS = {
    "beacon": ("伺服器監控", "深色多機牆", ("0b0e17", "99a6ff", "55dec2")),
    "hostline": ("伺服器監控", "白底對照表", ("1456ce", "ecf3fe", "25a789")),
    "rackbay": ("伺服器監控", "機櫃立面", ("f2f0ea", "27282a", "db4908")),
    "meshview": ("伺服器監控", "跨區拓撲", ("e0f1ef", "076d66", "af430c")),
    "greenbar": ("伺服器監控", "GPU終端", ("090e0b", "a9ee76", "ffc963")),
    "cove": ("登入頁面", "海灣帳密", ("1c5144", "faf8f3", "b68553")),
    "keyring": ("登入頁面", "星環密鑰", ("070714", "b8a3ff", "6c4bcd")),
    "daypost": ("登入頁面", "插畫驗證碼", ("ffdf63", "224ad5", "ff664a")),
    "portal": ("登入頁面", "企業分步登入", ("1344de", "f0f4fa", "131f38")),
    "hearth": ("登入頁面", "玻璃面板PIN", ("0f1d35", "f8d28b", "9dc9bc")),
    "chroma": ("影音製作", "逐鏡調色", ("131415", "9de1d0", "e98881")),
    "subtext": ("影音製作", "雙語字幕", ("4c359a", "f4f3fa", "e6e1ff")),
    "aircut": ("影音製作", "播客文字剪輯", ("faf7ef", "bc370d", "2c6354")),
    "lumos": ("影音製作", "劇場燈控", ("0d0d12", "f1b3ff", "5af8fc")),
    "renderbay": ("影音製作", "算圖佇列", ("264ee5", "dbe5ff", "ffebc2")),
    "cuecast": ("影音製作", "雙屏導播", ("e5fa75", "1b1e23", "63e89e")),
    "cutline": ("影音製作", "多軌剪輯", ("bb9bff", "1b1b22", "64d9bc")),
    "takebook": ("影音製作", "手繪分鏡", ("244fd2", "f5f1e7", "c44632")),
    "mixroom": ("影音製作", "硬體混音", ("ff7c40", "2d2d2b", "f6f0e8")),
    "claims": ("後台管理", "紙本簽核", ("213d2c", "f0f1e9", "d1ec93")),
    "dispatch": ("後台管理", "街區調度", ("f45729", "94c6dc", "00755c")),
    "counter": ("後台管理", "烘焙收銀", ("914019", "faf2e7", "ffb248")),
    "shiftbook": ("後台管理", "深色輪班", ("111b21", "beeec4", "ccc8fd")),
    "remit": ("後台管理", "雙欄對帳", ("202176", "f5f6f9", "ffda84")),
    "stockroom": ("後台管理", "倉儲後台", ("123c31", "d3f494", "f5f7f3")),
    "daymark": ("後台管理", "柔彩排程", ("bd4020", "ffe2d4", "dceee4")),
    "gatehouse": ("後台管理", "權限矩陣", ("5942ca", "e7dfff", "d6f2ed")),
    "pulsegrid": ("後台管理", "深色監控", ("59e5d4", "0c111a", "f6b959")),
    "strataworks": ("企業官網", "公共工程", ("f6f6f2", "e74719", "171819")),
    "lenslab": ("企業官網", "精密光學", ("06101f", "75deff", "123271")),
    "loopmill": ("企業官網", "再生材料", ("ddf0ad", "173f29", "f9c497")),
    "arcspan": ("企業官網", "工程藍圖", ("123c8e", "ffc951", "f5f4eb")),
    "roastery": ("企業官網", "烘焙供應", ("211510", "f5b575", "f5e9d6")),
    "aerfield": ("企業官網", "海上風場", ("083c3d", "b8f6d5", "6193c0")),
    "hushform": ("企業官網", "工業型錄", ("b0351c", "f7f5ee", "251e1c")),
    "portlane": ("企業官網", "海運調度", ("072c49", "ff733d", "dcebf3")),
    "margin": ("企業官網", "顧問誌", ("521a2a", "faf5e9", "f1cb8b")),
    "dealroom": ("SaaS", "珊瑚漏斗", ("411934", "ffc8c9", "f68474")),
    "slotty": ("SaaS", "天空時鐘", ("b6d5ff", "295ad2", "fdefe4")),
    "ledgerly": ("SaaS", "薄荷營收", ("105649", "dbecda", "efdfbc")),
    "polyglot": ("SaaS", "語言泡泡", ("f7d8fb", "38205a", "b5e597")),
    "flowkit": ("SaaS", "節點流程", ("0e1010", "d0fa75", "dfb8ff")),
    "relay": ("SaaS", "協作看板", ("5144d1", "e6e5fd", "1c1935")),
    "signal": ("SaaS", "深色數據", ("091110", "bcff60", "79dfcc")),
    "sunday": ("SaaS", "插畫客服", ("0c2758", "cfeafd", "ffdb61")),
    "foldform": ("SaaS", "撞色表單", ("b5a3ff", "d4fc73", "ff754c")),
    "tea-day": ("生活風格", "節氣茶帖", ("f5f2e8", "243e31", "93432b")),
    "stillwood": ("生活風格", "北歐選品", ("f9f9f6", "79604d", "232321")),
    "clayroom": ("生活風格", "陶藝手作", ("fff2cf", "ae3e24", "ffdc56")),
    "pedal": ("生活風格", "公路車隊", ("ff5226", "171717", "f5f3ed")),
    "sonata": ("生活風格", "弦樂夜曲", ("34121b", "edc791", "7a2335")),
    "tavola": ("生活風格", "義式餐桌", ("8b2019", "fff5df", "c75b31")),
    "wild-coast": ("生活風格", "戶外紀實", ("102422", "d4ff54", "f2f3eb")),
    "forma": ("生活風格", "建築編輯", ("21211f", "ad4319", "f8f8f5")),
    "paper-isle": ("生活風格", "紙本拼貼", ("113775", "fff7dc", "bf371d")),
    "brine": ("影像主視覺", "海浪光影", ("015648", "ffdb80", "96dace")),
    "aurora": ("影像主視覺", "極夜星空", ("0e1121", "b8f4dc", "ccc3ff")),
    "parfum": ("影像主視覺", "香氛靜物", ("fee7e6", "791938", "c48036")),
    "drift": ("影像主視覺", "飛速跑鞋", ("091fe1", "c1fc38", "101223")),
    "orbital": ("影像主視覺", "鈦金聲學", ("0d0d0d", "f1a255", "b6b1ae")),
    "mist-lodge": ("影像主視覺", "山林攝影", ("183c31", "e0ad69", "faf8ee")),
    "sunzip": ("影像主視覺", "普普撞色", ("fcec9e", "ff8918", "103499")),
    "night-wave": ("影像主視覺", "霓虹光影", ("09091a", "6766e7", "d3b4ff")),
    "kite": ("插畫與海報", "風箏慶典", ("a0ddfb", "ffca19", "183c9a")),
    "parade": ("插畫與海報", "港町手帖", ("faf0d6", "0d5660", "ab341e")),
    "soundcheck": ("插畫與海報", "地下音樂", ("ee60ad", "141313", "f4ff62")),
    "sprout": ("插畫與海報", "植物銅版", ("20472e", "fbf8e9", "eb7119")),
    "moonmail": ("插畫與海報", "太空郵便", ("282080", "ffdc54", "f2a3d6")),
    "exhibition": ("插畫與海報", "幾何海報", ("153749", "e77245", "f6f2e6")),
    "folio": ("插畫與海報", "復古版畫", ("17463b", "bc4536", "f5efdb")),
    "studio": ("插畫與海報", "植物插畫", ("183e2d", "f88136", "faf8ed")),
    "market-cart": ("插畫與海報", "暖色器物", ("8b3d24", "c59d7f", "f9f6ef")),
    "noteboard": ("工作介面", "共創便條", ("f4f3ed", "ffe684", "ffbbc9")),
    "diffdesk": ("工作介面", "並排校稿", ("11131a", "b5a8ff", "62d0b0")),
    "habitbox": ("工作介面", "柔彩打卡", ("ffe1c9", "d9eccd", "2b493b")),
    "cartograph": ("工作介面", "街區地圖", ("214dca", "a6dedd", "b8d999")),
    "inbox": ("工作介面", "紫藤信箱", ("f1effb", "5841c6", "ffdbbc")),
    "file-desk": ("工作介面", "深色多欄", ("142338", "5184b5", "a5cdf2")),
    "assistant": ("工作介面", "柔和留白", ("51388e", "dcd3f4", "f9f8fd")),
    "filters": ("工作介面", "密集表格", ("172b42", "006452", "f5f6f3")),
    "team-setup": ("工作介面", "分步導覽", ("173650", "86d4c6", "e6f5f2")),
}


# Source gallery highlights for catalog 1.6, independent of display order.
NEW = {
    "beacon", "hostline", "rackbay", "meshview", "greenbar",
    "cove", "keyring", "daypost", "portal", "hearth",
    "chroma", "subtext", "aircut", "lumos", "renderbay",
    "claims", "dispatch", "counter", "shiftbook", "remit",
    "strataworks", "lenslab", "loopmill", "arcspan", "roastery",
    "dealroom", "slotty", "ledgerly", "polyglot", "flowkit",
    "tea-day", "stillwood", "clayroom", "pedal", "sonata",
    "brine", "aurora", "parfum", "drift", "orbital",
    "kite", "parade", "soundcheck", "sprout", "moonmail",
    "noteboard", "diffdesk", "habitbox", "cartograph", "inbox",
}

# Useful entry points that work in a fresh tab without prior session data.
VISITS = {
    "beacon": {"node": "資源趨勢", "alerts": "異常事件", "rules": "監控規則"},
    "hostline": {"compare": "並排比較", "capacity": "空間規劃", "daily": "穩定度"},
    "rackbay": {"unit": "設備讀值", "power": "用電分布", "round": "巡檢表"},
    "meshview": {"region": "區域主機", "routes": "路徑比較", "history": "區域紀錄"},
    "greenbar": {"gpu": "顯示卡", "jobs": "排程", "log": "事件簿"},
    "cove": {"recover": "找回密碼", "post": "示範信箱", "stay": "我的旅程"},
    "keyring": {"verify": "裝置確認", "backup": "備用方式", "vault": "工作空間"},
    "daypost": {"code": "輸入驗證碼", "letters": "我的信箱", "help": "登入說明"},
    "portal": {"sso": "身分確認", "apps": "應用程式", "guide": "支援中心"},
    "hearth": {"profiles": "家庭成員", "library": "我的書架", "guide": "共讀說明"},
    "chroma": {"wipe": "前後對照", "contact": "全片總覽", "looks": "色調庫"},
    "subtext": {"style": "字幕外觀", "proof": "逐句校對", "export": "匯出"},
    "aircut": {"order": "編排", "notes": "章節筆記", "proof": "試讀"},
    "lumos": {"cues": "場景庫", "run": "演出順序", "patch": "燈具表"},
    "renderbay": {"frames": "影格分布", "nodes": "工作站", "done": "完成清單"},
    "cuecast": {"rundown": "節目流程", "graphics": "字卡編輯", "output": "播出監看"},
    "cutline": {"library": "專案素材庫", "captions": "字幕清單", "export": "匯出剪輯資料"},
    "takebook": {"list": "拍攝清單", "reel": "順序預演", "sheet": "通告單"},
    "mixroom": {"pattern": "步進編曲", "scenes": "混音快照", "bounce": "輸出 WAV"},
    "claims": {"archive": "簽核歷程", "budget": "部門預算", "policy": "核銷規則"},
    "dispatch": {"load": "配車", "runs": "出車表", "log": "異動紀錄"},
    "counter": {"cash": "現金收款", "receipt": "收據", "sales": "交班"},
    "shiftbook": {"edit": "調整班別", "coverage": "人力檢查", "hours": "工時統計"},
    "remit": {"matches": "配對紀錄", "exceptions": "異常款項", "close": "結算摘要"},
    "stockroom": {"receive": "到貨驗收", "count": "盤點作業", "orders": "補貨單"},
    "daymark": {"edit": "預約編輯", "review": "發布前核對", "published": "公開班表"},
    "gatehouse": {"members": "成員管理", "preview": "權限預覽", "audit": "異動記錄"},
    "pulsegrid": {"signals": "服務明細", "incidents": "告警佇列", "log": "處理紀錄"},
    "strataworks": {"projects": "工程實績", "field": "施工筆記", "brief": "合作需求"},
    "lenslab": {"selector": "模組選型", "sheet": "技術資料", "sample": "樣品需求"},
    "loopmill": {"chips": "樣板牆", "process": "再製故事", "kit": "我的樣盒"},
    "arcspan": {"study": "剖面研究", "walk": "導覽場次", "pass": "參觀證"},
    "roastery": {"beans": "本季配方", "supply": "供應試算", "sheet": "備貨單"},
    "aerfield": {"projects": "發電場址", "estimate": "綠電試算", "impact": "社區共好"},
    "hushform": {"range": "全系列", "compare": "規格比較", "design": "結構與材質"},
    "portlane": {"schedule": "船期表", "track": "貨態追蹤", "guide": "託運指南"},
    "margin": {"work": "合作故事", "notes": "田野手記", "workshop": "工作坊"},
    "dealroom": {"deals": "商機清單", "detail": "跟進紀錄", "forecast": "預測報表"},
    "slotty": {"times": "挑時間", "invite": "會議邀請", "agenda": "我的行程"},
    "ledgerly": {"report": "營收報表", "movement": "增減明細", "plan": "方案比較"},
    "polyglot": {"editor": "翻譯工作台", "preview": "介面試讀", "bundle": "語系檔"},
    "flowkit": {"rules": "編輯規則", "simulate": "試跑", "runs": "執行紀錄"},
    "relay": {"board": "專案看板", "activity": "活動紀錄", "pricing": "方案費用"},
    "signal": {"overview": "分析總覽", "funnel": "轉換漏斗", "pricing": "用量試算"},
    "sunday": {"inbox": "收件匣", "snippets": "回覆範本", "report": "服務週報"},
    "foldform": {"templates": "範本庫", "build": "編輯表單", "fill": "試填問卷"},
    "tea-day": {"leaves": "茶單", "steep": "沖泡室", "journal": "品茶記"},
    "stillwood": {"build": "挑選木色", "size": "量尺寸", "list": "我的清單"},
    "clayroom": {"studio": "捏一個", "calendar": "課表", "ticket": "我的陶票"},
    "pedal": {"routes": "選路線", "pace": "配速計畫", "ride": "騎乘卡"},
    "sonata": {"program": "節目單", "seats": "選座", "pass": "我的票券"},
    "tavola": {"menu": "今日菜單", "kitchen": "小館故事", "reserve": "預約座位"},
    "wild-coast": {"routes": "找步道", "bluff": "青岬稜線", "gear": "裝備清單"},
    "forma": {"works": "作品索引", "house": "海光宅", "brief": "洽談專案"},
    "paper-isle": {"books": "本月選書", "ferry": "短篇試讀", "events": "共讀活動"},
    "brine": {"conditions": "潮汐表", "lessons": "課程", "plan": "我的浪日"},
    "aurora": {"nights": "觀測夜", "camera": "試鏡", "album": "取景簿"},
    "parfum": {"notes": "香調", "gift": "禮物包裝", "card": "我的卡片"},
    "drift": {"build": "結構", "fit": "找鞋碼", "tryon": "試穿單"},
    "orbital": {"listen": "試聽", "tune": "調音室", "profiles": "我的音色"},
    "mist-lodge": {"rooms": "比較客房", "table": "山中食堂", "walk": "林間散步"},
    "sunzip": {"mixes": "調飲實驗室", "faq": "配送問答"},
    "night-wave": {"catalog": "曲庫", "queue": "播放佇列", "studio": "製作手記"},
    "kite": {"program": "節目表", "schedule": "我的一天", "map": "找場地"},
    "parade": {"spots": "三個停靠點", "visit": "讀故事", "book": "集章本"},
    "soundcheck": {"artists": "演出陣容", "stage": "舞台時間", "playlist": "我的夜場"},
    "sprout": {"flora": "種子圖譜", "pouch": "我的紙袋", "slip": "交換憑單"},
    "moonmail": {"draw": "製票", "album": "票冊", "preview": "輸出"},
    "exhibition": {"guide": "展間導覽", "visit": "參觀資訊"},
    "folio": {"about": "創作者", "edition": "版畫選集", "brief": "委託創作"},
    "studio": {"gallery": "花作選集", "estimate": "費用試算", "visit": "走進花房"},
    "market-cart": {"cup": "赤土線紋杯", "clay": "製作日誌", "care": "保養與取貨"},
    "noteboard": {"edit": "寫一張", "vote": "點點投票", "summary": "回顧"},
    "diffdesk": {"thread": "註記", "draft": "整合稿", "history": "修訂紀錄"},
    "habitbox": {"week": "整週記錄", "add": "新習慣", "review": "週回顧"},
    "cartograph": {"places": "地點庫", "route": "編排行程", "guide": "行程卡"},
    "inbox": {"reply": "撰寫回覆", "rules": "自動標籤", "drafts": "草稿夾"},
    "file-desk": {"search": "搜尋素材", "preview": "文件預覽", "bin": "回收區"},
    "assistant": {"library": "筆記本", "tasks": "待辦清單"},
    "filters": {"detail": "訂單明細", "stores": "門市報表"},
    "team-setup": {"members": "團隊名單", "permissions": "權限說明", "activity": "活動紀錄"},
}


def search_terms(row, taxonomy):
    """Index common page names and the actions actually offered by this example."""
    key, page = row["id"], row["page"]
    group, style, _ = LOOKS[key]
    # Ranking uses some task-specific phrases as hints for an entire page type.
    # Do not make "OTP" match every login form or "GPU" match every server.
    common = {
        "fleet": ["server", "servers", "server monitoring", "伺服器", "主機", "監控", "監控server", "多台", "服務器",
                  "主機監控", "監控伺服器", "伺服器狀況", "伺服器管理", "多機監控"],
        "login": ["login", "log in", "sign in", "sign-in", "signin", "登入", "登入頁", "登錄頁", "登入畫面", "登入頁面風格"],
    }
    terms = [key, row["title"], group, style, row["task"]]
    terms.extend(common.get(page, taxonomy["page"][page]))
    terms.extend(taxonomy["industry"][row["industry"]])
    for name in row["style"]:
        terms.extend(taxonomy["style"][name])
    for state in row["states"]:
        for action in state["actions"]:
            terms.extend(taxonomy["actions"][action])
    terms.extend(VISITS[key].values())
    return " ".join(dict.fromkeys(terms))


def shortcuts(key, prefix=""):
    links = "".join(f'<a href="{prefix}{key}/index.html#{view}">{label}</a>'
                    for view, label in VISITS[key].items())
    return f'<div class="shortcuts">{links}</div>'


def ordered(rows):
    order = {key: i for i, key in enumerate(LOOKS)}
    return sorted(rows, key=lambda row: order[row["id"]])


def swatches(key):
    circles = ''.join(f'<circle cx="{7+20*i}" cy="8" r="6.5" fill="#{color}"/>'
                      for i, color in enumerate(LOOKS[key][2]))
    return (f'<svg aria-hidden="true" class="swatches" width="54" height="16" '
            f'viewBox="0 0 54 16" stroke="#14223826">{circles}</svg>')
