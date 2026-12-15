import {layouts,validateSpec,gaps,json} from './spec-model.mjs'
import {baseCSS} from './spec-style.mjs'

export const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const anchor=(page,id)=>`<a class="id" href="${page}.html#${id}">${id}</a>`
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
export const requirementLinks=a=>a.requirements.map(id=>anchor('requirements',id)).join('　')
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
    if(a.notApplicable)expected.push(['排除原因',a.notApplicable])
    const labels=a.requirements.map(id=>s.requirements.find(r=>r.id===id).title)
    return `<details id="${a.id}" class="record" data-result="${status}">
      <summary><span class="id">${a.id}</span><strong>${esc(a.when)}</strong><span class="links mono muted">${a.requirements.join(' · ')}</span>${badge(status)}</summary>
      <div class="body"><div class="chips">${requirementLinks(a)}　${esc(labels.join('、'))}</div>${facts(expected)}${evidence(a,results.get(a.id))}</div></details>`
  }).join('\n')
  const unlinked=gaps(s)
  return `${stats(s,results)}<section data-filter>
  <div class="row"><h2>驗收條件</h2><span data-count role="status">共 ${s.acceptance.length} 筆</span></div>
  ${unlinked.length?'<p class="notice">缺少驗收條件　'+unlinked.map(id=>anchor('requirements',id)).join('　')+'</p>':''}
  ${!rows?empty('驗收條件'):`<div class="toolbar"><input type="search" aria-label="搜尋驗收條件" placeholder="搜尋編號、操作或預期結果"><select aria-label="驗收狀態"><option value="">所有狀態</option>${Object.entries(statuses).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button type="button" data-expand>展開全部</button></div>
  <div class="matrix"><div class="cols" aria-hidden="true"><span>編號</span><span>操作</span><span>需求</span><span>結果</span></div>${rows}</div>
  <p class="empty" hidden>沒有符合的條件。<button type="button" data-clear>清除篩選</button></p>`}
  </section>`
}
export function requirements(s){
  return s.requirements.map(r=>{
    const related=s.acceptance.filter(a=>a.requirements.includes(r.id))
    return `<article class="panel" id="${r.id}"><div class="row"><span class="id">${r.id}</span><span class="pill">${r.priority}</span></div>
      <h2>${esc(r.title)}</h2>${copy(r.rule)}${r.basis?'<p class="muted">依據　'+esc(r.basis)+'</p>':''}
      <div class="chips">${r.screen?anchor('interfaces',r.screen):''}${r.milestone?anchor('architecture',r.milestone):''}
      ${related.length?related.map(a=>anchor('acceptance',a.id)).join(' '):'<span class="muted">缺少驗收條件</span>'}</div></article>`
  }).join('')||empty('功能需求')
}
export function shell({s,key,content,back=false,heading,lead}){
  const home=key==='index'
  const label=home?layouts[s.layout][0]:pages[key]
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
<nav id="sections" aria-label="規格章節">${Object.entries(pages).map(([id,title],i)=>`<a href="${id}.html"${id===key?' aria-current="page"':''}><span class="num">0${i+1}</span>${title}</a>`).join('')}</nav>
<footer>${back?'<a href="../index.html">← 版型圖鑑</a>':''}<a href="data/spec.json">規格來源 JSON ↗</a></footer></aside>
<main id="main"><div class="top"><span class="inline">${s.example?'<span class="pill demo">示例資料</span>':''}${esc(s.id)}　/　${label}</span>
<div class="actions"><button data-theme-switch type="button">切換明暗</button><button data-print type="button">列印</button></div></div>
<header class="hero"><div class="kicker">${s.layout}　/　${label}</div><h1>${esc(heading||(home?s.title:pages[key]))}</h1><p class="lead">${esc(lead||s.summary)}</p></header>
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
