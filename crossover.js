import {moves,flips} from './parkour.js'
const {cos,sin,abs,max,min,PI}=Math
export const hurdles=[[-26,-60,3],[7,-60,2],[39,-60,4],[-18,-109,5],[23,-109,3],[-31,-199,2],[3,-199,5],[37,-199,4],[-28,-300,3],[0,-300,2],[28,-300,5]]
export function upcoming(p){
 if(!p.free||!p.on||p.rail||p.prep||p.charge)return
 const c=cos(p.dir),s=sin(p.dir)
 if(abs(c)<.68)return
 for(const [x,z,id] of hurdles){
  const d=(x-p.x)/c
  if(d>0&&d<max(10,p.v*1.1)&&abs(z-p.z-s*d)<1.95)return {x,z,id,d}
 }
}
export function crossover(p,key,send,automatic=false){
 if(!p.on||p.rail||p.prep||p.charge)return false
 const h=upcoming(p)
 if(key==='KeyE'&&h){
  // Buffer the input. Continue rolling until the last two strides.
  p.vault={...h,automatic,lead:moves[h.id].lead,entry:p.v};p.coast=2
  p.queue=p.requested=null;p.manual=p.brake=p.slide=p.spin=p.stance=p.pitch=p.phase=p.kick=0
  if(!automatic)send('hint',moves[h.id].name+' ready')
  return true
 }
 if(!p.foot)return false
 const id=flips[key]??(key==='ShiftLeft'?1:null)
 if(id==null)return false
 p.action={...moves[id],t:0,age:0,drive:p.runSpeed}
 p.on=false;send('pop');return true
}
export function traverse(p,dt,send,award){
 const h=p.vault
 if(h&&!p.action){
  p.landing+=dt
  const d=(h.x-p.x)/cos(p.dir),m=moves[h.id]
  const gap=max(0,d-m.lead)
  if(gap<max(2.8,h.entry*.34)){
    if(!p.foot){p.foot=true;p.step=0;p.kick=p.phase=0}
    p.v+=(6.1-p.v)*(1-Math.exp(-dt*9))
  }else p.v=max(6,p.v)
  const ds=min(gap,dt*p.v)
  p.x+=ds*cos(p.dir);p.z+=ds*sin(p.dir);p.travel+=ds;if(p.foot){p.step+=ds*PI/1.6;p.runSpeed=min(1,p.v/6)}
  if(d-ds>m.lead+.001)return
  p.foot=true
  p.action={...m,age:0,t:0,from:p.x,z:p.z,x:h.x,travel:d-ds+m.out,drive:1,loaded:true,time:m.time*.89}
  p.on=false;send('pop')
 }
 const a=p.action
 a.age+=dt
 const u=a.t=min(1,a.age/a.time),wave=4*u*(1-u)
 if(h){
   const dist=a.travel*u
   p.v=a.travel/a.time
   p.step+=p.v*dt*PI/1.6
   p.x=a.from+dist*cos(p.dir);p.z=a.z+dist*sin(p.dir)
   p.travel+=a.travel*dt/a.time
   p.y=wave*[.774,.71,.665,.724][a.id-2]
 }else p.y=p.floor+wave*(a.id===1?.26:1.12)
 if(u<1)return
 p.on=true;p.y=p.floor;p.landing=0;p.action=null;p.vault=null;p.coast=0
 if(h){p.foot=false;p.v=max(6,p.v);p.boost=h.automatic?1.9:2.6;p.runSpeed=0;p.impact=.63}
 if(h&&h.z===-60){
  const flag=1<<hurdles.findIndex(([x])=>x===h.x)
  if(!(p.flags&flag)){
   p.flags|=flag
   if(++p.cleared===3){award('Switch Run complete',2000);send('land');return}
  }
 }
 award(a.name+(h?(h.automatic?' · Auto':' · Perfect') :''),a.pts+(h?h.automatic?200:500:0));send('land')
}
