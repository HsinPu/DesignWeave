// Installed, deterministic regression on public synthetic inputs. No assistant or service.
import {chromium} from 'playwright'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdir,mkdtemp,readFile,readdir,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const [skill,host=process.cwd()]=process.argv.slice(2)
assert.ok(skill,'Pass the installed skill directory')
const cli=join(resolve(skill),'scripts','auto-optimize.mjs')
const base=await mkdtemp(join(tmpdir(),'dw-visit-'))
const root=join(base,'自然館 網站'),work=join(base,'獨立 工作')
await mkdir(root)
const site={
 'index.html':`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>溪口自然館</title><link rel="stylesheet" href="museum.css"></head>
<body><main><h1>溪口自然館</h1><a href="#trips">從場次選擇導覽時間</a>
<section id="trips"><h2>水鳥導覽</h2>
<fieldset><legend>導覽語言</legend>
<label><input type="radio" name="language" value="zh" checked>華語</label>
<label><input type="radio" name="language" value="en">英語</label></fieldset>
<p>請先確認時段，再預約席位。</p>
<div class="sessions"><button id="early" data-id="T-07">T-07 · 09:00</button><button id="late" data-id="T-11">T-11 · 11:00</button></div>
<p id="choice" role="status">尚未預約</p>
<dialog aria-label="導覽時間"><h2>確認導覽場次</h2><button id="leave">取消</button><button id="reserve">確認</button></dialog>
</section></main><script src="entry.js"></script></body></html>`,
 'entry.js':`const box=document.querySelector('dialog'),notice=document.querySelector('#choice')
let requested
for(const b of document.querySelectorAll('.sessions button'))b.addEventListener('click',()=>{
  requested=b.dataset.id
  box.showModal()
})
document.querySelector('#leave').onclick=()=>box.close()
document.querySelector('#reserve').onclick=()=>{
  localStorage.setItem('trip',requested)
  document.dispatchEvent(new CustomEvent('booked',{detail:{id:requested}}))
  notice.textContent='已預約 '+requested
  box.close()
}
notice.textContent=localStorage.getItem('trip')||'尚未預約'
`,
 'museum.css':`*{box-sizing:border-box}
body{margin:0;background:#f0f6ed;color:#173136;font:16px/1.6 Arial,sans-serif}
main{padding:20px;max-width:42rem;margin:0 auto}
h1{font-size:27px}
a{display:block;width:210px;height:44px;color:#17442d}
section{margin-top:960px;min-height:720px}
fieldset{margin-bottom:12px}label{padding:8px}input{min-width:28px;min-height:28px;vertical-align:middle}
input:focus-visible{outline:2px solid #205171}
.sessions{display:flex;flex-wrap:wrap;gap:2px}
button{background:#19452f;color:#fff;border:0;padding:10px;border-radius:4px;font:inherit;min-height:44px}
button:focus-visible{outline:3px solid #8c4610;outline-offset:2px}
dialog button+button{margin-left:12px}`
}
const inputs={...site,'DESIGN.md':'# 溪口自然館\n\n.sessions 按鈕間距 12px。保留原有字級、品牌色、文字與導覽。\n'}
for(const [file,body] of Object.entries(inputs))await writeFile(join(root,file),body,{flag:'wx'})
console.log('Offline evidence',base)
const {stdout}=await promisify(execFile)(process.execPath,[cli,'run','--request','$designweave 全自動優化網站',
 '--root',root,'--work',work,'--driver',resolve(host),'--synthetic'],{windowsHide:true})
const result=JSON.parse(stdout)
async function compare(dir,files){
  assert.deepEqual((await readdir(dir)).sort(),Object.keys(files).sort())
  for(const [name,text] of Object.entries(files))assert.deepEqual(await readFile(join(dir,name)),Buffer.from(text))
}
await compare(root,inputs)
assert.equal(result.status,'unchanged')
assert.deepEqual(result.files,[])
assert.equal(result.reason,'preview',JSON.stringify(result))
assert.deepEqual(result.operations,{total:198,verified:198,stable:true})
assert.ok(result.acceptance?.passed)
assert.deepEqual(result.changes,['museum.css'])
assert.deepEqual(result.missing,[])
// The design notes are inputs only. The runnable site has exactly three files.
await compare(result.candidate,{...site,'museum.css':site['museum.css'].replace('gap:2px','gap:12px')})
const read=async file=>JSON.parse(await readFile(join(work,file),'utf8'))
const checks=await read('verification.json')
assert.ok(checks.passed&&checks.pixels.passed)
assert.equal(checks.pixels.results.length,20)
assert.ok(checks.pixels.results.every(p=>p.outside===0))
const ops=await read('baseline/operations.json')
assert.deepEqual(ops,await read('baseline/repeat.json'))
assert.deepEqual(ops,await read('operations.json'))
for(const [branch,count] of Object.entries({confirm:48,cancel:48,escape:20}))
  assert.equal(ops.tests.filter(t=>t.branch===branch&&t.proof).length,count)

