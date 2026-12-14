"""Generate file:// gallery pages. Only read normalized, already approved data."""
from html import escape
import json

if __package__:
    from .looks import LOOKS, ordered, search_terms, shortcuts, swatches
else:
    from looks import LOOKS, ordered, search_terms, shortcuts, swatches

LABELS = {"layout": "版面", "reason": "取捨", "type": "字體", "palette": "配色", "spacing": "間距", "motion": "動效"}
TITLES = {
    "fleet-health": "篩出異常主機", "host-trends": "檢查主機用量", "host-ack": "確認警告", "next-sample": "推進監控時間",
    "sort-hosts": "依磁碟排序", "pin-hosts": "勾選第三台", "compare-hosts": "三機比較", "report-host": "逐時連線",
    "rack-heat": "溫度分布", "rack-unit": "設備讀值", "rack-check": "記錄巡檢",
    "route-loss": "切換封包遺失", "zone-health": "區域鑽取", "path-latency": "比較路徑",
    "gpu-load": "高負載節點", "gpu-drain": "暫停接單", "gpu-pull": "領取工作",
    "login-error": "帳密錯誤", "show-password": "顯示密碼", "member-home": "會員行程", "reset-password": "重設密碼",
    "choose-passkey": "確認裝置", "passkey-cancel": "取消裝置驗證", "backup-login": "備用碼登入", "used-code": "拒絕重複使用",
    "mail-otp": "領取驗證碼", "resend-otp": "舊碼失效", "verify-otp": "登入信箱",
    "find-tenant": "查找組織", "sso-account": "企業身分", "sso-apps": "合作應用",
    "select-reader": "切換讀者", "reader-pin": "PIN 開鎖", "lock-reader": "鎖定書架",
    "color-preset": "電影色調", "save-grade": "收藏色調", "grade-wipe": "畫面前後對照", "grade-all": "整批調色",
    "caption-overlap": "時碼衝突", "dual-caption": "修訂翻譯", "clip-language": "單語預覽", "webvtt-file": "輸出字幕",
    "trim-talk": "剪除雜句", "reorder-talk": "調整訪談", "talk-notes": "章節試讀",
    "light-scene": "切換燈景", "light-cue": "保存推桿", "blackout": "暫時全暗",
    "render-resume": "恢復算圖", "render-progress": "釋放工作站", "render-frames": "逐格檢查",
    "approve-expense": "核准費用", "expense-return": "退回補件", "check-funds": "餘額不足", "undo-expense": "撤銷簽核",
    "delivery-limit": "超出容量", "delivery-assign": "分派乙車", "delivery-run": "出車表",
    "pos-add": "加購麵包", "cash-short": "收款不足", "pos-receipt": "結帳收據",
    "draft-shift": "調班預覽", "staff-shift": "套用輪班", "weekly-hours": "核對工時",
    "match-party": "識別不同客戶", "pair-many": "合併單據", "paired-pay": "確認對帳",
    "construction-tour": "切換工程", "civic-work": "挑選領域", "civic-brief": "準備合作提綱",
    "lens-layers": "鏡片結構", "select-optics": "應用選型", "lens-sample": "試作數量",
    "material-view": "切換樣板", "material-kit": "配對樣品", "material-remove": "調整樣盒",
    "drawing-layer": "隱藏圖註", "bridge-detail": "閱讀橋面", "office-walk": "調整參訪時段",
    "coffee-blend": "挑選配方", "coffee-volume": "換算用量", "coffee-stock": "整理備貨單",
    "deal-phase": "查看提案", "deal-note": "推進商機", "deal-forecast": "加權預測",
    "zone-clock": "跨日換算", "zone-invite": "確認跨國時段", "add-meeting": "排入行程",
    "mrr-window": "切換半年", "mrr-bridge": "查看月變化", "tier-split": "拆分方案",
    "locale-switch": "語系切換", "locale-token": "變數檢查", "locale-check": "翻譯試讀",
    "flow-gate": "編輯節點", "flow-run": "分流試跑", "flow-history": "執行快照",
    "tea-menu": "節氣茶單", "tea-brew": "沖泡指南", "tea-notes": "試飲記錄",
    "wood-tone": "木色選配", "chair-list": "家居清單", "chair-width": "容納試算",
    "kiln-pick": "釉色預覽", "kiln-time": "找時段", "kiln-ticket": "陶票",
    "cycle-profile": "路線海拔", "cycle-pace": "配速規劃", "cycle-checklist": "騎乘卡",
    "chamber-program": "章節導聆", "chamber-seats": "音樂廳選座", "chamber-pass": "預選票",
    "surf-tide": "潮位曲線", "surf-lesson": "教練課程", "surf-day": "海灘袋",
    "polar-night": "觀測夜", "polar-exposure": "試鏡設定", "polar-frames": "取景簿",
    "perfume-notes": "香調層次", "perfume-wrap": "禮盒配色", "perfume-letter": "禮物卡",
    "sole-layer": "結構熱點", "sole-fit": "鞋碼估算", "sole-list": "試穿清單",
    "acoustic-demo": "音色試聽", "acoustic-tune": "音量比例", "acoustic-profiles": "音色記憶",
    "kite-overlap": "場次重疊", "kite-agenda": "自選節目", "kite-map": "集合地圖",
    "port-walk": "港町散步", "port-stamp": "蓋紀念章", "port-letter": "解鎖來信",
    "gig-filter": "依曲風", "gig-clock": "舞台時鐘", "gig-follow": "追蹤樂團",
    "seed-types": "植物圖譜", "seed-pouch": "種子紙袋", "seed-slip": "交換憑單",
    "stamp-design": "主題套色", "stamp-album": "票冊", "stamp-proof": "向量輸出",
    "sticky-draft": "便條預覽", "sticky-wall": "加入想法", "sticky-poll": "點點投票", "sticky-rank": "回顧排名",
    "copy-decide": "逐段決定", "copy-comment": "校稿註記", "copy-merge": "整合稿", "copy-undo": "復原修訂",
    "habit-day": "每日打卡", "habit-week": "補登週曆", "habit-goal": "目標天數", "habit-review": "週回顧",
    "city-marker": "選地圖標記", "city-route": "調整順序", "city-card": "行程預覽",
    "letter-filter": "信件搜尋", "letter-label": "規則預覽", "letter-reply": "回覆草稿", "letter-saved": "草稿夾",
    "camera-ready": "預選機位", "camera-live": "直切播出", "lower-title": "套用字卡", "program-feed": "監看輸出",
    "blade": "分割片段", "clip-title": "編輯字幕", "clip-order": "調整順序", "edit-list": "匯出剪輯單",
    "shot-length": "分鏡秒數", "shot-done": "標記已拍", "shot-open": "只看待拍", "call-sheet": "列印通告",
    "solo-track": "獨聽鼓組", "beat-grid": "切換節奏", "mix-scene": "混音快照", "mix-wav": "WAV 輸出",
    "below-stock": "安全量篩選", "partial-stock": "分批驗收", "after-stock": "核對存量", "stock-audit": "盤點異動",
    "time-clash": "時段衝突", "schedule-draft": "排程草稿", "schedule-review": "核對預約", "schedule-live": "發布班表",
    "role-draft": "權限連動", "role-applied": "套用權限", "member-policy": "成員視角", "policy-log": "權限稽核",
    "service-window": "監控時窗", "alert-detail": "告警明細", "alert-ack": "認領告警", "alert-closed": "告警結案",
    "sites": "場址篩選", "profile": "場址介紹", "target": "用電試算", "plan": "綠電提案",
    "range": "產品選型", "model": "型號明細", "compare": "規格比較", "quote": "詢價單",
    "late": "查無航班", "schedule": "船期表", "sailing-list": "我的航程", "parcel": "貨態追蹤",
    "stories": "產業篩選", "case-study": "顧問案例", "agenda": "安排日期", "brief": "工作坊議程",
    "board": "專案看板", "new": "新增任務", "list": "清單檢視", "activity": "任務動態",
    "traffic": "到站趨勢", "rate": "占到站人數", "previous": "占上一步", "report": "已存報表",
    "assign": "信件分派", "note": "內部便條", "reply": "客服回覆", "closed": "結案",
    "templates": "範本庫", "build": "編輯表單", "branch": "條件追問", "answers": "回覆分析",
    "rooms": "選擇客房", "itinerary": "我的行程", "recipe": "調飲配方", "checkout": "結帳",
    "liked": "收藏曲目", "queue": "播放佇列", "exhibits": "展間導覽", "pass": "參觀清單",
    "menu": "今日菜單", "seats": "剩餘席次", "elevation": "路線高度圖", "kit": "裝備清單",
    "reading": "試讀", "shelf": "書架", "event": "共讀報名", "ceramics": "器物詳情",
    "edition": "版畫尺寸", "commission": "委託單", "flowers": "花作選集", "estimate": "費用試算",
    "todo": "待辦清單", "notebook": "筆記搜尋", "saved": "整理紀錄", "member": "成員名單",
    "audit": "活動紀錄", "file": "檔案預覽", "bin": "逐筆還原", "fulfill": "模擬出貨", "branches": "門市報表",
    "unavailable": "客滿改期", "available": "可入住", "pack": "選擇規格", "bag": "加入購物袋",
    "seek": "播放進度", "track": "切換曲目", "mute": "靜音",
    "start": "初始畫面", "full": "場次額滿", "chosen": "選取場次", "back": "返回修改", "done": "完成",
    "results": "篩選結果", "error": "錯誤", "retry": "重試成功", "empty": "空狀態", "dark": "深色模式",
    "cancel": "取消", "quantity": "調整數量", "bill": "費用明細", "limit": "庫存不足",
    "detail": "作品詳情", "return": "返回清單", "story": "創作故事", "contact": "聯絡入口",
    "service": "服務內容", "invalid": "欄位錯誤", "role": "成員權限", "invite": "邀請",
    "stopped": "中止回應", "retrying": "重新生成", "reference": "資料來源", "selected": "跨區選取",
    "trash": "移到回收區", "undo": "復原", "fallback": "圖片替代", "review": "確認內容",
}
ART = {
    "desktop": '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8m-4-3v3"/>',
    "mobile": '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    "compare": '<rect x="2" y="4" width="8" height="16" rx="1"/><rect x="14" y="4" width="8" height="16" rx="1"/>',
    "search": '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    "open": '<path d="M5 19 19 5M5 5h14v14"/>',
    "back": '<path d="M20 12H4l7-7m-7 7 7 7"/>',
    "close": '<path d="M5 5l14 14M5 19 19 5"/>',
}


