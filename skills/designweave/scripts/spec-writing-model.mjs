// A writing format can be combined with any layout. There is no authored "test passed" field.
import {checkField,ensure,fields,text} from './spec-detail.mjs'
export const formats={
  rules:['SP-09','決策表','列舉輸入組合，核對唯一判定','條件 優惠 互斥 DMN rules decision table'],
  examples:['SP-10','情境大綱','用可替換的資料列核對邊界','情境 行為 規則 邊界 BDD Gherkin Cucumber examples'],
  adr:['SP-11','架構決策','比較選項、採用成本與重議條件','決議 架構 取捨 ADR MADR tradeoff decision record'],
  event:['SP-12','事件契約','追蹤訊息格式、亂序與重送','事件 訂閱 訊息 影片 剪輯 AsyncAPI webhook queue event'],
  record:['SP-13','資料字典','查欄位來源、空值與清洗規則','資料 血緣 映射 型別 合約 data dictionary JSON Schema'],
  playbook:['SP-14','維運手冊','循線排查故障，計算剩餘錯誤預算','維運 事件處理 故障 值班 runbook SLO SRE playbook'],
  release:['SP-15','上線計畫','分批切換、停損與復原路徑','上線 遷移 灰度 回退 回滾 rollout release migration rollback'],
  funnel:['SP-16','衡量計畫','檢查事件、分母、流失與排除條件','分析 追蹤 產品 漏斗 指標 funnel KPI analytics measurement']
}
export const primary=layout=>Object.keys(formats).find(key=>formats[key][0]===layout)
export const formatLayouts=Object.fromEntries(Object.values(formats).map(([id,...info])=>[id,info]))
const structure={
  rules:'columns rules',examples:'columns given when then examples',adr:'drivers choice options consequences revisit',
  event:'channel name action correlation fields deliveries retry',record:'source destination retention fields mappings',
  playbook:'owner signal window target total bad steps escalation resolve',
  release:'unit invariant rollbackLimit stages',funnel:'unit window exclude privacy events guardrail'
}
const single=(value,at,max=200)=>{
  text(value,at,max)
  ensure(!/[\r\n\t\u2028\u2029]/.test(value),at+' must fit one line')
}
function list(arr,at,min=1,max=32){
  ensure(Array.isArray(arr)&&arr.length>=min&&arr.length<=max,at+' requires '+min+'–'+max+' items')
  return arr
}
const distinct=(items,at)=>ensure(new Set(items).size===items.length,at+' contains duplicates')
const token=(v,at)=>ensure(typeof v==='string'&&/^[A-Za-z][a-zA-Z0-9_]{0,63}$/.test(v),at+' invalid name')
const count=(v,at)=>ensure(Number.isSafeInteger(v)&&v>=0&&v<=1e9,at+' invalid count')
const prose=(v,names,at)=>{for(const name of names.split(' '))text(v[name],at+'.'+name,900)}

