const picker=document.getElementById('person')
const members=[1,2,3,4,5,0]
const {people,resources,permissions}=base
const files=[['專題草稿','採訪摘要'],['專題封面','活動照片'],['首頁橫幅','活動說明'],['十二月特刊','讀者信箱']]
const grants=[],audit=[]
let hour=9,result=''
const role=i=>picker.rolesForPreview(members[i])
function sync(s){
  members.forEach((_,i)=>{const r=role(i);people[i]=[r.name,r.role,r.levels]})
  const key=String(role(s.user).levels)
  if(s.source&&s.source!==key)s.levels=role(s.user).levels
  s.source=key
  for(const g of grants)if(!g.closed&&g.source!==String(role(g.user).levels))remove(g,'角色已變更')
}
const extra=s=>s.levels.findIndex((v,i)=>v>role(s.user).levels[i])
const subject=s=>files[extra(s)]?.[s.file]||'請先選擇單一資源'
function remove(g,reason){
  if(g&&!g.closed){g.closed=reason;audit.unshift(g.title+' · '+reason+' · '+pad(hour)+':00')}
  result=''
}
const liveGrant=(u,i,k)=>grants.find(g=>!g.closed&&g.user===u&&g.item===i&&g.file===k&&hour<g.end)
const effective=(u,i,k)=>Math.max(role(u).levels[i],liveGrant(u,i,k)?.level||0)
function rows(){
  const u=members.indexOf(+picker.value),r=role(u)
  return `<div class="stack"><div class="head"><h2>${r.name} · 逐份文件</h2><b>${pad(hour)}:00</b></div>
  <p>上方列出角色原有權限。以下臨時權限只涵蓋指定檔案，模擬時間由你推進。</p>
  <div class="grid">${resources.flatMap((name,i)=>files[i].map((file,k)=>{
    const g=liveGrant(u,i,k),n=effective(u,i,k)
    return `<article>${msg(file+' · '+permissions[n],name+' ／ '+r.role+' '+permissions[r.levels[i]]+(g?' ＋ '+g.id+' 至 '+pad(g.end)+':00':''))}
      <div class="row">${n>=2?button('edit:'+i+':'+k,'試編這份文件'):'無編輯權'}
      ${g?button('revoke:'+g.id,'提前撤銷'):n<2?button('lease:'+i+':'+k,'臨時開放'):''}</div></article>`
  })).join('')}</div><output>${esc(result||'尚未試編')}</output><div class="row">${button('hour','推進一小時')+jump('audit','查期限紀錄')}</div></div>`
}
const update=place('preview','files',rows,{
  lease(i,k){
    const user=members.indexOf(+picker.value),v=role(user)
    v.levels[i]=2
    open({user,levels:v.levels,file:+k,source:String(role(user).levels)})
  },
  edit(i,k){
    const u=members.indexOf(+picker.value)
    result=effective(u,+i,+k)>=2?files[i][k]+' · 可以編輯':'請重新確認權限'
  },
  revoke(id){remove(grants.find(g=>g.id===id),'提前撤銷')},
  hour(){hour++;result='';for(const g of grants)if(g.end<=hour)remove(g,'已到期')}
},{label:'單份文件時效'})
picker.addEventListener('change',()=>{result='';update()})
place('audit','leaseLog',()=>'<h2>臨時權限</h2>'+links(records(),r=>r.id+' · '+r.doc)+'<ol>'+audit.map(e=>'<li>'+esc(e)+'</li>').join('')+'</ol>')
Object.assign(p,{
  initial:{...base.initial,file:0},enter:sync,visit(s){sync(s);result=''},
  draw:s=>base.draw(s)+panel('文件範圍',extra(s)<0?'<p>請先在矩陣選取新增動作。</p>':seg(s,'file',files[extra(s)],'僅限一份文件')),
  change(s,k){base.change(s,k);if(k==='user'){s.source=String(role(s.user).levels);s.file=0}},
  issue(s){
    const problem=base.issue(s)
    if(problem)return problem
    if(liveGrant(s.user,extra(s),s.file))return ['這份文件已有授權。','查看另一份文件',{file:1-s.file},'file']
  },
  reviewIssue(s){return base.reviewIssue(s)||p.issue(s)},
  summary:s=>s.info||[...base.summary(s),['限定文件',subject(s)],['到期',pad(hour+s.hours)+':00']],
  apply(r){
    const item=extra(r)
    r.info=p.summary(r);r.id='G-'+(91+grants.length);r.doc=subject(r)
    const title=r.id+' · '+role(r.user).name+' · '+r.doc
    grants.push({id:r.id,title,user:r.user,item,file:r.file,end:hour+r.hours,level:r.levels[item],source:r.source})
    audit.unshift(title+' · 開放 '+r.hours+' 小時')
    picker.value=members[r.user]
  },
  reopen(s){delete s.info;delete s.id;delete s.doc;s.file=1-s.file;sync(s)},
  receipt:r=>line(r.info.slice(-2)),
  after:()=>jump('preview','試用臨時權限'),
  reset(){grants.length=0;audit.length=0;hour=9;result=''}
})
