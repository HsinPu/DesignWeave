// One active process owns the evidence. A reply supplies bounded data, never code or write permission.
import {join,dirname,basename,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import {ensure,fields,json,parse,digest,sha} from './spec-model.mjs'
import {readBytes,readJSON,stat,writeNew,directory} from './spec-io.mjs'
import {separate} from './qa-plan.mjs'

const keys={tasks:'tasks',clarify:'interpretations',review:'discard',plan:'priorities',repair:'choice'}
const cap=128*1024
const filename=({turn,request})=>String(turn).padStart(2,'0')+'-'+request.stage
function validate(question,answer){
  const key=keys[question.request.stage]
  fields(answer,key,'assistant payload')
  ensure(Object.hasOwn(answer,key)&&(key==='choice'?answer.choice===null||Number.isSafeInteger(answer.choice):
    Array.isArray(answer[key])),'Expected '+key+' in the assistant response')
  ensure(Buffer.byteLength(json(answer))<cap-1024,'Assistant payload too large')
}
// A separate ready file prevents the reader from observing a partially written answer.
export async function reply(file,answer){
  const folder=await directory(dirname(resolve(file)))
  ensure(basename(folder)==='assistant','Use the question path printed by this session')
  const work=dirname(folder)
  const scope=await readJSON(join(work,'scope.json'))
  separate(scope.root,work)
  const {ticket,...q}=await readJSON(file,1024*1024)
  ensure(typeof ticket==='string'&&ticket===digest(q)&&q.schema===1&&q.session===scope.session&&
    q.request.source===scope.source&&q.request.graph===scope.graph&&Object.hasOwn(keys,q.request.stage)&&
    basename(file)===filename(q)+'.json'&&Date.now()<q.deadline,'Stale or invalid assistant question')
  validate(q,answer)
  const bytes=json({ticket,answer})
  const stem=filename(q)
  await writeNew(folder,{[stem+'.answer']:bytes,[stem+'.ready']:sha(bytes)})
}
export function localAssistant(ctx){
  return async request=>{
    const {work,access,deadline,usage}=ctx
    const question={schema:1,session:access.id,previous:ctx.previous||access.claim,turn:usage.modelCalls,deadline,request}
    const ticket=digest(question)
    const packet=json({...question,ticket})
    ensure(Buffer.byteLength(packet)<=1024*1024,'Assistant question too large for local exchange')
    const stem='assistant/'+filename(question)
    const file=join(work,stem+'.json')
    await writeNew(work,{[stem+'.json']:packet})
    ctx.options.progress?.('assistant '+file)
    const marker=join(work,stem+'.ready')
    while(!await stat(marker)){
      await access.check('measure')
      ensure(Date.now()<deadline,'Assistant reply deadline')
      await delay(200,undefined,{signal:ctx.options.signal})
    }
    await access.check('measure')
    ensure(Date.now()<deadline&&sha(await readBytes(file,1024*1024))===sha(packet),'Expired or changed question')
    const bytes=await readBytes(join(work,stem+'.answer'),cap)
    ensure(sha(bytes)===(await readBytes(marker,64)).toString(),'Incomplete assistant answer')
    const envelope=parse(bytes)
    fields(envelope,'ticket answer','assistant envelope')
    ensure(envelope.ticket===ticket,'Reply belongs to another session or turn')
    validate(question,envelope.answer)
    const {schema,stage,source,graph}=request
    return {schema,stage,source,graph,...envelope.answer}
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    ensure(process.argv.length===3,'Pass the current question file and pipe a UTF-8 JSON response')
    const chunks=[]
    let size=0
    for await(const bytes of process.stdin){
      size+=bytes.length
      ensure(size<cap,'Oversized assistant reply')
      chunks.push(bytes)
    }
    await reply(process.argv[2],parse(Buffer.concat(chunks)))
    console.log('Answer queued for validation')
  }catch(error){console.error('DesignWeave:',error.message);process.exitCode=2}
}
