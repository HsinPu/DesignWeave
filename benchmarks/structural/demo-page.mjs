// Only used by the two built-in static demos. Reuse the original measured task images.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {warehouse} from './sites.mjs'
import {monitorFiles} from './monitor.mjs'

export async function demoPage(result,kind='static'){
  assert.ok(['monitor','static'].includes(kind))
  const monitor=kind==='monitor'
  const source=monitor?await monitorFiles():warehouse()
  const task=monitor?'node12':'line02'
  const title=monitor?'伺服器監控':'訂單配貨'
  const site=monitor?'潮汐計算室':'東港倉庫'
  const headline=monitor?'兩台主機，同樣的 GPU 使用率':'同一筆訂單，三種操作方式'
  const guide=monitor?'點「查看 tw-12」，核對取樣 <code>S743</code>、溫度 <code>89 °C</code> 和十筆讀值，再清除選取。':
    '點第二列的「配貨」，確認明細顯示 <code>C91-02</code>。再取消選取，看看焦點回到哪一列。'
  const description=result.assistant==='local'?'由助手在本次示範讀取來源、提出任務並核對案例。':'操作題由測試程式提供。'
  const notes=monitor?{
    original:['重構前','清單在上，取樣在下。選一台主機，往下捲動就能看到它的取樣和負載圖。'],
    A:['A　頁內索引','從目錄選擇「單卡取樣」即可跳到讀值。每個區塊皆可返回目錄。'],
    B:['B　並排工作區','寬螢幕把主機和取樣並排。從取樣返回時，焦點回到剛剛選取的主機。'],
    C:['C　依序操作','用「下一項」從主機清單移到取樣和交接，再用「上一項」回查。']
  }:{
    original:['重構前','清單、明細與出庫說明依次往下排列。原有的配貨、取消和說明連結可直接操作。'],
    A:['A　頁內索引','選擇目錄中的「配貨明細」，跳到明細區。每個區塊都有回到目錄的入口。'],
    B:['B　並排工作區','寬螢幕將清單與明細並排。選完品項後，可從明細返回剛才那一列。'],
    C:['C　依序操作','用「下一項」從品項進入明細，再往出庫說明走。「上一項」帶你回到前一區。']
  }
  const {work,choice}=result
  const {version}=JSON.parse(await readFile(new URL('../../package.json',import.meta.url)))
  assert.match(version,/^\d+\.\d+\.\d+$/)
  assert.ok(['A','B','C'].includes(choice)&&result.status==='preview'&&result.writesToInput===false)
  assert.ok(result.outstanding.includes('independent-visual-review'))
  const read=async file=>JSON.parse(await readFile(join(work,file+'.json')))
  const screens={},widths=new Set()
  const {groups}=await read('matches')
  const products=new Set(groups.flatMap(g=>g.cells.map(c=>c.id))).size
  assert.equal(groups.reduce((n,g)=>n+g.cells.length,0),result.compared)
  for(const name of ['original','A','B','C']){
    const key=name==='original'?'before':name
    const measured=await read('measurements/'+key)
    for(const screen of measured.screens)widths.add(screen.point.width)
    screens[name]={}
    for(const w of [320,1440]){
      const image=measured.screens.find(s=>s.point.path==='index.html'&&s.point.width===w&&s.task===task)
      assert.ok(image&&/^screens\/(?:before|[ABC])\/[a-z0-9-]+\.png$/.test(image.file))
      assert.equal(createHash('sha256').update(await readFile(join(work,image.file))).digest('hex'),image.sha)
      screens[name][w]=image.file
    }
  }
  assert.ok(Number.isInteger(result.usage.screens))
  await mkdir(join(work,'original'))
  for(const [path,data] of Object.entries(source))await writeFile(join(work,'original',path),data,{flag:'wx'})
  const html=`<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · 結構重構試用 | DesignWeave</title>
<style>
*{box-sizing:border-box}
:root{font:16px/1.6 system-ui,"Microsoft JhengHei",sans-serif;color:#132e2b;background:#f6f8f6;--line:#cdd9d4;--ink:#006955}
body,h1,h2,p{margin:0}
header{background:white;border-bottom:1px solid var(--line)}
.wrap{width:min(1440px,94%);margin:auto}
header .wrap,nav,.rail,footer,.choices,.devices,.more{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}
header .wrap{min-height:65px}
a,button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;color:var(--ink);text-underline-offset:4px;gap:.6rem}
button{border:0;padding:.55rem 1rem;background:none;cursor:pointer;font:inherit;font-weight:650;border-radius:6px;color:#244942}
button[aria-pressed=true]{background:#006955;color:white}
button:hover{box-shadow:inset 0 0 0 2px var(--ink)}
:focus-visible{outline:3px solid #a9470b;outline-offset:3px}
.brand{font:bold 20px/1.1 system-ui;display:flex;gap:12px;align-items:center}
small{font-size:13px;color:#48635d;font-weight:500;letter-spacing:.04em}
main{padding:24px 0 0}
.rail{align-items:flex-end;margin-bottom:22px}
.kicker{font-size:14px;font-weight:bold;letter-spacing:.06em;color:var(--ink)}
h1{font-size:clamp(24px,3.45vw,38px);line-height:1.35;margin:4px 0 10px;letter-spacing:-.02em}
strong{color:#005440}
code{white-space:nowrap;font:600 15px Consolas,monospace;padding:.13em .33em;border-radius:4px;background:#dfefe7;color:#004b40}
.tally{display:flex;gap:18px;list-style:none;margin:0;padding:0}
.tally li{font-size:.85rem;color:#425e58}
.tally b{display:block;color:#193d35;font-size:1.45rem;font-variant-numeric:tabular-nums}
nav{background:white;border:1px solid var(--line);border-radius:12px 12px 0 0;padding:10px 14px}
nav .choices,nav .devices{justify-content:start}
.devices button{font-size:.9rem;padding-inline:.65rem}
.devices a{margin-left:8px}
.note{display:flex;align-items:center;gap:12px;padding:12px 18px;border-inline:1px solid var(--line);background:#e4f2ec;min-height:56px}
.note b{flex-shrink:0}
#stage{background:#e9efeb;border:1px solid var(--line);border-radius:0 0 12px 12px;overflow:hidden}
iframe{display:block;margin:auto;width:100%;height:${monitor?'clamp(840px,90vh,1130px)':'clamp(580px,65vh,800px)'};background:white;border:none}
#stage.narrow iframe{width:min(100%,390px);height:${monitor?2170:1070}px;box-shadow:0 0 0 1px var(--line)}
footer{padding:14px 0 25px;color:#3b5c55;font-size:14px}
footer .more{gap:18px}
@media(max-width:860px){
 .rail{gap:14px}.tally li{display:flex;align-items:baseline;gap:6px}.tally b{font-size:17px}
 .note{flex-direction:column;align-items:start;gap:0}
}
@media(max-width:600px){
 .wrap{width:94%}main{padding-top:15px}.brand{font-size:17px}.brand small{display:none}
 nav{padding:9px}.choices{display:grid;grid-template-columns:1fr 1fr;width:100%}.choices button{font-size:15px;padding-inline:4px}
 .tally{gap:12px}.tally li{font-size:12px;gap:3px}.devices button{display:none}.devices a{margin:0}
 header a{font-size:14px}.devices{width:100%}nav .devices{justify-content:flex-end}.note{font-size:14px;padding:10px}
 iframe{height:${monitor?2170:1070}px}
}
</style>
</head>
<body>
<header><div class="wrap"><div class="brand"><svg aria-hidden="true" width="29" height="29" viewBox="0 0 32 32" fill="none" stroke="#006955" stroke-width="5"><path d="M2 9H15L23 23H31M2 23H9L17 9H31"/><path stroke="#da9c4b" d="M12 17L16 10"/></svg>DesignWeave <small>${version}</small></div><a href="report.html">查看驗收報告 ↗</a></div></header>
<main class="wrap">
<section class="rail">
<div><p class="kicker">${site}　／　程式選出 ${result.choice} 案</p>
<h1>${headline}</h1>
<p>${guide}</p></div>
<ul class="tally" aria-label="本次預覽"><li><b>${products}</b>產品對照</li><li><b>${widths.size}</b>驗收寬度</li><li><b>${result.usage.screens}</b>張截圖</li></ul>
</section>
<nav aria-label="切換實際操作頁">
<div class="choices" role="group" aria-label="版本">
<button data-page="original" aria-pressed="false">重構前</button>
<button data-page="A" aria-pressed="false">A　頁內索引</button>
<button data-page="B" aria-pressed="true">B　並排工作區</button>
<button data-page="C" aria-pressed="false">C　依序操作</button>
</div>
<div class="devices">
<button data-size="full" aria-pressed="true">全寬</button>
<button data-size="narrow" aria-pressed="false">手機寬度</button>
<a id="open" href="copies/B/index.html">單獨開啟 B ↗</a>
</div></nav>
<div class="note" aria-live="polite"><b id="label">B　並排工作區</b><span id="explain">${notes.B[1]}</span></div>
<div id="stage"><iframe title="B 並排工作區" src="copies/B/index.html"></iframe></div>
<footer><p>本機模擬資料，${description}仍待兩輪獨立視覺判讀，原站保持不變。</p>
<div class="more"><a id="desktop" href="${screens.B[1440]}">桌機截圖</a><a id="mobile" href="${screens.B[320]}">手機截圖</a><a href="report.html">檢查細節</a></div></footer>
</main>
<script>
const screens=${JSON.stringify(screens)}
const find=s=>document.querySelector(s)
const notes=${JSON.stringify(notes)}
for(const set of ['page','size']){
  const buttons=document.querySelectorAll('[data-'+set+']')
  for(const button of buttons)button.addEventListener('click',()=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    const key=button.dataset[set]
    if(set==='size'){find('#stage').classList.toggle('narrow',key==='narrow');return}
    const path=(key==='original'?key:'copies/'+key)+'/index.html'
    find('iframe').title=button.innerText
    find('iframe').src=path
    find('#open').href=path
    find('#open').textContent='單獨開啟 '+(key==='original'?'原站':key)+' ↗'
    find('#label').textContent=notes[key][0]
    find('#explain').textContent=notes[key][1]
    find('#mobile').href=screens[key][320]
    find('#desktop').href=screens[key][1440]
  })
}
const chosen='${result.choice}'
if(chosen!=='B')find('[data-page="'+chosen+'"]').click()
</script></body></html>`
  const path=join(work,'index.html')
  await writeFile(path,html,{flag:'wx'})
  return path
}
