// Offline documents for eight kinds of decisions. The tables, downloads and walkthrough
// controls use the same validated records. They never update project or evidence data.
import {esc,anchor,empty,facts,list} from './spec-view.mjs'
import {formats,primary,combinations} from './spec-writing-model.mjs'
import {record,exampleOf} from './spec-contract.mjs'

const no=i=>String(i+1).padStart(2,'0')
const h=esc
const code=v=>'<code>'+h(v)+'</code>'
const refs=v=>`<span class="wr-refs">${v.refs.map(id=>anchor('acceptance',id)).join(' ')}</span>`
const bg=(title,body)=>`<section class="wr-box"><h3>${title}</h3>${body}</section>`
const compact=(v,at)=>`<b>${h(v)}</b><small>${h(at)}</small>`
const pack=v=>JSON.stringify(v,null,2)+'\n'
const table=(caption,cols,rows,style='')=>`<table class="wr-table ${style}"><caption>${caption}</caption>
  <thead><tr>${cols.map(c=>`<th scope="col">${h(c)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((cells,i)=>`<tr data-index="${i}">${cells.map((cell,j)=>j===0?
    `<th scope="row" data-key="${h(cols[j])}">${cell}</th>`:`<td data-key="${h(cols[j])}">${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`
const inspect=(text,i,selected=false)=>`<button type="button" data-inspect="${i}" aria-pressed="${selected}">${h(text)}</button>`
const offscreen=(key,value)=>`<script type="application/json" data-${key}>${JSON.stringify(value).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')}</script>`
const payload=(file,label,value)=>`<button type="button" data-file="${file}" class="no-print">下載 ${label}</button>${offscreen('attachment',value)}`

export function feature(d){
  const escapeCell=v=>v.replaceAll('\\','\\\\').replaceAll('|','\\|')
  const data=[d.columns,...d.examples.map(r=>r.values)].map(row=>'      | '+row.map(escapeCell).join(' | ')+' |')
  return ['Feature: '+d.title,'','  Scenario Outline: '+d.title,'    Given '+d.given,'    When '+d.when,'    Then '+d.then,
    '','    Examples:',...data,''].join('\n')
}

export function messageSpec(s,d){
  const message={name:d.name,title:d.title,description:d.intent,contentType:'application/json',
    correlationId:{location:'$message.payload#/'+d.correlation},payload:record(d.fields),
    examples:[{payload:exampleOf(d.fields)}]}
  return {asyncapi:'3.1.0',info:{title:s.title,version:s.version},
    channels:{stream:{address:d.channel,messages:{[d.name]:message}}},
    operations:{[d.action+d.name]:{action:d.action,channel:{$ref:'#/channels/stream'},
      messages:[{$ref:'#/channels/stream/messages/'+d.name}],description:d.retry}}}
}
export function recordSchema(d){
  return {$schema:'https://json-schema.org/draft/2020-12/schema',title:d.title,description:d.intent,
    ...record(d.fields),examples:[exampleOf(d.fields)]}
}

// The optional text export contains the author's choice, not the reader's comparison selection.
export function decision(d){
  return ['# '+d.title,d.intent,'## 決策依據',...d.drivers.map(s=>'- '+s),'## 比較方案',
    ...d.options.map(o=>'### '+o.name+(o.id===d.choice?'（採用）':'')+'\n\n'+o.pro+'\n\n'+o.con+'\n\n'+o.refs.join(' · ')),
    '## 採用結果',d.consequences,'## 重新評估條件',d.revisit,''].join('\n\n')
}

function rules(s,d){
  const combos=combinations(d)
  const inputs=d.columns.map((name,i)=>`<label><input type="checkbox" data-bit="${i}" checked>${h(name)}</label>`).join('')
  const rows=d.rules.map(r=>[code(r.id),...r.pattern.split('').map(c=>c==='*'?'＊':c==='1'?'<b>是</b>':'否'),
    `<strong>${h(r.outcome)}</strong>${refs(r)}`,h(r.explanation)])
  return `<div class="wr-probe no-print"><div><h3>試算條件</h3><div class="wr-bits">${inputs}</div></div>
    <output aria-live="polite"></output></div>
    ${table('唯一命中　/　'+combos.length+' 組輸入，＊ 表示不影響判定',['規則',...d.columns,'結果','判斷依據'],rows,'wr-conditions')}
    ${offscreen('lookup',combos.map(c=>d.rules.findIndex(r=>r.id===c.id)))}
    <div class="row"><span class="muted">每組輸入恰好對應一列。這項檢查不驗證服務的實際行為。</span>
    ${payload(s.id+'-'+d.id+'-combinations.json','全部組合',{columns:d.columns,rules:d.rules,combinations:combos})}</div>`
}

function examples(s,d){
  const rows=d.examples.map((r,i)=>[inspect(no(i),i,!i),...r.values.map(code),refs(r)])
  return `<div class="wr-pair"><section><h3>情境大綱</h3>${facts([['Given',d.given],['When',d.when],['Then',d.then]])}</section>
    <section class="wr-example no-print" aria-live="polite"><h3>代入第 <span data-number>01</span> 組</h3>
      ${facts([['前提',''],['操作',''],['預期','']])}</section></div>
    ${table('Examples　/　選擇編號代入上方情境',['編號',...d.columns,'驗收'],rows,'wr-examples')}
    <div class="row"><span class="muted">檔案包含情境與參數。實際測試需在產品專案提供對應的步驟實作。</span>
    ${payload(s.id+'-'+d.id+'.feature','.feature',feature(d))}</div>${offscreen('outline',{keys:d.columns,values:d.examples.map(r=>r.values)})}`
}

function adr(s,d){
  return `<div class="wr-choice"><strong>建議採用　${h(d.options.find(o=>o.id===d.choice).name)}</strong>
    ${payload(s.id+'-'+d.id+'-decision.md','決策紀錄',decision(d))}</div>
    <div class="wr-drivers"><b>決策依據</b>${list(d.drivers,'依據')}</div>
    <div class="wr-options">${d.options.map((o,i)=>`<section class="wr-box" data-choice="${o.id===d.choice}">
      <div class="row"><span class="num">OPTION / ${no(i)}</span><span class="pill">${o.id===d.choice?'採用方案':'備選'}</span></div>
      <h3>${h(o.name)}</h3><p><b>優點</b>　${h(o.pro)}</p><p><b>代價</b>　${h(o.con)}</p>${refs(o)}</section>`).join('')}</div>
    <div class="wr-pair">${bg('採用後的影響','<p>'+h(d.consequences)+'</p>')}${bg('何時重新評估','<p>'+h(d.revisit)+'</p>')}</div>`
}

function schemaRows(d){
  function flat(items,prefix=''){
    return items.flatMap(f=>{
      const name=prefix+f.name
      return [{...f,name},...flat(f.fields||[],name+(f.type==='array'?'[].':'.'))]
    })
  }
  return flat(d.fields).map(f=>{
    const rule=[f.min===undefined?'':'≥ '+f.min,f.max===undefined?'':'≤ '+f.max,
      f.options?f.options.map(v=>JSON.stringify(v)).join(' / '):''].filter(Boolean).join(' · ')
    return [code(f.name),code(f.type)+(f.nullable?' | null':'')+'<small>'+(f.required?'必要':'選填')+'</small>',
      h(f.rule)+(rule?'<small>'+h(rule)+'</small>':'')]
  })
}
function event(s,d){
  const spec=messageSpec(s,d)
  const rows=d.deliveries.map((e,i)=>[inspect(e.eventId,i,!i),String(e.revision),h(e.result),h(e.reason),refs(e)])
  return `<div class="wr-choice"><span class="inline"><b>${d.action==='receive'?'接收':'送出'}</b>${code(d.channel)} → ${code(d.name)}</span>
      ${payload(s.id+'-'+d.id+'-asyncapi.json','AsyncAPI 3.1',spec)}</div>
    <div class="wr-wire">${table('訊息欄位　/　關聯鍵 '+h(d.correlation),['欄位','型別','判定規則'],schemaRows(d),'wr-schema')}
      <div class="wr-dark"><h3>訊息範例</h3><pre>${h(pack(exampleOf(d.fields)))}</pre><h3>重送策略</h3><p>${h(d.retry)}</p></div></div>
    <div class="wr-choice no-print"><output aria-live="polite"></output><button type="button" data-advance>下一次投遞 →</button></div>
    ${table('投遞時序　/　依實際收到的順序排列',['事件','版次','處理','原因','驗收'],rows,'wr-delivery')}`
}
function recordGuide(s,d){
  const schema=recordSchema(d),sample=pack(exampleOf(d.fields))
  return `<div class="wr-choice"><span>${h(d.source)} → ${code(d.destination)}</span>
    ${payload(s.id+'-'+d.id+'-schema.json','JSON Schema',schema)}</div>
    <div class="wr-wire">${table('欄位字典',['名稱','型別','限制'],schemaRows(d),'wr-schema')}
    <div class="wr-dark"><h3>單筆範例</h3><pre class="wr-paper">${h(sample)}</pre>
     <div class="no-print"><textarea maxlength="8000" aria-label="輸入要對照結構的 JSON" spellcheck="false" rows="8">${h(sample)}</textarea>
       <div class="actions"><button type="button" data-check-record>檢查結構</button><button type="button" data-restore-record>還原範例</button></div>
       <output role="status"></output></div></div></div>
    ${table('來源與轉換　/　下列業務條件需另外核對',['欄位','來源','轉換','異常處理','驗收'],d.mappings.map(m=>[code(m.name),h(m.origin),h(m.transform),h(m.invalid),refs(m)]),'wr-source')}
    ${bg('保留原則','<p>'+h(d.retention)+'</p>')}`
}

function playbook(s,d){
  const field=(name,value)=>`<label>${name}<input type="number" min="0" max="1000000000" step="1" required value="${value}"></label>`
  return `<div class="wr-budget">
    <div><span class="num">SLO / ${d.target}%</span><h3>${h(d.signal)}</h3><p>${h(d.window)}</p><b>負責　${h(d.owner)}</b></div>
    <div class="wr-box"><div class="row"><h3>試算錯誤預算</h3><span class="pill">假設樣本</span></div>
     <div class="wr-pair no-print">${field('合格總數',d.total)}${field('未達標數',d.bad)}</div>
     <div class="row no-print"><button type="button" data-restore-budget>還原樣本</button><output role="status" data-target="${d.target}"></output></div>
     <p class="wr-paper">合格 ${d.total} 筆，未達標 ${d.bad} 筆。每期容許筆數向下取整。</p></div></div>
    ${table('現場處置　/　依序排查，遇到停止條件就暫停本步操作',['步驟','核對證據','處置','停止條件','驗收'],
      d.steps.map((r,i)=>[compact(r.check,'STEP '+no(i)),h(r.evidence),h(r.act),h(r.stop),refs(r)]),'wr-run')}
    <div class="wr-pair">${bg('何時升級','<p>'+h(d.escalation)+'</p>')}${bg('恢復判定','<p>'+h(d.resolve)+'</p>')}</div>`
}
function release(s,d){
  return `<div class="wr-choice"><strong>分組　${h(d.unit)}</strong><span>${d.stages.length} 個階段 · 計畫值</span></div>
    <div class="wr-stages no-print">${d.stages.map((r,i)=>inspect(r.share+'%　'+r.name,i,!i)).join('')}</div>
    <div class="wr-pair no-print" aria-live="polite">${bg('推進前核對','<div data-gate></div>')}${bg('暫停與復原','<div data-revert></div>')}</div>
    ${table('分批計畫　/　各階段須獨立核對',['覆蓋率','負責與異動','推進門檻','停止原因','復原程序','驗收'],
      d.stages.map(r=>[compact(r.share+'%',r.name),compact(r.owner,r.change),h(r.gate),h(r.stop),h(r.rollback),refs(r)]),'wr-plan')}
    ${facts([['維持條件',d.invariant],['回退界線',d.rollbackLimit]])}`
}
const percent=(n,total)=>total?((100*n)/total).toFixed(2)+'%':'無樣本'
function funnel(s,d){
  const total=d.events[0].count
  const bars=d.events.map((v,i)=>{
    const base=i?d.events[i-1].count:total
    return `<li><b>${h(v.name)}</b><div class="wr-track"><svg aria-hidden="true" viewBox="0 0 100 10" preserveAspectRatio="none"><rect width="${total?v.count/total*100:0}" height="10"/></svg></div>
      <span>${v.count}</span><b>${percent(v.count,total)}</b><span>${i?percent(v.count,base):'起點'}</span></li>`
  }).join('')
  return `<div class="wr-scope"><section><h3>示範樣本　/　依序完成</h3>
     <div class="wr-track-head"><b>事件</b><span></span><span>筆數</span><span>占起點</span><span>占前步</span></div>
     <ol class="wr-bars">${bars}</ol></section>
     <div class="wr-box">${facts([['計算單位',d.unit],['觀察窗',d.window],['排除',d.exclude]])}</div></div>
    ${table('事件採集規格　/　不會傳送分析資料',['事件名','觸發條件','允許欄位','去重方式','驗收'],
      d.events.map(r=>[code(r.name),h(r.trigger),code(r.properties),h(r.dedupe),refs(r)]),'wr-events')}
    <div class="wr-pair">${bg('資料最小化','<p>'+h(d.privacy)+'</p>')}${bg('同步核對','<p>'+h(d.guardrail)+'</p>')}</div>`
}

const views={rules,examples,adr,event,record:recordGuide,playbook,release,funnel}
export function documents(s){
  const front=primary(s.layout)
  const docs=(s.writing||[]).slice().sort((a,b)=>Number(b.type===front)-Number(a.type===front))
  const prompt=front&&!docs.some(d=>d.type===front)?
    empty(formats[front][1]+'。可用 spec.mjs pattern '+s.layout+' 查看寫法與所需欄位'):''
  return prompt+docs.map(d=>{
    const info=formats[d.type]
    return `<section id="doc:${d.id}" class="panel written wr-${d.type}" data-writing="${d.type}">
      <div class="row"><div class="inline"><span class="num">${d.id}　/　${info[1]}</span><h2>${h(d.title)}</h2></div></div>
      <p>${h(d.intent)}</p>${views[d.type](s,d)}
      <div class="wr-end"><b>對應驗收</b>${refs(d)}<a href="requirements.html">需求總表 ↗</a></div>
    </section>`
  }).join('')
}

// Keep the on-page record checker to the schema subset emitted by this authoring format.
export function writingBrowser(){
  const read=node=>JSON.parse(node.textContent)
  function mismatch(schema,value,at='$'){
    if(value===null&&Array.isArray(schema.type))return ''
    const type=Array.isArray(schema.type)?schema.type[0]:schema.type
    if(type==='object'){
      if(!value||typeof value!=='object'||Array.isArray(value))return at+' 應是物件'
      for(const name of schema.required)if(!Object.hasOwn(value,name))return at+' 缺少 '+name
      for(const [k,v] of Object.entries(value)){
        if(!Object.hasOwn(schema.properties,k))return at+' 多出 '+k
        const nested=mismatch(schema.properties[k],v,at+'.'+k)
        if(nested)return nested
      }
      return ''
    }
    if(type==='array'){
      if(!Array.isArray(value))return at+' 應是清單'
      for(const [i,v] of value.entries()){
        const nested=mismatch(schema.items,v,at+'['+i+']')
        if(nested)return nested
      }
      return ''
    }
    if(type==='integer'?!Number.isSafeInteger(value):type==='number'?!Number.isFinite(value):typeof value!==type)return at+' 應為 '+type
    if(schema.enum&&!schema.enum.includes(value))return at+' 不在允許清單內'
    if(value<schema.minimum||value>schema.maximum)return at+' 超出數值限制'
    return ''
  }
  for(const area of document.querySelectorAll('[data-writing]')){
    const one=key=>area.querySelector(key)
    const many=key=>[...area.querySelectorAll(key)]
    const type=area.dataset.writing
    const button=one('[data-file]')
    const file=button&&read(one('[data-attachment]'))
    if(button)button.onclick=()=>{
      const content=typeof file==='string'?file:JSON.stringify(file,null,2)+'\n'
      const link=document.createElement('a')
      link.download=button.dataset.file
      link.href=URL.createObjectURL(new Blob([content],{type:typeof file==='string'?'text/plain;charset=utf-8':'application/json'}))
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),2000)
    }
    if(type==='record'){
      const input=one('textarea'),message=one('output')
      const check=()=>{
        try{message.textContent=mismatch(file,JSON.parse(input.value))||'結構相符，仍須核對轉換及業務條件。'}
        catch{message.textContent='無法讀取 JSON，請核對引號與逗號。'}
      }
      input.oninput=()=>{message.textContent='內容已修改，尚未檢查。'}
      one('[data-check-record]').onclick=check
      one('[data-restore-record]').onclick=()=>{input.value=input.defaultValue;check()}
      check()
    }
    if(type==='playbook'){
      const [all,bad]=many('input')
      const result=one('output')
      const ppm=Math.round(Number(result.dataset.target)*10000)
      const check=()=>{
        const n=all.valueAsNumber,k=bad.valueAsNumber
        if(!all.validity.valid||!bad.validity.valid||!Number.isSafeInteger(n)||!Number.isSafeInteger(k)||k>n){
          result.textContent='請輸入非負整數。未達標數不可超過總數。'
          return
        }
        if(n===0){result.textContent='無樣本，不計算達成率與預算。';return}
        const limit=Math.floor(n*(1000000-ppm)/1000000)
        const remaining=limit-k
        result.textContent='達成 '+((n-k)*100/n).toFixed(3)+'%　容許 '+limit+' 筆　'+(remaining<0?'超出 '+(-remaining):'剩餘 '+remaining)+' 筆'
      }
      all.oninput=bad.oninput=check
      one('[data-restore-budget]').onclick=()=>{all.value=all.defaultValue;bad.value=bad.defaultValue;check()}
      check()
    }
    if(type==='rules'){
      const controls=many('[data-bit]'),mapping=read(one('[data-lookup]'))
      const buttons=many('tbody tr')
      const apply=()=>{
        const input=controls.map(c=>c.checked?'1':'0').join('')
        const row=buttons[mapping[parseInt(input,2)]]
        for(const tr of buttons)tr.dataset.hit=String(tr===row)
        one('output').textContent=row.cells[0].textContent+'　'+row.cells[controls.length+1].querySelector('strong').textContent
      }
      for(const input of controls)input.onchange=apply
      apply()
    }
    const tabs=many('[data-inspect]')
    if(!tabs.length)continue
    const rows=many(type==='event'?'.wr-delivery tbody tr':'tbody tr')
    let current=0
    function inspect(i){
      current=i
      for(const [j,button] of tabs.entries())button.setAttribute('aria-pressed',String(i===j))
      for(const [j,row] of rows.entries())row.dataset.hit=String(i===j)
      const values=[...rows[i].cells].map(c=>c.textContent)
      if(type==='examples'){
        const {keys,values:examples}=read(one('[data-outline]'))
        const inputs=many('.wr-pair section:first-child dd')
        one('[data-number]').textContent=values[0]
        many('.wr-example dd').forEach((dd,j)=>{
          dd.textContent=inputs[j].textContent.replace(/<([A-Za-z]\w*)>/g,(_,key)=>examples[i][keys.indexOf(key)])
        })
      }
      if(type==='event'){
        one('output').textContent='第 '+(i+1)+' 次 · '+values[0]+'　'+values[2]+'　'+values[3]
        one('[data-advance]').textContent=i===tabs.length-1?'回第一筆 ↺':'下一次投遞 →'
      }
      if(type==='release'){
        one('[data-gate]').textContent=values[2]
        one('[data-revert]').textContent=values[3]+'　'+values[4]
      }
    }
    for(const [i,tab] of tabs.entries())tab.onclick=()=>{
      inspect(i)
      const preview=one('.wr-example,.wr-choice output,[data-gate]')
      if(preview&&preview.getBoundingClientRect().top<0)preview.scrollIntoView({block:'center'})
    }
    if(one('[data-advance]'))one('[data-advance]').onclick=()=>inspect((current+1)%tabs.length)
    inspect(0)
  }
}