def icon(name):
    return ('<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" '
            'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ART[name] + '</svg>')


def doc(title, version, main, prefix="", payload=None):
    data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return f"""<!doctype html>
<html lang="zh-Hant-TW"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'self' file:; script-src 'self' file:; base-uri 'none'; form-action 'none'">
<title>{escape(title)} · DesignWeave</title><link rel="stylesheet" href="{prefix}gallery.css">
<script type="application/json" id="data">{data}</script><script defer src="{prefix}gallery.js"></script></head>
<body><a class="skip" href="#main">跳至內容</a><header><div class="wrap bar">
<a class="brand" href="{prefix}index.html"><svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36">
<rect width="36" height="36" rx="10" fill="#172b42"/>
<g stroke-linecap="round" fill="none" stroke-width="3"><path stroke="#81e3c4" d="M6 10h4c8 0 8 16 17 16h3M6 17h3c5 0 6 11 12 13"/>
<path stroke="#fff" d="M6 26h4c8 0 8-16 17-16h3M19 9l2-2"/></g></svg>DesignWeave</a>
<span class="local">離線案例庫 <span>v{version}</span></span>
<a href="{prefix}LICENSE" class="license">MIT 授權 {icon("open")}</a></div></header>
<main class="wrap" id="main">{main}</main>
<footer class="wrap">DesignWeave　/　原創示範 · 所有資料與操作均為本機模擬</footer></body></html>
""".encode()


def switch():
    return f"""<div class="switch enhanced" role="group" aria-label="預覽裝置">
<button data-device="desktop" aria-pressed="true">{icon('desktop')}桌面</button>
<button data-device="mobile" aria-pressed="false">{icon('mobile')}手機</button></div>"""


def pictures(row, state, prefix):
    result = []
    for device, size, label in [("desktop", "1440x900", "桌面"), ("mobile", "390x844", "手機")]:
        url = f'{prefix}previews/{row["id"]}/{state["id"]}/{size}.png'
        alt = escape(row["title"] + " · " + label + " · " + state["expect"])
        result.append(f'<img class="{device}" loading="lazy" alt="{alt}" src="{url}">')
    return '<div class="pictures">' + ''.join(result) + '</div>'


def option(key, label):
    return f'<option value="{escape(key)}">{escape(label)}</option>'


def select(key, title, choices):
    options = ''.join(option(k, v) for k, v in sorted(choices.items()))
    return f'<label><span class="sr">{title}</span><select name="{key}">{option("", title)}{options}</select></label>'


def case_detail(row, version, meta):
    key = row["id"]
    credit = "".join(f'<br>{escape(note)}' for note in row["rights"]["credits"])
    decisions = "".join(f'<div><dt>{label}</dt><dd>{escape(row["design"][k])}</dd></div>' for k, label in LABELS.items())
    tabs, frames = [], []
    for state in row["states"]:
        sid = state["id"]
        label = escape(TITLES[sid])
        tabs.append(f'<button type="button" data-state="{sid}" aria-pressed="false">{label}</button>')
        query = state.get("query", "")
        frames.append(f"""<article id="view-{sid}" class="view">
<h2>{label}</h2><p class="expect">{escape(state["expect"])}</p>
<div class="frame">{pictures(row, state, "../")}</div>
<details class="source"><summary>檢視相關原始碼 · {escape(state["source"])} · 第 {state["line"]} 行起</summary>
<pre tabindex="0"><code>{escape(state["excerpt"])}</code></pre></details>
<p class="sub">重現方式　{escape(state['how'])}</p>
<a class="try" href="../examples/{key}/index.html{escape(query)}">開啟互動範例 {icon("open")}</a></article>""")
    main = f"""<a class="back" href="../index.html">{icon("back")}全部案例</a>
<div class="hero detail"><div><p class="kicker">{escape(meta["industry"])}　/　{escape(meta["page"])}</p>
<h1>{escape(row["title"])}</h1><p>{escape(row["task"])}</p></div>{switch()}</div>
<nav class="states enhanced" aria-label="操作狀態">{''.join(tabs)}</nav>
<div class="detail-grid"><section aria-label="狀態預覽">{''.join(frames)}</section>
<aside><h2>設計筆記</h2><dl>{decisions}</dl>
<h3>適用情境</h3><p>{escape(row['useWhen'])}</p>
<h3>使用限制</h3><p>{escape(row['avoidWhen'])}</p>
<hr><p class="sub">{key} · {row['version']}<br>原創 · MIT · {row["reviewDate"]} 審核{credit}<br>Chromium {escape(row["browser"])}<br>320、390、768、1440 px</p></aside></div>"""
    return doc(row["title"], version, main, "../", {"id": key})


def pages(rows, catalog):
    tax, version = catalog["taxonomy"], catalog["catalogVersion"]
    result, cards, data = {}, [], []
    filters = {key: {} for key in ["page", "industry", "style", "state", "action"]}
    for row in ordered(rows):
        key, title = row["id"], row["title"]
        group, style, _ = LOOKS[key]
        meta = {f: tax[f][row[f]][0] for f in ("page", "industry")}
        for field in meta:
            filters[field][row[field]] = meta[field]
        for name in row["style"]:
            filters["style"][name] = tax["style"][name][0]
        states, tags = [], [search_terms(row, tax)]
        for state in row["states"]:
            name = state["id"]
            filters["state"][name] = TITLES[name]
            tags.extend([TITLES[name], state["expect"]])
            for action in state["actions"]:
                filters["action"][action] = tax["actions"][action][0]
            states.append({"id": name, "label": TITLES[name], "expect": state["expect"], "actions": state["actions"]})
        data.append({"id": key, "title": title, "page": row["page"], "industry": row["industry"],
                     "style": row["style"], "states": states, "tags": " ".join(tags),
                     "choice": row["design"]["reason"], "avoid": row["avoidWhen"]})
        start = next(s for s in row["states"] if s["id"] == "start")
        href = f'details/{key}.html'
        cards.append(f"""<article class="card" data-case="{key}">
<a href="{href}" class="cover" aria-label="檢視{escape(title)}">
<div class="screen">{pictures(row, start, "")}</div></a>
<div class="caption"><div class="tag">{escape(style)}　/　{escape(meta["page"])}{swatches(key)}</div>
<h2><a href="{href}">{escape(title)} {icon("open")}</a></h2><p>{escape(row["task"])}</p>
{shortcuts(key, "examples/")}
<div class="actions"><a class="visit" href="examples/{key}/index.html">開啟作品 {icon("open")}</a><span>{len(states)} 個狀態</span>
<label class="enhanced"><input type="checkbox" value="{key}" aria-label="比較{escape(title)}">比較</label></div>
</div></article>""")
        result[href] = case_detail(row, version, meta)
    controls = ''.join(select(k, name, filters[k]) for k, name in
                       [("page", "頁面類型"), ("industry", "產業"), ("style", "視覺風格"), ("state", "畫面狀態"), ("action", "互動任務")])
    main = f"""<div class="hero"><div><h1>設計案例庫</h1>
<p>點截圖看狀態與原始碼，或直接開啟網站和工作區。</p></div>
<button id="compare" class="primary enhanced" disabled>{icon('compare')}比較案例 <span id="count">0 / 3</span></button></div>
<div class="tools enhanced">
<label class="search">{icon("search")}<input maxlength="160" type="search" aria-label="搜尋案例" placeholder="搜尋案例、動作或關鍵字"></label>
<button class="toggle" aria-expanded="false" aria-controls="refine">篩選</button><div class="refine" id="refine">{controls}<button id="reset">清除條件</button></div></div>
<div class="results"><div id="result" role="status">共 {len(rows)} 個案例</div>{switch()}</div>
<div class="cards">{''.join(cards)}</div>
<div id="none" hidden><h2>沒有符合的案例</h2><p>試試其他關鍵字，或清除目前的篩選條件。</p><button class="primary">重設搜尋</button></div>
<div id="tray" class="enhanced" hidden><div class="selected"></div><button id="pair" class="primary">{icon("compare")}比較</button></div>
<p id="feedback" class="sr" role="status"></p>
<dialog aria-labelledby="compare-title"><div class="dialog-top"><h2 id="compare-title">並排比較</h2>
<button id="dismiss" aria-label="關閉比較">{icon("close")}</button></div>
<div class="line">{select("shared", "初始畫面", {k:v for k,v in filters["state"].items() if k!="start"})}{switch()}</div>
<div id="columns"></div></dialog>"""
    result["index.html"] = doc("設計案例庫", version, main, payload=data)
    return result
