import {join} from 'node:path'
import {ensure,sha,json} from './spec-model.mjs'
import {esc} from './spec-view.mjs'
import {readBytes,writeNew} from './spec-io.mjs'
import {report as qaReport} from './qa-report.mjs'
import {report as redesignReport} from './redesign-report.mjs'
import {session,usage,attempts} from './qa-session.mjs'
import {loadRun} from './qa-evidence.mjs'
import {redRun,serial} from './auto-plan.mjs'

const statusLabels={applied:'已套用並通過驗收',unchanged:'原站未改',partial:'部分變更仍需處理',
  restored:'已還原至原版','restore-unverified':'還原結果未驗證'}
const numeric=x=>typeof x==='number'?Number(x.toFixed(2)):'未驗證'
const list=names=>names.map(esc).join('、')||'無'
const css=`*{box-sizing:border-box}
html{color:#152e2c;background:#f3f6f5;font:16px/1.6 "Segoe UI","Microsoft JhengHei",sans-serif}
body,h1,h2,h3,p,figure,dl,dd{margin:0}
body{overflow-wrap:anywhere}
main,header>div,footer{max-width:1140px;margin:auto;padding:0 32px}
header{background:#123438;color:#fff}
header>div{padding-block:32px}
small,dt{font-size:14px;color:#45635e}
header small,header a{color:#b7f7df}
header small{letter-spacing:.08em;font-weight:600}
h1{font-size:clamp(1.75rem,4vw,2.7rem);margin-block:12px 6px;line-height:1.32}
h2{font-size:23px;margin:0 0 16px}
h3{font-size:18px}
nav{display:flex;flex-wrap:wrap;gap:0 24px;margin-top:12px}
nav a{display:flex;align-items:center;min-height:44px;text-underline-offset:4px}
:focus-visible{outline:3px solid #cf6718;outline-offset:3px}
section,footer{margin-block:32px}
dl,.pair,.history{display:grid;gap:18px}
dl{grid-template-columns:repeat(4,1fr);margin-top:24px}
dl div,article,figure,.detail{padding:18px 20px;background:white;border-radius:10px;border:1px solid #d3e1dd;min-width:0}
dd{font-size:25px;font-weight:700;line-height:1.35;margin-top:6px}
.history+p{margin-top:16px}.history{grid-template-columns:repeat(auto-fit,minmax(min(225px,100%),1fr))}
article{border-top:4px solid #bbcbc8}
article.chosen{background:#e7f7f0;border-color:#147260}
article b{display:block;font-size:18px;margin:10px 0}
article p,.detail p{margin-top:8px}
details{border-block-start:1px solid #cedbd6}
summary{cursor:pointer;font-weight:650;padding:14px 0;min-height:48px}
.pair{grid-template-columns:repeat(2,minmax(0,1fr));padding-bottom:22px}
figcaption{font-size:15px;font-weight:600;color:#33534f;margin-bottom:10px}
figure a{display:block}
img{display:block;max-width:100%;height:auto;max-height:630px;object-fit:contain;object-position:top;margin:auto;border:1px solid #d3e1dd}
code{font:14px/1.6 Consolas,monospace;user-select:all}
footer{color:#45635e;font-size:14px;padding-bottom:32px}
@media(max-width:760px){main,header>div,footer{padding-inline:18px}dl{grid-template-columns:1fr 1fr;gap:10px}dl div{padding:12px}.pair{grid-template-columns:1fr}figure{padding:12px}dd{font-size:21px}}
@media print{header,html,header small{color:black;background:white}nav{display:none}article,figure,dl,details,.detail{break-inside:avoid}details::details-content{content-visibility:visible}img{max-height:440px}}`
function direction(row,chosen){
  const selected=chosen?.name===row.name
  const issues=[...new Set(row.decision.findings.map(f=>f.title))]
  const state=selected?'選定版本':row.qualified?'合格備選':row.lost?'證據不足':'未達標'
  const notes=!row.intact?'內容或操作變動':row.gaps.length?'改善目標尚未達成':issues.length?list(issues):'本次適用項目皆通過'
  return `<article class="${selected?'chosen':''}"><small>${state} · ${esc(row.name)}</small>
<h3>${row.id}　${esc(row.design.name)}</h3><b>${numeric(row.decision.score)} / 100</b>
<p>${esc(row.design.approach)}</p><p>${notes}</p>
${row.parent?'<p>依 '+esc(row.parent)+' 修正 '+esc(row.reason)+'</p>':''}</article>`
}
async function pairs(ctx,base,after,revision){
  const target=ctx.plan.tasks.find(t=>t.target)?.id||ctx.plan.check.cases.find(c=>!c.protect).id
  const rows=base.records.filter(({point:p})=>{
    const item=ctx.plan.check.cases.find(c=>c.id===p.case)
    return !item.protect&&!item.protectWidths?.includes(p.size[0])&&
      (p.stage.id==='before'||p.stage.id==='after'&&item.steps.some(([op])=>['click','press','fill','select'].includes(op)))
  }).sort((a,b)=>Number(b.point.case===target)-Number(a.point.case===target))
  const result=[]
  for(const [i,row] of rows.entries()){
    const other=after.records.find(r=>r.point.id===row.point.id)
    const pictures=[]
    const stage=row.point.stage.id==='before'?'操作前':'操作後'
    for(const [record,folder,caption] of [[row,'baseline','原版'],[other,revision,'選定副本']]){
      const image=record.images.find(v=>v.kind==='full')
      ensure(image&&image.file==='images/'+record.point.id+'-full.png','Missing comparable image')
      const bytes=await readBytes(join(ctx.qa,folder,'qa',image.file),80*1024*1024)
      ensure(sha(bytes)===image.sha,'Changed comparison image')
      const src='qa/'+folder+'/qa/'+image.file
      pictures.push(`<figure><figcaption>${caption} · ${image.width} × ${image.height}</figcaption><a href="${src}"><img loading="lazy" src="${src}" alt="${caption}，${esc(row.point.route)} ${stage}畫面"></a></figure>`)
    }
    result.push(`<details ${i===0?'open':''}><summary>${esc(row.point.route)}　${row.point.size.join(' × ')}　${stage}</summary><div class="pair">${pictures.join('')}</div></details>`)
  }
  return result.join('\n')
}
export async function deliver(ctx,pick,outcome){
  const state=await session(ctx.qa,{...serial(ctx),recovery:true}),cost=usage(state)
  const base=await loadRun(join(ctx.qa,'baseline','qa'),{expected:attempts(state)[0].receipt,currentPlan:ctx.plan})
  ensure(!base.errors.length,'Original evidence changed')
  const nav=[],chosen=pick?.item
  let compare=''
  const links=[]
  if(pick){
    const d=await redesignReport(await redRun(ctx))
    const measured=await loadRun(join(ctx.qa,chosen.name,'qa'),{expected:pick.binding.receipt,root:chosen.path,currentPlan:ctx.plan})
    ensure(!measured.errors.length,'Selected evidence changed')
    compare=await pairs(ctx,base,measured,chosen.name)
    links.push(['三案比較','redesign/proposals/'+pick.group.id+'/index.html'],
      ['SP-07 驗收規格','redesign/spec/index.html'],['分批紀錄','redesign/report.html'])
    if(outcome.status==='applied')ensure(d.status==='passed','Acceptance report is not current')
  }
  const sample=chosen||ctx.attempts?.at(-1)
  if(sample){
    const proof=await qaReport(join(ctx.qa,sample.name,'qa'),join(ctx.work,'assessment'),
      {root:ctx.qaRoot,work:ctx.qa,spec:pick?join(ctx.red,'spec'):undefined})
    if(pick)ensure(proof.exit===0,'Unable to verify the candidate report')
    links.push(['候選 QA 明細','assessment/report.html'])
  }
  for(const [text,link] of links)nav.push(`<a href="${esc(link)}">${text} ↗</a>`)
  const title=statusLabels[outcome.status]||'未完成'
  const head=outcome.status==='applied'?chosen.id+' 案 · '+title:title
  const facts=[['納入頁面',ctx.plan.routes.length],['修正輪次',cost.rounds+' / '+state.limits.rounds],
    ['原站複驗測點',outcome.verified?.points??'未驗證'],['複驗 QA 分數',numeric(outcome.verified?.score)]]
  const notes=outcome.reason||'已在原站重播全部列入的操作並核對載入版本。'
  const scope=chosen?`<p>選定 ${esc(chosen.name)}。排除功能退步、證據不足和未達標的版本後，依覆蓋率、分數、已登記的領域改善、較少的變更檔數及案號排序。</p>
<p>取捨　${esc(chosen.design.tradeoff)}</p>`:''
  const trace=ctx.flagship?`<section><h2>旗艦案例與元件量測</h2>
<p>讀取文字做法。數字為該組資訊從頂端到下緣的高度，另檢查間隔、可讀性與遮擋。最終狀態以本次套用與複驗結果為準。</p>
${ctx.flagship.targets.map((t,i)=>{
    const result=chosen?.domain?.result?.list[i]
    return `<p><b>${esc(t.check)} · ${esc(t.pattern)}</b>　${esc(t.route)}　${t.width}px　${esc(t.file)}<br>
      ${t.before.height}px → ${result?result.after.height+'px':'尚無採用量測'}　${result?.improved?'原版未達，候選已改善':t.before.passed?'保護原有條件':'未證明改善'}</p>`
  }).join('')}</section>`:''
  const html=`<!doctype html>
<html lang="zh-Hant-TW"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self' file:">
<title>${esc(head)} · DesignWeave</title><style>${css}</style>
<header><div><small>DESIGNWEAVE　/　全自動重構 · 本機驗收紀錄</small>
<h1>${esc(head)}</h1><p>${esc(notes)}</p><nav aria-label="本次驗收">${nav.join('')}</nav></div></header>
<main><dl>${facts.map(([key,v])=>'<div><dt>'+key+'</dt><dd>'+v+'</dd></div>').join('')}</dl>
<section><h2>選案與修正</h2><div class="history">${(ctx.attempts||[]).map(r=>direction(r,chosen)).join('')}</div>${scope}</section>${trace}
${compare?'<section><h2>同一頁面，改版前後</h2>'+compare+'</section>':''}
<section><h2>驗收範圍</h2><div class="detail">
<p>頁面　${list(ctx.plan.routes)}</p><p>視窗　${list(ctx.plan.check.sizes.map(a=>a.join(' × ')))}</p>
<p>操作　${list(ctx.contract.flows.map(f=>f.when))}</p>
<p>參考案例　${list(ctx.style?.references.map(a=>a.caseId+' / '+a.state+' · '+a.reason)||[])}　　配色　${esc(ctx.style?.palette?.id||'依原站規範')}</p>
<p>補充操作　${outcome.verified?.interactions?outcome.verified.interactions.actions+' 次按鈕操作、'+outcome.verified.interactions.links+' 次站內導覽。各尺寸獨立重開頁面並核對結果。':'尚未複驗'}</p>
<p>保護範圍　${list(ctx.plan.check.cases.filter(c=>c.protect||c.protectWidths).map(c=>c.path+(c.protectWidths?' · '+c.protectWidths.join(' / ')+' px':'')))}</p>
<p>預留畫面　${cost.screens} / ${state.limits.screens}，包含還原額度。</p>
<p>看圖覆核　${ctx.review?'已列入驗收，詳見候選 QA 明細':'本次未指定獨立看圖覆核'}</p>
<p>修正與判讀預留呼叫　${cost.modelCalls} / ${state.limits.modelCalls}　　執行時間　${Math.ceil((Date.now()-ctx.started)/1000)} 秒</p>
<p>只涵蓋列入的本機資料與操作，不代表正式環境、未列入角色或真人可用性測試。</p></div></section>
<section><h2>檔案與還原</h2><div class="detail">
<p>${outcome.status==='applied'?'本次套用':'候選變更'}　${list(chosen?.design.files||[])}</p>
<p>通過批次　${list(outcome.done||[])}　　已撤回　${list(outcome.restored||[])}</p>
<p>待核對檔案　${list(outcome.remaining||[])}</p>${(outcome.warnings||[]).map(w=>'<p>'+esc(w)+'</p>').join('')}
<p>保留整份私人工作目錄。若要復原，請助手從這份紀錄核對本次修改並逆序還原。遇到後續編輯會保留衝突檔案。</p>
<code>${esc(ctx.work)}</code></div></section></main>
<footer>${esc(new Date().toISOString())} · 本次執行的快照。後續改動或復原結果另行記錄。可能含私有畫面，請勿公開。</footer></html>`
  const data={schemaVersion:1,id:ctx.access.id,at:new Date().toISOString(),...outcome,choice:chosen?.id,
    ...ctx.flagship?{adoption:ctx.flagship,evaluations:(ctx.attempts||[]).map(i=>({name:i.name,domain:i.domain,changes:i.changes}))}:{},
    version:chosen?.name,files:chosen?.design.files||[],attempts:(ctx.attempts||[]).map(i=>({
      name:i.name,parent:i.parent,qualified:i.qualified,score:i.decision.score,receipt:i.receipt})),
    routes:ctx.plan.routes,sizes:ctx.plan.check.sizes,usage:cost,limits:state.limits,elapsedMs:Date.now()-ctx.started,
    report:sha(html)}
  await writeNew(ctx.work,{'report.html':html,'result.json':json(data)})
  return join(ctx.work,'report.html')
}
