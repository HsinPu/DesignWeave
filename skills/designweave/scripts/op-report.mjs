import {join} from 'node:path'
import {readdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {digest,ensure,json,sha} from './spec-model.mjs'
import {readBytes,readJSON,writeNew,directory} from './spec-io.mjs'
import {fence,implementation} from './auto-source.mjs'
import {beforeValue} from './op-diagnose.mjs'

const css=fileURLToPath(new URL('../assets/op-report.css',import.meta.url))
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const masked=v=>escape(String(v??'')
  .replace(/(?:\bfile:\/\/|\b[A-Z]:[\\/]|\\\\[^\\\s]+\\|\/(?:home|Users|private|tmp|var\/folders)\/)[^"'<>\r\n]+/gi,'[本機路徑]')
  .replace(/[\w.!#$%&'*+/=?^_\x60{|}~-]+@[\w.-]+/g,'[信箱]')
  .replace(/\b(?:bearer\s+|(?:(?:access|refresh)[_-]?token|token|password|secret|(?:api[_-]?)?key)["']?\s*[=:]\s*)(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s,]+)/gi,'[已遮蔽]')
  .slice(0,240))
const titles={audit:'唯讀檢查','incomplete-scope':'仍有未確認的範圍',preview:'已製作隔離副本',review:'有待確認的建議',
  'no-fix-needed':'量測範圍內無需調整',unverified:'驗收資料不完整',rehearsed:'已驗證拋棄式副本',applied:'已套用並複驗',
  restored:'已復原並複驗',conflict:'保留現況，等待核對',pending:'復原尚待確認'}
const methods={open:'開啟',pointer:'滑鼠',keyboard:'鍵盤',touch:'觸控'}
const tips={'enhanced-size':'可沿用目前的外觀，檢查能否擴大標籤或按鈕的點擊區，再確認不會碰到相鄰操作。',
  'spacing-exception':'控制項偏小，需保留足夠的周圍空間，避免誤觸相鄰操作。',
  'target-spacing':'可點擊範圍和周圍間距不足，需一起檢查相鄰控制項。',
  'unknown-backdrop':'背景顏色無法可靠判定，請用實際畫面確認文字對比。',
  'embedded-content':'嵌入內容仍需另行檢查。','text-clipped':'文字可能遭到裁切，請確認重要內容是否仍可讀取。',
  'Missing trusted parse5 8.0.1 and TypeScript 6.0.3 host tools':'缺少可信的 parse5 8.0.1 和 TypeScript 6.0.3 工具',
  'stale-evidence':'驗收工具、副本或證據無法核對，請以同一版本重新執行',
  'contrast-not-improved':'原有文字對比下降或缺少逐點改善證據',
  'confirm-synthetic-data':'需確認具備隔離環境與合成資料','trusted-driver-required':'缺少站外瀏覽器工具',
  'separate-role-replay-required':'仍需分別驗證不同角色','incomplete-or-unstable-operations':'操作證據缺漏或兩次重播不一致',
  'project-checks-required':'需執行專案既有測試','behavior':'操作結果不同或缺失','style':'原站樣式有未授權變化',
  'inspect-custom-focus':'需用鍵盤畫面確認自訂焦點指示','keyboard-unreached':'鍵盤路徑尚未到達這個控制項',
  'focus-obscured':'鍵盤焦點被其他內容遮擋','baseline-qa':'原站仍有未確認的檢查或嚴重缺陷',
  'unstable-baseline':'兩次原站操作的證據不一致或不完整','lost-checks':'有項目失去原本通過的檢查',
  'protected-pixels':'保護範圍的畫面差異未通過','candidate-qa':'副本有阻擋問題或缺測','no-improvement':'未證明目標改善'}
const title=(r,valid)=>valid?titles[r.reason]||titles.unverified:titles.unverified
const page=(body,style='report.css')=>'<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\' file:; style-src \'self\' file:; base-uri \'none\'; form-action \'none\'">'+
  '<meta name="viewport" content="width=device-width,initial-scale=1"><title>網站優化驗收 · DesignWeave</title>'+
  '<link rel="stylesheet" href="'+style+'"></head><body>'+body+'</body></html>'
const list=values=>'<ul>'+values.map(v=>'<li>'+v+'</li>').join('')+'</ul>'
const metric=(value,text)=>'<div><strong>'+escape(value)+'</strong>'+text+'</div>'
const label=p=>escape(p.size.join(' × '))+' · '+(p.theme==='dark'?'瀏覽器偏好深色':'瀏覽器偏好淺色')+' · '+(p.input==='keyboard'?'鍵盤焦點':p.input==='touch'?'觸控':'一般')+
  (p.stage?.id==='before'?' · 檢查前':p.stage?.id==='after'?' · 檢查後':'')
const brief=(ctx,r,valid)=>{
  const status=title(r,valid),ops=valid&&ctx.proof?.behavior
  return '<header><div><span>DESIGNWEAVE　/　網站優化</span><h1>'+status+'</h1><p>'+
    (r.rehearsal&&!r.provisioned?'隔離演練，委託的原站未變更。':r.provisioned?'拋棄式測試站 · '+escape(r.status):r.status==='applied'?'原站已變更。':r.status==='restored'?'原站已回復。':
      ['pending','conflict'].includes(r.status)?'原站有待確認的變更。':'原站未寫入。')+'</p></div></header><main>'+
    '<div class="stats">'+metric(ctx.scope?.routes.length??'—','已盤點路由')+metric(r.findings??'—','改善建議')+
    metric(ops?(Math.max(0,ops.total-ops.missing.length-ops.changed.length))+' / '+ops.total:'—','副本操作一致')+
    metric(valid&&ctx.proof?ctx.proof.pixels.results.filter(x=>x.outside===0).length+' / '+ctx.proof.pixels.results.length:'—','保護區無差異')+'</div>'
}
// Re-validate the deliverable on disk, including extra files absent from the QA
// plan. Only descend through the original asset hierarchy; never follow a link.
async function checkCopy(ctx){
  const item=ctx.item
  if(!item)return
  ensure(/^round-[1-3]$/.test(item.name)&&item.path===join(ctx.qa,item.name,'site')&&item.view.assets.size,'Unexpected preview')
  const tree=new Map([['',new Set()]])
  for(const key of item.view.assets.keys()){
    const parts=key.split('/')
    let current=''
    for(const [i,name] of parts.entries()){
      ensure(name&&name!=='.'&&name!=='..'&&!/[\\:]/.test(name),'Invalid preview path')
      tree.get(current).add(name)
      current=current?current+'/'+name:name
      if(i<parts.length-1&&!tree.has(current))tree.set(current,new Set())
    }
  }
  for(const [relative,expected] of tree){
    const dir=await directory(join(item.path,relative))
    const entries=await readdir(dir,{withFileTypes:true})
    ensure(entries.length===expected.size,'Preview contents changed')
    for(const entry of entries){
      const key=relative?relative+'/'+entry.name:entry.name
      ensure(expected.has(entry.name)&&!entry.isSymbolicLink(),'Preview contents changed')
      if(tree.has(key))ensure(entry.isDirectory(),'Preview directory changed')
      else{
        ensure(entry.isFile(),'Preview file changed')
        const bytes=await readBytes(join(dir,entry.name),24*1024*1024)
        ensure(sha(bytes)===sha(item.view.assets.get(key)),'Preview bytes changed')
      }
    }
  }
}
export async function checkEvidence(ctx,{current=true}={}){
  if(ctx.runtime)ensure(ctx.runtime===await implementation(),'Automatic workflow changed')
  if(current&&ctx.tree)await fence(ctx)
  await checkCopy(ctx)
  const records={'request.json':ctx.request,'map.json':ctx.map,'inventory.json':ctx.frames&&ctx.scope,'baseline/style.json':ctx.style,
    'findings.json':ctx.advice,'baseline/operations.json':ctx.operations,'baseline/repeat.json':ctx.repeatRun,
    'verification.json':ctx.proof,'operations.json':ctx.afterRun,
    'project-original.json':ctx.precheck,'project-preview.json':ctx.proof?.project?.after}
  for(const [name,item] of Object.entries(records)){
    if(item)ensure(digest(await readJSON(join(ctx.work,name),32*1024*1024))===digest(JSON.parse(json(item))),'Stale '+name)
  }
  for(const round of ctx.rounds||[])if(round.name){
    const data=await readJSON(join(ctx.work,'rounds',round.name+'.json'))
    ensure(digest(data)===round.evidence,'Changed repair evidence')
    ensure(data.receipt===round.receipt&&data.source===ctx.tree.id&&data.better===round.better&&digest(data.reasons)===digest(round.reasons),'Stale round')
  }
  const images=new Set()
  for(const d of ctx.proof?.pixels?.results||[])if(d.state==='focus'){
    images.add(d.before)
    images.add(d.after)
  }
  for(const hash of images){
    ensure(/^[a-f0-9]{64}$/.test(hash),'Missing keyboard evidence')
    const buffer=await readBytes(join(ctx.work,'focus',hash+'.png'),80*1024*1024)
    ensure(sha(buffer)===hash,'Changed keyboard evidence')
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
    pairs.push({id:'screen-'+(pairs.length+1),point,frame:frame?.point,surface:frame?.surface,before,after,diff})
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
const shortNumber=n=>String(Number(n.toFixed(2)))
const dimensions=o=>{
  const value=Array.isArray(o.value)?o.value:o.value?.size
  return Array.isArray(value)&&value.length===2&&value.every(n=>Number.isFinite(n)&&n>=0)?
    value.map(shortNumber).join(' × ')+' px':null
}
export function sampleText(item,o){
  if(item.rule==='TAP-01'){
    const size=dimensions(o)
    if(size)return size
  }
  if(item.rule==='COL-01'&&Number.isFinite(o.value?.ratio))return o.value.ratio.toFixed(2)+' 比 1'
  if(Number.isFinite(o.value?.gap))return shortNumber(o.value.gap)+' px'
  if(Number.isFinite(o.value)&&['gap','min-height','min-width'].includes(item.property))
    return shortNumber(o.value)+' px'
  if(typeof o.value==='number'&&Number.isFinite(o.value))return masked(o.value)
  if(typeof o.value==='string'&&o.value.trim())return masked(o.value)
  return '數值未確認'
}
function hitArea(item){
  const measured=item.points.map(dimensions)
  const unique=[...new Set(measured.filter(Boolean))]
  if(!unique.length)return ''
  const sizes=unique.slice(0,3).join('、')+(unique.length>3?' 等 '+unique.length+' 種尺寸':'')
  const expected=[...new Set(item.points.map(p=>p.expected))]
  const suggested=item.why==='enhanced-size'&&item.level==='advice'&&expected.length===1&&
    Number.isFinite(expected[0])&&expected[0]>0
  return '<p class="measurement">實測點擊區　<strong>'+sizes+'</strong>（寬 × 高）。'+
    (measured.includes(null)?'部分測點的尺寸未確認。':'')+
    (suggested?'建議寬高各至少 '+shortNumber(expected[0])+' px，僅供改善參考。':'')+'</p>'
}
const headings={'COL-01':'文字對比','COL-02':'圖示與邊界對比','GAP-01':'相鄰控制項的間距',
  'TAP-01':'點擊範圍','LAY-01':'遮擋與裁切','TYP-01':'文字排版','COM-01':'元件一致性',
  'VIS-01':'畫面辨識','RWD-01':'窄版顯示','INT-01':'操作回饋','A11Y-01':'鍵盤操作與焦點',
  'TXT-01':'操作名稱','REG-01':'原站操作','REG-02':'保護區'}
export function controlHeading(ctx,item,matches){
  const title=Object.hasOwn(headings,item.rule)?headings[item.rule]:'檢查項目'
  // Only identify controls whose original name agrees in every matched frame.
  // A private label is plain text and must never be added to the anonymous page.
  const points=new Set(matches.map(p=>p.frame?.id))
  if(!points.size||points.has(undefined)||item.points?.some(o=>!matches.some(p=>matchesSample(p,o))))return title
  const key=item.selector?.replace(/^body:nth-child\(\d+\)/,'body')
  const names=new Set()
  for(const id of points){
    const frame=ctx.frames?.find(f=>f.point.id===id)
    const controls=frame?.controls?.filter(c=>c.key===key)
    if(controls?.length!==1)return title
    const {name,type}=controls[0]
    if(['password','file','hidden','email'].includes(type)||typeof name!=='string'||!name.trim()||name.length>36||
      !/^[\p{L}\p{M}\p{N} .·，、()（）_+-]+$/u.test(name)||
      /password|secret|token|bearer|api.?key|密碼|金鑰|權杖/i.test(name)||frame.controls.filter(c=>c.name===name).length!==1)return title
    names.add(name)
  }
  return names.size===1?'「'+masked([...names][0])+'」的'+title:title
}
function matchesSample(p,o){
  if(!o.point)return false
  if(p.point?.id===o.point)return true
  return p.frame?.id===o.point&&(p.diff?.state!=='focus'||p.diff.key===o.key)
}

export function measuredResult(ctx,item){
  if(item.rule==='TAP-01'&&!item.property)return hitArea(item)
  const target=ctx.item?.targets.find(t=>t.id===item.id)
  const samples=item.related||item.points
  const ratios=samples.filter(p=>Number.isFinite(p.value?.ratio)&&Number.isFinite(p.expected))
  if(ratios.length){
    const show=values=>Math.min(...values).toFixed(2)+' 比 1'
    const current=show(ratios.map(p=>p.value.ratio))
    const following=target?ratios.map(s=>{
      const point=ctx.item.run.records.find(r=>r.point.id===s.point)
      const results=point?.rows.filter(r=>r.rule===item.rule&&r.target===s.target&&r.expected===s.expected)
      if(!results?.length||!results.every(r=>r.status==='passed'&&Number.isFinite(r.actual)))return null
      return Math.min(...results.map(r=>r.actual))
    }):[]
    const after=following.length&&following.every(Number.isFinite)?' → <strong>'+show(following)+'</strong>':''
    const thresholds=[...new Set(ratios.map(p=>p.expected))]
    const goal=thresholds.length===1?'，目標至少 '+escape(thresholds[0])+' 比 1':''
    return '<p class="measurement">問題位置的最低文字對比　'+current+after+goal+'。</p>'
  }
  if(!target||!item.points.length||!['gap','min-width','min-height'].includes(item.property))return ''
  const prior=item.points.map(p=>p.value)
  const later=item.points.map(p=>{
    const frame=ctx.item.frames.find(f=>f.point.id===p.point)
    return frame?beforeValue(frame,target,p.key):null
  })
  const metric={gap:'最小按鈕淨距','min-width':'最小寬度','min-height':'最小高度'}[item.property]
  if(![...prior,...later].every(Number.isFinite))return ''
  return '<p class="measurement">實測'+metric+'　'+shortNumber(Math.min(...prior))+' px → <strong>'+shortNumber(Math.min(...later))+' px</strong>。</p>'
}
function advice(ctx,pairs){
  if(ctx.map?.routes?.length&&!ctx.frames)return '<p>仍需量測文字對比、按鈕淨距、窄版換行與鍵盤焦點。'+
    '先在隔離環境備妥可信瀏覽器工具和可重置的合成資料，再以同一需求重跑。'+
    '若樣式由多個檔案引用，要逐頁比對，才能決定適合修改的位置與數值。</p>'
  if(!ctx.advice?.items.length)return '<p>本次沒有可列出的修正。請一併查看缺項及檢查範圍。</p>'
  const adjusted=new Set(ctx.item?.targets.map(t=>t.id)||[])
  // Keep urgent findings first, then show adjustments ahead of optional advice.
  const priority=item=>item.level==='P0'?0:adjusted.has(item.id)?1:item.level==='advice'?3:2
  return [...ctx.advice.items].sort((a,b)=>priority(a)-priority(b)).map((item,i)=>{
    const matches=pairs.filter(p=>item.points.some(o=>matchesSample(p,o)))
    const used=adjusted.has(item.id)
    const measured=measuredResult(ctx,item)
    const evidence=[...new Set((item.evidence||[]).map(row=>row.source).filter(Boolean))]
    const origin=evidence.length?' · '+evidence.map(masked).join('、'):''
    const note=item.basis==='site-rule'?'原站設計規範':item.basis?'原站同類元件':'實測觀察'
    const changes=item.file?' '+item.property+' → '+item.expected:''
    const suggestion=changes&&item.suggestion.endsWith(changes)?item.suggestion.slice(0,-changes.length):item.suggestion
    return '<article><div class="lead"><b>'+escape(item.rule)+' · '+(item.level==='advice'?'建議':escape(item.level))+'</b><span>'+(used?'已在副本調整':'保留原狀')+'</span></div>'+
      '<h3>'+(i+1)+'　'+controlHeading(ctx,item,matches)+'</h3>'+
      '<p class="target">位置　<code>'+masked(item.selector)+'</code></p><p>'+masked(suggestion)+'</p>'+
      (item.why?'<p>原因　'+masked(Object.hasOwn(tips,item.why)?tips[item.why]:item.why)+'</p>':'')+
      (item.file?'<p><code>'+masked(item.file)+' · '+masked(item.property)+'</code> '+masked(item.actual)+' → <strong>'+masked(item.expected)+'</strong></p>':'')+
      measured+'<p>'+note+origin+'。'+masked(item.risk)+' '+masked(item.retest)+'</p>'+
      '<div class="actions">'+(matches.length?'<a href="#'+matches[0].id+'">'+(ctx.item?'查看對照':'查看原站')+' · '+matches.length+' 組</a>':'')+
      '<a href="#operations">操作證據</a><a href="#decision">驗收結果</a></div>'+
      '<details><summary>逐筆量測與畫面</summary>'+list(item.points.map(o=>{
        const p=matches.find(v=>matchesSample(v,o))
        const actual=sampleText(item,o)
        return (p?'<a href="#'+p.id+'">'+masked(p.frame?.route)+' · '+label(p.point)+'</a>':'無對應畫面')+'　'+actual
      }))+'</details></article>'
  }).join('')
}
function paint(surface){
  if(!surface)return ''
  const mode=surface.body.mode||surface.html.mode||surface.body.scheme.replace(/^only /,'')
  const caption=mode==='dark'?'網站宣告深色':mode==='light'?'網站宣告淺色':''
  return '<p>'+[caption,'body 文字 '+masked(surface.body.ink),'body 背景 '+masked(surface.body.background)]
    .filter(Boolean).join(' · ')+'</p>'
}
function screens(pairs){
  const picture=(path,name,p)=>'<figure><figcaption>'+name+'</figcaption><a href="'+path+'"><img src="'+path+
    '" loading="lazy" alt="'+name+' · '+masked(p.frame?.route)+' · '+label(p.point)+'"></a></figure>'
  return pairs.map((p,i)=>'<article id="'+p.id+'"><div class="lead"><b>'+String(i+1).padStart(2,'0')+'　'+masked(p.frame?.route)+'</b>'+
    '<span>'+label(p.point)+'</span></div>'+paint(p.surface)+'<div class="pair">'+picture(p.before,'原站',p)+(p.after?picture(p.after,'候選副本',p):'')+'</div>'+
    '<p>'+(p.diff&&!p.diff.missing?'變更區 '+p.diff.inside+' 像素 · 保護區 '+p.diff.outside+' 像素':'未完成畫面比較')+
    '　<a href="#suggestions">回到建議</a></p></article>').join('')
}
function operations(ctx,pairs,valid){
  if(!valid||!ctx.operations)return '<p>沒有可驗證的操作結果。</p>'
  const same=ctx.operations.tests.filter((r,i)=>r.proof&&digest(r)===digest(ctx.repeatRun?.tests[i]||null)).length
  return '<p>兩次原站操作一致 '+same+' / '+ctx.operations.total+' 項。'+
    (ctx.operations.tests.some(r=>r.nativePicker)?'原生選單以模擬輸入選擇選項，未測作業系統的選擇器。':'')+
    (ctx.afterRun?'另比對候選結果。':'尚無副本操作證據。')+'指紋記錄操作效果、資料、事件與可見狀態，僅顯示前 12 碼。</p>'+
    '<details><summary>逐筆核對 · '+ctx.operations.total+' 項</summary><ol class="checks">'+ctx.operations.tests.map((row,i)=>{
      const p=pairs.find(p=>p.frame?.id===row.at&&(p.diff?.state!=='focus'||row.method==='keyboard'&&p.diff.key===row.key))
      const next=ctx.afterRun?.tests[i],repeat=ctx.repeatRun?.tests[i]
      const ok=row.proof&&digest(row)===digest(repeat||null)
      const label=!ok?'基準未確認':!next?'僅基準':digest(row)===digest(next)?'一致':'未通過'
      const missing=row.missing||repeat?.missing||next?.missing
      return '<li><b>'+methods[row.method]+(row.branch==='confirm'?' · 確認':row.branch==='cancel'?' · 取消':row.branch==='escape'?' · Esc 關閉':row.branch==='reset'?' · 選取後還原':'')+' · '+masked(row.key)+(row.nativePicker?' · 模擬選項輸入':'')+'</b>　'+label+'　'+
        (p?'<a href="#'+p.id+'">'+masked(p.frame?.route)+' · '+p.point.size[0]+'px</a>':'')+
        (missing?'　'+masked(missing):'')+
        ' <code>'+escape(row.proof?.slice(0,12)||'—')+' → '+escape(next?.proof?.slice(0,12)||'—')+'</code></li>'
    }).join('')+'</ol></details>'
}
// Static dependency names are useful even when no browser run was safe.
// Keep all names in the checked private report, with no links into the site.
function sourceCoverage(ctx){
  if(!ctx.map?.routes?.length)return '<p>尚未取得可重播的瀏覽器測點。</p>'
  const entries=[...new Set(ctx.map.routes.map(row=>row.path))]
  const shared=ctx.map.files.filter(f=>/\.css$/i.test(f.file)&&f.consumers?.length>1)
  const take=items=>items.slice(0,24).map(masked).join('、')+(items.length>24?' 等 '+items.length+' 筆':'')
  const rows=shared.slice(0,24).map(f=>'<code>'+masked(f.file)+'</code>　'+take(f.consumers))
  return '<details class="coverage" open><summary>僅盤點來源　'+entries.length+' 個路由和錨點</summary>'+
    '<p>'+take(entries)+'</p>'+(rows.length?'<p>共用樣式及其相依檔案</p>'+list(rows):'')+
    '<p>這份清單來自原始碼。完整對應見工作目錄的 <code>map.json</code>。尚未確認瀏覽器實際載入的版本與操作結果。</p></details>'
}
function routeCoverage(ctx,pairs){
  const points=ctx.scope?.points
  if(!points?.length)return sourceCoverage(ctx)
  const widths=[...new Set(points.map(p=>p.size[0]))].sort((a,b)=>a-b)
  const modes=[...new Set(points.map(p=>p.theme==='dark'?'深色':'淺色'))]
  const routes=[...new Set(points.map(p=>p.route))]
  const pages=new Set(routes.map(s=>s.split('#')[0]))
  const tests=ctx.operations?.tests||[]
  const summary=pages.size+' 頁 · '+routes.length+' 個路由和錨點 · '+widths.length+' 種寬度'
  const rows=routes.map(route=>{
    const ids=new Set(points.filter(p=>p.route===route).map(p=>p.id))
    const local=tests.filter(t=>ids.has(t.at))
    const methodsUsed=Object.keys(methods).filter(k=>local.some(t=>t.method===k&&t.proof))
    const branches=[...new Set(local.filter(t=>t.proof&&t.branch).map(t=>t.branch))]
    const screen=pairs.find(p=>ids.has(p.frame?.id)&&!p.diff?.state)
    const name=screen?'<a href="#'+screen.id+'">'+masked(route)+'</a>':masked(route)
    const labels=[...methodsUsed.map(k=>methods[k]),...branches.map(k=>k==='confirm'?'確認':k==='escape'?'Esc 關閉':k==='reset'?'選取後還原':'取消')]
    const counts=local.length?local.filter(t=>t.proof).length+' / '+local.length+' 項取得原站紀錄':'尚無操作紀錄'
    return name+'　'+counts+(labels.length?' · '+labels.join('、'):'')
  })
  return '<details class="coverage"><summary>檢查範圍　'+summary+'</summary>'+
    '<p>視窗寬度 '+widths.join('、')+' px。瀏覽器偏好'+modes.join('、')+'。偏好設定不代表網站有該主題。</p>'+
    '<p>下列為原站有紀錄的操作類型。每次重播是否一致，請見<a href="#operations">操作證據</a>。</p>'+list(rows)+'</details>'
}
function local(ctx,r,valid,pairs){
  const issues=[...new Set([...(r.missing||[]),...(ctx.proof?.blockers||[]),...(!valid?['缺少可核對的原始證據，請重新量測。']:[])])]
  const skipped=ctx.rounds?.filter(v=>!v.better)||[]
  const adjusted=valid&&ctx.item?new Set(ctx.item.targets.map(t=>t.id)):null
  const changed=adjusted&&ctx.advice?.items.filter(v=>adjusted.has(v.id)).length
  const retained=changed?ctx.advice.items.length-changed:0
  return page(brief(ctx,r,valid)+'<nav aria-label="報告章節"><a href="#decision">驗收結果</a><a href="#suggestions">改善建議</a>'+
    '<a href="#operations">操作證據</a><a href="#screens">前後畫面</a></nav>'+
    '<section id="decision"><h2>01　驗收結果</h2><article><h3>'+
    (valid&&ctx.proof?.passed?'副本通過本次檢查':ctx.proof||issues.length?'有未通過或未確認的項目':'未進行副本驗收')+'</h3>'+
    '<p>'+(valid&&ctx.frames?'比對原站的品牌、字體、結構及控制項。':'尚未完成可核對的畫面與操作檢查。')+(valid&&ctx.proof?'未允許的樣式差異 '+ctx.proof.style.violations.length+' 項。':'')+
    '檢查範圍限本次列出的路由、狀態、資料及裝置。正式環境與未重播的行為仍需獨立確認。</p>'+
    (issues.length?list(issues.map(v=>masked(Object.hasOwn(tips,v)?tips[v]:v))):'')+
    (changed?'<p>副本已調整 '+changed+' 項'+(retained?'，另有 '+retained+' 項保留原狀':'')+
      '。<a href="#suggestions">查看調整依據</a></p>':'')+
    (valid?routeCoverage(ctx,pairs):'')+
    (valid&&r.project?'<p>專案既有檢查　原始副本 '+(r.project.original?'通過':'未確認')+
      ' · 優化副本 '+(r.project.preview?'通過':'未確認')+'</p>':'')+
    (valid&&ctx.proof?.focusDefects?.length?'<p>原站焦點未顯示 · '+ctx.proof.focusDefects.length+
      ' 個測點。鍵盤進入前後的原站畫面完全相同。副本恢復既有焦點樣式，詳見鍵盤焦點對照。原始 QA 紀錄保留未確認狀態。</p>':'')+
    (r.reason==='preview'?'<p>候選保存在站外。尚未套用，不需復原。</p>':'')+
    (r.recovery?'<p>復原紀錄位於工作目錄的 <code>'+masked(r.recovery)+'</code>。操作前先比對目前來源。</p>':'')+
    (skipped.length?'<h3>未採用的嘗試</h3>'+list(skipped.map(v=>masked(v.reason||v.reasons.map(k=>Object.hasOwn(tips,k)?tips[k]:k).join('、')))):'')+
    '</article></section><section id="suggestions"><h2>02　改善建議</h2>'+(valid?advice(ctx,pairs):'<p>證據失效，不顯示原有改善數值。</p>')+'</section>'+
    '<section id="operations"><h2>03　操作證據</h2><article>'+operations(ctx,pairs,valid)+'</article></section>'+
    '<section id="screens"><h2>04　前後畫面</h2>'+(pairs.length?'<p>'+(ctx.item?'可並排或上下比對原站與副本。':'這次只記錄原站畫面。')+'「檢查前」和「檢查後」指同一路由的量測時點。實際互動結果請看<a href="#operations">操作證據</a>。</p>'+screens(pairs):'<p>無可核對的畫面。</p>')+'</section>'+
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
