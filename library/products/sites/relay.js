const {work,members}=base
const meta=new Map()
const find=n=>tasks.find(t=>t.id===+n)
const ref=n=>'REL-'+n
function extra(id){
  if(!meta.has(id))meta.set(id,{comments:[],pre:0,points:work[21-id]?.[1]||2})
  return meta.get(id)
}
const blocked=t=>extra(t.id).pre&&find(extra(t.id).pre)?.stage!=='完成'
const index=n=>n<=21?21-n:n-14
function snapshot(s){
  // Keep an unsaved assignment until the board changes that exact card's owner.
  const previous=new Map(s.cards?.map(c=>[c.id,c.owner]))
  const all=[...tasks,...[15,14].filter(n=>!find(n)).map(id=>({id,title:work[index(id)][0]}))]
  s.cards=all.map(({id,title,owner,stage})=>{
    const i=index(id),m=extra(id)
    const person=names.indexOf(owner)
    if(!previous.has(id)||previous.get(id)!==owner)s['who'+i]=person<0?4:person
    return {i,id,title,owner,done:stage==='完成',pt:m.points,pre:m.pre}
  })
  if(!previous.has(16)&&!records().length&&find(16).owner==='若庭')s.who5=3
}
function distribution(s){
  return members.map(([name,n],i)=>{
    const group=s.cards.filter(c=>s['who'+c.i]===i)
    return {name,i,cap:n-(s['leave'+i]||0),group,load:sum(group.map(c=>c.pt))}
  })
}
function shift(s){
  for(const {group,load,cap} of distribution(s).slice(0,4)){
    let over=load-cap
    const list=group.sort((a,b)=>a.pt-b.pt||b.i-a.i)
    while(over>0&&list.length){
      const j=list.findIndex(c=>c.pt>=over),c=list.splice(j<0?list.length-1:j,1)[0]
      s['who'+c.i]=4;over-=c.pt
    }
  }
}
let message='',comment=''
function cardById(i){
  message=comment='';openTask(find(i));location.hash='task'
}
function plan(){snapshot(draft());open({})}
const redraw=place('task','relations',()=>{
  const m=extra(current.id)
  return `<div class="stack"><h3>前置工作與估點</h3><div class="grid">
    <label>工作量<select data-key="pts">${[1,2,3,5,8].map(n=>`<option value="${n}" ${n===m.points?'selected':''}>${n} 點</option>`).join('')}</select></label>
    <label>等候下列工作<select data-key="dependency"><option value="0">沒有前置工作</option>${tasks.filter(t=>t!==current).map(t=>`<option value="${t.id}" ${m.pre===t.id?'selected':''}>${ref(t.id)} · ${esc(t.title)}</option>`).join('')}</select></label></div>
    <output>${esc(message||(!m.pre?'可開始':ref(m.pre)+(blocked(current)?' 尚未完成 · 已阻擋':' 已完成 · 已解除阻擋')))}</output>
    <div class="row">${m.pre?button('card:'+m.pre,'開啟 '+ref(m.pre)):''}${button('plan','核對本期容量')}</div>
    <article><h3>討論</h3>${m.comments.map(txt=>'<p>'+esc(txt)+'</p>').join('')}</article>
    <label>補充資訊<input data-key="comment" maxlength="100" value="${esc(comment)}"></label>${button('post','留下討論')}</div>`
},{
  input(k,el){if(k==='comment')comment=el.value},
  post(){if(!comment.trim())return;extra(current.id).comments.push(comment.trim());comment='';record(current,'補充討論')},
  change(k,el){
    if(k==='comment')return
    message=''
    const m=extra(current.id)
    if(k==='pts')m.points=+el.value
    if(k==='dependency'){
      for(let t=find(el.value);t;t=find(extra(t.id).pre))if(t===current){message='不可循環相依';return true}
      if(current.stage==='完成'&&+el.value&&find(el.value).stage!=='完成')message='已完成工作不能依賴未完成項目'
      else m.pre=+el.value
    }
    return true
  },
  plan,card:cardById
},{where:'#change',after:true,label:'相依與討論'})
place('board','planning',()=>`<div class="stack"><div class="head"><h3>本期規劃</h3>${button('plan','排入人員與點數')}</div>${tasks.filter(blocked).map(c=>button('card:'+c.id,ref(c.id)+' 等候 '+ref(extra(c.id).pre))).join('')}${links(records(),r=>r.goal)}</div>`,{plan,card:cardById},{where:'#items',after:true})
const loads=s=>line(distribution(s).map(r=>[r.name,r.i===4?r.load+' 點':r.load+' / '+r.cap+' 點']))
Object.assign(p,{
  ready(){
    snapshot(draft())
    for(const id of ['#filter','#assignee'])$(id).add(new Option('下期等待','待辦'))
    $('#change').addEventListener('submit',e=>{
      if($('#stage').value!=='待辦'&&blocked(current)){
        e.preventDefault();e.stopImmediatePropagation();message='前置工作尚未完成';redraw()
      }
    },true)
  },
  visit(){comment=message=''},
  enter:snapshot,
  draw(s){
    if(!s.cards)snapshot(s)
    return panel('容量與請假',names.map((n,i)=>select({...s,['leave'+i]:s['leave'+i]||0},'leave'+i,n+' · 減少點數',[0,2,4,members[i][1]].map(k=>[k,k+' 點']))).join('')+
      loads(s)+action('balance','移出超額任務')+'<p>點數包含本期已完成項目。REL-16 首次規劃建議改由阿澤負責。REL-15、14 是未排入的候選工作。</p>')+
      '<div class="kanban">'+distribution(s).map(r=>`<section class="kan-col stack"><b>${r.name} · ${r.load} 點</b>
      ${r.group.map(c=>`<div class="task-card stack"><small>${ref(c.id)} · ${c.pt} pt ${c.done?'· 已完成':''}</small>
        <h3>${esc(c.title)}</h3>${c.pre?'<small>前置 '+ref(c.pre)+'</small>':''}${select(s,'who'+c.i,'負責人',members.map(v=>v[0]))}</div>`).join('')}</section>`).join('')+'</div>'
  },
  click(s,key){if(key==='balance')shift(s)},
  issue(s){
    const over=distribution(s).find(r=>r.i<4&&r.load>r.cap)
    if(over)return [over.name+'超出可用點數。','移回下期待辦',shift]
    if(distribution(s)[4].group.length===s.cards.length)return ['尚未排入任何任務。','排入訪談',{who0:0}]
  },
  proof:loads,
  summary:s=>[['衝刺目標',s.goal],['範圍',s.cards.length-distribution(s)[4].group.length+' 件'],['待辦',distribution(s)[4].group.map(c=>c.title).join('、')||'無']],
  review:s=>input(s,'goal','本期目標',80)+line(s.cards.map(c=>[c.title,members[s['who'+c.i]][0]+' · '+c.pt+' pt'])),
  save(r){
    for(const c of r.cards){
      const n=r['who'+c.i],owner=members[n][0]
      let t=find(c.id)
      if(!t&&n!==4){t={id:c.id,title:c.title,stage:'待辦',owner,note:''};tasks.push(t);record(t,'加入本期')}
      if(t&&t.owner!==owner){t.owner=owner;record(t,n===4?'下期待辦':'分派')}
    }
    render();openTask(current)
  },
  saved(r,s){snapshot(s)},
  export:s=>({assignments:s.cards.map(c=>({id:ref(c.id),name:c.title,points:c.pt,owner:members[s['who'+c.i]][0]}))}),
  after:()=>jump('board','回到團隊看板')+jump('activity','查看分派紀錄')
})
