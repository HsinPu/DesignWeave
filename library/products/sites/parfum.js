const {parts,scentLabel}=base
const occasions=[['清晨散步',0,45,35,20],['傍晚約會',1,20,55,25],['冬夜閱讀',2,20,25,55]]
let version=-1,sold=false
const gifts=[]
const label=i=>i<0?'花信':'Nº '+(i+1)+' · '+records()[i].name
const suggestions=occasions.map(([name,i,...blend])=>button('pick:'+i,name+' · '+blend.join(' / ')))
const packetInfo=()=>({formula:version,title:label(version),volume:$('#volume').value,price:sizes[$('#volume').selectedIndex],
  ribbon:bands[ribbon].textContent,message:$('#words').textContent})
const out=()=>sold&&$('#volume').selectedIndex===2
function sync(){
  packet()
  $('#summary').textContent=label(version)+' · '+$('#volume').value+' · '+bands[ribbon].textContent+'緞帶'
}
place('notes','palette',()=>msg('一日的三個片刻','從前、中、後調的比重開始，再逐層調整。')+'<div class="actions">'+suggestions.join('')+'</div>',{
  pick(i){const [,,part0,part1,part2]=occasions[i];open({part0,part1,part2,lock0:false,lock1:false,lock2:false})}
},{where:'#noteDetail',after:true})
const refreshGift=place('gift','wrap',()=>`<div class="stack">${msg('配方　／　'+label(version),'每一版都能單獨包裝，容量依瓶身計價。')}
  <div class="actions">${records().map((r,i)=>button('use:'+i,label(i))).join('')}${jump('workbench','調一瓶新的')}</div>
  ${button('stock',sold?'恢復 50 ml 供應':'模擬 50 ml 售罄')}
  ${out()?button('sample','已售罄 · 改用 10 ml 小樣'):'<p>可包裝 · '+money(packetInfo().price)+'</p>'}</div>`,{
    use(i){version=+i;sync()},stock(){sold=!sold},sample(){$('#volume').selectedIndex=0;sync()}
  },{where:'#price',after:true,label:'指定禮盒配方'})
const wrapped=r=>fields([['配方',r.title],['容量',r.volume],['定價',money(r.price)],['緞帶',r.ribbon],['贈言',r.message]])
place('card','labels',()=>`<div class="stack">${version<0?jump('notes','從花信開始調製'):fields(base.summary(records()[version]))}
  ${out()?jump('gift','此容量售罄，返回改選小樣'):wrapped(packetInfo())+button('keep','收藏本次包裝')}
  ${gifts.map(r=>'<article>'+wrapped(r)+(r.formula<0?'':button('record:'+r.formula,'原配方'))+'</article>').join('')}</div>`,{
    keep(){if(!out()&&JSON.stringify(gifts.at(-1))!==JSON.stringify(packetInfo()))gifts.push(packetInfo())}
  },{where:'#summary',after:true,label:'禮盒留樣'})
Object.assign(p,{
  initial:{...base.initial,lock0:false,lock1:false,lock2:false},
  ready(){
    for(const b of bands)b.addEventListener('click',sync)
    $('#volume').addEventListener('change',()=>{sync();refreshGift()})
    $('#message').addEventListener('input',sync)
  },
  visit(s,k){if(k==='#card'||k==='#gift')sync()},
  draw:s=>base.draw(s)+panel('配平時保留比重',live(line([['目前合計',sum(parts(s))+'%']]))+
    [0,1,2].map(i=>tick(s,'lock'+i,'保留'+scentLabel(s,i))).join('')),
  issue(s){
    let missing=100-sum(parts(s))
    if(!missing)return
    const patch={}
    for(const i of [2,1,0])if(!s['lock'+i]){
      const k='part'+i
      patch[k]=clamp(s[k]+missing,0,100)
      missing-=patch[k]-s[k]
    }
    return missing?['鎖定後無法配平，請解除部分保留。','返回調整',null,'lock0']:
      ['三段比重合計應為 100%。','配平可變香調',patch,Object.keys(patch)[0]]
  },
  save(){version=records().length},
  saved(){sync()},
  export:s=>({name:s.name,blend:parts(s).map((part,i)=>({scent:scentLabel(s,i),part}))}),
  after:()=>jump('gift','指定容量與包裝'),
  reset(){version=-1;sold=false;gifts.length=0;sync()}
})
