import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {rules} from './qa-rules.mjs'

const label={passed:'通過',failed:'失敗',unverified:'未驗證',pending:'未執行',excluded:'不適用',stale:'待重驗',
  before:'操作前',after:'操作後',fixed:'已修好',new:'本次新增',existing:'原本就有',unchanged:'未變更',recheck:'需比對',
  review:'人工或模型意見',applied:'已套用',restored:'已還原',conflict:'請人工合併',matched:'重測一致'}
const reasons={
  'target-spacing':'有效點擊區不足，且與鄰近目標太接近','contrast':'實際對比不足','locked-contrast':'鎖定色與必要對比衝突',
  'visible-choice':'無法依畫面唯一辨識對象','wrong-feedback':'操作後回饋不同','event-payload-and-count':'事件內容或次數不同',
  'component-drift':'同一元件在不同位置的樣式不同','focus-obscured':'按 Tab 後焦點受遮擋','unknown-backdrop':'無法確認文字襯底',
  'text-clipped':'文字顯示不完整','obstructed':'操作區受到遮擋','ancestor-clipping':'外層容器裁切了控制項',
  'page-overflow':'內容超出頁面寬度','protected-state':'受保護的畫面或操作區發生變化','missing-name':'控制項缺可辨識名稱',
  'original-check':'原操作測試未通過','visual-review-required':'缺少看圖紀錄','review-disagreement':'看圖結果有分歧',
  'font-unavailable':'字型未載入','invalid-evidence':'證據缺失或版本不一致','incomplete-step':'未完成指定步驟',
  'horizontal-gap':'橫向間距偏小','vertical-gap':'垂直間距偏小','visual-task':'辨識結果與約定任務不符',
  'spacing-exception':'小目標符合間距例外','enhanced-size':'可考慮增大常用按鈕','budget':'已達本輪預算'}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const show=v=>esc(typeof v==='string'?v:JSON.stringify(v,null,2))
