import React,{useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'

// Controlled local fixture. The first result waits for the newer selection.
const viewer=new URLSearchParams(location.search).get('role')==='viewer'
const retry=new URLSearchParams(location.search).has('retry')
const detail=id=>fetch('/data/'+id).then(r=>r.json())
function Queue(){
  const version=useRef(0),busy=useRef(false),attempt=useRef(0),pending=useRef()
  const [status,setStatus]=useState('選取報表')
  const [selected,select]=useState('R06')
  const [waiting,wait]=useState(false)
  function first(){
    const v=++version.current
    const old=detail('R06')
    setStatus('讀取中')
    pending.current=async()=>{
      const result=await old
      if(v===version.current)select(result.id)
      setStatus('資料已更新')
    }
  }
  async function next(){
    ++version.current
    const result=await detail('R07')
    select(result.id)
    await pending.current()
  }
  async function preview(){
    if(busy.current||viewer)return
    busy.current=true
    wait(true)
    const answer=await fetch('/preview/'+selected+(retry&&++attempt.current===1?'?fail=1':''))
    if(answer.ok){
      const details=await answer.json()
      document.dispatchEvent(new CustomEvent('report:done',{detail:details.id}))
      setStatus('完成 '+details.id)
    }else setStatus('請重試')
    busy.current=false
    wait(false)
  }
  return <main>
    <h1>營業月報</h1>
    <a href="/reports/06?role=viewer">檢視唯讀版</a>
    <div className="actions">
      <strong id="item">{selected}</strong>
      {viewer?<span id="read">僅供檢視</span>:<button id="submit" disabled={waiting} onClick={preview}>建立預覽</button>}
    </div>
    <button id="first" onClick={first}>六月</button>
    <button id="next" disabled={status!=='讀取中'} onClick={next}>七月</button>
    <p id="status" role="status">{status}</p>
  </main>
}
createRoot(document.getElementById('root')).render(<Queue/>)
