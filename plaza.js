import {upcoming,crossover,traverse,hurdles} from './crossover.js'
import {alignStance,ride,trick,clamp,smooth,mix} from './ride.js'
const {abs,sin,cos,exp,atan,hypot,min,max,round,PI}=Math
// Local horizontal coordinates are forward and sideways along each feature.
export const south=-366
// Seconds on the ground after a slam, length of a stumble, and the speed
// (m/s) above which hitting a barrier is a slam.
export const GET_UP=2.2,STUMBLE=.9,SLAM_SPEED=13
// Rush mode: this many clean linked tricks start it, and it lasts this long.
export const RUSH_LINKS=8,RUSH_TIME=10
export const banks=[
 // centre, angle, half length, half width, transition length, height, type
 [-65,1,0,27,7.3,17,15.4,3],[-30,1,0,7,5,6,2.85,4],[23,1,0,7,5,5,2.05,4],
 [48,1,0,7,4.5,5,1.35,0],[-18,-22,.14,15,10,5,-3.35,1],
 [23,-23,-.19,13,9,5,-2.95,1],[-38,22,0,12,9,5.8,2.36,2],
 [-3,22,.32,7,6,6,1.85,1],[27,23,0,13,8,6,2.18,2],
 [54,-21,PI/2,9,6,6,2.5,0],[-54,-17,PI/2,9,6,6,1.77,0],
 [54,23,PI/2,7,5,5,1.4,0],
 [-42,-84,0,16,13,7,-4.4,1],[39,-84,0,17,12,7,-4.15,1],
 [0,-84,0,12,9,9,3.55,4],[-42,-126,0,11,7,7,2.7,4],
 [35,-126,0,12,7,8,3.1,4],[0,-144,.1,24,9,6,-3.2,1],
 [-47,-145,0,10,7,7,1.97,2],[46,-145,0,10,7,7,1.97,2],
 // Freight yard, viaduct and the breakwater.
 [-43,-181,0,10,7,7,1.8,2],[42,-181,0,11,7,7,2.25,2],
 [-26,-216,-.17,16,12,7,-3.55,1],[22,-216,.2,16,12,7,-3.86,1],
 [-47,-241,0,13,8,9,3.55,4],[0,-241,0,11,9,8,2.6,4],[45,-241,0,12,8,8,2.75,4],
 [-65,-276,0,27,9,19,12,3],[-28,-276,0,9,7,8,3.35,4],[33,-276,0,11,7,9,4,4],
 [-43,-299,.25,9,8,6,2.6,1],[38,-300,-.23,13,7,6,2.45,2],
 [-32,-332,0,20,14,9,-5.2,1],[29,-332,0,22,15,9,-4.55,1],
 [0,-330,PI/2,16,5,6,2.7,0]
].map(([x,z,a,l,w,r,h,kind])=>({x,z,a,l,w,r,h,kind,c:cos(a),s:sin(a)}))
export const pods=[[-56,-168],[54,-168],[-25,-191],[22,-191],[-54,-214],[55,-214],[-18,-254],[23,-255],[-42,-289],[44,-289],[-52,-314],[54,-314],[-48,-352],[48,-352],[-19,-74],[18,-74],[-18,-97],[19,-97],[-32,-115],[33,-115],[-29,-139],[29,-139],[-42,-10],[-42,10],[-19,10],[-19,-8],[2,-10],[3,11],[22,10],[24,-10],[43,-10],[43,10],[59,3],[-20,27],[10,26],[43,30]]
export const bars=[
 [1,1,11,1], [-18,3.6,-9,3.6],[-35,-7,-27,-7],[-25,17,-25,25],
 [-10,8,0,8],[2,-7,12,-7],[11,18,11,28],[43,17,43,24],
 [-46,-34,-37,-34],[36,-35,47,-35],[-17,34,-5,34],[17,34,30,34],
 [-49,-60,-41,-60],[-15,-60,-5,-60],[18,-60,27,-60],[48,-60,57,-60],
 [-45,-109,-32,-109],[-6,-109,9,-109],[36,-109,50,-109],[-15,-126,11,-126],
 [-50,-161,-36,-161],[-14,-161,3,-161],[25,-161,42,-161],
 [-21,-181,-7,-181],[6,-181,21,-181],
 [-52,-199,-41,-199],[-20,-199,-9,-199],[15,-199,28,-199],[46,-199,56,-199],
 [-4,-223,-4,-209],[8,-224,8,-211],
 [-40,-260,-21,-260],[-4,-260,13,-260],[30,-260,47,-260],
 [3,-276,16,-276],[-23,-300,-9,-300],[8,-300,21,-300],
 [-41,-358,-23,-358],[-9,-358,9,-358],[25,-358,42,-358]
].map(([x,z,X,Z])=>{const l=hypot(X-x,Z-z);return {x,z,X,Z,l,c:(X-x)/l,s:(Z-z)/l,y:.49}})
export function feature(b,x,z){
 const u=abs(x*b.c+z*b.s),v=abs(z*b.c-x*b.s)
 if(u>=b.l||v>=b.w)return 0
 if(b.kind===1){
   const q=hypot(u/b.l,v/b.w)
   if(q>=1)return 0
   return b.h*(b.h<0?1-q**4.7:.5+.5*cos(q*PI))
 }
 if(b.kind===3)return b.h*smooth(b.l,b.l-b.r,u)*smooth(0,3.8,b.w-v)
 const t=clamp((b.l-u)/b.r)
 return b.h*(b.kind===4?t*t:b.kind===2?smooth(0,1,t):t)*smooth(0,min(2.5,b.w*.56),b.w-v)
}
export function terrain(x,z){
 for(const b of banks){
   const dx=x-b.x,dz=z-b.z
   if(abs(dx)>b.l+b.w||abs(dz)>b.w+b.l)continue
   const h=feature(b,dx,dz);if(h)return h
 }
 return 0
}
export function nearest(p,reach=6){
 if(!p.free||p.foot||p.rail)return null
 let best=null
 for(const r of bars){
   const dx=p.x-r.x,dz=p.z-r.z
   const dir=cos(p.dir)*r.c+sin(p.dir)*r.s
   if(abs(dir)<.76)continue
   const sign=dir<0?-1:1
   const along=dx*r.c+dz*r.s,t=sign>0?along:r.l-along
   const lateral=dz*r.c-dx*r.s
   const d=max(0,-t)
   if(t>r.l-1.1||d>reach||abs(lateral)>1.6||abs(lateral+(sin(p.dir)*r.c-cos(p.dir)*r.s)*d)>1.3)continue
   if(!best||d<best.d)best={r,d,along,sign,lateral}
 }
 return best
}
export const spots=[
 ['Rooftop',-62,1,0],['Blue bowl',-42,-22,0],['Coral bowl',43,-23,PI],
 ['Rail garden',-10,1,0],['Wave park',-59,22,0],['Seawall',58,-35,PI],['Switch run',-61,-60,0],['Twin bowls',-62,-84,0],['Jetty',-61,-126,0],
 ['Freight yard',-61,-161,0],['Dock banks',61,-181,PI],['Night market',-61,-199,0],
 ['Underpass',58,-216,PI],['Triple rise',-62,-241,0],['Viaduct',56,-260,PI],
 ['Sky launch',-62,-276,0],['Fish market',-59,-300,0],['Lagoon',-61,-332,0],
 ['Breakwater',57,-358,PI]
]
export const kicker=p=>p.free&&p.on&&!p.foot&&!p.rail&&p.v>5&&p.x> -57&&p.x<(p.z< -200?-29:-31.05)&&min(abs(p.z-1),abs(p.z+276))<3.5&&cos(p.dir)>.72
export function session(send){
 const game=ride(send),p=game.p,held=game.held
 let assist=true,spawn,timer,manual,turn,retry,previous
 const down=k=>held.has(k)
 function reset(i=3,marker=false,spot=0){
   p.free=false;p.rim=null;p.fall=p.sequence=p.stumble=p.safe=p.comboTime=0;p.hit=null;p.rush=p.meter=0;p.lastTrick='';p.vault=null;p.fast=p.boost=p.tilt=p.slope=p.pumping=0
   if(i!==3)return game.reset(i,marker,spot)
   game.reset(0)
   if(!marker||!spawn){const [,x,z,dir]=spots[spot]||spots[0];spawn={x,z,dir,spot}}
   Object.assign(p,spawn,{route:3,free:true,slope:0,tilt:0,assist,fast:0,vault:null,onLedge:false,boost:0,cleared:0,flags:0,zone:'Plaza',pumping:0,floor:terrain(spawn.x,spawn.z)})
   p.y=p.floor;p.impact=.5;p.arcTurn=0
   timer=manual=turn=retry=0;previous=null
 }
 function award(name,pts){
   p.combo=timer>0?min(p.combo+1,8):1;timer=p.comboTime=3.2
   const n=round(pts*(1+.25*(p.combo-1)))*(p.rush?2:1)
   p.score+=n;send('trick',name,n)
   // Holding one grind scores repeatedly but only counts once toward Rush.
   const repeat=name===p.lastTrick&&p.combo>1
   p.lastTrick=name
   if(p.rush||repeat)return
   p.meter=p.combo>1?p.meter+1:1
   if(p.meter>=RUSH_LINKS){p.meter=0;p.rush=RUSH_TIME;send('rush','RUSH MODE')}
 }
 function press(k){
   if(p.fall)return
   if(!p.free)return game.press(k)
   if(down(k))return
   if(p.vault){
     if(['KeyW','KeyX','BoostLeft','BoostRight','KeyA','KeyD','KeyS'].includes(k))held.add(k)
     return
   }
   if(crossover(p,k,send)){held.add(k);return}
   if(k==='Digit0'&&p.on&&!p.rail&&!p.prep){
     p.foot=!p.foot;p.v=min(p.v,5.4)
     p.manual=p.brake=p.charge=p.spin=p.stance=p.slide=p.kick=p.phase=0
     p.requested=null;send('hint',p.foot?'On foot':'Back on board');return
   }
   if(k==='KeyF'&&p.on&&!p.rail&&!p.onLedge){
    spawn={x:p.x,z:p.z,dir:p.dir,spot:p.spot};send('hint','Spot saved · R to return');return
   }
   held.add(k)
   if(p.foot){
    if(k==='Space'&&p.on){p.action={id:0,t:0,age:0};p.vy=4.7;p.on=false;send('pop')}
    return
   }
   if(k==='KeyG'||k==='KeyY'){
    if(!p.rail){p.railKey=k;p.requested=nearest(p,8)?.r||null;retry=1.2}
    return
   }
   if(k==='KeyP'){send('hint','Wallride · 1 for Aïn Diab');return}
   if(k==='Space'&&p.on&&!p.prep)p.charge=.001
   // Climbing a bowl consumes the jump's clearance. Pump to the lip
   // before starting a rotation, even with Fast held.
   if(p.on&&!p.rail&&p.floor<0&&p.slope>.01&&trick[k]){
    p.rim={code:k,age:0};return
   }
   if(kicker(p)&&trick[k]){
    p.queue=k;send('hint',(trick[k][0]||(k==='Digit4'?'180°':'360°'))+' at the lip');return
   }
   if((k==='Digit6'||k==='Digit7')&&p.jump&&p.jump.total-p.jump.age>.87&&!p.jump.code){
    p.jump.code=k;p.jump.flipAge=0;return
   }
   if((k==='Digit6'||k==='Digit7')&&!(p.on&&p.v>5&&(p.slope>.1||p.floor>.45)&&!p.rail)){
    send('hint','6 / 7 · Build speed on a bank');return
   }
   if(trick[k]){
    if(p.on&&!p.prep)p.prep={age:0,len:k==='KeyV'?.31:k==='Digit6'||k==='Digit7'?.08:.13,code:k}
    else if(p.jump&&!p.jump.code&&p.jump.age<.31){p.jump.code=k;p.jump.flipAge=0}
    else if(k==='KeyJ'&&p.prep?.code===k)p.prep.code='KeyO'
   }
 }
 function release(k){
   if(!p.free)return game.release(k)
   held.delete(k)
   if(k==='Space'&&p.on&&p.charge&&!p.prep)p.prep={age:0,len:.092,code:null}
 }
 function launch(v,code=null,target=null){
   if(p.rail)previous=p.rail
   p.jump={allowGrab:!down("KeyX"),age:0,flipAge:0,flipLen:0,spin:0,base:0,code,fromRail:!!p.rail,grab:0,target,key:p.railKey,x:p.x,z:p.z,y:p.y}
   p.rim=null;p.vy=min(13.9,p.rush&&!target?v*1.2:v);p.rail=null;p.queue=null;p.on=false;p.prep=null;p.kick=p.phase=p.manual=p.charge=0;p.boardslide=false;send('pop')
 }
 function endRush(){if(p.rush){p.rush=0;send('rush-end')}}
 // A small mistake costs speed and the combo. Amine keeps riding.
 function stumble(){
   p.combo=timer=p.comboTime=p.meter=0;endRush();p.stumble=STUMBLE;p.safe=1.5;p.v*=.6;send('stumble','Stumble')
 }
 function wipeout(hit=null){
   p.hit=hit;p.stumble=0;timer=p.comboTime=p.meter=0;endRush()
   p.fall=.001;p.crash=1;p.combo=0;p.v=p.vy=p.pitch=p.bank=p.manual=p.slide=p.brake=p.grab=p.kick=p.charge=0
   p.jump=p.prep=p.rail=p.queue=null;p.on=true;p.y=p.floor;held.clear()
   send('bail','Wipeout')
 }
 function finishAir(){
   let j=p.jump
   const turns=round(j.spin/PI),cfg=trick[j.code]
   p.stance=j.base+turns*PI;p.spin=p.stance
   if(!p.foot&&!j.target&&(j.age>.22||cfg||turns||j.grab)){
    // How far the board got round: caught, nearly caught or missed.
    const done=cfg&&j.flipLen?j.flipAge/j.flipLen:1
    if(done>.67)award([turns?abs(turns)*180+'°':'',cfg?.[0]||(!turns&&!j.grab?(j.age>.73?'Big air':'Ollie'):''),j.grab?'Indy grab':''].filter(Boolean).join(' '),(cfg?.[1]||100)+abs(turns)*180+(j.grab?240:0)+(j.fromRail?160:0)+round(max(0,j.age-.6)*250))
    else if(done>.4||p.safe>0)stumble()
    else{wipeout();return}
   }
   p.impact=clamp(-p.vy/7.4,.15,1);p.jump=null;p.on=true;p.landing=p.vy=p.grab=0;send('land')
 }
 function step(dt){
   if(!p.free)return game.step(dt)
   if(p.fall){
    p.fall+=dt;p.crash=max(.001,1-p.fall)
    if(p.fall>=GET_UP){
      // Get up where he fell, stepping back from a barrier.
      if(p.hit)p.x=clamp(p.hit.x+p.hit.side*4.5,-64,64)
      p.y=p.floor=terrain(p.x,p.z);p.hit=null
      p.fall=p.crash=p.landing=0;p.safe=2;send('recover')
    }
    return
   }
   const ease=(a,b,k)=>mix(a,b,1-exp(-dt*k))
   p.boost=max(0,p.boost-dt)
   p.stumble=max(0,p.stumble-dt);p.safe=max(0,p.safe-dt)
   if(p.rush){
     p.boost=max(p.boost,.1)
     if((p.rush-=dt)<=0){p.rush=0;send('rush-end')}
   }
   const sprint=(down('KeyX')||down('BoostLeft')||down('BoostRight'))&&!down('KeyS')&&!p.foot
   p.fast=ease(p.fast,sprint?1:0,6)
   if(p.assist&&!p.vault&&p.v>2&&!down('KeyS')&&!down('KeyA')&&!down('KeyD')){
    const h=upcoming(p)
    if(h&&h.d<max(4.6,p.v*.62))crossover(p,'KeyE',send,true)
   }
   if(p.vault){traverse(p,dt,send,award);return}
   if(p.queue&&!kicker(p))p.queue=null
   const accel=down('KeyW')||sprint,brake=down('KeyS'),steer=+down('KeyD')-+down('KeyA')
   const nose=down('KeyZ')?-1:down('ShiftLeft')?1:0
   timer-=dt;p.comboTime=max(0,timer);retry-=dt;p.landing+=dt;alignStance(p)
   if(timer<=0){p.combo=0;p.meter=0}
   if(retry<=0||brake)p.requested=null
   if(p.charge&&!p.prep)p.charge+=dt
   if(p.prep&&(p.prep.age+=dt)>=p.prep.len){
    const k=p.prep.code
    launch(k==='Digit6'||k==='Digit7'?6.48:max(k==='KeyV'||k==='Digit5'?5:3.96,3.96+min(1.6,p.charge*3))+max(0,p.slope*p.v*.72),k)
   }
   p.slide=ease(p.slide,p.boardslide?1:p.jump?.target&&p.jump.key==='KeyY'?smooth(.12,.38,p.jump.age):0,21)
   if(p.rail){
    const r=p.rail
    const dx=p.v*dt*p.sign
    p.travel+=abs(dx);p.grind+=abs(dx);p.v=clamp(p.v+dt*(brake?-13:sprint&&p.v<19?3.2:-.62),0,27)
    p.along+=dx;p.x=r.x+p.along*r.c;p.z=r.z+p.along*r.s
    if(p.grind>1.45){p.grind-=1.45;award(p.boardslide?'Boardslide':'50–50 grind',95)}
    if(p.along<=0||p.along>=r.l||p.v<.9)launch(1.65)
    return
   }
   if(!p.foot&&p.on&&!p.charge&&!p.prep&&!brake&&p.v>1.8){
    const entry=nearest(p,p.v*.39)
    if(!entry)previous=null
    if(entry&&(p.requested===entry.r||down('KeyG')||down('KeyY')||entry.r!==previous&&abs(entry.lateral)<.29&&!steer)){
     p.railKey=down('KeyY')?'KeyY':down('KeyG')?'KeyG':p.requested?p.railKey:'KeyG'
     const {r,sign,along}=entry
     const t=clamp(along+sign*p.v*.4,.08,r.l-.08)
     launch(6,null,{r,sign,t});p.requested=null
    }
   }
   turn=ease(turn,steer,p.on?11:5)
   const guided=!!p.jump?.target
   if(!guided){
    // Carve along the outer promenade before the curb. Steering still
    // chooses which way to turn when approaching the edge head-on.
    const hx=cos(p.dir),hz=sin(p.dir)
    let correction=0
    if(p.on&&p.v>.1){
     const edgeX=abs(hx)<1e-6?Infinity:(Math.sign(hx)*64-p.x)/hx
     const edgeZ=abs(hz)<1e-6?Infinity:((hz<0?south:38)-p.z)/hz
     const acrossX=edgeX<edgeZ,dist=min(edgeX,edgeZ)
     if(dist<max(2.6,p.v*.86)){
      const tangent=acrossX?Math.sign(hx)*hz:-Math.sign(hz)*hx
      const sign=p.arcTurn||Math.sign(steer)||Math.sign(abs(tangent)<.03?1:tangent)
      correction=sign*2.34
      p.arcTurn=sign
     }else p.arcTurn=0
    }
    p.dir+=dt*(correction||turn*(p.foot?3.5:p.on?(brake?2.67:2.1-.067*min(12,p.v)):.58))
   }
   p.bank=ease(p.bank,!guided?(p.arcTurn||turn)*min(1,p.v/4):0,9)
   const c=cos(p.dir),s=sin(p.dir)
   const slope=(terrain(p.x+.15*c,p.z+.15*s)-terrain(p.x-.15*c,p.z-.15*s))/.3
   const across=(terrain(p.x-.15*s,p.z+.15*c)-terrain(p.x+.15*s,p.z-.15*c))/.3
   p.slope=slope
   if(p.rim&&(!p.on||p.foot||brake||slope<-.04||(p.rim.age+=dt)>1.6))p.rim=null
   const drive=!p.foot&&p.on&&(p.rim||sprint)&&abs(slope)>.13
   p.pumping=ease(p.pumping,drive?1:0,10)
   if(p.foot){
    p.v=ease(p.v,accel&&!brake?7.5:0,7)
    p.runSpeed=ease(p.runSpeed,clamp(p.v/4.5),10)
   }else if(p.on){
    const thrust=brake?-13:accel?max(0,(p.boost?(sprint?17:14.5):sprint?12.5:p.x< -30&&min(abs(p.z-1),abs(p.z+276))<5?6.3:8.4)-.48*p.v)+max(0,slope-.35)*9:0
    p.v=clamp(p.v+dt*(thrust-.4-.052*p.v-13.7*slope/hypot(1,slope)+p.pumping*4*abs(slope)-(brake?0:1.1*turn*turn)),0,27)
    p.brake=ease(p.brake,brake&&p.v>1?1:0,11)
    if(brake&&p.v>2.3){
     p.skid+=p.v*dt
     if(p.skid>.9&&!p.skidPaid){award('Powerslide',120);p.skidPaid=true;send('grind')}
    }else if(!brake){p.skid=0;p.skidPaid=false}
    p.manual=ease(p.manual,p.v>1&&!brake?nose:0,12)
    if(abs(p.manual)>.75){manual+=dt;if(manual>.75){award(nose>0?'Nose manual':'Manual',100);manual=0}}else manual=0
    if((p.kick||accel&&p.v<(sprint?16:9)&&abs(slope)<.16&&abs(p.bank)<.55)&&!brake&&!nose&&!p.charge&&!p.prep&&p.landing>.44){
     p.kick=1;p.phase+=dt*(.93+.047*min(p.v,12))
     if(p.phase>=1){p.phase=p.kick=0;send('push')}
    }else{p.kick=p.phase=0}
   }
   if(p.on&&p.x< -42&&p.y>1.2&&abs(p.z-1)<3.61){
     const side=Math.sign(p.z-1)
     if(abs(p.z-1)>3.18&&abs(p.z-1)<3.37&&s*side>0){
       p.dir-=Math.sign(s)*Math.sign(c||1)*dt*3.9
       p.z=1+3.18*side
     }
   }
   const oldX=p.x,oldZ=p.z
   const ds=p.v*dt/hypot(1,p.on?slope:0)
   p.x+=c*ds;p.z+=s*ds;p.travel+=ds
   if(p.foot){
    const idx=Math.floor(p.step/PI)
    p.step+=ds*PI/1.6
    if(p.on&&Math.floor(p.step/PI)>idx)send('step')
   }
   // Deflect glancing contacts along the face. Allow a square approach
   // to stop for the manual E prompt when automatic vaults are off.
   let ledge=0
   if(!guided)for(const [x,z] of hurdles){
     const dx=p.x-x,dz=p.z-z
     if(abs(dx)>=.68||abs(dz)>=2.18)continue
     if(p.y>=.95&&abs(dx)<.46){ledge=.95;continue}
     if(p.y>=.95)continue
     const face=abs(oldX-x)>=.68-1e-6||abs(oldZ-z)<2.18-1e-6&&.68-abs(dx)<2.18-abs(dz)
     const nx=face?Math.sign(oldX-x||1):0,nz=face?0:Math.sign(oldZ-z||1)
     if(face)p.x=x+nx*.68
     else p.z=z+nz*2.18
     if(!p.foot&&face&&abs(c)>.8&&abs(dz)<1.9&&p.v>7&&(!p.on||steer)&&p.assist&&p.safe<=0){
       if(p.v>SLAM_SPEED){wipeout({x,side:nx});return}
       stumble()
     }
     if(!p.assist&&face&&abs(dz)<1.95&&abs(c)>.68&&!steer){p.v=0;continue}
     const into=c*nx+s*nz
     if(into<0){
       const tangent=face?Math.sign(abs(s)>.1?s:dz||1):Math.sign(abs(c)>.1?c:dx||1)
       const angle=(face?tangent*PI/2:tangent>0?0:PI)-p.dir
       p.dir+=clamp(Math.atan2(sin(angle),cos(angle)),-7*dt,7*dt)
       p.v*=exp(4*into*dt)
     }
   }
   if(p.on&&p.y<.45&&!guided){
    for(const r of bars){
      const x=p.x-r.x,z=p.z-r.z,t=x*r.c+z*r.s,l=z*r.c-x*r.s
      if(t<-.1||t>r.l+.1||abs(l)>.185)continue
      const side=Math.sign(l-(s*r.c-c*r.s)*ds)||1
      p.x+=r.s*(l-.19*side);p.z-=r.c*(l-.19*side)
      const facing=Math.sign(c*r.c+s*r.s)||1
      const heading=Math.atan2(r.s*facing,r.c*facing)
      const angle=heading-p.dir
      p.dir+=Math.atan2(sin(angle),cos(angle))*dt*9
      p.v*=exp(-4*dt)
    }
   }
   for(const [x,z] of pods){
    const a=p.x-x,b=p.z-z,d=hypot(a,b)
    if(d>1.68)continue
    const nx=a/(d||1),nz=b/(d||1)
    p.x=x+nx*1.68;p.z=z+nz*1.68
    if(nx*c+nz*s<-.38){
     p.dir+=Math.sign(c*nz-s*nx||1)*dt*3.5;p.v*=exp(-dt*5)
    }
   }
   if(abs(p.x)>64.2||p.z>38||p.z<south){
    const x=abs(p.x)>64.2
    p.x=clamp(p.x,-64.18,64.18);p.z=clamp(p.z,south+.02,37.98)
    const angle=x?PI-p.dir:-p.dir
    p.dir+=Math.atan2(sin(angle-p.dir),cos(angle-p.dir))
    p.v*=.57
   }
   // Reject a landing through a steep ramp side rather than snapping
   // the rider upwards onto a roof several metres above the board.
   if(!p.on&&!guided&&terrain(p.x,p.z)>p.y+.22){
      p.x=oldX;p.z=oldZ
      p.v*=exp(-8*dt)
   }
   // A cross-slope landing can meet the near-vertical shoulder of the roof.
   // Cap the uphill step along the actual displacement, including sideways
   // deflections. Measure with the same height field used by the renderer.
   if(p.on&&terrain(p.x,p.z)>p.y+.26){
     let lo=0,hi=1
     for(let i=0;i<8;i++){
       const f=(lo+hi)/2
       if(terrain(mix(oldX,p.x,f),mix(oldZ,p.z,f))>p.y+.26)hi=f
       else lo=f
     }
     p.x=mix(oldX,p.x,lo);p.z=mix(oldZ,p.z,lo)
   }
   const y=p.floor=ledge||terrain(p.x,p.z)
   if(p.on&&p.onLedge&&!ledge&&p.y-y>.4){
     if(p.foot){p.on=false;p.action={id:0,t:0,age:0};p.vy=0}
     else launch(.12)
   }
   p.onLedge=!!ledge
   p.tilt=ease(p.tilt,p.on?-atan(across):0,15)
   if(p.on){
    p.y=y;p.pitch=ease(p.pitch,atan(slope),32)
    if(p.rim&&y>=0){
     const code=p.rim.code;p.rim=null
     p.v=max(4,p.v/hypot(1,slope*.75))
     launch(clamp(p.v*slope,6.8,9.5),code)
    }else if(!p.rim&&!p.foot&&p.v>6.5&&slope>.13&&y>=0&&!p.prep&&!p.charge){
     const next=(terrain(p.x+c*.43,p.z+s*.43)-y)/.43
     if(next<slope*.56){
      const vertical=clamp(p.v*slope/hypot(1,slope),2.7,13.9)
      p.v=max(4,p.v/hypot(1,slope*.87))
      launch(vertical,p.queue)
     }
    }
   }else if(p.action){
    if(p.action.time){traverse(p,dt,send,award);return}
    p.action.age+=dt;p.action.t=clamp(p.action.age/.66);p.vy-=14.2*dt;p.y+=p.vy*dt
    if(p.y<=y&&(p.vy<0||y-p.y>.03)){p.action=null;p.y=y;p.on=true;p.landing=0;send('land')}
   }else if(p.jump){
    const j=p.jump;j.age+=dt;j.flipAge+=dt
    if(guided){
     const {r,sign,t}=j.target,u=clamp(j.age/.4)
     p.x=mix(j.x,r.x+t*r.c,u);p.z=mix(j.z,r.z+t*r.s,u)
     p.y=mix(j.y,r.y,u)+1.76*u*(1-u);j.total=.4
     const a=Math.atan2(sign*r.s,sign*r.c)-p.dir
     p.dir+=Math.atan2(sin(a),cos(a))*min(1,dt/max(.001,.4-j.age))
     p.pitch=ease(p.pitch,0,18)
     if(u>=1){
      finishAir();p.rail=r;p.sign=sign;p.along=t;p.grind=p.pitch=0;p.boardslide=j.key==='KeyY'
      award(p.boardslide?'Boardslide':'50–50 grind',130);send('grind')
     }
     return
    }
    p.vy-=14.2*dt;p.y+=p.vy*dt
    // Predict the landing on the actual path. A fixed flight duration keeps
    // the rotation smooth while passing over other banks and transitions.
    if(!j.total){
     for(let t=.04;t<=4;t+=.015){
      if(p.y+p.vy*t-7.1*t*t<=terrain(p.x+c*t*p.v,p.z+s*t*p.v)&&p.vy<14.2*t){j.total=j.age+t;break}
     }
     j.total??=max(.3,p.vy/7.1)
    }
    const left=max(0,j.total-j.age)
    if(!j.flipLen&&j.code)j.flipLen=clamp(left*.94,.28,.68)
    const spin=+down('KeyQ')-+down('KeyE')
    if(j.code==='Digit4'||j.code==='Digit5')j.spin=(j.code==='Digit4'?PI:2*PI)*smooth(0,.94,j.age/j.total)
    else if(spin&&left>.15)j.spin+=spin*dt*(down('ShiftLeft')?12:8)
    else j.spin=mix(j.spin,round(j.spin/PI)*PI,min(1,dt/max(dt,min(left,.14))))
    p.spin=j.base+j.spin
    if(!down('KeyX'))j.allowGrab=true
    p.grab=ease(p.grab,j.allowGrab&&down('KeyX')&&left>.12?1:0,12)
    if(p.grab>.55)j.grab=1
    p.pitch=ease(p.pitch,clamp(p.vy*.054,-.37,.37),8)
    if(p.y<=y&&(p.vy<0||y-p.y>.03)){p.y=y;finishAir();p.pitch=atan(slope)}
   }
 }
 return {p,reset,step,press,release,blur:game.blur,setAssist(on){p.assist=assist=on}}
}
