const left=[20,30,15],extended=new Set(),history=[[],[],[]]
let allow=null,slot=0,denied=''
function remaining(i){return left[i]+' 分鐘'}
function extend(i){
  if(extended.has(i))return
  extended.add(i);left[i]+=15;history[i].push('家長核准一次延時 15 分鐘')
  denied=''
}
function pause(){
  allow=null;unlocked=false;typed=draft().pin='';display();read();ctx.clearAccess()
}
function chooseReader(s,i){
  pause();current=i;s.reader=i;s.page=positions[i];s.pin=''
  denied='';display()
}
function stop(){
  history[current].push('暫停在第 '+(positions[current]+1)+' 章')
  pause();location.hash='profiles'
}
function consume(){
  if(!unlocked||!left[current])return
  const minutes=Math.min(5,left[current],slot)
  left[current]-=minutes;slot-=minutes
  history[current].push('閱讀 '+minutes+' 分鐘 · 第 '+(positions[current]+1)+' 章')
  if(!slot||!left[current]){
    denied='本次閱讀已結束，剩餘 '+remaining(current)+'。請重新驗證。'
    pause()
  }
}
place('library','clock',()=>unlocked?
  `<div class="stack">${fields([['本次還可讀',slot+' 分鐘'],['今日剩餘',remaining(current)]])}
    <div class="row">${button('tick','模擬讀 5 分鐘')}${button('pause','暫停並換人')}</div>
    <article><h3>最近閱讀</h3>${history[current].slice(-4).reverse().map(x=>'<p>'+x+'</p>').join('')||'今天第一次閱讀'}</article></div>`:
  denied?`<output>${denied}</output>${button('more','安排下一次閱讀')}`:'',{
    tick:consume,pause:stop,more(){open({page:positions[current],reader:current,pin:''})}
  },{where:'#locked',after:true,label:'閱讀計時與暫停'})
place('profiles','family-time',()=>fields(readers.map(([name],i)=>[name,remaining(i)+(extended.has(i)?' · 已延時':'')])),{},{where:'#readers',after:true,label:'今天剩餘時間'})
Object.assign(p,{
  ready(){
    document.addEventListener('click',e=>{
      if(e.target.closest('[data-profile]'))chooseReader(draft(),current)
      if(e.target.closest('#next,#prev'))draft().page=positions[current]
    })
  },
  enter(s){if(s.reader!==current)chooseReader(s,current);s.page=positions[s.reader];s.pin=''},
  visit(s,key){
    s.pin=''
    if(key==='#library'){
      if(allow===current){unlocked=true;allow=null}
      else if(unlocked)slot=left[current]
      if(!left[current]){unlocked=false;denied='今天的時間已用完。'}
      read()
    }else allow=null
  },
  change(s,key){
    if(key==='reader')chooseReader(s,s.reader)
    if(key==='duration')s.pin=''
  },
  draw(s){
    const i=s.reader
    return base.draw(s).replace(/剩下 \d+ 分鐘/,'剩下 '+remaining(i))+
      panel('今晚的安排',fields([['上次書籤','第 '+(positions[i]+1)+' 章'],['還可使用',remaining(i)]])+(
        extended.has(i)?'<p>今天的家長延時已使用。</p>':action('extend','示範家長批准延長 15 分鐘')))
  },
  click(s,key){if(key==='extend'){extend(s.reader);s.pin=''}},
  issue(s){
    const i=s.reader
    if(s.duration>left[i]){
      const n=[30,20,15,10].find(v=>v<=left[i])
      return n?['超過'+readers[i][0]+'剩下的閱讀時間。','改為 '+n+' 分鐘並重新解鎖',{duration:n,pin:''},'pin']:
        ['沒有足夠的閱讀時間。',extended.has(i)?'回到讀者選單':'示範家長延長一次',v=>{if(extended.has(i))location.hash='profiles';else{extend(i);v.pin='';v.duration=15}},'pin']
    }
    if(s.pin!==readers[i][1])return ['請使用'+readers[i][0]+'的四位數練習 PIN。','重新輸入',null,'pin']
  },
  reviewIssue(s){return this.issue(s)},
  save(r,s){base.save(r,s);allow=current=s.reader;positions[current]=s.page;slot=s.duration;denied='';display()},
  after:()=>jump('library','打開書架繼續讀'),
  reset(){pause();denied=''}
})
