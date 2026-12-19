const destinations=[...to.options].map(o=>o.text)
const origins=[...from.options].map(o=>o.text)
const days=[3,9,14,21]
const tracking=new Map()
let lookup=''
function sailing(s){
  const day=days[s.trip],length=durations[s.dest]+s.port-(s.trip===3?0:s.trip)
  return {id:'PL-'+(s.port+1)+(s.dest+1)+'0'+(s.trip+1),day,eta:day+length,from:origins[s.port],to:destinations[s.dest]}
}
function loadRoute(s){
  Object.assign(s,{trip:days.indexOf(selected.day),port:origins.indexOf(selected.from),dest:destinations.indexOf(selected.to),missed:false,prior:null})
}
const date=d=>'5 月 '+d+' 日'
function info(s){
  const v=sailing(s)
  return [['班次',v.id],['裝貨港',v.from],['卸貨港',v.to],['截關',date(v.day-1)],['預計抵港',date(v.eta)]]
}
function track(id){
  const leg=tracking.get(id)
  if(!leg)return
  lookup=id
  const {route:v,arrived,prior}=leg
  codes.set(id,[arrived?'已抵港':'海運途中',v.id+' · '+v.from+' → '+v.to,date(v.day)+' 開航',
    (prior?'原預計 '+date(prior.eta)+' · ':'')+'預計 '+date(v.eta)+' 抵港',...(arrived?['實際 '+date(v.eta+1)+' 抵港']:[])])
  $('#code').value=id;$('#trace').requestSubmit()
}
place('voyage','booking',()=>button('pack','依 '+selected.id+' 開始試裝'),{pack(){loadRoute(draft());open({})}},{where:'#times',after:true})
const updates=place('track','shipments',()=>{
  const leg=tracking.get(lookup)
  return `<div class="stack"><h3>本次配載的貨件</h3><div class="row">${[...tracking.keys()].map(id=>button('track:'+id,id)).join('')}</div>
    ${leg?`<article><h3>${lookup} · ${leg.route.id}</h3>${fields(leg.loads.map((v,i)=>['櫃 '+(i+1),v.pieces+' 件 · '+v.m3+' m³ · '+v.kg+' kg']))}
      <div class="row">${button('record:'+leg.idx,'回查裝櫃單')}${leg.arrived?'延後 1 天抵港':button('arrive','模擬抵港')}</div></article>`:jump('schedule','查詢船期')}</div>`
},{track,arrive(){tracking.get(lookup).arrived=true;track(lookup)}},{where:'#progress',after:true,label:'配載與到港比對'})
Object.assign(p,{
  initial:{...base.initial,trip:0,dest:0,missed:false,prior:null},
  ready(){
    $('#trace').addEventListener('submit',()=>{lookup=$('#code').value.trim().toUpperCase();updates()})
    $('#progress p').textContent='可使用示範編號，或從裝櫃紀錄帶入。'
  },
  visit(s,key){
    if(key==='#voyage')loadRoute(s)
    if(key==='#track'&&tracking.has(lookup))track(lookup)
  },
  draw(s){
    const v=sailing(s)
    return base.draw(s).replace('KAOHSIUNG → YOKOHAMA',v.from+' → '+v.to).replace('12/18 · 15:00',date(v.day-1))+
      panel('班次與配載',select(s,'dest','目的港',destinations)+seg(s,'trip',days.map(date),'出港日期')+
      line(info(s))+(s.trip<3?tick(s,'missed','模擬錯過本班截關'):'<p>5/21 為示範加班船。</p>'))
  },
  change(s,k){if(['dest','trip','port'].includes(k)){s.prior=null;s.missed=false}},
  issue(s){
    const fail=base.issue(s)
    if(fail)return fail
    if(s.missed)return ['錯過截關，原裝櫃內容仍可使用。','移到下一班',{trip:s.trip+1,prior:sailing(s),missed:false},'trip']
  },
  summary:s=>[...base.summary(s).slice(0,4),...info(s),...(s.prior?[['原預計',date(s.prior.eta)]]:[]),...(s.code?[['貨件編號',s.code]]:[])],
  review:s=>base.review(s)+line(info(s)),
  save(r){
    const idx=records().length;r.code='PL'+(2001+idx)
    tracking.set(r.code,{idx,route:sailing(r),arrived:false,prior:r.prior,loads:base.export(r).loads});track(r.code)
  },
  export:r=>({...base.export(r),shipment:r.code,voyage:sailing(r),prior:r.prior}),
  reopen(s){delete s.code},
  after:()=>jump('track','追蹤貨件'),
  reset(){for(const id of tracking.keys())codes.delete(id);lookup='';tracking.clear();$('#progress').hidden=true;$('#code').value=''}
})
