import {end,extensionRails,deck,seam,kickers,gates,approach} from './boulevard.js'
export {end} from './boulevard.js'
import {createPark,beginPier} from './parkour.js'
const {min,max,abs,sin,cos,PI,atan,round,exp}=Math
export const clamp=(v,l=0,h=1)=>min(h,max(v,l))
export const mix=(a,b,t)=>a+(b-a)*t
export function smooth(a,b,t){let u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
export const lip=20.502, starts=[0,-104,beginPier,-49]
export const courses=['Aïn Diab','Atlantic Drop','Pier Parkour','Free skate']
export const rails=[
 [lip-.55,lip+1.75,.38,.871,.271],
 [34,43,.88,-.15,-.15],[47,52,-1.13,-.16,-.16],
 [54.59,57.41,3.49,-.182,-.182],[58.59,61.41,-2.46,-.182,-.182],
 [lip-.55,lip+1.75,-3.98,.871,.271],[lip-.55,lip+1.75,6.32,.871,.271],...extensionRails
]
export function nextRail(p,reach=1.65){
 if(p.walking||p.foot||p.wall||p.crash||p.rail)return null
 let best=null,dist=Infinity
 for(const rail of rails){
  const [a,b,z]=rail,d=a-p.x,side=abs(z-p.z)
  const edge=a<21&&abs(z)>3
  if(reach>1&&edge&&Math.sign(p.dir)===Math.sign(z)&&abs(p.dir)>.29&&
     (z<0?p.z<-.45:p.z>3.65)&&d<7.4&&d>0)return rail
  if(side>reach||d>max(8,p.v*1.2)||p.x>b-.55)continue
  const cost=max(d,0)+side*1.5
  if(cost<dist){best=rail;dist=cost}
 }
 return best
}
// Allow the full width of the staircase, then taper back inside the planters.
function bounds(p,z){
 if(p.x< -6)return clamp(z,-3.75,3.75)
 const open=smooth(13.3,17.5,p.x)*smooth(27.6,23.6,p.x)
 return clamp(z,p.x>4.3&&p.x<13.66?-.58:-3.05-open*1.25,4.46+open*2.09)
}
const railY=([a,b,z,y,k],x)=>mix(y,k,clamp((x-a)/(b-a)))
export const ramps=[[-112,-97],[-97,-66],[-66,-59],[-45,-23],[-23,-16]]
export function ground(x,z){
 if(x>=seam)return deck(x)
 if(x<-97)return 17
 if(x<-66)return 17-13.4*smooth(-97,-66,x)
 if(x<=-59)return 3.6+1.85*((x+66)/7)**2
 if(x<-45)return -12
 if(x<-23)return 1.10+4.18*((x+23)/22)**2
 if(x<=-16)return 1.10+1.58*((x+23)/7)**2
 if(x< -5.748)return -12
 if(z< -1.2 && x>=lip-.035 && x<=lip+3.07)return .025-.6*(x-lip+.035)/3.105
 if(x>=lip)return -.15*min(4,1+Math.floor((x-lip)/.40))
 return 0
}
export function grade(x,z){
 if(x>=lip-.035 && x<=lip+3.07 && z< -1.2)return -.19324
 if(x>=-5.748&&x<seam)return 0
 const a=ground(x-.025,z),b=ground(x+.025,z)
 return a<-9||b<-9?0:(b-a)/.05
}
export const trick={KeyJ:['Kickflip',300,-1,0],KeyK:['Heelflip',340,1,0],KeyL:['Pop shove-it',250,0,1],KeyI:['Varial flip',475,-1,1],KeyU:['Tre flip',620,-1,2],KeyO:['Double kickflip',670,-2,0],KeyN:['Nollie',175,0,0],KeyV:['Boneless',335,0,0],Digit4:['',140,0,0],Digit5:['',170,0,0],Digit6:['Frontflip',720,0,0],Digit7:['Backflip',740,0,0]}
export function atRamp(x){
 return x< -59&&x> -72||x< -16&&x> -27||!!approach(x)
}
// Settle switch landings before the next push. Keep the airborne
// rotation intact so intentional spins still count and animate.
export function alignStance(p){
 if(!p.on||!p.stance||p.crash)return
 const half=Math.round(p.stance/PI)
 if(half%2&&p.landing<.36){
  p.spin=p.stance-Math.sign(half)*PI*smooth(.025,.36,p.landing)
 }else p.spin=p.stance=0
}
export function ride(send){
 const held=new Set(),p={}
 let mark,lockTime,manualTime,comboTime,turn,runTime
 const park=createPark(p,held,send,award,t=>send('clear',t))
 function reset(route=0,marker=false,station=0){
   const x=marker?mark.x:starts[route],z=marker?mark.z:1.46
   if(!marker)mark={x,z}
   Object.assign(p,{x,z,y:ground(x,z),v:0,vy:0,dir:0,bank:0,phase:0,kick:0,on:true,rail:null,manual:0,brake:0,charge:0,
   jump:null,prep:null,queue:null,landing:1,crash:0,combo:0,score:0,route,done:false,stance:0,spin:0,pitch:0,travel:0,grind:0,grab:0,coast:0})
   lockTime=manualTime=comboTime=turn=runTime=0
   held.clear()
   Object.assign(p,{foot:false,queued:false,step:0,runSpeed:0,requested:null,railKey:null,latched:false,impact:0})
   Object.assign(p,{walk:false,walking:false,action:null,wall:null,slide:0,boardslide:false,skid:0,skidPaid:false,coast:0,ready:false,practice:null})
   if(route===2)park.reset(marker,station)
   else if(station){p.x=station;p.y=ground(p.x,p.z);mark={x:p.x,z:p.z}}
   send('reset')
 }
 function award(label,points){
  p.combo=comboTime>0?min(p.combo+1,8):1
  comboTime=2.3
  const n=round(points*(1+.25*(p.combo-1)));p.score+=n;send('trick',label,n)
 }
 function crash(reason){
  p.requested=p.railKey=null
  p.crash=1;p.v=0;p.combo=0;p.charge=0;p.rail=null;send('bail',reason)
 }
 function takeoff(code=null,launch=0){
  if(p.jump||p.crash||p.done)return
  p.vy=launch||3.78+min(1.18,p.charge*2.44)+max(0,grade(p.x,p.z)*p.v*.48)
  p.jump={start:p.x,age:0,code:code||p.prep?.code||p.queue,spin:0,base:0,auto:!!launch,grab:0,fromRail:!!p.rail,flipAge:0,flipLen:0}
  if(p.jump.code==='KeyV')p.vy+=.86
  if(p.jump.code==='Digit5')p.vy=max(p.vy,4.96)
  if(p.rail){p.requested=p.railKey=null;p.latched=false}
  p.boardslide=false
  p.prep=p.queue=null
  p.rail=null;p.on=false;p.charge=0;p.kick=0;p.landing=1;p.phase=0;p.manual=0;lockTime=.15
  send('pop')
 }
 function guidePop(rail,key){
  // Intersect the top of this rail on the descending part of the arc.
  const [a,b,z,h,k]=rail
  const duration=h===k?.39:.46
  const target=clamp(p.x+p.v*duration,a+.075,b-.32)
  const time=(target-p.x)/p.v
  if(time<.16||time>.55)return false
  takeoff()
  const j=p.jump
  j.target=rail;j.key=key;j.to=target;j.time=time;j.z=p.z;j.height=p.y
  j.top=railY(rail,target)
  j.arc=Math.max(.42,(j.top-p.y)*.5+.22)
  p.vy=(j.top-j.height+4*j.arc)/time
  p.requested=null
  return true
 }
 function lock(rail,key){
  land(true);if(p.crash)return
  p.rail=rail;p.boardslide=key==='KeyY';p.latched=!held.has(key)
  p.requested=p.railKey=null
  p.z=rail[2];p.y=railY(rail,p.x);p.dir=p.bank=turn=0
  p.pitch=atan((rail[4]-rail[3])/(rail[1]-rail[0]))
  p.grind=0;send('grind')
  award(p.boardslide?'Boardslide':'50–50 grind',p.boardslide?115:90)
 }
 function land(rail=false){
  let j=p.jump
  if(!j)return
  const half=round(j.spin/PI),cfg=trick[j.code]
  if(j.code && j.flipAge<j.flipLen*.72){crash('Board missed the catch');return}
  p.stance=(j.base+half*PI)%(2*PI);p.spin=p.stance
  const gap=j.start< -45&&p.x>=-45||j.start< -5.75&&p.x>=-5.75
  const stairs=j.start<lip&&p.x>=lip+1.2&&p.z> -1.2
  if(j.age>.24||cfg||half||stairs||rail){
   const title=[gap?'Transfer':stairs?'Four stair':'',half?abs(half)*180+'°':'',cfg?.[0]||(!gap&&!j.auto&&!half?'Ollie':''),j.grab?'Indy grab':''].filter(Boolean).join(' ')
   award(title||'Air',(cfg?.[1]||100)+abs(half)*180+(gap?430:stairs?240:0)+(j.grab?240:0)+(rail||j.fromRail?160:0))
  }
  p.impact=clamp((-p.vy+grade(p.x,p.z)*p.v)/7.4,.15,1)
  p.on=true;p.jump=null;p.vy=0;p.grab=0;p.landing=0;send('land')
 }
 function press(k){
  if(held.has(k))return
  if(k==='KeyR'){reset(p.route,true);return}
  if(k==='KeyT'){reset(p.route);return}
  if(p.crash||p.done)return
  held.add(k)
  if(p.walking){park.press(k);return}
  if(k==='Digit0'){
   if(!p.on||p.rail||p.prep||p.x< -5.7){send('hint','Step off on the plaza');return}
   p.foot=!p.foot;p.v=min(p.v,5.5)
   p.phase=p.kick=p.charge=p.spin=p.pitch=p.stance=p.manual=p.brake=p.slide=p.bank=p.skid=turn=0
   p.runSpeed=clamp(p.v/4.3);p.practice=null
   send('hint',p.foot?'On foot · Space to jump':'Back on board')
   return
  }
  if(p.foot){
   if(k==='Space'&&p.on){p.action={id:0,t:0,age:0};p.vy=4.45;p.on=false;send('pop')}
   return
  }
  if(k==='KeyP'){
   if(p.on&&!p.rail&&p.v>=3&&p.x>=2&&p.x<=12&&p.z<2.64){
    p.wall={from:p.x,z:p.z,len:min(9.2,14.4-p.x),t:0}
    p.on=false;p.kick=0;p.charge=0;p.prep=null;p.manual=0;send('pop')
   }else send('hint','Wallride · approach the teal wall at speed')
   return
  }
  if(p.wall)return
  if((k==='KeyG'||k==='KeyY')&&!p.rail){
   const rail=nextRail(p)
   if(rail){
    p.requested=rail;p.railKey=k
    if(p.jump?.target===rail)p.jump.key=k
   }
   return
  }
  if(k==='KeyX'&&p.practice?.code==='KeyX'&&p.on&&!p.prep)p.prep={age:0,code:null,len:.105}
  if(k==='KeyF'&&p.on&&!p.rail&&!approach(p.x)&&abs(grade(p.x,p.z))<.1&&p.x> -6&&abs(p.x-lip)>2){mark={x:p.x,z:p.z};send('hint','Retry point saved')}
  if(k==='Space'&&p.on&&!p.prep){p.charge=.001;p.requested=p.railKey=null}
  if((k==='Digit6'||k==='Digit7')&&!(p.on&&p.v>6&&atRamp(p.x))){
    send('hint','6 / 7 · Queue on a ramp');return
  }
  if(trick[k]){
   if(p.on){
    if(p.v>6&&atRamp(p.x)){
     p.queue=p.queue==='KeyJ'&&k==='KeyJ'?'KeyO':k
     send('hint',(trick[p.queue][0]||(p.queue==='Digit4'?'180°':'360°'))+' at the lip')
    }
    else if(p.prep?.code==='KeyJ'&&k==='KeyJ')p.prep.code='KeyO'
    else if(!p.prep)p.prep={age:0,code:k,len:k==='KeyV'?.32:p.charge>.18?.065:.135}
   }
   else if(p.jump&&!p.jump.code&&p.jump.age<.32){p.jump.code=k;p.jump.flipAge=0}
   else if(k==='KeyJ'&&p.jump?.code===k&&p.jump.flipAge<.17)p.jump.code='KeyO'
  }
  if(k==='KeyW')p.coast=.27
 }
 function release(k){
  held.delete(k)
  if(k==='Space'&&p.on&&p.charge>0&&!p.prep){
   if(p.v>6&&(p.x> -69&&p.x< -59||p.x> -25&&p.x< -16||approach(p.x))){p.charge=0;return}
   p.prep={age:0,code:null,len:p.charge>.14?.055:.103}
  }
 }
 function blur(){held.clear();p.charge=p.coast=0}
 const down=k=>held.has(k)
 function step(dt){
  if(p.done)return
  if(p.walking){park.step(dt);return}
  if(p.crash){p.crash-=dt;if(p.crash<=0)reset(p.route,true);return}
  lockTime-=dt;p.coast-=dt;p.landing+=dt;alignStance(p);runTime+=dt
  // An automatic retry point only advances on a safe, flat section.
  for(const gate of gates){
   if(p.x>=gate&&p.x<gate+4&&p.on&&!p.rail&&mark.x<gate){
    mark={x:gate,z:1.46}
    send('hint','Checkpoint · '+(end-gate)+' m left')
   }
  }
  if(p.foot){
   comboTime-=dt
   if(comboTime<=0)p.combo=0
   if(p.on)p.v=mix(p.v,down('KeyW')&&!down('KeyS')?5.5:0,1-exp(-8*dt))
   if(p.v<.05)p.v=0
   p.dir=mix(p.dir,(+down('KeyD')- +down('KeyA'))*.64,1-exp(-9*dt))
   const dx=cos(p.dir)*p.v*dt
   const stride=Math.floor(p.step/PI)
   p.x+=dx;p.travel+=dx;p.step+=p.v*dt*PI/1.6
   if(p.on&&Math.floor(p.step/PI)>stride)send('step')
   p.runSpeed=mix(p.runSpeed,clamp(p.v/4.3),1-exp(-10*dt))
   p.z=bounds(p,p.z+sin(p.dir)*p.v*dt)
   const y=ground(p.x,p.z)
   for(const [a,b,z,h,k] of rails){
    if(p.x>a-.15&&p.x<b+.15&&abs(p.z-z)<.25&&p.y<mix(h,k,clamp((p.x-a)/(b-a))))p.z=z+(p.z>=z?.25:-.25)
   }
   if(p.action){
    p.vy-=14.2*dt;p.y+=p.vy*dt;p.action.age+=dt;p.action.t=clamp(p.action.age/.63)
    if(p.y<=y&&p.vy<0){p.action=null;p.on=true;p.landing=0;p.vy=0;send('land')}
   }
   if(p.on)p.y=y
   if(p.x>=end&&p.on){p.done=true;p.v=0;send('clear',runTime)}
   return
  }
  if(p.requested&&(down('KeyS')||p.x>p.requested[1]-.4||abs(p.z-p.requested[2])>(p.requested[0]<21&&abs(p.requested[2])>3?3.64:1.82)))p.requested=p.railKey=null
  if(p.on&&!p.rail&&!p.prep&&!p.charge&&!p.wall&&p.v>1.75){
    const key=p.railKey||(down('KeyY')?'KeyY':down('KeyG')?'KeyG':null)
    const r=p.requested||nextRail(p,key?1.65:.31)
    if(r&&(key||p.x<r[0]&&!down('KeyA')&&!down('KeyD')&&!down('KeyS'))&&r[0]-p.x<=p.v*(r[3]===r[4]?.39:.46)){
      guidePop(r,key||'KeyG')
    }
  }
  if(p.wall){
   const a=p.wall,u=a.t=clamp(a.t+dt*max(4.8,p.v)/a.len)
   const side=smooth(0,.32,u)*smooth(1,.68,u)
   p.x=a.from+a.len*u;p.z=mix(a.z,-.96,side);p.y=1.28*sin(PI*u)**.72
   p.dir=0;p.bank=0;p.pitch=0;p.travel+=dt*p.v
   if(u>=1){p.wall=null;p.on=true;p.landing=0;p.impact=.63;award('Wallride',450);p.y=0;send('land')}
   return
  }
  p.slide=mix(p.slide,p.boardslide?1:p.jump?.key==='KeyY'?smooth(.28,.8,p.jump.age/p.jump.time):0,1-exp(-dt*24))
  if(p.charge&&!p.prep)p.charge+=dt
  if(p.prep){
    p.prep.age+=dt
    if(p.prep.age>=p.prep.len)takeoff(p.prep.code)
  }
  const boost=down('BoostLeft')||down('BoostRight')
  const fast=(boost||down('KeyX')&&p.x>=0)&&!p.charge&&!p.prep&&!p.rail,accel=down('KeyW')||p.coast>0||fast,stop=down('KeyS'),nose=down('ShiftLeft')?1:down('KeyZ')?-1:0,steer=Number(down('KeyD'))-Number(down('KeyA'))
  const ease=(a,b,k)=>mix(a,b,1-exp(-dt*k))
  if(!p.jump&&!p.rail&&abs(p.manual)<.1)comboTime-=dt
  if(comboTime<=0)p.combo=0
  const g=grade(p.x,p.z)
  p.brake=ease(p.brake,stop&&p.on&&!p.rail&&p.v>1?1:0,11)
  if(stop&&p.on&&p.v>2.25&&!p.rail){
    p.skid+=p.v*dt
    if(p.skid>.86&&!p.skidPaid){p.skidPaid=true;award('Powerslide',120);send('grind')}
  }else if(!stop){p.skid=0;p.skidPaid=false}
  if(p.on){
   p.v=clamp(p.v+dt*((stop?-13.5:fast&&p.v<18?9.8-.33*p.v:accel&&p.v<10?5.99-.35*p.v:-.32-p.v*.047)-11.1*g),0,21)
   if(p.v<.075&&!accel)p.v=0
   if(p.rail)p.v=max(0,p.v-.56*dt)
  }
  // Turn in with the shoulders before the wheels respond. At speed a
  // deep carve loses a little momentum, especially during a reversal.
  turn=ease(turn,steer,p.on?14:4)
  const grip=1-.23*smooth(10,21,p.v)
  p.dir=ease(p.dir,p.rail?0:turn*(p.on?.54*grip:.24),p.on?8.1:1.6)
  p.bank=ease(p.bank,p.rail?0:turn*min(1,p.v*.21),11)
  if(p.on&&!p.rail)p.v*=exp(-dt*p.bank*p.bank*.067)
  p.manual=ease(p.manual,p.on&&!p.rail&&!stop&&p.v>1?nose:0,14)
  if(abs(p.manual)>.78){manualTime+=dt;if(manualTime>.68){award(p.manual>0?'Nose manual':'Manual',round(38+p.v*6));manualTime=0}}else manualTime=0
  if(p.on&&!p.rail&&g>-.17&&!stop&&!nose&&!p.charge&&!p.prep&&p.landing>.37&&
    (p.kick||accel&&p.v<(fast?14:8.85)&&abs(p.bank)<.48)){
   p.phase+=dt*(.85+.113*p.v);p.kick=1
   if(p.phase>=1){p.phase=0;p.kick=0;send('push')}
  }else{p.kick=0;p.phase=0}
  let old=p.x
  p.x+=cos(p.dir)*p.v*dt/Math.hypot(1,p.on?g:0)
  p.z=bounds(p,p.z+sin(p.dir)*p.v*dt)
  if(p.x>4.3&&p.x<13.66)p.z=max(-.58,p.z)
  p.travel+=p.x-old
  if(p.rail){
    const [a,b,z,h,k]=p.rail
    p.z=z;p.y=mix(h,k,clamp((p.x-a)/(b-a)));p.pitch=atan((k-h)/(b-a))
    p.grind+=dt*p.v
    if(p.grind>=1.15){award(p.boardslide?'Boardslide':'50–50 grind',p.boardslide?115:90);p.grind-=1.15}
    if((!p.latched&&!down(p.boardslide?'KeyY':'KeyG'))||p.x>=b||p.v<.5)takeoff(null,1.35)
    return
  }
  const h=ground(p.x,p.z)
  if(p.on && !p.rail){
    for(const [a,b,z] of rails){
      if(p.x<a-.21||p.x>b+.21||abs(p.z-z)>.205)continue
      if(old<a-.21 && p.v>3){crash('G to grind · Y to slide');return}
      p.z=z+(p.z>=z?.215:-.215)
    }
  }
  if(p.on){
   if(old>=seam&&kickers.some(([,lip])=>old<=lip&&p.x>lip)){
    if(p.v>3.5)takeoff(null,max(5.8,p.v*.49))
    else p.queue=null
   }else if((old<=-59&&p.x> -59)||(old<=-16&&p.x> -16)){
    takeoff(null,max(1.2,p.v*(old<-50?.407:.365)))
   }else if(old<lip&&p.x>=lip&&p.z> -1.2){
    p.v*=.63;p.landing=0;p.impact=.76;p.combo=0;send('hint','Pop before the steps')
   }else if(h-p.y>.18){crash('Missed the bank');return}
   if(p.on){p.y=h;p.pitch=ease(p.pitch,atan(grade(p.x,p.z)),22)}
  }
  if(p.jump){
   const j=p.jump;j.age+=dt;j.flipAge+=dt
   if(j.target){
     const u=clamp(j.age/j.time)
     p.x=mix(j.start,j.to,u)
     p.z=mix(j.z,j.target[2],smooth(0,.91,u))
     p.y=mix(j.height,j.top,u)+4*j.arc*u*(1-u)
     p.vy=(j.top-j.height+4*j.arc*(1-2*u))/j.time
     p.dir*=exp(-13*dt);p.bank*=exp(-11*dt)
   }else{p.vy-=14.2*dt;p.y+=p.vy*dt}
   let landH=h
   if(h< -9)landH=p.x< -30?ground(-45,p.z):0
   const left=j.target?max(0,j.time-j.age):max(0,(p.vy+Math.sqrt(max(0,p.vy*p.vy+28.4*(p.y-landH))))/14.2)
   j.total=j.age+left
   if(!j.flipLen&&j.code)j.flipLen=clamp(left*.94,.28,.68)
   const spin=Number(down('KeyQ'))-Number(down('KeyE'))
   if(j.code==='Digit4'||j.code==='Digit5')j.spin=(j.code==='Digit4'?PI:PI*2)*smooth(.02,.94,j.age/j.total)
   else if(left>.145&&spin)j.spin+=spin*dt*(down('ShiftLeft')?12.2:8.5)
   else j.spin=mix(j.spin,round(j.spin/PI)*PI,min(1,dt/max(dt,min(.13,left))))
   p.spin=j.base+j.spin
   p.grab=ease(p.grab,down('KeyX')&&left>.1?1:0,12)
   if(p.grab>.52)j.grab=1
   p.pitch=ease(p.pitch,clamp(p.vy*.024,-.28,.23),8)
   if(p.y< -1.48){crash('Missed the transfer');return}
   if(j.target){
    if(j.age>=j.time)lock(j.target,j.key)
    return
   }
   if(!j.fromRail&&lockTime<=0&&p.v>1.5&&p.vy<.5){
    for(const rail of rails){
     const [a,b,z,y,k]=rail,ry=mix(y,k,(p.x-a)/(b-a))
     const key=(p.requested===rail?p.railKey:null)||(down('KeyY')?'KeyY':down('KeyG')?'KeyG':null)
     if(p.x<a||p.x>b-.2||abs(p.z-z)>(key?1.05:.24)||p.y>ry+.09||p.y<ry-.25)continue
     lock(rail,key||'KeyG');return
    }
   }
   if(p.y<=h&&p.vy<=0){
     if(h-p.y>.45){crash('Short landing');return}
     p.y=h;land();p.pitch=atan(grade(p.x,p.z))
   }
  }
  if(p.x>=end&&p.on){p.done=true;p.v=0;send('clear',runTime)}
 }
 reset(0);return {p,step,press,release,reset,blur,held}
}
