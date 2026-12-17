// Frozen local source material for acceptance. No candidate, brief or answers in the target tree.
import {mkdtemp,mkdir,writeFile,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {sha,digest} from '../../skills/designweave/scripts/spec-model.mjs'

const head='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
const help=head+'<title>說明</title><main><h1>操作說明</h1><p>請先核對完整編號，操作後確認該筆紀錄的狀態。</p></main></html>'
const base='body{margin:16px;font:16px/1.6 sans-serif;color:#152833;background:#fff}h1{font-size:24px}'+
  'button,a{display:inline-flex;align-items:center;justify-content:center;background:#ecf1f5;color:#152833;border:0;font:inherit;min-height:42px;min-width:64px;padding:2px 8px}'+
  'section{display:flex;align-items:center;justify-content:space-between;padding:6px 0;margin:6px 0}a{margin-top:14px}p{margin:4px 0}'
const bad='p{color:#aaaaaa}'
const main='<main><h1>主機告警</h1><p>資料庫叢集 · 北區</p>'+
  ['db-01','db-02'].map((id,i)=>'<section><span>'+id+'</span><button id="unit'+i+'">接手</button></section>').join('')+
  '<a href="history.html">已結案</a></main>'
export const originals={
  static:{
    'index.html':head+'<title>狀態監控</title><link rel="stylesheet" href="watch.css">'+main+
      '<script>for(const b of document.querySelectorAll("button"))b.onclick=()=>{b.textContent="已接手";b.disabled=true}</script></html>',
    'watch.css':base+bad,
    'history.html':head+'<title>交班</title><link rel="stylesheet" href="history.css"><main><h1>交班紀錄</h1>'+
      '<section><span>db-03　已復原</span></section><section><span>api-04　已復原</span></section><a href="help.html">說明</a></main></html>',
    'history.css':base,
    'help.html':help
  },
  react:{
    'index.html':head+'<title>發票後台</title><link rel="stylesheet" href="panel.css"><div id="app"></div><script type="module" src="./src/main.jsx"></script></html>',
    'panel.css':base+'button{margin-left:8px}',
    'src/main.jsx':`import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
function Page(){
 const [reviewed,set]=useState({})
 return <main><h1>發票管理</h1><p>本週待覆核</p>{['R14','R51'].map(item=>
 <section key={item}><span>{item}</span><button id={item} disabled={!!reviewed[item]}
 onClick={()=>set({...reviewed,[item]:true})}>{reviewed[item]?'已覆核':'覆核'}</button></section>)}
 <a href="help.html">說明</a></main>
}
createRoot(document.getElementById('app')).render(<Page/>)`,
    'help.html':help
  }
}
export const sourceId=files=>digest(Object.fromEntries(Object.entries(files).map(([name,body])=>[name,sha(body)])))
export async function project(kind='static',parent=tmpdir()){
  const dir=await mkdtemp(join(parent,'dw-run-')),root=join(dir,'app')
  const files=typeof kind==='string'?originals[kind]:kind
  for(const [file,body] of Object.entries(files)){
    await mkdir(dirname(join(root,file)),{recursive:true})
    await writeFile(join(root,file),body,{flag:'wx'})
  }
  const hash=async()=>sourceId(Object.fromEntries(await Promise.all(Object.keys(files).map(async f=>[f,await readFile(join(root,f))]))))
  return {dir,root,work:join(dir,'private'),driverRoot:process.cwd(),hash,files}
}
