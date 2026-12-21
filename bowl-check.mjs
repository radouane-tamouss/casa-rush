import {session,banks,terrain} from './plaza.js'
import {action} from './flow.js'
let fails=0,total=0,flips=0
for(const b of banks.filter(b=>b.h<0))for(const v of [6,10,16,22])for(const q of [.55,.72,.84,.91,.98])for(const fast of [false,true]){
 const ev=[],g=session((e,n)=>ev.push([e,n])),p=g.p
 g.reset(3,false,1)
 Object.assign(p,{x:b.x+b.c*b.l*q,z:b.z+b.s*b.l*q,dir:Math.atan2(b.s,b.c),v,travel:2})
 p.floor=p.y=terrain(p.x,p.z)
 g.press(fast?'KeyX':'KeyW');g.step(1/120)
 const m=action(p);if(!m)continue
 g.press(m[0]);g.release(m[0]);total++
 for(let i=0;i<210;i++)g.step(1/120)
 if(ev.some(([e])=>e==='bail')){fails++;console.log(b.x,b.z,v,q,fast,m,ev.slice(0,4))}
 if(ev.some(([e,n])=>e==='trick'&&n.includes('Backflip')))flips++
}
console.log({total,fails,flips})
if(total!==360||fails||flips<250)throw Error("Bowl approach regression")
