const scenarios=['A · 上游觀察','B · 近岸觀察']
const sheets=[{position:42,memo:'從上游記錄主纜輪廓。'},{position:78,memo:'比較右岸橋台與步道落差。'}]
let variant=0,booking=null
const label=r=>scenarios[r.variant]+' · '+r.position+' + '+(120-r.position)+' m'
function remember(s){sheets[s.variant]={position:s.position,memo:s.memo}}
function start(i){variant=+i;open({...sheets[variant],variant,topic})}
const plans=place('study','studies',()=>`<div class="stack">${msg('兩案對讀',sections[topic][0]+' · 尺寸為比較用示意值。')}
  <div class="grid">${sheets.map(({position,memo},i)=>`<article>${msg(label({position,variant:i}),memo)}${button('edit:'+i,'編輯方案 '+(i?'B':'A'))}</article>`).join('')}</div>${links(records(),label)}</div>`,
  {edit:start},{where:'.zoom',after:true,label:'兩案研究圖'})
place('walk','drawing',()=>booking?`<article>${msg(label(booking),booking.memo)}${jump('study','對讀兩案')}</article>`:jump('study','帶入研究圖'),
{},{where:'#status',after:true})
let pass=null
place('pass','guide',()=>pass?msg(label(pass),pass.memo):'',{},{where:'#note',after:true,label:'綁定圖說'})
Object.assign(p,{
  initial:{...base.initial,variant:0,topic:0,memo:sheets[0].memo},
  ready(){
    $('#parts').addEventListener('click',()=>{draft().topic=topic;booking=null;plans()})
    $('#make').addEventListener('click',()=>{pass=booking&&structuredClone(booking)})
  },
  draw(s){
    return base.draw(s)+panel('對照研究',seg(s,'variant',scenarios,'方案')+input(s,'memo','圖面註記',28)+
      live(line([['本案',label(s)],['對照案',label({...sheets[1-s.variant],variant:1-s.variant})],['導覽主題',sections[s.topic][0]]])))
  },
  change(s,k,old){
    if(k==='variant'){remember({...s,variant:old});variant=s.variant;Object.assign(s,sheets[variant])}
    if(k==='position'||k==='memo')remember(s)
  },
  issue(s){return base.issue(s)||(!s.memo.trim()?['圖說缺少註記。','加上主題',{memo:sections[s.topic][0]},'memo']:null)},
  summary:s=>[...base.summary(s),['方案',scenarios[s.variant]],['註記',s.memo],['主題',sections[s.topic][0]]],
  save(r){remember(r);booking=structuredClone(r);chapter(r.topic)},
  file(r){
    const file=base.file(r)
    file.body=file.body.replace('</svg>',()=>`<text x="352" y="354" font-size="14" text-anchor="middle">${esc(scenarios[r.variant]+' ／ '+r.memo)}</text></svg>`)
    return file
  },
  after:()=>jump('walk','選擇對應導覽'),
  reset(){booking=pass=null;variant=0;Object.assign(sheets[0],{position:42,memo:'從上游記錄主纜輪廓。'});Object.assign(sheets[1],{position:78,memo:'比較右岸橋台與步道落差。'})}
})
