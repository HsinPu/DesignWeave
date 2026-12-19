const {notes,topics}=base
const assignments=new Map()
const owners=['安','薇','林']
const enroll=s=>{
  ideas.forEach(([text,group,,who],i)=>{
    notes[i]=[text,who]
    if(s.raw?.[i]!==text||s['col'+i]==null)s['col'+i]=group
  })
  s.raw=ideas.map(v=>v[0])
}
function tally(s){
  const map=new Map()
  for(const i of s.ballot){
    const root=s.linked&&i===s.secondary?s.primary:i
    if(!map.has(root))map.set(root,{root,count:0,ids:s.linked&&root===s.primary?[root,s.secondary]:[root]})
    map.get(root).count++
  }
  return [...map.values()].sort((a,b)=>b.count-a.count)
}
const ranked=s=>line(tally(s).map(r=>[r.ids.map(i=>notes[i][0]).join(' ＋ '),r.count+' 點']))
const due=s=>['12/21','12/24','12/31'][s.due]
const team=s=>owners[s.owner]
const work=s=>s.decision||'MT-'+pad(tally(s)[0].root+1)
const round=()=>`<div class="stack"><h2>會後行動　/　${assignments.size} 項</h2><p>上方為第一輪三票。主持人另開五點決議，合併討論仍可追到每張便條。</p>
  ${button('session','主持第二輪')}${[...assignments.values()].map(r=>`<article>${msg(r.decision+' · '+team(r)+' ／ '+due(r),r.discussion)}
    ${fields(r.originals.map(v=>[v.by+' · '+pad(v.id+1),v.text]))}${actionRow(button('record:'+r.index,'回查投票'),button('update:'+r.index,'重新指派'))}</article>`).join('')}</div>`
place('summary','actions',round,{session(){open({decision:null})},update(i){open({...records()[i],info:null})}})
Object.assign(p,{
  initial:{...base.initial,primary:3,secondary:7,linked:false,due:1,discussion:'和圖書館確認場地與夜間人力。'},
  enter:enroll,
  draw(s){
    const labels=notes.map(([v,who],i)=>pad(i+1)+' · '+who+' '+v)
    return base.draw(s)+split(panel('合併討論',s.linked?msg('合併中',labels[s.primary]+' ＋ '+labels[s.secondary])+action('unlink','拆開原便條'):
      select(s,'primary','主提案',labels)+select(s,'secondary','相關意見',labels)+action('group','合併計票')),
      panel('依提案加總',ranked(s)+area(s,'discussion','討論紀錄')))
  },
  click(s,c,args){
    if(c==='group'){if(s.primary===s.secondary)return '請選兩張不同便條。';s.linked=true;return}
    if(c==='unlink'){s.linked=false;return}
    base.click(s,c,args)
  },
  proof:ranked,
  review:s=>base.review(s)+seg(s,'due',['12/21','12/24','12/31'],'完成期限'),
  summary(s){
    if(s.info)return s.info
    const top=tally(s)[0]
    return [['優先討論',top.ids.map(i=>notes[i][0]).join(' ＋ ')],['主題',topics[s['col'+top.root]]],['得票',top.count+' 點'],['記錄人',team(s)],['完成期限',due(s)]]
  },
  apply(r,s){
    delete r.info
    r.info=p.summary(r);r.index=records().length;r.decision=work(r)
    r.snapshot=base.export(r).board
    r.originals=tally(r)[0].ids.map(i=>({id:i,text:notes[i][0],by:notes[i][1]}))
    assignments.set(r.decision,r);s.decision=r.decision
  },
  receipt:r=>line(r.originals.map(v=>[v.by,v.text])),
  reopen(s){delete s.info;enroll(s)},
  after:()=>jump('summary','回到會後行動'),
  export:r=>({board:r.snapshot,decision:r.decision,originals:r.originals,discussion:r.discussion}),reset(){assignments.clear()}
})
