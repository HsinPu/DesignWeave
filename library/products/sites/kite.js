const {workshops}=base
const reservations=new Map()
const key=i=>[0,3,4][i]
const remaining=(i,s)=>workshops[i][1]-sum([...reservations].filter(([n,r])=>n!==s.replace&&r.slot===i).map(([n,r])=>r.qty))
const spot=s=>s.rain?0:events[key(s.slot)][2]
const locationName=s=>spots[spot(s)].textContent
const flight=s=>s.rain?'手作棚 · 室內展示':['11:00 · 主草地','14:15 · 主草地','16:00 · 主草地'][s.slot]
const totals=s=>[...base.summary(s),['取件',locationName(s)],['材料',s.qty+' 包'],['天候',s.rain?'雨備 · 室內展示':'晴天 · 可放飛'],['活動',flight(s)]]
const conflict=i=>[...marked].some(k=>k!==key(i)&&events[k][3]<events[key(i)][4]&&events[k][4]>events[key(i)][3])
const eligible=(i,s)=>remaining(i,s)>=s.qty&&!conflict(i)
const showVenue=place('map','venue',()=>{
  const index=spots.findIndex(b=>b.getAttribute('aria-pressed')==='true')
  const here=[...reservations].filter(([n,r])=>spot(r)===index||(!r.rain&&index===1))
  return here.map(([n,r])=>fields(totals(r))+button('record:'+n,'打開圖樣')).join('')||jump('schedule','查看我的材料袋')
},{},{where:'#guide',after:true})
place('program','design',()=>`<div class="actions">${workshops.map(([name],i)=>button('design:'+i,name+' · '+remaining(i,{})+' 包')).join('')}</div>`,{
  design(i){open({slot:+i,replace:null})}
},{where:'#agenda',after:true,label:'挑選手作場次'})
place('schedule','packages',()=>`<div class="stack">${[...reservations].map(([n,r])=>`<article>${fields(totals(r))}
  ${fields([['可再預約',remaining(r.slot,{})+' 包']])}<div class="row">${button('map:'+n,'領料位置')}${button('update:'+n,'變更場次')}${button('remove:'+n,'退還材料')}</div></article>`).join('')||jump('program','選擇手作工坊')}</div>`,{
    map(i){locate(spot(reservations.get(+i)));location.hash='map'},
    update(i){open({...reservations.get(+i),replace:+i})},
    remove(i){reservations.delete(+i)}
  },{where:'#mine',after:true,label:'材料袋'})
Object.assign(p,{
  initial:{...base.initial,replace:null,rain:false},
  ready(){
    for(const b of spots)b.addEventListener('click',showVenue)
    buttons.forEach((b,i)=>b.addEventListener('click',e=>{
      const overlaps=[...reservations.values()].some(r=>{
        const n=key(r.slot)
        return n!==i&&events[n][3]<events[i][4]&&events[n][4]>events[i][3]
      })
      if(!marked.has(i)&&overlaps){e.stopImmediatePropagation();$('#msg').textContent='時間與手作預約重疊，已保留場次。'}
    },true))
  },
  draw(s){
    const form=base.draw(s,i=>remaining(i,s))
    return form+panel('領料與活動',tick(s,'rain','切換成雨備場')+line([['領取',locationName(s)],['安排',flight(s)]]))
  },
  issue(s){
    if(eligible(s.slot,s))return
    const slot=workshops.findIndex((_,i)=>eligible(i,s))
    return [conflict(s.slot)?'此時段與已選活動衝突。':'這場的材料包不足。',slot<0?'調整人數或行程':'改選 '+workshops[slot][0],slot<0?null:{slot},'slot']
  },
  summary:totals,
  save(r,s){
    if(r.replace!=null)reservations.delete(r.replace)
    const i=records().length
    reservations.set(i,structuredClone(r));s.replace=i
  },
  reopen(s){s.replace=ctx.current()},
  after:()=>jump('schedule','我的行程與領料'),
  reset(){reservations.clear()}
})
