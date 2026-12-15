import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readdir} from 'node:fs/promises'
import {brief,fixture} from './redesign-helper.mjs'
import {scope,permit} from '../skills/designweave/scripts/redesign-core.mjs'

test('request routing has no project side effects, including a preview with a chosen direction',async t=>{
  const {run,put,root}=await fixture(t)
  for(const [mode,guide] of Object.entries({audit:'audit',spec:'spec',fix:'change',create:'create',preview:'redesign',implement:'redesign'})){
    const request=guide==='redesign'?{...brief,mode,directions:'single',chooser:'assistant'}:
      {schemaVersion:1,mode,id:brief.id,goal:brief.goal}
    await put('brief.json',request)
    const result=await run('scope','brief.json')
    assert.equal(result.guide,guide)
    assert.equal(result.directions,guide==='redesign'?1:0)
    assert.deepEqual(result.sourceWrites,mode==='implement'?brief.files:[])
    if(mode!=='implement')assert.throws(()=>permit(request,brief.files,true))
  }
  assert.deepEqual(await readdir(root),['brief.json'])
})
test('only explicitly approved existing UI paths are eligible',()=>{
  assert.equal(scope(brief).directions,3)
  assert.equal(scope(brief).cases,false)
  permit(brief,brief.files,true)
  assert.throws(()=>permit(brief,['site/other.css'],true))
  assert.throws(()=>permit(brief,brief.files,false))
  for(const patch of [{mode:'push'},{files:[]},{roles:[]},{recovery:''},{cases:1},{foo:true},
    {files:['a.css','A.css']},{mode:'audit'},{schemaVersion:2}]){
    assert.throws(()=>scope({...brief,...patch}))
  }
  for(const file of ['a/../../file.css','a\\b.css','/app.css','CON.css','.git/config.js','demo/.env',
    'app.js:ads','package.json','a/b.config.js','node_modules/play/index.js','x /hello.html','%2e%2e/b.css']){
    assert.throws(()=>scope({...brief,files:[file]}),file)
  }
})
