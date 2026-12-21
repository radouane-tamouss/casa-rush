import {ride,clamp,smooth,grade} from './ride.js'
import {deck,kickers} from './boulevard.js'
export const fences=[161,201,218,249,265,306,330,346,383,405,423,446,489,506]
export const lane=.48
export function sprint(send=()=>{}){
 const base=ride(()=>{}),p=base.p
 function reset(){
  base.reset(0,false,140)
  Object.assign(p,{z:lane,state:'ready',age:0,gate:0,chain:0,fall:0,wind:0,lastJump:-10,toast:'',until:0,reason:'',failed:-1})
 }
 reset()
 function action(){
  if(p.state==='result')reset()
  if(p.state==='ready'){p.state='run';send('push');return}
  if(p.state!=='run'||!p.on||p.prep||p.landing<.12)return
  p.lastJump=p.age;p.prep={age:0,len:.11}
 }
 function cue(){
  const eta=(fences[p.gate]-p.x)/Math.max(1,p.v)
  return p.state==='run'&&eta>.30+p.gate*.006&&eta<.67-p.gate*.006&&p.on&&!p.prep
 }
 function launch(ramp){
  p.prep=null;p.on=false;p.kick=0
  p.jump={start:p.x,age:0,total:ramp?1.01:.74,code:ramp?'KeyJ':null,flipAge:0,flipLen:.81,ramp}
  send('pop')
 }
 function finish(){
  p.state='result';p.v=0;send('result')
 }
 function step(dt){
  if(p.state==='ready'||p.state==='result')return
  p.age+=dt
  if(p.state==='fall'){
   p.fall+=dt;p.crash=Math.max(.001,1-p.fall)
   p.x+=dt*6*Math.exp(-4*p.fall);p.y=deck(p.x)+p.hitHeight*(1-smooth(0,.28,p.fall))
   if(p.fall>=1.48)finish()
   return
  }
  p.v=9*smooth(0,1.2,p.age)+8*clamp(p.travel/370)
  p.wind=1-smooth(.6,2,p.age)
  p.kick=p.age<1&&p.on&&!p.prep;p.phase=Math.min(1,p.age)
  const old=p.x
  p.x+=dt*p.v;p.travel=p.x-140;p.landing+=dt
  const ramp=kickers.find(([,lip])=>old<lip&&p.x>=lip)
  if(ramp&&p.on)launch(true)
  else if(p.prep&&(p.prep.age+=dt)>=p.prep.len)launch(false)
  let height=0
  if(p.jump){
   const j=p.jump
   j.age+=dt;j.flipAge=j.age
   const t=clamp(j.age/j.total)
   height=4*t*(1-t)*(j.ramp?1.56:1.05)
   if(j.ramp)height+=Math.max(0,deck(j.start)-deck(p.x))*(1-t)
   if(t>=1){p.jump=null;p.on=true;p.landing=0;p.impact=.67;send('land')}
  }
  p.y=deck(p.x)+height
  p.pitch+=(Math.atan(grade(p.x,p.z))*(p.on?1:0)-p.pitch)*dt*14
  if(p.x>=fences[p.gate]-.25){
   if(height<.58+p.gate*.022){
    p.failed=p.gate;p.state='fall';p.crash=1;p.hitHeight=height;p.v=0
    p.reason=p.age-p.lastJump>1.35?'Jump when the bar turns green':p.age-p.lastJump>.48?'Too early · wait a little longer':'Too late · jump a little sooner'
    p.jump=p.prep=null;p.on=false;p.kick=0;send('bail');return
   }
   const perfect=Math.abs(p.jump.age-.37)<.078
   p.chain=perfect?p.chain+1:0
   const points=perfect?200+50*Math.min(6,p.chain-1):100
   p.gate++;p.score+=points;p.toast=(perfect?'Perfect ×'+p.chain:'Clear')+'   +'+points;p.until=p.age+.88
  }
  if(p.x>=520){p.score+=1000;p.reason='Finish bonus +1,000';finish()}
 }
 return {p,action,step,cue}
}
