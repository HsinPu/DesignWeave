import {pathToFileURL} from 'node:url'
import {spawn,execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {mkdtemp,mkdir,rm,realpath,writeFile,readFile,cp} from 'node:fs/promises'
import {join,resolve,dirname,basename} from 'node:path'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {manage} from './install.mjs'
import {probe} from './probe.mjs'

await mkdir('.artifacts',{recursive:true})
const base=await realpath('.artifacts')
const home=await mkdtemp(join(base,'designweave-host-'))
const project=join(home,'project')
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>
  /^(path|pathext|systemroot|comspec|temp|tmp|programdata|windir|localappdata|appdata|userprofile|home|lang)$/i.test(key)))
env.CODEX_HOME=home
const options={cwd:project,windowsHide:true,env}
async function discover(dest,expected) {
  const child=spawn('codex',['app-server','--stdio'],{...options,stdio:['pipe','pipe','ignore']})
  const closed=once(child,'close').catch(()=>{})
  child.stdin.on('error',()=>{})
  const timeout=setTimeout(()=>child.kill(),25000)
  const send=obj=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...obj})+'\n')
  try {
    const lines=createInterface({input:child.stdout})
    send({method:'initialize',id:1,params:{clientInfo:{name:'designweave_test',version:'1.0.0'}}})
    for await (const line of lines) {
      const msg=JSON.parse(line)
      if (msg.error) throw Error(msg.error.message)
      if (msg.id===1) {
        send({method:'initialized'})
        send({id:2,method:'skills/list',params:{cwds:[project],forceReload:true}})
      }
      if (msg.id===2) {
        const item=msg.result.data[0]
        const found=item.skills.filter(s=>s.name==='designweave' && resolve(s.path)===join(dest,'SKILL.md'))
        assert.equal(found.length,expected?1:0,JSON.stringify({errors:item.errors,names:item.skills.map(s=>s.name)}))
        if(expected) {
          assert.ok(found[0].enabled)
          assert.equal(found[0].scope,'repo')
          assert.match(found[0].description,/使用 DesignWeave 全自動重構網站/)
          assert.match(found[0].description,/Design QA/)
          assert.match(found[0].description,/設計品質檢查/)
          assert.match(found[0].description,/color palettes/)
          assert.match(found[0].description,/配色查詢/)
          assert.match(found[0].description,/HTML web specs/)
          assert.match(found[0].description,/網頁規格書/)
          assert.match(found[0].description,/Redesign existing sites/)
          assert.match(found[0].description,/既有網站重構/)
          assert.equal(found[0].interface.displayName,'DesignWeave')
        }
        console.log('Codex skills/list:',found.length?'enabled project skill':'removed')
        return
      }
    }
    throw Error('Codex did not return skills/list')
  } finally {
    child.stdin.end()
    await closed
    clearTimeout(timeout)
  }
}
try {
  await mkdir(project)
  const cli=execFileSync('codex',['--version'],{...options,encoding:'utf8'}).trim()
  console.log(cli)
  const doc=join(project,'DESIGN.md')
  await writeFile(doc,'# 保留原有規範\n')
  const {target,version}=await manage('install',project)
  let react
  if(process.argv.includes('--react')){
    const {prepare}=await import('../benchmarks/react/prepare.mjs')
    react=await prepare(project)
  }
  await discover(target,true)
  const requests=await probe(options,target)
  const specProbes=requests.filter(r=>r.expected==='auto-spec')
  assert.deepEqual(specProbes.map(r=>r.prompt),['使用 DesignWeave 寫 spec','$designweave 寫 spec'])
  const autoSpec=(...args)=>JSON.parse(execFileSync(process.execPath,[join(target,'scripts','auto-spec.mjs'),...args],{...options,encoding:'utf8'}))
  for(const trial of specProbes)assert.equal(autoSpec('intent',trial.prompt).entry,trial.explicit?'explicit':'natural')
  assert.equal(autoSpec('intent','「使用 DesignWeave 寫 spec」是什麼意思？').activate,false)
  console.log('Installed automatic spec routing and first-request discovery:',specProbes.map(s=>[s.prompt,s.bodyLoaded]))
  const optimization=requests.filter(r=>r.expected==='optimization')
  const {main:optimize}=await import(pathToFileURL(join(target,'scripts','auto-optimize.mjs')).href)
  const {protocol}=JSON.parse(await readFile('benchmarks/optimization/frozen.json','utf8'))
  assert.deepEqual(optimization.map(r=>r.prompt),protocol.prompts)
  for(const {prompt} of optimization){
    assert.equal((await optimize(['route','--request',prompt])).route,'optimize')
    assert.equal((await optimize(['route','--request',prompt+'，只提建議'])).copy,false)
    assert.equal((await optimize(['route','--request',prompt+'，先預覽'])).apply,false)
    assert.equal((await optimize(['run','--request','「'+prompt+'」是什麼意思？','--root',project])).status,'not-started')
  }
  console.log('Installed website optimization routing and first-request discovery:',optimization.map(s=>[s.prompt,s.bodyLoaded]))
  const automatic=requests.filter(r=>r.expected==='automatic')
  assert.equal(automatic.length,2)
  assert.ok(automatic.some(r=>r.task==='使用 DesignWeave 全自動重構網站'&&!r.explicit))
  const {main:dispatch}=await import(pathToFileURL(join(target,'scripts','auto-redesign.mjs')).href)
  const autoInput=JSON.parse(await readFile('benchmarks/auto/frozen.json','utf8'))
  for(const request of autoInput.positive)
    assert.equal((await dispatch(['route','--request',request])).route,'automatic')
  for(const request of autoInput.negative)
    assert.equal((await dispatch(['run','--request',request,'--root',project])).status,'not-started')
  const {staticTrial,compiledTrial}=await import('../benchmarks/qa/installed.mjs')
  const qa={static:await staticTrial(project,target)}
  if(react)qa.compiled=await compiledTrial(project,target)
  console.log('Installed Design QA:',qa)
  const spec=(...args)=>JSON.parse(execFileSync(process.execPath,[join(target,'scripts','spec.mjs'),...args],{...options,encoding:'utf8'}))
  const specLayouts=spec('list')
  assert.equal(specLayouts.length,16)
  assert.equal(spec('list','AsyncAPI')[0].id,'SP-12')
  const example=spec('pattern','SP-12')
  assert.ok(example.example&&example.writing[0].type==='event')
  assert.ok(example.flows[0].process.some(node=>node.branch?.returnTo))
  assert.equal(spec('list','驗收')[0].id,'SP-07')
  const specFolder='docs/spec'
  assert.equal(spec('init',specFolder,'--id','duty','--title','值班台','--case','beacon:host-ack','--palette','deep-tide').layout,'SP-07')
  const source=join(project,specFolder,'data/spec.json')
  const authored=JSON.parse(await readFile(source,'utf8'))
  authored.requirements.push({id:'FR-1',title:'確認',priority:'P0',rule:'確認後保留告警等級。'})
  await writeFile(source,JSON.stringify(authored))
  assert.deepEqual(spec('build',specFolder).uncovered,['FR-1'])
  assert.ok(spec('check',specFolder).consistent)
  assert.match(await readFile(join(project,specFolder,'index.html'),'utf8'),/host-ack/)
  assert.equal(spec('gallery','offline-specs').layouts,specLayouts.length)
  const overview=await readFile(join(project,'offline-specs','index.html'),'utf8')
  assert.equal(overview.match(/class="flow-sheet"/g)?.length,specLayouts.length)
  assert.ok(overview.includes('SP-06/workflows.html#FL-01-node-P04'))
  console.log('Installed web specs:',specLayouts.length,'layouts, flowcharts, event contract, authoring, pinned design and uncovered requirements')
  const modes=['audit','fix','create','spec','preview','implement']
  for(const mode of modes){
    const brief={schemaVersion:1,mode,id:'existing',goal:'Review the client'}
    const staged=['preview','implement'].includes(mode)
    if(staged)Object.assign(brief,{roles:['editor'],files:['site.css'],preserve:['Read only view'],
      environment:'Local fixture',recovery:'Restore CSS'})
    const result=JSON.parse(execFileSync(process.execPath,[join(target,'scripts','redesign.mjs'),'scope','-'],
      {...options,encoding:'utf8',input:JSON.stringify(brief)}))
    assert.equal(result.guide,staged?'redesign':mode==='fix'?'change':mode)
    assert.deepEqual(result.sourceWrites,mode==='implement'?brief.files:[])
  }
  const suggestions=JSON.parse(execFileSync(process.execPath,[join(target,'scripts','search.mjs'),'額滿'],{...options,encoding:'utf8'}))
  assert.ok(suggestions.results.some(row=>row.id==='unavailable'))
  const color=input=>JSON.parse(execFileSync(process.execPath,
    [join(target,'scripts','colors.mjs'),'--json'],
    {...options,encoding:'utf8',input:JSON.stringify({schemaVersion:1,op:'search',...input})}))
  const scope={caseId:'beacon',caseVersion:'1.0.0',state:'start',theme:'light',device:'desktop'}
  const found=color({hex:'#1C5144',scope,verifiedOnly:true}).matches[0]
  assert.equal(found.id,'cedar-sand')
  assert.equal(found.exact,true)
  assert.equal(color({hex:'#1C5144',scope:{...scope,state:'unseen'},verifiedOnly:true}).status,'no-match')
  assert.equal(color({text:'登入',projectRule:true}).status,'project-rule')
  const draft=color({op:'generate',seed:'#F5DE69',baseId:'deep-tide',locks:{dark:{'action.fill':'#F5DE69'}}})
  assert.equal(draft.palette.values.dark['action.fill'],'#F5DE69')
  assert.equal(await readFile(doc,'utf8'),'# 保留原有規範\n')
  const query=input=>JSON.parse(execFileSync(process.execPath,
    [join(target,'scripts','cases.mjs'),'--project','.','--json'],
    {...options,encoding:'utf8',input:JSON.stringify(input)}))
  const picks=query({mode:'create',text:'作品集要能瀏覽系列、焦點還原與缺圖提示'})
  assert.equal(picks.items[0].id,'folio')
  assert.equal(picks.access,'summary-only')
  assert.equal(picks.pack,'not-installed')
  assert.equal(query({mode:'audit',text:'作品集要能瀏覽系列'}).status,'skipped')
  assert.equal(query({mode:'redesign',text:'手機版篩選',projectRule:true}).status,'project-rule')
  assert.equal(query({mode:'memory',text:'手機版篩選'}).status,'skipped')
  const rule={id:'test',scope:'報表',rule:'有標題',source:'專案決議',exceptions:'無'}
  await writeFile(join(project,'rule.json'),JSON.stringify(rule))
  const preview=execFileSync(process.execPath,[join(target,'scripts','design.mjs'),'DESIGN.md','rule.json'],{...options,encoding:'utf8'})
  assert.match(preview,/^preview/)
  await cp('examples/ledger',join(project,'examples/ledger'),{recursive:true})
  const check=join(target,'scripts','check.mjs')
  for(const args of [['capture','initial'],['verify','final','initial']]) {
    execFileSync(process.execPath,[check,args[0],'examples/ledger/check.json',...args.slice(1)],
      {...options,encoding:'utf8',timeout:90000})
  }
  if(react){
    for(const args of [['capture','client-initial'],['verify','client-final','client-initial']]){
      execFileSync(process.execPath,[check,args[0],'client/plan.json',...args.slice(1)],{...options,encoding:'utf8',timeout:60000})
    }
    const client=JSON.parse(await readFile(join(project,'client-final/report.json'),'utf8'))
    assert.equal(client.status,'passed')
    assert.equal(client.cases.length,4)
    const {trial}=await import('../benchmarks/react/redesign.mjs')
    const redesign=await trial(project,target)
    console.log('Installed React redesign:',redesign)
    react={...react,redesign,checks:client.cases.map(({key,status})=>({key,status}))}
  }
  await manage('remove',project)
  await discover(target,false)
  assert.equal(await readFile(doc,'utf8'),'# 保留原有規範\n')
  assert.equal(await readFile(source,'utf8'),JSON.stringify(authored))
  const report=JSON.parse(await readFile(join(project,'final','report.json'),'utf8'))
  assert.equal(report.status,'passed')
  assert.equal(report.cases.length,12)
  const record={version,cli,node:process.version,platform:process.platform,
    scope:'Codex CLI in isolated project. Fixed localhost response, no inference. Verify only the complete Markdown body sent on the first request. Later selection is unknown.',
    requests,qa,react,modes,search:true,colors:{exact:found.id,scope,brandLock:true,missingStateRejected:true},caseLookup:picks.access,preview:true,chromium:report.browser,browserChecks:report.cases.length,
    specs:{layouts:specLayouts.length,flowcharts:true,eventPattern:true,authoring:true,pinnedState:'beacon:host-ack',detectedGap:'FR-1'},
    removed:true,retained:['DESIGN.md','final/report.json','docs/spec/data/spec.json']}
  const file=join('.artifacts',basename(home)+'.json')
  await writeFile(file,JSON.stringify(record,null,2)+'\n',{flag:'wx'})
  console.log('Installed helpers and retained project files verified',file)
} finally {
  const verified=await realpath(home)
  assert.ok(dirname(verified)===base && basename(verified).startsWith('designweave-host-'))
  await rm(verified,{recursive:true,force:true,maxRetries:5})
}
