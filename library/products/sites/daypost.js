// Demonstration clock. Delivery order can differ from issuance order.
const letters=[
  ['週三攝影散步','社區編輯室','請在週二前確認集合點。帶一部相機，09:30 在橋下碰面，雨天改到二樓展廳。'],
  ['校對第 18 期封面','排版小組','扉頁已經換成新版書名。請檢查封面日期及背面的取件時間，下午一起送印。'],
  ['取回借出的畫冊','資料室','借閱的兩本攝影集已放到入口寄物櫃。週五閉館前可帶走，也可以回信續借。']
]
let now=0,serial=0,inbox=[],note='',blocks=[],target=0,done=[],delayed=false
const time=n=>clock(540+n)
const newest=()=>inbox.at(-1)
const expired=()=>!!newest()&&newest().end<=now
const limited=()=>inbox.filter(m=>m.at>now-5).length>=3
const waiting=()=>newest()?.arrival>now
const codeOf=m=>String(413861+m.n)
function update(){
  const m=newest()
  $('#sent').textContent=!m?'先領取一封示範信。':expired()?'信件已到期，請重新寄送。':waiting()?'郵件傳送中。':recipient+'　示範驗證碼 '+codeOf(m)
  $('#verify').hidden=!m
  $('#again').disabled=limited()
  $('#mailbox').hidden=!active
  $('#account').textContent=active||'請先登入示範信箱。'
  for(const view of blocks)view.refresh()
}
function revoke(s){
  s.typed='';s.validated=false;s.old='';inbox=[]
  code='';recipient='';$('#otp').value='';$('#error').textContent=''
}
function leave(s){
  revoke(s);active='';done=[];note='';target=0
  $('#mailbox details').open=false
  update()
}
function request(s,late=false){
  if(limited()){note='五分鐘內最多三封。請先推進時間。';update();return}
  const item={at:now,end:now+5,arrival:now+(late?2:0),n:++serial}
  recipient=$('#recipient').value;code=''
  inbox.push(item)
  s.typed='';s.validated=false;s.seq=item.n-1
  $('#otp').value='';$('#error').textContent=''
  note=late?'模擬郵路延遲兩分鐘。':'已簽發第 '+serial+' 封。'
  update()
}
function check(s,value){
  if(!newest()||newest().n!==s.seq+1||recipient!==$('#recipient').value)return '請重新領取信件。'
  if(expired())return '驗證碼已到期。'
  if(waiting())return '信件傳送中。'
  if(value!==codeOf(newest()))return inbox.some(m=>codeOf(m)===value)?'這是重發之前的舊碼。':'請使用最新的一組。'
}
function finish(s){
  active=s.use?'':recipient
  revoke(s);update()
  $('#sent').textContent='驗證碼已使用，請重新領取。'
}
function timeline(task=false){
  const click=task?action:button
  return `<div class="stack"><div class="head"><h3>投遞紀錄　${time(now)}</h3>${click('tick','推進 1 分鐘')}${click('expire','推進 5 分鐘')}</div>
    <small>以下使用模擬時鐘。有效期限為簽發後 5 分鐘，到期當下失效。5 分鐘內最多發送 3 封，重發後僅最新一封有效。</small>
    <div role="status">${esc(note)}</div>${line(inbox.slice().sort((a,b)=>b.arrival-a.arrival||b.n-a.n).slice(0,5).map(m=>[
      '第 '+m.n+' 封 · '+time(m.at)+' 發出',
      time(m.arrival)+(m.arrival>now?' 預計抵達':' 收到 · '+codeOf(m))+' ／ '+(now>=m.end?'已到期':m!==newest()?'已撤銷':time(m.end)+' 到期')
    ]))}</div>`
}
const advance=n=>{now+=n;note=limited()?'目前達到重發上限。':'已推進至 '+time(now);update()}
const actions={tick(){advance(1)},expire(){advance(5)}}
function switchTo(s,index){
  leave(s);ctx.clearAccess()
  s.address=index;s.use=0
  $('#recipient').selectedIndex=index
}
Object.assign(p,{
  ready(){
    blocks.push(port('#send','invite',()=>`<div class="stack"><label>登入後處理<select data-key="letter">${options(letters.map(l=>l[0]),target)}</select></label>
      <label class="row"><input data-key="delay" type="checkbox" ${delayed?'checked':''}>模擬第一封延遲 2 分鐘</label></div>`,{
      change(k,el){if(k==='letter')target=+el.value;else delayed=el.checked}
    },{before:true,label:'待辦信件'}))
    blocks.push(port('#verify','timeline',()=>inbox.length?timeline():'',actions,{after:true,label:'收件狀態'}))
    blocks.push(port('#mailbox details','letter',()=>{
      if(!active)return ''
      const [title,from,body]=letters[target]
      return `<div class="stack"><div class="row">${letters.map(([l],i)=>button('read:'+i,(done.includes(i)?'✓ ':'')+l)).join('')}</div>
      <article><small>${from}　/　待辦 ${target+1}</small><h2>${title}</h2><p>${body}</p></article>
      ${button('done',done.includes(target)?'標記為待辦':'標記已完成')}</div>`
    },{read(i){target=+i},done(){done=toggle(done,target)}},{before:true,label:'我的待辦'}))
    $('#send').onclick=()=>{request(draft(),delayed&&!inbox.length);location.hash='code'}
    $('#again').onclick=()=>{request(draft());$('#otp').focus()}
    $('#verify').onsubmit=e=>{
      e.preventDefault()
      const s=draft(),failure=check(s,$('#otp').value)
      $('#otp').value=''
      if(failure){
        $('#error').textContent=expired()||waiting()?failure:'驗證碼不符，請使用最新的一組。'
        $('#otp').focus()
        return
      }
      s.use=0;finish(s);location.hash='letters'
    }
  },
  enter(s){
    const index=$('#recipient').selectedIndex
    if(s.address!==index)switchTo(s,index)
    if(location.hash.startsWith('#workbench')&&!newest())request(s,delayed)
  },
  visit(s){s.typed='';update()},
  change(s,key){
    if(key==='address'){switchTo(s,s.address);request(s)}
  },
  draw(s){
    const view=base.draw(s)
    const body=waiting()||expired()||!newest()?view.replace(/<strong class="mono">.*?<\/strong>/,'<strong class="mono">尚無有效碼</strong>'):view
    return body+panel('最近的郵件',timeline(true))
  },
  click(s,cmd){
    if(Object.hasOwn(actions,cmd)){actions[cmd]();s.validated=false;return}
    if(cmd==='resend'){request(s);return note}
    if(cmd==='copy-mail'&&newest()&&!expired()&&!waiting())s.typed=codeOf(newest())
  },
  issue(s){
    const error=check(s,s.typed)
    if(!error)return
    if(!newest()||expired())return [error,'重新簽發',v=>request(v),'typed']
    if(waiting())return [error,'等到信件送達',()=>advance(newest().arrival-now),'typed']
    return [error,'填入最新碼',{typed:codeOf(newest())},'typed']
  },
  reviewIssue(s){return this.issue(s)},
  summary:s=>[...base.summary(s),['目標',s.use?'訂閱收件確認':letters[s.letter??target][0]]],
  save(r,s){r.typed='';r.old='';r.letter=target;finish(s)},
  after:r=>r.use?'訂閱信箱已確認。':jump('letters','回到待辦信件'),
  reset(){leave(draft());delayed=false;$('#recipient').selectedIndex=0;update()}
})
