import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {digest,ensure,json,sha} from './spec-model.mjs'
import {readBytes,readJSON,writeNew} from './spec-io.mjs'
import {fence} from './auto-source.mjs'

const css=fileURLToPath(new URL('../assets/op-report.css',import.meta.url))
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const masked=v=>escape(String(v??'').replace(/\b(?:[A-Z]:[\\/]|\/(?:home|Users|private|tmp)\/)[^"'<>]+/gi,'[本機路徑]')
  .replace(/[\w.!#$%&'*+/=?^_\x60{|}~-]+@[\w.-]+/g,'[信箱]').replace(/\b(?:bearer\s+|(?:token|password|secret|key)[=:]\s*)[^\s,]+/gi,'[已遮蔽]').slice(0,240))
const titles={audit:'唯讀檢查','incomplete-scope':'仍有未確認的範圍',preview:'已製作隔離副本',review:'有待確認的建議',
  'no-fix-needed':'量測範圍內無需調整',unverified:'驗收資料不完整',rehearsed:'已驗證拋棄式副本',applied:'已套用並複驗',
  restored:'已復原並複驗',conflict:'保留現況，等待核對',pending:'復原尚待確認'}
const methods={open:'開啟',pointer:'滑鼠',keyboard:'鍵盤',touch:'觸控'}
const tips={'confirm-synthetic-data':'需確認具備隔離環境與合成資料','trusted-driver-required':'缺少站外瀏覽器工具',
  'separate-role-replay-required':'仍需分別驗證不同角色','incomplete-or-unstable-operations':'操作證據缺漏或兩次重播不一致',
  'project-checks-required':'需執行專案既有測試','behavior':'操作結果不同或缺失','style':'原站樣式有未授權變化',
  'protected-pixels':'保護範圍的畫面差異未通過','candidate-qa':'副本有阻擋問題或缺測','no-improvement':'未證明目標改善'}
const title=(r,valid)=>valid?titles[r.reason]||titles.unverified:titles.unverified
const page=(body,style='report.css')=>'<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\' file:; style-src \'self\' file:; base-uri \'none\'; form-action \'none\'">'+
  '<meta name="viewport" content="width=device-width,initial-scale=1"><title>網站優化驗收 · DesignWeave</title>'+
  '<link rel="stylesheet" href="'+style+'"></head><body>'+body+'</body></html>'
const list=values=>'<ul>'+values.map(v=>'<li>'+v+'</li>').join('')+'</ul>'
const metric=(value,text)=>'<div><strong>'+escape(value)+'</strong>'+text+'</div>'
const label=p=>escape(p.size.join(' × '))+' · '+(p.theme==='dark'?'深色':'淺色')+' · '+escape(p.input==='touch'?'觸控':p.input==='keyboard'?'鍵盤焦點':'一般')
const brief=(ctx,r,valid)=>{
  const status=title(r,valid),ops=valid&&ctx.proof?.behavior
  return '<header><div><span>DESIGNWEAVE　/　網站優化</span><h1>'+status+'</h1><p>'+
    (r.rehearsal&&!r.provisioned?'隔離演練，委託的原站未變更。':r.provisioned?'拋棄式測試站 · '+escape(r.status):r.status==='applied'?'原站已變更。':r.status==='restored'?'原站已回復。':
      ['pending','conflict'].includes(r.status)?'原站有待確認的變更。':'原站未寫入。')+'</p></div></header><main>'+
    '<div class="stats">'+metric(ctx.scope?.routes.length??'—','已盤點路由')+metric(r.findings??'—','改善建議')+
    metric(ops?(ops.total-ops.missing.length-ops.changed.length)+' / '+ops.total:'—','副本操作一致')+
    metric(valid&&ctx.proof?ctx.proof.pixels.results.filter(x=>x.outside===0).length+' / '+ctx.proof.pixels.results.length:'—','保護區無差異')+'</div>'
}
export async function checkEvidence(ctx,{current=true}={}){
  if(current&&ctx.tree)await fence(ctx)
  const records={'map.json':ctx.map,'inventory.json':ctx.frames&&ctx.scope,'baseline/style.json':ctx.style,
    'findings.json':ctx.advice,'baseline/operations.json':ctx.operations,'baseline/repeat.json':ctx.repeatRun,
    'verification.json':ctx.proof,'operations.json':ctx.afterRun}
  for(const [name,item] of Object.entries(records)){
    if(item)ensure(digest(await readJSON(join(ctx.work,name),32*1024*1024))===digest(JSON.parse(json(item))),'Stale '+name)
  }
  for(const round of ctx.rounds||[])if(round.name){
    const data=await readJSON(join(ctx.work,'rounds',round.name+'.json'))
    ensure(data.receipt===round.receipt&&data.source===ctx.tree.id&&data.better===round.better&&digest(data.reasons)===digest(round.reasons),'Stale round')
  }
}
async function captures(ctx){
  const images={},pairs=[]
  const read=async(run,record)=>{
    const img=record.images.find(i=>i.kind==='full')
    ensure(img&&/^images\/[a-z0-9-]+\.png$/.test(img.file),'Missing capture')
    const filename='images/'+img.sha+'.png'
    const bytes=await readBytes(join(run.out,img.file),80*1024*1024)
    ensure(img.sha===sha(bytes),'Screenshot no longer matches receipt')
    images[filename]=bytes
    return filename
  }
  for(const row of ctx.baseQA?.records||[]){
    const point=row.point
    const before=await read(ctx.baseQA,row)
    const after=ctx.item&&await read(ctx.item.run,ctx.item.run.records.find(r=>r.point.id===point.id))
    const frame=ctx.frames.find(f=>f.point.case===point.case&&f.point.size[0]===point.size[0]&&f.point.theme===point.theme)
    const diff=ctx.proof?.pixels.results.find(d=>d.point===point.id)
    pairs.push({id:'screen-'+(pairs.length+1),point,frame:frame?.point,before,after,diff})
  }
  for(const diff of ctx.proof?.pixels.results.filter(r=>r.state==='focus')||[]){
    const frame=ctx.frames.find(f=>f.point.case===diff.case&&f.point.size[0]===diff.size[0]&&f.point.theme===diff.theme)?.point
    for(const h of [diff.before,diff.after]){
      ensure(/^[a-f0-9]{64}$/.test(h),'Missing focus digest')
      const bytes=await readBytes(join(ctx.work,'focus',h+'.png'),80*1024*1024)
      ensure(sha(bytes)===h,'Altered focus image')
      images['images/'+h+'.png']=bytes
    }
    pairs.unshift({id:'focus-'+diff.point,point:{...frame,id:diff.point,input:'keyboard'},frame,diff,
      before:'images/'+diff.before+'.png',after:'images/'+diff.after+'.png'})
  }
  return {images,pairs}
}
function advice(ctx,pairs){
  if(!ctx.advice?.items.length)return '<p>本次沒有可列出的修正。請一併查看缺項及檢查範圍。</p>'
  return ctx.advice.items.map((item,i)=>{
    const matches=pairs.filter(p=>item.points.some(o=>[p.point.id,p.frame?.id].includes(o.point)))
    const used=ctx.item?.targets.some(t=>t.id===item.id)
    const samples=item.related||item.points
    const ratio=samples.find(p=>Number.isFinite(p.value?.ratio))
    const measured=ratio?'<p>實測文字對比 '+ratio.value.ratio.toFixed(2)+' 比 1，目標至少 '+escape(ratio.expected)+' 比 1。</p>':''
    const note=item.basis==='site-rule'?'原站設計規範':item.basis?'原站同類元件':'實測觀察，需確認設計依據'
    return '<article><div class="lead"><b>'+escape(item.rule)+' · '+escape(item.level)+'</b><span>'+(used?'已在副本調整':'保留原狀')+'</span></div>'+
      '<h3>'+(i+1)+'　'+masked(item.selector)+'</h3><p>'+masked(item.suggestion)+'</p>'+
      (item.file?'<p><code>'+masked(item.file)+' · '+masked(item.property)+'</code>　'+masked(item.actual)+' → <strong>'+masked(item.expected)+'</strong></p>':'')+
      measured+'<p>'+note+'。'+masked(item.risk)+' '+masked(item.retest)+'</p>'+
      '<div class="actions">'+(matches.length?'<a href="#'+matches[0].id+'">查看對照 · '+matches.length+' 組</a>':'')+
      '<a href="#operations">操作證據</a><a href="#decision">驗收結果</a></div>'+
      '<details><summary>逐筆量測與畫面</summary>'+list(item.points.map(o=>{
        const p=pairs.find(v=>v.point.id===o.point||v.frame?.id===o.point)
        const actual=typeof o.value==='object'?(Number.isFinite(o.value?.gap)?o.value.gap.toFixed(1)+' px':'詳見本機量測'):masked(o.value)
        return (p?'<a href="#'+p.id+'">'+masked(p.frame?.route)+' · '+label(p.point)+'</a>':'無對應畫面')+'　'+actual
      }))+'</details></article>'
  }).join('')
}
function screens(pairs){
  const picture=(path,name,p)=>'<figure><figcaption>'+name+'</figcaption><a href="'+path+'"><img src="'+path+
    '" loading="lazy" alt="'+name+' · '+masked(p.frame?.route)+' · '+label(p.point)+'"></a></figure>'
  return pairs.map((p,i)=>'<article id="'+p.id+'"><div class="lead"><b>'+String(i+1).padStart(2,'0')+'　'+masked(p.frame?.route)+'</b>'+
    '<span>'+label(p.point)+'</span></div><div class="pair">'+picture(p.before,'原站',p)+(p.after?picture(p.after,'候選副本',p):'')+'</div>'+
    '<p>'+(p.diff&&!p.diff.missing?'變更區 '+p.diff.inside+' 像素 · 保護區 '+p.diff.outside+' 像素':'未完成畫面比較')+
    '　<a href="#suggestions">回到建議</a></p></article>').join('')
}
function operations(ctx,pairs,valid){
  if(!valid||!ctx.operations)return '<p>沒有可驗證的操作結果。</p>'
  return '<p>分別比對兩次原站、候選及重開結果。指紋記錄操作效果、資料、事件與可見狀態，僅顯示前 12 碼。</p>'+
    '<details><summary>逐筆核對 · '+ctx.operations.total+' 項</summary><ol class="checks">'+ctx.operations.tests.map((row,i)=>{
      const p=pairs.find(p=>p.frame?.id===row.at),next=ctx.afterRun?.tests[i],repeat=ctx.repeatRun?.tests[i]
      const ok=row.proof&&digest(row)===digest(repeat||null)
      const label=!ok?'基準未確認':!next?'僅基準':digest(row)===digest(next)?'一致':'未通過'
      return '<li><b>'+methods[row.method]+' · '+masked(row.key)+'</b>　'+label+'　'+
        (p?'<a href="#'+p.id+'">'+masked(p.frame?.route)+' · '+p.point.size[0]+'px</a>':'')+
        ' <code>'+escape(row.proof?.slice(0,12)||'—')+' → '+escape(next?.proof?.slice(0,12)||'—')+'</code></li>'
    }).join('')+'</ol></details>'
}
function local(ctx,r,valid,pairs){
  const issues=[...new Set([...(r.missing||[]),...(ctx.proof?.blockers||[]),...(!valid?['缺少可核對的原始證據，請重新量測。']:[])])]
  const skipped=ctx.rounds?.filter(v=>!v.better)||[]
  return page(brief(ctx,r,valid)+'<nav aria-label="報告章節"><a href="#decision">驗收結果</a><a href="#suggestions">改善建議</a>'+
    '<a href="#operations">操作證據</a><a href="#screens">前後畫面</a></nav>'+
    '<section id="decision"><h2>01　驗收結果</h2><article><h3>'+
    (valid&&ctx.proof?.passed?'副本通過本次檢查':ctx.proof||issues.length?'有未通過或未確認的項目':'未進行副本驗收')+'</h3>'+
    '<p>比對原站的品牌、字體、結構及控制項。'+(valid&&ctx.proof?'未允許的樣式差異 '+ctx.proof.style.violations.length+' 項。':'')+
    '檢查範圍限本次列出的路由、狀態、資料及裝置。正式環境與未重播的行為仍需獨立確認。</p>'+
    (issues.length?list(issues.map(v=>masked(Object.hasOwn(tips,v)?tips[v]:v))):'')+
    (r.reason==='preview'?'<p>候選保存在站外。尚未套用，不需復原。</p>':'')+
    (r.recovery?'<p>復原紀錄位於工作目錄的 <code>'+masked(r.recovery)+'</code>。操作前先比對目前來源。</p>':'')+
    (skipped.length?'<h3>未採用的嘗試</h3>'+list(skipped.map(v=>masked(v.reason||v.reasons.join('、')))):'')+
    '</article></section><section id="suggestions"><h2>02　改善建議</h2>'+advice(ctx,pairs)+'</section>'+
    '<section id="operations"><h2>03　操作證據</h2><article>'+operations(ctx,pairs,valid)+'</article></section>'+
    '<section id="screens"><h2>04　前後畫面</h2>'+(pairs.length?screens(pairs):'<p>無可核對的畫面。</p>')+'</section>'+
    '<footer>本機私人報告 · 截圖可能含站內資料。只分享獨立的 anonymous 目錄。此報告記錄產生時的量測，來源變更後需重新驗證。</footer></main>')
}
export async function report(ctx,r){
  const styles=await readBytes(css)
  let valid=true,pairs=[],images={}
  try{
    await checkEvidence(ctx,{current:!['applied','partial','restore-unverified','restored'].includes(r.status)})
    ;({images,pairs}=await captures(ctx))
  }catch{
    valid=false
    r.missing=[...r.missing||[],'stale-evidence']
    r.acceptance={passed:false,blockers:['stale-evidence']}
    if(r.status==='unchanged')r.reason='unverified'
  }
  const summary=page(brief(ctx,r,valid)+'<article>匿名統計 · 只涵蓋當次檢查，不含網站內容、位置或原始證據。</article></main>')
  await writeNew(ctx.work,{'anonymous/report.css':styles,'anonymous/index.html':summary,'report/report.css':styles,
    ...Object.fromEntries(Object.entries(images).map(([k,v])=>['report/'+k,v])),'report/index.html':local(ctx,r,valid,pairs)})
  return {report:join(ctx.work,'report','index.html'),anonymous:join(ctx.work,'anonymous','index.html')}
}
