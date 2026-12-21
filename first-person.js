import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {solve} from './runner.js'
import {clamp,mix,smooth} from './ride.js'
import {height} from './parkour.js'

const {cos,sin,PI,max,min,exp}=Math
// Draw the actual rig's hands and sleeves. Keep the full body in the shadow pass.
export function firstPersonBody(model,scene,camera){
 const shadowOnly=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
 const parts=[]
 model.traverse(mesh=>{
   if(mesh.isSkinnedMesh)parts.push([mesh,mesh.material])
 })
 let rig,arms
 function setup(){
  // Share geometry and textures, but animate this pair of arms independently
  // from the tumbling torso so the elbows never sweep through the lens.
  rig=new T.Group();rig.visible=false
  const body=clone(model)
  body.rotation.set(0,PI,0);body.position.set(0,-1.73,.06)
  rig.add(body);scene.add(rig)
  arms=[-1,1].map(s=>{
   const suffix=s>0?'_r':'_l'
   const joint=n=>body.getObjectByName(n+suffix)
   const chain=['upperarm','lowerarm','hand'].map(joint)
   const fingers=['index','middle','ring','pinky'].map(n=>[1,2,3].map(i=>joint(n+'_0'+i)))
   return {s,chain,rest:chain.map(b=>b.quaternion.clone()),fingers,hand:model.getObjectByName('hand'+suffix)}
  })
  body.traverse(mesh=>{
   if(!mesh.isMesh)return
   mesh.castShadow=false
   const normal=mesh.material
   let fp=shadowOnly
   if(mesh.name.startsWith('02_'))fp=normal
   if(mesh.name.startsWith('05_')){
    const g=mesh.geometry,{skinIndex,skinWeight}=g.attributes
    const isArm=mesh.skeleton.bones.map(b=>/^(upperarm|lowerarm|hand)_/.test(b.name))
    const weights=new Float32Array(skinIndex.count)
    let hasArm=false
    for(let i=0;i<weights.length;i++){
      for(let j=0;j<4;j++)if(isArm[skinIndex.getComponent(i,j)])weights[i]+=skinWeight.getComponent(i,j)
      if(weights[i]>.75)hasArm=true
    }
    if(hasArm){
      g.setAttribute('sleeve',new T.BufferAttribute(weights,1))
      fp=normal.clone()
      fp.onBeforeCompile=shader=>{
        shader.vertexShader='attribute float sleeve; varying float arm;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n arm=sleeve;')
        shader.fragmentShader='varying float arm;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(arm<.95) discard;')
      }
    }
   }
   mesh.visible=fp!==shadowOnly
   if(mesh.visible)mesh.material=fp
  })
 }
 const V=(...xyz)=>new T.Vector3(...xyz),Q=()=>new T.Quaternion()
 return (enabled,p)=>{
   if(enabled&&!rig)setup()
   if(!rig)return
   if(enabled!==rig.visible){
    for(const [mesh,normal] of parts)mesh.material=enabled?shadowOnly:normal
    rig.visible=enabled
   }
   if(!enabled)return
   camera.updateMatrixWorld()
   rig.position.setScalar(0);rig.quaternion.identity()
   const a=p.action,id=a?.id??-1,u=a?.t||0
   const active=smooth(0,.18,u)*smooth(1,.8,u)
   const narrow=clamp(camera.aspect/.94,.62,1)
   for(const {s,chain,rest,fingers,hand} of arms){
    const [shoulder,elbow,wrist]=chain
    chain.forEach((b,i)=>b.quaternion.copy(rest[i]))
    const swing=.5-.5*s*cos(p.step+.382),drive=p.runSpeed*swing
    const goal=V(s*(.32-.098*drive)*narrow,-.47+.296*drive*drive,-.18-.238*drive)
    const gesture=V(.239*s,-.204,-.432)
    const aim=V(-.16*s,.38,-1)
    let grip=0
    if(id===0){
     gesture.y+=.17*cos(PI*u);gesture.x+=s*.11*u
    }else if(a?.type==='vault'){
     const at=[.356,.425,.555,.508][id-2]
     const brace=id===2||id===4||s<0
     gesture.set(s*(brace?.218:.394),brace?-.085-.35*smooth(at-.14,at+.13,u):-.197,brace?-.442:-.27)
     if(brace)grip=smooth(.04,at-.068,u)*smooth(at+.19,at+.03,u)
    }else if(id===6||id===7){
     const pump=id===6?sin(4*PI*u+s*PI/2):s
     gesture.set(s*.32,-.148-.21*pump,-.34+.145*pump)
    }else if(a?.type==='high'){
     gesture.y=.045-.47*smooth(.4,.69,u)
     grip=smooth(.05,.27,u)*smooth(.81,.59,u)
    }else if(id===10||id===11){
     gesture.y=.18;grip=smooth(.03,.22,u)*smooth(.78,.63,u)
    }else if(id!==-1){
     gesture.y=-.07-.47*sin(PI*u)
     gesture.z+=.21*sin(PI*u)
    }
    gesture.x*=narrow
    const bar=id===10||id===11
    if(grip){
     const contact=hand.getWorldPosition(V()).applyMatrix4(camera.matrixWorldInverse)
     // Track the crossbar's projected height until it passes overhead.
     if(bar){
      const rail=V(a.x,id===10?1.24:2.48,p.z).applyMatrix4(camera.matrixWorldInverse)
      const reach=clamp(rail.y/max(.16,-rail.z),-.5,1.32)
      contact.set(s*.204*narrow,.457*reach-.05,-.368)
     }
     contact.z=min(-.26,contact.z)
     gesture.lerp(contact,grip)
    }
    goal.lerp(gesture,active)
    aim.y=mix(aim.y,bar?1.28:.32,active)
    const anchor=V(s*(.263+(bar?.074*grip:0))*narrow,-.317+(bar?.252*grip:0),.018)
    shoulder.position.copy(shoulder.parent.worldToLocal(anchor))
    solve(...chain,goal,V(s*.53,-1,.12))
    // Rotate from a relaxed running fist to palms-down on takeoff.
    const bank=mix(1.23,.14,active)
    const normal=aim.normalize().clone().cross(V(s*cos(bank),-sin(bank),0)).normalize()
    const align=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(normal,aim,normal.clone().cross(aim)))
    wrist.quaternion.copy(elbow.getWorldQuaternion(Q()).invert().multiply(align))
    const curl=mix(.85,.12,active)+.71*(bar?grip*smooth(id===10?.29:.16,id===10?.41:.26,u):0)
    fingers.forEach(([base,mid,end],i)=>{
      base.rotation.set((i-1.5)*.067,0,-s*curl*.71)
      mid.rotation.set(0,0,-s*curl*1.29)
      end.rotation.set(0,0,-s*curl*.86)
    })
   }
   rig.position.copy(camera.position);rig.quaternion.copy(camera.quaternion)
 }
}

