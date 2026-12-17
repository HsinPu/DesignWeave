import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {digest,ensure,json} from './spec-model.mjs'
import {readBytes,writeNew} from './spec-io.mjs'
import {packet,readReviews,validateAnswers} from './qa-review.mjs'
import {append,charge} from './qa-session.mjs'

// Only explicitly requested VIS-01 checks use a trusted, local review adapter.
// Send the shuffled question and images, never site paths, expected labels or QA verdicts.
export function reviews(ctx,options){
  const requests=structuredClone(options.reviews||{})
  ensure(Object.keys(requests).every(k=>ctx.plan.routes.includes(k)&&requests[k]),'Unknown review page')
  if(!Object.keys(requests).length)return
  ensure(typeof options.review==='function','A required visual review has no local reviewer')
  for(const c of ctx.plan.check.cases){
    const review=requests[c.path+(c.fragment?'#'+c.fragment:'')]
    if(!review)continue
    const task=ctx.plan.tasks.find(t=>t.id===c.id)
    task.review=review
    task.goal=review.question
  }
  ctx.review=options.review
}
export async function readScreen(ctx,run,session,name){
  if(!ctx.review)return []
  const id=randomUUID()
  const reservation=session?await charge(session,'review-'+name,{modelCalls:2}):null
  const pass=async first=>{
    await ctx.access.check('review')
    const folder=join(ctx.work,'review',id,first?'detail':'full')
    const brief=await packet(run,folder,first)
    const images={}
    for(const item of brief.items)images[item.image]=await readBytes(join(folder,item.image+'.png'),80*1024*1024)
    const answer=structuredClone(await ctx.review({brief,images}))
    validateAnswers(run,answer,first)
    return answer
  }
  const first=await pass()
  const detail=await pass(first)
  const file='reviews/'+id+'.json'
  await writeNew(ctx.qa,{[file]:json([{first,detail}])})
  const pairs=await readReviews(run,join(ctx.qa,file))
  if(session)await append(session,{kind:'review',name,id,reservation:reservation.id,digest:digest(pairs)})
  else await writeNew(ctx.work,{['review/'+id+'/receipt.json']:json({id,digest:digest(pairs),receipt:run.receipt.id})})
  return pairs
}
