import {layouts,validateSpec,gaps,json} from './spec-model.mjs'
import {formats,primary} from './spec-writing-model.mjs'
import {baseCSS} from './spec-style.mjs'

export const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const anchor=(page,id)=>`<a class="id" href="${page}.html#${id}">${id}</a>`
export const operationLink=ref=>ref.error?
  `<a class="id problem-link" href="api.html#${ref.api}-${ref.error}">${ref.api} · ${ref.error}</a>`:
  ref.api?anchor('api',ref.api):''
export const empty=title=>`<p class="empty">尚未填寫${title}。</p>`
export const list=(items,name)=>items.length?`<ul>${items.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul>`:empty(name)
export const panel=(title,content)=>`<section class="panel"><h2>${title}</h2>${content}</section>`
export const logo=`<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M4 6h5c8 0 9 19 17 19h6M4 15h4c6 0 8 17 16 17M4 27h4c7 0 10-20 18-20h6M3 33h6m12-20h10"/></svg>`
export const pages={index:'總覽',requirements:'功能需求',architecture:'系統架構',interfaces:'畫面規格',workflows:'操作流程',api:'API 對照',acceptance:'驗收追蹤',changelog:'變更紀錄'}
export const statuses={pending:'未執行',passed:'通過',failed:'失敗',unverified:'未驗證',excluded:'不適用',stale:'待重驗'}
export const statusOf=(a,results)=>a.notApplicable?'excluded':results.get(a.id)?.status||'pending'
const phase={draft:'草稿',review:'審閱中',approved:'已核准'}
export const badge=status=>`<span class="badge ${status}">${statuses[status]}</span>`
const copy=v=>'<p class="copy">'+esc(v)+'</p>'
export function facts(items){
  return '<dl class="facts">'+items.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')+'</dl>'
}
export const requirementLinks=a=>a.requirements.map(id=>anchor('requirements',id)).join(' ')
export function stats(s,results){
  const states=s.acceptance.map(a=>statusOf(a,results))
  const count=k=>states.filter(v=>v===k).length
  const open=states.filter(v=>['pending','unverified','stale'].includes(v)).length
  return `<div class="stats" aria-label="規格統計"><div><b>${s.requirements.length}</b><span>功能需求</span></div>
  <div class="filled"><b>${count('passed')} / ${states.length-count('excluded')}</b><span>已通過 / 適用條件</span></div>
  <div class="${count('failed')?'issue':''}"><b>${count('failed')}</b><span>驗收失敗</span></div>
  <div><b>${open}</b><span>仍需驗證</span></div></div>`
}
export function matrix(s,results=new Map(),evidence=()=>''){
  const rows=s.acceptance.map(a=>{
    const status=statusOf(a,results)
    const expected=[['前提',a.given],['操作',a.when],['預期',a.then],['測試',a.test||'尚未對應自動測試']]
    if(a.quality)expected.push(['品質指標',a.quality.metric],['量測方法',a.quality.procedure],['通過門檻',a.quality.target])
    if(a.notApplicable)expected.push(['排除原因',a.notApplicable])
    const labels=a.requirements.map(id=>s.requirements.find(r=>r.id===id).title)
    return `<details id="${a.id}" class="record" data-result="${status}">
      <summary><span class="id">${a.id}</span><strong>${esc(a.when)}</strong><span class="expect">${esc(a.then)}</span><span class="links mono muted">${a.requirements.join(' · ')}</span>${badge(status)}</summary>
      <div class="body"><div class="chips">${requirementLinks(a)}　${esc(labels.join('、'))}${operationLink(a)}</div>${facts(expected)}${evidence(a,results.get(a.id))}</div></details>`
  }).join('\n')
  const unlinked=gaps(s)
  return `${stats(s,results)}<section data-filter>
  <div class="row"><h2>驗收條件</h2><span data-count role="status">共 ${s.acceptance.length} 筆</span></div>
  ${unlinked.length?'<p class="notice">缺少驗收條件　'+unlinked.map(id=>anchor('requirements',id)).join('　')+'</p>':''}
  ${!rows?empty('驗收條件'):`<div class="toolbar"><input type="search" aria-label="搜尋驗收條件" placeholder="搜尋編號、操作或預期結果"><select aria-label="驗收狀態"><option value="">所有狀態</option>${Object.entries(statuses).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button type="button" data-expand>展開全部</button></div>
  <div class="matrix"><div class="cols" aria-hidden="true"><span>編號</span><span>操作</span><span>預期結果</span><span>需求</span><span>狀態</span></div>${rows}</div>
  <p class="empty" hidden>沒有符合的條件。<button type="button" data-clear>清除篩選</button></p>`}
  </section>`
}
export function trace(s,r){
  const cases=s.acceptance.filter(a=>a.requirements.includes(r.id))
  const api=s.api.filter(a=>a.contract?.requirements.includes(r.id))
  const flows=s.flows.filter(f=>f.steps.some(e=>e.requirements?.includes(r.id)))
  return `<div class="chips trace">
    ${r.screen?anchor('interfaces',r.screen):''}${r.milestone?anchor('architecture',r.milestone):''}
    ${flows.map(f=>anchor('workflows',f.id)).join('') }${(s.writing||[]).filter(d=>d.refs.some(id=>cases.some(a=>a.id===id))).map(d=>'<a class="id" href="index.html#doc:'+d.id+'">'+formats[d.type][1]+'</a>').join('')}${api.map(a=>anchor('api',a.id)).join('')}
    ${cases.length?cases.map(a=>anchor('acceptance',a.id)).join(''):'<span class="muted">缺少驗收條件</span>'}</div>`
}
export function requirements(s){
  if(!s.requirements.length)return empty('功能需求')
  const rows=s.requirements.map(r=>`<article class="spec-rule" id="${r.id}" data-priority="${r.priority}">
    <div><a class="id" href="#${r.id}">${r.id}</a><span class="pill">${r.priority}</span><h2>${esc(r.title)}</h2></div>
    <div>${copy(r.rule)}${r.basis?'<p class="basis">依據　'+esc(r.basis)+'</p>':''}</div>${trace(s,r)}</article>`).join('')
  return `<section class="rule-book">
    <div class="toolbar"><input type="search" aria-label="搜尋需求" placeholder="搜尋需求、理由、API 或驗收編號">
    <select aria-label="優先順序"><option value="">所有優先順序</option>${['P0','P1','P2'].map(p=>'<option>'+p+'</option>').join('')}</select>
    <span role="status" class="meta" data-total></span></div>
    <div class="rule-head" aria-hidden="true"><span>編號 / 需求</span><span>行為、限制與決策依據</span><span>對應章節</span></div>
    ${rows}<p class="empty" hidden>沒有符合的需求。<button type="button" data-reset-filter>清除篩選</button></p>
  </section>`
}
export function shell({s,key,content,back=false,heading,lead}){
  const home=key==='index'
  const label=home?layouts[s.layout][0]:pages[key]
  const size={requirements:s.requirements.length,architecture:s.architecture.length,interfaces:s.screens.length,
    workflows:s.flows.length,api:s.api.length,acceptance:s.acceptance.length,changelog:s.changes.length}
  const docLinks=(s.writing||[]).filter(d=>!home||primary(s.layout)!==d.type).map(d=>`<a class="fast-link" href="index.html#doc:${d.id}" title="${esc(d.title)}">${formats[d.type][1]}</a>`)
  const flow=s.flows.find(f=>f.process)
  if(flow&&key!=='workflows')docLinks.push(`<a class="fast-link" href="workflows.html#${flow.id}-process">流程圖 ↗</a>`)
  const leads={
    requirements:'按需求編號對照畫面、流程、端點與驗收。每條規則都可個別引用。',
    architecture:'模組分工、呼叫順序與資料約束。里程碑列出各階段交付範圍。',
    interfaces:'點選畫面區域查看規則與驗收條件，選「全部規則」可還原清單。',
    workflows:s.flows.some(f=>f.process)?'流程圖看決策與退回路徑，狀態圖演練事件，時序圖追蹤服務呼叫。':'選擇事件模擬路徑。轉移表保留每一條分支，模擬不會變更業務資料。',
    api:'請求與回應皆為文件範例。本頁離線運作，所有操作均不連線至服務。',
    acceptance:'依需求、情境或結果篩選。展開條件可查看前提、操作、預期結果與測試依據。',
    changelog:'對照各版本的異動範圍與待確認事項。'
  }
  return `<!doctype html>
<html lang="zh-Hant-TW" data-theme="${s.theme}" data-layout="${s.layout}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self' file:; script-src 'self' file:; img-src 'self' file:; base-uri 'none'; form-action 'none'">
<title>${esc(s.title)} · ${label}</title>
<link rel="stylesheet" href="assets/spec.css">
<script defer src="assets/spec.js"></script>
</head>
<body id="top">
<a class="skip" href="#main">跳到正文</a>
<aside class="rail"><a class="brand" href="index.html">${logo}DesignWeave</a>
<button type="button" class="chapters" aria-expanded="false" aria-controls="sections">目錄　＋</button>
<div class="project"><strong>${esc(s.title)}</strong><small>v${s.version}　/　${phase[s.phase]}</small></div>
<nav id="sections" aria-label="規格章節">${Object.entries(pages).map(([id,title],i)=>`<a href="${id}.html"${size[id]===undefined?'':' data-size="'+size[id]+'"'}${id===key?' aria-current="page"':''}><span class="num">0${i+1}</span>${title}</a>`).join('')}</nav>
<footer>${back?'<a href="../index.html">← 版型圖鑑</a>':''}<a href="data/spec.json">規格來源 JSON ↗</a></footer></aside>
<main id="main"><div class="top"><span class="inline">${s.example?'<span class="pill demo">示例資料</span>':''}<span class="mono">${s.layout}</span><span class="crumb">${esc(home?label:s.title)}</span></span>
<div class="actions">${docLinks.join('')}<button data-theme-switch type="button">切換明暗</button><button data-print type="button">列印</button></div></div>
<header class="hero"><h1>${esc(heading||(home?s.title:pages[key]))}</h1><p class="lead">${esc(lead||leads[key]||s.summary)}</p></header>
${content}
<footer class="tail row"><span class="meta">${s.owner?esc(s.owner)+'　·　':''}${esc(s.title)}　v${s.version}</span><a href="#top">回頁首 ↑</a></footer>
</main></body></html>\n`
}
// This function runs only in the generated, offline document.
export function browser(){
  const root=document.documentElement
  const chapters=document.querySelector('.chapters')
  const fold=show=>{
    chapters.setAttribute('aria-expanded',String(show))
    chapters.textContent=show?'收合　−':'目錄　＋'
    document.querySelector('.rail').classList.toggle('expanded',show)
  }
  chapters.onclick=()=>fold(chapters.getAttribute('aria-expanded')!=='true')
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&chapters.getAttribute('aria-expanded')==='true'){fold(false);chapters.focus()}
  })
  document.querySelector('[data-print]').onclick=()=>window.print()
  document.querySelector('[data-theme-switch]').onclick=()=>{root.dataset.theme=root.dataset.theme==='light'?'dark':'light'}
  const book=document.querySelector('.rule-book')
  if(book){
    const search=book.querySelector('input'),priority=book.querySelector('select')
    const rows=[...book.querySelectorAll('article')]
    function apply(){
      const q=search.value.trim().toLowerCase()
      for(const row of rows)row.hidden=!row.textContent.toLowerCase().includes(q)||!!priority.value&&row.dataset.priority!==priority.value
      const n=rows.filter(row=>!row.hidden).length
      book.querySelector('[data-total]').textContent='顯示 '+n+' / '+rows.length+' 條'
      book.querySelector('.empty').hidden=!!n
    }
    const reset=()=>{search.value=priority.value='';apply()}
    search.oninput=priority.onchange=apply
    book.querySelector('[data-reset-filter]').onclick=()=>{reset();search.focus()}
    addEventListener('hashchange',()=>{
      const row=document.getElementById(location.hash.slice(1))
      if(row?.matches('.spec-rule[hidden]')){reset();row.scrollIntoView()}
    })
    addEventListener('beforeprint',()=>{
      for(const row of rows)row.hidden=false
      book.querySelector('.empty').hidden=true
    })
    addEventListener('afterprint',apply)
    apply()
  }
  const area=document.querySelector('[data-filter]')
  const filters=area?.querySelector('input')
  const records=[...document.querySelectorAll('[data-filter] details[data-result]')]
  function showTarget(){
    const el=document.getElementById(location.hash.slice(1))
    if(el?.matches('details')){
      if(el.hidden)area.querySelector('[data-clear]').click()
      el.open=true
      el.scrollIntoView({block:'start'})
    }
  }
  if(filters){
    const select=area.querySelector('select')
    const toggle=area.querySelector('[data-expand]')
    const visible=()=>records.filter(r=>!r.hidden)
    const caption=()=>{toggle.textContent=visible().every(r=>r.open)?'收合全部':'展開全部'}
    function apply(){
      const query=filters.value.trim().toLowerCase()
      for(const row of records)row.hidden=!!((select.value&&row.dataset.result!==select.value)||!row.textContent.toLowerCase().includes(query))
      const count=visible().length
      area.querySelector('[data-count]').textContent='顯示 '+count+' / '+records.length+' 筆'
      area.querySelector('.empty').hidden=!!count
      area.querySelector('.matrix').hidden=!count
      toggle.disabled=!count
      caption()
    }
    filters.oninput=select.onchange=apply
    area.querySelector('[data-clear]').onclick=()=>{filters.value=select.value='';apply();filters.focus()}
    toggle.onclick=()=>{
      const open=visible().some(r=>!r.open)
      for(const row of visible())row.open=open
      caption()
    }
    for(const row of records)row.ontoggle=caption
    apply()
  }
  addEventListener('hashchange',showTarget)
  showTarget()
  let restore
  addEventListener('beforeprint',()=>{
    const sections=[...document.querySelectorAll('details,.matrix,[data-filter] .empty')]
    if(!restore)restore=sections.map(node=>[node,node.hidden,node.open])
    for(const node of sections){
      node.hidden=node.classList.contains('empty')&&records.length>0
      if(node.matches('details'))node.open=true
    }
  })
  addEventListener('afterprint',()=>{
    for(const [node,hidden,open] of restore||[]){node.hidden=hidden;if(open!==undefined)node.open=open}
    restore=null
  })
}
export function coreFiles(s){
  validateSpec(s)
  return {'assets/spec.css':baseCSS,'assets/spec.js':'('+browser.toString()+')()\n','data/spec.json':json(s),
    'data/requirements.json':json(s.requirements)}
}
