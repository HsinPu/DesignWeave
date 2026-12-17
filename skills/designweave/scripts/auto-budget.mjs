import {ensure} from './spec-model.mjs'
import {defaults} from './qa-plan.mjs'
import {allowance} from './qa-run.mjs'
import {usage} from './qa-session.mjs'

// Count each browser pass once. A QA measure includes its own original-check screenshots.
export function forecast(plan,flows,batches){
  const qa=allowance(plan)
  const verify=2*plan.check.sizes.length*plan.check.cases.length
  const reference=2*verify+2*plan.check.sizes.length*flows.filter(f=>f.counter).length
  const baseline=reference+(plan.check.origin?1:2)*qa
  const compare=3*qa,registration=3*verify
  const apply=batches*verify+qa
  const restore=batches*verify+qa
  const reserve=registration+apply+restore
  return {qa,verify,reference,baseline,compare,registration,apply,restore,reserve,
    minimum:baseline+compare+reserve,maximum:baseline+compare+reserve+qa*(plan.budget?.rounds??defaults.rounds)}
}
export function limits(plan,flows){
  const costs=forecast(plan,flows,Math.min(flows.length,plan.writable.length))
  const budget={...defaults,screens:Math.max(defaults.screens,costs.maximum),...plan.budget}
  ensure(budget.screens>=costs.minimum&&budget.screens<=5000,'Insufficient budget for comparison, verification and recovery')
  return {costs,budget}
}
export function available(ctx,required,tail=0){
  const now=usage(ctx)
  return !now.expired&&now.deadline-Date.now()>=tail&&now.screens+required<=ctx.limits.screens
}
