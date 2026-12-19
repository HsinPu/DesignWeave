const {shoeLength}=base
const models=['FLOAT R1','FLOAT R2']
const widths=['標準楦','寬楦']
const sold=s=>s.model===0&&s.width===0&&s.size===265
const fit=s=>models[s.model]+' · '+(s.size/10).toFixed(1)+' cm · '+widths[s.width]
const availability=s=>sold(s)?'原楦缺貨 · 候補':'可試穿'
const notes=new Map()
const edited=()=>{
  const n=Math.round($('#length').valueAsNumber*10)
  Object.assign(draft(),{left:n,right:n,allowance:10,width:$('#width').selectedIndex,size:Math.ceil((n+10)/5)*5,wait:false,model:0})
}
place('fit','pair',()=>button('pair','保留計算結果，逐腳比較'),{
  pair(){if(!$('form').reportValidity())return;edited();open({})}
},{where:'#save',after:true})
place('tryon','shoes',()=>`<div class="stack">${msg('兩腳的差異','上方是快速尺碼。這裡可保留每一雙的試穿結果。')}
  ${records().map((r,i)=>`<article>${fields([['鞋款',fit(r)],['狀態',availability(r)],['腳長',r.left+' / '+r.right+' mm'],['右腳餘量',(r.size-r.right)+' mm'],['左腳餘量',(r.size-r.left)+' mm']])}
    ${sold(r)?'':`<label>腳感記錄<input data-key="fit${i}" maxlength="60" value="${esc(notes.get(i)||'')}"></label>`}
    <div class="row">${button('record:'+i,'試穿卡')}${button('swap:'+i,'換碼比較')}</div></article>`).join('')||jump('fit','先量尺寸')}</div>`,{
    input(k,el){notes.set(+k.slice(3),el.value)},
    swap(i){open({...records()[i],wait:false})}
  },{where:'#list',after:true,label:'雙腳試穿紀錄'})
const issue=s=>base.issue(s)||(sold(s)&&!s.wait?['這個內長的標準楦已缺貨，可保留候補或改寬楦。','同碼改試寬楦',{width:1},'width']:null)
Object.assign(p,{
  initial:{...base.initial,model:0,wait:false},
  ready(){$('form').addEventListener('submit',edited)},
  draw:s=>base.draw(s)+panel('比較楦型',seg(s,'model',models,'鞋款')+seg(s,'width',widths,'鞋楦')+
    live(line([['款式',fit(s)],['供應',sold(s)?'本尺碼已滿':'有現貨'],['目標',shoeLength(s)+' mm']]))+
    tick(s,'wait','缺貨時保留原尺碼候補')),
  issue,reviewIssue:issue,
  summary:s=>[...base.summary(s),['系列',models[s.model]],['狀態',availability(s)]],
  review:s=>base.review(s).replace('City Runner',models[s.model])+tick(s,'wait','同碼候補'),
  after:()=>jump('tryon','紀錄實際腳感'),
  export:s=>({model:models[s.model],width:widths[s.width],available:!sold(s),sizeMM:s.size,targetMM:shoeLength(s),leftMM:s.left,rightMM:s.right}),
  reset(){notes.clear()}
})
