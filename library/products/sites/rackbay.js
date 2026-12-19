const {units,equipment}=base
const fixed=units.length,history=[]
const watts=()=>sum(units.map(u=>u[3]))
const used=()=>sum(units.map(u=>u[1]-u[0]+1))
const slot=s=>Array.from({length:16},(_,i)=>i+1).find(u=>base.free(s,u))
units.push([16,16,'保留 · 理線區',0])
const inspect=()=>`<div class="stack"><div class="head"><h2>A03　/　上架巡檢</h2><b>${watts()} W · 餘 ${1500-watts()} W</b></div>
  <div class="grid"><div class="rack">${Array.from({length:16},(_,i)=>{
    const n=16-i,d=units.find(([a,b])=>a<=n&&b>=n)
    return `<div class="row ${d?'used':''}"><small>${pad(n)} U</small><b>${d?.[2]||'空位'}</b><span>${d?.[0]===n&&d[3]?d[3]+' W':''}</span></div>`
  }).join('')}</div><div class="stack">
    ${fields([['已占用（含理線區）',used()+' U'],['可用機位',16-used()+' U'],['施工上限','1,500 W']])}
    ${msg('工單需求','A01、A02 的既有機器保持運轉。新增負載只能排入 A03，請保留頂部 16U 走線。')}
    <div class="grid">${equipment.map(([m,h,w],i)=>button('plan:'+i,m+' · '+h+'U · '+w+' W')).join('')}</div>
    ${links(records(),r=>r.id+' · '+r.readout[0][1])}
    ${units.slice(fixed+1).map(u=>button('cancel:'+u[2],'撤回 '+u[2])).join('')}
    <ol>${history.map(v=>'<li>'+v+'</li>').join('')}</ol>
  </div></div></div>`
const actions={
  plan(i){const model=+i;open({model,start:slot({model})||3})},
  cancel(k){
    const i=units.findIndex(u=>u[2]===k)
    if(i<=fixed)return
    const [row]=units.splice(i,1)
    history.unshift('撤回 '+k+' · 復原 '+(row[1]-row[0]+1)+' U · −'+row[3]+' W')
  }
}
place('round','a03',inspect,actions,{label:'A03 新設備巡檢',css:'.rack{border:4px solid var(--fine);padding:6px}.rack .row{padding:3px 8px;border-top:1px solid var(--fine);justify-content:space-between}.used{background:var(--wash)}.grid{align-items:start}'})
place('power','feed',()=>msg('A03 施工負載',watts()+' W · 含當班已上架設備，不含保留格。')+jump('round','檢查機位'))
Object.assign(p,{
  issue(s){
    if(base.load(s)>1500){
      const model=[1,0].find(i=>base.load({model:i})<=1500&&slot({model:i}))
      return model==null?['剩餘電力不足。請先從巡檢表撤回工單。','返回配置']:
        ['總耗電超過 1,500 W。','換用'+equipment[model][0],{model,start:slot({model})},'model']
    }
    if(!slot(s))return ['找不到連續機位。請改用較小設備。','返回配置']
    return base.issue(s)
  },
  reviewIssue(s){return this.issue(s)},
  apply(r,s){
    r.id='WO-'+(301+records().length)
    r.readout=base.summary(s)
    const [name,h,w]=equipment[s.model]
    r.load={name,start:s.start,end:s.start+h-1,before:watts(),watts:w,after:watts()+w}
    units.push([s.start,s.start+h-1,r.id,w])
    history.unshift('上架 '+r.id+' · '+name+' · '+h+' U · +'+w+' W')
  },
  reopen(s){delete s.id;delete s.readout;delete s.load;if(base.load(s)>1500)s.model=0;s.start=slot(s)||1},
  summary:s=>s.readout?[...s.readout,['施工編號',s.id]]:base.summary(s),
  after:()=>jump('round','核對巡檢圖與撤回'),
  export:s=>({equipment:s.load,workOrder:s.id}),
  reset(){units.splice(fixed+1);history.length=0}
})
