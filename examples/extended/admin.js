(() => {
  'use strict'
  const {registry,icon,action,choice,seg,select,num,range,input,tick,pill,facts,meter,line,
    live,money,pad,clock,table,svg,panel,split,sum,round,toggle,move,clamp,esc}=window.Studio
  const ink=(i,name)=>`<span class="item-image pos-${i}" role="img" aria-label="${name}"></span>`
  const proofs=[
    ['展場輸出','林夏','設計',[['海報印刷',3200],['立牌',1640]]],
    ['市集運輸','楊森','營運',[['場地運送',2800],['包裝',480]]],
    ['樣品打版','魏蓉','設計',[['紙盒打樣',6500]]]
  ]
  const bill=s=>sum(proofs[s.proof][3].map(item=>item[1]))
  const balance=s=>bill(s)-s.exhibit-s.launch
  const slip=s=>`<article class="claim-paper stack">
    <div class="row"><b>支出證明單</b><span class="mono">ER-24${pad(s.proof+1)}</span></div>
    <h2>${proofs[s.proof][0]}</h2>
    <div class="row"><span>${proofs[s.proof][2]}部　${proofs[s.proof][1]}</span><time>12 月 16 日</time></div>
    ${line(proofs[s.proof][3].map(([k,v])=>[k,money(v)]))}
    <div class="row"><span>含稅合計</span><strong>${money(bill(s))}</strong></div><span class="stamp">已附憑單</span>
  </article>`
  registry.claims={
    icon:'file',kicker:'FINANCE  /  支出審核　・　12 月',steps:['分攤作業','覆核傳票','傳票紀錄'],
    initial:{proof:0,exhibit:3200,launch:1640,office:0},cta:'檢查分攤',commit:'保存傳票',
    draw(s){
      return `<div class="claims-board">
        <section class="stack"><h2>待分攤 · 3</h2>${proofs.map(([name,author,org],i)=>
          choice('proof',i,s.proof,`<small>ER-24${pad(i+1)}　/　${org}</small><b>${name}</b><span>${author}</span>`,'claim')).join('')}</section>
        ${slip(s)}
        ${panel('分攤至計畫',num(s,'exhibit','展覽計畫 · 可用 4,000',0,8000,'元')+num(s,'launch','新作發表 · 可用 3,000',0,8000,'元')+
          live(`<div class="allocation"><span style="width:${s.exhibit/bill(s)*100}%"></span><span style="width:${s.launch/bill(s)*100}%"></span></div>`+
            facts(['分攤總額',money(s.exhibit+s.launch)],['未分攤',money(balance(s)),'',balance(s)?'bad':'ok']),'stack')+
          action('fill-gap',icon('plus')+' 補足第二筆'))}
        </div>`
    },
    change(s,key){if(key==='proof'){s.exhibit=Math.min(bill(s),3200);s.launch=Math.min(3000,bill(s)-s.exhibit)}},
    click(s,cmd){if(cmd==='fill-gap')s.launch=Math.max(0,bill(s)-s.exhibit)},
    issue(s){
      if(s.exhibit>4000||s.launch>3000||s.exhibit>bill(s)||bill(s)-s.exhibit>3000){
        const exhibit=Math.min(4000,bill(s))
        return ['分攤超過其中一項計畫的額度。','依可用額度調整',{exhibit,launch:bill(s)-exhibit},'exhibit']
      }
      if(balance(s))return ['金額未平，剩餘差額 '+money(balance(s))+'。','補足第二筆',{launch:bill(s)-s.exhibit},'launch']
    },
    summary:s=>[['憑單',proofs[s.proof][0]],['展覽計畫',money(s.exhibit)],['新作發表',money(s.launch)],['合計',money(bill(s))],['覆核單位',s.office?'專案會計':'出納組']],
    proof:slip,review:s=>seg(s,'office',['出納組','專案會計'],'覆核單位')+'<p>依附單逐筆核對。兩個計畫的分攤總額須等於憑單合計。</p>'
  }

  const stops=[['春草書局',6,135,100],['大橋商場',12,324,71],['星河餐館',7,500,106],
    ['中央劇場',5,472,261],['河西工房',9,212,315],['百貨北門',4,96,230]]
  const vans=[['甲車',18],['乙車',28],['丙車',36]]
  const boxes=s=>sum(s.list.map(i=>stops[i][1]))
  function distance(s){
    let x=295,y=210,total=0
    for(const i of s.list){
      const [,,nx,ny]=stops[i]
      total+=Math.abs(x-nx)+Math.abs(y-ny)
      x=nx
      y=ny
    }
    return round(total/120)
  }
  function city(s){
    return svg(610,388,'街區示意圖，從集貨站依序送往'+s.list.map(i=>stops[i][0]).join('、'),
      `<rect width="610" height="388" rx="12" fill="var(--soft)"/>
      ${Array.from({length:48},(_,i)=>`<rect x="${8+(i%8)*75}" y="${7+Math.floor(i/8)*64}" width="65" height="54" rx="6" fill="${[6,20,35].includes(i)?'var(--tint)':'var(--line)'}"/>`).join('')}
      <path d="M170 -6C179 136 383 191 364 394" stroke="var(--chart2)" stroke-width="28" opacity=".48" fill="none"/>
      <path d="M295 210 ${s.list.map(i=>'H'+stops[i][2]+' V'+stops[i][3]).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linejoin="round"/>
      <rect x="284" y="199" width="22" height="22" fill="var(--ink)"/>
      <text x="295" y="244" text-anchor="middle" class="block-name">集貨站</text>
      ${stops.map(([name,,x,y],i)=>{
        const j=s.list.indexOf(i)
        return `<circle cx="${x}" cy="${y}" r="19" fill="${j<0?'var(--panel)':'var(--accent)'}" stroke="var(--accent)" stroke-width="3"/>
         <text x="${x}" y="${y+6}" text-anchor="middle" style="fill:${j<0?'var(--accent)':'var(--on)'};font-size:18px;font-weight:700">${j<0?'+':j+1}</text>
         <text x="${x}" y="${y+44}" text-anchor="middle" class="block-name">${name}</text>`
      }).join('')}`)
  }
  const shipment=s=>s.list.map(i=>stops[i][0]).join(' → ')
  registry.dispatch={
    icon:'pin',kicker:'街配　/　河西分站　11:30',steps:['配送路線','出車核對','派送紀錄'],cta:'檢查配送',commit:'建立路單',
    initial:{list:[0,2,3],truck:1,driver:0},
    draw(s){
      const cap=vans[s.truck][1]
      return split(panel('河西街區',city(s)+`<div class="stop-list">${stops.map(([name,n],i)=>action('stop:'+i,
        `<b>${name}</b><small>${n} 箱</small>`,'',`aria-pressed="${s.list.includes(i)}"`)).join('')}</div>`,
        pill('單程約 '+distance(s)+' km')),
        panel('裝載清單',seg(s,'truck',vans.map(v=>v[0]+' '+v[1]+' 箱'),'配送車輛')+
          facts(['裝載',boxes(s)+' 箱','上限 '+cap+' 箱',boxes(s)>cap?'bad':'ok'],['總重',boxes(s)*4+' kg','每箱 4 kg'])+
          meter(boxes(s)/cap*100,boxes(s)>cap?'bad':'ok')+
          (s.list.map((idx,i)=>`<div class="row"><b>${pad(i+1)}　${stops[idx][0]}</b>${action('earlier:'+i,'上移','',`aria-label="上移${stops[idx][0]}" ${!i?'disabled':''}`)}</div>`).join('')||'<p>從地圖下方加入配送點。</p>')+
          action('split','拆出超額配送點')+(s.left?.length?`<small>另派　${s.left.map(i=>stops[i][0]).join('、')}</small>`:'')))
    },
    click(s,cmd,[v]){
      if(cmd==='stop'){s.list=toggle(s.list,+v);s.left=(s.left||[]).filter(i=>i!==+v)}
      if(cmd==='earlier')move(s.list,+v,-1)
      if(cmd==='split')splitLoad(s)
    },
    issue(s){
      if(!s.list.length)return ['尚未選擇配送點。','加入春草書局',{list:[0],left:[]}]
      if(boxes(s)>vans[s.truck][1])return ['配送車超載。','拆出超額配送點',splitLoad]
    },
    summary:s=>[['出車',vans[s.truck][0]+' · '+boxes(s)+' 箱'],['停靠順序',shipment(s)],['約計里程',distance(s)+' km'],['另派',s.left?.map(i=>stops[i][0]).join('、')||'無'],['司機',s.driver?'林禾':'許日新']],
    review:s=>seg(s,'driver',['許日新','林禾'],'指定司機')+line(s.list.map(i=>[stops[i][0],stops[i][1]+' 箱'])),
    proof:city
  }
  function splitLoad(s){
    s.left??=[]
    while(boxes(s)>vans[s.truck][1])s.left.unshift(s.list.pop())
  }

  const bakery=[['原味可頌',70,3,1],['黑糖肉桂捲',85,2,0],['鄉村酸種',130,1,0],['巧克力酥',95,1,1]]
  const refunds=s=>bakery.map(([name,price],i)=>[name,s['q'+i],price*s['q'+i]]).filter(row=>row[1]>0)
  const totalRefund=s=>sum(refunds(s).map(v=>v[2]))
  const reasons=['品項誤選','重複結帳','包裝破損']
  const refundLine=s=>line(refunds(s).map(([k,n,v])=>[k+' × '+n,money(v)]))
  registry.counter={
    icon:'file',kicker:'麥角烘焙　/　小南門店　POS 02',steps:['退貨選品','退款核對','退款憑單'],cta:'核對退款',commit:'產生退款憑單',
    initial:{q0:1,q1:0,q2:0,q3:0,reason:0},
    draw(s){
      return split(panel('原收據　#0837',`<div class="bakery">${bakery.map(([name,price,sold,prior],i)=>
        `<div class="pastry stack tight">${ink(i,name)}
        <div class="row"><h3>${name}</h3><b>${money(price)}</b></div>
        <small>購買 ${sold}　·　已退 ${prior}　·　可退 ${sold-prior}</small>
        <div class="counter">${action('qty:'+i+':-1','−','',`aria-label="減少${name}" ${!s['q'+i]?'disabled':''}`)}
        <strong>${s['q'+i]}</strong>${action('qty:'+i+':1','＋','',`aria-label="增加${name}" ${s['q'+i]>=sold||sold===prior?'disabled':''}`)}</div></div>`).join('')}</div>`,
        pill('原單 · 現金')),
        panel('退貨明細',refundLine(s)+facts(['本次退款',money(totalRefund(s))],['退貨件數',sum(refunds(s).map(v=>v[1]))])+
          select(s,'reason','退貨原因',reasons)+action('clear-qty','清空退貨品項')+
          '<small>以原收據單價計算。示範不會退款或變更收銀機餘額。</small>','<span class="mono">R-0837</span>'))
    },
    click(s,cmd,[i,d]){
      if(cmd==='qty')s['q'+i]=clamp(s['q'+i]+Number(d),0,bakery[i][2])
      if(cmd==='clear-qty')bakery.forEach((_,i)=>{s['q'+i]=0})
    },
    issue(s){
      if(!totalRefund(s))return ['未指定退貨商品。','加入一份可頌',{q0:1}]
      const i=bakery.findIndex(([,,sold,p],i)=>s['q'+i]>sold-p)
      if(i>=0)return [bakery[i][0]+'超過可退數量。','調整至原單上限',{['q'+i]:bakery[i][2]-bakery[i][3]}]
    },
    summary:s=>[['原收據','小南門 #0837'],['原因',reasons[s.reason]],['付款方式','現金'],['本次退款',money(totalRefund(s))]],
    proof:refundLine,
    review:s=>select(s,'reason','核對退貨原因',reasons)+'<p>退貨品項及數量只記錄在這張練習憑單。</p>',
    export:s=>({refunds:refunds(s)})
  }

  const staff=['蘇青','何原','顧安','石山','柳夏','楊禾']
  const rota=['1120011','1201120','2012201','0121022','2012102','0200211']
  const days=[...'一二三四五六日']
  const shifts=['休','早','晚']
  const hours=i=>[...rota[i]].filter(x=>x!=='0').length*8
  const validCover=(s,i)=>i!==s.person&&rota[i][s.day]==='0'&&hours(i)<=32
  const shiftList=(s,after=false)=>`<div class="week">${['人員',...days].map(d=>`<small>${d}</small>`).join('')}
    ${staff.map((name,i)=>`<b>${name}</b>`+[...rota[i]].map((v,d)=>{
      const on=d===s.day && (s.person===i||s.cover===i)
      const n=on&&after?(s.person===i?'0':rota[s.person][s.day]):v
      return after?`<span class="shift-${n} ${on?'altered':''}">${shifts[n]}</span>`:
        action('shift:'+i+':'+d,shifts[n],'shift-'+n+(s.day===d && s.cover===i?' proposed':''),`aria-label="${name} 週${days[d]} ${shifts[n]}班" aria-pressed="${i===s.person&&s.day===d}" ${n==='0'?'disabled':''}`)
    }).join('')).join('')}</div>`
  registry.shiftbook={
    dark:true,icon:'calendar',kicker:'WEEK 51　/　12.14 — 12.20',steps:['選取班次','人力核對','換班紀錄'],cta:'核對代班',commit:'登記換班',
    initial:{person:0,day:0,cover:5,notify:true},
    draw(s){
      return split(panel('本週班表',shiftList(s)+'<small>選取原班次，外框顯示代班人。早班與晚班均為 8 小時。</small>',pill('6 位成員'))+
        panel('工時變化',facts([staff[s.person],hours(s.person)-8+' h','原 '+hours(s.person)+' h'],[staff[s.cover],hours(s.cover)+8+' h','原 '+hours(s.cover)+' h',validCover(s,s.cover)?'ok':'bad'])),
        panel(staff[s.person]+' · 週'+days[s.day]+shifts[rota[s.person][s.day]]+'班',staff.map((name,i)=>s.person===i?'':choice('cover',i,s.cover,
          `<b>${name}</b><small>${hours(i)} 小時</small>${pill(rota[i][s.day]!=='0'?'已有班次':hours(i)>32?'滿時數':'可代班',validCover(s,i)?'ok':'warn')}`,'cover-person')).join(''),'<small>每人最多 40 小時</small>'))
    },
    click(s,cmd,[person,d]){
      if(cmd==='shift'){
        s.person=+person;s.day=+d
        s.cover=staff.findIndex((_,i)=>validCover(s,i))
        if(s.cover<0)s.cover=s.person?0:1
      }
    },
    issue(s){
      if(validCover(s,s.cover))return
      const cover=staff.findIndex((_,i)=>validCover(s,i))
      return [rota[s.cover][s.day]!=='0'?'代班者已有班次，時間重疊。':'代班後超過每週 40 小時。',cover>=0?'改由'+staff[cover]+'代班':'改選週一早班',
        cover>=0?{cover}:{person:0,day:0,cover:5},'cover']
    },
    proof:s=>shiftList(s,true),
    summary:s=>[['換班成員',staff[s.person]+' → '+staff[s.cover]],['班次','週'+days[s.day]+shifts[rota[s.person][s.day]]+'班'],['兩人工時',(hours(s.person)-8)+' / '+(hours(s.cover)+8)+' 小時'],['附加提醒',s.notify?'雙方':'無']],
    review:s=>tick(s,'notify','在示範紀錄標記雙方提醒')+'<p>核對標示的兩個班次，原值班人改為休假，代班人接手原班。</p>'
  }

  const bank=[['青禾',6800],['日森',4500],['康橋',2100],['紙港',9250],['巧石',970]]
  const invoices=[['青禾',3600],['日森',4500],['青禾',3200],['紙港',9250],['康橋',2100],['巧石',980]]
  const gross=s=>sum(s.picked.map(i=>invoices[i][1]))
  const difference=s=>gross(s)-s.fee-bank[s.pay][1]
  const matching=s=>invoices.flatMap(([name],i)=>name===bank[s.pay][0]?[i]:[])
  const recon=s=>facts(['銀行入帳',money(bank[s.pay][1])],['應收合計',money(gross(s))],
    ['扣除匯費後',money(gross(s)-s.fee)],['差額',money(difference(s)),'',difference(s)?'bad':'ok'])
  const payLine=(v,i,prefix)=>`<span><b>${v[0]}</b><small class="mono">${prefix}-12${pad(i+1)}</small></span><strong>${money(v[1])}</strong>`
  registry.remit={
    icon:'layers',kicker:'REMIT　/　營業戶 021　・　TWD',steps:['銀行流水','沖銷預覽','對帳紀錄'],cta:'核對分錄',commit:'完成沖銷',
    initial:{pay:4,picked:[5],fee:10,account:0},
    draw(s){
      return live(recon(s),'sheet totals')+split(
        panel('銀行流水',bank.map((v,i)=>choice('pay',i,s.pay,payLine(v,i,'BK'),'payline')).join('')+
          num(s,'fee','從應收款扣除的匯費',0,50,'元'),'<small>本期 5 筆</small>'),
        panel('應收憑單',invoices.map((v,i)=>action('invoice:'+i,payLine(v,i,'AR')+
          icon(s.picked.includes(i)?'check':'plus'),'payline',`aria-pressed="${s.picked.includes(i)}"`)).join(''),
          action('match','選取同名憑單')),'equal')
    },
    change(s,key){if(key==='pay'){s.picked=[];s.fee=0}},
    click(s,cmd,[i]){
      if(cmd==='match')s.picked=matching(s)
      if(cmd==='invoice')s.picked=toggle(s.picked,+i)
    },
    issue(s){
      const match=matching(s)
      if(match.length!==s.picked.length||s.picked.some(i=>!match.includes(i)))
        return ['應收憑單缺漏或付款方不同。','比對同一付款方',{picked:match}]
      if(difference(s))return ['應收與入帳未平衡。','依差額修正匯費',{fee:gross(s)-bank[s.pay][1]},'fee']
    },
    summary:s=>[['付款方',bank[s.pay][0]],['銀行存款（借）',money(bank[s.pay][1])],['手續費（借）',money(s.fee)],['應收款（貸）',money(gross(s))],['帳別',s.account?'專案帳':'營業帳']],
    proof:s=>line(s.picked.map(i=>['AR-12'+pad(i+1),money(invoices[i][1])])),
    review:s=>seg(s,'account',['營業帳','專案帳'],'科目')+'<p>借方合計與貸方相同。沖銷紀錄保留每一張應收憑單。</p>',
    export:s=>({invoices:s.picked.map(i=>'AR-12'+pad(i+1))})
  }

  const goods=[
    ['山徑日用背包','BP-142',8,12,23,9],['琥珀琺瑯杯','MG-008',46,25,12,8],
    ['霧白營燈','LT-213',5,8,18,11],['山紋野餐毯','BL-036',32,18,10,9]
  ]
  const stores=['山集本店','中區物流倉']
  function stock(s){
    const g=goods[s.product],i=2+2*s.from,j=s.from?2:4
    return {name:g[0],sku:g[1],start:g[i],limit:g[i+1],dest:g[j],target:g[j+1]}
  }
  const stockSummary=s=>{
    const {start,limit,dest,target}=stock(s)
    return `<div class="transfer">${[[start,limit,-s.units],[dest,target,s.units]].map(([n,m,d],i)=>
      `<div class="stack tight"><h3>${stores[i?1-s.from:s.from]}</h3>${facts(['現有',n],['調撥後',n+d,'',n+d<m?'warn':'ok'])}
      ${meter((n+d)/(start+dest)*100,n+d<m?'warn':'ok')}<small>安全水位 ${m} 件</small></div>`).join(icon('next'))}</div>`
  }
  registry.stockroom={
    icon:'layers',kicker:'STOCKROOM / 山集　・　2 個倉點',steps:['調撥商品','庫存核對','調撥台帳'],cta:'核對庫存',commit:'保存調撥單',
    initial:{product:0,from:1,units:4,service:0},
    draw(s){
      const {name,start,limit,dest,target}=stock(s)
      return split(panel('庫存目錄',goods.map(([name,sku,here,floor,there],i)=>choice('product',i,s.product,
        `${ink(i,name)}<span><b>${name}</b><small>${sku}</small></span><span>本店 ${here}</span><span>物流倉 ${there}</span>${pill(here<floor?'本店低量':'存量充足',here<floor?'warn':'ok')}`,'stock-row')).join(''),
        '<small>單位 · 件</small>')+panel('兩倉對照',live(stockSummary(s)),pill('合計 '+(start+dest)+' 件')),
        panel(name,select(s,'from','撥出倉點',stores)+num(s,'units','調撥數量',1,60,'件')+
          line([['撥出倉可用',Math.max(0,start-limit)+' 件'],['撥入倉缺口',Math.max(0,target-dest)+' 件']])+
          action('restock','補足目的倉缺口')+'<small>目的倉已達安全水位時，預設調撥 1 件。若來源不足，先反向查看另一倉點。</small>'))
    },
    change(s,key){
      if(key==='product'){
        s.from=goods[s.product][2]<goods[s.product][3]?1:0
        pickAmount(s)
      }
    },
    click(s){pickAmount(s)},
    issue(s){
      const {start,limit}=stock(s)
      if(start<=limit)return ['來源倉已到安全水位。','改從另一倉調出',v=>{v.from=1-v.from;pickAmount(v)},'from']
      if(start-s.units<limit)return ['調撥會讓庫存跌破安全水位。','改為部分調撥',{units:start-limit},'units']
    },
    proof:stockSummary,
    summary:s=>[['商品',stock(s).sku+' · '+stock(s).name],['倉點',stores[s.from]+' → '+stores[1-s.from]],['數量',s.units+' 件'],['調出後',stock(s).start-s.units],['調入後',stock(s).dest+s.units],['方式',s.service?'專車':'例行配送']],
    review:s=>seg(s,'service',['例行配送','專車'],'運送方式')+'<p>兩個倉點的庫存合計不變。數量以本次的原始庫存快照為準。</p>'
  }
  function pickAmount(s){
    const {start,limit,dest,target}=stock(s)
    s.units=Math.max(1,Math.min(start-limit,target-dest))
  }

  const rooms=['A 日光棚','B 白棚','C 錄音室']
  const dates=['20261214','20261221','20261228','20270104']
  const dateLabel=i=>dates[i].slice(4,6)+'/'+dates[i].slice(-2)
  const blocked=[[9,12,14,10],[12,11,15,9],[16,14,9,13]]
  const booked=(s,i,h)=>h>=blocked[s.room][i]&&h<blocked[s.room][i]+2
  const when=(s,i)=>s.special[i]??s.hour
  const clash=(s,i)=>booked(s,i,when(s,i))
  const hoursList=[9,10,11,12,13,14,15,16,17]
  const bookings=s=>line(dates.map((_,i)=>[dateLabel(i)+'　'+rooms[s.room],pad(when(s,i))+':00–'+pad(when(s,i)+1)+':00']))
  registry.daymark={
    icon:'calendar',kicker:'DAYMARK   /   冬季拍攝企劃',steps:['每週時段','檢查例外','系列紀錄'],cta:'檢查衝突',commit:'產生日曆',format:'行事曆',
    initial:{hour:16,room:0,special:{},title:'冬季商品拍攝'},
    draw(s){
      const count=dates.filter((_,i)=>clash(s,i)).length
      return split(panel('每週一 · 連續四週',
        `<div class="booking-grid"><small>時間</small>${dates.map((_,i)=>`<b>${dateLabel(i)}</b>`).join('')}
        ${hoursList.map(h=>`<span>${pad(h)}:00</span>`+dates.map((_,i)=>{
          const occupied=booked(s,i,h),active=h===when(s,i)
          const text=active?(occupied?'衝突':s.special[i]?'例外':'預約'):occupied?'已訂':'＋'
          return action('slot:'+i+':'+h,text,occupied?'busy':'',`aria-label="${dateLabel(i)} ${pad(h)} 時 ${text}" aria-pressed="${active}"`)
        }).join('')).join('')}</div>`,
        pill(count?'衝突 '+count+' 場':'無衝突',count?'bad':'ok')),
        panel('系列設定',select(s,'room','場地',rooms)+select(s,'hour','共同起始時間',hoursList.map(h=>[h,pad(h)+':00']))+
        bookings(s)+action('clear-exceptions','還原所有例外')+'<small>每次一小時。直接點選某一週的格位，只會變更那一場。</small>'))
    },
    click(s,cmd,[i,h]){
      if(cmd==='slot'){if(+h===s.hour)delete s.special[i];else s.special[i]=+h}
      if(cmd==='clear-exceptions')s.special={}
    },
    issue(s){
      const i=dates.findIndex((d,n)=>clash(s,n))
      if(i>=0){
        const next=hoursList.filter(h=>!booked(s,i,h)).sort((a,b)=>Math.abs(a-when(s,i))-Math.abs(b-when(s,i)))[0]
        return [dateLabel(i)+' 的時段衝突。','只改這一場至 '+pad(next)+':00',v=>{if(next===v.hour)delete v.special[i];else v.special[i]=next}]
      }
    },
    summary:s=>[['場地',rooms[s.room]],['系列名稱',s.title],['週期','每週一 · 4 場'],['個別調整',Object.keys(s.special).length+' 場']],
    proof:bookings,review:s=>input(s,'title','行事曆名稱',20)+'<p>時間以台北當地時間顯示。下載會保留個別調整後的四筆時段。</p>',
    reviewIssue:s=>!s.title.trim()?['請填寫系列名稱。','返回填寫',null,'title']:null,
    file(s){
      const title=s.title.replace(/[\\,;]/g,m=>'\\'+m)
      const events=dates.flatMap((d,i)=>{
        const h=when(s,i)
        return ['BEGIN:VEVENT','UID:daymark-'+d+'-'+s.room+'-'+h+'@example.test','DTSTAMP:20261201T000000Z',
          'DTSTART:'+d+'T'+pad(h-8)+'0000Z','DTEND:'+d+'T'+pad(h-7)+'0000Z',
          'SUMMARY:'+title,'LOCATION:'+rooms[s.room],'END:VEVENT']
      })
      return {ext:'ics',type:'text/calendar',body:['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DesignWeave//Daymark//ZH',...events,'END:VCALENDAR',''].join('\r\n')}
    }
  }

  const people=[['周澤文','編輯',[3,2,1,2]],['吳芷晴','編輯',[3,2,1,2]],['林青','校對',[2,1,1,1]],['方以寧','訪客',[1,1,0,0]]]
  const resources=['文章','媒體庫','頁面','電子報']
  const permissions=['無','檢視','編輯','發布']
  const diffs=s=>resources.flatMap((resource,i)=>{
    const old=people[s.user][2][i]
    return old<s.levels[i]?[[resource,permissions[old]+' → '+permissions[s.levels[i]]]]:[]
  })
  const regular=(s,i)=>people[s.user][2][i]
  registry.gatehouse={
    icon:'shield',kicker:'GATEHOUSE　/　編輯部　・　TEAM 04',steps:['權限提案','差異核對','授權紀錄'],
    initial:{user:2,levels:[2,2,1,1],hours:4,reason:'臨時協作上傳'},cta:'檢查權限',commit:'產生授權紀錄',
    draw(s){
      return split(panel('資源權限',`<div class="permissions">${resources.map((name,i)=>
        `<div class="permission"><b>${name}</b>${permissions.slice(1).map((label,j)=>{
          const fixed=regular(s,i)>j,active=s.levels[i]>j
          return action('grant:'+i+':'+(j+1),label+`<small>${fixed?'角色既有':active?'暫時新增':'未授權'}</small>`,
            '',`aria-pressed="${active}" aria-label="${name} · ${label}" ${fixed?'disabled':''}`)
        }).join('')}</div>`).join('')}</div>`+
        '<p class="hint">同一列權限逐級包含。點擊已選的臨時層級可取消該層以上權限。原始角色保留。</p>',pill(people[s.user][1])),
        panel('臨時授權',select(s,'user','成員',people.map(v=>v[0]+' · '+v[1]))+range(s,'hours','有效時數',1,24,' 小時')+
          '<h3>將變更的項目</h3>'+(diffs(s).length?line(diffs(s)):'<p>沒有新增權限。</p>')+
          live(`<small>限一項資源、最多 8 小時，排除發布。到期後還原原始角色。${s.hours>8?'目前時間過長。':''}</small>`)))
    },
    change(s,key){if(key==='user')s.levels=[...people[s.user][2]]},
    click(s,cmd,[i,n]){if(cmd==='grant')s.levels[i]=s.levels[i]>=+n?+n-1:+n},
    issue(s){
      if(diffs(s).length!==1||s.levels.some((v,i)=>v===3&&v>regular(s,i))){
        const levels=[...people[s.user][2]]
        const i=levels.findIndex(v=>v<2)
        levels[i]++
        return ['臨時權限範圍須為單一資源，且不能新增發布。','限縮至'+resources[i]+permissions[levels[i]],{levels}]
      }
      if(s.hours>8)return ['臨時授權超過 8 小時。','縮短至 8 小時',{hours:8},'hours']
    },
    proof:s=>line(diffs(s)),
    summary:s=>[['成員',people[s.user][0]],['變更項目',diffs(s).map(v=>v.join(' ')).join('、')],['期限',s.hours+' 小時'],['用途',s.reason]],
    review:s=>input(s,'reason','申請理由',80)+'<p>時間到期後回復既有角色。本機紀錄不會改動真實成員。</p>',
    reviewIssue:s=>!s.reason.trim()?['需要填寫申請理由。','填寫理由',null,'reason']:null
  }

  const services=[['API Gateway',['Checkout','Events']],['Media CDN',['Events']],['Checkout',[]],['Events',[]]]
  const events=[[0,9,'延遲偏高'],[0,12,'閘道逾時'],[1,14,'分發延遲'],[0,15,'流量突增'],[2,16,'檢查失敗'],[3,17,'佇列積壓'],[2,20,'結帳延遲']]
  const impact=s=>[services[s.service][0],...services[s.service][1]]
  const delayed=s=>events.filter(([idx,h])=>impact(s).includes(services[idx][0])&&h>=s.start&&h<s.start+s.span)
  function usage(s){
    const values=[16,13,20,8,9,12,21,35,58,60,65,70,96,88,55,57,53,71,81,92,98,86,60,33]
    return svg(740,252,'每小時負載，選擇 '+s.start+' 至 '+(s.start+s.span)+' 時',
      `${[10,60,110,160,210].map(y=>`<path stroke="var(--line)" d="M0 ${y}h730"/>`).join('')}
      <rect x="${s.start*30+4}" y="2" width="${s.span*30}" height="214" fill="var(--accent)" opacity=".2"/>
      ${values.map((v,i)=>`<rect x="${i*30+8}" y="${210-v*2}" width="21" height="${v*2}" rx="4" fill="${busy(i)?'var(--warn)':s.start<=i&&i<s.start+s.span?'var(--accent)':'var(--control)'}"/>
        ${i%3===0?`<text x="${i*30+4}" y="240">${pad(i)}:00</text>`:''}`).join('')}`)
  }
  const busy=h=>[12,13,18,19,20,21].includes(h)
  const timeBox=s=>pad(s.start)+':00–'+pad(s.start+s.span)+':00'
  registry.pulsegrid={
    icon:'pulse',dark:true,kicker:'PULSEGRID   /   MAINTENANCE',steps:['時段試算','公告預覽','維護紀錄'],cta:'核對影響',commit:'保存公告',
    initial:{service:0,start:15,span:2,channel:0},
    draw(s){
      return split(panel('全站負載 · 24 小時',live(usage(s))+
          '<div class="row"><small>峰值時段　12–14 時、18–22 時</small><small>底色區間為選取時段</small></div>',pill('本機預估'))+
        panel('將暫停的通知',live(delayed(s).length?
          line(delayed(s).map(([idx,h,title])=>[pad(h)+':00',services[idx][0]+' · '+title])):'<p>目前時段沒有已知通知。</p>')),
        panel('窗口設定',select(s,'service','目標服務',services.map(v=>v[0]))+range(s,'start','開始時間',0,23,':00')+
          seg(s,'span',[[1,'1 小時'],[2,'2 小時'],[3,'3 小時']],'維護長度')+
          live(facts(['時段',timeBox(s)],['通知',delayed(s).length+' 筆']))+'<h3>服務依賴</h3><div class="row">'+
          impact(s).map(n=>pill(n)).join(icon('next'))+'</div>'))
    },
    issue(s){
      const open=h=>h+s.span<=24&&Array.from({length:s.span},(_,i)=>!busy(h+i)).every(Boolean)
      if(!open(s.start)){
        const next=Array.from({length:24},(_,i)=>i).filter(open).sort((a,b)=>Math.abs(a-s.start)-Math.abs(b-s.start))[0]
        return ['窗口跨日或遇到流量尖峰。','改至 '+pad(next)+':00',{start:next},'start']
      }
    },
    summary:s=>[['服務',services[s.service][0]],['維護時段',timeBox(s)],['相依服務',services[s.service][1].join('、')||'無'],['暫停通知',delayed(s).length+' 筆'],['公告位置',s.channel?'系統公告':'值班群組']],
    proof:usage,review:s=>seg(s,'channel',['值班群組','系統公告'],'公告位置')+'<p>範例僅暫停通知。偵測和歷史事件仍保留，未發送任何訊息。</p>',
    export:s=>({affected:impact(s),muted:delayed(s)})
  }
})()
