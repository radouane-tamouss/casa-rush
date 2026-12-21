import assert from 'node:assert/strict'
import {ride,rails,nextRail} from './ride.js'
for(const [i,rail] of rails.entries()){
 for(const code of ['KeyG','KeyY']){
   const events=[],r=ride((...ev)=>events.push(ev)),p=r.p
   const tap=k=>{r.press(k);r.release(k)}
   // Start at the promenade entrance. All approaches use game controls.
   const [a,b,z,y,h]=rail
   if(i>=7)r.reset(0,false,a-14)
   const steer=i>=7?(z<1.46?'KeyA':'KeyD'):i===5||i===2||i===4?'KeyA':'KeyD'
   const steerAt=i>=7?(z===1.46?Infinity:a-13):[99,99,36,43,45,5,5][i]
   let queued=false,caught=false,exited=false,steered=false,old=0,contacts=0
   r.press('KeyW')
   for(let frame=0;frame<1800&&!p.done;frame++){
    if(p.x>=steerAt&&!steered){r.press(steer);steered=true}
    if(steered&&!queued&&(steer==='KeyA'?p.z<=z+.84:p.z>=z-.84))r.release(steer)
    if(!queued&&p.x>=a-5.85&&nextRail(p)===rail){
      tap(code);queued=true
    }
    old=p.z
    r.step(1/120)
    assert(!p.crash,'rail '+i+' bail '+JSON.stringify(events))
    assert(Math.abs(old-p.z)<.25,'rail '+i+' sideways teleport')
    if(p.rail===rail){
      contacts++;caught=true
      assert.equal(p.z,z)
      assert.equal(p.boardslide,code==='KeyY')
      assert(Math.abs(p.y-y-(h-y)*Math.min(1,(p.x-a)/(b-a)))<.001)
      r.release(steer)
    }else if(caught&&p.on){exited=true;break}
   }
   assert(queued&&caught&&exited&&contacts>9,'rail '+i+' '+code+' '+JSON.stringify({queued,caught,exited,contacts}))
   assert(events.some(([ev,title])=>ev==='trick'&&title===(code==='KeyY'?'Boardslide':'50–50 grind')))
 }
}
console.log('Passed both grinds and boardslides on all timed rails')
