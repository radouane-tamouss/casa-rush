// Each station defines its approach, length, timing, obstacle and reward.
export const lane=-16,beginPier=-91,pierEnd=249
export const moves=[
 ['Precision jump','gap',1.42,2.02,.79,190],
 ['Safety roll','roll',1.35,2.12,.82,170],
 ['Kong vault','vault',1.76,1.89,.79,310],
 ['Speed vault','vault',1.63,1.82,.67,285],
 ['Dash vault','vault',1.65,1.95,.78,320],
 ['Lazy vault','vault',1.38,1.65,.82,270],
 ['Wall run','wall',2.14,2.72,1.06,400],
 ['Tic tac','wall',1.84,2.06,.86,315],
 ['Wall climb','high',1.19,1.28,1.17,350],
 ['Cat leap','high',2.73,1.23,1.46,440],
 ['Underbar','bar',1.82,1.94,.95,360],
 ['Laché','bar',2.02,2.28,1.16,465],
 ['Frontflip','flat',1.6,1.81,.88,430],
 ['Backflip','flat',1.3,1.32,.9,450],
 ['Sideflip','flat',1.61,1.67,.89,440],
 ['Wall flip','wall',1.64,1.76,1.02,525],
 ['Gainer','flat',1.9,2.07,.95,560],
 ['Cork','flat',1.86,2.17,1.01,645]
].map(([name,type,lead,out,time,pts],id)=>({name,type,lead,out,time,pts,id,x:-83+8.45*id}))
// Keep the first 18 stations in guide order. Further along the pier the
// same moves appear in combinations, each with its own approach and retry.
export const stations=moves.concat([
 // Leave the market and cross the suspension bridge.
 [74,3],[82,6],[91,0],[99,11],[108,4],[116,7],[124,9],
 // Climb the loading dock and pass underneath the gantries.
 [135,10],[143,2],[151,8],[162,15],[171,5],[179,14],
 // Clear the breakwater and follow the lighthouse to the line.
 [188,6],[197,11],[206,12],[214,1],[222,2],[230,16],[240,17]
].map(([x,id])=>({...moves[id],x})))
export const vaults={KeyJ:2,KeyK:3,KeyL:4,KeyU:5}
export const flips={Digit4:12,Digit5:13,Digit6:14,Digit7:16,Digit8:17}
const {sin,cos,PI,min,max,abs,exp}=Math
const sat=x=>min(1,max(0,x)),lerp=(a,b,t)=>a+(b-a)*t
export function smooth(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
export function curve(t,points){
 let [a,x]=points[0]
 for(let i=1;i<points.length;i++){
  let [b,y]=points[i]
  if(t<=b)return lerp(x,y,smooth(a,b,t))
  x=y;a=b
 }
 return x
}
export function height(m){return m.id===8?1.77:1.49}
export function pierLevel(x){
 for(const m of stations){
  const d=x-m.x
  if(m.type==='high'&&d>=0&&d<4.6)return height(m)*(1-sat((d-2.1)/2.5))
  if((m.id===0&&d>-.9&&d<1.32)||(m.id===9&&d> -2.18&&d<0)||(m.id===11&&d> -1.67&&d<1.80)||(m.id===6&&d> -1.66&&d<2.16))return -2
 }
 return 0
}
export function createPark(p,held,send,award,finish){
 let start,queue,clock,restore
 function checkpoint(i){
   const previous=stations[i-1]
   const x=i?stations[i].x-3.95:beginPier
   return {i,x:previous?.type==='high'?max(x,previous.x+4.65):x}
 }
 function reset(marker=false,which=0){
  if(!marker)start=checkpoint(which)
  clock=restore=0;queue=null
  Object.assign(p,{walking:true,x:start.x,y:pierLevel(start.x),z:lane,action:null,station:start.i,next:stations[start.i],ready:false,queued:false,step:0,travel:0,flow:0,lastId:-1,runSpeed:0})
 }
 function bail(message){
  p.crash=.78;restore=.78;p.v=0;p.combo=0;p.queued=false;queue=null;p.action=null;send('bail',message)
 }
 function launch(m,station){
  const offset=station?station.x:p.x+m.lead
  p.action={...m,x:offset,from:p.x,to:offset+m.out,startZ:p.z,age:0,t:0,timed:!!station,
    stride:p.step,plant:PI*Math.ceil(p.step/PI+1.26),drive:p.runSpeed,loaded:!!station,
    speed:p.v,base:p.y,landing:station?pierLevel(offset+m.out):p.y}
  p.on=false;p.ready=false;queue=null;p.queued=false;send('pop')
 }
 function press(k){
  if(p.crash||p.done)return
  if(k==='KeyF'&&p.on&&p.y===0&&(!p.next||p.next.x-p.x>3)){start={x:p.x,i:p.station};send('hint','Retry point saved');return}
  if(p.action){
   if(k==='ShiftLeft'&&p.action.t>.45&&p.action.landing===0&&p.action.id!==1)p.action.roll=true
   // A second deliberate tap near touchdown belongs to the next obstacle.
   if(k==='KeyE'&&p.action.t>.55&&p.action.timed&&stations[p.station+1])p.action.chain=true
   return
  }
  const target=p.next,d=target?target.x-p.x:99
  let id=k==='Space'?0:k==='ShiftLeft'?1:vaults[k]??flips[k]
  if(k==='KeyE'&&target){id=target.id}
  if(id===undefined)return
  const m=moves[id],fits=target&&(target.id===id||target.type==='vault'&&m.type==='vault'||target.type==='flat'&&m.type==='flat')
  if(fits&&(d<6.6||k==='KeyE')){
    queue=m;p.queued=true;p.ready=false
    if(!held.has('KeyW'))p.coast=max(.45,d/3+.8)
    return
  }
  if((m.type==='flat'||id===0||id===1)&&p.y<.02&&d>m.lead+m.out+2.9){
    launch(m,null);return
  }
  send('hint',target?'Next · '+target.name:'Finish straight')
 }
 function step(dt){
  if(p.done)return
  clock+=dt
  if(restore>0){
    restore-=dt;p.crash=max(0,restore)
    if(restore<=0){p.x=start.x;p.z=lane;p.y=pierLevel(p.x);p.dir=p.coast=p.runSpeed=0;p.on=true;p.station=start.i;p.next=stations[p.station];p.v=0;p.ready=false;send('reset')}
    return
  }
  p.coast-=dt;p.landing+=dt
  const prev=p.x
  if(p.action){
    const a=p.action
    a.age+=dt
    const u=a.t=sat(a.age/a.time),wave=sin(PI*u)
    // Finish the takeoff stride and bring the next foot under the body at touchdown.
    const cycle=a.time*PI/1.6
    p.step=lerp(a.stride+u*a.speed*cycle,a.plant-(1-u)*max(3.35,a.speed*.95)*cycle,smooth(.21,.74,u))
    p.runSpeed=lerp(a.drive,sat(max(3.35,a.speed*.95)/4.3),smooth(.52,.94,u))
    let x=lerp(a.from,a.to,u),z=lerp(a.startZ,lane,smooth(0,.84,u)),y=a.base*(1-u)
    const d=x-a.x
    if(a.type==='high'){
      const hang=a.id===9?.42:.29,h=height(a)
      x=curve(u,[[0,a.from],[hang,a.x-.34],[hang+.105,a.x-.33],[.82,a.x+.32],[1,a.to]])
      y=curve(u,[[0,0],[hang*.68,a.id===9?.62:.38],[hang,h-1.36],[hang+.09,h-1.42],[.79,h+.12],[1,h]])
    }else if(a.type==='wall'){
      const touch=a.id===7?.39:a.id===15?.28:.5
      const into=smooth(.01,touch-.071,u)*smooth(.99,a.id===6?.74:touch+.06,u)
      z=lerp(z,lane-.88,into)
      if(a.id===6)y=.85*wave**.76+.034*sin(6*PI*u)*wave
      if(a.id===7)y=curve(u,[[0,0],[.36,.52],[.61,1.02],[1,0]])
      if(a.id===15)y=curve(u,[[0,0],[.28,.43],[.6,1.06],[1,0]])
    }else if(a.id===11){
      const theta=.98*sin(PI*(sat((u-.19)/.59)-.5))
      const swingY=2.464-.943-.95*cos(.98)
      x=curve(u,[[0,a.from],[.19,a.x-.95*sin(.98)],[.78,a.x+.95*sin(.98)],[1,a.to]])
      y=curve(u,[[0,0],[.19,swingY],[.78,swingY],[.86,1.08],[1,0]])
      if(u>=.19&&u<=.78){x=a.x+.95*sin(theta);y=2.464-.943-.95*cos(theta)}
    }else if(a.id===10){
      y=.16*wave
    }else if(a.type==='vault'){
      y=4*u*(1-u)*[.774,.71,.665,.724][a.id-2]
      if(a.id===3||a.id===5)z+=.34*wave
    }else if(a.id===1){
      y=.36*max(0,sin(min(1,u/.43)*PI))
    }else{
      const h=a.id===0?.61:a.id===13?1.0:a.id===17?1.12:.97
      y=lerp(a.base,a.landing,u)+4*h*u*(1-u)
      if(a.id===14)z+=.56*wave
    }
    p.x=x;p.z=z;p.y=y;p.v=max(0,(x-prev)/dt);p.travel+=x-prev
    if(u>=1){
     p.on=true;p.y=a.landing;p.v=max(3.35,a.speed*.95);p.landing=0;p.action=null;p.lastId=a.id
     p.flow=clock;award(a.name,a.pts);send('land')
     if(a.timed){
      p.station++;p.next=stations[p.station]
      start=p.next?checkpoint(p.station):{x:p.x,i:p.station}
      if(!p.next)p.coast=max(p.coast,1.8)
     }
     if(a.roll){
       launch({...moves[1],lead:.34,out:1.34,time:.59},null)
       p.action.chain=a.chain
     }else if(a.chain&&p.next)press('KeyE')
    }
    return
  }
  if(clock-p.flow>3.6)p.combo=0
  const push=held.has('KeyW')||p.coast>0
  const target=p.next
  const side=+held.has('KeyD')-+held.has('KeyA')
  const rhythm=min(1,p.combo*.21)*smooth(2.15,.93,clock-p.flow)
  p.v=lerp(p.v,held.has('KeyS')?0:push?5.4+.64*rhythm:0,1-exp(-7*dt))
  if(p.v<.05&&!push)p.v=0
  p.dir=lerp(p.dir,side*.43,1-exp(-10*dt))
  p.z=lane+max(-1.06,min(1.06,p.z-lane+sin(p.dir)*p.v*dt))
  p.x+=p.v*cos(p.dir)*dt
  if(target){
    const mark=target.x-(queue||target).lead
    if(p.x>=mark-.00001){
     p.x=mark
     if(queue){
       if(abs(p.z-lane)>.94){bail('Line up with the marker');return}
       launch(queue,target)
     }else{p.ready=true;p.v=0}
    }
  }
  const stride=Math.floor(p.step/PI)
  p.y=max(0,pierLevel(p.x));p.travel+=p.x-prev;p.step+=max(0,p.x-prev)/cos(p.dir)*PI/1.6
  if(Math.floor(p.step/PI)>stride)send('step')
  p.runSpeed=lerp(p.runSpeed,sat(p.v/4.3),1-exp(-12*dt))
  if(p.x>=pierEnd){p.done=true;p.v=0;finish(clock)}
 }
 return {press,step,reset}
}
