"""Presentation order, visible style names and representative colors for both galleries."""
# Group, style, three swatches. These labels do not change task ranking.
LOOKS = {
    "cuecast": ("影音製作", "雙屏導播", ("e5fa75", "1b1e23", "63e89e")),
    "cutline": ("影音製作", "多軌剪輯", ("bb9bff", "1b1b22", "64d9bc")),
    "takebook": ("影音製作", "手繪分鏡", ("244fd2", "f5f1e7", "c44632")),
    "mixroom": ("影音製作", "硬體混音", ("ff7c40", "2d2d2b", "f6f0e8")),
    "stockroom": ("後台管理", "倉儲後台", ("123c31", "d3f494", "f5f7f3")),
    "daymark": ("後台管理", "柔彩排程", ("bd4020", "ffe2d4", "dceee4")),
    "gatehouse": ("後台管理", "權限矩陣", ("5942ca", "e7dfff", "d6f2ed")),
    "pulsegrid": ("後台管理", "深色監控", ("59e5d4", "0c111a", "f6b959")),
    "aerfield": ("企業官網", "海上風場", ("083c3d", "b8f6d5", "6193c0")),
    "hushform": ("企業官網", "工業型錄", ("b0351c", "f7f5ee", "251e1c")),
    "portlane": ("企業官網", "海運調度", ("072c49", "ff733d", "dcebf3")),
    "margin": ("企業官網", "顧問誌", ("521a2a", "faf5e9", "f1cb8b")),
    "relay": ("SaaS", "協作看板", ("5144d1", "e6e5fd", "1c1935")),
    "signal": ("SaaS", "深色數據", ("091110", "bcff60", "79dfcc")),
    "sunday": ("SaaS", "插畫客服", ("0c2758", "cfeafd", "ffdb61")),
    "foldform": ("SaaS", "撞色表單", ("b5a3ff", "d4fc73", "ff754c")),
    "tavola": ("生活風格", "義式餐桌", ("8b2019", "fff5df", "c75b31")),
    "wild-coast": ("生活風格", "戶外紀實", ("102422", "d4ff54", "f2f3eb")),
    "forma": ("生活風格", "建築編輯", ("21211f", "ad4319", "f8f8f5")),
    "paper-isle": ("生活風格", "紙本拼貼", ("113775", "fff7dc", "bf371d")),
    "mist-lodge": ("影像主視覺", "山林攝影", ("183c31", "e0ad69", "faf8ee")),
    "sunzip": ("影像主視覺", "普普撞色", ("fcec9e", "ff8918", "103499")),
    "night-wave": ("影像主視覺", "霓虹光影", ("09091a", "6766e7", "d3b4ff")),
    "exhibition": ("插畫與海報", "幾何海報", ("153749", "e77245", "f6f2e6")),
    "folio": ("插畫與海報", "復古版畫", ("17463b", "bc4536", "f5efdb")),
    "studio": ("插畫與海報", "植物插畫", ("183e2d", "f88136", "faf8ed")),
    "market-cart": ("插畫與海報", "暖色器物", ("8b3d24", "c59d7f", "f9f6ef")),
    "file-desk": ("工作介面", "深色多欄", ("142338", "5184b5", "a5cdf2")),
    "assistant": ("工作介面", "柔和留白", ("51388e", "dcd3f4", "f9f8fd")),
    "filters": ("工作介面", "密集表格", ("172b42", "006452", "f5f6f3")),
    "team-setup": ("工作介面", "分步導覽", ("173650", "86d4c6", "e6f5f2")),
}


# Useful entry points that work in a fresh tab without prior session data.
VISITS = {
    "cuecast": {"rundown": "節目流程", "graphics": "字卡編輯", "output": "播出監看"},
    "cutline": {"library": "專案素材庫", "captions": "字幕清單", "export": "匯出剪輯資料"},
    "takebook": {"list": "拍攝清單", "reel": "順序預演", "sheet": "通告單"},
    "mixroom": {"pattern": "步進編曲", "scenes": "混音快照", "bounce": "輸出 WAV"},
    "stockroom": {"receive": "到貨驗收", "count": "盤點作業", "orders": "補貨單"},
    "daymark": {"edit": "預約編輯", "review": "發布前核對", "published": "公開班表"},
    "gatehouse": {"members": "成員管理", "preview": "權限預覽", "audit": "異動記錄"},
    "pulsegrid": {"signals": "服務明細", "incidents": "告警佇列", "log": "處理紀錄"},
    "aerfield": {"projects": "發電場址", "estimate": "綠電試算", "impact": "社區共好"},
    "hushform": {"range": "全系列", "compare": "規格比較", "design": "結構與材質"},
    "portlane": {"schedule": "船期表", "track": "貨態追蹤", "guide": "託運指南"},
    "margin": {"work": "合作故事", "notes": "田野手記", "workshop": "工作坊"},
    "relay": {"board": "專案看板", "activity": "活動紀錄", "pricing": "方案費用"},
    "signal": {"overview": "分析總覽", "funnel": "轉換漏斗", "pricing": "用量試算"},
    "sunday": {"inbox": "收件匣", "snippets": "回覆範本", "report": "服務週報"},
    "foldform": {"templates": "範本庫", "build": "編輯表單", "fill": "試填問卷"},
    "tavola": {"menu": "今日菜單", "kitchen": "小館故事", "reserve": "預約座位"},
    "wild-coast": {"routes": "找步道", "bluff": "青岬稜線", "gear": "裝備清單"},
    "forma": {"works": "作品索引", "house": "海光宅", "brief": "洽談專案"},
    "paper-isle": {"books": "本月選書", "ferry": "短篇試讀", "events": "共讀活動"},
    "mist-lodge": {"rooms": "比較客房", "table": "山中食堂", "walk": "林間散步"},
    "sunzip": {"mixes": "調飲實驗室", "faq": "配送問答"},
    "night-wave": {"catalog": "曲庫", "queue": "播放佇列", "studio": "製作手記"},
    "exhibition": {"guide": "展間導覽", "visit": "參觀資訊"},
    "folio": {"about": "創作者", "edition": "版畫選集", "brief": "委託創作"},
    "studio": {"gallery": "花作選集", "estimate": "費用試算", "visit": "走進花房"},
    "market-cart": {"cup": "赤土線紋杯", "clay": "製作日誌", "care": "保養與取貨"},
    "file-desk": {"search": "搜尋素材", "preview": "文件預覽", "bin": "回收區"},
    "assistant": {"library": "筆記本", "tasks": "待辦清單"},
    "filters": {"detail": "訂單明細", "stores": "門市報表"},
    "team-setup": {"members": "團隊名單", "permissions": "權限說明", "activity": "活動紀錄"},
}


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
