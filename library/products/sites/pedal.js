const {ride,arrival}=base
const squads=['巡航組','慢騎組','練坡組']
let saved=null
function fromProfile(s){
  s.route=route;s.depart=420;s.rest=+$('#rest').value
  for(let i=0;i<4;i++)s['pace'+i]=speed
}
function original(){
  saved=null;fromProfile(draft());$('#course + p').textContent='07:00　海岸車站　／　南口'
}
function sync(r){
  route=r.route;choose()
  const rows=ride(r),minutes=arrival(r)-r.depart
  $('#course + p').textContent=clock(r.depart)+'　'+(r.meet?'車站東口':'停車場')+'　／　'+squads[r.team]
  $('#brief').textContent='預計 '+clock(arrival(r))+' 返抵　／　共 '+minutes+' 分鐘'
  $('#eta').textContent=clock(arrival(r))
  $('#duration').textContent='分段路書 · 騎乘 '+(minutes-r.rest)+' 分鐘，含休息共 '+minutes+' 分鐘'
  for(const b of document.querySelectorAll('[data-speed]'))b.setAttribute('aria-pressed',String(rows.every((_,i)=>r['pace'+i]===+b.dataset.speed)))
  if(![...$('#rest').options].some(o=>+o.value===r.rest))$('#rest').add(new Option(r.rest+' 分鐘',r.rest))
  $('#rest').value=r.rest
}
place('pace','pacers',()=>button('split','依這個配速調整四段路書'),{split(){fromProfile(draft());open({})}},{where:'#duration',after:true})
place('ride','stops',()=>`<div class="stack">${saved?fields(ride(saved).map(({stop,time,km,minutes},i)=>[stop+' · '+km+' km',clock(time)+' · 騎乘 '+minutes+' 分鐘'+(i===1?'，停 '+saved.rest+' 分鐘':'')])):''}
  ${links(records(),r=>tracks[r.route][0]+' · '+squads[r.team],'尚未排定分段配速')}</div>`,{},{where:'#brief',after:true,label:'隊員路書'})
Object.assign(p,{
  initial:{...base.initial,team:0,closure:false,close:720},
  ready(){
    for(const b of document.querySelectorAll('[data-speed],[data-route]'))b.addEventListener('click',original)
    $('#rest').addEventListener('change',original)
  },
  draw(s){
    return base.draw(s)+panel('分隊與補給',seg(s,'team',squads,'分隊')+select(s,'close','補給站收攤',[540,600,660,720].map(m=>[m,clock(m)]))+
      tick(s,'closure','模擬岬角與山線封路')+live(line([['中途抵達',clock(ride(s)[1].time)],['繼續騎乘',clock(ride(s)[1].time+s.rest)]])))
  },
  issue(s){
    if(s.route&&s.closure)return ['路段封閉，改走河岸短線。','保留出發與分隊',{route:0},'route']
    const stop=ride(s)[1].time
    if(stop>s.close&&s.close<720)return s.route?['可能錯過補給。','縮短路線',{route:0},'route']:['錯過補給站。','選擇晚班補給站',{close:720},'close']
    return base.issue(s)
  },
  save(r){saved=structuredClone(r);sync(saved)},
  summary:r=>[...base.summary(r),['分隊',squads[r.team]],['全程',arrival(r)-r.depart+' 分鐘']],
  export:r=>({...base.export(r),depart:r.depart,rest:r.rest,team:squads[r.team],route:tracks[r.route][0],elevation:tracks[r.route][2]}),
  after:()=>jump('ride','比對個人與分段路書'),
  reset(){choose();original()}
})