// Verify the private report independently. A tap-size recommendation cannot
// be mistaken for a failed check, and the original control labels stay local.
const html=await readFile(result.report,'utf8')
const advice=html.slice(html.indexOf('id="suggestions"'),html.indexOf('id="operations"'))
assert.ok(advice.indexOf('已在副本調整')>=0&&advice.indexOf('已在副本調整')<advice.indexOf('保留原狀'))
assert.match(html,/副本已調整 1 項，另有 2 項保留原狀/)
assert.match(advice,/實測最小按鈕淨距　2 px → <strong>12 px/)
assert.match(advice,/「華語」的點擊範圍/)
assert.match(advice,/「英語」的點擊範圍/)
assert.match(advice,/建議寬高各至少 44 px，僅供改善參考/)
assert.match(advice,/檢查前/)
assert.match(advice,/檢查後/)
assert.doesNotMatch(advice,/enhanced-size|詳見本機量測|數值未確認/)
assert.doesNotMatch(await readFile(result.anonymous,'utf8'),/華語|英語|溪口|trips|museum\.css|<img/)
const items=(await read('findings.json')).items.filter(i=>i.why==='enhanced-size')
assert.equal(items.length,2)
for(const item of items)for(const {value} of item.points){
  const measured=value.map(n=>Number(n.toFixed(2))).join(' × ')+' px'
  assert.ok(advice.includes(measured),measured)
}

// Exercise consecutive actions and the persisted record separately from Skill replay.
const browser=await chromium.launch()
const errors=[]
try{
  for(const width of [320,390,768,1024,1440]){
    const snapshots=[]
    for(const [dir,expected] of [[root,2],[result.candidate,12]]){
      const touch=width<500
      const page=await browser.newPage({viewport:{width,height:800},offline:true,hasTouch:touch})
      page.setDefaultTimeout(6000)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('requestfailed',r=>errors.push(r.url()))
      await page.goto(pathToFileURL(join(dir,'index.html')).href)
      await page.evaluate(()=>{window.events=[];document.addEventListener('booked',e=>window.events.push(e.detail.id))})
      const act=async selector=>page.locator(selector)[touch?'tap':'click']()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')
      await page.waitForURL(/#trips$/)
      await page.waitForFunction(()=>document.querySelector('#trips').getBoundingClientRect().top<300)
      await page.keyboard.press('Tab')
      assert.equal(await page.evaluate(()=>document.activeElement.value),'zh')
      await page.keyboard.press('ArrowRight')
      assert.equal(await page.locator('input:checked').getAttribute('value'),'en')
      const gap=await page.evaluate(()=>document.querySelector('#late').getBoundingClientRect().x-
        document.querySelector('#early').getBoundingClientRect().right)
      assert.equal(gap,expected)
      const snap=await page.evaluate(()=>{
        const s=getComputedStyle(document.querySelector('#late'))
        return {brand:s.backgroundColor,size:s.fontSize,radius:s.borderRadius,items:document.body.innerText,
          overflow:document.documentElement.scrollWidth>innerWidth}
      })
      assert.equal(snap.overflow,false)
      snapshots.push(snap)
      const inspect=()=>page.evaluate(()=>[document.querySelector('dialog').open,localStorage.getItem('trip'),
        window.events,document.querySelector('#choice').innerText])
      for(const end of ['cancel','escape','confirm']){
        await act('#late')
        assert.ok(await page.locator('dialog').isVisible())
        if(end==='escape')await page.keyboard.press('Escape')
        else await act(end==='cancel'?'#leave':'#reserve')
        await page.locator('dialog').waitFor({state:'hidden'})
        assert.deepEqual(await inspect(),end==='confirm'?[false,'T-11',['T-11'],'已預約 T-11']:[false,null,[],'尚未預約'])
      }
      await act('#early')
      await act('#leave')
      assert.deepEqual(await inspect(),[false,'T-11',['T-11'],'已預約 T-11'])
      await page.reload()
      assert.equal(await page.locator('#choice').innerText(),'T-11')
      await page.close()
    }
    assert.deepEqual(snapshots[0],snapshots[1])
    console.log(width,'navigation, selection, cancellation, booking and reload verified')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
await compare(root,inputs)
console.log('Verified',result.operations.verified,'operations and',checks.pixels.results.length,'protected comparisons')
