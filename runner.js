import * as T from 'three'
import {curve, smooth, height, lane, pierLevel} from './parkour.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion()
const {PI,sin,cos,max,min,sqrt}=Math,tau=PI*2
const Z=V(0,0,1),Y=V(0,1,0)
const plus=(a,b,t)=>a+(b-a)*t
// Ready Player Me Run.fbx, sampled at 30 Hz relative to the hips.
// Align initial right foot contact with the start of the procedural stride.
// Retain IK for planted shoes and obstacle contact on the Amine rig.
const runClip=[[[-0.091,-0.263,-0.218],[0.035,-0.736,-0.138],[-0.353,0.021,0.126],[0.198,-0.005,0.333]],[[-0.095,-0.338,-0.103],[0.043,-0.71,-0.304],[-0.382,0.102,0.008],[0.16,0.111,0.484]],[[-0.092,-0.42,-0.016],[0.063,-0.687,-0.465],[-0.38,0.174,-0.091],[0.143,0.226,0.549]],[[-0.086,-0.526,0.099],[0.088,-0.679,-0.567],[-0.368,0.213,-0.155],[0.136,0.286,0.561]],[[-0.091,-0.645,0.24],[0.087,-0.627,-0.637],[-0.365,0.205,-0.17],[0.125,0.266,0.547]],[[-0.107,-0.736,0.322],[0.058,-0.539,-0.66],[-0.369,0.144,-0.142],[0.127,0.173,0.49]],[[-0.109,-0.784,0.275],[0.035,-0.433,-0.601],[-0.358,0.051,-0.069],[0.181,0.064,0.37]],[[-0.085,-0.8,0.124],[0.045,-0.342,-0.457],[-0.323,-0.036,0.067],[0.282,0.015,0.188]],[[-0.071,-0.784,-0.053],[0.074,-0.29,-0.275],[-0.267,-0.06,0.276],[0.371,0.078,0.016]],[[-0.066,-0.758,-0.231],[0.092,-0.289,-0.12],[-0.205,0.023,0.49],[0.413,0.2,-0.104]],[[-0.075,-0.731,-0.41],[0.09,-0.354,-0.021],[-0.151,0.156,0.612],[0.41,0.309,-0.197]],[[-0.088,-0.705,-0.532],[0.079,-0.464,0.083],[-0.101,0.253,0.655],[0.382,0.366,-0.261]],[[-0.104,-0.64,-0.622],[0.073,-0.584,0.235],[-0.053,0.27,0.661],[0.358,0.377,-0.286]],[[-0.077,-0.526,-0.698],[0.084,-0.687,0.394],[-0.019,0.198,0.63],[0.342,0.342,-0.293]],[[-0.054,-0.393,-0.709],[0.102,-0.754,0.472],[-0.026,0.09,0.561],[0.327,0.263,-0.285]],[[-0.047,-0.282,-0.639],[0.099,-0.791,0.41],[-0.08,-0.004,0.465],[0.305,0.154,-0.239]],[[-0.057,-0.222,-0.513],[0.054,-0.8,0.243],[-0.167,-0.054,0.342],[0.277,0.038,-0.117]],[[-0.077,-0.222,-0.355],[0.034,-0.774,0.047],[-0.26,-0.044,0.223],[0.249,-0.032,0.102]]]
function recordedStride(stride,channel){
 const f=(stride/tau*runClip.length+6)%runClip.length
 const a=runClip[Math.floor(f)][channel],b=runClip[(Math.floor(f)+1)%runClip.length][channel]
 const u=f-Math.floor(f)
 return V(plus(a[2],b[2],u),plus(a[1],b[1],u),-plus(a[0],b[0],u))
}
// Ankle keys in forward metres, height and pitch. A support foot travels
// backward at the speed of the ground for the first 22% of its stride.
const gait=[
 [0,.282,.079,.035],[.075,.042,.076,0],[.15,-.198,.082,-.028],
 [.225,-.438,.166,-.51],[.31,-.598,.365,-1.15],[.405,-.51,.591,-1.38],
 [.52,-.223,.619,-1.26],[.63,.065,.473,-.99],[.73,.322,.32,-.55],
 [.835,.506,.212,-.12],[.925,.466,.136,.15],[1,.282,.079,.035]
]
function strideAt(t){
 let i=0
 while(i<gait.length-2&&t>gait[i+1][0])i++
 const a=gait[i],b=gait[i+1],l=gait[i-1]||gait.at(-2),r=gait[i+2]||gait[1]
 const span=b[0]-a[0],f=(t-a[0])/span
 function axis(j){
   const m=i===0&&j===1?-3.2:(b[j]-l[j])/(b[0]-l[0]+(i?0:1))
   const n=i===gait.length-2&&j===1?-3.2:(r[j]-a[j])/(r[0]-a[0]+(i===gait.length-2?1:0))
   return plus(a[j],b[j],f*f*(3-2*f))+span*f*(1-f)*((1-f)*m-f*n)
 }
 return [axis(1),max(.076,axis(2)),axis(3)]
}
const pos=b=>b.getWorldPosition(V()),rotation=b=>b.getWorldQuaternion(Q())
function orient(b,q){b.quaternion.copy(rotation(b.parent).invert().multiply(q))}
export function solve(a,b,c,target,pole){
 const A=pos(a),B=pos(b),C=pos(c)
 const ab=B.clone().sub(A),bc=C.clone().sub(B),u=ab.length(),v=bc.length()
 const axis=target.clone().sub(A),d=min(u+v-.001,max(.042,axis.length()));axis.normalize()
 const along=(u*u-v*v+d*d)/(2*d),reach=sqrt(max(0,u*u-along*along))
 const perp=pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const mid=A.clone().addScaledVector(axis,along).addScaledVector(perp,reach)
 const aq=rotation(a),bq=rotation(b)
 orient(a,Q().setFromUnitVectors(ab.normalize(),mid.clone().sub(A).normalize()).multiply(aq))
 orient(b,Q().setFromUnitVectors(bc.normalize(),target.clone().sub(mid).normalize()).multiply(bq))
}
export function runner(body,frame,pivot,model,shadow,keys,rest,origin){
 const bone=name=>model.getObjectByName(name),hip=bone('pelvis')
 const upper=bone('spine_02'),head=bone('head'),neck=bone('neck_01')
 const parts=[1,-1].map(s=>{
   let slot=n=>bone(n+(s>0?'_r':'_l'))
   const ankle=slot('foot')
   return {s,foot:rotation(ankle),knuckle:slot('middle_01'),leg:[slot('thigh'),slot('calf'),ankle],arm:[slot('upperarm'),slot('lowerarm'),slot('hand')]}
 })
 return function run(p,t){
  const a=p.action,id=a?.id??-1,u=a?.t||0,air=sin(u*PI)
  const w=a?smooth(0,.192,u)*smooth(1,.79,u):0
  const r=p.runSpeed*(1-w),stride=p.step,breath=sin(t*3.4)*.005*(1-r)
  const load=a?(a.loaded?1-smooth(0,.13,u):0):p.free&&p.vault?smooth(1.3,.06,(p.vault.x-p.x)/cos(p.dir)-p.vault.lead):p.walking&&p.next?smooth(1.04,.04,p.next.x-p.next.lead-p.x):0
  const absorb=smooth(0,.077,p.landing)*smooth(.314,.087,p.landing)
  const settle=smooth(.66,.9,u)*smooth(1,.9,u)
  const followThrough=smooth(.014,.136,p.landing)*smooth(.364,.145,p.landing)
  const bend=(p.free?p.bank*.48:p.dir)*r
  const swingSide=cos(stride-.61)*r
  let h=.943+breath-r*(.047+.046*cos(stride*2-1.33))-.104*absorb-.104*load
  let lean=.041+.274*r+.30*absorb+.31*load,turn=.137*swingSide,bank=0,tilt=0,tumble=0,twist=0,side=0,tuck=0
  const hang=a?.type==='high'?smooth(.07,.34,u)*smooth(.77,.58,u):0
  switch(id){
    case 0:h-=.117*air;lean+=.44*air;break
    case 1:{
      const f=smooth(.32,.968,u)
      tumble=-tau*f
      tuck=smooth(.245,.46,u)*smooth(.986,.8,u)
      h-=.539*tuck;lean+=1.01*tuck;bank=.41*tuck;break
    }
    case 2:h-=.286*w;lean+=(1.66-.82*smooth(.36,.71,u))*w;break
    case 3:h-=.29*w;lean+=.49*w;bank=1.04*air;break
    case 4:h-=.477*w;lean-=.85*w;break
    case 5:h-=.395*w;turn+=.76*air;bank=1.13*air;lean-=.39*w;break
    case 6:bank=-.34*w;lean+=.23*w;break
    case 7:bank=-.48*w;turn-=.48*air;break
    case 8:case 9:lean+=.64*smooth(.45,.75,u)*smooth(1,.78,u);h-=.23*air*smooth(.4,.68,u);break
    case 10:h-=.515*w;lean-=1.10*w;break
    case 11:tilt=.98*sin(PI*(min(1,max(0,(u-.19)/.59))-.5))*w;lean-=.05*w;break
    default:if(id>=12){
      const f=id===15?smooth(.236,.953,u):smooth(.044,.949,u)
      tuck=smooth(.0,.24,f)*smooth(1,.78,f)
      h-=.137*tuck
      if(id===14)side=tau*f
      else tumble=(id===12?-1:1)*tau*f
      if(id===17){twist=tau*f;side=.96*tuck}
      if(id===16)bank=.17*air
      if(id===15)bank=-.46*w
      lean+=(id===16?.33:1.01)*tuck
    }
  }
  // Draw the legs up before contact. Hips absorb before shoulders and
  // hands so the landing reads through the whole body.
  h-=.053*settle+.042*Math.abs(bend)
  lean+=.134*settle+.094*followThrough
  body.rotation.set(0,-p.dir*(p.free?1:1-w),0);body.position.set(p.x,p.y,p.z)
  frame.position.set(0,h,0);frame.rotation.set(side,twist,tumble+tilt,'ZXY')
  pivot.position.set(0,-h,0);pivot.rotation.set(0,0,0)
  if(p.crash)frame.rotation.z-=.84*(1-p.crash/.78)
  model.rotation.y=PI/2+turn
  for(let i=0;i<keys.length;i++)keys[i].quaternion.copy(rest[i])
  hip.position.copy(origin);hip.position.y=h
  hip.position.z+=.028*r*cos(stride-.7)+.106*bend
  hip.rotateX(lean*.29);upper.rotateX(lean*.71);upper.rotateZ(-bank)
  // Pelvis rotates with the driving leg. The shoulders counter-rotate.
  upper.rotateY(-.298*swingSide);neck.rotateY(.115*swingSide)
  upper.rotateZ(.061*r*sin(stride-.7)-bend*.43)
  neck.rotateX(-lean*.29);head.rotateX(-lean*.32+.104*followThrough)
  head.rotateZ(.23*bend-.044*r*sin(stride-.7))
  head.rotateY(-.29*bend+.049*r*sin(stride-.61))
  const local=rotation(pivot)
  const world=(x,y,z)=>pivot.localToWorld(V(x,y,z))
  const rot=(x,y,z)=>V(x,y,z).applyQuaternion(local)
  const pin=(x,y,z)=>pivot.worldToLocal(V(x,y,z))
  for(const {s,leg,arm,foot,knuckle} of parts){
   const step=stride+(s>0?0:PI),k=cos(step+.382)
   const [fx,fy,pitch]=strideAt((step%tau+tau)%tau/tau)
   const baseFoot=V(plus(.012,fx,r),plus(.076,fy,r),s*(.119-.045*r+.026*r*sin(step)))
   const drive=.5-.5*k
   const swing=p.runSpeed
   const baseHand=V(plus(.081,-.156+.598*drive,swing)-.195*load+.084*settle,
     plus(.967,1.057+.302*drive*drive-.067*sin(step),swing)-.113*followThrough-.14*load,
     s*(.253+swing*(.044-.147*drive)+.119*followThrough+.107*settle)+.118*bend)
   if(r>.001){
     const index=s>0?0:1,phase=(step/tau+1)%1
     const swingFoot=recordedStride(stride,index)
     swingFoot.y+=h
     swingFoot.y=max(.083,swingFoot.y)
     const lift=smooth(.21,.37,phase)*smooth(.97,.76,phase)
     baseFoot.lerp(swingFoot,.54*lift*r)
     const swingHand=recordedStride(stride,index+2)
     swingHand.y+=h+.055
     swingHand.z=s*max(.21,Math.abs(swingHand.z))
     baseHand.lerp(swingHand,.78*r)
   }
   let F=V(.21*s,.28,.15*s),H=V(.22,1.23,.49*s)
   let toe=r*pitch,blend=w
   let support=0
   const reach=(x,y,z,m=1)=>{support=m;H.lerp(pin(x,y,z),m)}
   switch(id){
    case 0:{
      const press=smooth(.22,.67,u),reach=smooth(.52,.87,u)
      F.set(plus(.054+.21*s,.399,press),.19+.23*air-.255*reach,.11*s)
      H.set(.51-.29*reach,1.61-.63*press+.22*reach,s*(.205+.19*press))
      toe-=.58*w*(1-press);break
    }
    case 1:
      F.set(.21*s,.22,.13*s);H.set(.37,1.29,.22*s)
      F.lerp(V(.145,.26,.13*s),tuck);H.lerp(V(.29,.58,.18*s),tuck);break
    case 2:case 3:case 4:case 5:{
      const ph=smooth(.2,.695,u)
      if(id===2){F.set(plus(-.655,.48,ph),.275+.235*air,.128*s);H.set(.44,.91,.22*s)}
      if(id===3){F.set(plus(-.51,.41,ph)+s*.134,.31+(.16+s*.06)*air,.49+.13*s);H.set(-.14*s,1.35,.52*s)}
      if(id===4){F.set(.63,.448+.215*air,.147*s);H.set(-.32,.84,.225*s)}
      if(id===5){F.set(.435+.226*s,.34+.19*air+.324*smooth(.42,.23,u),.434+s*.21);H.set(-.27*s,1.21,.41*s)}
      const catchTime=[.356,.425,.555,.508][id-2]
      const palm=smooth(catchTime-.22,catchTime-.068,u)*smooth(catchTime+.192,catchTime+.065,u)
      if(id===2||id===4||s===-1){
        const side=s*(id===5||id===3?.082:.239),dx=id===4?.116:-.05
        if(p.vault)reach(a.x+dx*cos(p.dir)-side*sin(p.dir),1.021,p.z+(a.x-p.x)*Math.tan(p.dir)+side*cos(p.dir)+dx*sin(p.dir),palm)
        else reach(a.x+dx,1.021,lane+side,palm)
      }
      break
    }
    case 6:case 7:{
      const strideWall=id===6?sin(u*PI*4+s*PI/2):s
      F.set(.275*strideWall,.35-.155*strideWall,.167*s)
      H.set(.125-.32*strideWall,1.32-strideWall*.18,s*.366)
      if(id===6||s===-1){
       const weight=id===7?smooth(.19,.34,u)*smooth(.56,.416,u):smooth(-.65,.18,strideWall)
       const plant=id===7?.37:s>0?(u<.25?.07:.51):u<.5?.26:.739
       const footX=id===6?max(-.33,min(.33,(plant-u)*(a.lead+a.out))):.04
       F.lerp(V(footX,.406,lane-1.418-p.z),weight);toe-=weight*.26
      }
      break
    }
    case 8:case 9:{
      const drive=smooth(.39,.642,u)*smooth(.845,.691,u)
      F.set(.045+.054*hang,.125,.128*s)
      F.y+=.25*hang+s*.11*hang
      if(s>0)F.lerp(V(-.323,.038,.16),drive)
      const up=smooth(.51,.71,u)*smooth(.94,.766,u)
      if(s<0)F.lerp(V(.374,.55,-.139),up)
      H.set(.355,1.32,.228*s)
      const at=id===8?.25:.38
      reach(a.x+.031,height(a)+.048,lane+.208*s,smooth(.08,at,u)*smooth(.894,.705,u))
      break
    }
    case 10:
      F.set(.62,.106,.13*s);H.set(-.016,1.07,.22*s)
      reach(a.x,1.234,lane+.23*s,smooth(.23,.41,u)*smooth(.77,.615,u));break
    case 11:
      const kick=sin((u-.402)*PI*2.1)
      F.set(.152+.175*s+.34*kick,.184+.064*s+.102*kick*kick,.14*s);H.set(.26,1.87,.23*s)
      reach(a.x,2.464,lane+.219*s,smooth(.095,.241,u)*smooth(.837,.718,u));break
    default:if(id>=12){
      const open=smooth(.62,.906,u)
      F.set(plus(.026+s*.23,.148,open),.183-.065*open,.125*s)
      H.set(.31,1.81-.69*open,(.214+.317*open)*s)
      const split=id===16||id===17
      F.lerp(V(split?.54*s:.174,split?.38+s*.186:.476,.13*s),tuck)
      H.lerp(V(.395,.733,.197*s),tuck)
      toe-=.58*tuck
      if(id===15&&s<0)F.lerp(V(.12,.43,-.52),smooth(.08,.23,u)*smooth(.39,.28,u))
      if(id===17&&s>0)H.z+=.32*tuck
    }
   }
   if(p.foot&&!p.vault&&s>0)baseHand.set(.067-.102*k*r,.83+.039*r,.342)
   const ft=baseFoot.lerp(F,blend),hand=baseHand.lerp(H,blend)
   if(p.free&&p.on){
    const contact=1-smooth(.095,.37,ft.y)
    ft.y+=max(-.17,min(.27,ft.x*p.slope-ft.z*Math.tan(p.tilt)))*contact
    toe+=Math.atan(p.slope)*contact
   }else if(p.walking&&!a&&p.y>0){
    const level=pierLevel(p.x+ft.x)
    const grade=(pierLevel(p.x+ft.x+.1)-pierLevel(p.x+ft.x-.1))*5
    if(level>=0){ft.y+=level-p.y;toe+=Math.atan(grade)*(1-smooth(.09,.38,ft.y))}
   }
   // The knee points forward while the foot hangs below the hip. With the
   // legs raised in front, "forward" would fold it backwards, so turn the
   // knee toward the upper side of the leg instead.
   const thigh=pivot.worldToLocal(pos(leg[0])),dx=ft.x-thigh.x,dy=ft.y-thigh.y,span=Math.hypot(dx,dy)||1
   const raised=dx>0?smooth(-.6,-.15,dy/span):0
   solve(...leg,world(...ft),rot(plus(1,-dy/span,raised),plus(.054,dx/span,raised),.15*s))
   orient(leg[2],local.clone().multiply(Q().setFromAxisAngle(Z,toe)).multiply(Q().setFromAxisAngle(Y,PI/2+turn-.137*swingSide)).multiply(foot))
   solve(...arm,world(...hand),rot(-.87,-.57,(.18+.21*drive*r+.18*followThrough)*s))
   if(support>.01&&knuckle){
     const from=pos(knuckle).sub(pos(arm[2])).normalize()
     const aim=id===11||id===10?V(.93,.37,0):V(id===4?-.94:.94,-.33,.02*s)
     const correction=Q().setFromUnitVectors(from,aim.normalize())
     orient(arm[2],Q().slerp(correction,support*w).multiply(rotation(arm[2])))
   }
  }
  const floor=p.free?p.floor:pierLevel(p.x)
  shadow.visible=floor>=0;shadow.position.set(p.x,max(0,floor)+.015,p.z);shadow.rotation.set(0,0,0)
  shadow.material.opacity=.65/(1+max(0,p.y-floor)*3)
 }
}
