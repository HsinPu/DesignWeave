const {rota}=base
const training=['開店、結帳','開店','結帳','開店、結帳','結帳','開店、結帳']
const nextWeek=[32,40,24,32,16,24]
const req=(i,d)=>board[i][d]===1?'開店':'結帳'
const match=(i,d,j)=>board[i][d]&&training[j].includes(req(i,d))&&j!==i&&!board[j][d]&&hours(board[j])<=32
const candidate=(i,d)=>board.findIndex((_,j)=>match(i,d,j))
const sync=()=>board.forEach((v,i)=>rota[i]=v.join(''))
const changes=[]
const start=(i,d)=>{
  const cover=candidate(i,d)
  open({person:i,day:d,cover:cover<0?(i?0:1):cover,decline:0})
}
const shift=(i,d)=>names[i]+' · 12/'+(14+d)+' '+shifts[board[i][d]]
place('edit','request',()=>board[person][day]?msg('已發布的班次',shift(person,day)+' · 需具備'+req(person,day)+'資格')+button('swap','申請代班'):'尚無可交接的班次。',{swap(){start(person,day)}})
place('coverage','availability',()=>`<h2>可交接時段</h2><div class="grid">${days.map((name,d)=>`<article>${msg('週'+name,missing(d)?'缺班，代班不會增加當天人力。':'目前班次人數足夠。')}
  ${actionRow(...board.map((v,i)=>candidate(i,d)>=0?button('swap:'+i+':'+d,shift(i,d)):null))}</article>`).join('')}</div>`,
  {swap:(i,d)=>start(+i,+d)})
place('hours','weekly',()=>`<div class="stack"><h2>分週工時</h2>${table(['成員','資格','12/14–20','12/21–27'],names.map((name,i)=>[name,training[i],hours(board[i])+' h',nextWeek[i]+' h']),'分週核對')}
  ${links(records(),(v,i)=>'S-'+(i+61)+' · '+v.info[0][1]+' · '+(v.decline?'駁回':'生效'))}</div>`)
Object.assign(p,{
  initial:{...base.initial,decline:0},
  enter:sync,
  draw:s=>base.draw(s)+panel('資格與限制',msg('本班需具備'+req(s.person,s.day)+'資格','週一至週日分開結算。每班 8 小時，個人當週上限 40 小時。')+line(names.map((n,i)=>[n,training[i]+' · 下週 '+nextWeek[i]+' h']))),
  issue(s){
    const v=board[s.person][s.day]
    if(!v)return ['原班已調整。請重選。','返回班表']
    if(!match(s.person,s.day,s.cover)){
      const j=candidate(s.person,s.day)
      return [board[s.cover][s.day]?'代班者已有班次，時間重疊。':hours(board[s.cover])>32?'本週將超過 40 小時。':'缺少'+req(s.person,s.day)+'資格。',
        j<0?'選其他班別':'改由'+names[j]+'代班',j<0?null:{cover:j},'cover']
    }
  },
  review:s=>base.review(s)+seg(s,'decline',['批准','駁回，保留原班'],'處理方式'),
  apply(r,s){
    r.info=base.summary(s);r.from=board[s.person][s.day]
    r.before=board.map(hours)
    r.roster=rota.slice()
    if(!s.decline){
      board[s.cover][s.day]=r.from;board[s.person][s.day]=0
      changes.push({before:r.roster,after:board.map(v=>v.join(''))})
    }else r.info[2][1]=hours(board[s.person])+' / '+hours(board[s.cover])+' 小時'
    r.after=board.map(hours);sync();render()
  },
  receipt:r=>line([['發布狀態',r.decline?'保留原班':'已更新本週'],['班次',shifts[r.from]]]),
  summary:s=>s.info||base.summary(s),
  reopen(s){
    if(!s.decline)[s.person,s.cover]=[s.cover,s.person]
    for(const k of ['info','before','after','roster','from'])delete s[k]
  },
  after:()=>jump('hours','核對兩週工時'),
  export:s=>({week:'12/14–20',before:s.before,after:s.after,following:nextWeek,day:s.day,approved:!s.decline}),
  reset(){
    for(const change of changes.reverse())for(let i=0;i<board.length;i++)for(let j=0;j<7;j++)
      if(board[i][j]===+change.after[i][j]&&change.before[i][j]!==change.after[i][j])board[i][j]=+change.before[i][j]
    changes.length=0;sync();render()
  }
})
