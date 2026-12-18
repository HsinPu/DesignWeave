import {readFile} from 'node:fs/promises'
import {layouts,parse,json,ensure,validateSpec} from './spec-model.mjs'
import {shell,pages,coreFiles,matrix,requirements,statusOf,panel,list,esc,empty,facts,anchor,trace} from './spec-view.mjs'
import {layoutCSS,interact} from './spec-layouts.mjs'

import {referenceCSS} from './spec-reference-style.mjs'
import {api,contractBrowser} from './spec-contract.mjs'
import {documents,writingBrowser} from './spec-writing.mjs'
import {writingCSS} from './spec-writing-style.mjs'
import {processCSS} from './spec-process-style.mjs'
import {processBrowser} from './spec-process.mjs'
import {flows,sequences} from './spec-diagrams.mjs'

export async function examples(){
  const items=parse(await readFile(new URL('../assets/spec-examples.json',import.meta.url)))
  ensure(items.length===Object.keys(layouts).length&&items.every(s=>validateSpec(s).example)&&new Set(items.map(s=>s.layout)).size===items.length,'Invalid examples')
  return items
}
const stageLabels={planned:'待開始',active:'進行中',done:'已完成'}
const stageList=(s,links=false)=>s.milestones.length?`<ol class="stages">${s.milestones.map(m=>`<li id="${m.id}">${links?anchor('architecture',m.id):'<span class="id">'+m.id+'</span>'}<strong>${esc(m.title)}</strong><span class="pill">${stageLabels[m.status]}</span></li>`).join('')}</ol>`:empty('里程碑')
const group=items=>items.length?`<dl class="responsibilities">${items.map((v,i)=>`<div>
  <dt><span class="num">${String(i+1).padStart(2,'0')}</span>${esc(v.title)}</dt><dd>${esc(v.detail)}</dd></div>`).join('')}</dl>`:empty('內容')
