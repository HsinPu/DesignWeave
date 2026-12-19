(() => {
  'use strict'
  const {registry,icon,action,choice,seg,select,num,range,input,area,tick,pill,facts,meter,line,
    live,feature,photo,cover,money,pad,clock,svg,table,panel,split,sum,round,toggle,move,clamp,esc}=studio
  const primary=text=>action('review',text+icon('next'),'primary')

  const topics=['想吸引誰','可以做什麼','先試試看']
  const notes=[
    ['下班太晚，沒有安靜地方看書的人。','安'],['想找人一起讀劇本的夜貓子。','薇'],['凌晨發車前的旅人','林'],
    ['每週三的深夜朗讀會','林'],['借一盞小桌燈，選一張自己的書桌。','安'],['選書交換機！留一本，帶走一本。','薇'],
    ['徵集二十位試讀員','薇'],['先試開一個週五，記錄入館時間。','林'],['做一張安靜區地圖。','安']
  ]
  const votes=(s,i)=>s.ballot.filter(n=>n===i).length
  const priority=s=>notes.map((_,i)=>i).filter(i=>votes(s,i)).sort((a,b)=>votes(s,b)-votes(s,a)||s.ballot.indexOf(a)-s.ballot.indexOf(b))
  const decided=s=>priority(s)[0]
  const ranked=s=>line(priority(s).map(i=>[notes[i][0],votes(s,i)+' 點']))
  const sticky=(s,i)=>`<article class="sticky tone-${i%4}"><div class="row"><b>${notes[i][1]}　·　${pad(i+1)}</b>
    ${action('undo:'+i,'−','',`aria-label="移除便條 ${i+1} 一點" ${votes(s,i)?'':'disabled'}`)}<strong>${votes(s,i)}</strong>
    ${action('vote:'+i,'＋','',`aria-label="投給便條 ${i+1} 一點"`)}</div>
    <p>${notes[i][0]}</p>${select(s,'col'+i,'主題',topics)}</article>`
  registry.noteboard={
    custom:true,icon:'grid',kicker:'STICKY　/　深夜圖書館',steps:['分組投票','結論','討論紀錄'],cta:'收票',commit:'保存討論決議',
    initial:{ballot:[3,3,8,1],owner:0,...Object.fromEntries(notes.map((_,i)=>['col'+i,Math.floor(i/3)]))},
    draw(s){
      const spent=s.ballot.length
      return `<div class="board-top row">${feature('STICKY　/　ROUND 02','深夜圖書館','每人五點，可投給同一張便條。同票依本輪投票先後排序。')}
        <div class="row">${pill('已投 '+spent+' / 5 點',spent>5?'bad':'')}${action('clear-ballot','清除本輪')}${primary('收票')}</div></div>
        <div class="sticky-wall">${topics.map((v,i)=>`<section class="stack"><h2>0${i+1}　${v}</h2>
          ${notes.map((_,j)=>s['col'+j]===i?sticky(s,j):'').join('')||'<p>還沒有便條</p>'}</section>`).join('')}</div>`
    },
    click(s,cmd,[v]){
      if(cmd==='vote')s.ballot.push(+v)
      if(cmd==='undo'&&s.ballot.includes(+v))s.ballot.splice(s.ballot.lastIndexOf(+v),1)
      if(cmd==='clear-ballot')s.ballot=[]
    },
    issue(s){
      if(!s.ballot.length)return ['至少投下一點，才有討論結果。','投給第一張',{ballot:[0]}]
      if(s.ballot.length>5)return ['投票超出五點。','收回最後 '+(s.ballot.length-5)+' 點',v=>{v.ballot=v.ballot.slice(0,5)}]
    },
    proof:ranked,summary:s=>[['優先討論',notes[decided(s)][0]],['主題',topics[s['col'+decided(s)]]],['得票',votes(s,decided(s))+' 點'],['記錄人',['安','薇','林'][s.owner]]],
    review:s=>seg(s,'owner',['安','薇','林'],'記錄人')+line(topics.map((name,i)=>[name,notes.filter((_,j)=>s['col'+j]===i).length+' 張'])),
    export:s=>({board:notes.map(([text],i)=>({text,column:topics[s['col'+i]],votes:votes(s,i)}))})
  }

  const edits=[
    ['標題','一條河的兩種時間','潮水與鐘聲之間'],
    ['開場','清晨，市場裡已經有很多人了。','五點半，第一台載滿冰塊的貨車開進市場。'],
    ['人物','阿春在這裡賣了很久的魚。','從母親手裡接過攤位後，阿春又在這裡站了二十年。'],
    ['轉折','另外一邊的渡船也開始工作。','河對岸，第一班渡船鳴笛，把魚販的喊聲截成兩半。'],
    ['結尾','過了中午，這裡就安靜下來了。','正午的鐘敲完，碼頭只剩潮聲。']
  ]
  const decisions=['採左欄','採右欄','手動合併']
  const chosenText=(s,i)=>s['take'+i]===2?s['merged'+i].trim():edits[i][s['take'+i]+1]
  const article=s=>edits.map((_,i)=>chosenText(s,i))
  const manuscript=s=>`<article class="manuscript stack"><h2>${esc(chosenText(s,0))}</h2>${article(s).slice(1).map(p=>`<p>${esc(p)}</p>`).join('')}</article>`
  registry.diffdesk={
    dark:true,icon:'layers',kicker:'DIFFDESK　/　河畔市場　V.04',steps:['比對','整合稿','版本紀錄'],cta:'看整合稿',commit:'另存整合稿',format:'TXT',
    initial:{row:1,by:'編輯小組',...Object.fromEntries(edits.flatMap((_,i)=>[['take'+i,i===0?0:1],['merged'+i,'']]))},
    draw(s){
      const i=s.row
      return `<div class="editor-pair"><aside class="stack tight"><h2>段落</h2>
        ${edits.map(([name],j)=>choice('row',j,i,`<b>0${j+1}　${name}</b><small>${decisions[s['take'+j]]}</small>`,'edit-index')).join('')}</aside>
        <section class="stack diff-copy">
        <div class="two">${['原稿','二校'].map((name,j)=>`<article class="variant"><small>0${j+1}　${name}</small>
          <p>${edits[i][j+1]}</p>${choice('take'+i,j,s['take'+i],decisions[j])}</article>`).join('')}</div>
        <div class="row"><h2>${edits[i][0]}　·　採用文字</h2>${choice('take'+i,2,s['take'+i],'手動合併')}</div>
        ${s['take'+i]===2?area(s,'merged'+i,'編輯合併結果',350,4):`<p class="final-copy">${esc(chosenText(s,i))}</p>`}
        <div class="row">${action('before','上一段','',i?'':'disabled')}${action('after','下一段','',i<4?'':'disabled')}</div>
        </section>${live(manuscript(s),'diff-preview')}</div>`
    },
    click(s,cmd){s.row=clamp(s.row+(cmd==='after'?1:-1),0,4)},
    issue(s){
      const j=article(s).findIndex(v=>!v)
      if(j>=0)return [edits[j][0]+'的合併內容尚未完成。','回到這一段',{row:j},'merged'+j]
    },
    proof:manuscript,
    summary:s=>[['標題',article(s)[0]],['內文',article(s).slice(1).join('').length+' 字'],['合併',edits.filter((_,i)=>s['take'+i]===2).length+' 段'],['署名',s.by||'佚名']],
    review:s=>input(s,'by','稿件署名',38)+line(edits.map(([name],i)=>[name,decisions[s['take'+i]]])),
    file:s=>({ext:'txt',type:'text/plain;charset=utf-8',body:article(s).join('\n\n')+'\n\n'+(s.by||'佚名')+'\n'})
  }

  const habits=[['喝一杯溫水',5],['走路去買早餐',15],['讀書二十分鐘',20],['和狗狗散步',25],['手寫三件好事',10]]
  const weekdays=[...'一二三四五六日']
  const daySum=(s,d)=>sum(habits.map(([,mins],i)=>s.plans[i].includes(d)?mins:0))
  const weekText=s=>line(weekdays.map((name,d)=>['週'+name+' · '+daySum(s,d)+' 分',habits.filter((_,i)=>s.plans[i].includes(d)).map(h=>h[0]).join('、')||'休息']))
  const overloaded=s=>weekdays.findIndex((_,d)=>daySum(s,d)>s.budget)
  const habitBars=s=>`<div class="week-bars">${weekdays.map((name,d)=>`<div>
    <strong class="${daySum(s,d)>s.budget?'bad':''}">${daySum(s,d)}</strong>
    <div>${habits.map(([,n],i)=>s.plans[i].includes(d)?`<i class="ink-${i}" style="height:${n/75*100}%"></i>`:'').join('')}</div>
    <small>週${name}</small></div>`).join('')}</div>`
  const weekTotal=s=>sum(weekdays.map((_,d)=>daySum(s,d)))
  registry.habitbox={
    icon:'calendar',kicker:'MELLOW　/　生活手帳',steps:['安排一週','核對日程','習慣清單'],cta:'排好一週',commit:'保存習慣表',
    initial:{budget:45,plans:[[0,1,2,3,4,5,6],[0,2,4],[1,3,5],[0,2,4],[1,3,6]],focus:2},
    draw(s){
      return split(`<div class="habit-week"><div class="week-row"><span>每次時間</span>${weekdays.map(v=>`<b>${v}</b>`).join('')}</div>
        ${habits.map(([h,n],i)=>`<div class="week-row"><div><b>${h}</b><small>${n} 分鐘</small></div>${weekdays.map((v,d)=>{
          const on=s.plans[i].includes(d)
          return action('mark:'+i+':'+d,on?'✓':'＋','ink-'+i,`aria-pressed="${on}" aria-label="週${v} ${h}"`)
        }).join('')}</div>`).join('')}
        <div class="week-row"><b>合計</b>${weekdays.map((_,d)=>`<strong class="${daySum(s,d)>s.budget?'bad':''}">${daySum(s,d)}</strong>`).join('')}</div></div>`,
        panel('每天預留的時間',seg(s,'budget',[30,45,60,75].map(n=>[n,n+' 分']),'每日上限')+habitBars(s)+
          line([['一週總計',weekTotal(s)+' 分鐘'],['剩下空檔',s.budget*7-weekTotal(s)+' 分鐘']])+action('clear-week','清空這一週')))
    },
    click(s,cmd,[i,d]){
      if(cmd==='mark')s.plans[+i]=toggle(s.plans[+i],+d)
      if(cmd==='clear-week')s.plans=habits.map(()=>[])
    },
    issue(s){
      if(!weekTotal(s))return ['這週尚未排入習慣。','週一喝水',v=>v.plans[0]=[0]]
      const day=overloaded(s)
      if(day>=0){
        const note='週'+weekdays[day]+'超出每日時間。'
        const ordered=habits.map((_,i)=>i).filter(i=>s.plans[i].includes(day)).sort((a,b)=>habits[a][1]-habits[b][1])
        for(const i of ordered){
          const mins=habits[i][1]
          if(daySum(s,day)-mins>s.budget)continue
          const target=weekdays.findIndex((_,d)=>!s.plans[i].includes(d)&&daySum(s,d)+mins<=s.budget)
          if(target>=0)return [note,'將'+habits[i][0]+'移至週'+weekdays[target],v=>v.plans[i]=[...v.plans[i].filter(d=>d!==day),target]]
        }
        return [note,'改用下一級時間上限',{budget:s.budget+15},'budget']
      }
    },
    proof:weekText,summary:s=>[['這週重點',habits[s.focus][0]],['每日上限',s.budget+' 分鐘'],['總時間',weekTotal(s)+' 分鐘'],['重點天數',s.plans[s.focus].length+' 天']],
    prepare(s){if(!s.plans[s.focus].length)s.focus=s.plans.findIndex(v=>v.length)},
    review:s=>select(s,'focus','這週重點',habits.flatMap(([h],i)=>s.plans[i].length?[[i,h]]:[]))+habitBars(s),
    export:s=>({week:s.plans.map((days,i)=>({habit:habits[i][0],days:days.map(d=>'週'+weekdays[d])}))})
  }

  const places=[['榕樹園',109,97,30],['紅瓦館',338,180,45],['雲朵茶室',573,102,30],['河口書店',628,349,40],['水岸公園',118,390,35],['港邊食堂',385,428,60]]
  const edges=[[0,1,8],[1,2,10],[2,3,12],[3,5,7],[4,5,10],[0,4,13],[1,5,9],[1,3,14]]
  const closureNames=['全部開放','紅瓦館 → 河口書店','榕樹園 → 紅瓦館','港邊食堂 → 水岸公園']
  const closedIndex=s=>[-1,7,0,4][s.closed]
  function shortest(s,start,finish){
    const queue=[{at:start,minutes:0,via:[]}],seen=new Set()
    while(queue.length){
      queue.sort((a,b)=>a.minutes-b.minutes)
      const current=queue.shift()
      if(seen.has(current.at))continue
      seen.add(current.at)
      if(current.at===finish)return current
      edges.forEach(([from,to,duration],i)=>{
        if(s.detour&&i===closedIndex(s))return
        if(current.at!==from&&current.at!==to)return
        queue.push({at:from===current.at?to:from,minutes:current.minutes+duration,via:[...current.via,i]})
      })
    }
    throw Error('Disconnected street plan')
  }
  const legs=s=>s.route.slice(1).map((v,i)=>shortest(s,s.route[i],v))
  const distance=s=>sum(legs(s).map(v=>v.minutes))
  const blocked=s=>legs(s).some(v=>v.via.includes(closedIndex(s)))
  const mapView=s=>{
    const roads=legs(s).flatMap(leg=>leg.via)
    return svg(742,520,'河灣區步行示意圖，'+s.route.map(i=>places[i][0]).join('，'),
      `<rect width="742" height="520" fill="var(--soft)"/>
        <g stroke="var(--line)" stroke-width="6">
        ${Array.from({length:11},(_,i)=>`<path d="M${i*75-30} 0l100 520M0 ${i*53}l742 -90"/>`).join('')}</g>
        <path d="M-70 150Q180 290 140 525H-40Z M484 0l200 0v135H436Z" fill="var(--park)"/>
        <path d="M0 298Q273 200 430 285T755 226" stroke="var(--lake)" fill="none" stroke-width="61"/>
        ${edges.map(([a,b,n],i)=>{
          const [,x,y]=places[a],[,tx,ty]=places[b]
          const closed=closedIndex(s)===i
          return `<path d="M${x} ${y}L${tx} ${ty}" fill="none" stroke="${closed?'var(--bad)':roads.includes(i)?'var(--accent)':'var(--line)'}" stroke-width="${roads.includes(i)?9:6}" ${closed?'stroke-dasharray="9 8"':''}/>
          <g transform="translate(${(x+tx)/2} ${(y+ty)/2})"><rect x="-23" y="-14" width="46" height="26" rx="5" fill="var(--panel)"/>
          <text y="5" text-anchor="middle" style="font-size:17px">${closed?'封路':n}</text></g>`
        }).join('')}
        ${places.map(([name,x,y],i)=>`<g transform="translate(${x} ${y})">
          <rect x="-66" y="-22" width="132" height="44" rx="22" fill="var(--panel)" stroke="${s.route.includes(i)?'var(--accent)':'var(--control)'}" stroke-width="3"/>
          <text y="7" text-anchor="middle" style="font-size:19px;font-weight:bold">${s.route.includes(i)?s.route.indexOf(i)+1+' ':''}${name}</text></g>`).join('')}`,'street-map')
  }
  const selectedStops=s=>s.route.map(i=>places[i][0]).join(' → ')
  const staying=s=>sum(s.route.map(i=>places[i][3]))
  const itinerary=s=>line(s.route.map((i,j)=>{
    const start=s.begin+sum(s.route.slice(0,j).map(n=>places[n][3]))+sum(legs(s).slice(0,j).map(v=>v.minutes))
    return [places[i][0],clock(start)+' – '+clock(start+places[i][3])]
  }))
  registry.cartograph={
    icon:'pin',kicker:'PATHWAYS　/　河灣區',steps:['編排行程','路線卡','步行紀錄'],cta:'檢查路線',commit:'保存路線卡',
    initial:{route:[0,1,3],closed:0,detour:false,begin:540},
    draw(s){
      return split(mapView(s)+
        `<div class="row"><small>虛構街區　·　路段標示步行分鐘，虛線為封路區段。</small>${pill(blocked(s)?'經過封路區段':'路段開放',blocked(s)?'bad':'ok')}</div>`+
        facts(['停靠',s.route.length+' 站'],['步行',distance(s)+' 分'],['參觀',staying(s)+' 分']),
        panel('加入或移除地點',`<div class="stops">${places.map(([name],i)=>choice('stop',i,s.route.includes(i)?i:-1,name)).join('')}</div>`+
          select(s,'closed','封路情境',closureNames)+
          `<div class="stack tight">${s.route.map((i,j)=>`<div class="row stop-item"><b>${j+1}　${places[i][0]}</b>
          ${action('earlier:'+j,'往前一站','',`aria-label="將${places[i][0]}提前" ${j?'':'disabled'}`)}</div>`).join('')}</div>`+
          (s.detour?action('original-route','查看原路徑'):action('reroute','避開封路區段'))))
    },
    change(s,key){
      if(key==='stop')s.route=toggle(s.route,s.stop)
      if(key==='closed')s.detour=false
    },
    click(s,cmd,[v]){
      if(cmd==='earlier')move(s.route,+v,-1)
      else s.detour=cmd==='reroute'
    },
    issue(s){
      if(s.route.length<2)return ['需要兩個以上的停靠點。','補足地點',v=>v.route.push(...[0,1,2].filter(n=>!v.route.includes(n)).slice(0,2-v.route.length))]
      if(blocked(s))return ['原路線經過封路區段。','保留停靠順序並繞行',{detour:true}]
    },
    proof:mapView,
    summary:s=>[['停靠順序',selectedStops(s)],['出發',clock(s.begin)],['步行',distance(s)+' 分鐘'],['走法',s.detour?'繞行':'原路'],['總時間',distance(s)+staying(s)+' 分鐘']],
    review:s=>seg(s,'begin',[540,600,810].map(v=>[v,clock(v)]),'出發時間')+itinerary(s),
    export:s=>({legs:legs(s).map((leg,i)=>({
      from:places[s.route[i]][0],to:places[leg.at][0],minutes:leg.minutes,roads:leg.via.map(n=>edges[n].slice(0,2).map(k=>places[k][0]))
    }))})
  }

  const letters=[
    ['林子安','海報二校與展場字級','展覽組',true],['王秋','下週的場勘時間','場務',false],
    ['簡樂','展場平面圖更新','展覽組',false],['蘇斐','四月讀書會筆記','讀書會',false],
    ['陳彥','展場設備核銷通知','場務',false],['簡樂','展覽導覽第一版','展覽組',true],['蘇斐','讀書會的展場集合點','讀書會',false]
  ]
  const allowed=s=>s.pattern.trim().toLocaleLowerCase()
  const matches=(s,i)=>!!allowed(s)&&letters[i][s.by].toLocaleLowerCase().includes(allowed(s))
  const hits=s=>letters.flatMap((v,i)=>matches(s,i)&&!(s.protect&&v[3])?[i]:[])
  const labels=['專案','待跟進','留存']
  const preview=s=>`<div class="mail-results">${letters.map(([who,subject,team,important],i)=>{
    const hit=hits(s).includes(i)
    return `<div class="mail-hit ${hit?'hit':''}"><span><strong>${who}</strong><small>${team}</small></span>
      <span>${important?'★ ':''}${subject}</span>${hit?pill(important?'誤選重要信':labels[s.label],important?'bad':''):pill(matches(s,i)?'已排除':'略過')}</div>`
  }).join('')}</div>`
  registry.inbox={
    icon:'mail',kicker:'LETTERLY　/　收件匣　07',steps:['規則條件','試跑摘要','沙盒紀錄'],cta:'核對命中',commit:'保存試跑',
    initial:{by:1,pattern:'展場',protect:true,label:0,name:'展覽籌備'},
    draw(s){
      return `<div class="rule-inbox">${panel('如果信件符合',seg(s,'by',[[1,'主旨'],[0,'寄件者'],[2,'群組']],'比對欄位')+
        input(s,'pattern','包含文字',32)+tick(s,'protect','排除 ★ 重要信件')+select(s,'label','模擬加上標籤',labels)+
        '<p>使用文字片段比對，不連接或修改真實信箱。</p>')}
        ${live(panel('試跑結果',preview(s),pill('命中 '+hits(s).length+' / '+letters.length+' 封')))}</div>`
    },
    issue(s){
      if(!hits(s).length)return ['這組條件找不到可標記的信件。','改用主旨「展場」',{pattern:'展場',by:1,protect:true},'pattern']
      if(hits(s).some(i=>letters[i][3]))return ['規則會標記重要信件。','加入重要信件排除條件',{protect:true},'protect']
    },
    proof:s=>line(hits(s).map(i=>letters[i].slice(0,2))),
    summary:s=>[['規則',s.name],['條件',['寄件者','主旨','群組'][s.by]+' 含 '+s.pattern.trim()],['重要信件',s.protect?'排除':'一併比對'],['標籤',labels[s.label]],['命中',hits(s).length+' 封']],
    review:s=>input(s,'name','規則名稱',45)+line([['略過',letters.length-hits(s).length+' 封']]),
    reviewIssue:s=>s.name.trim()?null:['請取一個規則名稱。','沿用條件文字',{name:s.pattern.trim()},'name'],
    export:s=>({subjects:hits(s).map(i=>letters[i][1])})
  }

  const files=['夏季提案.pdf','文章目錄.txt','印量清單.csv','海岸線.svg','雲層封面.png','燕鷗.svg']
  const locked=['夏日-001.svg','夏日-003.png','草稿-002.txt']
  const separators=['-','_',' ']
  const targets=s=>files.flatMap((from,i)=>s['file'+i]?[from]:[]).map((from,j)=>[from,
    s.prefix.trim()+separators[s.sep]+String(s.start+j).padStart(3,'0')+from.slice(from.lastIndexOf('.'))])
  const occupied=s=>[...locked,...files.filter((_,i)=>!s['file'+i])].map(n=>n.toLowerCase())
  const duplicates=s=>targets(s).filter(([,name])=>occupied(s).includes(name.toLowerCase()))
  const namingTable=s=>line(targets(s))
  const filenameSequence=s=>`<div class="names-result">${targets(s).map(([old,next])=>
    `<div><span>${old}</span>${icon('next')}<strong class="${occupied(s).includes(next.toLowerCase())?'bad':''}">${esc(next)}</strong></div>`).join('')||'<p>請勾選至少一個檔案</p>'}</div>`
  registry['file-desk']={
    dark:true,icon:'file',kicker:'分格　／　素材庫　/　批次作業',steps:['命名規則','對照表','預覽紀錄'],cta:'核對名稱',commit:'保存對照表',
    initial:{file0:false,file1:false,file2:false,file3:true,file4:true,file5:true,prefix:'海岸',start:1,sep:0,label:'網站用圖'},
    draw(s){
      return `<div class="rename-desk">${panel('選取素材',`<div class="file-set">${files.map((f,i)=>tick(s,'file'+i,f)).join('')}</div>`+
        action('select-files',files.every((_,i)=>s['file'+i])?'全不選':'全選'))}
        ${panel('檔名格式',input(s,'prefix','前綴',32)+seg(s,'sep',['短橫線','底線','空格'],'分隔符號')+
          num(s,'start','起始編號',1,994)+'<p>保留原副檔名，依左欄順序加上三位數編號。</p>')}
        ${live(panel('重新命名預覽',filenameSequence(s)+'<hr><small>目的資料夾已有</small><p>'+locked.join('　')+'</p>',
          pill(duplicates(s).length?duplicates(s).length+' 個同名':'沒有同名',duplicates(s).length?'bad':'ok')))}</div>`
    },
    click(s){const all=files.every((_,i)=>s['file'+i]);files.forEach((_,i)=>s['file'+i]=!all)},
    issue(s){
      if(!targets(s).length)return ['請先選取素材。','選取三份圖稿',{file3:true,file4:true,file5:true}]
      if(!s.prefix.trim()||/[\\/:*?"<>|\u0000-\u001f]/.test(s.prefix))return ['前綴空白或含有檔名不適用的符號。','使用海岸',{prefix:'海岸'},'prefix']
      if(duplicates(s).length){
        let start=s.start+1
        while(duplicates({...s,start}).length)start++
        return ['目的資料夾有同名檔案。','從 '+String(start).padStart(3,'0')+' 開始',{start},'start']
      }
    },
    proof:namingTable,summary:s=>[['用途',s.label||'未命名'],['前綴',s.prefix.trim()],['起始',String(s.start).padStart(3,'0')],['檔案數',targets(s).length+' 件']],
    review:s=>input(s,'label','這批檔案的用途',48)+'<p>只產生檔名對照，不讀取或變更裝置的檔案。</p>',
    export:s=>({renames:targets(s).map(([from,to])=>({from,to}))})
  }

  const sources=[
    ['籌備會議','小原負責週四試走河岸路線。','路線試走','週四由小原試走河岸路線。'],
    ['器材清單','安和週五清點耳機與電池。','器材盤點','週五由安和清點耳機與電池。'],
    ['志工來信','週六集合點調整為河口書店。','集合地點','週六改在河口書店集合。'],
    ['天候備案','若午後下雨，導覽改在紅瓦館。','雨天方案','午後有雨時到紅瓦館導覽。']
  ]
  const citations=s=>sources.flatMap((_,i)=>s['use'+i]?[i]:[])
  const reference=(s,i)=>s['ref'+i]?' ['+pad(i+1)+']':''
  const excerpt=(s,i)=>s['note'+i].trim()+reference(s,i)
  const digest=s=>`<article class="digest stack">${citations(s).map(i=>`<div>
    <h3>${sources[i][2]}</h3><p>${esc(excerpt(s,i))}</p>
    ${s['ref'+i]?`<small>[${pad(i+1)}] ${sources[i][0]}　「${sources[i][1]}」</small>`:pill('缺少引文','bad')}</div>`).join('')||'<p>從筆記本挑選一段材料。</p>'}</article>`
  registry.assistant={
    icon:'file',kicker:'流光筆記　/　活動筆記',steps:['整理來源','逐段對照','帶引文摘要'],cta:'檢查引文',commit:'保存帶引文摘要',
    initial:{row:0,title:'河岸導覽準備',confirmed:false,
      ...Object.fromEntries(sources.flatMap((a,i)=>[['use'+i,i<2],['ref'+i,true],['note'+i,a[3]]]))},
    draw(s){
      const i=s.row
      return `<div class="notes-desk">
        <aside class="notebooks stack"><h2>來源　${citations(s).length} / 4</h2>${sources.map(([name],j)=>choice('row',j,i,
          `<b>${pad(j+1)}　${name}</b><small>${s['use'+j]?s['ref'+j]?'已附引文':'待補引文':'未選'}</small>`,'notebook')).join('')}</aside>
        <section class="panel stack"><div class="row"><h2>${sources[i][0]}</h2>${pill('原文 '+pad(i+1))}</div>
          <blockquote>${sources[i][1]}</blockquote>${tick(s,'use'+i,'收進摘要')}
          ${s['use'+i]?area(s,'note'+i,'用自己的話整理',180,4)+tick(s,'ref'+i,'附上原文和編號')+action('quote','沿用原文'):'<p>選取來源後即可撰寫這一段。</p>'}
          <small>示範使用固定筆記，來源編號只說明出處，請自行核對語意。</small></section>
        ${live(panel('摘要預覽',digest(s)))}</div>`
    },
    click(s,cmd){if(cmd==='quote'){s['note'+s.row]=sources[s.row][1];s.confirmed=false}},
    change(s,key){if(key!=='confirmed'&&key!=='row')s.confirmed=false},
    issue(s){
      if(!citations(s).length)return ['至少選一份來源。','使用目前來源',{['use'+s.row]:true}]
      for(const i of citations(s)){
        if(!s['note'+i].trim())return ['第 '+(i+1)+' 段缺少摘要。','帶入原文',{row:i,['note'+i]:sources[i][1],confirmed:false},'note'+i]
        if(!s['ref'+i])return ['第 '+(i+1)+' 段缺少引文。','回到來源並附上引文',{row:i,['ref'+i]:true,confirmed:false},'note'+i]
      }
    },
    proof:digest,
    summary:s=>[['標題',s.title],['來源',citations(s).map(i=>'['+pad(i+1)+'] '+sources[i][0]).join('、')],['核對',s.confirmed?'已逐段核對':'待核對']],
    review:s=>input(s,'title','摘要標題',42)+tick(s,'confirmed','我已對照每段摘要和原文'),
    reviewIssue:s=>!s.title.trim()?['摘要需要標題。','填入標題',null,'title']:!s.confirmed?['請逐段對照原文。','前往核對欄位',null,'confirmed']:null,
    export:s=>({paragraphs:citations(s).map(i=>({summary:excerpt(s,i),source:sources[i][0],quote:sources[i][1]}))})
  }

  const shops=['南港','板橋','桃園']
  const goods=['海鹽','茶包','餅乾']
  const stock=[5,6,4]
  const orders=Array.from({length:12},(_,i)=>{
    const index=i*2+1
    return {id:'T-'+String(index).padStart(3,'0'),shop:shops[(index-1)%3],total:index*120,kind:[0,1,2,1,0,2][i%6],qty:[2,3,2,2,4,2,1,2,3,1,2,1][i]}
  })
  const selected=s=>orders.filter((o,i)=>s['pick'+i])
  const shown=s=>orders.flatMap((o,i)=>s.shop===3||o.shop===shops[s.shop]?[i]:[])
  const allocate=s=>{
    const left=stock.slice(),failed=[],pass=[]
    for(const order of selected(s)){
      const {kind,qty}=order
      if(qty>left[kind])failed.push(order)
      else{pass.push(order);left[kind]-=qty}
    }
    return {left,failed,pass}
  }
  const stockTable=s=>{
    const {failed}=allocate(s)
    return table(['選取訂單','門市','品項','數量','金額','配貨結果'],shown(s).map(i=>{
      const o=orders[i]
      return [tick(s,'pick'+i,o.id),o.shop,goods[o.kind],o.qty,money(o.total),!s['pick'+i]?'未分配':failed.includes(o)?pill('存量不足','bad'):pill('可出貨','ok')]
    }),'各門市待出貨訂單')
  }
  const excluded=s=>s.defer.map(i=>orders[i].id).join('、')||'無'
  const batchDetails=s=>line(selected(s).map(v=>[v.id,v.shop+' · '+goods[v.kind]+' × '+v.qty]))
  registry.filters={
    icon:'layers',kicker:'潮汐商行　/　待出貨　·　批次 07',steps:['配貨','出貨批次','履約紀錄'],cta:'核對庫存',commit:'保存批次',
    enter(s){
      const rows=[...document.querySelectorAll('tbody tr')].map(row=>Array.from(row.cells,c=>c.textContent.trim()))
      const active=shops.indexOf(rows[0]?.[1])
      const query=active>=0 && rows.every(row=>row[1]===shops[active])?active:3
      if(s.fromShop!==query){s.shop=query;s.fromShop=query}
    },
    initial:{shop:3,defer:[],ship:0,...Object.fromEntries(orders.map((_,i)=>['pick'+i,i<4]))},
    draw(s){
      const {left,failed,pass}=allocate(s)
      return `<div class="row stock-filter">${seg(s,'shop',[[3,'所有門市'],...shops.map((v,i)=>[i,v])],'門市')}
        <div class="row">${action('all-shown','選取本頁')}${action('clear-shown','清除本頁')}</div></div>`+
        split(`<div class="stock-list">${stockTable(s)}</div>`,panel('配貨後可用量',goods.map((g,i)=>`<div class="stack tight"><div class="row">
          <b>${g}</b><span>${left[i]} / ${stock[i]}</span></div>${meter(left[i]/stock[i]*100,'chart')}</div>`).join('')+
          line([['全批已選',selected(s).length+' 筆'],['可出貨',pass.length+' 筆'],['存量不足',failed.length+' 筆'],['已拆出',excluded(s)]])+
          (s.defer.length?action('restore-held','重新放回例外單'):'')+
          '<p>依訂單編號逐筆分配。更換門市保留其他門市選取。僅為試算，不會扣庫存。</p>'))
    },
    change(s,key){if(key.startsWith('pick'))s.defer=s.defer.filter(i=>'pick'+i!==key)},
    click(s,cmd){
      if(cmd==='restore-held'){for(const i of s.defer)s['pick'+i]=true;s.defer=[];return}
      for(const i of shown(s))s['pick'+i]=cmd==='all-shown'
      if(cmd==='all-shown')s.defer=s.defer.filter(i=>!shown(s).includes(i))
    },
    issue(s){
      if(!selected(s).length)return ['沒有待處理訂單。','選取第一筆',{pick0:true,shop:3,defer:s.defer.filter(i=>i!==0)}]
      const {failed}=allocate(s)
      if(failed.length)return [failed.map(v=>v.id).join('、')+' 的存量不足。','拆出例外，保留可出貨單',v=>{
        for(const item of failed){const i=orders.indexOf(item);v['pick'+i]=false;v.defer.push(i)}
      }]
    },
    proof:batchDetails,
    summary:s=>[['本批出貨',selected(s).length+' 筆'],['合計',money(sum(selected(s).map(v=>v.total)))],['另行處理',excluded(s)],['出貨時段',s.ship?'下午':'上午']],
    review:s=>seg(s,'ship',['上午','下午'],'出貨時段')+line(goods.map((name,i)=>[name+' 剩餘',allocate(s).left[i]+' 件'])),
    export:s=>({orders:selected(s),exceptions:s.defer.map(i=>orders[i]),remaining:allocate(s).left})
  }

  const recruits=[['江岑','產品設計','元件庫','製作第一張設計稿'],['周盈','前端開發','開發環境','建立第一個頁面']]
  const onboarding=s=>['開通帳號','導覽團隊空間','設定'+recruits[s.person][2],recruits[s.person][3],'同儕回顧']
  const baseDeps=[-1,0,0,2,3]
  function ordered(s){
    const sequence=[],todo=[0,1,2,3,4]
    while(todo.length){
      const i=todo.find(i=>s['dep'+i]===-1||sequence.includes(s['dep'+i]))
      if(i===undefined){
        const seen=[]
        let cycle=todo[0]
        while(!seen.includes(cycle)){seen.push(cycle);cycle=s['dep'+cycle]}
        return {sequence,cycle}
      }
      sequence.push(i);todo.splice(todo.indexOf(i),1)
    }
    return {sequence,cycle:-1}
  }
  const checklist=s=>{
    const {sequence,cycle}=ordered(s)
    return `<ol class="starter-list">${sequence.map((i,j)=>`<li><b>${pad(j+1)}</b><span>${onboarding(s)[i]}</span><small>第 ${1+Math.floor(j/s.batch)} 天</small></li>`).join('')}</ol>`+
      (cycle===-1?'':pill('循環 · '+onboarding(s)[cycle],'bad'))
  }
  registry['team-setup']={
    custom:true,icon:'layers',kicker:'輕舟　/　新手第一週',steps:['設定範本','到職清單','範本紀錄'],cta:'生成清單',commit:'保存範本',
    initial:{person:0,batch:2,mentor:0,...Object.fromEntries(baseDeps.map((v,i)=>['dep'+i,v]))},
    draw(s){
      return `<div class="onboard-head">${feature('輕舟　/　ONBOARDING','第一週，從這裡開始。','為每項任務選一個前置步驟，右側依相依順序排進日程。')}
        ${svg(228,112,'兩艘小舟',`<path d="M8 87Q43 75 88 89T220 84M22 104Q70 91 119 104T219 99" fill="none" stroke="var(--accent)" stroke-width="3"/>
        <path d="M31 56H120L98 82H50ZM65 51V3L101 51Z" fill="var(--chart)"/><path d="M127 57H207L190 78H142ZM170 51V12L138 51Z" fill="var(--accent)"/>`)}</div>
        <div class="onboard-grid">
          <section class="stack"><h2>01　夥伴與職務</h2>${recruits.map(([name,role],i)=>choice('person',i,s.person,`<b>${name}</b><span>${role}</span>`,'hire')).join('')}
            <h3>每日最多幾項</h3>${seg(s,'batch',[[1,'1 項'],[2,'2 項'],[3,'3 項']],'每日上限')}</section>
          <section class="stack"><div class="row"><h2>02　前置任務</h2>${action('default-path','復原範本')}</div>
            ${onboarding(s).map((title,i)=>select(s,'dep'+i,title,[[-1,'無前置任務'],...onboarding(s).flatMap((name,j)=>i===j?[]:[[j,name]])])).join('')}</section>
          <section class="panel"><h2>03　執行順序</h2>${checklist(s)}${primary('核對到職清單')}<small>離線規劃，未發送邀請或開通帳號。</small></section>
        </div>`
    },
    click(s){baseDeps.forEach((v,i)=>s['dep'+i]=v)},
    issue(s){
      const {cycle}=ordered(s)
      if(cycle>=0)return [onboarding(s)[cycle]+' 的前置任務形成循環。','改為獨立起點',{['dep'+cycle]:-1},'dep'+cycle]
    },
    proof:checklist,
    summary:s=>[['夥伴',recruits[s.person][0]],['職務',recruits[s.person][1]],['時長',Math.ceil(5/s.batch)+' 天'],['引導人',s.mentor?'米雅':'小禾']],
    review:s=>seg(s,'mentor',['小禾','米雅'],'引導人')+line(onboarding(s).map((v,i)=>[v,onboarding(s)[s['dep'+i]]||'無前置任務'])),
    export:s=>({schedule:ordered(s).sequence.map((i,j)=>({task:onboarding(s)[i],day:1+Math.floor(j/s.batch),after:onboarding(s)[s['dep'+i]]??null}))})
  }
})()
