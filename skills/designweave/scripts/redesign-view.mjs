import {esc,logo,badge} from './spec-view.mjs'
import {casesFor} from './redesign-contract.mjs'
import {shot} from './redesign-evidence.mjs'

export const url=path=>path.split('/').map(encodeURIComponent).join('/')
const css=`
*{box-sizing:border-box}
:root{font:16px/1.65 system-ui,"Microsoft JhengHei","PingFang TC",sans-serif;color:#172f39;background:#f1f5f4;--ink:#132e38;--muted:#48616b;--line:#c8d6d8;--green:#006757}
body,h1,h2,h3,p,figure{margin:0}
body{overflow-wrap:anywhere}
[hidden]{display:none!important}
input,select,button{font:inherit;accent-color:var(--green)}
a{color:#006050;text-underline-offset:4px}
a:hover{text-decoration-thickness:2px}
:focus-visible,label:focus-within{outline:3px solid #ba5200;outline-offset:3px}
.wrap{width:min(1480px,92%);margin:auto}
header{background:var(--ink);color:white}
header .wrap{padding:22px 0 32px}
.top,.line,footer,.choices{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;font-size:19px;font-weight:700}
.brand svg{width:32px;color:#7ce5ca}
.kind{padding-left:14px;border-left:1px solid #54717d;color:#c2e1dd;font-size:14px;font-weight:500}
time,code,.id{font:14px/1.55 ui-monospace,Consolas,monospace}
time{color:#bfd3d7}
h1{font-size:clamp(25px,2.35vw,36px);letter-spacing:-.025em;line-height:1.4;margin:24px 0 8px;text-wrap:balance}
header p{color:#d6e8ea}
h2{font-size:22px;margin-bottom:10px}
h3{font-size:18px}
main{padding:24px 0}
p+p,details p{margin-top:7px}
.panel,details{padding:20px;background:white;border-radius:12px;border:1px solid var(--line)}
.panel+.panel,.panel+details,details+details,section+section{margin-top:18px}
summary{cursor:pointer;font-weight:650}
.dim,.small,figcaption{color:var(--muted)}
.small,.badge{font-size:14px}
.badge,.id{display:inline-block;padding:3px 10px;border-radius:6px;background:#ebeff5;color:#344e65;font-weight:650}
.passed,.id{color:#005846;background:#d7f8ec}
.failed{background:#ffe4df;color:#932d1b}
.stale,.unverified{background:#fff0d2;color:#784500}
.cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
figure{min-width:0}
figcaption{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:9px}
figcaption strong{color:var(--ink)}
figure img{display:block;height:auto;max-width:100%;margin:auto}
figure>a{display:block;border:1px solid #c4d2d7;background:repeating-linear-gradient(135deg,#e2eae9 0px 1px,#edf2f1 1px 9px);border-radius:8px;overflow:hidden}
fieldset{border:0;padding:0;margin:0;min-width:0}
legend,.legend{font-size:14px;color:var(--muted);padding:0 0 6px;font-weight:600;display:block}
.box{display:flex;gap:7px;flex-wrap:wrap}
.box label,select{display:flex;align-items:center;gap:8px;border-radius:7px;cursor:pointer;padding:8px 12px;border:1px solid #82969c;background:#fff;color:var(--ink);min-height:45px;max-width:100%}
.box label:has(:checked){background:var(--green);color:white;border-color:var(--green);font-weight:bold}
.box input{width:16px;height:16px;accent-color:#9af3de;margin:0}
.switch{display:grid;grid-template-columns:1.3fr minmax(240px,1fr) auto;gap:18px;align-items:end}
.switch>*{min-width:0}
select{width:100%;text-overflow:ellipsis}
.brief{margin-top:18px;border-top:1px solid var(--line);padding-top:14px}
.brief p{font-size:15px}
.link{font-weight:650;display:inline-flex;align-items:center;min-height:38px}
.small code{font-size:13px}
footer{border-top:1px solid var(--line);padding:20px 0 32px;color:var(--muted);font-size:14px}
section[id]{scroll-margin-top:12px}
summary .badge{margin-right:8px}
#results{margin-top:30px}
.filters{justify-content:flex-start;gap:12px;margin-bottom:16px}
.filters label{display:flex;align-items:center;gap:8px;max-width:100%;white-space:nowrap}
.filters input,.filters button{border:1px solid #82969c;background:white;color:var(--ink);border-radius:7px;min-width:0;padding:8px 12px}
.filters button{color:#fff;background:var(--green);border-color:var(--green);cursor:pointer}
.trace{font:14px/1.6 ui-monospace,Consolas,monospace;color:#37576a;margin-top:12px}
.trace span{font-weight:bold}
summary .context{display:inline-block;max-width:100%;white-space:normal}
@media(max-width:540px){summary .context{display:block;margin:4px 0 0 16px}}
.warn{border-left:3px solid #bc5809;background:#fff3df;padding:10px;color:#774100}
.evidence h3,.steps{margin:18px 0 10px}
.steps{background:#f4f7f8}
main>section+details{margin-top:18px}
@media(max-width:1120px){.switch{grid-template-columns:1fr auto}.switch fieldset:first-child{grid-column:1/-1}}
@media(max-width:720px){
  .wrap{width:94%}.cols,.switch{grid-template-columns:1fr}.panel,details{padding:14px}
  .brand{font-size:17px}.box label{font-size:15px;flex:auto;padding-inline:9px}
  h1{margin-top:16px}header .wrap{padding:17px 0 22px}
}
@media print{
  :root{font-size:11pt;background:white}header,.wrap,header p,time,.brand .kind{background:white;color:black}
  .wrap{width:100%}.switch,footer,.link,.filters{display:none}.panel,details{padding:10px}
  .cols{grid-template-columns:1fr 1fr}figure,summary{break-inside:avoid}h1,h2,h3{break-after:avoid}
  figure img{max-height:155mm;object-fit:contain}
}
`
export function page({title,type,subtitle,at,body,script=''}){
  return `<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${esc(type)} · ${esc(title)}</title><style>${css}</style></head>
<body id="top"><header><div class="wrap"><div class="top"><span class="brand">${logo}DesignWeave <span class="kind">${esc(type)}</span></span>
<time datetime="${esc(at)}">${esc(at.slice(0,16).replace('T',' '))} UTC</time></div>
<h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div></header>
<main class="wrap">${body}</main><div class="wrap"><footer>檢查範圍以本頁列出的任務、角色與尺寸為限。<a href="#top">回到頁首 ↑</a></footer></div>
${script?'<script>'+script+'</script>':''}</body></html>\n`
}
export function picture(title,src,status,props=''){
  return `<figure ${props}><figcaption><strong>${esc(title)}</strong>${badge(status)}</figcaption>${src?
    `<a href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" loading="lazy" alt="${esc(title)}，開啟原尺寸截圖"></a>`:
    '<p class="dim">無可核對的截圖</p>'}</figure>`
}
const choose=`
const switchView=()=>{
  const design=document.querySelector('[name=option]:checked').value
  const phase=document.querySelector('[name=phase]:checked').value
  const key=document.querySelector('select').value
  for(const el of document.querySelectorAll('[data-option],[data-key]')){
    const data=el.dataset
    el.hidden=!!((data.option&&data.option!==design)||(data.key&&data.key!==key)||(data.phase&&data.phase!==phase))
  }
}
document.querySelector('.switch').addEventListener('change',switchView)
addEventListener('pageshow',switchView)
switchView()
`
export function comparePage(ctx,{at,id,findings,options}){
  const cells=casesFor(ctx.plan)
  const focus=cells.find(c=>!c.protected)
  const radio=(name,key,label,on)=>`<label><input type="radio" name="${name}" value="${key}" ${on?'checked':''}>${esc(label)}</label>`
  const group=(title,s)=>`<fieldset><legend>${title}</legend><div class="box">${s}</div></fieldset>`
  const title=c=>ctx.flows.find(f=>f.test===c.test.id).when+' · '+c.size.join(' × ')+(c.protected?' · 保護':'')
  const optionsUI=options.map(({design:d},i)=>radio('option',d.id,d.id+'　'+d.name,!i)).join('')
  const select=cells.map(c=>`<option ${c===focus?'selected':''} value="${c.key}">${esc(title(c))}</option>`).join('')
  const controls=`<div class="switch">${group('比較版面',optionsUI)}<label><span class="legend">任務與畫面</span><select>${select}</select></label>
  ${group('操作階段',radio('phase','before','操作前',true)+radio('phase','after','操作後',false))}</div>`
  const brief=options.map(({design:d,status},i)=>`<article class="brief" data-option="${d.id}" ${i?'hidden':''}>
    <div class="line"><h3>${esc(d.name)}　${badge(status)}</h3><span class="small">自動檢查 · ${cells.length} 組</span></div>
    <p>${esc(d.approach)}</p><p class="dim">取捨　${esc(d.tradeoff)}</p>
    ${d.flagships?.items.map(r=>'<p class="small">'+esc(r.pattern+' / '+r.state+' · '+r.reason)+'</p>').join('')||''}${d.references?.map(r=>'<p class="small">'+esc(r.caseId+' '+r.version+' / '+r.state+' · '+r.reason)+'</p>').join('')||''}
    ${d.palette?'<p class="small">色票　'+esc(d.palette.id+' '+d.palette.version)+'</p>':''}</article>`).join('')
  const pairs=cells.map((c,index)=>{
    const f=ctx.flows.find(flow=>flow.test===c.test.id)
    const attrs=`data-key="${c.key}" ${c!==focus?'hidden':''}`
    const links=options.map(({design:d},i)=>{
      // Only an explicit click may leave the offline comparison. Each origin
      // is a separate validated loopback build. Never embed or prefetch it.
      const path=c.test.path==='/'?'':url(c.test.path)
      const prefix=ctx.plan.files?d.id+'/site/':d.origin+'/'
      const href=prefix+path+(c.test.query?'?'+new URLSearchParams(c.test.query):'')+
        (c.test.fragment?'#'+encodeURI(c.test.fragment):'')
      const label=ctx.plan.files?'案副本':'案本機服務'
      return `<a class="link" data-option="${d.id}" ${i?'hidden':''} target="_blank" rel="noopener noreferrer" href="${esc(href)}">開啟 ${d.id} ${label} ↗</a>`
    })
    const issues=options.map(({design:d,rows},i)=>{
      const row=rows[index]
      if(row.status==='passed')return ''
      const detail=row.issues.length?row.issues.join('、'):'無法取得完整測試紀錄'
      return `<p class="warn" data-option="${d.id}" ${i?'hidden':''}>${d.id} 案 · ${esc(row.key)}　${esc(detail)}</p>`
    }).join('')
    const shots=['before','after'].map(phase=>{
      const attrs=`data-phase="${phase}" data-key="${c.key}" ${c!==focus||phase==='after'?'hidden':''}`
      const side=phase==='before'?'操作前':'操作後'
      return `<div class="cols" ${attrs}>`+
        picture('原站 · '+side,'../../'+ctx.base.reference.path+'/'+shot(c.key,phase),'passed')+
        options.map(({design:d,rows},i)=>{
          const src=rows[index][phase]?d.id+'/checks/'+shot(c.key,phase):null
          return picture(d.id+' · '+d.name+' · '+side,src,rows[index].status,`data-option="${d.id}" ${i?'hidden':''}`)
        }).join('')+'</div>'
    }).join('')
    return `<section class="panel" ${attrs}><div class="line"><h2>${esc(title(c))}</h2>${links.join('')}</div>
      ${ctx.plan.origin?'<p class="small">僅在確認該案仍在相同連接埠執行時開啟。本機服務會從測試入口開始。</p>':''}${issues}
      <p class="dim">${esc(f.role+' / '+f.data+' / '+f.theme+'　'+f.then)}</p><br>${shots}</section>`
  }).join('')
  const notes=findings.map(f=>`<p><strong>${esc(f.target+' · '+f.problem)}</strong></p><p>${esc(f.basis)}</p><p class="dim">驗證方法　${esc(f.measure)}</p>`).join('')
  return page({title:ctx.brief.goal,type:'改版比較',subtitle:'同一組資料與操作。切換畫面只影響預覽，不會選案或修改原站。',at,
    body:`<section class="panel">${controls}<div aria-live="polite">${brief}</div></section>${pairs}
      <details><summary>設計依據與仍需核對的項目</summary>${notes}
      <p>${esc(ctx.brief.preserve.join('、'))}</p><p>人工檢查與不適用項另列於規格。測試通過不代表已確認視覺品質或真實服務。</p>
      <p class="small">方案版本　<code>${esc(id)}</code></p></details>`,script:choose})
}
