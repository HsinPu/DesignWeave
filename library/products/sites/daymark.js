const calendar=document.getElementById('bookings').calendar
const {dates,rooms,when}=base
let published=[],edition=0
const build=s=>dates.map((date,i)=>({
  id:'DM-'+date,date:[14,21,28,4][i],time:when(s,i),room:s.room,name:s.title,crew:['場務一組','造型二組','商品組','影像組'][i]
}))
const diff=s=>build(s).map((b,i)=>{
  const old=published[i]
  return !old?'新增':old.name===b.name&&old.time===b.time&&old.room===b.room?'不變':'改期或內容異動'
})
const preview=s=>table(['場次','開始','場地','通知','差異'],build(s).map((v,i)=>[v.id,pad(v.time)+':00',rooms[v.room],v.crew,diff(s)[i]]),'受影響名單')
const events=()=>`<div class="stack"><h2>跨月週期　/　${published.length} 場</h2><p>台北時間，每場一小時。12/14、12/21 同步到兩週月曆，跨月場次列在這裡。</p>
  ${published.map(b=>`<article>${msg(b.id+' · v'+b.rev+' · '+b.name,rooms[b.room]+'　'+pad(b.time)+':00　'+b.crew+' · '+b.change)}
    ${button('change:'+b.id,'調整這場')}</article>`).join('')}
  ${links(records(),v=>'第 '+v.edition+' 版 · '+v.title)}${jump('workbench',published.length?'檢查變更':'新建四週預約')}</div>`
place('published','recurring',events,{change(id){
  const r=records().at(-1);if(!r)return
  open({...r,focus:published.findIndex(b=>b.id===id),hold:null})
}},{label:'已發布場次'})
place('review','series',()=>msg('週期預約','確認系列前仍是草稿，與單次預約分開發佈。')+jump('workbench','核對四週時段'))
const check=s=>base.issue(s)
Object.assign(p,{
  initial:{...base.initial,focus:-1,hold:null},
  draw:s=>base.draw(s)+panel(s.focus>=0?'調整 '+dates[s.focus]:'發布影響',preview(s)+jump('published','回到已發布場次')),
  review:s=>base.review(s)+preview(s)+action('race','模擬第三場剛被占用')+(s.hold?'<p>12/28 收到新預約，請再核對時段。</p>':''),
  click(s,c,args){if(c==='race'){s.hold={index:2,room:s.room,hour:when(s,2)};return}base.click(s,c,args)},
  issue:check,
  reviewIssue:s=>base.reviewIssue(s)||check(s),
  apply(r,s){
    const delta=diff(s)
    const rows=build(s).map((b,i)=>({...b,rev:(published[i]?.rev||0)+(delta[i]==='不變'?0:1),change:delta[i]}))
    published=rows;r.revs=rows.map(b=>b.rev);r.edition=++edition;r.rows=rows
    calendar.publish(rows.slice(0,2))
    s.focus=-1
  },
  receipt:r=>line(r.rows.map(b=>[b.id+' · v'+b.rev,pad(b.time)+':00 · '+b.change])),
  after:()=>jump('published','檢視發布結果'),
  reopen(s){s.hold=null;s.focus=-1;delete s.rows;delete s.revs;delete s.edition},
  reset(){if(published.length)calendar.publish([]);published=[];edition=0}
})
