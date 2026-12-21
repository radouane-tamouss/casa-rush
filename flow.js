import {upcoming} from './crossover.js'
import {nearest,kicker} from './plaza.js'
const tricks=['KeyJ','KeyK','KeyL','KeyN','KeyU','KeyO','KeyI','KeyV']
const flips=['Digit5','Digit4','Digit6','Digit7','Digit8']
export function action(p){
 if(p.rim||p.vault||p.prep||p.crash)return
 if(upcoming(p))return ['KeyE','Vault']
 if(p.foot)return p.on?[flips[p.sequence%flips.length],'Flip']:null
 if(p.rail)return ['KeyJ','Flip out']
 if(kicker(p))return [p.sequence%2?'Digit6':'Digit7','Ramp flip']
 if(p.jump)return p.jump.target||p.jump.code?null:p.jump.total-p.jump.age>.87?['Digit7','Backflip']:p.jump.age<.16?['KeyJ','Kickflip']:null
 if(p.v>2&&nearest(p,8))return ['KeyY','Boardslide']
 if(p.floor<0&&p.slope>.01)return ['Digit7','Backflip']
 if(p.slope>.13&&p.v>6)return ['Digit7','Backflip']
 return [tricks[p.sequence%tricks.length],'Trick']
}
export function ranks(){
 let rows=[],save=true,current
 const key='casa-lines-1'
 try{rows=JSON.parse(localStorage.getItem(key)||'[]').filter(x=>Number.isFinite(x.score)).slice(0,5)}catch{rows=[]}
 return (p,name)=>{
  if(!p.score){current=null;rows=rows.slice(0,5)}
  else{
   if(!current){current={name,score:0};rows.push(current)}
   current.score=p.score
   rows.sort((a,b)=>b.score-a.score)
   try{localStorage.setItem(key,JSON.stringify(rows.slice(0,5)))}catch{save=false}
  }
  return ['TOP 5   /   '+(save?'THIS DEVICE':'THIS SESSION'),...rows.slice(0,5).map((r,i)=>(i+1)+'   '+r.name+(r===current?' •':'')+'   '+r.score.toLocaleString()),...(!rows.length?['Land a trick to rank']:[])].join('\n')
 }
}
