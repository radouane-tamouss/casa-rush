import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {rigged} from './amine.js'
import {terrain} from './plaza.js'
import {ride} from './ride.js'

// Non-colliding local skaters. Evaluate each loop from simulation time so
// scrubbing replays works without storing additional skeletons.
export function locals(scene,model,deck,data,low){
 const entries=[]
 const colors=[0x3889b2,0xf8e3b4,0x393c49]
 for(let i=0;i<(low?2:3);i++){
   const group=new T.Group(),rider=clone(model),board=deck.clone()
   scene.add(group)
   const pose=rigged(group,rider,board,data)
   rider.traverse(o=>{
     if(!o.isMesh)return
     // Skip secondary seams and individual curls at background distances.
     if(/^(03_|04_|05_|06_)/.test(o.name)&&!o.name.endsWith('_1'))o.visible=false
     if(o.name.startsWith('05_')&&o.visible){
      o.material=o.material.clone()
      o.material.color.set(colors[i])
      o.material.onBeforeCompile=s=>{
       s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#ifdef USE_MAP\n diffuseColor.rgb*=.36+texture2D(map,vMapUv).r*.8;\n#endif')
      }
     }
   })
   group.traverse(o=>{if(o.isMesh)o.castShadow=!low})
   const p=ride(()=>{}).p
   p.free=true;p.pumping=0;p.v=6;p.kick=1
   entries.push({group,p,pose})
 }
 return (player,time,camera,quality)=>{
   entries.forEach(({group,p,pose},i)=>{
    group.visible=false
    if(!player.free||!quality)return
    const u=time*(i===2?.32:.245)+[.45,2.74,.95][i],s=Math.sin(u),c=Math.cos(u)
    const rx=[21,16,13][i],rz=[1.32,2,7.4][i]
    p.x=[-7,21,-18][i]+rx*s
    p.z=[-5.2,31.5,-22][i]+rz*c
    const dx=p.x-camera.position.x,dz=p.z-camera.position.z
    const d=Math.hypot(dx,dz)
    if(d>59||d<3.5||Math.hypot(p.x-player.x,p.z-player.z)<1.9)return
    const dir=camera.getWorldDirection(new T.Vector3())
    if(dx*dir.x+dz*dir.z< -1)return
    p.dir=Math.atan2(-rz*s,rx*c)
    const a=Math.cos(p.dir),b=Math.sin(p.dir)
    p.floor=p.y=terrain(p.x,p.z)
    p.slope=(terrain(p.x+a*.18,p.z+b*.18)-terrain(p.x-a*.18,p.z-b*.18))/.36
    p.pitch=Math.atan(p.slope);p.bank=-.49
    p.tilt=-Math.atan((terrain(p.x-b*.18,p.z+a*.18)-terrain(p.x+b*.18,p.z-a*.18))/.36)
    p.phase=(time*1.28+i*.4)%1
    p.kick=i<2&&Math.abs(c)>.56?1:0
    const j=((time+1.49*i)%5.8)/.59
    p.on=j>=1;p.landing=p.on?(j-1)*.59:1
    p.jump=p.on?null:{age:.59*j,total:.59,code:i===0?'KeyJ':null,flipAge:.59*j,flipLen:.54}
    if(!p.on){p.y+=2.5*j*(1-j);p.kick=0}
    group.visible=true;pose(p,time)
   })
 }
}
