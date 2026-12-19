const {menuTotal}=base
const dates=[...date.options].map(n=>n.text)
let counter=0,booking=null,proposed=null
const details=r=>dates[r.day]+' · '+hours[r.table]+' · '+r.guests+' 位 · '+r.seating
const current=()=>({day:date.selectedIndex,guests:+guests.value,table:Math.max(0,hours.indexOf(book.elements.hour.value)),seating:seat.value})
const available=r=>capacities[r.day][r.table]>=r.guests
const same=(a,b)=>a&&b&&details(a)===details(b)
function start(r){
  const patch={...r,reservation:r===booking?r.ref:null}
  if(r===booking&&r.menu!=null)Object.assign(patch,records()[r.menu])
  for(const i of wishes)if(!patch.reservation||r.menu==null)patch['dish'+i]=0
  open(patch)
}
function itinerary(){
  if(!booking)return '<p>還沒有可連結的訂位。</p>'
  const s=records()[booking.menu]
  return `<div class="stack">${msg('分享菜單 · '+booking.ref,details(booking))}
    ${s?fields(base.export(s).menu.map(m=>[m.name+' × '+m.portions,money(m.portions*m.price)]))+
      fields([['偏好',base.summary(s)[3][1]],['菜單總計',money(menuTotal(s))]])+button('record:'+booking.menu,'核對已存菜單'):''}
    ${button('meal','依這桌人數選菜')}<small>想吃清單是各一份的收藏。分享菜單每兩人一份，單數人數向上取整。</small></div>`
}
const refreshMeal=place('ticket','group',itinerary,{meal(){start(booking)}},{where:'#details',after:true,label:'已訂桌次的分享菜單'})
const pending=place('reserve','reservation',()=>`<div class="stack">${button('plan','帶入人數與時段，先配菜')}
  ${proposed!=null&&same(records()[proposed],current())?msg('待確認的分享菜單',money(menuTotal(records()[proposed]))+' · 完成訂位後可查閱。'):''}</div>`,
{plan:()=>start(current())},{where:'#book',after:true,label:'預排菜單'})
Object.assign(p,{
  initial:{...base.initial,guests:+guests.value,day:0,seating:seat.value,reservation:null,sold:false},
  ready(){
    book.addEventListener('change',()=>{Object.assign(draft(),current(),{reservation:null});pending()})
    $('#finish').addEventListener('click',()=>{
      const r=current()
      booking={...r,ref:'T-'+(++counter+100),menu:proposed!=null&&same(r,records()[proposed])?proposed:null}
      proposed=null
    })
    $('#cancel').addEventListener('click',()=>{booking=null;draft().reservation=null;refreshMeal()})
  },
  draw(s){
    const title=s.reservation?'已訂 '+s.reservation:'預排分享菜單'
    const view=base.draw(s)
    return view+panel(title,line([['桌次',details(s)],['菜單狀態',s.sold?'波浪麵售罄':'正常供應']])+tick(s,'sold','模擬番茄手工波浪麵售罄'))
  },
  change(s,k){if(k==='guests'&&s.guests>2)s.seating='大桌'},
  issue(s){
    if(s.reservation&&(!booking||s.reservation!==booking.ref))return ['這張訂位已取消或更新。','改為預排菜單',{reservation:null}]
    if(s.reservation&&!same(s,booking))return ['人數與原桌次不同。','還原原訂人數',{guests:booking.guests,seating:booking.seating},'guests']
    if(s.sold&&s.dish1===0)return ['番茄手工波浪麵售罄。','只換野菇燉飯',{dish1:1},'dish1']
    return base.issue(s)
  },
  review(s){
    return s.reservation?line([['原訂桌次',details(s)]]):
      seg(s,'day',dates,'日期')+seg(s,'table',hours,'用餐時段')+line([['座位',s.seating],['剩餘',capacities[s.day][s.table]+' 位']])
  },
  reviewIssue(s){
    const error=this.issue(s)
    if(error)return error
    if(!available(s)){
      const table=capacities[s.day].findIndex(n=>n>=s.guests)
      return ['這個時段容納不下本桌。','改用當日可訂時段',{table},'table']
    }
  },
  summary:s=>[['桌次',details(s)],...base.summary(s).slice(1)],
  save(r){
    const n=records().length
    if(r.reservation){booking.menu=n;return}
    proposed=n;date.selectedIndex=r.day;guests.value=String(r.guests);seat.value=r.seating;refresh()
    book.elements.hour.value=hours[r.table]
  },
  export:r=>({...base.export(r),booking:r.reservation,table:details(r),preferences:[r.noFish,r.noMilk],cost:menuTotal(r)}),
  after:r=>r.reservation?jump('ticket','回到訂位摘要'):jump('reserve','以這份菜單預約')
})
