(() => {
  'use strict'
  const {registry,icon,action,choice,seg,select,num,range,input,area,tick,pill,facts,meter,line,
    live,feature,cover,money,pad,clock,svg,table,panel,split,sum,round,toggle,move,clamp,esc}=studio
  const primary=text=>action('review',text+icon('next'),'primary')
  const forecast=[
    ['暮光家具',60000,0,12],['一月花藝',24000,1,11],['海潮小館',36000,2,12],['日心工房',80000,3,10],
    ['島北設計',42000,0,12],['星石旅店',90000,1,10],['春山農場',55000,2,11],['禾沐書房',30000,0,11]
  ]
  const phases=['初談','提案','議價','成交']
  const baseOdds=[20,50,80,100]
  function entries(s){
    return forecast.map(([name,value],i)=>{
      const stage=s['stage'+i],month=s['month'+i],chance=s['chance'+i]
      const lost=s['lost'+i]||''
      return {idx:i,name,value,stage,month,chance,lost,day:s['day'+i]||18,follow:s['follow'+i]||'',
        projected:lost?0:Math.round(value*chance/100),included:!lost&&(s.quarter===0)===(month<=12)}
    })
  }
  const quarter=s=>entries(s).filter(v=>v.included)
  const forecastBar=s=>`<div class="deal-board">${phases.map((phase,i)=>{
    const cases=quarter(s).filter(c=>c.stage===i)
    return `<div class="step-${i}"><small>${phase}　·　${cases.length}</small><b>${money(sum(cases.map(c=>c.projected)))}</b></div>`
  }).join('')}</div>`
  const dealTotals=s=>facts(['商機總額',money(sum(quarter(s).map(c=>c.value)))],['加權預測',money(sum(quarter(s).map(c=>c.projected)))],['已成交',money(sum(quarter(s).filter(c=>c.stage===3).map(c=>c.value)))])
  registry.dealroom={
    entries,
    custom:true,icon:'layers',kicker:'DEALROOM   /   SALES',steps:['營收預測','快照內容','預測紀錄'],cta:'保存預測',commit:'保存季度快照',
    initial:{deal:0,quarter:0,scope:0,...Object.fromEntries(forecast.flatMap((v,i)=>[['stage'+i,v[2]],['chance'+i,baseOdds[v[2]]],['month'+i,v[3]]]))},
    draw(s){
      const i=s.deal,selected=entries(s)[i]
      return `<div class="crm-title row">${feature('DEALROOM　/　PIPELINE','本季能簽下多少？')}${seg(s,'quarter',['2026 Q4','2027 Q1'],'預測季度')}</div>`+
        split(panel('商機漏斗',live(dealTotals(s)+forecastBar(s),'stack')+
          `<div class="deals">${entries(s).map((v,j)=>choice('deal',j,i,`<b>${v.name}</b><span>${phases[v.stage]}</span><span>${v.month%12||12} 月</span><span data-live>${v.chance}%</span><span data-live>${v.lost?'失單':v.included?money(v.projected):'跨季'}</span>`,'deal')).join('')}</div>`,
          pill(quarter(s).length+' 案納入')),
          panel(selected.name,select(s,'stage'+i,'銷售階段',phases)+select(s,'month'+i,'預計簽約月份',[10,11,12,13,14,15].map(m=>[m,(m>12?'2027 / ':'2026 / ')+pad(m%12||12)]))+
            (selected.stage===3?pill('已成交 · 100%','ok'):range(s,'chance'+i,'成交信心',0,95,'%',5))+
            live(line([['原始金額',money(selected.value)],['加權預測',money(selected.projected)]]))+primary('建立預測快照')))
    },
    change(s,key){
      if(key.startsWith('stage'))s['chance'+s.deal]=baseOdds[s[key]]
    },
    issue:s=>!entries(s)[s.deal].included?['目前商機的簽約日落在另一季。','切換至簽約季度',{quarter:1-s.quarter},'quarter']:null,
    proof:forecastBar,
    summary:s=>[['預測季度',s.quarter?'2027 Q1':'2026 Q4'],['納入案件',quarter(s).length],['加權總額',money(sum(quarter(s).map(c=>c.projected)))],['資料格式',s.scope?'只含彙總':'含商機明細']],
    review:s=>seg(s,'scope',['含商機明細','只含彙總'],'匯出範圍')+line(quarter(s).map(v=>[v.name,money(v.projected)])),
    export:s=>s.scope?{}:{deals:quarter(s)}
  }

  // One explicit December date. Each slot key is a half hour from midnight in Taipei.
  const participants=[['台北',0,'林宥','TPE'],['東京',1,'渡邊','TYO'],['倫敦',-8,'Nora','LON']]
  const startSlots=Array.from({length:13},(_,i)=>28+i)
  const availability=[[28,40,[30,31]],[28,39,[34]],[30,41,[38]]]
  const slotLabel=(k,offset=0)=>clock(k*30+offset*60)
  const busyAt=(city,k)=>{
    const [from,to,busy]=availability[city]
    return k<from||k>=to||busy.includes(k)
  }
  const canMeet=(s,k)=>participants.every((_,i)=>Array.from({length:s.length},(_,j)=>!busyAt(i,k+j)).every(Boolean))
  const calendar=s=>line(participants.map(([name,offset])=>[name,slotLabel(s.at,offset)+' – '+slotLabel(s.at+s.length,offset)]))
  registry.slotty={
    custom:true,icon:'clock',kicker:'SLOTTY  /  16 DEC 2026',steps:['找時間','邀請預覽','會議紀錄'],cta:'核對時間',commit:'建立行事曆',format:'ICS',
    initial:{at:32,length:2,channel:0},
    draw(s){
      return `<div class="timezone"><div class="row">${feature('WED　・　16 DEC 2026','一起找個時間','同一個半小時，三個城市的日程。選擇時段即可對照當地時間。')}
        ${seg(s,'length',[[1,'30 分鐘'],[2,'60 分鐘'],[3,'90 分鐘']],'會議時長')}</div>
        <div class="tz-clocks">${participants.map(([name,offset,person,code],i)=>{
          const t=s.at*30+offset*60
          return `<section class="tz-city">${svg(116,116,name+clock(t),
            `<circle cx="58" cy="58" r="56" fill="var(--panel)"/>
            ${Array.from({length:12},(_,j)=>`<path stroke="var(--control)" stroke-width="2" d="M58 9v6" transform="rotate(${j*30} 58 58)"/>`).join('')}
            <path d="M58 58V28" transform="rotate(${t*.5} 58 58)" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>
            <path d="M58 58V18" transform="rotate(${t*6} 58 58)" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/>`)}
            <div><small>${code}　·　${name}</small><h2>${clock(t)}</h2><span>${person} · ${Array.from({length:s.length},(_,j)=>busyAt(i,s.at+j)).some(Boolean)?'有衝突':'有空'}</span></div></section>`
        }).join('')}</div>
        <section class="panel stack">
          <div class="row"><h2>12 月 16 日 · 共同空檔</h2>${action('find-time','下一個空檔 '+icon('next'))}</div>
          <div class="availability">${participants.map(([name,offset],i)=>`<div><b>${name}</b>${startSlots.map(k=>
            choice('at',k,s.at,slotLabel(k,offset),(busyAt(i,k)?'blocked ':'')+(k>=s.at&&k<s.at+s.length?'span':''),
              `aria-label="${name} ${slotLabel(k,offset)} ${busyAt(i,k)?'忙碌':'有空'}"`)).join('')}</div>`).join('')}</div>
          <div class="row"><small>斜線代表不方便的時段。色塊為本次會議範圍。</small>${primary('建立會議邀請')}</div>
        </section></div>`
    },
    click(s,cmd){if(cmd==='find-time')s.at=nextSlot(s)},
    issue:s=>!canMeet(s,s.at)?['此時段有人忙碌或已超過工作時間。','移至下一個共同空檔',{at:nextSlot(s)},'at']:null,
    proof:calendar,
    summary:s=>[['日期','2026 / 12 / 16'],['台北時間',slotLabel(s.at)],['時長',s.length*30+' 分鐘'],['會議類型',s.channel?'語音':'視訊']],
    review:s=>seg(s,'channel',['視訊','語音'],'會議類型')+'<p>使用當天的三地時差。檔案使用 UTC 儲存時間，不會寄送邀請。</p>',
    file(s){
      const date=k=>'20261216T'+slotLabel(k,-8).replace(':','')+'00Z'
      return {ext:'ics',type:'text/calendar',body:['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DesignWeave//Slotty//ZH','BEGIN:VEVENT',
        'UID:slotty-'+s.at+'-'+s.length+'@example.test','DTSTAMP:20261201T000000Z','DTSTART:'+date(s.at),'DTEND:'+date(s.at+s.length),
        'SUMMARY:跨區'+(s.channel?'語音':'視訊')+'會議','END:VEVENT','END:VCALENDAR',''].join('\r\n')}
    }
  }
  function nextSlot(s){
    return [...startSlots.filter(v=>v>s.at),...startSlots.filter(v=>v<=s.at)].find(k=>canMeet(s,k))
  }

  const changeMoney=s=>[s.opening*300+s.groups*1200,s.new*300,-s.left*300,-s.lostTeams*1200,s.up*900]
  const waterfall=s=>{
    const labels=['期初','新訂','個人流失','團隊流失','升級','期末']
    const values=changeMoney(s)
    const starts=values.map((_,i)=>sum(values.slice(0,i)))
    starts.push(0);values.push(sum(values))
    const max=Math.max(...values.map((v,i)=>v+starts[i]))||1
    return svg(630,304,'每月經常性收入增減，期末 '+money(values.at(-1)),
      values.map((v,i)=>{
        const top=252-Math.max(starts[i],starts[i]+v)*202/max
        const x=i*104+14
        return `<rect x="${x}" width="76" height="${Math.max(1,Math.abs(v)*202/max)}" y="${top}" rx="5" fill="${v<0?'var(--bad)':i===0||i===5?'var(--accent)':'var(--chart)'}"/>
        <text x="${x+38}" y="${top-12}" text-anchor="middle">${v.toLocaleString('en-US')}</text>
        <text x="${x+38}" y="286" text-anchor="middle">${labels[i]}</text>`
      }).join(''))
  }
  const subscriptions=s=>facts(['個人方案',s.opening+s.new-s.left-s.up+' 人','每人 NT$ 300'],['團隊方案',s.groups+s.up-s.lostTeams+' 組','每組 NT$ 1,200'],['期末月收',money(sum(changeMoney(s)))])
  registry.ledgerly={
    icon:'pulse',kicker:'LEDGERLY　/　MRR SIMULATOR',steps:['訂戶模型','預測明細','營收紀錄'],cta:'核對營收',commit:'保存推估',
    initial:{new:12,left:8,up:6,lostTeams:1,term:1},
    draw(s){
      return split(panel('經常性收入 · 月變動',live(waterfall(s)+subscriptions(s),'stack'),pill('TWD'))+
        panel('如何計算','<p>月初有 '+s.opening+' 個個人帳號與 '+s.groups+' 個團隊。只有原有個人帳號可以升級，升級後每組每月多 900 元。新訂戶下一個月才能升級。</p>'),
        panel('變動條件',range(s,'new','新增個人帳號',0,60,' 人')+range(s,'left','個人取消',0,s.opening,' 人')+
          range(s,'up','個人轉團隊',0,s.opening,' 組')+range(s,'lostTeams','團隊取消',0,s.groups,' 組')+
          live(line([['可升級上限',(s.opening-s.left)+' 組'],['升級淨增',money(s.up*900)]]))))
    },
    issue:s=>s.left+s.up>100?['取消與升級人數超過原有個人帳號。','依可用帳號調整',{up:100-s.left},'up']:null,
    proof:waterfall,summary:s=>[['期末月收',money(sum(changeMoney(s)))],['淨變動',money(sum(changeMoney(s))-s.opening*300-s.groups*1200)],['升級',s.up+' 組'],['期間',s.term+' 個月'],['相同月收推估',money(sum(changeMoney(s))*s.term)]],
    review:s=>seg(s,'term',[[1,'1 個月'],[3,'3 個月'],[12,'12 個月']],'預估期間')+subscriptions(s),
    export:s=>({added:s.new,cancelled:s.left,cancelledTeams:s.lostTeams,upgraded:s.up})
  }

  const strings=[
    ['welcome.title','Hello, {name}!','嗨，{name}！','こんにちは、{name}さん！'],
    ['files.count','You have {count} files.','你有 {count} 份檔案。','ファイルは {count} 件です。'],
    ['welcome.open','Open workspace','開啟工作區','ワークスペースへ'],
    ['welcome.close','Maybe later','稍後再說','またあとで']
  ]
  const langs=['繁體中文','日本語']
  const keyFor=(s,i=s.row)=>'text'+s.lang+i
  const tokens=text=>(text.match(/\{[^{}\s]+\}/g)||[]).sort().join(' ')
  const matches=(v,source)=>v.trim()&&tokens(v)===tokens(source)&&!/[{}]/.test(v.replace(/\{[^{}\s]+\}/g,''))
  const localized=s=>strings.map((v,i)=>s[keyFor(s,i)].split('{name}').join('Mina').split('{count}').join('12'))
  const translation=s=>{
    const [welcome,count,open,close]=localized(s)
    return `<div class="sample-modal ${s.width?'wide':''}"><div class="hello-icon" aria-hidden="true">Aa</div>
      <h2>${esc(welcome)}</h2><p>${esc(count)}</p><div class="fake-link">${esc(open)}</div><small>${esc(close)}</small></div>`
  }
  registry.polyglot={
    icon:'mail',kicker:'BABELLY　/　WELCOME · 4 KEYS',steps:['介面翻譯','檢查變數','資源紀錄'],cta:'檢查語系',commit:'建立語系檔',format:'語系 JSON',
    initial:{row:0,lang:0,width:0,include:false,...Object.fromEntries(strings.flatMap((v,i)=>[['text0'+i,v[2]],['text1'+i,v[3]]]))},
    draw(s){
      return `<div class="localization">
        <section class="stack"><h2>字串清單</h2>${strings.map(([key,src],i)=>choice('row',i,s.row,`<b>${key}</b><small>${src}</small>`,'string')).join('')}</section>
        ${panel('翻譯內容',seg(s,'lang',langs,'語系')+
          `<div class="inset stack"><small>English · Source</small><strong>${strings[s.row][1]}</strong></div>`+
          area(s,keyFor(s),langs[s.lang],110,4)+live(`<div class="row"><small>必要變數　${tokens(strings[s.row][1])||'無'}</small>
            ${matches(s[keyFor(s)],strings[s.row][1])?pill('變數相符','ok'):pill('請檢查','bad')}</div>`)+action('restore','使用建議翻譯'))}
        <section class="language-preview stack"><div class="row"><h2>代入預覽</h2>${seg(s,'width',['窄版','寬版'],'預覽寬度')}</div>${live(translation(s))}</section></div>`
    },
    click(s,cmd){if(cmd==='restore')s[keyFor(s)]=strings[s.row][s.lang+2]},
    issue(s){
      for(const l of [s.lang,1-s.lang])for(const [i,v] of strings.entries()){
        const key=keyFor({...s,lang:l},i)
        if(!matches(s[key],v[1])){
          const missing=tokens(v[1])&&!/[{}]/.test(s[key])&&s[key].trim()&&s[key].length<95
          return [langs[l]+' · '+v[0]+' 有空白或變數不符。',missing?'補回變數':'恢復建議翻譯',
            {lang:l,row:i,[key]:missing?s[key].trim()+' '+tokens(v[1]):v[l+2]},key]
        }
      }
    },
    proof:translation,
    summary:s=>[['語系',langs[s.lang]],['字串','4 / 4'],['標題',s[keyFor(s,0)]],['含英文原文',s.include?'是':'否']],
    review:s=>tick(s,'include','另外附上英文對照')+line(strings.map((v,i)=>[v[0],s[keyFor(s,i)]])),
    export:s=>({locale:s.lang?'ja-JP':'zh-TW',messages:Object.fromEntries(strings.map((v,i)=>[v[0],s[keyFor(s,i)]])),...(s.include?{source:Object.fromEntries(strings.map(v=>v.slice(0,2)))}:{})})
  }

  const targets=['尚未連接','主管審核','直接登記','財務覆核','採購覆核','送組長確認']
  const granted=s=>s.amount>=s.limit
  const chosen=s=>targets[granted(s)?s.yes:s.no]
  const graph=s=>`<div class="flow-map"><div class="node begin"><small>01　收到申請</small><strong>${money(s.amount)}</strong></div>
    <div class="node condition"><small>02　判斷金額</small><strong>是否 ≥ ${money(s.limit)}</strong></div>
    <div class="branches">${['yes','no'].map((key,i)=>`<div class="node ${granted(s)===!i?'taken':''}">
      <small>${i?'否　小額':'是　大額'} ${granted(s)===!i?'● 命中':''}</small><strong>${targets[s[key]]}</strong>
      </div>`).join('')}</div></div>`
  registry.flowkit={
    targets,
    icon:'layers',dark:true,kicker:'FLOWKIT　/　FINANCE　・　SANDBOX',steps:['節點編排','試跑結果','執行軌跡'],cta:'試跑事件',commit:'保存本次試跑',
    initial:{amount:7850,limit:5000,yes:1,no:2,run:'展場印刷申請'},
    draw(s){
      return split(live(graph(s))+
        panel('測試事件',num(s,'amount','申請金額',1,999999,'元')+live(line([['預期出口',chosen(s)]])),pill('模擬資料')),
        panel('分流條件',num(s,'limit','金額門檻',1,999999,'元')+select(s,'yes','是 · 達到或超過門檻',targets)+
          select(s,'no','否 · 未達門檻',targets)+live(`<p>這筆申請將經過「${granted(s)?'是':'否'}」前往「${chosen(s)}」。</p>`)+action('compare','帶入門檻值')))
    },
    click(s,cmd){if(cmd==='compare')s.amount=s.limit},
    issue(s){
      if(!s.yes||!s.no){
        const key=s.yes?'no':'yes',n=key==='yes'?1:2
        return [(key==='yes'?'大':'小')+'額分支尚未連接。','接到'+targets[n],{[key]:n},key]
      }
    },
    proof:graph,
    summary:s=>[['事件',s.run],['金額',money(s.amount)],['門檻',money(s.limit)],['條件',granted(s)?'是':'否'],['終點',chosen(s)]],
    review:s=>input(s,'run','事件名稱',40)+line([['達到門檻',targets[s.yes]],['未達門檻',targets[s.no]]]),
    reviewIssue:s=>!s.run.trim()?['請填入事件名稱。','返回修改',null,'run']:null
  }

  const members=[['若庭',8],['明哲',9],['小瑜',7],['阿澤',6],['待辦',0]]
  const work=[
    ['整理使用者訪談重點',5],['調整手機導覽列',5],['完成註冊信插圖',3],['檢查空白頁面引導',2],
    ['串接新字體與圖示',3],['確認改版範圍',2],['鍵盤流程驗收',3],['圖庫行動版測試',5]
  ]
  const assigned=(s,i)=>work.flatMap((item,j)=>s['who'+j]===i?[j]:[])
  const points=(s,i)=>sum(assigned(s,i).map(j=>work[j][1]))
  const sprint=s=>line(members.map(([name,n],i)=>[name,i===4?assigned(s,i).length+' 件':points(s,i)+' / '+n+' 點']))
  const cols=s=>members.map(([name,n],i)=>{
    const total=points(s,i)
    return `<section class="kan-col stack"><div class="row"><b>${name}</b>${n?pill(total+' / '+n+' pt',total>n?'bad':'ok'):pill(assigned(s,i).length+' 件')}</div>
      ${n?meter(total/n*100,total>n?'bad':''):''}
      ${assigned(s,i).map(j=>`<div class="task-card stack">
      <div class="row"><small class="mono">R-${21-j}</small><b>${work[j][1]} pt</b></div>
      <h3>${work[j][0]}</h3>${select(s,'who'+j,'負責人',members.map(m=>m[0]))}</div>`).join('')||'<p>尚無任務</p>'}</section>`
  }).join('')
  registry.relay={
    work,members,
    icon:'grid',kicker:'RELAY   /   SPRINT 12　·　產品改版',steps:['衝刺分派','承諾範圍','衝刺紀錄'],cta:'核對點數',commit:'保存衝刺',
    initial:{who0:0,who1:1,who2:2,who3:0,who4:1,who5:3,who6:4,who7:4,goal:'完成手機導覽與首次使用體驗'},
    draw(s){
      return `<div class="summary-line row">${facts(['排入任務',work.length-assigned(s,4).length+' 件'],['已承諾',sum(members.slice(0,4).map((_,i)=>points(s,i)))+' / 30 點'],['待辦',points(s,4)+' 點'])}
        ${action('balance','移出超額任務')}</div><div class="kanban">${cols(s)}</div>`
    },
    click(s,cmd){if(cmd==='balance')rebalance(s)},
    issue(s){
      const i=members.findIndex(([,n],i)=>n&&points(s,i)>n)
      if(i!==-1)return [members[i][0]+'超出可用點數。','移回必要的待辦',rebalance]
      if(assigned(s,4).length===work.length)return ['尚未排入任何任務。','加入訪談任務',{who0:0}]
    },
    proof:sprint,
    summary:s=>[['衝刺目標',s.goal],['範圍',work.length-assigned(s,4).length+' 件'],['待辦',assigned(s,4).map(j=>work[j][0]).join('、')||'無']],
    review:s=>input(s,'goal','本期目標',80)+line(work.flatMap(([name,pt],i)=>s['who'+i]===4?[]:[[name,members[s['who'+i]][0]+' · '+pt+' pt']])),
    reviewIssue:s=>!s.goal.trim()?['請輸入本期目標。','填入目標',null,'goal']:null,
    export:s=>({assignments:work.map(([name,points],i)=>({name,points,owner:members[s['who'+i]][0]}))})
  }
  function rebalance(s){
    for(const [i,[,cap]] of members.entries()){
      if(!cap)continue
      while(points(s,i)>cap){
        const over=points(s,i)-cap
        const tasks=assigned(s,i).sort((a,b)=>work[a][1]-work[b][1]||b-a)
        const j=tasks.find(j=>work[j][1]>=over)??tasks.at(-1)
        s['who'+j]=4
      }
    }
  }

  const visits=[[230,350,380,300,440,380,410,560,480,660,550,710,680,830],[340,300,490,420,400,580,470,630,790,650,830,920,780,1110]]
  const metricNames=['到站','註冊','發佈']
  const groups=['所有訪客','桌機','手機','邀請測試組']
  const metrics=s=>metricNames.map((_,i)=>{
    const all=s.segment===3?[28,12,4][i]:sum(visits.map((series,j)=>s.segment===0||s.segment===j+1?
      sum((s.previous?series.slice(0,7):series.slice(-s.days)).map(n=>Math.round(n*[[1,.5,.25],[1,.4,.12]][j][i]))):0))
    const direct=Math.round(all*[.54,.62,.72][i])
    return [all,direct,all-direct,i?0:Math.round(all*.1)][s.channel||0]
  })
  const rate=(a,b)=>b?round(a/b*100,2)+'%':'無法推算'
  const funnel=s=>{
    const m=metrics(s)
    return `<div class="funnel">${m.map((n,i)=>i<s.start||i>s.end?'':`<div class="funnel-stage">
      <div class="row"><b>${pad(i+1)}　${metricNames[i]}</b><strong>${n.toLocaleString('en-US')} 人</strong></div>
      <div class="funnel-meter"><i style="width:${m[s.start]?n/m[s.start]*100:0}%"></i></div>
      <small>${rate(n,m[s.relative&&i>s.start?i-1:s.start])} ${i>s.start?'　·　前一步流失 '+(m[i-1]-n)+' 人':'　·　基準群組'}</small></div>`).join('')}</div>`
  }
  registry.signal={
    metrics,groups,
    dark:true,icon:'pulse',kicker:'SIGNAL　/　FUNNEL EXPLORER',steps:['分群條件','漏斗摘要','分析紀錄'],cta:'生成分析表',commit:'保存分析',
    initial:{segment:0,start:0,end:2,days:14,metric:0},
    draw(s){
      const m=metrics(s)
      return split(panel('產品轉換 · '+groups[s.segment],funnel(s)+facts(['整體轉換',rate(m[s.end],m[s.start])],['完成',m[s.end]+' 人'],['總流失',m[s.start]-m[s.end]+' 人']),
        seg(s,'days',[[7,'7 天'],[14,'14 天']],'分析期間')),
        panel('漏斗步驟',select(s,'segment','使用者群組',groups)+select(s,'start','從',[[0,'到站'],[1,'註冊']])+
          select(s,'end','到',[[1,'註冊'],[2,'發佈']])+
          pill(m[s.start]<50?'少於 50 人':'樣本充足',m[s.start]<50?'warn':'ok')+
          '<p class="hint">邀請組為本週一次性測試。起始樣本不足 50 人時，需擴大群組才可製作分析表。</p>'))
    },
    issue(s){
      if(s.start>=s.end)return ['終點須在起始步驟之後。','改為發佈',{end:2},'end']
      if(metrics(s)[s.start]<50)return ['樣本不足 50 人，無法製作分析表。','擴至所有訪客',{segment:0},'segment']
    },
    proof:funnel,
    summary(s){
      const m=metrics(s)
      return [['群組',groups[s.segment]],['分析期間',s.days+' 天'],['起訖',metricNames[s.start]+' → '+metricNames[s.end]],['分母',m[s.start]+' 人'],
        ['整體轉換率',rate(m[s.end],m[s.start])],['報表重點',s.metric?'人數':'比率']]
    },
    review:s=>seg(s,'metric',['比率','人數'],'報表重點')+line(metrics(s).flatMap((n,i)=>i<s.start||i>s.end?[]:[[metricNames[i],s.metric?n+' 人':rate(n,metrics(s)[s.relative&&i>s.start?i-1:s.start])]])),
    export:s=>({steps:metrics(s).slice(s.start,s.end+1)})
  }

  const messages=[
    ['依庭','可以更改取貨日嗎？','我原本選週五到店取貨，臨時要出差。可以改到下週三嗎？','請確認下週三的保留名額。','謝謝你提前告知，請再確認方便取貨的時段。'],
    ['阿傑','禮物包裝的選擇','朋友要搬新家，有適合喬遷的禮物包裝嗎？','請先查暖黃色包裝紙的庫存。','可以附上一張小卡。你希望寫下什麼祝福呢？'],
    ['禾子','週六手作課候補','最近一場額滿了，想問哪裡可以登記候補。','先向課務確認候補名單。','已收到你的問題，我們正在確認下一場的時間。'],
    ['小花','已收到明信片','今天收到了，謝謝你們！','確認明信片已到。','謝謝你回覆收件狀況。']
  ]
  const agents=['小岑','阿漫','子寧']
  const privateLine=txt=>txt.includes('【內部】')
  const visibleReply=s=>s['reply'+s.msg].split('\n').filter(t=>!privateLine(t)).join('\n').trim()
  const customer=s=>`<div class="customer"><small>顧客將看到的文字</small><p>${esc(visibleReply(s)||'尚未填寫')}</p></div>`
  registry.sunday={
    agents,
    icon:'mail',kicker:'SUNDAY　/　TEAM INBOX',steps:['整理對話','交接核對','交接紀錄'],cta:'預覽交接',commit:'保存交接',
    initial:{msg:0,agent:0,notify:true,...Object.fromEntries(messages.flatMap((v,i)=>[['note'+i,v[3]],['reply'+i,v[4]]]))},
    draw(s){
      const [name,subject,body]=messages[s.msg]
      return `<div class="inbox-grid"><aside class="mail-list stack">
        <h2>本週案件　4</h2>${messages.map(([who,heading],i)=>choice('msg',i,s.msg,
          `<span class="avatar">${who[0]}</span><span><b>${who}</b><small>${heading}</small></span>`,'thread')).join('')}
        ${cover('sunday','共享信箱插畫')}</aside>
        <section class="panel"><h2>${subject}</h2>
          <div class="balloon"><b>${name}</b><p>${body}</p></div>${area(s,'reply'+s.msg,'回覆草稿',600,5)}
          ${live(customer(s))}<small>確認後只保存示範，不會送出訊息。</small></section>
        <aside class="panel"><h2>內部交接</h2>${select(s,'agent','接手專員',agents)+area(s,'note'+s.msg,'內部摘要',600,4)}
          ${action('misplace','模擬誤貼內部備註')}<small>標為「【內部】」的整行只供團隊閱讀。</small></aside></div>`
    },
    click(s,cmd){
      const key='reply'+s.msg
      if(cmd==='misplace' && !s[key].includes('【內部】'))s[key]+='\n'+s['note'+s.msg].split('\n').map(t=>'【內部】'+t).join('\n')
    },
    issue(s){
      const key='reply'+s.msg,note='note'+s.msg
      if(s[key].includes('【內部】'))return ['回覆草稿含有內部備註。','移回內部摘要',v=>{
        const pieces=v[key].split('\n')
        const internal=pieces.filter(t=>t.includes('【內部】')).map(t=>t.replaceAll('【內部】','').trim())
        v[note]=[...new Set([...v[note].split('\n'),...internal])].filter(Boolean).join('\n')
        v[key]=pieces.filter(t=>!t.includes('【內部】')).join('\n').trim()
      },key]
      if(!s[key].trim())return ['缺少回覆文字。','使用建議回覆',{[key]:messages[s.msg][4]},key]
    },
    proof:customer,summary:s=>[['顧客',messages[s.msg][0]],['主旨',messages[s.msg][1]],['接手專員',agents[s.agent]],['交接提醒',s.notify?'開啟':'關閉']],
    review:s=>live(line([['團隊內部',s['note'+s.msg]]]))+tick(s,'notify','標記需要跟進'),
    export:s=>({customerReply:visibleReply(s),privateNote:s['note'+s.msg]})
  }

  const questions=[
    ['想參加哪種活動？',['手沖咖啡','活版印刷','其他想法']],
    ['希望安排的時間？',['週六','週日']],
    ['是否需要器材？',['需要','自備']]
  ]
  const pathFor=s=>{
    const rows=[]
    let idx=0
    while(idx<questions.length){
      if(rows.some(r=>r.idx===idx))return {rows,loop:idx}
      const answer=s['answer'+idx]
      const next=s['path'+idx+answer]
      rows.push({idx,answer,next})
      idx=next
    }
    return {rows,loop:-1}
  }
  function pathDisplay(s){
    const {rows,loop}=pathFor(s)
    return `<div class="path-display">${rows.map(r=>`<div><b>Q${r.idx+1}</b>${questions[r.idx][1][r.answer]}</div>`).join(icon('next'))}
      ${icon('next')}${loop<0?pill('完成','ok'):pill('迴圈 Q'+(loop+1),'bad')}</div>`
  }
  registry.foldform={
    pathFor,
    icon:'file',kicker:'FOLDFORM　/　活動調查　03',steps:['跳題編排','試填路徑','表單紀錄'],cta:'檢查所有分支',commit:'保存路徑圖',
    initial:{row:0,answer0:0,answer1:0,answer2:1,path00:1,path01:2,path02:3,path10:2,path11:3,path20:3,path21:3,name:'週末工作坊'},
    draw(s){
      const [title,options]=questions[s.row]
      return `<div class="survey">
        <section class="stack"><h2>表單問題</h2>${questions.map(([q],i)=>choice('row',i,s.row,`<b>0${i+1}</b>${q}`,'question')).join('')}</section>
        <section class="panel stack"><small>設定每個選項的下一題</small><h2>${title}</h2>${options.map((ans,j)=>
          select(s,'path'+s.row+j,ans,['Q1 活動','Q2 時間','Q3 器材','結束'])).join('')}</section>
        <section class="trial stack"><div class="row"><h2>試填</h2>${action('reset-form','重填')}</div>
        ${pathFor(s).rows.map(r=>`<div class="stack tight"><strong>${questions[r.idx][0]}</strong>${seg(s,'answer'+r.idx,questions[r.idx][1],questions[r.idx][0])}</div>`).join('')}</section>
        </div><div class="path-block">${pathDisplay(s)}</div>`
    },
    click(s){s.answer0=s.answer1=0;s.answer2=1},
    issue(s){
      for(let a=0;a<3;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++){
        const r=pathFor({...s,answer0:a,answer1:b,answer2:c})
        if(r.loop>=0){
          const last=r.rows.at(-1)
          return ['Q'+(last.idx+1)+' 連回 Q'+(r.loop+1)+'，分支形成迴圈。','改接結尾',{row:last.idx,['path'+last.idx+last.answer]:3},'path'+last.idx+last.answer]
        }
      }
    },
    proof:pathDisplay,
    summary:s=>[['表單',s.name],['試填題數',pathFor(s).rows.length+' 題'],['順序',pathFor(s).rows.map(r=>'Q'+(r.idx+1)).join(' → ')],['出口','完成']],
    review:s=>input(s,'name','表單名稱',40)+line(pathFor(s).rows.map(r=>[questions[r.idx][0],questions[r.idx][1][r.answer]])),
    reviewIssue:s=>!s.name.trim()?['表單需要名稱。','返回修改',null,'name']:null,
    export(s){
      const {rows:path}=pathFor(s)
      const branches=questions.map((q,i)=>q[1].map((name,j)=>({name,next:s['path'+i+j]})))
      return {path,branches}
    }
  }
})()
