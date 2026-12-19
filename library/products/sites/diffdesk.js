const {article}=base
const other=['潮汐更替之時','天還沒亮，市場先聽見製冰機啟動。','阿春把攤位移到東岸。','河口的第一班船已經駛離。','遠處傳來十二聲鐘響。']
const sync=s=>{
  for(const [i,d] of decisions.entries()){
    if(d&&s.seen?.[i]!==d){s['take'+i]=d-1;s['merged'+i]=''}
  }
  s.seen=decisions.slice()
}
const discussion=place('thread','merge',()=>{
  const i=$('#paragraph').selectedIndex
  return msg(edits[i][0]+' · '+comments[i].length+' 則討論','保留原文、採用修訂，或逐段手動合併。')+button('focus','帶著討論進入合併')
},{focus(){open({row:$('#paragraph').selectedIndex})}})
$('#paragraph').addEventListener('change',discussion)
$('#comment').addEventListener('submit',discussion)
place('draft','edition',()=>{
  const versions=records(),r=versions.at(-1)
  if(!r)return msg('定稿','尚未發布，原站逐段取捨會帶入合併。')+jump('workbench','合併段落')
  return `<h2>定稿 v${versions.length} · ${esc(r.by)}</h2>${r.blocks.map((b,i)=>{
    const old=versions.at(-2)?.blocks[i]?.body||edits[i][1]
    return `<article><small>${b.section} · ${esc(b.source)} · ${b.comments.length} 則討論</small>${old!==b.body?'<p><del>'+esc(old)+'</del></p>':''}<p>${esc(b.body)}</p></article>`
  }).join('')}${links(versions,(v,i)=>'定稿 v'+(i+1)+' · '+v.by)}`
},{},{label:'原文與定稿對照'})
function verify(s){
  const n=s.conflict.findIndex(Boolean)
  if(n>=0)return ['第 '+(n+1)+' 段有其他修訂，請先處理衝突。','前往衝突段落',{row:n},'take'+n]
  return base.issue(s)
}
Object.assign(p,{
  initial:{...base.initial,conflict:Array(5).fill(false),seen:[],undo:[]},
  enter:sync,issue:verify,
  draw(s){
    const i=s.row
    return base.draw(s)+split(panel('段落討論',line(comments[i].map((v,j)=>['留言 '+(j+1),v]))+
      (comments[i].length?'':'<p>這一段尚無註記。</p>')+jump('thread','回到討論串')),
      panel('修訂來源',s.conflict[i]?msg('林編輯 · v3',other[i])+action('resolve','保留目前決定並解除衝突'):action('concurrent','模擬這一段收到另一份修訂'),action('step-back','復原最後取捨')))
  },
  change(s,k,old){if(k.startsWith('take'))s.undo.push([+k.slice(4),old])},
  click(s,c,args){
    const i=s.row
    if(c==='concurrent'){s.conflict[i]=true;return}
    if(c==='resolve'){
      if(s['take'+i]===2&&!s['merged'+i].trim())return '請先輸入合併結果。'
      s.conflict[i]=false;return
    }
    if(c==='step-back'){
      const last=s.undo.pop()
      if(last){s.row=last[0];s['take'+s.row]=last[1]}
      return
    }
    return base.click(s,c,args)
  },
  apply(r){
    r.blocks=article(r).map((body,i)=>({id:'P'+i,body,section:edits[i][0],source:['原稿 · 作者','修訂 · 林編輯','手動合併 · '+r.by][r['take'+i]],comments:comments[i].slice()}))
  },
  receipt:r=>line(r.blocks.map(b=>[b.section,b.source])),
  after:()=>jump('draft','查看原稿及定稿差異')
})
