import {clamp,mix,ground,smooth,lip,grade} from './ride.js'
import {hurdles} from './crossover.js'
import {terrain,pods} from './plaza.js'
import {pierLevel,stations} from './parkour.js'
import {Vector3} from 'three'
import {eyeCamera} from './first-person.js'
const {cos,sin,exp,abs,max,min,tan,atan,PI}=Math
const defaults={lens:49,range:100,height:0,offset:0,turn:6,rise:5,eyeFov:76}
export const angles=['Rear','Side','Wide','Low','First person']
export const FIRST=angles.length-1
export function makeCamera(camera,setView,resize){
 const $=id=>document.getElementById(id)
 const opts={...defaults,quality:1}
 try{
  const saved=JSON.parse(localStorage.getItem('casa-lens-3'))
  for(const k in opts)if(Number.isFinite(saved?.[k]))opts[k]=saved[k]
 }catch{}
 const save=()=>{try{localStorage.setItem('casa-lens-3',JSON.stringify(opts))}catch{}}
 const sliders=[['lens','Field of view',38,68,1,'°'],['range','Distance',80,150,5,'%'],['height','Height',-40,100,5,' cm'],['offset','Offset',-18,18,1,'%'],['turn','Turn follow',0,10,1,''],['rise','Vertical follow',0,10,1,'']]
 sliders.push(['eyeFov','First-person FOV',60,94,1,'°'])
 const inputs=[],labels=[]
 const eyes=eyeCamera(camera)
 for(const [key,name,min,max,step,unit] of sliders){
   const label=document.createElement('label')
   label.innerHTML='<span>'+name+'</span><output></output><input aria-label="'+name+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'">'
   const input=label.querySelector('input'),out=label.querySelector('output')
   const sync=()=>{input.value=opts[key];opts[key]=+input.value;out.value=opts[key]+unit}
   inputs.push(sync);sync()
   input.oninput=()=>{opts[key]=+input.value;sync();save()}
   $('lensSliders').append(label)
   labels.push([key,label])
 }
 const modes=angles.map((name,i)=>{
   const b=document.createElement('button')
   b.textContent=name;b.onclick=()=>setView(i)
   $('angles').append(b);return b
 })
 const mark=(i,park=false)=>{
   modes[FIRST].hidden=!park
   modes.forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',j===i)})
   for(const [key,label] of labels)label.hidden=i===FIRST?!['eyeFov','turn','rise'].includes(key):key==='eyeFov'
 }
 mark(0)
 $('lensReset').onclick=()=>{Object.assign(opts,defaults);inputs.forEach(f=>f());setView(0);save()}
 $('quality').value=opts.quality
 $('quality').onchange=()=>{opts.quality=+$('quality').value;save();resize()}
 let boom,zoom,yaw,range,high,base,lift,speed,vertical,look,center,offset,wall,angle
 const aim=new Vector3()
 function follow(dt,p,view,orbit,raise,reset,replay,tripod){
  if(p.walking&&view===FIRST)return eyes(dt,p,opts,orbit,raise,reset)
  const ease=(a,b,k)=>reset||a===undefined?b:mix(a,b,1-exp(-dt*k))
  const {x,z}=p,side=view===1,wide=view===2,low=view===3
  const mobile=camera.aspect<1,narrow=clamp((1.25-camera.aspect)/.68)
  const walk=p.walking||p.foot&&!p.vault
  const review=replay?clamp(540/innerHeight,.6,1.55):0
  const stair=p.walking||p.free?0:smooth(lip-8,lip,x)*smooth(lip+8,lip+2,x)
  const contact=p.wall?smooth(0,.32,p.wall.t)*smooth(1,.68,p.wall.t):0
  wall=ease(wall,contact,21)
  speed=ease(speed,clamp(p.v/19),4)
  const slope=p.walking?0:clamp(-(p.free?p.slope:grade(x,z))*1.3)
  const transfer=!p.free&&x< -5.74&&p.jump?1:0
  lift=ease(lift,transfer,6)
  // Follow travel direction independently of deck spins, carves and foot pushes.
  const wantedYaw=p.free?(side?1.34:0)-p.dir:side?1.34-.35*wall-p.dir*.16:-p.dir
  yaw=ease(yaw,wantedYaw,2+1.28*opts.turn)
  const height=(wide?2.77:side?1.13:low?.86:p.free?1.68:1.99)+opts.height*.01+(walk?.28:0)
  high=ease(high,height+.19*speed+.72*stair+1.12*slope+lift*(side?.42:1.1),6)
  const fov=opts.lens+(p.free?6+speed*7+Math.max((p.fast||0)*3,Math.min(1,(p.boost||0)*2)*4):speed*3.6)+lift*2.3+(p.rush?9:0)+(wide?4:0)+(mobile?6:0)
  camera.fov=ease(camera.fov,fov,6)
  // Guard the full head-to-wheel silhouette at narrow lens settings.
  const safe=(1.24+.19*review+.14*walk+.16*wall)/tan(camera.fov*PI/360)
  const dist=(side?3.57:wide?4.93:low?3.24:3.69)+(walk?.37:0)+.26*speed+.42*stair+1.05*lift
  range=ease(range,max(safe,dist*opts.range*.01)+.37*narrow+.92*review+.86*wall,6.5)
  // Keep the horizon level through short pops. Follow large drops and ledges.
  const air=p.jump||p.action||p.wall
  const floor=p.free?p.floor:p.walking?pierLevel(x):ground(x,z)
  const y=air&&!transfer&&floor>=-1&&p.y>floor?mix(floor,p.y,.42+.044*opts.rise):p.y
  const rate=6+opts.rise*1.32
  base=clamp(ease(base,y,rate),p.y-(air?.43:.23),p.y+.39)
  vertical=clamp(ease(vertical,y,rate+3),p.y-(air?.31:.18),p.y+.27)
  const a=yaw+orbit,arm=range*cos(raise)
  let cx=x-cos(a)*arm,cz=z+sin(a)*arm+(side?.52:0)*wall
  let cy=base+high+range*sin(raise)
  // Read the grade ahead of the board. The boom swings up over a drop,
  // widens for long transfers, then lowers as the wheels meet the ground.
  const chase=(p.free||p.route===1||p.route===0&&x>96)&&view===0&&(!p.foot||p.vault)
  if(chase){
    const ahead=p.free?terrain(x+cos(p.dir)*5,z+sin(p.dir)*5):ground(x+5,z)
    const descent=air?0:clamp((floor-(ahead< -8?floor:ahead))/5,0,1.4)
    const steep=air?0:Math.atan(.66*descent+.67*slope)
    const j=p.jump
    const progress=j?clamp(j.age/(j.total||1)):0
    const arc=j?smooth(.52,1.6,j.total||0)*smooth(.03,.56,progress)*smooth(1,.78,progress):0
    const pull=j?smooth(.5,1.48,j.total||0)*smooth(0,.36,progress)*smooth(1,.86,progress):0
    const lowPoint=p.on&&p.pitch>.28?.11:0
    const crouch=p.on?smooth(.27,.03,p.landing):0
    boom=ease(boom,.158+.88*steep+1.06*arc-lowPoint-.04*crouch,5.1+.62*opts.rise)
    zoom=ease(zoom,1.83*pull+.53*steep,5)
    const theta=clamp(boom+raise,-.25,1.37)
    const radius=range+zoom
    cx=x-cos(a)*radius*cos(theta);cz=z+sin(a)*radius*cos(theta)
    cy=base+.95+radius*sin(theta)+opts.height*.01
  }
  // Keep the chase camera inside the promenade and clear of the wallride surface.
  if(!p.free&&!p.walking&&cx>=-5.75&&abs(orbit)<.035){
    cz=clamp(cz,min(z,-3.1),max(z,4.95))
    if(cx>=3.9&&cx<=13.8)cz=max(cz,-.63)
  }
  if(p.free){
    // Stay on the rider side of tree trunks, and lift the boom over crests.
    const dx=cx-x,dz=cz-z,d2=dx*dx+dz*dz
    let closest=1
    for(const [px,pz] of pods){
      const u=clamp(((px-x)*dx+(pz-z)*dz)/d2)
      if(Math.hypot(px-x-u*dx,pz-z-u*dz)<.68)closest=min(closest,max(.42,u-.17))
    }
    cx=x+dx*closest;cz=z+dz*closest
    for(let f=.25;f<1;f+=.125){
      const mound=terrain(mix(x,cx,f),mix(z,cz,f))
      cy=max(cy,vertical+1+(mound+.45-vertical-1)/f)
    }
  }
  cy=max(cy,(p.free?terrain(cx,cz):p.walking?pierLevel(cx):ground(cx,cz))+.42)
  // Lift above an obstacle when it passes between the athlete and the camera.
  let clearance=0
  if(p.free){
   for(const [hx,hz] of hurdles){
    const travel=(x-hx)*cos(p.dir)+(z-hz)*sin(p.dir)
    const across=(z-hz)*cos(p.dir)-(x-hx)*sin(p.dir)
    if(abs(across)>3.1)continue
    clearance=max(clearance,1.27*smooth(-3.2,1.2,travel)*smooth(6,2.3,travel)*smooth(3.1,1.8,abs(across)))
   }
  }
  if(p.walking){
   for(const m of stations){
    const along=(m.x-x)/(cx-x)
    if(!(along>0&&along<1))continue
    if(abs(mix(z,cz,along)+16)>1.97)continue
    if(m.type==='high'||m.type==='vault'){
     const top=m.type==='high'?(m.id===8?1.77:1.49):.96
     clearance=max(clearance,top+.54-cy)
    }
   }
  }
  angle=ease(angle,clearance,14)
  if(!tripod)camera.position.set(cx,cy+angle,cz)
  const descent=p.jump?clamp(-p.vy*.093)*clamp((p.y-floor)*.42):0
  look=ease(look,chase?.087+.14*slope:(side?0:1)*((p.free?.68:.25)*slope+.12*stair+.21*lift+.72*descent),6)
  center=ease(center,(side?.88:1.035)+(walk?.045:0)-.59*wall-.31*review-look,15)
  aim.set(x,vertical+center,z+(side?.56:0)*wall)
  camera.lookAt(aim)
  offset=ease(offset,(side?.33:wide?.55:1)*(1-narrow*.65)*opts.offset*.01,7)
  const margin=tripod?0:offset
  camera.setViewOffset(1000*camera.aspect,1000,margin*1000*camera.aspect,chase?-(24+46*speed):mobile?.025*1000:-28,1000*camera.aspect,1000)
 }
 return {follow,mark,opts}
}
