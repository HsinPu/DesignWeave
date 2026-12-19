// Build a local evidence reader from real captures. It never writes to a website or the Skill.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile,lstat,readdir,realpath} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'

const [command,folder,zip,...extra]=process.argv.slice(2)
assert.ok(['--build','--verify'].includes(command)&&folder&&zip&&!extra.length,
  'Usage: node benchmarks/products/evidence.mjs --build|--verify EVIDENCE_DIR GALLERY.zip')
const root=fileURLToPath(new URL('../../',import.meta.url))
const path=resolve(folder),shots=join(path,'journeys')
for(const dir of [path,shots]){
  assert.equal(await realpath(dir),dir)
  assert.ok((await lstat(dir)).isDirectory())
}
const load=async p=>JSON.parse(await readFile(join(root,p)))
const proof=await load('benchmarks/products/acceptance.json')
execFileSync(process.execPath,['benchmarks/products/acceptance.mjs'],{cwd:root,windowsHide:true})
const read=async f=>{
  const s=await lstat(f)
  assert.ok(s.isFile()&&s.nlink===1&&s.size<100*1024*1024,f)
  return readFile(f)
}
const check=async (file,expected)=>{
  assert.equal(createHash('sha256').update(await read(file)).digest('hex'),expected,file)
}
for(const [name,file] of Object.entries({legacy:'legacy.json',journeys:'journeys/report.json',profile:'profile.json',surfaces:'surfaces.json'}))
  await check(join(path,file),proof.receipts[name])
await check(resolve(zip),proof.receipts.gallery)
const images=proof.sites.flatMap(s=>s.journeys.flatMap(r=>r.images))
assert.equal(new Set(images.map(i=>i.file)).size,images.length)
assert.deepEqual((await readdir(shots)).sort(),['report.json',...images.map(i=>i.file)].sort())
for(const {file,hash} of images){
  assert.match(file,/^[a-z0-9-]+\.png$/)
  await check(join(shots,file),hash)
}
const baseline=await load('benchmarks/products/baseline.json')
const names=new Map()
for(const catalog of ['cases','flagship-index']){
  const {entries}=await load('skills/designweave/assets/'+catalog+'.json')
  for(const row of entries)names.set(row.id,row.title)
}
const family={infra:'伺服器監控',login:'登入',media:'影音製作',admin:'後台管理',company:'企業官網',
  saas:'SaaS',life:'生活風格',photo:'影像主視覺',poster:'插畫與海報',tools:'工作介面',ai:'AI 工具'}
