import {PerspectiveCamera,Vector3} from 'three'
import {makeCamera,FIRST} from './camera.js'
import {ride} from './ride.js'
import {skating} from './guide.js'
import {moves} from './parkour.js'
import {demonstrate} from './demo.js'
import assert from 'node:assert/strict'
const fake=()=>({append(){},classList:{toggle(){}},querySelector:fake,setAttribute(){}})
globalThis.document={getElementById:fake,createElement:fake}
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null},configurable:true})
const cam=new PerspectiveCamera(48,16/9,.035,420)
const {follow}=makeCamera(cam,()=>{},()=>{})
let checks=0,bad=0
for(const mobile of [true,false]){
 cam.aspect=mobile?390/844:16/9
 globalThis.innerHeight=mobile?844:720
 for(let mode=0;mode<4;mode++){
   function test(p){
    follow(1/60,p,mode,0,0,!frames++,false,false)
    cam.updateMatrixWorld()
    if(mode===0&&!p.wall&&Math.abs(p.dir)<.001){
     assert(cam.position.x<p.x,'camera must trail rider')
     assert(Math.abs(cam.position.z-p.z)<.001,'rear camera must center behind travel')
    }
    for(const h of [0,p.action||p.jump?1.4:p.wall?.66:1.81]){
     const point=new Vector3(p.x,p.y+h,p.z).project(cam)
     assert(Number.isFinite(point.x+point.y))
     checks++
     if(Math.abs(point.x)>1||Math.abs(point.y)>1){
       if(bad++<8)console.log('outside',mode,mobile,p.route,p.x.toFixed(2),h,point.x.toFixed(2),point.y.toFixed(2))
     }
    }
   }
   let frames=0
   for(const [name,key,code,start] of skating){
    frames=0;demonstrate(false,start,{name,key,code},test)
   }
   for(const m of moves){
    frames=0;demonstrate(true,m.id,{name:m.name,code:'KeyE'},test)
   }
   for(let i=0;i<2;i++){
    const game=ride(()=>{});frames=0;game.reset(i);game.press('KeyW')
    for(let n=0;n<9600&&!game.p.done;n++){
      game.step(1/120)
      if(!(n%2))test(game.p)
    }
   }
 }
}
console.log('Outside frame',bad,'of',checks)
assert.equal(bad,0)
let samples=0
for(const aspect of [390/844,16/9]){
 cam.aspect=aspect
 for(const m of moves){
  let start=true
  assert(demonstrate(true,m.id,{name:m.name,code:'KeyE'},p=>{
   follow(1/60,p,FIRST,0,0,start,false,false)
   start=false
   cam.updateMatrixWorld()
   const direction=cam.getWorldDirection(new Vector3())
   assert(direction.x>.5&&Math.abs(cam.matrixWorld.elements[1])<1e-5,'unstable horizon '+m.name)
   assert(cam.position.y>.45&&cam.position.y<4.3)
   assert(Math.abs(cam.position.x-p.x)<.31&&Math.abs(cam.position.z-p.z)<.14)
   assert(cam.projectionMatrix.elements.every(Number.isFinite)&&!cam.view?.enabled)
   if(Math.abs(cam.position.x-m.x)<.15){
    if(m.id===10)assert(cam.position.y<1.18,'underbar clearance')
    if(m.id===11)assert(cam.position.y<2.40,'swing clearance')
    if(m.type==='vault')assert(cam.position.y>1.06)
   }
   samples++
  }))
 }
}
console.log('First-person parkour camera samples',samples)