export function eyeCamera(camera){
 let pitch,yaw,fov
 const target=new T.Vector3()
 return (dt,p,opts,orbit,raise,reset)=>{
  const a=p.action,u=a?.t||0,id=a?.id??-1
  const ease=(v,b,k)=>reset||v===undefined?b:mix(v,b,1-exp(-dt*k))
  const action=a?smooth(0,.21,u)*smooth(1,.79,u):0
  const stride=p.runSpeed*(1-action)
  const land=smooth(0,.073,p.landing)*smooth(.29,.08,p.landing)
  const bob=cos(2*p.step-1.33)*.017*stride
  const sway=.016*cos(p.step-.7)*stride
  let forward=.106,eye=1.68-.069*stride-bob-.078*land
  let tilt=.255+.06*land
  const next=p.next
  if(next&&!a){
    const approach=smooth(4.1,.6,next.x-p.x-next.lead)
    if(next.type==='high'||next.id===11)tilt-=.161*approach
    if(next.type==='gap'||next.type==='vault')tilt+=.117*approach
  }
  if(a){
   const wave=sin(PI*u)
   if(a.type==='vault'){
    eye-=action*[.525,.462,.477,.45][id-2]
    tilt+=wave*.51
    forward-=.134*action
   }else if(a.type==='high'){
    const grab=smooth(0,.24,u)*smooth(.89,.58,u)
    forward-=.136*grab
    eye-=.3*smooth(.43,.65,u)*smooth(.93,.78,u)
    eye=max(eye,height(a)+.122-p.y)
    tilt+=-.177*grab+.49*smooth(.33,.65,u)*smooth(.96,.71,u)
   }else if(id===10){
    // Lower the eyes before the low bar and stay down until it is behind us.
    const duck=smooth(.035,.37,u)*smooth(.926,.62,u)
    eye-=duck*.995
    forward-=duck*.364
    tilt-=.28*duck
   }else if(id===11){
    eye-=.31*action
    tilt+=-.68*smooth(.01,.19,u)*smooth(.64,.27,u)+.17*smooth(.57,.81,u)*smooth(1,.83,u)
   }else if(id===1){
    const roll=smooth(.21,.51,u)*smooth(.97,.68,u)
    eye-=.86*roll;tilt+=.44*roll
   }else if(id>=12){
    eye-=.46*action
    tilt+=wave*(id===12?.37:-.28)+.22*smooth(.49,.72,u)*smooth(1,.78,u)
   }else if(id===0){
    eye-=.23*wave;tilt+=.33*wave
   }else{
    eye-=.105*wave;tilt+=.09*wave
   }
  }
  const heading=p.dir*(1-action)
  yaw=ease(yaw,heading,6+opts.turn*1.6)
  pitch=ease(pitch,tilt,7+opts.rise*1.7)
  const y=p.y+eye
  camera.position.set(p.x+forward*cos(heading),y,p.z+forward*sin(heading)+sway)
  const az=yaw-clamp(orbit,-1.36,1.36),el=clamp(pitch+raise,-.95,1.25)
  target.set(cos(az)*cos(el),-sin(el),sin(az)*cos(el)).add(camera.position)
  camera.lookAt(target)
  fov=ease(fov,opts.eyeFov+3*stride+(camera.aspect<1?11:0),8)
  camera.fov=fov
  camera.clearViewOffset()
 }
}