const mode={normal:'主流程',recover:'錯誤復原',return:'取消或返回'}
const label={entry:'入口',result:'結果',letter:'信件',delivery:'交付',balance:'餘額',sample:'樣本',print:'列印',allocation:'分配'}
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const article=site=>{
  const {id,version,journeys}=site
  assert.ok(names.has(id)&&family[site.family])
  const title=esc(names.get(id))
  const row=baseline.sites.find(r=>r.id===id)
  const blocks=Object.entries(mode).map(([key,heading])=>{
    const runs=journeys.filter(r=>r.mode===key)
    assert.deepEqual(runs.map(r=>r.width),[1440,390])
    const size=w=>w===390?'手機':'桌機'
    const screen=w=>size(w)+' · '+w+' × '+(w===390?844:900)
    const [desktop,phone]=runs
    const paired=desktop.steps.length===phone.steps.length&&desktop.downloads.length===phone.downloads.length&&
      JSON.stringify(desktop.checks)===JSON.stringify(phone.checks)
    const captions=(paired?[desktop]:runs).map(run=>{
      const devices=paired?screen(1440)+'　/　'+screen(390):screen(run.width)
      const text=site.family==='login'?[]:[...new Set(run.checks.map(c=>c[2])
        .filter(v=>typeof v==='string'&&v.trim()&&v.length<=48))]
      const sample=text.length<=4?text:[...text.slice(0,3),text.at(-1)]
      const note=site.family==='login'?'未留存登入輸入或下載檔案。':
        sample.length?'文字讀回摘錄　'+sample.map(esc).join(' · '):''
      const outputs=run.downloads.length?' · '+run.downloads.length+' 次下載':''
      return `<div><h4>${devices}　<span>${paired?'各 ':''}${run.steps.length} 步 · ${run.checks.length} 項核對${outputs}</span></h4>
        ${note?'<p class="sample">'+note+'</p>':''}</div>`
    }).join('')
    const roles=r=>r.images.map(i=>i.file.split('-').at(-1).slice(0,-4))
    const stages=roles(runs[0])
    assert.deepEqual(stages,roles(runs[1]),id+' '+key+' must show the same steps on both devices')
    const screenshots=stages.map((stage,i)=>{
      assert.ok(label[stage])
      return runs.map(run=>{
        const file=run.images[i].file
        const w=run.width,h=w===390?844:900
        const alt=title+' · '+heading+' · '+label[stage]+' · '+w+' px'
        return `<a href="journeys/${file}" aria-label="開啟原圖　${alt}"><img loading="lazy" width="${w}" height="${h}" src="journeys/${file}" alt="${alt}">${label[stage]} · ${size(w)} ↗</a>`
      }).join('')
    }).join('')
    return `<section><h3>${heading}</h3><div class="readings">${captions}</div><div class="pair">${screenshots}</div></section>`
  }).join('')
  return `<details id="${id}" data-family="${site.family}">
<summary><strong>${title}</strong><span>${family[site.family]} · ${id} · v${esc(version)}</span></summary>
<p>${esc(row.journey)}</p>
<p><b>回查重點</b>　${esc(row.expected)}</p>
<p><b>錯值對照</b>　把「${esc(site.control.expected)}」改成「${esc(site.control.injected)}」時，檢查已指出差異。</p>
${blocks}<a class="top" href="#top">回到篩選 ↑</a></details>`
}
const count=proof.sites.length
const options=Object.entries(family).map(([k,name])=>'<option value="'+k+'">'+name+'</option>').join('')
const html=`<!doctype html>
<html lang="zh-Hant-TW">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'">
<title>DesignWeave ${proof.version} · 離線驗收截圖</title>
<style>
*{box-sizing:border-box}
body{margin:0 auto;padding:28px clamp(14px,4vw,52px) 80px;max-width:1320px;background:#f7faf9;color:#132e2b;font:16px/1.6 system-ui,"Microsoft JhengHei",sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
h1,h3,h4,p{margin:0 0 8px}h1{font-size:clamp(24px,4vw,36px)}
header b,a{color:#006955}header p,span{color:#405e59}
nav,summary,.top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
nav{padding:16px 0 24px}label{display:grid;font-weight:650;gap:4px;min-width:0}
input,select,button{color:inherit;padding:8px 14px;font:inherit;border:1px solid #537b71;border-radius:6px;background:white;max-width:100%;min-height:44px}
details{border:1px solid #ccded9;background:white;margin:0 0 8px;border-radius:8px;scroll-margin-top:16px}
button{cursor:pointer;min-height:44px;background:#006955;color:white;border-color:#006955}
button:hover{background:#004e40}
summary{cursor:pointer;padding:14px 18px;min-height:56px}summary:before{content:"＋";font-weight:bold;color:#006955}
details[open] summary{background:#e3f5f1;margin-bottom:16px}details[open] summary:before{content:"−"}
summary span{margin-left:auto}summary:hover{background:#eef6f2}
details p,section,.top{padding:0 20px}.top{min-height:48px}
section{border-top:1px solid #d7e4e0;margin:20px 0 0;padding-block:16px 8px}
.readings{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:4px 24px;margin-bottom:8px}
h4 span{display:inline-block}
.pair{display:grid;grid-template-columns:minmax(0,3.46fr) minmax(0,1fr);align-items:start;gap:16px 24px}
details p.sample{padding:0;font-size:14px;color:#405e59;line-height:1.5;margin-bottom:12px}
h4 span,summary span{font-size:14px;font-weight:500}
.pair a{display:block;text-align:center;min-width:0;font-size:14px;text-underline-offset:3px}
.pair img{display:block;width:100%;height:auto;margin:0 auto 4px;border:1px solid #bdcfca}
.pair img[width="390"]{max-width:270px}
:focus-visible{outline:3px solid #006955;outline-offset:3px}
[hidden]{display:none!important}
@media(max-width:730px){.pair{grid-template-columns:minmax(0,1fr)}summary span{margin-left:0;flex-basis:100%}summary{gap:4px}details p,section,.top{padding-inline:12px}summary strong{max-width:90%}label{width:100%}}
</style>
<body id="top">
<header><b>DesignWeave　/　${proof.version}</b>
<h1>離線驗收截圖</h1><p>${count} 站 · ${proof.sites.flatMap(s=>s.journeys).length} 次旅程 · ${images.length} 張畫面</p>
<p>展開站名可逐步對照桌機和手機，點圖看原尺寸。下列畫面使用本機示範資料。錯值測試已在截圖前還原。</p></header>
<nav aria-label="篩選" hidden>
<label>網站或任務<input type="search" placeholder="例如 交班、退貨、Flowkit"></label>
<label>系列<select><option value="">全部系列</option>${options}</select></label>
<button type="button">清除篩選</button>
<output aria-live="polite"></output></nav>
<main>${proof.sites.map(article).join('\n')}</main>
<script>
const items=[...document.querySelectorAll('details')]
const query=document.querySelector('input'),group=document.querySelector('select')
const filter=()=>{
  let n=0
  for(const el of items){
    el.hidden=!!(group.value&&el.dataset.family!==group.value)||!el.textContent.toLowerCase().includes(query.value.trim().toLowerCase())
    if(!el.hidden)n++
  }
  document.querySelector('output').textContent=n?'顯示 '+n+' / '+items.length+' 站':'沒有符合的網站，請換個關鍵字或系列。'
}
query.oninput=group.onchange=filter
document.querySelector('button').onclick=()=>{query.value=group.value='';filter();query.focus()}
document.querySelector('nav').hidden=false
filter()
const openTarget=()=>{
  const d=items.find(i=>i.id===location.hash.slice(1))
  if(d){query.value=group.value='';filter();d.open=true;d.scrollIntoView()}
}
window.addEventListener('hashchange',openTarget)
openTarget()
</script>
</body>
</html>
`
const target=join(path,'index.html')
if(command==='--build')await writeFile(target,html,{flag:'wx'})
assert.ok((await read(target)).equals(Buffer.from(html)))
console.log(count,'sites,',images.length,'images matched, reports and gallery verified')