const code=s=>'<code>'+esc(s)+'</code>'
const pill=s=>'<span class="pill '+esc(s)+'">'+esc(label[s]||s)+'</span>'
const row=(a,b)=>'<dt>'+esc(a)+'</dt><dd>'+b+'</dd>'
const list=items=>'<ul class="list">'+items.map(t=>'<li>'+t+'</li>').join('')+'</ul>'
const percent=n=>n===null?'—':(n*100).toFixed(1)+'%'
const size=p=>p.size.join(' × ')
const stamp=p=>[p.route,p.role,size(p),p.theme,p.input,p.stress,label[p.stage.id]||p.stage.id].map(esc).join(' · ')
const hint=why=>esc(reasons[why]||why)
const script=`const filters=Array.from(document.querySelectorAll('select')),issues=Array.from(document.querySelectorAll('article[data-level]'));
function filter(){
 let n=0;
 for(const el of issues){
   el.hidden=filters.some(f=>f.value&&el.dataset[f.id]!==f.value);
   if(!el.hidden)n++;
 }
 document.getElementById('visible').textContent='符合 '+n+' / '+issues.length+' 項';
 document.getElementById('empty').hidden=n!==0;
}
for(const el of filters)el.addEventListener('change',filter);
document.getElementById('reset')?.addEventListener('click',()=>{for(const f of filters)f.value='';filter();filters[0]?.focus()});
let closed=[];
addEventListener('beforeprint',()=>{closed=Array.from(document.querySelectorAll('details:not([open])'));closed.forEach(e=>e.open=true)});
addEventListener('afterprint',()=>closed.forEach(e=>e.open=false));`
const hash=s=>createHash('sha256').update(s).digest('base64')
export function documentPage(title,content,css,interactive=true){
  return `<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'sha256-${hash(css)}'; script-src 'sha256-${hash(script)}'; base-uri 'none'; form-action 'none'">
<title>${esc(title)} · DesignWeave</title><style>${css}</style></head><body>${content}${interactive?'<script>'+script+'</script>':''}</body></html>`
}
export const stylesheet=async()=> (await readFile(new URL('../assets/qa-report.css',import.meta.url),'utf8')).replaceAll('\r\n','\n')
const brand=`<span class="brand"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M3 5h4c8 0 9 22 17 22h5M3 27h4C15 27 16 5 24 5h5M3 16h26"/></svg>DesignWeave</span>`
const metrics=d=>`<dl class="metrics">
<div><dt>必要阻擋</dt><dd>${d.blocks.length} <small>格</small></dd></div>
<div><dt>證據覆蓋</dt><dd>${percent(d.coverage)}</dd>${d.applicable?'<progress class="meter" aria-label="證據覆蓋" value="'+d.covered+'" max="'+d.applicable+'"></progress>':''}</div>
<div><dt>已測／適用</dt><dd>${d.covered} / ${d.applicable}</dd></div>
<div><dt>品質分數</dt><dd>${d.score===null?'暫不評分':Number(d.score.toFixed(2))+' <small>/ 100</small>'}</dd></div>
</dl>`
export async function aggregatePage(s){
  return documentPage('匿名統計',`<header><div class="wrap"><div class="bar">${brand}</div><div class="intro"><h1>設計品質檢查 · 匿名統計</h1><p>判定　${label[s.status]}</p></div></div></header>
<main class="wrap">${metrics({...s,blocks:Array(s.blocked)})}<section class="panel"><h2>測點狀態</h2>${list(Object.entries(s.counts).map(([k,v])=>pill(k)+code(v)))}
<p>僅包含約定範圍的統計，未附站點、截圖、路徑或操作內容。</p></section></main>`,await stylesheet(),false)
}
function filters(items){
  return `<div class="filters">${[['level','嚴重度'],['route','路由'],['role','角色'],['size','尺寸']].map(([k,v])=>
    '<label>'+v+'<select id="'+k+'"><option value="">全部</option>'+[...new Set(items.map(i=>i[k]))].sort()
      .map(x=>'<option>'+esc(x)+'</option>').join('')+'</select></label>').join('')}
<button type="button" id="reset">清除篩選</button></div>`
}
function metric(i){
  const v=i.actual
  if(Number.isFinite(v?.ratio)){
    const precision=v.ratio<i.expected&&Number(v.ratio.toFixed(2))>=i.expected?5:2
    return '對比 '+v.ratio.toFixed(precision)+' ∶ 1　最低 '+i.expected+' ∶ 1'
  }
  if(Array.isArray(v?.size))return '點擊區 '+v.size.join(' × ')+' px'
  if(Number.isFinite(v?.gap))return '淨距 '+v.gap.toFixed(1)+' px　約定 '+i.expected+' px'
  if(Number.isFinite(v?.matchingRows))return '可辨識 '+v.matchingRows+' / '+v.rows+' 列'
  if(Number.isFinite(v)&&Number.isFinite(i.expected))return '實測 '+v+'　預期 '+i.expected
  return ''
}
function gallery(r,images,caption,issues=[]){
  const p=r.point
  return r.images.filter(i=>i.kind==='full'||p.checks.includes('VIS-01')).map(i=>{
    const path=images.get(i.sha),description=caption+' · '+(label[p.stage.id]||p.stage.id)+(i.kind==='detail'?' · 局部':'')
    const marks=issues.filter(v=>v.point===p.id&&v.rect?.length===4&&v.rect.every(Number.isFinite)&&v.status==='failed').slice(0,40)
    const marker=i.kind!=='full'||!marks.length?'':'<svg class="markers" aria-hidden="true" viewBox="0 0 '+i.width+' '+i.height+
      '" preserveAspectRatio="xMidYMin meet">'+marks.map(({rect:[x,y,w,h]})=>
        '<rect x="'+(x-3)+'" y="'+(y-3)+'" width="'+(w+6)+'" height="'+(h+6)+'" rx="3"/>').join('')+'</svg>'
    return '<figure><figcaption><b>'+esc(description)+'</b>'+code(i.width+'×'+i.height)+'</figcaption>'+
      (path?'<a class="shot" href="'+path+'" aria-label="'+esc(description)+'，開啟原圖"><img src="'+path+'" width="'+i.width+'" height="'+i.height+'" alt="'+esc(description)+'">'+marker+'</a>':
        pill('stale')+' 影像缺少或與紀錄不一致')+'<small>'+esc(i.id.slice(0,12))+'</small></figure>'
  }).join('')
}
export async function render(run,d,{base,history,images,links,comparison=[]}){
  const {inputs,records,plan}=run
  const record=new Map(records.map(r=>[r.point.id,r]))
  const changes=new Map(comparison.map(c=>[c.point+'|'+c.rule,c.change]))
  const sessions=new Map()
  for(const r of records){
    if(!sessions.has(r.point.session))sessions.set(r.point.session,[])
    sessions.get(r.point.session).push(r)
  }
  const action=d.exit===1?'先處理阻擋問題':d.exit===2?'補齊證據後重驗':'約定範圍已通過'
  const issues=d.findings.map(i=>{
    const p=record.get(i.point)?.point
    return {...i,route:p?.route||'—',role:p?.role||'—',size:p?size(p):'—',p}
  })
  const top=issues.find(i=>i.status==='failed')||issues[0]
  const next=top?esc(top.rule)+'　'+hint(top.why)+'。'+esc(top.retest):d.shortfall?'尚未達到預定品質目標。':
    d.exit===2?'檢查未分配的任務、過期的輸入或未完成的覆核。':'檢查建議與範圍，再依授權決定是否進入下一步。'
  const nav=[['issues','問題'],['proof','畫面'],['scope','範圍'],['history','歷程']]
  const link=id=>links.has(id)?'<a href="'+esc(links.get(id))+'">'+esc(id)+'</a>':code(id)
  const issue=i=>{
    const p=i.p,task=plan.tasks.find(t=>t.id===p?.case)
    const change=changes.get(i.point+'|'+i.rule)
    return `<article id="item-${i.id}" data-level="${esc(i.level)}" data-route="${esc(i.route)}" data-role="${esc(i.role)}" data-size="${esc(i.size)}">
<div class="caption"><div class="key">${pill(i.status)} ${code(i.level+' / '+i.rule)} ${change?pill(change):''}</div><small>${p?stamp(p):'缺少測點'}</small></div>
<h3>${esc(i.title)}　${hint(i.why)}</h3><p>${esc(task?.goal)} · ${code(i.target)}</p>
<dl class="facts">${metric(i)?row('判定依據','<b>'+esc(metric(i))+'</b>'):''}${row('重測方式',esc(i.retest))}${i.rect?row('位置與尺寸',code(i.rect.map(n=>Math.round(n*10)/10).join(' · ')+' px')):''}${i.source?row('來源',code(i.source.file+' · '+i.source.line)):''}</dl>
<div class="actions">${p?'<a href="#proof-'+p.session+'">查看操作前後圖 ↘</a>':''}${i.spec.map(link).join(' ')}</div>
<details><summary>檢視實測值與判定</summary><dl class="facts">${row('實測','<div class="pre">'+show(i.actual??i.why)+'</div>')}${row('預期','<div class="pre">'+show(i.expected??rules[i.rule].retest)+'</div>')}${row('問題編號',code(i.id))}</dl></details></article>`
  }
  const proof=([id,group])=>{
    const p=group[0].point,t=plan.tasks.find(t=>t.id===p.case),c=plan.check.cases.find(c=>c.id===p.case)
    const old=base?.records.filter(r=>r.point.session===id)||[]
    const operations=c.steps.map(([op,target,...values])=>code(op)+' '+code(target)+' '+(op==='fill'?'測試值':show(values)))
    const evidence=group.flatMap(r=>d.cells.filter(i=>i.point===r.point.id).map(i=>
      '<span>'+esc(label[r.point.stage.id]||r.point.stage.id)+'</span>'+code(i.rule)+pill(i.status)+'<span>'+esc(i.reason||rules[i.rule].title)+'</span>'))
    return `<section class="proof panel" id="proof-${id}" tabindex="-1"><div class="line"><h3>${esc(t.goal)}</h3>${code(p.key)}</div><p class="muted">${stamp(p)} · ${esc(p.seed)}</p>
<div class="shots">${old.map(r=>gallery(r,images,'基準')).join('')}${group.map(r=>gallery(r,images,base?'本次':'受測版',issues)).join('')}</div>
<details><summary>重播步驟與逐格證據</summary><ol>${operations.map(x=>'<li>'+x+'</li>').join('')}</ol>${list(evidence)}
<div class="links">${(t.spec||Object.values(group[0].trace)).map(link).join(' ')}</div></details></section>`
  }
  const scope=inputs.coverage
  const gaps=[...d.missing,...scope.unassigned.map(i=>({kind:'未分配路由',value:i.path})),...scope.unknown,
    ...(plan.exclusions||[]).map(e=>({kind:'排除路由',value:[e.path,e.reason,e.reference]}))]
  const log=history?.history||[]
  const nFixed=comparison.filter(c=>c.change==='fixed').length
  const html=`<a class="skip" href="#main">跳到驗收內容</a>
<header id="top"><div class="wrap"><div class="bar">${brand}<nav class="actions" aria-label="報告內容">${nav.map(([k,v])=>'<a href="#'+k+'">'+v+'</a>').join('')}</nav></div>
<div class="intro"><div><div class="eyebrow">DESIGN QA　/　${esc(d.rulesVersion)}　·　私人報告</div><h1>${action}</h1><p>${next}</p></div>
<a class="jump" href="${issues.length?'#issues':'#proof'}">${issues.length?'檢視問題':'核對畫面'}　↓</a></div></div></header>
<main class="wrap" id="main">${metrics(d)}
<div class="stats">${Object.entries(d.counts).map(([k,v])=>'<span>'+label[k]+' '+v+'</span>').join('')}${base?'<span>已修好 '+nFixed+'</span>':''}<span>未分配路由 ${scope.unassigned.length}</span></div>
<section id="issues"><div class="line"><h2>問題與待辦</h2><span id="visible" role="status">符合 ${issues.length} / ${issues.length} 項</span></div>
${issues.length?filters(issues):''}<p class="panel" id="empty" ${issues.length?'hidden':''}>${issues.length?'沒有符合篩選條件的項目。':d.exit?'請先檢查範圍與缺口。':'沒有未解決的必要問題。'}</p>
${issues.map(issue).join('')}
${d.advice.length?'<details class="panel"><summary>建議與例外 · '+d.advice.length+' 項</summary>'+list(d.advice.map(a=>code(a.rule)+hint(a.why)+'<span>'+esc(a.target)+'</span>'))+'</details>':''}</section>
<section id="proof"><div class="line"><h2>操作前後與驗收證據</h2><span class="muted">框線標出失敗位置 · 點圖開啟原圖</span></div>${[...sessions].map(proof).join('')}</section>
<section id="scope"><h2>範圍與缺口</h2><div class="panel"><dl class="facts">
${row('模式與情境',esc([plan.mode,...plan.profiles].join(' · ')))}${row('執行環境',esc([inputs.browser||'無瀏覽器',inputs.platform,inputs.node,inputs.started].join(' · ')))}
${row('來源摘要',code(inputs.source||'未取得'))}${row('證據摘要',code(d.receipt))}${row('原檢查器',pill(inputs.original||'unverified'))}
${row('重跑',code('node SKILL/scripts/qa.mjs run PLAN NEW --root SITE --driver PROJECT'))}</dl>
${gaps.length?list(gaps.map(g=>code(g.kind||g.file)+'<span>'+show(g.value??g.reason??g.status)+'</span>')):'<p>無已知範圍缺口。只適用上述任務與環境。</p>'}
<details><summary>依類別核對分數</summary>${list(Object.entries(d.categories).map(([k,v])=>code(k)+'<span>通過 '+v.passed+' / '+v.total+'　權重 '+v.weight+'</span>'))}
<p>有必要證據缺漏時不計分。P0 和 P1 未解決時一律阻擋。${d.minimum!==null?'最低要求 '+d.minimum+' 分。':''}</p></details>
${d.visual.length?'<details><summary>視覺判讀與覆核</summary><div class="pre">'+show(d.visual)+'</div></details>':''}</div></section>
<section id="history"><h2>修正歷程與復原</h2><div class="panel">
${log.length?list(log.map(e=>'<time>'+esc(new Date(e.at).toISOString())+'</time>'+code(e.kind)+'<span>'+esc([e.name,e.job,e.status,e.reason,e.screens?e.screens+' 張':'',e.id].filter(Boolean).join(' · '))+'</span>')):
  '<p>本次只附量測紀錄，沒有批次寫回紀錄。</p>'}
<p>${log.some(e=>e.kind==='write')?'復原前先核對備份與並行修改。預覽命令 '+code('node SKILL/scripts/qa.mjs undo SESSION'):log.some(e=>e.kind==='batch')?'用既有重構批次的 undo 預覽復原。':'沒有可由這份報告執行的寫入。'}</p>
</div></section></main><footer class="wrap"><a href="#top">回報告頂端 ↑</a><p>同一規則在一個測點只計一格，可包含多個問題位置。本機資料含畫面與測試內容。分享請另產生匿名統計。</p></footer>`
  return documentPage(action,html,await stylesheet())
}
