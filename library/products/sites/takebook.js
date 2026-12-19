const {schedule}=base
let edition=0
const story=()=>shots.map(({id,title,scale,move,seconds,note})=>({id,title,scale,move,seconds,note})).sort((a,b)=>a.id-b.id)
const details=s=>schedule(s).map((v,i)=>{
  const shot=s.story[s.order[i]]
  return {...v,code:code(shot),size:shot.scale,seconds:shot.seconds,note:shot.note,movement:shot.move}
})
const tableFor=s=>table(['鏡號','拍攝時段','場地','秒數','景別'],details(s).map(v=>[v.code,clock(v.start)+' – '+clock(v.end),v.location,v.seconds+' s',esc(v.size)]),'通告與原分鏡對照')
const info=r=>[...base.summary(r),['通告版次','V'+pad(r.edition)],['分鏡總長',sum(r.story.map(v=>v.seconds))+' 秒']]
const differences=r=>r.story.filter((v,i)=>JSON.stringify(v)!==JSON.stringify(story()[i])).map(code)
const startPlan=()=>open({order:shots.map(q=>q.id),story:story(),edition:edition+1})
place('list','team',()=>button('plan','以已存分鏡排通告')+
  links(records(),r=>'通告 V'+pad(r.edition)+' · '+r.order.map(i=>code(r.story[i])).join(' → ')),{plan:startPlan},{where:'#tasks',before:true})
place('sheet','call',()=>`<div class="stack">${button('plan','更新分鏡與通告')}
  ${records().map((r,i)=>`<article>${fields(info(r))}${tableFor(r)}
    ${differences(r).length?msg('原分鏡已有修改',differences(r).join('、')):''}
    ${details(r).map(v=>`<p>${esc(v.code+' · '+v.movement+' · '+v.note)}</p>`).join('')}
    <div class="actions">${button('record:'+i,'重開 V'+pad(r.edition))}
    ${r.order.map(id=>differences(r).includes(code(r.story[id]))?pill(code(r.story[id])+' · 請更新通告'):button('done:'+i+':'+id,code(r.story[id])+(shots.find(v=>v.id===id).done?' · 已完成':' · 回報拍完'))).join('')}</div>
    </article>`).join('')||jump('list','由鏡頭清單開始')}</div>`,{
      plan:startPlan,
      done(i,k){
        const q=shots.find(v=>v.id===+k)
        if(differences(records()[i]).includes(code(q)))return
        q.done=true;progress();mark()
      }
    },{where:'#paper',before:true,label:'通告版本與拍攝回報'})
Object.assign(p,{
  initial:{...base.initial,story:story(),edition:1},
  enter(s){stop();s.edition=edition+1},
  draw(s){
    return base.draw(s)+panel('通告 V'+pad(s.edition)+' · 拍攝與成片時長',tableFor(s)+
      line(details(s).map(v=>[v.code+' · '+v.movement,v.note]))+'<p>道具組早上 08:30 在攝影棚集合，以下另排下午外景。雨傘演員可到場時間 14:30 – 17:20。01B、01C 都需演員到場。</p>')
  },
  issue(s){
    const outside=details(s).find(v=>['01B','01C'].includes(v.code)&&(v.start<870||v.end>1040))
    if(base.issue(s))return base.issue(s)
    if(outside)return [outside.code+' 超出演員時段。','改為 15:30 開拍',{hour:15,minute:30}]
  },
  summary:info,proof:tableFor,
  save(r,s){r.edition=++edition;s.edition=edition+1},
  reopen(s){s.edition=edition+1},
  export:r=>({shots:details(r),edition:r.edition}),
  after:()=>jump('sheet','回通告單核對與回報'),
  reset(){edition=0}
})
