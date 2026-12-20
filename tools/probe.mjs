// Observe only whether the installed skill body was included in the request.
// This server has no model. It returns a fixed inert response, never a tool call.
import {createServer} from 'node:http'
import {once} from 'node:events'
import * as zlib from 'node:zlib'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'

const run=promisify(execFile)
const response={id:'resp_fixture',object:'response',model:'gpt-5',status:'completed',output:[],
  usage:{input_tokens:0,output_tokens:0,total_tokens:0}}
const answer={type:'message',id:'msg_fixture',role:'assistant',status:'completed',
  content:[{type:'output_text',text:'OK',annotations:[]}]}
export async function probe(options,target,trial) {
  const skill=await readFile(join(target,'SKILL.md'),'utf8')
  const bodyText=skill.replaceAll('\r\n','\n').split('\n---\n').slice(1).join('\n---\n').trim()
  assert.ok(bodyText.length>200)
  const seen=[]
  const server=createServer(async(req,res)=>{
    if(req.method!=='POST'||req.url!=='/v1/responses'){res.writeHead(404);res.end();return}
    try {
      const chunks=[]
      for await(const chunk of req)chunks.push(chunk)
      let body=Buffer.concat(chunks)
      if(req.headers['content-encoding']==='zstd')body=zlib.zstdDecompressSync(body)
      if(req.headers['content-encoding']==='gzip')body=zlib.gunzipSync(body)
      const data=JSON.parse(body)
      const strings=JSON.stringify(data.input)
      seen.push(strings.includes(JSON.stringify(bodyText).slice(1,-1)))
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
      let sequence_number=1
      function event(type,obj) {
        res.write('event: '+type+'\ndata: '+JSON.stringify({type,sequence_number:sequence_number++,...obj})+'\n\n')
      }
      event('response.created',{response:{...response,status:'in_progress'}})
      event('response.output_item.added',{output_index:0,item:{...answer,content:[],status:'in_progress'}})
      event('response.output_text.delta',{item_id:answer.id,output_index:0,content_index:0,delta:'OK'})
      event('response.output_item.done',{output_index:0,item:answer})
      event('response.completed',{response:{...response,output:[answer]}})
      res.end()
    } catch(e) {res.writeHead(400);res.end();console.error('Incompatible request format:',e.name)}
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  try {
    const config=[
      'model_provider = "fixture"',
      'model = "gpt-5"',
      'check_for_update_on_startup = false',
      '[model_providers.fixture]',
      'name = "Offline fixture"',
      'wire_api = "responses"',
      'base_url = "http://127.0.0.1:'+server.address().port+'/v1"',
      'request_max_retries = 0',
      'stream_max_retries = 0'
    ]
    await writeFile(join(options.env.CODEX_HOME,'config.toml'),config.join('\n')+'\n',{flag:'wx'})
    const tasks=JSON.parse(await readFile(new URL('../benchmarks/prompts.json',import.meta.url),'utf8'))
    // A discovery check only. Keep the original model-selection benchmark unchanged.
    tasks.push(['colors','想看深色監控台的配色，保留品牌綠，只比較，不套用。'])
    tasks.push(['spec','把值班台確認單筆告警的需求與驗收條件整理成離線網頁規格書，只做文件。'])
    tasks.push(['redesign','幫我重構現有網站。先讓我比較三個手機版方向，桌面與出貨操作要保持原樣。'])
    tasks.push(['qa','做一次 Design QA，檢查文字對比、按鈕間距、手機排版和操作結果。只給報告，不改原站。'])
    tasks.push(['automatic','使用 DesignWeave 全自動重構網站'])
    tasks.push(['auto-spec','使用 DesignWeave 寫 spec'])
    tasks.push(['optimization','使用 DesignWeave 全自動優化網站'])
    const recorded=[]
    for(const [expected,task] of trial?.inputs??tasks) for(const explicit of trial?.variants??[false,true]){
      const before=seen.length
      const direct={'auto-spec':'寫 spec',automatic:'全自動重構網站',optimization:'全自動優化網站'}
      const prompt=explicit?'$designweave '+(Object.hasOwn(direct,expected)?direct[expected]:task):task
      try {
        const command=run('codex',['exec','--ephemeral','--skip-git-repo-check','--sandbox','read-only',prompt],
          {...options,timeout:25000,windowsHide:true})
        command.child.stdin.end()
        await command
      } catch(e) {throw Error('Codex exec fixture error '+e.code+' requests='+seen.length+' '+(e.killed?' timed out':''))}
      assert.ok(seen.length>before,'No inference request reached fixture')
      const loaded=seen[before]
      recorded.push({expected,task,prompt,explicit,bodyLoaded:loaded})
      console.log('Codex first request:',explicit?'explicit':'natural','skill body',loaded)
      if(explicit)assert.ok(loaded,'The explicit request did not include the installed skill')
    }
    return recorded
  } finally {server.closeAllConnections();server.close()}
}
