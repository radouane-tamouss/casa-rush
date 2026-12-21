import * as T from 'three'
import {mural} from './waterfront.js'
import {harbor} from './pier-life.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {lane,stations,pierEnd,height,smooth} from './parkour.js'
export function makePier(scene,concrete,plaster,normal){
 const pier=new T.Group(),street=new T.Group()
 const crosspieces=[]
 scene.add(pier,street)
 const color=c=>new T.MeshStandardMaterial({color:c,roughness:.66})
 const teal=color(0x08746f),navy=color(0x12323b),white=color(0xfff0ce),blue=color(0x114c94),sun=color(0xf47b32),green=color(0xc8ef54)
 const stone=new T.MeshStandardMaterial({color:0xf4f5f3,map:concrete,normalMap:normal,normalScale:new T.Vector2(.33,.33),roughness:.77})
 stone.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 surface;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n surface=position;')
  s.fragmentShader='varying vec3 surface;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 q = surface.xz;
    vec2 grid=q*vec2(1.05,1.72);
    grid.x+=.5*mod(floor(grid.y),2.);
    float block=fract(sin(dot(floor(grid),vec2(26.,39.)))*456.42);
    vec2 grout=abs(fract(grid)-.5);
    float seam=1.-smoothstep(.485,.5,max(grout.x,grout.y));
    vec3 pavement=mix(texture2D(map,q*.22).rgb,vec3(.41,.37,.34),.52);
    vec3 tone = mix(vec3(1.,.92,.78),vec3(.72,.83,.89),smoothstep(-42.,-32.,q.x)*smoothstep(24.,12.,q.x));
    tone=mix(tone,vec3(.59,.76,.82),smoothstep(78.,84.,q.x)*(1.-smoothstep(178.,190.,q.x)));
    diffuseColor.rgb*=pavement*tone*(.76+.24*seam)*(.78+.26*block)*(1.-.36*smoothstep(1.8,2.71,abs(q.y)));
  `)
 }
 // Four hand-painted ceramic panels, reused on vaults and climbing walls.
 const tileMaterials=['#15637a','#bb583d','#164082','#257e64'].map((ink,i)=>{
  const c=document.createElement('canvas');c.width=c.height=256
  const p=c.getContext('2d')
  p.fillStyle=ink;p.fillRect(0,0,256,256)
  p.strokeStyle='#e9e0c4';p.lineWidth=7
  p.translate(128,128)
  for(let j=0;j<8;j++){
   p.rotate(Math.PI/4)
   p.fillStyle=j%2?'#f2ad47':'#f9ebd2'
   p.beginPath();p.moveTo(58,0);p.lineTo(94,18);p.lineTo(114,0);p.lineTo(94,-18);p.closePath();p.fill()
   p.strokeRect(-47,-47,94,94)
  }
  p.fillStyle='#efa844';p.fillRect(-19,-19,38,38)
  p.lineWidth=4;p.strokeRect(-127,-127,254,254)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
  return new T.MeshStandardMaterial({map,roughness:.44,bumpMap:plaster,bumpScale:.03})
 })
 function frieze(x,y,w,h,i){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*Math.round(w/h),uv.getY(j))
  add(tileMaterials[i],g.rotateY(-Math.PI/2).translate(x,y,0))
 }
 for(const m of [teal,navy,white]){m.bumpMap=plaster;m.bumpScale=.042;m.roughness=.78}
 const batch=new Map()
 function add(m,g){if(!batch.has(m))batch.set(m,[]);batch.get(m).push(g)}
 function box(m,x,y,z,l,h,w,r=0){
  let g=new T.BoxGeometry(l,h,w)
  if(m===stone){let uv=g.attributes.uv
   for(let i=0;i<uv.count;i++){
    const n=g.attributes.normal
    uv.setXY(i,uv.getX(i)*(Math.abs(n.getX(i))?w:l)/4,uv.getY(i)*(Math.abs(n.getY(i))?w:h)/4)
   }
  }
  add(m,g.rotateZ(r).translate(x,y,z))
 }
 function bar(m,x,y,z,h,r,along=false){
  let g=new T.CylinderGeometry(r,r,h,12)
  if(along)g.rotateX(Math.PI/2)
  add(m,g.translate(x,y,z))
 }
 function flush(group){
  for(const [m,list] of batch){
   const mesh=new T.Mesh(mergeGeometries(list),m)
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  }
  batch.clear()
 }
 function gradientMark(x,y,z){
   for(const k of [-1,1])add(green,new T.BoxGeometry(.52,.014,.12).rotateY(.58*k).translate(x,y,z+k*.133))
 }
 function panel(group,text,x,y,z,w,h,angle){
   const c=document.createElement('canvas');c.width=1024;c.height=176
   const a=c.getContext('2d');a.fillStyle='#113439';a.fillRect(0,0,c.width,c.height)
   a.fillStyle='#daff6a';a.fillRect(0,0,20,c.height);a.font='italic 900 102px Arial';a.textAlign='center';a.fillText(text,522,124,940)
   const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
   const label=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,toneMapped:false}))
   label.rotation.y=angle;label.position.set(x,y,z);group.add(label)
 }
 box(teal,10.55,1.04,-1.168,12.42,2.08,.24)
 for(let i=0;i<3;i++)box(i===1?white:blue,10.55,.13+i*.1,-1.042,12.4,.095,.014)
 box(white,10.55,2.11,-1.168,12.54,.09,.34)
 mural(street,plaster)
 flush(street)
 street.scale.x=.747;street.position.x=4.34*(1-street.scale.x)
 pier.position.z=lane
 harbor(pier,plaster,pierEnd)
 let last=-99
 function pavement(lo,hi){
   box(navy,(lo+hi)/2,-.32,0,hi-lo,.38,5.58)
   const n=Math.ceil((hi-lo)/2)
   for(let i=0;i<n;i++){
     const l=(hi-lo)/n,x=lo+(i+.5)*l
     box(stone,x,-.097,0,l-.012,.194,5.36)
   }
   for(let k of [-1,1]){
    box(navy,(lo+hi)/2,-.073,2.7*k,hi-lo,.16,.31)
    box(white,(lo+hi)/2,.006,2.53*k,hi-lo,.012,.043)
    for(let x=lo+.5;x<hi;x+=4)box(navy,x,-1.2,2.23*k,.54,1.62,.55)
   }
 }
 for(const [index,m] of stations.entries()){
   const {id,x,type}=m
   const gap=({0:[-.90,1.32],6:[-1.66,2.16],9:[-2.18,0],11:[-1.67,1.80]})[id]
   if(gap){
     pavement(last,x+gap[0]);last=x+gap[1]
     for(let d of gap)box(sun,x+d,.006,0,.093,.013,5.62)
   }
   const top=x-m.lead
   box(green,top,.015,0,.067,.014,3.2)
   gradientMark(top-.64,.013,0)
   if(id===0)box(teal,x+1.88,.007,0,.97,.015,1.55)
   if(type==='vault'){
    const paint=[teal,white,navy,blue][id-2]
    box(paint,x,.448,0,.51,.896,3.52)
    frieze(x-.26,.46,3.21,.38,id-2)
    box(navy,x-.26,.078,0,.065,.14,3.51)
    box(white,x,.923,0,.57,.059,3.6)
    box(sun,x-.264,.749,0,.018,.088,3.51)
    for(const k of [-1,1])box(navy,x,.42,1.675*k,.56,.85,.16)
   }
   if(type==='wall'){
    const l=id===6?5.2:3.28
    box(id===7?blue:teal,x,1.23,-1.63,l,2.46,.24)
    box(white,x,2.50,-1.63,l+.05,.08,.34)
    for(let i=0;i<3;i++)box(i===1?white:sun,x,.81+.1*i,-1.50,l,.075,.02)
    panel(pier,m.name.toUpperCase(),x,1.86,-1.49,2.8,.48,0)
   }
   if(type==='bar'){
    const h=id===10?1.24:2.48
    for(let k of [-1,1]){
     const bottom=id===11?-3.6:-.16
     bar(navy,x,(h+.11+bottom)/2,1.68*k,h+.11-bottom,.082)
     if(id===11)box(teal,x,-.51,1.68*k,3.56,.22,.24)
     bar(sun,x,h-.25,1.68*k,.32,.087)
    }
    const rail=sun.clone(),screen=navy.clone()
    for(const m of [rail,screen]){m.transparent=true;m.depthWrite=false}
    bar(rail,x,h,0,3.5,.051,true)
    if(id===10)box(screen,x,1.65,0,.095,.69,3.37)
    crosspieces.push({x,rail,screen})
   }
   if(type==='high'){
     const h=height(m)
    box(id===8?navy:blue,x+1.05,h/2,0,2.10,h,4.5)
    frieze(x-.014,h-.54,4.48,.37,id===8?1:0)
    for(let j=0;j<11;j++)box(teal,x-.01,(h-.81)/2,(j-5)*.41,.044,h-.81,.074)
     box(white,x+1.05,h-.042,0,2.13,.086,4.56)
     box(sun,x-.01,h-.23,0,.025,.097,4.5)
     let r=-Math.atan2(h,2.5)
     box(stone,x+3.35+.09*Math.sin(r),h*.5-.09*Math.cos(r),0,Math.hypot(2.5,h),.18,4.5,r)
   }
   const sx=x+(type==='wall'?-2.48:type==='high'||type==='bar'?-.88:.14)
   if(gap&&sx+.1>x+gap[0]&&sx+.1<x+gap[1]){
    const reach=sx+.1-x-gap[0]
    box(navy,x+gap[0]+reach*.5-.17,-.16,-2.53,reach+.54,.21,.19)
   }
   bar(navy,sx+.1,.55,-2.53,1.53,.042)
   panel(pier,String(index+1).padStart(2,'0')+'  /  '+m.name.toUpperCase(),sx,1.18,-2.48,1.65,.29,-1.19)
   for(const k of [-1,1])box(white,x+2.56,.009,1.99*k,.1,.019,.63)
 }
 pavement(last,pierEnd+12)
 for(let i=0;i<18;i++)for(let j=0;j<2;j++)box((i+j)%2?white:navy,pierEnd+j*.28,.012,(i-8.5)*.30,.28,.024,.30)
 panel(pier,'CASA   /   FINISH',pierEnd-.74,5.65,0,5.2,.91,-Math.PI/2)
 flush(pier)
 function show(walking){pier.visible=walking;street.visible=!walking}
 show.clearSight=(p,cam)=>{
   if(!p.walking)return
   for(const {x,rail,screen} of crosspieces){
     const sign=Math.sign(p.x-cam.position.x)
     const behind=smooth(-.08,.51,(p.x-x)*sign)*smooth(-.38,.14,(x-cam.position.x)*sign)
     rail.opacity=1-.92*behind;screen.opacity=1-.96*behind
   }
 }
 return show
}
