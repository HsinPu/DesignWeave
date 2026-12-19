(() => {
  'use strict'
  const {registry,icon,action,choice,seg,select,input,tick,pill,svg}=studio
  const submit=label=>action('review',label+icon('next'),'primary')
  const warning=`<small class="practice">${icon('lock',14)}離線練習，請勿輸入真實帳號或密碼。</small>`
  const lead=(title,sub)=>`<div class="stack tight"><h1 tabindex="-1">${title}</h1><p class="sub">${sub}</p></div>`
  const account='guest@example.test'
  const devices=[
    ['旅店平板','澎湖 · 19:42','phone','C2'],
    ['個人筆電','台北 · 19:41','screen','A7'],
    ['未知裝置','位置不明 · 19:39','alert','??']
  ]
  const deviceTile=([name,place,ic,code])=>`${icon(ic,26)}<span><b>${name}</b><small>${place}</small></span><span class="mono">${code}</span>`
  registry.cove={
    icon:'pin',kicker:'COVE MEMBERS',steps:['辨識裝置','登入偏好','最近活動'],commit:'進入旅人帳戶',
    initial:{device:0,rejected:false,days:0,notify:true},
    draw(s){
      return `<div class="welcome">
        <figure class="coast"><img src="../cove/hero.webp" alt="海灣的度假旅宿">
          <figcaption><small>COVE　/　ISLAND RETREATS</small><strong>潮聲又近了。</strong><span>旅人會員 · 台灣離島</span></figcaption>
        </figure>
        <section class="login stack">${lead('這是你剛才的登入嗎？',account+'<br>核對螢幕上的裝置代號，再繼續旅程。')}
          <div class="stack tight">${devices.map((d,i)=>i===2&&s.rejected?
            `<div class="device blocked">${deviceTile(d)}${pill('已拒絕','bad')}</div>`:
            choice('device',i,s.device,deviceTile(d),'device')).join('')}</div>
          ${submit('這是我的裝置')}${s.device===2?action('deny','拒絕這筆登入','deny'):''}
          ${warning}
        </section>
      </div>`
    },
    change(s,key){if(key==='device')s.days=0},
    click(s,cmd){if(cmd==='deny'){s.rejected=true;s.device=0;s.days=0;return '已拒絕未知裝置，請核對旅店平板。'}},
    issue:s=>s.device===2?['無法識別這台裝置，先拒絕登入。','拒絕並切回旅店平板',{device:0,days:0,rejected:true},'device']:null,
    summary:s=>[['已確認裝置',devices[s.device][0]+' · '+devices[s.device][3]],['時間與地點',devices[s.device][1]],['信任期限',s.days?'7 天':'本次使用'],['通知',s.notify?'保留站內提醒':'不提醒'],['未知裝置',s.rejected?'已拒絕':'尚未授權']],
    proof:s=>`<div class="device inset">${deviceTile(devices[s.device])}</div>`,
    review:s=>seg(s,'days',['僅限本次','記住 7 天'],'信任期限')+
      '<p>共用設備只可使用單次登入。離開旅店前，請登出並清除。</p>'+tick(s,'notify','顯示站內登入提醒'),
    reviewIssue:s=>s.device===0 && s.days?['旅店平板為共用裝置。','改為僅限本次',{days:0},'days']:null
  }
  const codes=['ORBIT-45','MINT-83','DUSK-67']
  const devicesForKey=['個人筆電','隨身金鑰','備用手機']
  const orbit=svg(300,148,'兩組星環環繞通行密鑰',
    `<g fill="none" stroke="var(--accent)" stroke-width="1.4">
      <ellipse cx="150" cy="73" rx="132" ry="45" transform="rotate(20 150 73)"/>
      <ellipse cx="150" cy="73" rx="132" ry="45" transform="rotate(-20 150 73)"/>
      <circle cx="150" cy="73" r="42" fill="var(--panel)"/>
      <path d="M143 77a12 12 0 1 1 10-10l18 18-6 6-6-6-4 4-5-5Z" fill="var(--tint)" stroke-width="3"/>
      <circle cx="139" cy="62" r="2" fill="var(--accent)"/></g>
      <g fill="var(--accent)"><circle cx="47" cy="83" r="5"/><circle cx="198" cy="14" r="4"/><path d="m251 34 4 9 9 4-9 3-4 10-4-10-9-3 9-4Z"/></g>`)
  function fallback(s){
    s.mode=1
    s.cancelled=true
    s.code=''
  }
  registry.keyring={
    dark:true,icon:'shield',kicker:'KEYRING  /  RECOVERY',steps:['選擇方式','身分確認','復原紀錄'],commit:'完成復原',
    initial:{device:0,mode:0,cancelled:false,code:'',used:[0],protect:true},
    draw(s){
      return `<section class="login stack vault">${orbit}
        ${lead('回到你的保管庫','選擇一台可信任的裝置，或使用一次性備援碼。')}
        ${seg(s,'mode',['通行密鑰','備援碼'],'復原方式')}
        ${s.mode?`${s.cancelled?'<p class="warn">已取消裝置驗證。改用下列練習碼。</p>':''}
          <div class="stack tight">${codes.map((code,i)=>action('fill:'+i,`<b class="mono">${code}</b>${s.used.includes(i)?'已使用':'填入示範碼'}`,'backup')).join('')}</div>
          ${input(s,'code','輸入一組示範備援碼',12,'spellcheck="false"')}${submit('檢查備援碼')}`:
          `${select(s,'device','使用裝置',devicesForKey)}
            ${submit('模擬裝置驗證')}${action('abort','取消並使用備援碼','text-button')}`}
        ${warning}
      </section>`
    },
    click(s,cmd,[id]){
      if(cmd==='abort'){fallback(s);return '已取消裝置驗證。'}
      if(cmd==='fill')s.code=codes[+id]
    },
    change(s,key){if(key==='mode'){s.code='';s.cancelled=false}},
    issue(s){
      if(!s.mode)return s.device===2?['備用手機不在附近。','改用備援碼',fallback,'code']:null
      const i=codes.indexOf(s.code.toUpperCase().trim())
      if(i>=0 && !s.used.includes(i))return
      const fresh=codes.find((_,j)=>!s.used.includes(j))
      return fresh?[i<0?'請使用本頁的練習碼。':'這組備援碼已經使用過。','填入可用碼',{code:fresh},'code']:
        ['本次可用的備援碼已用完。','改用個人筆電',{device:0,mode:0,code:''},'mode']
    },
    summary:s=>[['復原方式',s.mode?'一次性備援碼':devicesForKey[s.device]],['已用備援碼',s.used.length+' / 3'],['復原後',s.protect?'結束其他工作階段':'保留其他裝置']],
    review:s=>tick(s,'protect','結束其他裝置的工作階段')+'<p>確認後才會消耗這組練習碼。本頁不會呼叫系統金鑰。</p>',
    save(record,s){
      if(s.mode)s.used=[...s.used,codes.indexOf(s.code.toUpperCase().trim())]
      record.used=[...s.used]
      record.code=s.code=''
      s.validated=false
    }
  }
  const addresses=['mo••@example.test','la••@example.test']
  const currentCode=s=>String(413862+(s.seq%500000))
  const envelope=svg(510,414,'一封飛往 Daypost 信箱的信',
    `<g stroke="#183897" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
      <path fill="none" d="M32 310Q-5 194 123 134T180 32" stroke-dasharray="10 15"/>
      <g transform="rotate(-12 264 223)"><path d="M84 160 260 42l176 118v194H84Z" fill="#f46c49"/>
      <rect x="132" y="74" width="255" height="226" rx="10" fill="#fffdf6"/>
      <path d="M173 132h138m-138 32h177m-177 32h106" fill="none"/>
      <path d="m84 160 176 106 176-106v194H84Z" fill="#fff6d8"/>
      <path d="m85 354 175-127 176 127Z" fill="#fff"/>
      <circle cx="260" cy="248" r="32" fill="#ff664a"/><path d="m245 248 11 11 19-22" fill="none" stroke="white"/></g>
      <path d="m421 34 8 29 29 7-29 8-8 28-8-28-29-8 29-7ZM35 226h54M25 254h43M47 282h46" fill="#fff"/></g>`)
  registry.daypost={
    icon:'mail',kicker:'DAYPOST  /  INBOX',steps:['收取郵件','核對信箱','確認信'],commit:'完成驗證',
    initial:{address:0,seq:0,typed:'',old:'',use:0},
    alias:s=>addresses[s.address],
    enter(s){
      const index=document.getElementById('recipient').selectedIndex
      if(index!==s.fromRecipient){
        if(index!==s.address){s.address=index;this.change(s,'address')}
        s.fromRecipient=index
      }
    },
    draw(s){
      return `<div class="mailbox"><figure>${envelope}<figcaption>Daypost<span>✳</span></figcaption></figure>
        <section class="login stack">
        ${lead('信到囉！','練習信件只出現在這裡，無需開啟信箱。')}
        ${select(s,'address','收件別名',addresses)}
        <div class="paper-mail stack tight"><div class="row"><b>${addresses[s.address]}</b>${pill('最新 · #'+(s.seq+1),'ok')}</div>
          <div class="row"><strong class="mono">${currentCode(s)}</strong>${action('copy-mail','直接填入')}</div>
          ${s.old?`<small>上一封　<s>${s.old}</s>　已失效</small>`:''}</div>
        ${input(s,'typed','六位數示範碼',6,'inputmode="numeric" placeholder="000000"')}
        <div class="row">${action('resend',icon('reset')+' 重新寄送','text-button')}${submit('核對信箱')}</div>${warning}
        </section></div>`
    },
    change(s,key){if(key==='address'){s.seq++;s.old='';s.typed=''}},
    click(s,cmd){
      if(cmd==='resend'){s.old=currentCode(s);s.seq++;s.typed='';return '已重發。請用第 '+(s.seq+1)+' 封郵件。'}
      if(cmd==='copy-mail')s.typed=currentCode(s)
    },
    issue:s=>s.typed!==currentCode(s)?[s.old && s.typed===s.old?'這是重發之前的舊碼。':'輸入最新信件的六位數練習碼。','填入最新碼',{typed:currentCode(s)},'typed']:null,
    summary:s=>[['收件別名',addresses[s.address]],['有效郵件','第 '+(s.seq+1)+' 封'],['用途',s.use?'訂閱信箱':'登入信箱']],
    review:s=>seg(s,'use',['登入信箱','訂閱信箱'],'地址用途')+'<p>切換收件別名後要重新驗證。每一封信只能使用一次。</p>',
    save(record,s){record.typed='';s.typed='';s.old=currentCode(s);s.seq++;s.validated=false}
  }

  const teams=[
    ['北辰設計','North ID',['設計檔案','專案清單','內部通訊錄']],
    ['橋川工程','Arch Connect',['圖面資料夾','工地週報','工時表']]
  ]
  const person=['內部成員','協作夥伴']
  const landing=s=>teams[s.destination][2][s.tool]
  registry.portal={
    icon:'grid',kicker:'PORTICO / FEDERATED ACCESS',steps:['選擇組織','應用核對','應用入口'],commit:'開啟示範入口',
    initial:{org:0,destination:0,role:0,tool:1,remember:false},
    enter(s){
      const code=document.getElementById('org').value.trim().toLowerCase()
      const org=['north','arch'].indexOf(code)
      if(org>=0 && org!==s.fromOrg){s.org=org;s.fromOrg=org}
    },
    draw(s){
      return `<div class="orgwall"><aside class="stack">
        <small>INVITATION　/　0214</small><h2>你受邀使用</h2><strong>${landing(s)}</strong>
        <div>${teams[s.destination][0]}　·　${teams[s.destination][1]}</div>
        <hr>${select(s,'destination','示範邀請來自',teams.map(v=>v[0]))}
        ${seg(s,'tool',teams[s.destination][2],'受邀應用')}
        </aside><section class="login stack">
          ${lead('選擇登入身分','使用與邀請相符的組織帳戶。')}
          ${teams.map(([name,id],i)=>choice('org',i,s.org,`<span class="org-logo">${id[0]}</span><span><b>${name}</b><small>${id}</small></span>${icon(s.org===i?'check':'next')}`,'device')).join('')}
          ${seg(s,'role',person,'帳戶類型')}
          <p class="hint">${s.role?'協作夥伴只可檢視'+teams[s.org][2][0]:'內部成員可使用本組織的 3 項應用。'}</p>
          ${submit('透過 '+teams[s.org][1]+' 繼續')}${warning}
        </section></div>`
    },
    issue(s){
      if(s.org!==s.destination)return ['目前身分與受邀組織不同。','切換至'+teams[s.destination][0],{org:s.destination},'org']
      if(s.tool && s.role)return ['此應用限受邀組織的內部成員使用。','選擇示範成員帳戶',{role:0},'role']
    },
    summary:s=>[['目的地',landing(s)],['組織',teams[s.org][0]],['身分',person[s.role]],['登入方式',teams[s.org][1]],['下次預選',s.remember?'本組織':'無']],
    review:s=>tick(s,'remember','本次示範預選相同組織')+'<p>只保留組織偏好，不保留身分憑證。</p>',
    save(record,s){s.validated=false;s.org=s.remember?s.org:0;s.role=0},
    after:s=>`<div class="inset">${icon('grid')}　${landing(s)} · ${s.role?'唯讀':'成員模式'}</div>`
  }

  const readers=[['椪柑','1212','島上的鳥',20,'鳥'],['白桃','4242','山徑手札',30,'山'],['栗子','1357','貓的書籤',15,'貓']]
  const pin=s=>s.pin===readers[s.reader][1]
  registry.hearth={
    icon:'lock',dark:true,kicker:'HEARTH  /  FAMILY READING',steps:['選擇讀者','解鎖確認','共讀書籤'],commit:'建立本次書籤',
    initial:{reader:0,duration:15,pin:'',page:0},
    enter(s){
      const current=Number(document.querySelector('[data-profile][aria-pressed=true]').dataset.profile)
      if(current!==s.fromReader){
        if(current!==s.reader){s.reader=current;this.change(s,'reader')}
        s.fromReader=current
      }
    },
    draw(s){
      const who=readers[s.reader]
      return `<div class="hearth"><section class="login stack">${lead('今晚換誰讀？','選擇讀者，設定閱讀時間，再輸入練習 PIN。')}
        <div class="readers">${readers.map(([name,,,,mark],i)=>choice('reader',i,s.reader,
          `<span>${mark}</span>${name}`,'reader')).join('')}</div>
        <div class="row"><b>《${who[2]}》</b>${pill('剩下 '+who[3]+' 分鐘')}</div>
        ${seg(s,'duration',[[10,'10 分'],[15,'15 分'],[20,'20 分'],[30,'30 分']],'閱讀時間')}
        ${input(s,'pin','練習 PIN　'+who[1],4,'inputmode="numeric" type="password"')}
        ${submit('解鎖閱讀')}${warning}</section></div>`
    },
    change(s,key){if(['reader','duration'].includes(key)){s.pin='';s.page=0}},
    issue(s){
      const who=readers[s.reader]
      if(s.duration>who[3])return ['超過'+who[0]+'剩下的閱讀時間。','改為 '+who[3]+' 分鐘並重新解鎖',{duration:who[3],pin:''},'pin']
      if(!pin(s))return ['請使用'+who[0]+'的四位數練習 PIN。','重新輸入',null,'pin']
    },
    summary:s=>[['讀者',readers[s.reader][0]],['讀物',readers[s.reader][2]],['閱讀時間',s.duration+' 分鐘'],['書籤','第 '+(s.page+1)+' 章']],
    review:s=>seg(s,'page',['第一章','第二章','第三章'],'書籤位置')+'<p>登出後立刻重新上鎖，家人看不到本次書籤。</p>',
    save(record,s){record.pin=s.pin='';s.validated=false}
  }
})()
