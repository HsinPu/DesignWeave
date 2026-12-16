// Render the predeclared independent pairs using only synthetic content.
// Tests exercise CSS, data, keyboard and custom events in a browser, never mocked findings.
import {starter} from '../../skills/designweave/scripts/qa-plan.mjs'
const markup=(content,css='',script='')=>`<!doctype html><html lang=en><meta charset=utf-8>
<style>*{box-sizing:border-box}body{background:white;color:#19273a;font:16px/1.5 Arial;margin:18px}
button,input{font:16px Arial;color:#fff;background:#17486c;border:0;min-height:44px;padding:8px 16px}
button:focus-visible{outline:3px solid #925400}button{cursor:pointer}section,article{padding:12px}
output{display:block}${css}</style><main>${content}</main><script>${script}</script></html>`

export function pair([name,profile,rule],bad){
  let content='',css='',script='',events,target,feedback,design={},second,steps=[['visible','main']]
  switch(name){
    case 'enterprise-news':
      content='<header>Port &amp; Hill</header><h1>Press office</h1><p>Our winter opening hours</p><button>Read news</button>'
      css='p{color:'+(bad?'#adadad':'#333')+'}'
      break
    case 'price-tag':
      content='<h1>Fabric sample</h1><i></i><p>Blue cotton · €24</p><button>See details</button>'
      css='i{display:block;width:54px;height:54px;border:4px solid '+(bad?'#cbcbcb':'#305490')+'}'
      design.graphics=[{id:'swatch',selector:'i',property:'borderTopColor'}]
      break
    case 'video-export':
      content='<h1>Cut 7</h1><button>Export clip</button><aside></aside>'
      css='aside{position:absolute;top:90px;left:'+(bad?20:180)+'px;height:80px;width:168px;background:#263447}'
      break
    case 'studio-switch':
      content='<h1>Studio B</h1><nav><button>Switch feed</button></nav>'
      css='nav{width:'+(bad?68:220)+'px;overflow:hidden}button{width:160px;white-space:nowrap}'
      break
    case 'inventory-bulk':
      content='<h1>Stock actions</h1><nav><button>Archive</button><button>Restore</button></nav>'
      css='nav{display:flex;gap:'+(bad?4:12)+'px}'
      design.gap=12
      break
    case 'profile-actions':
      content='<h1>My team</h1><footer><button>Update</button><button>Invite</button></footer>'
      css='footer{display:grid;gap:'+(bad?10:18)+'px}'
      design.gap=16
      break
    case 'branch-hours':
      content='<h1>Central branch</h1><p>Weekend hours<br>9 AM to 2 PM</p><button>Directions</button>'
      css='p{line-height:'+(bad?1:1.6)+'}h1,button{line-height:1.6}'
      design.lineHeight=1.4
      break
    case 'uptime-data':
      content='<h1>Gateway</h1><output>99.971 %</output><button>History</button>'
      css='output{overflow:hidden;height:'+(bad?9:60)+'px;font-size:26px}'
      break
    case 'mixer-bank':
      content='<h1>Drum kit</h1><div><button aria-label="Mute kick">K</button><button aria-label="Mute snare">S</button></div>'
      css='button{min-height:0;height:18px;width:18px;padding:0;font-size:12px}div{display:flex;gap:'+(bad?1:13)+'px}'
      break
    case 'promo-picker':
      content='<h1>Loyalty points</h1><nav><button aria-label="More">+</button><button>Redeem</button></nav>'
      css='button:first-child{min-height:0;width:14px;height:14px;font-size:12px;padding:0}nav{display:flex;align-items:center;gap:'+(bad?1:16)+'px}'
      break
    case 'invoice-flow':
    case 'studio-scene':{
      const invoice=name==='invoice-flow'
      content=invoice?'<h1>Invoice editor</h1><button>Next step</button>':'<h1>Mix</h1><button>View scenes</button>'
      const prop=invoice?'borderRadius':'borderTopWidth'
      css='button{border:2px solid #123;border-radius:5px}'
      second=markup(invoice?'<h1>Payment</h1><button>Next step</button>':'<h1>Preview</h1><button>View scenes</button>',
        css+(bad?'button{'+(invoice?'border-radius:20px':'border-width:6px')+'}':''))
      design.components=[{id:'button',selector:'button',properties:[prop]}]
      break
    }
    case 'basket-checkout':
      content='<h1>Cart</h1><section>Shipping</section><button>Pay</button>'
      css='section{width:'+(bad?'470px':'100%')+'}'
      break
    case 'search-facets':
      content='<h1>Staff</h1><div><button>Filters</button><button>Status</button></div>'
      css='div{display:grid;grid-template-columns:'+(bad?'250px 220px':'1fr 1fr')+';gap:12px}'
      break
    case 'retry-mail':
    case 'save-script':
      content=(name==='retry-mail'?'<h1>Email verification</h1><button>Resend</button>':'<h1>Transcript</h1><button>Save edit</button>')+
        '<output>Ready</output><aside></aside>'
      script='document.querySelector("button").onclick=()=>document.querySelector("'+(bad?'aside':'output')+'").textContent="Done"'
      steps=[['click','button'],['visible','output']]
      feedback={selector:'output',text:'Done'}
      break
    case 'contact-form':
      content='<h1>Talk to us</h1><button '+(bad?'':'aria-label="Call"')+'><span aria-hidden="true"></span></button>'
      css='button{width:60px}span{display:block;width:18px;height:18px;border:2px solid white;border-radius:50%}'
      break
    case 'change-role':
      content='<h1>Roles</h1><article>Analyst</article><button '+(bad?'tabindex="-1"':'')+'>Activate</button>'
      target={at:1,role:'button',group:'main',label:'Analyst',name:'Activate'}
      script='document.querySelector("button").onclick=()=>document.querySelector("article").textContent="Active"'
      steps=[['click','button'],['text','article','Active']]
      break
    case 'region-card':
    case 'workspace-team':{
      const region=name==='region-card'
      const label=region?'Paris':'Wool',a=region?'Rome':'Oak'
      content='<h1>'+(region?'Regions':'Teams')+'</h1><section>'+(bad&&!region?label:a)+
        '<button>Use</button></section><section>'+(bad&&region?'City':label)+'<button id="use">Use</button></section><output>Ready</output>'
      css='section{display:flex;align-items:center;justify-content:space-between}'
      target={group:'section',label,role:'button',name:'Use',at:1}
      script='use.onclick=()=>document.querySelector("output").textContent="Selected"'
      steps=[['click','#use'],['text','output','Selected']]
      break
    }
    case 'take-source':
      content='<h1>Live control</h1><button>Take 3</button><output>1</output><aside>2</aside>'
      script='document.querySelector("button").onclick=()=>document.querySelector("'+(bad?'aside':'output')+'").textContent="3"'
      steps=[['click','button'],['text','output','3'],['text','aside','2']]
      break
    case 'reset-session':
      content='<h1>Session</h1><button>Log out</button><output>Active</output>'
      script='document.querySelector("button").onclick=()=>{document.querySelector("output").textContent="Closed";for(let i=0;i<'+
        (bad?2:1)+';i++)document.dispatchEvent(new CustomEvent("close-session",{detail:{user:9}}))}'
      steps=[['click','button'],['text','output','Closed']]
      events={'close-session':[{user:9}]}
      break
    default:throw Error('Unknown reserve pair '+name)
  }
  const files={'index.html':markup(content,css,script)}
  if(second)files['other.html']=second
  const cases=Object.keys(files).map((path,i)=>({id:'route-'+i,path,see:['h1'],steps,...events?{events}:{}}))
  const plan=starter({files:Object.keys(files),sizes:[[390,844]],cases,timeoutMs:450})
  Object.assign(plan,{data:'synthetic',profiles:[profile],design})
  if(target)plan.tasks[0].target=target
  if(feedback)plan.tasks[0].feedback=feedback
  return {plan,files,rule}
}
