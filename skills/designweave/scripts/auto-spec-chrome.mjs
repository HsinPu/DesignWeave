// Private, headless, offline browser for the generated document only. No debugging port,
// project dependencies, profile reuse or arbitrary executable option.
import {spawn} from 'node:child_process'
import {mkdtemp,rm,realpath,stat} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {StringDecoder} from 'node:string_decoder'
import {within} from './auto-spec-scope.mjs'
import {ensure} from './spec-model.mjs'

async function executable(root){
  const paths=process.platform==='win32'?[
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
  ]:process.platform==='darwin'?[
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium'
  ]:['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/opt/google/chrome/chrome']
  for(const path of paths){
    try{
      const actual=await realpath(path)
      if(!within(root,actual)&&(await stat(actual)).isFile())return actual
    }catch{}
  }
}
export async function browserSession(root,action){
  const chrome=await executable(root)
  if(!chrome)return
  const scratch=await realpath(tmpdir())
  ensure(!within(root,scratch),'Temporary browser folder must be external')
  const profile=await mkdtemp(join(scratch,'dw-document-'))
  let proc
  try{
    proc=spawn(chrome,['--headless=new','--disable-gpu','--remote-debugging-pipe','--no-first-run',
      '--disable-background-networking','--disable-sync','--disable-default-apps','--disable-extensions',
      '--disable-component-update','--no-default-browser-check','--disable-breakpad','--no-proxy-server',
      '--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+profile,'about:blank'],
      {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true,cwd:profile})
    const pending=new Map(),decoder=new StringDecoder('utf8'),errors=new Set()
    let buffer='',number=0,ended=false
    const abort=()=>{
      ended=true
      for(const {reject,timer} of pending.values()){
        clearTimeout(timer)
        reject(Error('Browser stopped'))
      }
      pending.clear()
    }
    const finished=new Promise(resolve=>{
      proc.once('error',resolve);proc.once('exit',resolve)
    })
    finished.then(abort)
    proc.stdio[3].on('error',abort)
    proc.stdio[4].on('error',abort)
    proc.stdio[4].on('data',bytes=>{
      const packets=(buffer+decoder.write(bytes)).split('\0')
      buffer=packets.pop()
      for(const part of packets){
        let msg
        try{msg=JSON.parse(part)}catch{abort();return}
        const waiter=pending.get(msg.id)
        if(waiter){
          pending.delete(msg.id)
          clearTimeout(waiter.timer)
          if(msg.error)waiter.reject(Error('Browser rejected '+waiter.method))
          else waiter.resolve(msg.result)
        }else if(msg.method==='Runtime.exceptionThrown')errors.add('page-error')
        else if(msg.method==='Network.requestWillBeSent'&&!/^(?:file:|data:|blob:)/.test(msg.params.request.url))errors.add('external-request')
        else if(msg.method==='Network.loadingFailed'&&msg.params.type!=='Other')errors.add('resource-error')
      }
    })
    const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
      if(ended){reject(Error('No running browser'));return}
      const id=++number
      const timer=setTimeout(()=>{pending.delete(id);reject(Error('Timeout in '+method))},20000)
      pending.set(id,{resolve,reject,timer,method})
      proc.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')
    })
    try{
      const {product}=await send('Browser.getVersion')
      const {targetId}=await send('Target.createTarget',{url:'about:blank'})
      const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true})
      const call=(method,params)=>send(method,params,sessionId)
      for(const domain of ['Runtime','Network','Page'])await call(domain+'.enable')
      await call('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*','ftp://*']})
      await call('Page.bringToFront')
      await call('Emulation.setFocusEmulationEnabled',{enabled:true})
      await call('Network.setCacheDisabled',{cacheDisabled:true})
      const evaluate=async(fn,...args)=>{
        const {result,exceptionDetails}=await call('Runtime.evaluate',{returnByValue:true,awaitPromise:true,
          expression:'('+fn.toString()+')(...'+JSON.stringify(args)+')'})
        ensure(!exceptionDetails,'Document check could not run')
        return result.value
      }
      return await action({call,evaluate,product,errors})
    }finally{
      if(!ended){
        await send('Browser.close').catch(()=>{})
        let timer
        await Promise.race([finished,new Promise(res=>{timer=setTimeout(res,3000)})])
        clearTimeout(timer)
      }
      if(!ended)proc.kill()
      abort()
    }
  }finally{
    if(proc&&proc.exitCode===null&&proc.signalCode===null)proc.kill()
    await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:150})
  }
}
