// Version 1 is plain JSON. Only authored information belongs in a source document.
import {createHash} from 'node:crypto'
import {strictJSON,slug,version} from './color-core.mjs'

export const layouts={
  'SP-01':['原型標註','把操作區域與規則並列','畫面 後台 原型 標記 wireframe annotation'],
  'SP-02':['分欄編寫','修改條文並即時對照預覽','編輯 草稿 表單 editor preview'],
  'SP-03':['產品提案','釐清問題、範圍與衡量方式','產品 需求 提案 PRD proposal product'],
  'SP-04':['元件規格','對照元件的狀態與操作行為','元件 規範 互動 component design system'],
  'SP-05':['狀態流程','追蹤事件、分支與結果','流程 狀態 分支 workflow flow transition'],
  'SP-06':['API 對照','讀取請求、回應與例外','API 介面 資料 endpoint request response'],
  'SP-07':['驗收追蹤','從需求回查條件與證據','驗收 測試 QA acceptance tracking test'],
  'SP-08':['編號條文','依照固定編號查閱與引用','條款 條文 標準 standard reference RFC']
}
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export const json=value=>JSON.stringify(value,null,2)+'\n'
export const ensure=(ok,message)=>{if(!ok)throw Error(message)}
export const parse=bytes=>strictJSON(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
export const digest=value=>sha(JSON.stringify(value,(_,v)=>!v||typeof v!=='object'||Array.isArray(v)?v:
  Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]]))))
