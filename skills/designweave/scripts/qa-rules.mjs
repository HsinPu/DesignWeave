// The app under test supplies no weights, severities, exceptions or permissions.
import {ensure} from './spec-model.mjs'
import {one} from './redesign-core.mjs'

export const rulesVersion='1.0.0'
export const weights=Object.freeze({COL:15,LAY:8,GAP:7,TYP:10,TAP:8,COM:10,VIS:7,RWD:10,INT:7,A11Y:5,TXT:3,REG:10})
export const profiles=Object.freeze({
  corporate:'VIS TYP',saas:'COM INT',admin:'GAP REG',monitoring:'COL TXT',
  editor:'LAY TAP',broadcast:'VIS REG',login:'A11Y INT',commerce:'RWD REG'
})
// A rule is counted once per observation point. Advice has no scoring rule.
export const rules=Object.freeze(Object.fromEntries([
  ['COL-01','P1','文字對比','量測字色與合成後底色'],
  ['COL-02','P1','圖形與必要邊界','核對指定前景與鄰接色'],
  ['LAY-01','P1','可見及命中範圍','核對裁切祖先、遮擋與操作區'],
  ['GAP-01','P2','元件間距','量同組最近邊界與約定淨距'],
  ['TYP-01','P1','字型與文字','核對字型載入、行高及文字完整性'],
  ['TAP-01','P1','有效點擊區','重測命中區及鄰近目標'],
  ['COM-01','P2','元件一致性','跨頁比較約定的角色、狀態與樣式'],
  ['VIS-01','P1','視覺辨識','先看去識別整頁，再核對局部與任務'],
  ['RWD-01','P1','重排','檢查頁面捲動與受限容器'],
  ['INT-01','P1','任務回饋','重播可見操作與回饋'],
  ['A11Y-01','P1','鍵盤與名稱','核對可見標籤、Tab 及焦點位置'],
  ['TXT-01','P1','對象辨識','用可見線索找出唯一的操作對象'],
  ['REG-01','P0','功能回歸','重播程式定位、目標、旁列及事件'],
  ['REG-02','P0','保護範圍','與基準畫面及觀測結果比對']
].map(([id,level,title,retest])=>[id,Object.freeze({id,category:id.split('-')[0],level,title,retest})])))

export const modes=Object.freeze(['audit','preview','create','fix','implement','recolor','spec','lookup'])
export function policy(mode){
  one(mode,modes,'QA mode')
  const inspect=!['spec','lookup'].includes(mode)
  const copy=inspect&&mode!=='audit'
  return {inspect,copy,write:copy&&mode!=='preview',staged:mode==='implement'}
}
export function allowWrite(plan,files,{write=false,approval,selected}={}){
  const p=policy(plan.mode)
  ensure(p.write&&write===true,'Source writing not authorized')
  ensure(!p.staged,'Use the approved redesign batch')
  ensure(/^[a-f0-9]{64}$/.test(selected)&&approval===selected,'Approve this exact selection')
  ensure(files.length&&files.every(f=>plan.writable?.includes(f)),'Outside writable scope')
}
