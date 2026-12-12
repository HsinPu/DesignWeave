import React, {useState} from 'react'
import {createRoot} from 'react-dom/client'

function Reports(){
  const [selected,setSelected]=useState(false)
  const [status,setStatus]=useState('請選取一份報表')
  const [waiting,setWaiting]=useState(false)
  function save() {
    if(waiting || !selected)return
    setWaiting(true)
    setStatus('正在準備…')
    setTimeout(()=>{
      document.dispatchEvent(new CustomEvent('report:preview',{detail:['R-06']}))
      setStatus('已準備好 R-06')
      setWaiting(false)
    },60)
  }
  return <main className="wrap">
    <p className="kicker">潮汐商行　/　營運報表</p>
    <div className="toolbar">
      <h1>北區各門市營業月報明細與出貨統計</h1>
      <button disabled={!selected||waiting} onClick={save}>預覽</button>
    </div>
    <p id="status" role="status">{status}</p>
    <section aria-label="報表清單">
      <label><input type="checkbox" checked={selected} disabled={waiting} onChange={event=>{
        setSelected(event.target.checked)
        setStatus(event.target.checked?'已選取一份報表':'請選取一份報表')
      }}/>六月　銷售彙整 <code>R-06</code></label>
    </section>
    <small>前端測試資料，未送到伺服器。</small>
  </main>
}
createRoot(document.getElementById('root')).render(<Reports/>)
