import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {roles,modes} from '../skills/designweave/scripts/color-core.mjs'
import {portableIndex} from '../skills/designweave/scripts/colors.mjs'
import {digest,query,loadIndex,cssKey} from '../skills/designweave/scripts/color-query.mjs'

const index=await portableIndex()
const run=(op,data)=>query({schemaVersion:1,op,...data},()=>index)
const lookup=data=>run('search',data)
const cedar={id:'cedar-sand',version:'1.0.0'}
const cli=input=>spawnSync(process.execPath,['skills/designweave/scripts/colors.mjs','--json'],{input,encoding:'utf8'})

test('text, alias, role, exact, near, negative phrases and filters',async()=>{
  const hit=await lookup({text:'海松綠 登入',hex:'#1c5144',theme:'light'})
  assert.equal(hit.matches[0].id,cedar.id)
  assert.equal(hit.matches[0].exact,true)
  assert.equal(hit.matches[0].delta,0)
  assert.ok(Buffer.byteLength(JSON.stringify(hit))<12288)
  assert.equal((await lookup({id:cedar.id,hex:'#1C5144',theme:'dark'})).status,'no-match')
  assert.equal((await lookup({hex:'#1c5145',id:cedar.id})).status,'no-match')
  assert.equal((await lookup({hex:'#1c5145',match:'nearest'})).matches[0].id,cedar.id)
  assert.equal((await lookup({role:'surface.page',hex:'#13251f'})).matches[0].theme,'dark')
  assert.equal((await lookup({text:'ＤＥＥＰ　ＴＩＤＥ'})).matches[0].id,'deep-tide')
  assert.equal((await lookup({text:'arduousness'})).status,'no-match')
  assert.equal((await lookup({text:'studio',excludeSeries:['studio'],id:'deep-tide'})).status,'no-match')
  assert.equal((await lookup({text:'深海薄荷 不要深色專業',id:'deep-tide'})).status,'no-match')
  assert.ok((await lookup({text:'深色'})).matches.every(k=>k.theme==='dark'))
  assert.equal((await lookup({text:'伺服器 主機監控',theme:'dark'})).matches[0].theme,'dark')
  assert.equal((await run('resolve',{...cedar,version:'1.9.9'})).status,'no-match')
  assert.equal((await lookup({id:cedar.id,verifiedOnly:true,scope:{caseId:'absent',caseVersion:'1.0.0',
    state:'start',theme:'light',device:'desktop'}})).status,'no-match')
})
test('skip, policy, invalid inputs and untrusted data fail closed',async()=>{
  for(const data of [{skip:true},{task:'memory'},{task:'fix'},{task:'audit'}]){
    assert.equal((await lookup(data)).status,'skipped')
  }
  assert.equal((await lookup({projectRule:true})).status,'project-rule')
  assert.equal((await lookup({task:'audit',compare:true,id:cedar.id})).status,'matched')
  assert.equal((await run('generate',{task:'audit',compare:true,seed:'#222'})).status,'skipped')
  for(const v of [{limit:6},{limit:1.2},{hex:'#eeeeeeee'},{role:'body'},{foo:42},{text:'\ta'},{theme:'night'},
    {text:'字'.repeat(161)},{text:'a'.repeat(8193)},{text:null},{excludeSeries:['unknown']},{verifiedOnly:true}]){
    assert.equal((await lookup({text:'studio',...v})).status,'invalid-query')
  }
  const lock=JSON.parse(readFileSync('skills/designweave/assets/palettes-lock.json'))
  const corrupt=async raw=>query({schemaVersion:1,op:'search',text:'studio'},()=>loadIndex(raw,lock))
  assert.equal((await corrupt('{}')).status,'index-unavailable')
  for(const mutate of [o=>o.schemaVersion=2,o=>o.entries[0].colors[0][6]='#fff',
    o=>o.revoked.push(o.entries[0].id),o=>o.entries.reverse(),o=>o.roles.reverse()]){
    const data=structuredClone(index)
    mutate(data)
    const raw=JSON.stringify(data)
    lock.sha256=await digest(raw);lock.bytes=Buffer.byteLength(raw)
    assert.equal((await corrupt(raw)).status,'index-unavailable')
  }
  for(const bad of ['{"op":"search","op":"resolve"}',' '.repeat(8193),Buffer.from([0xff,0xfe]),'{"schemaVersion":1}']){
    const res=cli(bad)
    assert.equal(res.status,1)
    assert.equal(JSON.parse(res.stdout).status,'invalid-query')
    assert.equal(res.stderr,'')
  }
  assert.equal(JSON.parse(cli('{"schemaVersion":1,"op":"search","text":"森林"}').stdout).status,'matched')
})
test('both modes round-trip CSS, JSON and split DTCG colors. No selector escapes',async()=>{
  for(const result of [await run('resolve',cedar),await run('generate',{seed:'#26f',baseId:cedar.id})]){
    assert.equal(result.status,'resolved')
    const {palette}=result, input={palette,digest:palette.digest}
    const {reports}=await run('check',{palette})
    const exp=format=>run('export',{...input,format})
    const css=Object.values((await exp('css')).files)[0]
    assert.doesNotMatch(css,/:root|!important/)
    const json=JSON.parse(Object.values((await exp('json')).files)[0])
    assert.deepEqual(json.values,palette.values)
    const tokens=Object.values((await exp('dtcg')).files).map(v=>JSON.parse(v))
    for(const [i,m] of modes.entries()){
      assert.equal(reports[m].pass,true)
      assert.ok(reports[m].pairs.every(p=>p.foreground&&p.background&&p.actual>=p.min))
      const section=css.split('[data-dw-mode="'+m+'"] {')[1].split('}')[0]
      const rows=Object.fromEntries([...section.matchAll(/(--[\w-]+): (#[\dA-F]+);/g)].map(([,k,v])=>[k,v]))
      assert.equal(Object.keys(rows).length,49)
      for(const role of roles){
        const token=role.split('.').reduce((p,k)=>p[k],tokens[i])
        const v=palette.values[m][role]
        assert.equal(rows[cssKey(role)],v)
        assert.equal(token.$value.hex,v)
        assert.equal(token.$type,'color')
        assert.equal(token.$value.alpha,1)
        assert.equal(token.$value.colorSpace,'srgb')
        const bytes=token.$value.components.map(c=>Math.round(c*255))
        assert.deepEqual(bytes,v.slice(1).match(/../g).map(n=>parseInt(n,16)))
      }
    }
    const tamper=structuredClone(palette)
    tamper.values.dark['text.body']='#FFFFFF'
    assert.equal((await run('export',{...input,palette:tamper,format:'json'})).status,'conflict')
    assert.equal((await run('export',{...input,digest:'0'.repeat(64),format:'css'})).status,'conflict')
  }
  const bad=await run('generate',{seed:'#ff0',locks:{dark:{'action.on-fill':'#fff','action.fill':'#ff0'}}})
  assert.equal(bad.status,'conflict')
  assert.ok(!bad.palette&&!bad.files)
})
