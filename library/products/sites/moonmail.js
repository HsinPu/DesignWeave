const {envelope}=base
const mail=new Map()
const codes=()=>[...selected,key()]
const serial=i=>'M'+pad(i+1)
const display=s=>[...base.summary(s),['圖樣',serial(s.pattern)+' · '+name(s.pattern)]]
const art=s=>{
  const shape=stamp(s.pattern)
  shape.setAttribute('x','17');shape.setAttribute('y','4')
  shape.setAttribute('width','62');shape.setAttribute('height','78')
  return new XMLSerializer().serializeToString(shape)
}
place('album','posted',()=>`<div class="stack">${msg('星際郵袋','點開圖案選擇星區。信封寄出後會保留原本圖樣。')}
  ${records().map((r,i)=>`<article>${fields(display(r))}<div class="row">${mail.has(i)?'已投遞 · '+mail.get(i):button('send:'+i,'模擬投遞')}${button('record:'+i,'打開信封')}</div></article>`).join('')||jump('draw','先畫一張郵票')}
  ${fields([['已寄出',mail.size+' 封']])}</div>`,{
    send(i){if(!mail.has(+i))mail.set(+i,'LUNA-'+pad(+i+1))}
  },{where:'#book',before:true,label:'已寄與未寄'})
place('preview','stick',()=>button('use','用這枚郵票寄信'),{use(){open({pattern:key()})}},{where:'#chosen',after:true})
Object.assign(p,{
  initial:{...base.initial,pattern:0},
  ready(){
    for(const b of [...motifs,...colors])b.addEventListener('click',()=>{draft().pattern=key()})
  },
  draw:s=>base.draw(s)+panel('票冊圖樣',seg(s,'pattern',[...new Set([...codes(),s.pattern])].map(i=>[i,name(i)]),'貼用圖樣')+
    '<p>面額分開計算。票面代碼只代表插畫編號。</p>'),
  art,
  summary:display,
  proof:s=>live(envelope(s)),
  after:()=>jump('album','回票冊模擬投遞'),
  reset(){mail.clear()}
})
