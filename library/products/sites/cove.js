// The return destination and this device's trust have independent lifetimes.
const stays=[
  ['海灣別館','雙人海景房　／　6 月 18 至 20 日','抵達日 15:00 開放入住，在露台享用迎賓冰茶。隔天 08:30 於南側石階集合，步行前往港邊市集。','C18','馬公港','步行 8 分鐘'],
  ['西嶼小屋','庭院套房　／　8 月 6 至 8 日','入住前將行李放在榕樹旁的行李房。隔天 06:20 在廊下等候潮間帶嚮導。','W06','外垵站','接駁車 12 分鐘']
]
const known=new Map([['M3','舊手機 · 台中'],['K6','家用電腦 · 台北']])
let target=0,shared=false,blocked=false,log=[]
function lock(){
  active=shared=false;ctx.clearAccess()
  $('#private').hidden=true;$('#locked').hidden=false
  draft().days=0
}
const login=i=>{target=+i;open({days:0,rejected:blocked,validated:false})}
function trip(){
  if(!active)return ''
  const [hotel,room,body,id,pier,travel]=stays[target]
  $('#private h2').textContent=hotel+'　·　兩晚'
  const copy=$('#private').querySelectorAll('p')
  copy[0].textContent=room;copy[1].textContent=body
  return `<div class="stack">${fields([['訂房代號',id],['抵達',pier],['交通',travel]])}
    ${button('trip:'+(1-target),'查看另一趟 · '+stays[1-target][3])}
    <article class="stack">${msg('信任裝置',shared?'共用平板 · 離開此頁即鎖定':'私人裝置 · 撤銷後下次需重新驗證')}
    ${[...known].map(([k,v])=>`<div class="head">${v} · ${k}${button('revoke:'+k,'撤銷 '+k)}</div>`).join('')||'目前沒有已信任的裝置。'}
    <output>${log.slice(-3).reverse().join(' ／ ')||'沒有新活動'}</output></article></div>`
}
place('stay','journey',trip,{
  trip(i){target=+i},
  revoke(k){if(known.delete(k))log.push(k+' 已撤銷信任')}
},{where:'#out',before:true,label:'行程與已信任的裝置'})
place('stay','unlock',()=>active?'':button('login','重新驗證訂房 '+stays[target][3]),{login:()=>login(target)},{where:'#locked',after:true})
place('home','destination',()=>`<h3>從訂房通知回來</h3><div class="row">${stays.map((r,i)=>button('login:'+i,'驗證 '+r[3])).join('')}</div>`,{login},{where:'#sign',after:true,label:'驗證裝置並返回行程',css:':host{width:min(100%,400px)}'})
Object.assign(p,{
  ready(){
    $('#sign').addEventListener('submit',()=>{if(active)shared=false})
    $('#activate').addEventListener('click',()=>{known.clear();lock();log.push('已重設密碼並清除信任')})
  },
  enter(s){s.rejected=blocked;if(shared&&location.hash.startsWith('#workbench'))lock()},
  visit(s,key){if(shared&&key!=='#stay')lock()},
  click(s,key){if(key==='deny')blocked=true;return base.click(s,key)},
  issue(s){
    const fail=base.issue(s)
    if(fail)fail[2]=v=>{blocked=true;Object.assign(v,{device:0,days:0,rejected:true})}
    return fail
  },
  summary:s=>[...base.summary(s),['返回訂房',stays[s.target??target][3]]],
  save(r,s){
    r.target=target;blocked=s.rejected;active=true;shared=!s.device
    if(s.device===1&&s.days)known.set('A7','個人筆電 · 台北 · 7 天')
    log.push((shared?'C2 共用平板':'A7 個人筆電')+' · 已登入')
  },
  after:()=>jump('stay','回到我的旅程'),
  reset(){lock();target=0}
})
