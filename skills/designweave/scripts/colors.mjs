import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {strictJSON} from './color-core.mjs'
import {loadIndex,query} from './color-query.mjs'

export async function portableIndex(root=new URL('../assets/',import.meta.url)){
  const load=async name=>new TextDecoder('utf-8',{fatal:true}).decode(await readFile(new URL(name,root)))
  return loadIndex(await load('palettes.json'),strictJSON(await load('palettes-lock.json')))
}
export const colors=q=>query(q,portableIndex)

async function main(argv){
  let q
  if(argv.length!==1)throw Error('argument')
  if(argv[0]==='--json'){
    const parts=[]
    let n=0
    for await(const part of process.stdin){
      n+=part.length
      if(n>8192)throw Error('size')
      parts.push(part)
    }
    q=strictJSON(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)))
  }else{
    if(argv[0].startsWith('--'))throw Error('option')
    q={schemaVersion:1,op:'search',...(/^#/.test(argv[0])?{hex:argv[0]}:{text:argv[0]})}
  }
  return colors(q)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  let result
  try{result=await main(process.argv.slice(2))}catch{result={schemaVersion:1,status:'invalid-query',reason:'invalid input'}}
  process.stdout.write(JSON.stringify(result)+'\n')
  if(['invalid-query','index-unavailable','conflict'].includes(result.status))process.exitCode=1
}
