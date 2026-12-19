const {museum,showsAt}=base
let ticket=null,issueNo=0
const duration=s=>museum(s).at(-1)?.leave-s.start||0
const attached=s=>s.pass?.serial===ticket?.serial&&!!ticket
const label=r=>'T'+pad(r.serial)+' · '+r.date+' · '+r.type
const admission=s=>s.pass?label(s.pass):'自由試排 · 另需預約'
const summary=s=>[...base.summary(s),['停留含移動',duration(s)+' 分鐘'],['票面',admission(s)]]
const readyTour=place('ticket','tour',()=>`<div class="stack">${msg('導覽與票券','依參觀清單排路線。已預約的場次可使用 60 分鐘，會保留跨樓層移動。')}
  ${button('tour',ticket?'依票面排導覽':'從作品試排')}
  ${records().map((r,i)=>`<article>${fields(summary(r))}${fields(museum(r).map(v=>[v.name+' · '+v.room,clock(v.enter)+' – '+clock(v.leave)]))}
    ${r.pass&&!attached(r)?'<p>舊票行程</p>':''}${button('record:'+i,'重開導覽')}</article>`).join('')}</div>`,{
    tour(){
      open({pass:ticket?{...ticket}:null,tour:selected.size?[...selected].sort():[active],start:ticket?.start||900})
    }
  },{where:'#saved',after:true,label:'導覽行程'})
Object.assign(p,{
  initial:{...base.initial,pass:null,closed:-1},
  ready(){
    $('#confirm').addEventListener('click',()=>{
      const date=$('input[name=date]:checked').value
      ticket={date,start:Number(date.slice(-5,-3))*60,type:$('input[name=type]:checked').value,serial:++issueNo}
      readyTour()
    })
  },
  draw:s=>base.draw(s)+panel('展廳狀態',select(s,'closed','臨時閉廳',[[-1,'全部開放'],...showsAt.map(([n],i)=>[i,n])])+
    live(line([['票面',admission(s)],['預計總長',duration(s)+' 分鐘']]))),
  issue(s){
    if(!s.tour.length||s.tour.includes(s.closed)){
      const tour=s.tour.filter(i=>i!==s.closed)
      if(!tour.length)tour.push([0,1,2].find(i=>i!==s.closed))
      return [s.tour.length?'路線包含暫閉的展廳。':'目前沒有選取作品。','改走開放展廳',{tour}]
    }
    if(s.pass){
      if(!attached(s))return ['票券已更新。','套用新票',{pass:ticket,start:ticket.start}]
      if(s.start!==ticket.start)return ['入場時間與票券不同。','回到票面時刻',{start:ticket.start},'start']
      if(duration(s)>60)return ['本場可停留 60 分鐘。','每件至多 15 分',v=>v.tour.forEach(i=>v['mins'+i]=Math.min(v['mins'+i],15))]
    }
    return base.issue(s)
  },
  summary,review:s=>base.review(s)+line([['票券',admission(s)]]),
  export:s=>({...base.export(s),pass:s.pass,totalMinutes:duration(s)}),
  after:()=>jump('ticket','回我的票券')
})
