const {inventory,pair,adjacent,seatLabels,concertCost}=base
const tickets=new Map()
let active=-1
function native(s){
  s.night=$('#event').selectedIndex
  const selected=[...seats].sort((a,b)=>a-b)
  s.zone=selected.length?Number(selected[0]>=12):0
  s.selected=selected.length?selected:pair({...s,selected:[s.zone*12]})
}
function reserve(s){
  seats.clear();$('#event').selectedIndex=s.night
  for(const n of s.selected)if(!sold[s.night].includes(n))seats.add(n)
  paint()
}
function release(i){
  const ticket=tickets.get(i)
  if(!ticket)return
  const list=sold[ticket.night]
  for(const k of ticket.selected)if(list.includes(k))list.splice(list.indexOf(k),1)
  tickets.delete(i);paint()
  if(active===i){active=-1;$('#ticket').textContent='已取消預選。';$('#clear').hidden=true}
}
function sight(i){
  return ['靠近舞台，可觀察弓弦細節','正面平視，便於看合奏','可看全台與燈光','靠近出口，距舞台較遠'][Math.floor(i/6)]
}
const refresh=place('seats','angles',()=>{
  return `<div class="stack">${fields([...seats].map(i=>[name(i),sight(i)]))}
    ${button('pair','檢查這一場的兩人連席')}${jump('pass','查看已留座位')}</div>`
},{pair(){native(draft());open({})}},{where:'#selected',after:true,label:'座位視線'})
const list=place('pass','bookings',()=>`<div class="stack">${[...tickets].map(([i,s])=>`<article>${msg(seatLabels(s),$('#event').options[s.night].text+' ／ '+(s.ticket?'雙人套票':'全票')+' · '+concertCost(s))}
  <div class="row">${button('record:'+i,'原票面')}${button('release:'+i,'取消這一組')}</div></article>`).join('')||'目前沒有雙人預選。'}</div>`,
  {release:i=>release(+i)},{where:'#clear',after:true,label:'兩人套票'})
Object.assign(p,{
  ready(){
    sold.forEach((v,i)=>inventory[i]=v)
    $('#event').addEventListener('change',()=>{native(draft());refresh()})
    $('#plan').addEventListener('click',()=>{native(draft());refresh()})
    $('#hold').addEventListener('click',()=>{active=-1})
    $('#clear').addEventListener('click',()=>{release(active);list()})
  },
  visit(s,key){if(key==='#seats')refresh()},
  draw(s){return base.draw(s)+panel('視線說明',line(s.selected.map(i=>[name(i),sight(i)])))},
  change(s,key){base.change(s,key);if(key==='night'||key==='zone')reserve(s)},
  click(s,cmd,args){
    if(cmd==='taken'){
      const i=s.selected[0],v=sold[s.night]
      if(i!=null&&!v.includes(i)){v.push(i);reserve(s)}
      return '已更新本場座位狀態。'
    }
    base.click(s,cmd,args);reserve(s)
  },
  issue(s){
    if(adjacent(s))return
    const next=pair(s)
    if(!next.length)return ['此區已無連席。','切到另一票區',v=>{v.zone=1-v.zone;v.selected=pair(v);reserve(v)},'zone']
    return ['請選兩個同排相鄰的席位。','改用 '+next.map(name).join('、'),v=>{v.selected=next;reserve(v)}]
  },
  review:s=>base.review(s)+action('taken','模擬第一席被其他觀眾選走'),
  reviewIssue(s){
    if(adjacent(s))return
    const next=pair(s)
    if(!next.length)return ['本區連席已用完。','回座位圖重新選區',()=>{location.hash='workbench'},'zone']
    return ['剛才的座位已被選走。','改用同區 '+next.map(name).join('、'),v=>{v.selected=next;reserve(v)}]
  },
  save(r){
    active=records().length;tickets.set(active,structuredClone(r))
    $('#event').selectedIndex=r.night;seats.clear();sold[r.night].push(...r.selected);paint()
    $('#ticket').textContent=$('#event').value+'　'+seatLabels(r)+'　'+concertCost(r)
    $('#clear').hidden=false
  },
  reopen(s){s.selected=pair(s);reserve(s)},
  export:r=>({night:r.night,seats:r.selected.map(name),amount:r.selected.length*(r.zone?800:1200)*(r.ticket ? .8 : 1)}),
  after:()=>jump('pass','回到預選紀錄')+jump('seats','查看目前座位圖'),
  reset(){for(const i of tickets.keys())release(i);seats.clear();paint()}
})