function controls(s){
  const ops=s.api.filter(a=>a.contract),criteria=s.acceptance.filter(a=>a.quality)
  const policy=ops.length?panel('存取範圍',`<div class="policies">${ops.map(a=>`<div>
    ${anchor('api',a.id)}<strong>${esc(a.title)}</strong><span>${esc(a.contract.access)}</span></div>`).join('')}</div>`):''
  const quality=criteria.length?panel('品質門檻',`<p class="muted">以下是驗收目標。執行狀態與證據請查閱各項驗收條件。</p>
    <div class="quality">${criteria.map(({id,quality:q})=>`<div>
      <strong>${anchor('acceptance',id)}　${esc(q.metric)}</strong><p>${esc(q.procedure)}</p>
      <p><b>門檻</b>　${esc(q.target)}</p></div>`).join('')}</div>`):''
  return policy+quality
}
function rowsOf(s,screen,id){
  return s.requirements.filter(r=>r.screen===screen).map(r=>
    `<div class="callout" data-for="${id}-${r.region||0}">${r.region?'<span class="zone">'+String(r.region).padStart(2,'0')+'</span>':''}${anchor('requirements',r.id)}<h3>${esc(r.title)}</h3><p>${esc(r.rule)}</p><div class="chips trace">${s.acceptance.filter(a=>a.requirements.includes(r.id)).map(a=>anchor('acceptance',a.id)).join('')}</div>
      <div class="inspection">${r.basis?'<p class="basis">'+esc(r.basis)+'</p>':''}
      ${s.acceptance.filter(a=>a.requirements.includes(r.id)).map(a=>`<div>${anchor('acceptance',a.id)}<strong>${esc(a.when)}</strong>
        <p>${esc(a.given)}</p><p>${esc(a.then)}</p></div>`).join('')}${trace(s,r)}</div></div>`).join('')
}
function screens(s,component=false){
  return s.screens.map((screen,i)=>{
    const id=screen.id
    const rows=screen.regions.map((label,j)=>{
      const key=id+'-'+(j+1)
      const rules=s.requirements.filter(r=>r.screen===id&&r.region===j+1)
      const caption=rules.map(r=>r.title).join(' · ')
      return `<button type="button" data-pick="${key}" aria-pressed="false"><span class="spot">${String(j+1).padStart(2,'0')}</span><span class="part">${esc(label)}${caption?'<small>'+esc(caption)+'</small>':''}</span></button>`
    }).join('')
    const notes=rowsOf(s,id,id)
    return `<article class="panel layout" data-prototype id="${id}">
      <div class="row"><div class="inline"><span class="id">${id}</span><h2>${esc(screen.title)}</h2></div>
      ${rows?'<button class="no-print" type="button" data-all>全部規則</button>':''}</div>
      <p>${esc(screen.detail)}</p>
      <div class="pair"><div class="mockup"><div class="window"><i></i><i></i><i></i><span>${component?'元件狀態':'區域示意'} · ${String(i+1).padStart(2,'0')}</span></div>
      <div class="targets">${rows||empty('畫面區域')}</div>
      ${component&&rows?'<output class="component-output">選擇上方狀態以查閱行為。</output>':''}</div>
      <div class="notes" aria-live="polite">${notes}<p data-none class="muted"${notes?' hidden':''}>尚無對應規則。</p></div></div></article>`
  }).join('')||empty('畫面規格')
}
function editor(s){
  if(!s.requirements.length)return empty('可編輯的需求')
  const source=JSON.stringify(s).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
  return `<section class="panel" data-editor><div class="row"><h2>逐條修訂</h2><span class="pill">本頁草稿</span></div>
    <p class="muted">修改只留在本頁。匯出完整 JSON 後，由作者比較並套用。離開頁面前請先保存。</p>
    <div class="pair"><div class="edit-fields no-print">
      <label>選擇需求<select data-choose>${s.requirements.map(r=>`<option value="${r.id}">${r.id} · ${esc(r.title)}</option>`).join('')}</select></label>
      <label>需求名稱<input data-field="title" maxlength="180" required></label>
      <label>優先順序<select data-field="priority"><option>P0</option><option>P1</option><option>P2</option></select></label>
      <label>行為與限制<textarea rows="4" maxlength="4000" required data-field="rule"></textarea></label>
      <div class="actions"><button type="button" data-discard>還原此條</button><button type="button" class="primary" data-export>匯出草稿</button></div></div>
      <div class="sheet" aria-live="polite"><div class="row"><b class="id" data-out="id"></b><span class="pill" data-out="priority"></span></div>
      <h2 data-out="title"></h2><p class="copy" data-out="rule"></p><div data-cross></div>${s.requirements.map(r=>`<div data-trace="${r.id}" hidden>${r.basis?'<p class="basis">'+esc(r.basis)+'</p>':''}${trace(s,r)}</div>`).join('')}<p role="status" class="meta" data-dirty></p></div></div>
      <div data-edits></div><script type="application/json" data-doc>${source}</script></section>`
}
function proposal(s){
  return `<section class="proposal panel"><div class="kicker">PRODUCT BRIEF　/　01</div><h2>為誰解決問題</h2>${list(s.audience,'受眾')}
  <div class="grid"><div><h3>預期成果</h3>${list(s.goals,'目標')}</div><div><h3>排除範圍</h3>${list(s.exclusions,'範圍')}</div></div></section>
  <div class="grid briefing">${panel('交付節點',stageList(s,true))}${panel('待決議',list(s.questions,'待決問題')+
    '<div class="chips">'+s.screens.map(q=>'<a href="interfaces.html#'+q.id+'">'+q.id+'　'+esc(q.title)+'</a>').join('')+'</div>')}</div>
  ${panel('執行分工',group(s.architecture))}`
}
function clauses(s){
  if(!s.requirements.length)return empty('條文')
  return `<section class="panel clauses"><h2>條文索引</h2><nav class="chips" aria-label="條文索引">${s.requirements.map(r=>`<a class="action" href="#rule-${r.id}">${r.id}　${esc(r.title)}</a>`).join('')}</nav>
   ${s.requirements.map(r=>`<article id="rule-${r.id}"><a href="#rule-${r.id}" class="id">¶ ${r.id}</a>
   <div><h3>${esc(r.title)}</h3><p class="copy">${esc(r.rule)}</p>${trace(s,r)}</div></article>`).join('')}</section>`
}
function overview(s){
  return `<section class="grid">${panel('使用對象',list(s.audience,'對象'))}${panel('成功條件',list(s.goals,'目標'))}
  ${panel('排除範圍',list(s.exclusions,'範圍'))}${panel('待確認事項',list(s.questions,'問題'))}</section>`
}
// All pages derive from the same validated data. References, proof and revisions are provided by the builder.
export function renderSpec(s,{back=false,results=new Map(),evidence,context='',colors='',history=''}={}){
  const files=coreFiles(s)
  const acceptance=matrix(s,results,evidence)
  const home={'SP-01':()=>screens(s),'SP-02':()=>editor(s),'SP-03':()=>proposal(s),
    'SP-04':()=>screens(s,true),'SP-05':()=>flows(s),'SP-06':()=>api(s),
    'SP-07':()=>acceptance,'SP-08':()=>clauses(s)}
  const content={
    index:(home[s.layout]?.()||'')+documents(s)+context+(s.layout==='SP-03'?'':overview(s)),
    requirements:requirements(s),
    architecture:panel('模組與責任',group(s.architecture))+sequences(s)+panel('資料欄位',group(s.entities))+controls(s)+panel('里程碑',stageList(s)),
    interfaces:screens(s,s.layout==='SP-04')+context,
    workflows:flows(s),api:api(s),acceptance,
    changelog:history+panel('修訂說明',s.changes.length?facts(s.changes.map(c=>[c.version,c.note])):empty('修訂說明'))+
      '<section class="grid">'+panel('待確認事項',list(s.questions,'問題'))+panel('排除範圍',list(s.exclusions,'範圍'))+'</section>'
  }
  for(const [page,label] of [['interfaces','畫面規格'],['api','API 對照'],['workflows','流程圖'],['workflows','狀態圖'],['architecture','時序圖']]){
    const reason=s.exclusions.find(r=>r.startsWith(label+'不適用 · '))
    if(reason){
      const detail=panel(label+'適用範圍','<p>'+esc(reason)+'</p>')
      const emptySection=page==='interfaces'&&!s.screens.length&&!context||page==='api'&&!s.api.length
      content[page]=emptySection?detail:detail+content[page]
    }
  }
  for(const key of Object.keys(pages))files[key+'.html']=shell({s,key,content:content[key],back})
  files['assets/spec.js']+=';('+interact.toString()+')()\n'
  files['assets/spec.js']+=';('+contractBrowser.toString()+')()\n'
  if(s.flows.some(f=>f.process))files['assets/spec.js']+=';('+processBrowser.toString()+')()\n'
  if(s.writing?.length)files['assets/spec.js']+=';('+writingBrowser.toString()+')()\n'
  files['assets/spec.css']+=layoutCSS+referenceCSS+processCSS+writingCSS+colors
  files['data/acceptance.json']=json(s.acceptance.map(a=>({...a,status:statusOf(a,results),result:results.get(a.id)||null})))
  return files
}
