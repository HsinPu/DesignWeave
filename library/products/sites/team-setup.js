const {recruits,ordered,onboarding}=base
const invites=new Map(),assigned=new Map(),handoff=[]
let day=1,seq=0,message='',identity='',pending=''
const owner=()=>account.value==='owner'
const person=i=>recruits[i][0]
const stamp=name=>{
  const member=roster.get(name)
  if(!member)return
  const prior=invites.get(name)
  if(!prior||member!==prior.member)invites.set(name,{member,id:++seq,deadline:day+2})
  return invites.get(name)
}
function inherit(name){
  const plan=assigned.get(name)
  if(plan){
    const n=plan.steps.filter(v=>!v.done).length
    handoff.unshift(name+' · '+n+' 件未完成 → '+plan.guide)
    assigned.delete(name)
  }
  invites.delete(name)
}
function reconcile(){
  for(const name of invites.keys())if(!roster.has(name))inherit(name)
  for(const name of roster.keys())stamp(name)
}
function accept(name,id){
  const item=stamp(name)
  if(!owner()||!item?.member.pending||item.id!==id||item.deadline<=day){message='這份邀請已失效。';return}
  item.member.pending=false;message=name+' 已加入';update(message)
}
const list=place('members','welcome',()=>`<div class="stack"><div class="head"><h2>第一週　/　第 ${day} 天</h2>${owner()?button('next','推進一天'):''}</div>
  <output>${esc(message||'邀請自發出起兩天內有效。')}</output>
  ${[...roster].map(([name,u])=>{
    const i=recruits.findIndex(v=>v[0]===name),v=stamp(name),a=assigned.get(name)
    return `<article class="stack">${msg(name+' · '+u.role,u.pending?'邀請 #'+v.id+' · 第 '+v.deadline+' 天到期':a?'引導人 '+a.guide:'待安排')}
      <div class="row">${!owner()?'唯讀':u.pending?button('accept:'+i+':'+v.id,'接受 #'+v.id)+button('renew:'+i,'重發邀請')+(v.prev?button('accept:'+i+':'+v.prev,'試用先前邀請'):''):
      button('plan:'+i,'安排第一週')+button('switch:'+i,'以新人預覽')+button('transfer:'+i,'預覽轉調')}</div>
      ${pending===name&&owner()?msg('變更預覽',u.role==='編輯者'?'收回編輯與提交流程，未完成工作移交引導人。':'新增編輯與提交流程。')+button('confirm:'+i,'確認轉調')+button('cancel','取消'):''}
      ${identity===name&&a?`<ol class="stack">${a.steps.map((v,j)=>`<li>第 ${v.day} 天 · ${v.task}　${v.done?'完成':
        j>0&&!a.steps[j-1].done?'等待前置':u.role!=='編輯者'&&v.taskId>=2?'由引導人處理':button('done:'+i+':'+j,'完成這項')}</li>`).join('')}</ol>`:''}</article>`
  }).join('')}${jump('activity','查看移交紀錄')}</div>`,{
  next(){if(owner())day++},
  accept(i,id){accept(person(i),+id)},
  renew(i){const name=person(i),v=stamp(name);if(owner()&&v?.member.pending){v.prev=v.id;v.id=++seq;v.deadline=day+2;message='已重發 #'+v.id}},
  plan(i){if(owner())open({person:+i})},switch(i){identity=person(i)},
  transfer(i){pending=person(i)},cancel(){pending=''},
  confirm(i){
    const name=person(i),u=roster.get(name)
    if(!owner()||pending!==name||!u)return
    if(u.role==='編輯者'&&assigned.has(name)){
      const a=assigned.get(name)
      handoff.unshift(name+' · 轉交 '+a.steps.filter(v=>!v.done&&v.taskId>=2).length+' 件給 '+a.guide)
    }
    u.role=u.role==='編輯者'?'檢視者':'編輯者';pending='';update('已調整 '+name+' 的角色')
  },
  done(i,j){
    const name=person(i),a=assigned.get(name),v=a?.steps[j]
    if(!owner()||!v||identity!==name||j>0&&!a.steps[j-1].done||v.taskId>=2&&roster.get(name)?.role!=='編輯者')return
    v.done=true
  }
},{label:'邀請時效及第一週'})
place('activity','ownership',()=>'<h2>工作交接</h2>'+links(records(),r=>person(r.person)+' · '+r.guide)+'<ol>'+handoff.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ol>')
find('#members-list').addEventListener('click',e=>{
  const row=e.target.closest('.member')
  if(!row)return
  const name=row.querySelector('b').textContent
  if(e.target.matches('.accept')){
    e.stopImmediatePropagation()
    accept(name,stamp(name).id);list()
  }
},true)
find('#members-list').addEventListener('click',()=>{reconcile();list()})
find('#members-list').addEventListener('change',list)
account.addEventListener('change',()=>{identity='';pending='';list()})
find('#restart').addEventListener('click',reconcile)
function schedule(s){
  return ordered(s).sequence.map((i,j)=>({task:onboarding(s)[i],taskId:i,day:1+Math.floor(j/s.batch),order:j+1,after:onboarding(s)[s['dep'+i]]??null}))
}
Object.assign(p,{
  visit:reconcile,enter:reconcile,
  issue(s){
    if(!owner())return ['唯讀身分無法變更到職清單。','返回預覽']
    return base.issue(s)
  },
  reviewIssue(s){return this.issue(s)},
  review:s=>base.review(s)+msg('同日依編號先後完成',roster.has(person(s.person))?'將安排給原有成員。':'這份範本會保留，未發送邀請。'),
  apply(r){
    r.steps=schedule(r);r.guide=r.mentor?'米雅':'小禾'
    const name=person(r.person)
    if(roster.has(name))assigned.set(name,structuredClone(r))
  },
  after:()=>jump('members','新人預覽與職務交接'),
  export:r=>({schedule:r.steps}),reset(){assigned.clear();handoff.length=0}
})
