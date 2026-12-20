import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {writeNew,stat} from './spec-io.mjs'
import {json} from './spec-model.mjs'

const style=`*{box-sizing:border-box}body{margin:0;background:#f6f8f6;color:#132e2b;font:16px/1.6 system-ui,"Microsoft JhengHei",sans-serif;overflow-wrap:anywhere}header{background:#123438;color:white}header span{color:#b7f7df;font-weight:700;letter-spacing:.12em}header>div,main{width:min(88rem,94%);margin:auto;padding:28px 0}h1,h2,h3,p{margin:0 0 12px}h1{font-size:clamp(1.65rem,4vw,2.35rem)}h2{font-size:1.32rem}small{font-size:.9rem}section{padding:clamp(14px,2vw,24px);margin:0 0 20px;border:1px solid #c5d3ce;background:#fff;border-radius:10px}a{color:#005d4c;text-underline-offset:3px}header a{color:white}nav,.choices{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}nav a,summary{display:inline-flex;align-items:center;min-height:44px}summary{display:list-item;cursor:pointer;font-weight:700}a:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid currentColor;outline-offset:4px}.skip{position:fixed;top:-100px;left:8px;background:white;color:#132e2b;padding:10px}.skip:focus{top:8px}.scroll{max-width:100%;overflow:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;text-align:left}th,td{padding:10px 12px;vertical-align:top;border-bottom:1px solid #d9e4df;min-width:7em}th{color:#124940;background:#eaf3ef}td:first-child{font-weight:650}td code{font-size:.92rem}figcaption,small{color:#425f58}header small{color:#d4e4df}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:12px}figure{margin:0;min-width:0}figure a{display:block}img{display:block;max-width:100%;width:auto;height:auto;border:1px solid #b4c8bf;background:#eee}label,select{display:block;max-width:100%}select{color:#132e2b;background:white;border:1px solid #487469;border-radius:5px;font:inherit;min-height:44px;padding:6px}details{margin-top:10px}strong{color:#005c4a}li{margin-bottom:6px}code{white-space:normal}tr.pick{background:#e2f7ee}footer{margin:16px auto;font-size:.92rem}@media(max-width:720px){.pair{grid-template-columns:1fr}header>div,main{width:94%}section{padding:12px}th,td{min-width:6em;padding:8px}}@media(prefers-color-scheme:dark){body,header{background:#0d2425;color:#e9f2ee}section,select{color:#eef5f2;background:#153536}small,figcaption{color:#c1d6cf}th,tr.pick{background:#214844;color:#e5fff5}a,strong{color:#b7f7df}}@media print{body,header,section,header small,small{color:black;background:white}.choices,nav,.skip,summary{display:none}section{border:0;padding:0}details>*{display:block!important}.scroll{overflow:visible}table{font-size:9pt;table-layout:fixed}td,th{min-width:0;padding:4px}figure,tr{break-inside:avoid}img{max-height:145mm;object-fit:contain;object-position:top}}`
const interaction=`const options=document.querySelectorAll('select')
function showEvidence(){
 if(!options.length)return
 const [run,stage]=Array.from(options,s=>s.value)
 const point=document.getElementById('state')
 const original=document.getElementById('source')
 const chosen=document.getElementById('chosen')
 const title=point.selectedOptions[0].textContent
 for(const [item,name] of [[original,'before'],[chosen,run]]){
   const addr='screens/'+name+'/'+stage+'.png'
   item.href=addr
   item.firstElementChild.src=addr
   item.firstElementChild.alt=name+' · '+title
 }
 document.getElementById('reading').textContent=run+' · '+title
}
for(const item of options)item.addEventListener('change',showEvidence)
if(options.length){
 const state=document.getElementById('state')
 const target=Array.from(state.options).find(e=>e.dataset.focus==='yes'&&e.dataset.width===(innerWidth<721?'390':'1440'))
 if(target)state.value=target.value
}
showEvidence()`
const esc=v=>String(v??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const cells=(head,rows,chosen)=>'<div class="scroll" role="region" aria-label="'+esc(head[0])+'" tabindex="0"><table><thead><tr>'+
  head.map(s=>'<th scope="col">'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(line=>'<tr'+(chosen&&chosen===line[0]?' class="pick"':'')+'>'+line.map(s=>'<td>'+esc(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const list=items=>items.length?'<ul>'+items.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':''
const section=(title,body)=>'<section><h2>'+title+'</h2>'+body+'</section>'
const label={preview:'隔離預覽，原站未改',unchanged:'保留原站',applied:'已寫回並複驗',restored:'已還原並複驗',
  partial:'有檔案待處理','restore-unverified':'尚未核實復原',incomplete:'驗收未完成'}
const nameOf={A:'頁內索引',B:'清單與明細',C:'任務順序'}
const desc={planned:'已定位',blocked:'未通過',retained:'保留現況'}
const fmt=n=>Number.isFinite(n)?String(Math.round(n*10)/10):'—'
const reason=s=>({
  'Disposable rehearsal rebuilt and verified':'演練副本已重建及複驗，原始專案沒有修改。',
  'Pending independent or project checks':'操作與結構已完成自動量測，仍有下列項目待核對。',
  'independent-visual-review':'尚缺兩輪獨立視覺判讀',
  'Isolated preview':'本次只建立可驗證的副本。',
  'No candidate met the frozen behavior, structure and QA criteria':'沒有候選同時通過原定操作、結構與品質檢查。',
  'No structural need was verified':'沒有需要重組且可穩定定位的區域。',
  'Protected consumer':'共用元件用於受保護頁面',
  'Need two to nine distinct task or reading regions':'缺少可獨立導覽的區域',
  'Need separate source regions':'原有內容只需要一個區域',
  'Existing in-page navigation':'原站已有頁內導覽',
  'excluded':'排除不合條件的案例','weak':'證據不足','overlap':'分數重疊','unread':'未詳讀','skipped':'不查案例',
  'design-qa':'自動 QA 未通過','protected-pixels':'保護畫面有差異','visual-review':'視覺判讀未通過',
  'unverified':'未驗證','spacing-regression':'元件間距退步'
})[s]||s
function comparison(ctx){
  if(!ctx.before)return ''
  const runs=[...ctx.trials||[]].filter(t=>t.run?.screens.length===ctx.before.screens.length)
  runs.sort((a,b)=>Number(b===ctx.pick)-Number(a===ctx.pick))
  const choices=runs.map(t=>t.result.name)
  if(!choices.length&&ctx.repeat)choices.push('repeat')
  if(!choices.length)return ''
  const states=ctx.before.screens.filter(e=>e.entry&&e.change).concat(ctx.before.screens.filter(e=>!e.entry||!e.change))
  const state=e=>e.point.path+' · '+e.point.width+' px · '+(e.point.theme==='dark'?'深色':'淺色')+' · '+(e.task||'進入頁面')
  const figure=(id,title,run)=>{
    const url='screens/'+run+'/'+states[0].key+'.png'
    return '<figure><figcaption>'+title+' · 開啟原圖</figcaption><a id="'+id+'" href="'+url+'"><img alt="'+title+'" src="'+url+'"></a></figure>'
  }
  return section('並排核對畫面','<div class="choices"><label>對照版本<select>'+choices.map(v=>'<option>'+esc(v)+'</option>').join('')+
    '</select></label><label>位置與狀態<select id="state">'+states.map(e=>'<option data-focus="'+(e.change&&e.entry?'yes':'no')+'" data-width="'+e.point.width+'" value="'+e.key+'">'+esc(state(e))+'</option>').join('')+
    '</select></label></div><p id="reading" aria-live="polite"></p><div class="pair">'+figure('source','原站','before')+
    figure('chosen','對照版本',choices[0])+'</div>')
}
function decisions(ctx){
  const {plan,decision:d}=ctx
  if(!plan)return ''
  const {paths,coverage:c,widths,tasks}=plan.obligations
  const reasons=plan.blocked.map(b=>[b.path||b.file,b.reason].filter(Boolean).join(' · '))
  const info=section('驗收範圍','<p>'+desc[plan.status]+' · '+c.routes+' 個位置、'+c.branches+' 條具名分支、'+c.consumers+
    ' 個受影響檔案、'+c.points+' 個進入畫面。'+esc(widths.join(' / '))+' px。</p>'+
    cells(['頁面或狀態','允許變動','原站觀察','自動操作數'],paths.map(p=>[p.path,p.change?'主內容':'整頁保護',p.evidence.join(' / '),p.actions.map(a=>a.length).join(' / ')]))+
    (tasks.length?cells(['任務','角色','分支','原站證據'],tasks.map(t=>[t.id,t.role,t.branch,t.confirmations.join(' / ')])):'')+
    list([...reasons,...plan.retained.map(r=>r.file+' · '+reason(r.reason))]))
  const changes=plan.targets.flatMap(t=>t.groups.map(g=>[t.file+' · '+t.owner,g.label,g.id===t.focus?'主要操作':g.id===t.follow?'相關區域':g.type,
    g.actions.length,t.anchor]))
  const use=plan.targets.flatMap(t=>t.links.map(l=>[l.id+' · '+l.version,l.axis+' · '+l.flow,l.method,
    l.source.file+' · '+(l.source.region||t.id),Object.entries(l.fields).map(p=>p.join(' → ')).join(' / ')||'僅佈局',l.keep]))
  const refs=ctx.matches
  const mapping=section('結構與參考依據','<p>'+esc(refs?.groups.reduce((n,g)=>n+g.cells.length,0)||0)+' 筆比較 · 詳讀 '+
    esc(refs?.short?.ids.length||0)+' 站。以下列出提案對照，實際改動以候選差異及重播為準。</p>'+
    (changes.length?cells(['位置','群組','用途','原操作','來源'],changes):'')+(use.length?cells(['案例','流程','方法','位置','欄位','保留'],use):'<p>未沿用外部流程。保留原站已確認的操作。</p>')+
    (refs?.omitted?.length?'<details><summary>未採用的需求</summary>'+list(refs.omitted.map(o=>o.need+' · '+reason(o.reason)))+'</details>':''))
  const choices=ctx.trials?.length?section('三案比較','<p>自動 QA 只計入已量測規則。視覺判讀與專案檢查另外列出，缺項時不能以分數替代。</p>'+
    cells(['提案','可重播','自動 QA','新增直達點合計','原控制項返回','保護畫面','限制或原因'],ctx.trials.map(({result:r,run})=>[
      r.name,nameOf[r.id]+' · '+(r.technical?'通過量測':'未通過'),fmt(r.score),r.benefit?.[0],r.benefit?.[1],
      run?run.pixels.filter(p=>p.equal).length+' / '+run.screens.length:'未驗',[...r.blocks,...r.missing||[],r.reason].filter(Boolean).map(reason).join(' / ')||'完整'
    ]),d?.selected)+ctx.trials.map(({run,result})=>run?.qa.exit?'<details><summary>'+esc(result.name)+' · 未通過項目</summary>'+
      list(run.qa.cells.filter(r=>['failed','unverified'].includes(r.status)).map(r=>r.point+' / '+r.rule+' / '+r.reason))+'</details>':'').join('')):''
  return choices+info+mapping
}
function timing(ctx){
  const runs=[ctx.before,...(ctx.trials||[]).map(t=>t.run)].filter(t=>t?.metrics)
  if(!runs.length)return ''
  const show=s=>s?fmt(s.median)+' / '+fmt(s.peak):'無指定操作'
  return section('成本與差異','<p>每版五次新瀏覽器環境。時間為中位數 / 峰值，單位毫秒。資料取自本機合成測試，不能推論正式環境的速度。</p>'+
    cells(['版本','載入','核心互動','瀏覽器資源（位元組）'],runs.map(r=>[r.name,show(r.metrics.load),show(r.metrics.interaction),r.metrics.bytes]))+
    (ctx.plan?.changes?.length?cells(['預定檔案','變更','逆向步驟'],ctx.plan.changes.map(c=>[c.file,c.kind==='new'?'新增':'重組',c.kind==='new'?'確認身分與內容後移除':'還原原始位元及權限'])):''))
}
export async function deliverStructural(ctx,outcome){
  const links=[]
  for(const [file,title] of [['site-map','網站地圖'],['tasks','任務證據'],['matches','案例對照'],['blueprint','保護範圍'],
    ['acceptance','預算'],['decision','選擇紀錄'],['journal','寫回日誌']]){
    if(await stat(join(ctx.work,file+'.json')))links.push('<a href="'+file+'.json">'+title+'</a>')
  }
  const policy="default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'sha256-"+
    createHash('sha256').update(interaction).digest('base64')+"'; base-uri 'none'; form-action 'none'"
  const html='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<meta http-equiv="Content-Security-Policy" content="'+policy+'"><title>DesignWeave · 結構重構驗收</title><style>'+style+'</style>'+
    '<body><a class="skip" href="#evidence">跳到驗收</a><header><div><span>DesignWeave / 結構重構</span><h1>'+(outcome.disposable?'拋棄式演練 · ':'')+esc(label[outcome.status]||outcome.status)+
    (outcome.choice?' · '+esc(outcome.choice):'')+'</h1><p>'+esc(reason(outcome.reason)||'請核對下方證據')+'</p>'+
    list((outcome.outstanding||[]).map(reason))+list(outcome.remaining||[])+
    '<small>來源 '+esc(ctx.tree.id.slice(0,14))+' · 本機合成環境 · 瀏覽器觀察 '+ctx.usage.observations+' 次 · 截圖 '+ctx.usage.screens+' 張 · 修正 '+ctx.usage.rounds+' 輪</small>'+
    '<nav aria-label="本機證據">'+links.join('')+'</nav></div></header><main id="evidence">'+comparison(ctx)+decisions(ctx)+timing(ctx)+
    '<footer>本機報告包含測試資料和畫面，請保留完整資料夾。舊紀錄只能用於查閱和復原，不能當作新的寫入授權。</footer></main><script>'+
    interaction+'</script></body></html>'
  await writeNew(ctx.work,{'report.html':html,'result.json':json({...outcome,source:ctx.tree.id,usage:ctx.usage})})
  return join(ctx.work,'report.html')
}
