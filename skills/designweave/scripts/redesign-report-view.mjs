import {esc,badge,statuses} from './spec-view.mjs'
import {page,picture,url} from './redesign-view.mjs'

const chips=counts=>Object.entries(counts).map(([s,n])=>
  `<span class="badge ${s}">${statuses[s]}　${n}</span>`).join('')

export function redacted(model){
  // An explicit allow-list. No user strings, source paths, selectors, IDs or media.
  const data={schemaVersion:1,at:model.at,status:model.status,counts:model.counts,total:model.total,
    outcomes:model.rows.map(({size,status},index)=>({item:index+1,size,status}))}
  const body=`<section class="panel"><h2>${data.counts.passed} / ${data.total} 通過　${badge(data.status)}</h2>
    <div class="box">${chips(data.counts)}</div><p class="small">不適用項目單獨列出，不計入分母。</p></section>
    <section class="panel"><h2>依尺寸列出結果</h2>${data.outcomes.map(r=>`<p>${badge(r.status)}　#${r.item}　${r.size.join(' × ')}</p>`).join('')}</section>`
  return {data,html:page({at:data.at,title:'網站重構驗收摘要',type:'分享版',
    subtitle:'只列出驗收狀態和尺寸。已省略原始畫面、專案名稱、任務內容及連結。',body})}
}
const controls=`
const rows=Array.from(document.querySelectorAll('details[data-state]'))
const choice=document.getElementById('filter')
const search=document.getElementById('find')
const shown=document.getElementById('shown')
const filter=()=>{
  let n=0
  for(const el of rows){
    el.hidden=!!((choice.value&&el.dataset.state!==choice.value)||!el.textContent.toLowerCase().includes(search.value.trim().toLowerCase()))
    if(!el.hidden)n++
  }
  shown.textContent='顯示 '+n+' / '+rows.length+' 項'
}
choice.addEventListener('change',filter)
search.addEventListener('input',filter)
document.getElementById('expand').onclick=()=>{
  const visible=rows.filter(r=>!r.hidden)
  const expand=visible.some(r=>!r.open)
  for(const r of visible)r.open=expand
}
let before
addEventListener('beforeprint',()=>{
  if(before)return
  before=rows.map(r=>[r.open,r.hidden])
  for(const r of rows){
    r.hidden=false
    r.open=true
    for(const image of r.querySelectorAll('img'))image.loading='eager'
  }
})
addEventListener('afterprint',()=>{
  if(!before)return
  rows.forEach((r,i)=>{[r.open,r.hidden]=before[i]})
  before=null
})
filter()
`
function evidence(r,root){
  if(!r.before&&!r.after)return ''
  const image=(result,title,phase)=>{
    const asset=result?.images[phase]
    return picture(title,asset?root+url(asset.path):null,result?.status||'pending')
  }
  const images=['before','after'].map((phase,i)=>`<h3>${i?'操作後':'操作前'}</h3>
    <div class="cols">${image(r.before,'A'+i+' · 原站',phase)}${image(r.after,'B'+i+' · 候選',phase)}</div>`).join('')
  const links=[]
  for(const [side,rec] of [['A',r.before],['B',r.after]])for(const [i,phase] of ['before','after'].entries()){
    const hash=rec?.images[phase]?.hash
    if(hash)links.push(`<p class="small">${side}${i}　<code>${esc(hash)}</code></p>`)
  }
  return `<div class="evidence">${images}</div>
  <details class="steps"><summary>測試步驟與圖片摘要</summary>
  <p>自動操作　原站 ${r.before?.completed??0} / ${r.steps.length} 步　候選 ${r.after?.completed??0} / ${r.steps.length} 步</p>
  <ol>${r.steps.map(s=>'<li><code>'+esc(JSON.stringify(s))+'</code></li>').join('')}</ol>${links.join('')}</details>`
}
function outcome(r,model,root,open){
  const {flow:f,ids}=r
  const link=model.spec?`<a href="${root}spec/requirements.html#${ids.FR}">${ids.FR}</a>`:esc(ids.FR)
  const note=r.manual?`<p>人工覆核　${badge(r.manual.status)}　${esc(r.manual.method+' · '+r.manual.evidence)}</p>`:''
  return `<details data-state="${r.status}" id="row-${r.key}" ${open?'open':''}>
    <summary>${badge(r.status)}${esc(f.when)}　<span class="small context">${r.size.join(' × ')}　${r.protected?'保護畫面':f.test?'操作驗收':f.exclude?'排除':'人工核對'}</span></summary>
    <div class="trace"><span>${esc(r.batch)}</span> / ${ids.FLOW} → ${ids.UI} → ${link} → ${ids.AC} → ${esc(f.test||'人工')}</div>
    <p class="dim">${esc([f.route,f.role,f.data,f.theme].join('　/　'))}</p>
    <p><strong>前提</strong>　${esc(f.given)}</p><p><strong>應看見</strong>　${esc(f.then)}</p>
    <p><strong>允許</strong>　${esc(f.allow)}　<strong>避免</strong>　${esc(f.avoid)}</p>
    ${f.manual?'<p>人工步驟　'+esc(f.manual)+'</p>':''}${note}
    ${r.variable?'<p class="small">原站重跑的畫面摘要有差異。詳見基準紀錄。</p>':''}
    ${r.reasons.map(reason=>'<p class="warn">'+esc(reason)+'</p>').join('')}
    ${evidence(r,root)}
  </details>`
}
function notes(m){
  const omitted=m.coverage.routes.filter(r=>!r.batches.length)
  return `<details><summary>範圍、批次與復原　${m.active.length} / ${m.batches.length} 批已套用</summary>
    <p>${esc(m.selected.name+' · '+m.proposal.reason)}</p><p>${esc(m.selected.tradeoff)}</p>
    <p>${esc(m.environment)}</p><p>${esc(m.recovery)}</p>
    ${m.batches.map(b=>`<p><strong>${esc(b.title)}</strong> · ${esc(b.id)} · ${m.active.includes(b.id)?'已套用':'未套用'}
      ${esc(b.depends.length?'先完成 '+b.depends.join('、'):'可獨立執行')}</p>
      <p class="small">${esc(b.files.join('、'))}</p>`).join('')}
    ${m.changes.map(c=>`<p><code>${esc(c.path)}</code>　${esc(c.batch)}</p>
      <p class="small">原始　<code>${esc(c.before)}</code><br>套用　<code>${esc(c.after)}</code><br>備份　<code>${esc(c.recovery)}</code></p>`).join('')}
    <p>先由相依端以 <code>undo RUN 批次編號</code> 預覽。確認可復原後加 <code>--write</code>，再執行 <code>verify RUN</code>。</p>
    <p>已知路由 ${m.coverage.routes.length} 項，未分配 ${omitted.length} 項。靜態線索無法確認的部分另列。</p>
    ${omitted.map(r=>'<p class="small">'+esc(r.route+' · '+(r.reason||'未納入本批'))+'</p>').join('')}
    ${m.unknown.map(r=>'<p class="small">'+esc([r.file,r.reason].filter(Boolean).join(' · '))+'</p>').join('')}
    ${(m.proposal.questions||[]).map(q=>'<p>待確認　'+esc(q)+'</p>').join('')}</details>
    <details><summary>驗證環境與歷次證據　${m.runs.length} 輪</summary>
    <p>${esc([m.platform,m.browser?'Chromium '+m.browser:'缺少瀏覽器版本',m.baselineAt].filter(Boolean).join(' · '))}</p>
    ${[['原站盤點',m.version],['基準編號',m.baseline],['計畫摘要',m.plan],['預期檔案摘要',m.sourceFiles],['選案摘要',m.proposal.hash]].map(([k,v])=>'<p>'+k+'　<code>'+esc(v??'未知')+'</code></p>').join('')}
    ${[...m.runs].reverse().map(v=>`<p>${badge(v.status)}　${esc(v.at+'　'+(v.active.join('、')||'未套用'))} · 自動檢查</p>
      <p class="small"><code>${esc(v.id)}</code>　報告摘要　<code>${esc(v.hash)}</code></p>`).join('')}</details>`
}
export function renderReport(m,root=''){
  const first=m.rows.find(r=>['failed','unverified','stale'].includes(r.status))||m.rows.find(r=>r.before)||m.rows[0]
  const intro=`<!-- redesign report ${m.id} -->
  <section class="panel"><div class="line"><h2>${m.counts.passed} / ${m.total} 通過　${badge(m.status)}</h2>
    ${m.spec?`<a href="${root}spec/index.html">開啟 SP-07 規格書 ↗</a>`:''}</div>
    <div class="box">${chips(m.counts)}</div>
    <p class="small">不適用項目列於分母之外。畫面標籤表示拍攝當時的自動結果，本輪以每項標題為準。</p>
    ${m.notices.map(n=>'<p class="warn">'+esc(n)+'</p>').join('')}</section>`
  const filters=`<section id="results"><h2>操作與畫面對照</h2><div class="line filters">
    <label>搜尋 <input type="search" id="find" placeholder="任務、角色或測試 ID"></label>
    <label>狀態 <select id="filter"><option value="">全部</option>${Object.keys(m.counts).map(s=>
      '<option value="'+s+'">'+statuses[s]+'</option>').join('')}</select></label>
    <button id="expand" type="button">展開或收合</button><span role="status" class="small" id="shown"></span></div>
    ${m.rows.map(r=>outcome(r,m,root,r===first)).join('')}</section>`
  return page({at:m.at,title:m.title,type:'重構驗收',subtitle:'本機報告 · '+(m.coverage.scope==='site'?'整站清單':'指定範圍')+
    ' · '+m.changes.length+' 個改動檔案。含專案內容與原始測試資料，請妥善保管。',
    body:intro+notes(m)+filters,script:controls})
}
