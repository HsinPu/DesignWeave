// Use the original behavioral assertions on a real dark preview.
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'
import assert from 'node:assert/strict'

const {values:{candidate,batch}}=parseArgs({options:{candidate:{type:'string'},batch:{type:'string'}}})
const groups={
  F2:['relay shares','signal restores','foldform keeps'],
  F3:['aerfield edits','hushform applies','margin prevents'],
  F4:['invites cannot','portlane bookmarks','sunday separates','stockroom refuses'],
  F5:['daymark allows','workspace atlas keeps'],
  F6:['studio extensions','poster interaction','takebook keeps','mixroom recalls','lifestyle audio','workspace atlas editing'],
  regression:['cutline uses','cuecast keeps','gatehouse keeps','pulsegrid keeps','fleet consoles','fleet release'],
  combined:['lifestyle plans']
}
const key=batch||candidate
if(candidate)assert.match(candidate,/^F[2-6]$/)
if(key)assert.ok(Object.hasOwn(groups,key))
const base=process.env.DW_COLORS||(candidate?'.artifacts/colors/'+candidate+'/preview':'dist/colors')
const patterns=key?groups[key]:Object.values(groups).flat()
const result=spawnSync(process.execPath,['--test','--test-reporter=tap','--test-name-pattern=^('+patterns.join('|')+')',
  'tests/sites.test.mjs'],{encoding:'utf8',windowsHide:true,env:{
    ...process.env,DESIGNWEAVE_THEMED_SITES:resolve(base,'sites')}})
if(result.error)throw result.error
process.stdout.write(result.stdout)
process.stderr.write(result.stderr)
assert.equal(result.status,0)
assert.equal(result.stdout.match(/^ok \d+ - /gm)?.length,patterns.length,'Missing workflow')
