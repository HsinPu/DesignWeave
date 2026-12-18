// Keep each prior authored document separately, keyed by its exact bytes.
// Formatting alone and regeneration of views do not create new revisions.
import {join,dirname} from 'node:path'
import {stat,directory,readBytes,writeNew} from './spec-io.mjs'
import {digest,ensure,sha,parse,json,validateSpec} from './spec-model.mjs'
import {esc,panel,facts} from './spec-view.mjs'

const names={version:'版本',title:'名稱',summary:'摘要',theme:'明暗',layout:'版型',phase:'階段',example:'範例標記',
  owner:'負責人',audience:'使用對象',goals:'目標',exclusions:'排除範圍',questions:'待確認事項',
  requirements:'功能需求',acceptance:'驗收條件',screens:'畫面',flows:'流程',api:'API',milestones:'里程碑',
  architecture:'系統架構',entities:'資料欄位',changes:'修訂說明',palette:'色票',references:'案例參考',flagships:'旗艦案例與採用範圍',
  rule:'規則',priority:'優先度',screen:'畫面',region:'區域',milestone:'里程碑',basis:'依據',
  quality:'量測方法與門檻',error:'錯誤代碼',given:'前提',when:'操作',then:'預期',test:'測試',notApplicable:'排除原因',status:'狀態',detail:'說明',
  regions:'區域',steps:'步驟',process:'作業流程圖',writing:'專題規格',diagram:'狀態圖',sequence:'時序圖',contract:'介面契約',method:'方法',path:'路徑',request:'請求',response:'回應',errors:'錯誤',reason:'理由'}
const collection=new Set(['requirements','acceptance','screens','flows','api','milestones','references','writing'])
const fields=(a,b)=>Object.keys({...a,...b}).filter(k=>digest([a[k]])!==digest([b[k]])).sort()
const byId=items=>new Map((items||[]).map(row=>[row.id||row.caseId+':'+row.state,row]))
function edits(a,b){
  const older=byId(a),newer=byId(b)
  const added=[...newer.keys()].filter(k=>!older.has(k))
  const removed=[...older.keys()].filter(k=>!newer.has(k))
  const common=[...newer.keys()].filter(k=>older.has(k))
  const modified=common.map(id=>({id,fields:fields(older.get(id),newer.get(id))})).filter(e=>e.fields.length)
  const reordered=digest(common)!==digest([...older.keys()].filter(k=>newer.has(k)))
  return {added,removed,modified,reordered}
}
export function compare(before,after){
  ensure(before.id===after.id,'Different project IDs')
  const changed=fields(before,after)
  const groups=Object.fromEntries(changed.filter(k=>collection.has(k)).map(k=>[k,edits(before[k],after[k])]))
  return {from:before.version,to:after.version,changed,groups}
}
const pathOf=id=>'data/history/'+id+'.json'
export function snapshot(source){
  const bytes=Buffer.from(json(source))
  return {id:sha(bytes),bytes}
}
export async function storeSnapshot(root,{id,bytes}){
  const path=pathOf(id),file=join(root,path)
  await directory(dirname(file),true)
  if(await stat(file)){
    ensure((await readBytes(file)).equals(bytes),'Changed prior source: '+id)
  }else await writeNew(root,{[path]:bytes})
}
function revision(before,after,id,i){
  const {from,to,changed,groups}=compare(before,after)
  const items=[]
  for(const k of changed){
    const group=groups[k]
    if(!group){items.push([names[k]||k,'已修改']);continue}
    const {added,removed,modified,reordered}=group
    if(added.length)items.push([names[k]+' · 新增',added.join('、')])
    if(removed.length)items.push([names[k]+' · 移除',removed.join('、')])
    for(const m of modified)items.push([names[k]+' · 修改',m.id+'　'+m.fields.map(f=>names[f]||f).join('、')])
    if(reordered)items.push([names[k]+' · 排序','既有項目的相對次序已調整'])
    if(!added.length&&!removed.length&&!modified.length&&!reordered)items.push([names[k],'已修改'])
  }
  return `<details class="revision"${i===0?' open':''}><summary>${esc(before.title)} · v${from} → v${to}</summary>
    ${facts(items)}<a href="${pathOf(id)}">開啟這次修改前的 JSON</a></details>`
}
export async function renderHistory(root,doc,ids=[],pending){
  ensure(Array.isArray(ids)&&ids.every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)),'Invalid revision index')
  if(!ids.length)return ''
  const rows=[]
  let next=doc
  for(const id of [...ids].reverse()){
    const bytes=pending?.id===id?pending.bytes:await readBytes(join(root,pathOf(id)))
    ensure(sha(bytes)===id,'Changed prior source: '+id)
    const before=validateSpec(parse(bytes))
    rows.push(revision(before,next,id,rows.length))
    next=before
  }
  return panel('版本比較','<p>按建置順序排列，最近一次修改在最上方。</p>'+rows.join(''))
}