// Unique and total over the declared Boolean domain. '*' is independent of that input.
export function combinations(d){
  return Array.from({length:2**d.columns.length},(_,i)=>{
    const bits=i.toString(2).padStart(d.columns.length,'0')
    const matches=d.rules.filter(r=>[...r.pattern].every((c,j)=>c==='*'||c===bits[j]))
    ensure(matches.length===1,d.id+' combination '+bits+' needs exactly one rule, found '+matches.length)
    return {bits,id:matches[0].id}
  })
}
export function validateWriting(s,ids,isId){
  if(s.writing===undefined)return
  const available=new Set(s.acceptance.map(a=>a.id))
  const refs=(v,at)=>{
    distinct(list(v,at),at)
    for(const id of v)ensure(available.has(id),at+' unknown acceptance '+id)
  }
  for(const d of list(s.writing,'writing',0,12)){
    ensure(typeof d?.type==='string'&&Object.hasOwn(structure,d.type),'Unknown writing type')
    const at='writing.'+d.type
    fields(d,'id type title intent refs '+structure[d.type],at)
    ensure(isId(d.id)&&!ids.has(d.id),at+' invalid or duplicate document ID')
    ids.add(d.id)
    single(d.title,at+'.title',120)
    text(d.intent,at+'.intent',900)
    refs(d.refs,at+'.refs')
    const group=(name,keys,min=1,max=32)=>{
      const label=at+'.'+name
      const rows=list(d[name],label,min,max)
      for(const row of rows){
        fields(row,keys+' refs',label)
        refs(row.refs,label)
      }
      return rows
    }
    if(d.type==='rules'||d.type==='examples'){
      distinct(list(d.columns,at+'.columns',1,8),at+'.columns')
      for(const c of d.columns)single(c,at+'.column',48)
    }
    if(d.type==='rules'){
      for(const r of group('rules','id pattern outcome explanation',1,256)){
        ensure(isId(r.id)&&typeof r.pattern==='string'&&/^[01*]+$/.test(r.pattern)&&r.pattern.length===d.columns.length,at+' invalid rule')
        single(r.outcome,at+'.outcome',120)
        text(r.explanation,at+'.explanation',600)
      }
      distinct(d.rules.map(r=>r.id),at)
      combinations(d)
    }
    if(d.type==='examples'){
      const names=new Set()
      for(const key of ['given','when','then']){
        single(d[key],at+'.'+key,600)
        for(const m of d[key].matchAll(/<([a-zA-Z][a-zA-Z0-9_]*)>/g))names.add(m[1])
        ensure(!/[<>]/.test(d[key].replace(/<[a-zA-Z][a-zA-Z0-9_]*>/g,'')),at+' invalid placeholder')
      }
      for(const col of d.columns)token(col,at)
      ensure(names.size===d.columns.length&&d.columns.every(c=>names.has(c)),at+' placeholders and columns must agree')
      for(const row of group('examples','values',1,64)){
        for(const v of list(row.values,at,d.columns.length,d.columns.length)){
          single(v,at,200)
          ensure(v===v.trim()&&!/<[A-Za-z]\w*>/.test(v),at+' invalid example replacement')
        }
      }
    }
    if(d.type==='adr'){
      for(const v of list(d.drivers,at))text(v,at,400)
      for(const row of group('options','id name pro con',2,8))prose(row,'name pro con',at)
      distinct(d.options.map(v=>v.name),at)
      distinct(d.options.map(v=>v.id),at)
      ensure(d.options.every(o=>isId(o.id))&&d.options.some(o=>o.id===d.choice),at+' select a listed option')
      prose(d,'consequences revisit',at)
    }
    if(d.type==='record'||d.type==='event'){
      for(const f of list(d.fields,at+'.fields'))checkField(f,at+'.fields',false,false,3)
      const names=d.fields.map(f=>f.name)
      distinct(names,at+'.fields')
      if(d.type==='record'){
        prose(d,'source destination retention',at)
        const mappings=group('mappings','name origin transform invalid')
        distinct(mappings.map(m=>m.name),at)
        ensure(mappings.length===names.length&&mappings.every(m=>names.includes(m.name)),at+' every field needs one mapping')
        for(const row of mappings)prose(row,'origin transform invalid',at)
      }else{
        // Event names are AsyncAPI message keys, not programming identifiers.
        // Keep spelling and version segments. Slash and tilde would alter JSON pointers.
        ensure(typeof d.name==='string'&&d.name.length<=128&&/^[A-Za-z][A-Za-z0-9_]*(?:[.-][A-Za-z0-9_]+)*$/.test(d.name)&&
          !['prototype','constructor'].includes(d.name),at+' invalid event name')
        ensure(typeof d.channel==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,150}$/.test(d.channel),at+' invalid channel')
        ensure(['send','receive'].includes(d.action),at+' invalid action')
        ensure(d.fields.some(f=>f.name===d.correlation&&f.required&&f.type==='string'&&!f.nullable&&f.example.trim()),at+' correlation needs a required string')
        text(d.retry,at+'.retry',900)
        const known=new Map()
        for(const row of group('deliveries','eventId revision result reason')){
          single(row.eventId,at+'.eventId',64)
          count(row.revision,at)
          ensure(!known.has(row.eventId)||known.get(row.eventId)===row.revision,at+' redelivery changed revision')
          known.set(row.eventId,row.revision)
          prose(row,'result reason',at)
        }
      }
    }
    if(d.type==='playbook'){
      prose(d,'owner signal window escalation resolve',at)
      ensure(Number.isFinite(d.target)&&d.target>0&&d.target<=100&&Number(d.target.toFixed(4))===d.target,at+' target must be a percentage with at most four decimals')
      count(d.total,at);count(d.bad,at)
      ensure(d.bad<=d.total,at+' invalid sample')
      for(const row of group('steps','check evidence act stop'))prose(row,'check evidence act stop',at)
    }
    if(d.type==='release'){
      prose(d,'unit invariant rollbackLimit',at)
      let last=-1
      for(const row of group('stages','name share owner change gate stop rollback',2,12)){
        prose(row,'name owner change gate stop rollback',at)
        ensure(Number.isInteger(row.share)&&row.share>last&&row.share<=100,at+' percentages must increase')
        last=row.share
      }
    }
    if(d.type==='funnel'){
      prose(d,'unit window exclude privacy guardrail',at)
      let last=Infinity
      for(const row of group('events','name trigger properties dedupe count',2,16)){
        token(row.name,at)
        prose(row,'trigger properties dedupe',at)
        count(row.count,at)
        ensure(row.count<=last,at+' closed funnel cannot grow')
        last=row.count
      }
      distinct(d.events.map(row=>row.name),at)
    }
  }
}
