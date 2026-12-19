// Staged vehicle assignments remain editable until a manifest reserves those stop IDs.
const runs=[],initial=stops.map(s=>s[5])
const complete=new Set(),blocked=new Set()
names.push('已簽收');colors.push('#126649')
const pending=i=>runs.find(r=>r.remaining.includes(i))
const done=()=>sum([...complete].map(i=>stops[i][2]))
const pack=a=>sum(a.map(i=>stops[i][2]))
const can=i=>!complete.has(i)&&!pending(i)
const unassigned=()=>stops.flatMap((_,i)=>can(i)?[i]:[])
const vehicle=()=>[0,1].find(n=>!runs.some(r=>r.truck===n&&r.remaining.length))??0
function plan(list,truck=vehicle()){
  open({truck,list:list.filter(can),left:[],driver:0})
}
function mark(i,delivered){
  const r=pending(i)
  if(!r)return
  r.remaining=r.remaining.filter(v=>v!==i)
  if(delivered)complete.add(i)
  else blocked.add(i)
  stops[i][5]=delivered?3:0
  events.unshift(r.code+' · '+stops[i][0]+(delivered?' 簽收':' 封路，退回待送'))
  draw()
}
function protect(){
  for(const el of document.querySelectorAll('[data-truck],#unload'))if(!can(+$('#stop').value))el.disabled=true
}
const panelOf=place('load','loadout',()=>{
  const n=+$('#stop').value,j=stops[n][5]
  return `<div class="stack">${msg(stops[n][0],complete.has(n)?'已簽收':pending(n)?.code||'未出車 · 每車限 20 箱')}
    ${can(n)?button('make',j?'按目前車輛合併停靠點':'單站建立路單'):jump('runs','查看路單')}</div>`
},{make(){
  const i=+$('#stop').value,n=stops[i][5]
  plan(n?stops.flatMap((s,k)=>s[5]===n?[k]:[]):[i],n?n-1:vehicle())
}},{label:'分派停靠點'})
const refresh=()=>{protect();panelOf()}
$('#stop').addEventListener('change',refresh)
document.addEventListener('click',e=>{if(e.target.closest('[data-truck],#unload'))refresh()})
place('runs','sign',()=>{
  const total=sum(stops.map(s=>s[2]))
  return `<div class="stack"><h2>路單與簽收</h2>${fields([['總件量',total+' 箱'],['已簽收',done()+' 箱'],['待送（含車上）',total-done()+' 箱']])}
  ${runs.map((r,j)=>`<article class="stack">${button('record:'+j,r.code+' · '+names[r.truck+1]+' · '+pack(r.list)+' 箱')}
    ${r.list.map(i=>`<div class="head"><span>${stops[i][0]} · ${stops[i][2]} 箱</span>${r.remaining.includes(i)?`<div class="row">${button('sign:'+i,'確認簽收')+button('block:'+i,'封路改派')}</div>`:r.signed.includes(i)?'已簽收':'轉下班'}</div>`).join('')}</article>`).join('')}
    <div class="row">${[...blocked].filter(can).map(i=>button('retry:'+i,'下一班 · '+stops[i][0])).join('')}</div></div>`
},{sign(i){pending(+i)?.signed.push(+i);mark(+i,true)},block:i=>mark(+i,false),retry:i=>plan([+i])},{label:'貨物簽收'})
Object.assign(p,{
  visit(s,k){if(k==='#load'){$('#unload').disabled=false;trucks();protect()}},
  draw:s=>base.draw(s)+panel('配送狀態',line(stops.map(([n,time],i)=>[n+' '+time,complete.has(i)?'已簽收':pending(i)?.code||'可排班']))),
  issue(s){
    const booked=runs.find(r=>r.truck===s.truck&&r.remaining.length)
    if(booked)return ['車輛仍有有效路單。','查看其他車輛',{truck:vehicle()},'truck']
    if(s.list.some(i=>!can(i)))return ['停靠點已有路單或簽收。','只保留未派站點',{list:s.list.filter(can)}]
    if(!s.list.length)return ['沒有配送點。','加入待派站點',{list:unassigned().slice(0,1)}]
    return base.issue(s)
  },
  reviewIssue(s){return p.issue(s)},
  apply(r,s){
    r.code='D-'+(201+runs.length)
    const n=s.truck+1
    for(const [i,v] of stops.entries())if(v[5]===n&&!s.list.includes(i))v[5]=0
    for(const i of r.list){stops[i][5]=n;blocked.delete(i)}
    runs.push({...r,signed:[],remaining:r.list.slice()})
    events.unshift(r.code+' 出車 · '+pack(r.list)+' 箱');draw()
  },
  reopen(s){s.list=unassigned().slice(0,1);s.left=[];s.truck=vehicle();delete s.code},
  reset(){runs.length=0;complete.clear();blocked.clear();stops.forEach((v,i)=>v[5]=initial[i]);events.splice(0,events.length-1);draw()},
  after:()=>jump('runs','路單簽收與改派'),
  export:s=>({manifest:s.code,boxes:pack(s.list),stops:s.list.map(i=>[code(i),stops[i][0],stops[i][2]])})
})
