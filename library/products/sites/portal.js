let visitId=1,expired=false,selection=null,preference=null
const requests=[]
const tools=[
  [['封面修訂 · v12','檢視兩張封面及退件註記'],['春季導覽','4 / 6 項完成 · 等待燙金樣張'],['製作小組','原稿 · 莊明　校樣 · 顧芸']],
  [['橋面配置 D-06','核對跨距及立面尺寸'],['第 18 週','西側橋台查驗 · 4 件已結案'],['本週工時','現場 24 小時 · 製圖 6 小時']]
]
function disconnect(){
  ctx.clearAccess();selection=null;account=null
  $('#allowed').hidden=true;$('#products').replaceChildren()
}
function changeTeam(s,index){
  disconnect();s.org=index;s.role=0;s.remember=false
  team=teams[index];$('#org').value=team.code;setup()
}
function resend(){expired=false;visitId++}
const roleId=()=>Number($('#who').value==='guest')
const permitted=(i,j)=>account&&teams.indexOf(team)===i&&(!j||account==='staff')
function sendRequest(s){
  if(s.org!==s.destination||!s.role||!s.tool||expired)return
  const id=s.org+'-'+s.tool
  if(!requests.some(r=>r.id===id))requests.push({id,org:s.org,tool:s.tool,ref:visitId})
}
place('sso','invited',()=>{
  const s=draft()
  return `<div class="stack">${msg('應用邀請 '+visitId,s.destination!==s.org?'這是另一個組織，請先核對邀請。':team.tools[s.tool])}
    ${button('verify','比對邀請與登入身分')}</div>`
},{verify(){open({role:roleId()})}},{where:'#consent',before:true})
place('apps','desk',()=>{
  if(!account)return ''
  const i=teams.indexOf(team),j=selection
  const q=requests.filter(r=>r.org===i)
  const [title,desc]=j!=null&&permitted(i,j)?tools[i][j]:['','']
  return `<div class="stack"><div class="row">${team.tools.map((n,k)=>permitted(i,k)?button('view:'+i+':'+k,n):'').join('')}</div>
    ${title?'<article><small>'+team.tools[j]+'</small>'+msg(title,desc)+'</article>':''}
    ${q.length?fields(q.map(r=>['申請 #'+r.ref,team.tools[r.tool]+' · 待審'])):''}
    ${button('switch','改用'+teams[1-i].name)}</div>`
},{
  view(org,k){if(permitted(+org,+k))selection=+k},
  switch(){changeTeam(draft(),1-teams.indexOf(team));location.hash='sso'}
},{where:'#exit',before:true,label:'目前組織的工作項目'})
place('guide','requests',()=>!requests.length?'':fields(requests.map(r=>['申請 #'+r.ref,teams[r.org].name+' · '+teams[r.org].tools[r.tool]+' / 待審']))+button('resume','返回最近一筆申請'),{
  resume(){const r=requests.at(-1);changeTeam(draft(),r.org);open({role:1,destination:r.org,tool:r.tool})}
},{label:'示範申請回條'})
Object.assign(p,{
  ready(){
    $('#who').addEventListener('change',()=>{disconnect();draft().role=roleId()})
    $('#consent').addEventListener('click',()=>{selection=0})
  },
  visit(s,key){
    if(key==='#sso'){
      disconnect();s.org=teams.indexOf(team);s.role=roleId()
      if(s.org===s.destination)s.tool=clamp(s.tool,0,2)
    }
  },
  enter(s){base.enter(s);if(ctx.route()==='#sso')s.role=roleId()},
  change(s,key){
    if(['org','role','tool','destination'].includes(key))ctx.clearAccess()
    if(key==='org'||key==='role')disconnect()
    if(key==='destination'||key==='tool')resend()
  },
  draw(s){
    const pending=requests.some(r=>r.id===s.org+'-'+s.tool)
    return base.draw(s).replace('0214',String(visitId).padStart(4,'0'))+
      panel('邀請狀態',expired?action('resend','重新發送邀請'):action('expire','模擬邀請到期')+
        (s.role&&s.org===s.destination&&s.tool?(pending?' 已申請存取 · 待審 '+jump('guide','查看申請'):action('request','申請此應用的權限')):''))
  },
  click(s,key){
    if(key==='expire')expired=true
    if(key==='resend')resend()
    if(key==='request')sendRequest(s)
  },
  issue(s){
    if(s.org!==s.destination)return base.issue(s)
    if(expired)return ['本封邀請已到期。','重發到原組織',resend,'org']
    return base.issue(s)
  },
  reviewIssue(s){return this.issue(s)},
  save(r,s){
    team=teams[s.org];$('#org').value=team.code;setup()
    account=s.role?'guest':'staff';$('#who').value=account;role()
    selection=s.tool;preference=s.remember?s.org:null
    s.fromOrg=s.org
  },
  after:r=>base.after(r)+jump('apps','進入受邀應用'),
  reset(){
    disconnect();expired=false
    team=teams[preference??0];$('#org').value=preference==null?'':team.code;setup()
  }
})
