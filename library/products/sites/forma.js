const {spaces,spaceLeft,passage}=base
const roomNames=[spaces,['共讀空間','藏書','討論區','管理區'],['營業區','備料','烘焙區','服務區']]
const types=[...$('#kind').options].map(o=>o.text)
const locks=s=>roomNames[s.kind].filter((_,i)=>s['lock'+i])
const convert=n=>Math.floor(n*400/121)
const areas=s=>Object.fromEntries(roomNames[s.kind].map((n,i)=>[n,s['area'+i]]))
let shown=-1
function origin(){
  const source=$('#area').valueAsNumber,kind=$('#kind').selectedIndex,reference=ref.selectedIndex
  if(!$('#area').reportValidity())return
  const total=convert(source)
  open({...p.initial,reference,kind,source,total,memo:$('#request').value.trim()||projects[reference].note,
    ...Object.fromEntries([.29,.24,.17,.1].map((ratio,i)=>['area'+i,Math.floor(total*ratio)]))})
}
const tx=(s,text)=>spaces.reduce((t,key,i)=>t.replaceAll(key,roomNames[s.kind][i]),text)
place('brief','convert',()=>button('start','保留坪數，分配各區與通道'),{start:origin},{where:'[data-page="brief"] form',after:true})
place('summary','area-program',()=>{
  const r=records()[shown]
  return `<div class="stack">${r?`<article><h3>${projects[r.reference].name} · ${types[r.kind]}</h3>${fields([...Object.entries(areas(r)).map(([name,n])=>[name,n+' m²']),
    ['通道',passage(r)+' m²'],['保留',spaceLeft(r)+' m²'],['鎖定',locks(r).join('、')||'無']])}${jump(projects[r.reference].id,'回看參考案')}</article>`:''}
    ${button('start','以這份委託分配面積')}${links(records(),s=>projects[s.reference].name+' ／ '+s.total+' m²')}</div>`
},{start:origin},{where:'#sheet',after:true,label:'面積表'})
Object.assign(p,{
  initial:{...base.initial,source:null,kind:0},
  ready(){
    for(const a of document.querySelectorAll('[data-brief]'))a.addEventListener('click',()=>{
      Object.assign(draft(),{reference:ref.selectedIndex,kind:$('#kind').selectedIndex})
    })
    $('[data-page="brief"] form').addEventListener('submit',()=>{shown=-1})
  },
  draw(s){
    return tx(s,base.draw(s))+panel('保留必要面積',select(s,'kind','用途',types)+
      (s.source?line([['原委託',s.source+' 坪'],['換算上限',convert(s.source)+' m²']])+'<small>試算以 1 坪約 3.3058 m² 換算，無條件捨去小數。餘數留在原委託。</small>':'')+
      roomNames[s.kind].map((n,i)=>tick(s,'lock'+i,'鎖定 '+n)).join(''))
  },
  issue(s){
    if(s.source&&s.total>convert(s.source))return ['超出原委託坪數。','取回面積上限',{total:convert(s.source)},'total']
    if(spaceLeft(s)>=0)return
    const next=[s.priority,...[0,1,2,3].filter(i=>i!==s.priority).sort((a,b)=>s['area'+b]-s['area'+a])].filter(i=>!s['lock'+i])
    let left=-spaceLeft(s),patch={}
    for(const i of next){
      const diff=Math.min(s['area'+i],left)
      patch['area'+i]=s['area'+i]-diff;left-=diff
      if(!left)break
    }
    if(left)return ['鎖定區域已超出可用面積。請手動解鎖或調整。','返回調整',null,'total']
    return ['分配面積超出 '+(-spaceLeft(s))+' m²。','縮小未鎖定區域',patch,'area'+next[0]]
  },
  proof:s=>tx(s,base.proof(s)),
  review:s=>area(s,'memo','希望保留的設計',300,4)+line([['用途',types[s.kind]],['鎖定',locks(s).join('、')||'無']]),
  summary:s=>[...base.summary(s),['原單位',s.source?s.source+' 坪':s.total+' m²'],['鎖定',locks(s).join('、')||'無']],
  save(r){
    shown=records().length
    ref.selectedIndex=r.reference;$('#kind').selectedIndex=r.kind;update()
    $('#inspired').textContent=projects[r.reference].name
    $('#scope').textContent=types[r.kind]+'　/　'+(r.source?r.source+' 坪 · ':'')+r.total+' m²'
    $('#area').value=r.source||Math.ceil(r.total*121/40)/10
    $('#idea').textContent=$('#request').value=r.memo
    $('#sheet').hidden=false;$('#empty').hidden=true
  },
  export:s=>({rooms:areas(s),unit:'m²',total:s.total,locked:locks(s),passage:passage(s),remaining:spaceLeft(s),sourcePing:s.source,reference:projects[s.reference].id}),
  after:()=>jump('summary','查看空間委託摘要'),
  reset(){shown=-1}
})
