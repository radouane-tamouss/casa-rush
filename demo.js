import {ride} from './ride.js'

// Demonstrations use a separate rider, the live inputs and the same simulation timestep.
export function demonstrate(park,start,move,record){
 let end=620,paid=false,i=0
 const r=ride((event,name)=>{
   if(event==='trick'&&!paid&&name.toLowerCase().includes(move.name.toLowerCase())){
    paid=true
    end=i+(['KeyG','KeyY'].includes(move.code)?112:move.code==='KeyZ'?70:44)
   }
 })
 r.reset(park?2:0,false,start)
 const p=r.p
 p.practice=move
 r.press('KeyW')
 if(park)r.press('KeyE')
 const when=move.code==='KeyP'?160:move.code==='KeyS'?140:move.code==='KeyZ'?52:98
 for(;i<end;i++){
   if(!park&&i===when){
     if(move.code==='KeyS')r.release('KeyW')
     r.press(move.code)
     if(move.code==='Space')r.release(move.code)
   }
   r.step(1/120)
   if(!(i%2))record(p,i/120)
 }
 return paid
}
