import {pathToFileURL} from 'node:url'
import {ensure,json} from './spec-model.mjs'
import {input,scope} from './redesign-core.mjs'
import {inspect,start,openRun} from './redesign-inventory.mjs'
import {guard} from './redesign-contract.mjs'
import {baseline} from './redesign-evidence.mjs'
import {propose,suggest} from './redesign-proposals.mjs'
import {select} from './redesign-selection.mjs'
import {edit,authorize,verify,status,recover,annotate} from './redesign-edit.mjs'
import {report} from './redesign-report.mjs'

const usage=`node SKILL/scripts/redesign.mjs
  scope BRIEF.json                  classify intent, no writes
  inventory [PROBE.json]            inspect the current project, no output files
  init RUN BRIEF.json [PROBE.json]  save an inventory in a new work directory
  guard RUN CONTRACT.json          freeze tests, protected outcomes and exclusions
  baseline RUN                     capture, repeat and exercise counterexamples
  suggest RUN QUERY.json           search enabled local indexes
  propose RUN DESIGNS.json         compare isolated designs against the baseline
  select RUN DECISION.json         freeze a decision and create a tracked SP-07 spec
  authorize RUN APPROVAL.json      allow an explicitly approved preview to proceed
  apply|undo RUN BATCH [--write]   show the changes or perform a guarded edit
  verify RUN                      rerun the checks and attach real evidence
  review RUN REVIEW.json           record manual outcomes for this verification
  status RUN                       inspect batches, blockers and review coverage
  recover RUN [--write]            inspect or revert an interrupted file change
  report RUN [--share NEW-FOLDER]  private comparison or anonymous counts only
Use - for a JSON request on stdin.`
export async function main(args){
  const [cmd,...rest]=args
  if(!cmd||cmd==='--help')return usage
  if(cmd==='inventory'&&rest.length<=1)return inspect(process.cwd(),rest[0])
  if(cmd==='guard'&&rest.length===2)return guard(await openRun(rest[0]),await input(rest[1]))
  if(cmd==='baseline'&&rest.length===1)return baseline(await openRun(rest[0]))
  if(cmd==='suggest'&&rest.length===2)return suggest(await openRun(rest[0]),await input(rest[1]))
  if(cmd==='propose'&&rest.length===2)return propose(await openRun(rest[0]),rest[1])
  if(cmd==='select'&&rest.length===2)return select(await openRun(rest[0]),await input(rest[1]))
  if(cmd==='authorize'&&rest.length===2)return authorize(await openRun(rest[0]),await input(rest[1]))
  if(['apply','undo'].includes(cmd)&&(rest.length===2||rest.length===3&&rest[2]==='--write'))
    return edit(await openRun(rest[0]),rest[1],cmd,rest[2]==='--write')
  if(cmd==='verify'&&rest.length===1)return verify(await openRun(rest[0]))
  if(cmd==='review'&&rest.length===2)return annotate(await openRun(rest[0]),await input(rest[1]))
  if(cmd==='status'&&rest.length===1)return status(await openRun(rest[0]))
  if(cmd==='report'&&(rest.length===1||rest.length===3&&rest[1]==='--share'))
    return report(await openRun(rest[0]),rest[2])
  if(cmd==='recover'&&(rest.length===1||rest.length===2&&rest[1]==='--write'))
    return recover(await openRun(rest[0]),rest[1]==='--write')
  if(cmd==='init'&&[2,3].includes(rest.length))return start(rest[0],await input(rest[1]),rest[2])
  if(cmd==='scope'){
    ensure(rest.length===1,usage)
    return scope(await input(rest[0]))
  }
  throw Error(usage)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const result=await main(process.argv.slice(2))
    process.stdout.write(typeof result==='string'?result+'\n':json(result))
    if(result?.status==='failed')process.exitCode=1
    if(['unverified','stale','pending'].includes(result?.status))process.exitCode=2
  }catch(error){
    console.error('redesign:',error.message)
    process.exitCode=2
  }
}
