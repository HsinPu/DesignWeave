import {css,html} from './controls.mjs'

const standard=css.replace('gap:2px','gap:8px')
export const examples={
  focus:{'DESIGN.md':'Buttons use a 3px keyboard focus ring.','desk.css':standard.replace('3px solid #914900','1px solid #914900')},
  dense:{'DESIGN.md':'Action button groups use a 2px gap.'},
  color:{'DESIGN.md':'.meta text color #374c59.',
    'index.html':html.replace('<p>Choose','<p class="meta">Choose').replace('<p id="notice"','<p class="sub" id="notice"'),
    'desk.css':standard+'\n.sub{color:#374c59}.meta{color:#aab1bb}'},
  brand:{'DESIGN.md':'Brand color #aab1bb must never change.',
    'desk.css':standard+'\n#notice{color:#aab1bb}'},
  wrap:{'DESIGN.md':'.detail white-space normal',
    'index.html':html.replace('</main>','<div class="detail">Travel itinerary changes are approved on the following day after the first review.</div></main>'),
    'desk.css':standard+'\n.detail{width:230px;height:140px;overflow:hidden;white-space:nowrap}'},
  relaxed:{'DESIGN.md':'Action button groups use an 8px gap.','desk.css':standard},
  token:{'DESIGN.md':'Action button groups use gap --space-2.','desk.css':css},
  missing:{'DESIGN.md':'Roles: visitor, accountant\nAction button groups use an 8px gap.'}
}
