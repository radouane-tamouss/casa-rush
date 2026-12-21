import * as T from 'three'
import {extensionRails,deck,kickers,end,seam,gates} from './boulevard.js'

// The deck and paint use actual race coordinates, so a raised lip, rail,
// stripe or shadow stays aligned with the physics even at the bridge crest.
export function causeway(group,trees,concrete,normal,low){
 const {PI,sin,cos,atan2,hypot}=Math
 const to=end+36
 const atlas=document.createElement('canvas')
 atlas.width=4096;atlas.height=192
 const g=atlas.getContext('2d')
 const ink='#173948',cream='#fff3d9',sea='#187881',orange='#ec622f'
 g.scale(4096/(to-seam),16);g.translate(-seam,5.3)
 function rect(x,z,w,d,c){g.fillStyle=c;g.fillRect(x,z,w,d)}
 rect(seam,-5.3,to-seam,12,'#dbcdbc')
 for(let x=seam;x<to;x+=2.25){
  for(let z=-5.3;z<6.7;z+=1.5){
   rect(x,z,2.25,1.5,'rgba(89,71,55,'+(.05+.046*sin(x*32+z*93))+')')
   rect(x,z,2.25,.05,'#94867a')
   rect(x,z,.056,1.5,'#82796f')
  }
 }
 for(const side of [-1,1]){
  g.save();g.translate(0,.7);g.scale(1,side)
  rect(seam,4.31,to-seam,1.69,ink)
  rect(seam,4.39,to-seam,.05,cream)
  for(let x=seam;x<to;x+=.54){
   rect(x,4.54,.5,.55,(x|0)%2?sea:cream)
   rect(x,5.1,.51,.15,orange)
  }
  g.restore()
 }
 for(const [i,[a,b,c]] of kickers.entries()){
  rect(a,-3.6,c-a,8.6,i%2?'#147780':'#c64e2f')
  rect(a,-2.72,c-a,6.84,i%2?'#326275':'#ce7145')
  for(let j=0;j<3;j++)for(const s of [-1,1]){
   g.save();g.translate(b-1.5-j*1.42,.7);g.rotate(-.59*s)
   rect(-1.87,-.095,1.9,.19,cream);g.restore()
  }
  rect(b-.1,-3.6,.2,8.6,ink)
  rect(b-.1,-3.6,.09,8.6,cream)
 }
 for(const [a,b,z] of extensionRails){
   rect(a-.4,z-.44,b-a+.8,.88,'#aea8a0')
   rect(a-.4,z-.44,b-a+.8,.054,cream)
   rect(a-.4,z+.38,b-a+.8,.06,cream)
   const grad=g.createLinearGradient(0,z-.4,0,z+.4)
   grad.addColorStop(0,'#23171100');grad.addColorStop(.5,'#23171177');grad.addColorStop(1,'#23171100')
   rect(a,z-.4,b-a,.8,grad)
   for(let x=a+.19;x<b;x+=1.55)rect(x-.115,z-.1,.23,.2,ink)
 }
 for(const x of gates)rect(x,-3.6,.12,8.6,sea)
 const paint=new T.CanvasTexture(atlas)
 paint.flipY=false;paint.anisotropy=low?2:8;paint.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshStandardMaterial({map:concrete,normalMap:normal,normalScale:new T.Vector2(.4,.4),roughness:.73})
 mat.onBeforeCompile=s=>{
  s.uniforms.paint={value:paint}
  s.fragmentShader='uniform sampler2D paint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec3 stone=texture2D(map,vMapUv*vec2(129.,3.55)).rgb;
    diffuseColor.rgb=texture2D(paint,vMapUv).rgb*(.37+1.25*stone);
  `)
 }
 const xs=[seam]
 for(let x=113;x<=to;x++){
  if(kickers.some(([a,b,c])=>x>a&&x<=c)||x>222&&x<=320)xs.push(x-.75,x-.5,x-.25)
  xs.push(x)
 }
 const geom=new T.PlaneGeometry(1,1,xs.length-1,1).rotateX(-PI/2)
 const {position,uv}=geom.attributes
 xs.forEach((x,i)=>{
  for(let j=0;j<=1;j++){
   const n=i+j*xs.length
   position.setXYZ(n,x,deck(x),j?6.7:-5.3)
   uv.setXY(n,(x-seam)/(to-seam),j)
  }
 })
 geom.computeVertexNormals()
 const road=new T.Mesh(geom,mat);road.receiveShadow=true;group.add(road)

 const pool=new Map(),unit=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,8)
 const ball=new T.SphereGeometry(1,8,6),obj=new T.Object3D()
 function put(geo,col,x,y,z,w,h,d,angle=0){
   if(!pool.has(geo))pool.set(geo,[])
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.z=angle;obj.updateMatrix()
   pool.get(geo).push([obj.matrix.clone(),new T.Color(col)])
 }
 const box=(...args)=>put(unit,...args)
 function beam(c,x,y,X,Y,z,r){
  put(pole,c,(x+X)/2,(y+Y)/2,z,r,hypot(X-x,Y-y),r,atan2(Y-y,X-x)-PI/2)
 }
 const palms=[]
 for(let side of [-1,1]){
  const z=.7+side*5.6
  for(let i=0;i<xs.length-1;i++){
   const x=xs[i],X=xs[i+1],y=deck(x),Y=deck(X)
   const angle=atan2(Y-y,X-x),length=hypot(X-x,Y-y)
   box(ink,(x+X)/2,(y+Y)/2-.18,z,length+.018,.59,.36,angle)
   box(cream,(x+X)/2,(y+Y)/2+.16,z,length+.015,.11,.46,angle)
   if(x%3===0)box(ink,x,y+.56,z,.065,.82,.066)
   for(const h of [.56,.97])box(ink,(x+X)/2,(y+Y)/2+h,z,length+.018,.062,.067,angle)
  }
  for(let x=114;x<to;x+=9){
   const y=deck(x)
   box(ink,x,(y-2.38)/2,z,.95,y+1.82,.81)
   if(x>=220&&x<=324)continue
   if(side>0&&x>365&&x<435)continue
   if((x/9|0)%3===0){
    box(ink,x,y+2.18,z,.095,4.25,.095)
    box(orange,x,y+3.85,z,.21,.32,.21)
    put(ball,cream,x,y+4.43,z,.34,.41,.34)
   }else{
    put(pole,cream,x,y+.08,z,.74,.51,.74)
    put(pole,sea,x,y+.27,z,.78,.17,.78)
    put(pole,ink,x,y+.36,z,.65,.04,.65)
    obj.position.set(x,y+.35,z);obj.rotation.set(0,x*side,0)
    obj.scale.setScalar(1+.21*sin(x));obj.updateMatrix();palms.push(obj.matrix.clone())
   }
  }
 }
 // Fans of cables above the marina, with space overhead for high tricks.
 for(const x of [247,299]){
   for(const s of [-1,1]){
    const z=.7+s*5.68
    box(cream,x,11,z,1.42,26,1.2)
    box(sea,x-.72,13,z,.09,21,.69)
    for(let j=0;j<5;j++)box(orange,x-.78,21+j*.38,z,.12,.18,1.08)
    for(let i=0;i<6;i++)for(const k of [-1,1]){
     const a=x+k*(6+i*3.2)
     beam(ink,x,16+i*1.48,a,deck(a)+.24,z,.054)
    }
   }
   box(cream,x,21,.7,1.34,1.15,12)
   box(sea,x,20.39,.7,1.46,.22,12)
 }
 // A shaded walk by the shops. The slats cast moving bands across the line.
 for(let x=369;x<430;x+=6){
   for(const z of [-4.84,6.24]){
    box(cream,x,3.15,z,.44,7.5,.48)
    box(sea,x,.44,z,.49,2.1,.54)
    box(orange,x,6.4,z,.76,.36,.76)
    box(ink,x+3,6.91,z,6,.28,.26)
   }
   for(let j=0;j<5;j++)box(j===0?sea:'#9b5f3e',x+j*1.2,7.15,.7,j===0?.43:.21,.29,12.3)
 }
 for(const x of [...gates,end]){
   if(x===end){
    box(ink,x,5.38,.7,.38,1.16,10.36)
    for(let j=0;j<20;j++)for(let i=0;i<2;i++)if((i+j)%2)box(cream,x-.21,5.12+.51*i,.7+(j-9.5)*.51,.043,.51,.51)
    for(const z of [-4.37,5.77])box(ink,x,4.12,z,.17,1.66,.17)
   }else for(const z of [-4.42,5.82]){
    box(ink,x,1.8,z,.079,4.8,.079)
    box(sea,x,2.7,z,.12,2.66,.6)
    for(let i=0;i<3;i++)box(cream,x-.07,2.1+.31*i,z,.016,.12,.6)
   }
 }
 const foliage=new Map()
 trees.traverse(o=>{if(o.isMesh)foliage.set(o.geometry,o.material)})
 for(const [geo,m] of foliage){
   const mesh=new T.InstancedMesh(geo,m,palms.length)
   palms.forEach((transform,i)=>mesh.setMatrixAt(i,transform))
   mesh.receiveShadow=mesh.castShadow=true;group.add(mesh)
 }
 for(const [geo,items] of pool){
  const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.69}),items.length)
  items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
  mesh.receiveShadow=mesh.castShadow=true;group.add(mesh)
 }
}
