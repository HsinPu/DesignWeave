const {agents}=base
const timings=letters.map((m,i)=>({total:[42,65,96,33][i],waiting:[12,20,48,0][i],closed:m.closed?1:0,reopened:0}))
const currentId=()=>letters.indexOf(current)
const stamp=i=>'SUN-'+(407+i)
function privateNotes(s){
  const notes=letters.flatMap((m,i)=>[m.drafts.private,...m.messages.filter(v=>v.by==='team').map(v=>v.text),s?.['note'+i]||''])
  return [...new Set(notes.flatMap(t=>t.split('\n')).map(t=>t.trim()).filter(Boolean))].sort((a,b)=>b.length-a.length)
}
function clean(value,s){
  let text=value.split('\n').filter(t=>!t.includes('【內部】')).join('\n')
  for(const note of privateNotes(s))text=text.replaceAll(note,'')
  return text.trim()
}
function applyDraft(s){
  const i=currentId()
  s.msg=i
  if(current.drafts.public)s['reply'+i]=current.drafts.public
  const note=current.drafts.private||current.messages.filter(t=>t.by==='team').at(-1)?.text
  if(note)s['note'+i]=note
  if(agents.includes(current.agent))s.agent=agents.indexOf(current.agent)
}
const preview=s=>`<div class="customer"><small>顧客將看到的文字</small><p>${esc(clean(s['reply'+s.msg],s)||'尚未填寫')}</p></div>`
const redraw=place('thread','handling',()=>{
  const i=currentId(),v=timings[i],messages=current.messages.filter(m=>m.by!=='team')
  return `<div class="stack"><h3>${stamp(i)} · ${current.agent}</h3>
    ${fields([['經過',v.total+' 分鐘'],['等候顧客',v.waiting+' 分鐘'],['處理時間',v.total-v.waiting+' 分鐘']])}
    ${current.closed?'已結案，重新開啟後可再交接。':`<div class="row">${button('work','處理 5 分鐘')}${button('wait','等候 15 分鐘')}${button('pass','核對交接與回覆')}</div>`}
    <article><h3>顧客端對話</h3>${messages.map(m=>`<p>${m.by==='visitor'?'來信':'回覆'}　${esc(m.text)}</p>`).join('')}</article>
    ${jump('report','查看本週工時')}</div>`
},{
  work(){timings[currentId()].total+=5},
  wait(){const v=timings[currentId()];v.total+=15;v.waiting+=15},
  pass(){applyDraft(draft());open({})}
},{where:'#status',after:true,label:'處理時間與外部對話'})
place('report','weekly',()=>`<div class="stack">${msg('本週 · '+letters.length+' 張案件','以來信編號計一次。工時為處理中經過的時間扣除等候顧客的分鐘，結案期間不計時。')}
  ${letters.map((m,i)=>`<div class="head">${button('thread:'+i,stamp(i)+' · '+m.name)}
    <span>${timings[i].total-timings[i].waiting} 分鐘 · 重開 ${timings[i].reopened} 次 · ${m.closed?'結案':'處理中'}</span></div>`).join('')}
  <article><h3>內部交接紀錄</h3>${links(records(),r=>stamp(r.msg)+' · '+agents[r.agent])}</article></div>`,{
  thread(i){current=letters[+i];channel='public';thread();location.hash='thread'}
},{where:'#loads',after:true})
Object.assign(p,{
  ready(){
    $('#agent').add(new Option('子寧','子寧'))
    $('#agent').addEventListener('change',redraw)
    $('#resolve').addEventListener('click',()=>{
      const v=timings[currentId()]
      if(current.closed)v.closed++
      else v.reopened++
      redraw()
    })
    $('#reply').addEventListener('submit',e=>{
      const value=$('#draft').value
      if(channel==='public'&&clean(value,draft())!==value.trim()){
        e.preventDefault();e.stopImmediatePropagation()
        $('#status').textContent='含內部便條，已阻擋。請使用交接檢查。'
      }
    },true)
    $('#reply').addEventListener('submit',redraw)
  },
  enter(s,key){if(key==='#thread')applyDraft(s)},
  visit(s,key){
    if(key==='#report'){
      refresh()
      const count=letters.filter(m=>!m.closed&&m.agent==='子寧').length
      if(count)$('#loads').insertAdjacentHTML('beforeend','<p>子寧<b>'+count+' 封</b></p>')
    }
  },
  change(s,key){
    if(key==='msg'){
      const m=letters[s.msg]
      if(agents.includes(m.agent))s.agent=agents.indexOf(m.agent)
      if(m.drafts.public)s['reply'+s.msg]=m.drafts.public
    }
  },
  draw(s){
    return base.draw(s).replace(/<div class="customer">[\s\S]*?<\/div>/,()=>preview(s))+
      panel('處理紀錄 · '+stamp(s.msg),line(letters[s.msg].messages.map(v=>[v.by==='team'?'內部':v.by==='agent'?'回覆':'來信',v.text]))+
        '<small>交接檔含內部摘要，僅供團隊使用。錯貼檢查比對內部標記和已知便條，不會判讀改寫後的語意。</small>')
  },
  issue(s){
    const m=letters[s.msg],k='reply'+s.msg
    if(m.closed)return ['這張案件已結案。','開啟原信件',()=>{current=m;thread();location.hash='thread'},'msg']
    const fail=base.issue(s)
    if(fail)return fail
    if(clean(s[k],s)!==s[k].trim())return ['回覆含有內部便條。','僅保留顧客回覆',{[k]:clean(s[k],s)},k]
  },
  reviewIssue(s){return this.issue(s)},
  proof:preview,
  save(r){
    const m=current=letters[r.msg],note=r['note'+r.msg].trim()
    m.agent=agents[r.agent]
    if(note&&m.messages.filter(v=>v.by==='team').at(-1)?.text!==note)m.messages.push({by:'team',text:note})
    m.drafts.public=r['reply'+r.msg];m.drafts.private=''
    channel='public';thread()
  },
  after:()=>jump('thread','回到對話並確認模擬回覆')
})
