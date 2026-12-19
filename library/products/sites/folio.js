const {papers,mounts,prints,units}=base
const edition=s=>'No. '+pad(s.copy)+' / 20'
const summary=s=>[...base.summary(s),['裝裱版次',edition(s)]]
const label=s=>summary(s).map(v=>v.join(' ')).join(' · ')
const diff=s=>papers[s.paper].map((n,i)=>Math.max(0,n+s.margin*2-mounts[s.mount][i]))
let cited=null
function use(i){
  const r=records()[i]
  cited=i
  art.selectedIndex=r.print;update()
  $('#type').selectedIndex=2
  $('#reference').textContent=label(r)
  resetPreview()
  location.hash='brief'
}
place('edition','frame',()=>`<div class="stack">${msg('裝裱限定版','取用這幅作品另選畫芯與外框。上方定價只適用無框微噴版。')}
  ${button('frame','選版次和畫框')}${records().map((r,i)=>button('use:'+i,'委託 '+prints[r.print][0]+' · '+edition(r))).join('')}</div>`,{
    frame(){open({print:art.selectedIndex})},use
  },{where:'#choose',after:true,label:'裝裱版次'})
const citation=place('brief','source',()=>cited===null?jump('edition','查看裝裱版次'):
  fields(summary(records()[cited]))+button('record:'+cited,'下載裝裱圖'),{},{where:'#reference',after:true,label:'作品摘要'})
Object.assign(p,{
  initial:{...base.initial,copy:1},
  ready(){
    const clear=()=>{cited=null;citation()}
    $('#choose').addEventListener('click',clear);$('#type').addEventListener('change',clear)
  },
  draw:s=>base.draw(s)+panel('裝裱限定版',num(s,'copy','版次',1,20,' / 20')+
    live(line([['版號',edition(s)],['最小框面',units(papers[s.paper].map(n=>n+s.margin*2))],['寬高各缺',units(diff(s))]]))),
  issue(s){
    const error=base.issue(s)
    if(error){const [w,h]=diff(s);error[0]+=' 寬少 '+w+' cm，高少 '+h+' cm。'}
    return error
  },
  summary,
  file(s){
    const f=base.file(s)
    f.body=f.body.replace(/<svg [^>]+>/,start=>start+'<title>'+esc(label(s))+'</title>')
    return f
  },
  after:()=>jump('edition','選擇裝裱版次帶入委託'),
  reset(){if(cited!==null){cited=null;$('#reference').textContent='';resetPreview()}}
})
