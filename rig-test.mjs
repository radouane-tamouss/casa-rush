// Load Amine's real skeleton without a GPU. No image or canvas rendering is needed here.
import assert from 'node:assert/strict'
import {moves,lane} from './parkour.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {ride} from './ride.js'
import {locals} from './locals.js'
import {session} from './plaza.js'
import {demonstrate} from './demo.js'
import {rigged} from './amine.js'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:16,height:16})
// The loader asks an Image whether WebP decodes before reading the textures.
globalThis.Image=class{set src(v){this.height=1;queueMicrotask(()=>this.onload())}}
globalThis.document={createElement(){return {getContext(){return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}}}}
const load=async n=>(await new GLTFLoader().parseAsync(readFileSync('assets/'+n+'.glb').buffer,'')).scene
const model=await load('Amine'),deck=await load('Zellige')
const poses=JSON.parse(readFileSync('assets/pose.json','utf8'))
const plaza=new T.Scene(),camera=new T.PerspectiveCamera()
const traffic=locals(plaza,model,deck,poses,false)
const pose=rigged(new T.Scene(),model,deck,poses)

const joints=s=>model.getObjectByName(s).getWorldPosition(new T.Vector3())
// The planted foot should stay put as the hips pass above it.
{
 const r=ride(()=>{}),p=r.p;r.reset(2);r.press('KeyW')
 let tests=0
 for(let i=0;i<144;i++){
  r.step(1/120);pose(p,i/120)
  if(p.runSpeed<.99)continue
  for(const side of ['l','r']){
   const phase=(p.step/(2*Math.PI)+(side==='r'?0:.5))%1
   if(phase<.02||phase>.14)continue
   const ankle=joints('foot_'+side)
   assert(Math.abs(ankle.x-(p.x+.282-phase*3.2))<.02,'support foot sliding')
   assert(Math.abs(ankle.y-.079)<.015,'support foot height')
   tests++
  }
 }
 assert(tests>=10)
 console.log('Running foot plant samples',tests)
}
for(const id of [2,3,4,5,11]){
 const r=ride(()=>{}),p=r.p,m=moves[id]
 r.reset(2,false,id);r.press('KeyE')
 let contacts=0,minFoot=Infinity,minHip=Infinity
 for(let i=0;i<360;i++){
  r.step(1/120)
  if(!p.action)continue
  pose(p,i/120)
  let grip=true
  const hip=joints('pelvis')
  if(Math.abs(hip.x-m.x)<.28)minHip=Math.min(minHip,hip.y)
  for(let s of ['l','r']){
    const foot=joints('foot_'+s)
    if(Math.abs(foot.x-m.x)<.28)minFoot=Math.min(minFoot,foot.y)
    if(s==='r'&&(id===3||id===5))continue
    const hand=joints('hand_'+s)
    if(id===11)grip&&=Math.hypot(hand.x-m.x,hand.y-2.48)<.052
    else grip&&=Math.abs(hand.x-m.x)<.285&&Math.abs(hand.y-1.021)<.026&&Math.abs(hand.z-lane)<1.8
  }
  if(grip)contacts++
 }
 console.log(m.name,contacts,'contact samples',minFoot.toFixed(2),'ankle height',minHip.toFixed(2),'hip height')
 assert(contacts>=(id===11?68:8),m.name+' hand placement')
 if(id!==11){
   assert(Number.isFinite(minFoot)&&minFoot>1.02,m.name+' ankle clearance')
   assert(Number.isFinite(minHip)&&minHip>1.05,m.name+' hip clearance')
 }
}
{
 const g=session(()=>{});g.reset();g.press('KeyW')
 let visible=0
 for(let i=0;i<1500;i++){
   if(i===250)g.press('Digit7')
   g.step(1/120)
   if(i%4)continue
   pose(g.p,i/120)
   assert(Number.isFinite(joints('head').y))
   camera.position.set(g.p.x-4,g.p.y+1.5,g.p.z)
   camera.lookAt(g.p.x+2,g.p.y,g.p.z)
   traffic(g.p,i/120,camera,1)
   plaza.updateMatrixWorld()
   plaza.traverseVisible(node=>{
    if(node.isBone){
     assert(node.matrixWorld.elements.every(Number.isFinite),node.name)
     visible++
    }
   })
 }
 assert(visible>100)
 console.log('Background skater joint samples',visible)
}
// In the unblended clips Amine jumped half a metre relative to the board
// in one 120 Hz step. Include the rail approach, dismount and both drops.
for(const spot of [0,6,8,15]){
 const g=session(()=>{}),p=g.p
 g.reset(3,false,spot);g.press('KeyX')
 let prior=null,peak=0
 for(let i=0;i<960;i++){
   if(spot===0&&i===230)g.press('Digit7')
   g.step(1/120);pose(p,i/120)
   const relative=joints('head').sub(new T.Vector3(p.x,p.y,p.z))
   if(prior)peak=Math.max(peak,relative.distanceTo(prior))
   prior=relative
   const q=deck.getWorldQuaternion(new T.Quaternion())
   assert(Number.isFinite(q.w)&&Math.abs(q.length()-1)<.001)
 }
 console.log('Peak head displacement per step at spot',spot,peak.toFixed(3))
 assert(peak<.12)
}

// Through a whole slam and get-up no joint may sink into the ground.
{
 const g=session(()=>{}),p=g.p;g.reset(3,false,6)
 Object.assign(p,{x:-28,z:-60,v:18,dir:0});g.press('KeyD')
 let lowest=Infinity,flat=Infinity,frames=0
 for(let i=0;i<360;i++){
  g.step(1/120);pose(p,100+i/120)
  if(!p.fall)continue
  model.updateWorldMatrix(true,true);frames++
  for(const n of ['head','pelvis','hand_l','hand_r','calf_l','calf_r','foot_l','foot_r'])lowest=Math.min(lowest,joints(n).y-p.floor)
  if(p.fall>.8&&p.fall<1.2)flat=Math.min(flat,joints('head').y-p.floor)
 }
 assert(frames>200,'the slam must happen')
 assert(lowest>.05,'a joint went through the floor '+lowest)
 assert(flat<.6,'he should be lying down '+flat)
 console.log('Fall pose tests passed',{lowest:+lowest.toFixed(3),headWhileDown:+flat.toFixed(3)})
}
// Across every parkour move the knees must bend forward of the hip-to-foot line.
{
 const pivot=model.parent,worst={}
 let clock=200
 for(let i=0;i<18;i++){
  const clip=[];demonstrate(true,i,{name:moves[i].name,key:'',code:'KeyE'},(s,t)=>clip.push({...structuredClone(s),time:t}))
  clock+=20
  for(const p of clip){
   pose(p,clock+p.time)
   model.updateWorldMatrix(true,true)
   for(const side of ['l','r']){
    const [hip,knee,foot]=['thigh_','calf_','foot_'].map(n=>pivot.worldToLocal(joints(n+side)))
    const dx=foot.x-hip.x,dy=foot.y-hip.y,d=Math.hypot(dx,dy)
    if(!p.action||d<.1)continue
    const bend=((knee.x-hip.x)*-dy+(knee.y-hip.y)*dx)/d
    worst[moves[i].name]=Math.min(worst[moves[i].name]??0,bend)
   }
  }
 }
 const bad=Object.entries(worst).filter(([,v])=>v<-.08).map(([n,v])=>n+' '+v.toFixed(2))
 assert(!bad.length,'knees bend backwards: '+bad.join(', '))
 console.log('Knee direction tests passed')
}
