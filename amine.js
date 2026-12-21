import * as T from 'three'
import {runner,solve} from './runner.js'
import {clamp,mix,smooth,trick,ground,grade} from './ride.js'
const rad=Math.PI/180
const v=()=>new T.Vector3(),q=()=>new T.Quaternion()
function rigged(scene,character,deck,data){
 const body=new T.Group(),frame=new T.Group(),pivot=new T.Group()
 scene.add(body);body.add(frame);frame.add(pivot);pivot.add(character,deck)
 const bones=data.keys.map(k=>character.getObjectByName(k)),rest=bones.map(b=>b.quaternion.clone())
 const pelvis=bones[data.keys.indexOf('pelvis')],boneStart=pelvis.position.clone(),basis=pelvis.quaternion.clone()
 for(let [bone,[w,x,y,z]] of Object.entries(data.rest))character.getObjectByName(bone).quaternion.multiply(new T.Quaternion(x,y,z,w))
 for(let part of [character,deck])part.traverse(o=>{
  if(!o.isMesh)return
  o.frustumCulled=false;o.castShadow=o.receiveShadow=true
  if(o.material.map)o.material.map.anisotropy=4
  if(o.material.metalness>.36)o.material.metalness=.32
 })
 const temp=v(),qa=q(),qb=q(),qc=q(),outQ=q()
 function sample(i,j,t){
   const A=data.frames[Math.floor(i)],B=data.frames[Math.ceil(i)],C=data.frames[Math.floor(j)],D=data.frames[Math.ceil(j)]
   const a=i%1,b=j%1
   function value(n){return mix(mix(A[n],B[n],a),mix(C[n],D[n],b),t)}
   pelvis.position.copy(boneStart).add(temp.set(value(0),value(1),value(2)).applyQuaternion(basis))
   for(let m=0;m<bones.length;m++){
    const n=6+m*4
    qa.fromArray(A,n).slerp(qb.fromArray(B,n),a)
    qc.fromArray(C,n).slerp(qb.fromArray(D,n),b)
    bones[m].quaternion.copy(rest[m]).multiply(outQ.copy(qa).slerp(qc,t))
   }
   deck.position.y=value(3);return value(4)*rad
 }
 const ctx=document.createElement('canvas');ctx.width=ctx.height=128
 const c=ctx.getContext('2d'),fade=c.createRadialGradient(64,64,1,64,64,64)
 fade.addColorStop(0,'#130f0dc0');fade.addColorStop(.45,'#19111656');fade.addColorStop(1,'#1a121100')
 c.fillStyle=fade;c.fillRect(0,0,128,128)
 const sm=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(ctx),polygonOffset:true,polygonOffsetFactor:-2})
 const sh=new T.Mesh(new T.PlaneGeometry(1.8,.81).rotateX(-Math.PI/2),sm);scene.add(sh)
 const spine=character.getObjectByName('spine_02')
 const run=runner(body,frame,pivot,character,sh,bones,rest,boneStart)
 const legs=['_l','_r'].map(s=>['thigh','calf','foot'].map(n=>character.getObjectByName(n+s)))
 const head=character.getObjectByName('head')
 // Joints that can touch the ground in a fall.
 const contact=['head','neck_01','pelvis','spine_02','hand_l','hand_r','lowerarm_l','lowerarm_r','calf_l','calf_r','foot_l','foot_r'].map(n=>character.getObjectByName(n))
 const balanceArms=['upperarm_l','upperarm_r','lowerarm_l','lowerarm_r'].map(k=>data.keys.indexOf(k))
 // Keep a small angular speed limit on fast changes between captured clips.
 // A timeline seek starts from its exact pose, never from the previous shot.
 const torso=data.keys.flatMap((name,i)=>/^(spine|upperarm|lowerarm|neck|head|clavicle)/.test(name)?
   [{bone:bones[i],last:q(),rate:/arm/.test(name)?13:5.8}]:[])
 let lastTime=-1,wasPushing=false,pushRelease=-1
 const backLeg=legs[1].map(b=>({bone:b,last:q()}))
 function carry(p,t,reach){
   const dt=t-lastTime,continuing=dt>=0&&dt<.12
   if(!continuing)pushRelease=-1
   else if(wasPushing&&!p.kick)pushRelease=t
   for(const {bone,last,rate} of torso){
     if(continuing&&reach<.01){
       const angle=last.angleTo(bone.quaternion)
       if(angle>rate*dt)bone.quaternion.copy(last.rotateTowards(bone.quaternion,rate*dt))
     }
     last.copy(bone.quaternion)
   }
   // Recover the pushing foot before planting it on a manual or slide.
   for(const {bone,last} of backLeg){
     if(t-pushRelease<.13&&p.on&&!p.prep&&!p.rail&&continuing){
       bone.quaternion.copy(last.rotateTowards(bone.quaternion,dt*15))
     }
     last.copy(bone.quaternion)
   }
   lastTime=t;wasPushing=p.kick
 }
 // Move the rider's centre of mass independently of the trucks. Preserve
 // each sampled shoe position, sole angle and knee plane while compressing.
 function pressure(lateral,forward,compression){
   const contacts=legs.map(([thigh,knee,ankle])=>({
    target:ankle.getWorldPosition(v()),rot:ankle.getWorldQuaternion(q()),
    pole:knee.getWorldPosition(v()).sub(thigh.getWorldPosition(v()))
   }))
   const delta=v().set(forward,-compression,lateral).applyQuaternion(body.getWorldQuaternion(q()))
   pelvis.position.add(delta.applyQuaternion(pelvis.parent.getWorldQuaternion(q()).invert()))
   contacts.forEach(({target,rot,pole},i)=>{
     const leg=legs[i]
     solve(...leg,target,pole)
     leg[2].quaternion.copy(leg[1].getWorldQuaternion(q()).invert().multiply(rot))
   })
 }
 function lean(bone,axis,radians){
   axis.applyQuaternion(body.getWorldQuaternion(q())).applyQuaternion(bone.parent.getWorldQuaternion(q()).invert())
   bone.quaternion.premultiply(q().setFromAxisAngle(axis,radians))
 }
 // Blend local transforms across changes of stance. Leave world travel
 // and heading in the simulation so the wheels never lag behind the camera.
 const parts=[body,frame,pivot,character,...bones,deck]
 const snapshot=()=>parts.map(()=>({pos:v(),rot:q()}))
 const previous=snapshot(),source=snapshot()
 let mode='',time=-1,changed=-1,blendTime=.12
 return function pose(p,t){
  const next=p.foot?(p.vault||p.action?.time?'carry':'run'):
    p.jump?'air':p.rail?'rail':p.prep?'pop':p.kick?'push':p.queue?'load':p.landing<.49?'land':'ride'
  const continuous=!p.walking&&p.travel>0&&time>=0&&t>=time&&t-time<.14
  if(!continuous)changed=-1
  else if(mode!==next){
    changed=t
    blendTime=next==='pop'?.06:next==='air'?.087:next==='rail'?.092:
      next==='carry'||next==='run'||mode==='carry'||mode==='run'?.17:next==='land'?.115:.135
    for(let i=0;i<parts.length;i++){
      source[i].pos.copy(previous[i].pos);source[i].rot.copy(previous[i].rot)
    }
  }
  update(p,t)
  if(!p.walking){
    const f=changed<0?1:smooth(0,blendTime,t-changed)
    for(let i=0;i<parts.length;i++){
      const node=parts[i]
      if(f<1){
        if(node!==body)node.position.lerp(source[i].pos,1-f)
        node.quaternion.slerp(source[i].rot,1-f)
      }
      previous[i].pos.copy(node.position);previous[i].rot.copy(node.quaternion)
    }
  }
  mode=next;time=p.walking?-1:t
 }
 function update(p,t){
  deck.visible=!p.walking
  if(p.walking||p.foot){
   lastTime=-1
   run(p,t)
   if(p.foot){
    if(p.free&&(p.vault||p.action?.time)){
      // Strap the deck to the moving torso while both hands are busy.
      const point=b=>pivot.worldToLocal(b.getWorldPosition(v()))
      const hip=point(pelvis),neck=point(character.getObjectByName('neck_01'))
      const up=neck.clone().sub(hip).normalize()
      const across=point(character.getObjectByName('upperarm_r')).sub(point(character.getObjectByName('upperarm_l'))).normalize()
      const back=v().crossVectors(across,up).normalize()
      
      deck.position.lerpVectors(hip,neck,.48).addScaledVector(back,.215)
      const axis=up.addScaledVector(across,.39).normalize()
      deck.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis,back,v().crossVectors(axis,back)))
    }else{
    deck.position.copy(pivot.worldToLocal(character.getObjectByName('hand_r').getWorldPosition(temp)))
    deck.position.y-=.11;deck.position.z+=.085
    deck.rotation.set(-Math.PI/2,0,-.24,'ZXY')
    }
    const h=p.free?p.floor:ground(p.x,p.z)
    sh.visible=true;sh.position.y=h+.015;sm.opacity=.65/(1+Math.max(0,p.y-h)*3)
    sh.rotation.set(p.free?p.tilt:0,-p.dir,Math.atan(p.free?p.slope:grade(p.x,p.z)),'YZX')
   }
   return
  }
  deck.position.x=0
  character.rotation.set(0,0,0)
  frame.position.set(0,0,0);frame.rotation.set(0,0,0,'YXZ')
  pivot.position.set(0,0,0)
  body.position.set(p.x,p.y,p.z)
  const terrainRoll=p.free?p.tilt:0
  body.rotation.set(terrainRoll,-p.dir,p.pitch,'YZX')
  frame.rotation.y=p.spin+1.15*p.brake+Math.PI*.5*p.slide
  const j=p.jump
  let a=156+Math.sin(t*2.7)*8,b=a,w=0,roll=0,shove=0
  if(p.wall){
    a=229;b=266;w=.47
  }else if(j){
    const cfg=['KeyN','KeyV','Digit4','Digit5','Digit6','Digit7'].includes(j.code)?null:trick[j.code],time=clamp(j.age/(j.total||.5))
    const f=cfg?clamp(j.flipAge/(j.flipLen||.52)):time
    const pose=cfg?450+32*f:246+40*time
    a=pose;b=cfg?450:246;w=0
    if(cfg){
      const u=smooth(.09,.755,f)
      roll=u*Math.PI*2*cfg[2];shove=u*Math.PI*cfg[3]
      if(f>.80&&time<.88){b=278;w=smooth(.80,1,f)*smooth(.88,.78,time)}
    }
  }else if(p.prep){
    const f=p.prep.age/p.prep.len
    a=p.prep.code?440:236;b=a+10;w=smooth(.39,1,f)
    if(f<.39){b=a;a=156;w=Math.max(clamp(p.charge*3),smooth(0,.39,f))}
  }else if(p.rail){
    a=286+Math.min(24,p.landing*64);b=229;w=.67*smooth(.07,.29,p.landing)
  }else if(p.landing<.49){
    a=286+p.landing*66;b=152;w=smooth(.26,.49,p.landing)
  }else if(p.queue){
    b=439;w=.84
  }else if(p.charge||p.brake>.05){
    b=235;w=clamp(Math.max(p.charge*3,p.brake*.73))
  }else if(p.kick){
    b=p.phase*64;w=smooth(0,.12,p.phase)*smooth(1,.84,p.phase)*smooth(.36,.53,p.landing)
  }else if(Math.abs(p.manual)>.02){b=238;w=.36*Math.abs(p.manual)}
  const tuck=smooth(8,16,p.v)*(p.on&&!p.rail&&!p.prep&&!p.kick&&!p.charge&&Math.abs(p.manual)<.02&&p.brake<.02&&!p.queue?smooth(.32,.55,p.landing):0)
  if(tuck>.001){b=235;w=.82*tuck}
  const pitch=sample(a,b,w)
  const crash=p.crash?1-p.crash:0
  const nose=-.195*p.manual
  const wall=p.wall?smooth(0,.32,p.wall.t)*smooth(1,.68,p.wall.t):0
  const reverse=(j?.code||p.prep?.code)==='KeyN'?-2*pitch:0
  pivot.rotation.set(.07*p.bank+crash*1.26+wall*1.29,0,nose,'YXZ')
  pivot.position.y=.044*Math.abs(p.manual)+.006*Math.abs(p.bank)+crash*.18-.071*p.slide
  deck.rotation.set(roll,shove,pitch+reverse,'YZX')
  if(reverse){
   // Reverse the pop around the deck centre, without pitching Amine's
   // entire body. Follow the nose and tail using both leg chains.
   const origin=pivot.localToWorld(v().set(0,deck.position.y,0))
   const axis=v().set(0,0,1).applyQuaternion(pivot.getWorldQuaternion(q()))
   const delta=q().setFromAxisAngle(axis,reverse)
   for(const leg of legs){
     const ankle=leg[2].getWorldPosition(v()).sub(origin).applyQuaternion(delta).add(origin)
     const rot=leg[2].getWorldQuaternion(q()).premultiply(delta)
     const pole=leg[1].getWorldPosition(v()).sub(leg[0].getWorldPosition(v()))
     solve(...leg,ankle,pole)
     leg[2].quaternion.copy(leg[1].getWorldQuaternion(q()).invert().multiply(rot))
   }
  }
  deck.position.z=crash*1.5
  const onLine=p.rail?smooth(0,.087,p.landing):0
  const oscillation=Math.sin(t*6.1)+.44*Math.sin(t*10.7)
  const carve=p.bank*(1-wall)*(1-onLine)
  const balance=.044*onLine*oscillation
  const impact=(p.impact??.52)*smooth(0,.075,p.landing)*smooth(.31,.08,p.landing)
  const arc=j?Math.sin(Math.PI*clamp(j.age/(j.total||.5))):0
  const weight=(1-wall)*(1-arc)
  const loaded=p.on&&!p.rail?(p.queue?.98:Math.max(tuck,p.free?p.pumping??0:0)):0
  const pump=.048*Math.abs(carve)+.099*impact+.042*p.brake+.113*loaded
  if(pump+Math.abs(balance)+Math.abs(p.manual)>.001&&!p.crash){
    pressure((.115*carve+balance)*weight,(p.manual*.071-p.brake*.064)*weight,pump*weight)
  }
  // The chest leads the trucks. The head stays closer to the horizon.
  lean(spine,v().set(1,0,0),carve*.19+balance*2-.46*terrainRoll)
  lean(spine,v().set(0,0,1),-.233*impact+.13*p.brake-.55*p.pitch-.43*loaded)
  lean(head,v().set(1,0,0),-carve*.16-balance)
  lean(head,v().set(0,0,1),.27*loaded)
  lean(head,v().set(0,1,0),-.24*carve-.45*p.slide-.51*p.brake)
  spine.rotateY(-carve*.15-.32*p.slide)
  if(wall){
    // Keep the wheels facing the wall while the rider leans back toward upright.
    const axis=v().set(1,0,0).applyQuaternion(pivot.getWorldQuaternion(q()))
    const correction=q().setFromAxisAngle(axis,-.85*wall)
    spine.quaternion.copy(spine.parent.getWorldQuaternion(q()).invert().multiply(correction).multiply(spine.getWorldQuaternion(q())))
  }
  const spread=Math.max(onLine,wall,.52*Math.abs(p.manual),.54*Math.abs(carve),.64*p.brake)
  if(spread>.001){
    for(const i of balanceArms){
     bones[i].quaternion.slerp(qb.copy(rest[i]).multiply(qa.fromArray(data.frames[263],6+i*4)),spread)
    }
    for(const i of balanceArms.slice(0,2))lean(bones[i],v().set(0,0,1),.13*carve+balance*3.6)
  }
  const plant=p.prep?.code==='KeyV'?Math.sin(Math.PI*p.prep.age/p.prep.len):0
  if(plant>0){
    const chain=['thigh_l','calf_l','foot_l'].map(n=>character.getObjectByName(n))
    const ankle=chain[2].getWorldPosition(v()).lerp(pivot.localToWorld(v().set(.19,.076,.285)),plant)
    const old=chain[2].getWorldQuaternion(q())
    solve(...chain,ankle,v().set(.82,.1,.57).applyQuaternion(pivot.getWorldQuaternion(q())))
    chain[2].quaternion.copy(chain[2].parent.getWorldQuaternion(q()).invert().multiply(old))
  }
  const invert=j&&(j.code==='Digit6'||j.code==='Digit7')
  const rollTime=invert?clamp(j.flipAge/Math.max(.45,(j.total||1)-j.age+j.flipAge)):0
  const grab=Math.max(invert?smooth(.04,.31,rollTime)*smooth(.94,.67,rollTime):0,p.grab,plant,j?.code==='KeyV'?smooth(.55,.19,j.age):0)
  if(grab>.01){
   spine.rotateX(grab*.96)
   if(j){
    const lift=.192*grab
    deck.position.y+=lift
    for(const side of ['_l','_r']){
     const leg=['thigh','calf','foot'].map(n=>character.getObjectByName(n+side))
     const old=leg[2].getWorldQuaternion(q())
     const ankle=leg[2].getWorldPosition(v()).add(v().set(0,lift,0).applyQuaternion(pivot.getWorldQuaternion(q())))
     solve(...leg,ankle,v().set(side==='_r'?-.6:.6,.27,1).applyQuaternion(pivot.getWorldQuaternion(q())))
     leg[2].quaternion.copy(leg[2].parent.getWorldQuaternion(q()).invert().multiply(old))
    }
   }
   const target=pivot.localToWorld(new T.Vector3(-.08,deck.position.y+.078,.1))
   const arm=['upperarm_r','lowerarm_r','hand_r'].map(n=>character.getObjectByName(n))
   solve(...arm,arm[2].getWorldPosition(v()).lerp(target,grab),v().set(-.76,.05,.44).applyQuaternion(pivot.getWorldQuaternion(q())))
  }
  carry(p,t,grab)
  if(invert){
    // Rotate around the rider's tucked centre of mass, bringing the wheels
    // back below the hips for the final portion of the flight.
    const angle=(j.code==='Digit6'?-1:1)*Math.PI*2*smooth(.066,.922,rollTime)
    const centre=v().set(0,.75,0)
    frame.quaternion.premultiply(q().setFromAxisAngle(v().set(0,0,1),angle))
    frame.position.copy(centre).sub(centre.applyQuaternion(frame.quaternion))
  }
  if(p.fall){
    const u=p.fall, floor=p.free?p.floor:ground(p.x,p.z)
    // Tip over, then on the way back gather the legs before standing up.
    const tilt=smooth(.04,.52,u)*(1-smooth(1.45,2.15,u))
    const loose=smooth(.04,.45,u)*(1-smooth(1.2,1.75,u))
    const slide=(1-Math.exp(-3*u))*(1-smooth(1.45,2.15,u))
    const bounce=Math.sin(Math.PI*smooth(.49,.73,u))
    const side=p.failed===2||p.failed===8?1:-1
    // Let the riding crouch go: the body stretches out as it hits.
    for(let m=0;m<bones.length;m++)bones[m].quaternion.slerp(rest[m],.78*loose)
    pelvis.position.lerp(boneStart,.78*loose)
    character.getObjectByName('upperarm_l').rotateX(-.7*loose)
    character.getObjectByName('upperarm_r').rotateX(-.35*loose)
    character.getObjectByName('thigh_r').rotateX(.35*loose)
    pivot.rotation.set(side*(1.55*tilt+.12*bounce),0,-.2*Math.sin(Math.PI*tilt),'YXZ')
    pivot.position.set(.32*slide,0,side*.23*slide)
    // Rest whichever joint is lowest on the ground, never through it.
    body.updateWorldMatrix(true,true)
    let low=Infinity
    for(const joint of contact)low=Math.min(low,joint.getWorldPosition(temp).y)
    const lift=floor+.11+.07*bounce-low
    body.position.y+=Math.max(lift,lift*tilt)
    // The board skates away on its own, then is back under his feet.
    body.updateWorldMatrix(true,true)
    const away=frame.localToWorld(v().set(-2.14*slide,0,-side*.53*slide))
    away.y=floor+.072+.26*Math.abs(Math.sin(9*u))*Math.exp(-3*u)
    const inv=pivot.quaternion.clone().invert()
    deck.position.copy(pivot.worldToLocal(away))
    deck.quaternion.copy(inv).multiply(q().setFromEuler(new T.Euler(.51*Math.sin(12*u)*Math.exp(-3*u),-1.12*slide,0)))
  }
  if(p.stumble>0&&!p.fall){
    // Pitch forward, wave the arms and catch the balance again.
    const u=1-p.stumble/.9, w=Math.sin(Math.PI*u), sway=Math.sin(u*15)*w
    pivot.rotation.x+=.14*sway
    lean(spine,v().set(0,0,1),-.55*w)
    lean(spine,v().set(1,0,0),.22*sway)
    character.getObjectByName('upperarm_l').rotateX(-.8*w+.3*sway)
    character.getObjectByName('upperarm_r').rotateX(-.8*w-.3*sway)
  }
  const h=p.free?p.floor:ground(p.x,p.z)
  sh.visible=h> -8&&!p.rail;sh.position.set(p.x,h+.016,p.z)
  sh.rotation.set(terrainRoll,-p.dir,Math.atan(p.free?p.slope:grade(p.x,p.z)),'YZX')
  sm.opacity=.76/(1+Math.max(0,p.y-h)*4)
 }
}
export {rigged}