export const isId=v=>typeof v==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,51}$/.test(v)
export const testId=v=>isId(v)&&v===v.toLowerCase()
const set=(values,where)=>ensure(values.length===new Set(values).size,where+' contains duplicate IDs')
export function fields(obj,names,where){
  ensure(obj&&typeof obj==='object'&&!Array.isArray(obj),where+' must be an object')
  for(const k of Object.keys(obj))ensure(names.split(' ').includes(k),where+': unexpected field '+k)
}
export function text(value,name,max=4000){
  ensure(typeof value==='string'&&value.trim()&&value.length<=max&&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value),name+' must be nonempty text (max '+max+')')
}
function list(data,name,max=250){
  ensure(Array.isArray(data)&&data.length<=max,name+' must be an array (max '+max+')')
  return data
}
function oneOf(v,items,name){ensure(items.includes(v),name+' must be one of '+items.join(', '))}
const common='schemaVersion id version layout title summary phase owner theme goals audience exclusions questions'
const parts='milestones architecture screens flows api entities requirements acceptance changes'
const labels='id title'
export function validateSpec(s){
  fields(s,common+' '+parts+' example references palette flagships','spec')
  ensure(s.schemaVersion===1,'Expected schemaVersion 1')
  ensure(slug(s.id)&&version(s.version),'Expected lowercase project id and MAJOR.MINOR.PATCH version')
  oneOf(s.layout,Object.keys(layouts),'layout')
  oneOf(s.phase,['draft','review','approved'],'phase')
  oneOf(s.theme,['light','dark'],'theme')
  if(s.example!==undefined)ensure(typeof s.example==='boolean','example must be boolean')
  text(s.title,'title',140)
  text(s.summary,'summary')
  if(s.owner!==undefined)text(s.owner,'owner',140)
  for(const k of ['goals','audience','exclusions','questions'])list(s[k],k,80).forEach(v=>text(v,k))
  const ids=new Set(['top','main','sections'])
  function rows(key,names,handler){
    return list(s[key],key).map((r,i)=>{
      const at=key+'['+i+']'
      fields(r,names,at)
      if(names.split(' ').includes('id')){
        ensure(isId(r.id),at+' invalid ID')
        ensure(!ids.has(r.id),'Duplicate ID '+r.id)
        ids.add(r.id)
      }
      if(names.split(' ').includes('title'))text(r.title,at+'.title',180)
      handler(r,at)
      return r.id
    })
  }
  const milestones=rows('milestones',labels+' status',(r,at)=>oneOf(r.status,['planned','active','done'],at+'.status'))
  for(const k of ['architecture','entities'])rows(k,'title detail',(r,at)=>text(r.detail,at+'.detail'))
  const screens=rows('screens',labels+' detail regions',(r,at)=>{
    text(r.detail,at+'.detail')
    list(r.regions,at+'.regions',24).forEach(v=>text(v,at+'.regions',240))
  })
  rows('flows',labels+' steps',(r,at)=>{
    ensure(list(r.steps,at+'.steps',60).length,at+' needs steps')
    for(const step of r.steps){
      fields(step,'from event to',at)
      for(const k of ['from','event','to'])text(step[k],at+'.'+k,360)
    }
  })
  rows('api',labels+' method path request response errors',(r,at)=>{
    oneOf(r.method,['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'],at+'.method')
    for(const k of ['path','request','response','errors'])text(r[k],at+'.'+k)
  })
  const requirements=rows('requirements',labels+' priority rule screen region milestone basis',(r,at)=>{
    oneOf(r.priority,['P0','P1','P2'],r.id+'.priority')
    text(r.rule,r.id+'.rule')
    if(r.basis!==undefined)text(r.basis,r.id+'.basis')
    if(r.milestone!==undefined)oneOf(r.milestone,milestones,at+'.milestone')
    if(r.screen!==undefined)oneOf(r.screen,screens,at+'.screen')
    if(r.region!==undefined)ensure(Number.isInteger(r.region)&&r.region>0&&r.region<=s.screens.find(v=>v.id===r.screen)?.regions.length,at+' invalid region')
  })
  rows('acceptance','id requirements given when then test notApplicable',(a,at)=>{
    ensure(list(a.requirements,at+'.requirements').length,a.id+' needs requirements')
    for(const id of a.requirements)ensure(requirements.includes(id),a.id+' unknown requirement '+id)
    set(a.requirements,a.id)
    for(const k of ['given','when','then'])text(a[k],a.id+'.'+k)
    if(a.test!==undefined)ensure(testId(a.test),a.id+' invalid test ID')
    if(a.notApplicable!==undefined){
      text(a.notApplicable,a.id+'.notApplicable')
      ensure(!a.test,a.id+' cannot be both tested and excluded')
    }
  })
  rows('changes','version note',(r,at)=>{
    ensure(version(r.version),at+'.version')
    text(r.note,at+'.note')
  })
  if(s.references!==undefined)for(const r of list(s.references,'references',16)){
    fields(r,'caseId version state reason','reference')
    ensure(slug(r.caseId)&&version(r.version)&&isId(r.state),'Invalid case reference')
    text(r.reason,'reference.reason')
  }
  if(s.flagships!==undefined){
    fields(s.flagships,'schemaVersion items','flagships')
    ensure(s.flagships.schemaVersion===1,'Unknown flagship schema')
    const seen=new Set()
    for(const r of list(s.flagships.items,'flagship references',3)){
      fields(r,'flow version state pattern reason targets','flagship reference')
      ensure(/^(ops|admin|work|cut|ai)-0[1-5]$/.test(r.flow)&&!seen.has(r.flow)&&version(r.version)&&slug(r.state),
        'Invalid or duplicate flagship flow')
      seen.add(r.flow)
      ensure(typeof r.pattern==='string'&&r.pattern.startsWith(r.flow.split('-')[0]+'.')&&
        r.pattern.endsWith('@'+r.version)&&/^[a-z]+\.[a-z0-9-]+@[\d.]+$/.test(r.pattern),'Invalid flagship revision')
      text(r.reason,'flagship.reason',500)
      for(const t of list(r.targets,'flagship.targets',128))text(t,'target',1000)
    }
    ensure(seen.size>0,'Empty flagship reference')
  }
  if(s.palette!==undefined){
    fields(s.palette,'id version','palette')
    ensure(slug(s.palette.id)&&version(s.palette.version),'Invalid palette')
  }
  ensure(Buffer.byteLength(json(s))<=1024*1024,'Spec exceeds 1 MiB')
  return s
}
export function gaps(s){
  const linked=new Set(s.acceptance.flatMap(a=>a.requirements))
  return s.requirements.filter(r=>!linked.has(r.id)).map(r=>r.id)
}
export function emptySpec({id='project',title='新專案',layout='SP-07',theme='light'}={}){
  return validateSpec({schemaVersion:1,id,version:'0.1.0',title,layout,theme,phase:'draft',
    summary:'尚待填入產品目標與使用情境。',audience:[],goals:[],exclusions:[],questions:[],
    architecture:[],entities:[],milestones:[],screens:[],flows:[],api:[],requirements:[],acceptance:[],changes:[]})
}
