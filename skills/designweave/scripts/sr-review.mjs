import {join} from 'node:path'
import {ensure,digest,json} from './spec-model.mjs'
import {writeNew} from './spec-io.mjs'
import {packet,readReviews,validateAnswers,visualRows} from './qa-review.mjs'
import {charge} from './sr-study.mjs'

export async function visualCheck(ctx,candidate,run){
  const review=ctx.options.reviewScreens
  const entries=run.screens.filter(s=>s.change&&s.entry)
  if(!review)return {status:'unverified',reason:'No independent visual review',points:entries.length,rows:[]}
  const files={},records=[],tasks=[]
  const root='reviews/'+candidate.name
  for(const e of entries){
    const t=ctx.plan.targets.find(t=>t.id===e.change)
    const v=ctx.plan.proposals.find(p=>p.id===candidate.id).targets.find(p=>p.id===t.id)
    const expected=t.groups.find(g=>g.id===v.menu[0]).label
    const images=[]
    for(const kind of ['full','detail']){
      const im=kind==='full'?e:e.detail
      ensure(im,'Missing visual evidence')
      const {file,sha,width,height,offset}=im
      files[file]=sha
      images.push({id:e.key+'-'+kind,kind,file,sha,width,height,offset:offset||[0,0]})
    }
    records.push({point:{id:e.key,case:e.key,size:[e.point.width,e.point.height],checks:['VIS-01']},images,gaps:[]})
    tasks.push({id:e.key,role:t.links.find(l=>l.role)?.role||'visitor',goal:'Locate the first destination in the task navigation.',
      review:{question:'Which visible destination is numbered 01? Give its full label without the number.',
        expected,selector:'[data-dw-sr-menu] a:first-child'}})
  }
  const input={plan:{data:'synthetic',tasks},out:ctx.work,records,errors:[],receipt:{id:run.id,files}}
  const round=async first=>{
    await charge(ctx,'modelCalls')
    const phase=first?'detail':'full'
    const out=join(ctx.work,root,phase)
    const brief=await packet(input,out,first)
    const raw=await review({phase,out,brief})
    ensure(raw&&Buffer.byteLength(JSON.stringify(raw))<=512*1024,'Unbounded visual review')
    const value=JSON.parse(JSON.stringify(raw))
    validateAnswers(input,value,first)
    return value
  }
  const first=await round(),detail=await round(first)
  const path=root+'/response.json'
  await writeNew(ctx.work,{[path]:json([{first,detail}])})
  const pairs=await readReviews(input,join(ctx.work,path))
  const rows=visualRows(input,pairs)
  const status=rows.some(r=>r.status==='failed')?'failed':rows.every(r=>r.status==='passed')?'passed':'unverified'
  return {status,points:entries.length,rows,review:digest(pairs)}
}
