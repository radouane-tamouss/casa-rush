import {hurdles} from './crossover.js'
import * as T from 'three'
import {terrain,banks,pods,bars} from './plaza.js'
import {streets} from './streets.js'

const {PI,cos,sin,abs,max,min}=Math
function paving(group,concrete,normal,low,offset){
 // One paint atlas in world coordinates. The concrete normals stay sharp at wheel height.
 const c=document.createElement('canvas')
 const k=low?17:19
 c.width=140*k;c.height=208*k
 const g=c.getContext('2d')
 g.scale(k,k);g.translate(70,164-offset);g.fillStyle='#e2dacf';g.fillRect(-70,offset-164,140,208)
 function rect(x,z,w,h,col){g.fillStyle=col;g.fillRect(x,z,w,h)}
 function ellipse(x,y,w,h,col,width=0){
   g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2)
   if(width){g.strokeStyle=col;g.lineWidth=width;g.stroke()}else{g.fillStyle=col;g.fill()}
 }
 function shade(x,z,w,h,a){
   g.save();g.translate(x,z);g.scale(w,h)
   const grd=g.createRadialGradient(0,0,0,0,0,1)
   grd.addColorStop(0,'rgba(15,16,20,'+a+')');grd.addColorStop(1,'#0d1b1f00')
   rect(-1,-1,2,2,grd);g.restore()
 }
 for(const z of [-360,-313,-287,-260,-232,-185,-159,-132,-103,-68,-50,-39,39,-11,12]){
   rect(-70,z-1.5,140,3,'#c39979')
   for(let r of [-1,1])rect(-70,z+1.24*r,140,.045,'#fff7e5')
 }
 for(const x of [-63,63])rect(x-1.8,offset-164,3.6,208,'#aec1b7')
 const dark='#12465b',sea='#1d8c94',clay='#dd542a',sun='#ffab3c',bone='#faf1d6'
 banks.forEach(({x,z,a,l,w,h,r,kind},i)=>{
   g.save();g.translate(x,z);g.rotate(a)
   const accent=i%3===1?clay:sea
   if(kind===1){
    ellipse(0,0,l+.63,w+.63,dark);ellipse(0,0,l+.47,w+.47,bone)
    ellipse(0,0,l+.34,w+.34,accent)
    ellipse(0,0,l,w,'#829dab');ellipse(0,0,l-.8,w-.8,h>0?'#d5b189':x<0?'#365f98':'#be6951')
    ellipse(0,0,l*.67,w*.67,bone,.1)
    for(let j=0;j<28;j++){
      g.save();g.rotate(PI*j/14)
      rect(1.1,-.056,j%2?.72:1.2,.112,sea);g.restore()
    }
    ellipse(0,0,.8,.8,clay)
   }else{
    rect(-l-.4,-w-.43,l*2+.8,2*w+.86,'#b8b4aa')
    rect(-l,-w,l*2,w*2,kind===3?'#195f69':'#e6d5b9')
    if(kind===3){
      rect(-l,-2.89,2*l,5.78,'#ee993a')
      rect(-l,-2.89,2*l,.07,bone);rect(-l,2.84,2*l,.07,bone)
      for(let u=7;u<25;u+=5)for(let s of [-1,1]){
        g.save();g.translate(u,0);g.rotate(s*.97);rect(-1.38,-.07,1.38,.14,bone);g.restore()
      }
    }
    if(kind===4){
      rect(-l,-w,l*2,w*2,i===1?'#b95237':'#185c82')
      g.save();g.rotate(PI/2);g.fillStyle=bone
      g.textAlign='center';g.font='italic 900 1.16px Arial';g.fillText(i===1?'CASA':'RUSH',0,3.74,5)
      g.restore()
    }
    for(const side of [-1,1]){
     g.save();g.scale(1,side)
     rect(-l,w-1.87,l*2,1.9,dark)
     for(let j=0;j<5;j++){
      g.beginPath()
      for(let t=-l;t<l+.02;t+=.05)g.lineTo(t,w-1.74+j*.31+.32*sin(t*.98+j*.38))
      g.lineWidth=.29;g.strokeStyle=[accent,bone,clay,sun,dark][j];g.stroke()
     }
     rect(-l,w-2,l*2,.074,bone)
     rect(-l+r-.04,0,.08,w-2,'#7c776d')
     rect(l-r-.04,0,.08,w-2,'#7c776d')
     g.restore()
    }
    for(let v of [-1,1]){
     const u=v*(l-r)
     rect(u-.07,-w+1.86,.14,w*2-3.72,accent)
     for(let z=-w+1.97;z<w-2;z+=.59)rect(u-.065,z,.13,.26,bone)
     rect(v*(l-.06),-w,.05,2*w,dark)
    }
   }
   g.restore()
 })
 for(const z of [-60,-109,-199,-300]){
   rect(-64,z-3.25,128,6.5,z===-60?'#407b85':'#b56044')
   for(const s of [-1,1]){
    rect(-64,z+s*3.1,128,.1,bone)
    for(let x=-62;x<62;x+=4)rect(x,z+s*2.67,2.6,.12,sun)
   }
   for(const [x,b] of hurdles)if(b===z){
     for(let i=0;i<3;i++)for(let s of [-1,1]){
       g.save();g.translate(x-3-i*1.54,z);g.rotate(-s*.68);rect(-1.9,-.09,1.99,.18,bone);g.restore()
     }
     shade(x,z,1.7,3,.89)
   }
 }
 // Scuffed wheel paths taper as they cross the paint. Fine scale detail
 // comes from the repeating limestone texture, independent of atlas size.
 let state=3654
 const pick=()=>((state=state*16807%2147483647)/2147483647)
 for(const {x,z,l,w,kind} of banks){
  g.save();g.translate(x,z)
  for(let line=0;line<85;line++){
   const start=(pick()-.5)*l*1.65,y=(pick()-.5)*w*1.53
   g.strokeStyle=pick()>.35?'#17141721':'#f0e4c02c';g.lineWidth=.012+.033*pick()
   g.beginPath();g.moveTo(start,y);g.quadraticCurveTo(start+1,y,start+1.2+pick()*3.2,y+.14-pick()*.31);g.stroke()
  }
  if(kind===1){
    for(let j=0;j<42;j++){
     const t=PI*2*j/42
     g.save();g.translate((l-.37)*cos(t),(w-.37)*sin(t));g.rotate(Math.atan2(w*cos(t),-l*sin(t)))
     rect(-.26,-.23,.53,.46,j%2?bone:dark);g.restore()
    }
  }
  g.restore()
 }
 for(const {x,z,c,s,l} of bars){
   g.save();g.translate(x,z);g.rotate(Math.atan2(s,c))
   rect(-.44,-.49,l+.88,.98,'#b4aaa0')
   rect(-.44,-.49,l+.88,.065,bone);rect(-.44,.43,l+.88,.065,bone)
   shade(l/2,0,l*.84,.36,.42)
   for(let a=.22;a<l;a+=1.76)shade(a,0,.29,.29,.82)
   g.restore()
 }
 for(const [x,z] of pods){
    shade(x,z,3,3,.93);ellipse(x,z,1.97,1.97,bone,.05)
    ellipse(x,z,1.82,1.82,dark,.13)
 }
 // Dark joints, chipped edges and block-to-block colour variation.
 let seed=471
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=-70;i<70;i+=2.6)for(let j=offset-164;j<44+offset;j+=1.3){
   rect(i,j,2.6,1.3,'rgba(68,57,48,'+random()*.084+')')
   rect(i,j,2.6,.026,'#514c4999');rect(i,j,.023,1.3,'#615b5599')
   rect(i+.012,j+.032,2.57,.022,'#ffffffa1')
 }
 const map=new T.CanvasTexture(c);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=low?4:12
 const mat=new T.MeshStandardMaterial({map:concrete,normalMap:normal,normalScale:new T.Vector2(.46,.46),roughness:.67})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.ink={value:map};shader.uniforms.zOrigin={value:164-offset}
  shader.vertexShader='varying vec3 pt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npt=position;')
  shader.fragmentShader='uniform sampler2D ink;uniform float zOrigin; varying vec3 pt;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 base=texture2D(map,vMapUv).rgb;
    float wear=texture2D(map,vMapUv*.299).r;
    vec3 paint=texture2D(ink,(pt.xz+vec2(70.,zOrigin))/vec2(140.,208.)).rgb;
    paint=mix(paint,vec3(.63,.59,.53),.32*smoothstep(.50,.68,wear));
    float grit=texture2D(map,vMapUv*3.9).g;
    float damp=smoothstep(.25,.63,wear*.65+.35*texture2D(map,vMapUv*.081).g);
    paint*=vec3(1.04,1.01,.98)*(.83+.41*grit)*(.91+.12*damp);
    diffuseColor.rgb=paint*(.30+1.13*base+.18*wear)*(.87+.26*texture2D(map,vMapUv*.125).r);
  `)
 }
 for(const geom of pavingTiles(low,offset)){
   const mesh=new T.Mesh(geom,mat);mesh.receiveShadow=true;group.add(mesh)
 }
}
// The atlas spans [-70,70] by [-164,44], centred at z=-60. Keep
// world-space vertices for the shader, and stay within 16-bit indices.
export function pavingTiles(low,offset=0){
 const tiles=[],density=low?3:4
 for(let x0=-70;x0<70;x0+=70)for(let z0=-164+offset;z0<44+offset;z0+=52){
   const geom=new T.PlaneGeometry(70,52,70*density,52*density)
   const {position,uv,normal}=geom.attributes
   for(let i=0;i<position.count;i++){
     const x=x0+(i%(70*density+1))/density,z=z0+Math.floor(i/(70*density+1))/density
     position.setXYZ(i,x,terrain(x,z),z);uv.setXY(i,x*.284,z*.284)
     // Identical gradients at tile boundaries prevent seams in sunlight.
     const a=terrain(x-.12,z)-terrain(x+.12,z),b=terrain(x,z-.12)-terrain(x,z+.12)
     const scale=1/Math.hypot(a,.24,b)
     normal.setXYZ(i,a*scale,.24*scale,b*scale)
   }
   tiles.push(geom)
 }
 return tiles
}
export function district(group,coast,concrete,normal,plaster,low,track){
 for(const offset of [0,-208])paving(group,concrete,normal,low,offset)
 streets(group,concrete,normal,plaster,low,track)
 const all=new Map(),unit=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,32),stick=new T.CylinderGeometry(1,1,1,10)
 const leaf=new T.SphereGeometry(1,6,4),orb=new T.SphereGeometry(1,12,8)
 const temp=new T.Object3D()
 function put(g,col,x,y,z,l,h,w,rx=0,ry=0,rz=0){
  if(!all.has(g))all.set(g,[])
  temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.set(l,h,w);temp.updateMatrix()
  all.get(g).push([temp.matrix.clone(),new T.Color(col)])
 }
 const box=(...v)=>put(unit,...v),cyl=(col,x,y,z,r,h)=>put(drum,col,x,y,z,r,h,r)
 const navy=0x143242,milk=0xffedd2,sun=0xf87031,blue=0x1e7887,iron=0x374346,brass=0xbb8048
 for(const r of bars){
   const {x,z,X,Z,l,c,s,y}=r
   put(stick,0xb2b8b8,(x+X)/2,y-.041,(z+Z)/2,.042,l,.042,0,-Math.atan2(s,c),PI/2)
   for(let i=.22;i<l;i+=1.76){
     const a=x+i*c,b=z+i*s
     put(stick,iron,a,.22,b,.034,.45,.034)
     box(iron,a,.018,b,.22,.036,.19)
     box(sun,a,.14,b,.075,.094,.075)
   }
 }
 for(const [x,z] of hurdles){
   box(navy,x,.44,z,.53,.88,4)
   box(milk,x,.916,z,.58,.072,4.1)
   for(const s of [-1,1]){
     box(sun,x+s*.267,.75,z,.024,.11,4)
     for(let i=-7;i<=7;i++)box(i%2?milk:blue,x+s*.27,.4,z+i*.25,.025,.15,.15,PI/4)
   }
 }
 // Concrete parapets and metal rails along the rooftop runway.
 for(const sign of [-1,1]){
   const z=1+3.53*sign
   for(let i=0;i<25;i++){
    const x=-67+i+.5,y=terrain(x,z)
    const slope=Math.atan(terrain(x+.5,z)-terrain(x-.5,z))
    const len=1.005/cos(slope)
    box(0xd7c6b2,x,y+.16,z,len,.37,.23,0,0,slope)
    box(navy,x,y+.36,z,len,.065,.25,0,0,slope)
    if(i<13){
      box(iron,x,y+.66,z,.055,.66,.055)
      box(iron,x,y+.97,z,len,.068,.08,0,0,slope)
      box(iron,x,y+.69,z,len,.029,.03,0,0,slope)
    }
   }
 }
 // Polished coping at the bowl lips.
 for(const b of banks.filter(b=>b.h<0)){
   const points=[]
   for(let i=0;i<112;i++){
    const a=PI*2*i/112,u=(b.l+.08)*cos(a),v=(b.w+.08)*sin(a)
    points.push(new T.Vector3(b.x+b.c*u-b.s*v,.018,b.z+b.s*u+b.c*v))
   }
   const curve=new T.CatmullRomCurve3(points,true)
   const metal=new T.MeshStandardMaterial({color:0xbec3c2,roughness:.27,metalness:.32})
   const ring=new T.Mesh(new T.TubeGeometry(curve,144,.047,8,true),metal)
   ring.receiveShadow=true;group.add(ring)
 }
 const palms=pods.map(([x,z])=>[x,z,.45])
 let seed=217
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(const [x,z] of pods){
   const shell=rand()<.5?blue:navy
   cyl(navy,x,.094,z,1.46,.19)
   cyl(shell,x,.28,z,1.51,.28)
   cyl(milk,x,.424,z,1.56,.133)
   cyl(0x44311c,x,.488,z,1.295,.04)
   for(let j=0;j<32;j++){
    const a=j*PI/16
    box(j%2?milk:sun,x+1.509*cos(a),.277,z+1.509*sin(a),.025,.125,.125,PI/4,-a)
   }
   for(let j=0;j<(low?50:76);j++){
    const a=rand()*2*PI,r=.36+rand()*.84,h=.14+rand()*.36
    put(leaf,[0x708039,0x254439,0x476b3c,0x939e50][j%4],x+r*cos(a),.48+h*.34,z+r*sin(a),.092,h,.043,0,-a,rand()*.91-1.05)
   }
 }
 for(const s of [-1,1]){
   for(let x=-63;x<=63;x+=9)palms.push([x,s<0?-368.4:40.4,0])
   for(let z=-362;z<39;z+=10)if(s>0||Math.abs(z)>8)palms.push([66*s,z,0])
 }
 const trees=new Map()
 coast.traverse(o=>{
  if(o.isMesh&&/^(Fronds|Palm bark)/.test(o.material.name))trees.set(o.geometry,o.material)
 })
 const transforms=palms.map(([x,z,y])=>{
   const r=.81+rand()*.51
   temp.position.set(x,y,z);temp.rotation.set(0,rand()*6.28,0);temp.scale.set(r,r*(.92+rand()*.31),r);temp.updateMatrix()
   return temp.matrix.clone()
 })
 for(const [geo,m] of trees){
  const mesh=new T.InstancedMesh(geo,m,transforms.length)
  transforms.forEach((mat,i)=>mesh.setMatrixAt(i,mat))
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
 // Sea wall, globe streetlights and stainless rails.
 box(0xbea88a,0,-2,-371.4,140,4.3,1.8)
 for(let x=-68;x<=68;x+=2){
  cyl(iron,x,.54,-367.4,.052,1.08)
  if(x%12===0)for(const z of [-367.4,39.9]){
    cyl(navy,x,2.54,z,.079,5.08)
    cyl(navy,x,.46,z,.154,.92)
    cyl(brass,x,.99,z,.139,.15)
    for(const s of [-1,1]){
     box(navy,x+s*.33,4.78,z,.91,.083,.1,0,0,s*.5)
     cyl(brass,x+s*.75,5.02,z,.21,.16)
     put(orb,milk,x+s*.75,5.3,z,.245,.284,.245)
    }
  }
 }
 for(let h of [.23,.57,1.04])box(iron,0,h,-367.4,138,.054,.054)
 for(let i=0;i<14;i++){
  const x=rand()*200-100,z=-385-rand()*82,h=3+rand()*5
  put(orb,i%2?navy:milk,x,-3.61,z,h*.55,.53,1.05)
  box(milk,x,h*.5-3.45,z,.065,h,.065)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([x,-3,z,x,h-3.5,z,x+h*.45,-2.8,z-.28],3))
  g.computeVertexNormals()
  group.add(new T.Mesh(g,new T.MeshStandardMaterial({color:i%4===0?sun:milk,side:T.DoubleSide})))
 }
 // Terraced seafront apartments with projecting balconies.
 for(const s of [-1,1])for(let j=0;j<8;j++){
   const x=s*(79+rand()*4),z=-49-j*15
   const n=3+Math.floor(rand()*7)
   box(0xc3ab8c,s*89,-1.8,z,40,3.8,15)
   box([0xeee1d3,0xdab093,0xd8d7cb][j%3],x,1.5*n,z,14,n*3,14.86)
   box(milk,x,n*3,z,14.6,.47,15)
   box(0xc7bdad,x,n*3+1,z,7,2,8)
   for(let i=0;i<n;i++){
    const y=i*3
    box(0x2e5361,x-s*7,y+1.48,z,.17,1.95,13.4)
    for(let l=-6;l<7;l+=2)box(milk,x-s*7.13,y+1.48,z+l,.22,2,.12)
    box(milk,x-s*7.53,y+.26,z,1.54,.31,14.9)
    box(iron,x-s*8.24,y+1.3,z,.095,.086,14.9)
    box(j%2?blue:milk,x-s*8.21,y+.82,z,.14,.64,14.9)
   }
 }
 // Port cranes, corrugated containers and a striped harbour beacon.
 for(let side of [-1,1]){
   box(navy,side*83,-2.06,-214,33,4.07,100)
   for(let i=0;i<12;i++){
     const z=-177-i*7.2,x=side*(71+rand()*2)
     for(let j=0;j<1+i%3;j++){
       const y=1.34+2.68*j,col=[blue,0xcf532b,0xd4af63,0x345581][(i+j)%4]
       box(col,x,y,z,4.72,2.64,6.93)
       for(let k=-3.24;k<3.3;k+=.32)box(col,x-side*2.39,y,z+k,.12,2.48,.124)
       box(milk,x-side*2.46,y+.41,z-1.44,.034,.58,1.82)
     }
   }
   for(const z of [-184,-236]){
     const x=side*82
     for(let k of [-1,1]){
       box(sun,x+k*3.2,13,z,1.2,26,1.7)
       box(iron,x+k*2,32,z,.43,15,.56,0,0,k*.26)
     }
     box(sun,x,26,z,39,1.7,2.3)
     box(milk,x,27,z,39,.29,2.6)
     for(let j=-16;j<=16;j+=4)box(iron,x+j*.5,33,z,.17,Math.hypot(j,13),.16,0,0,Math.atan2(j,13))
     box(navy,x-side*13,20,z,.09,12,.09)
     box(sun,x-side*13,14,z,1.2,.85,.61)
   }
   for(let j=0;j<8;j++){
     const z=-298-8*j
     box(0xc49e75,side*72,-1.84,z,6.5,4,7.9)
     box(milk,side*72,.34,z,6.65,.4,8)
     if(j%2===0)cyl(blue,side*72,2.4,z,.32,4.2)
   }
 }
 for(const z of [-269,-283]){
   box(iron,0,24,z,151,1.7,1.7)
   for(let x=-66;x<=66;x+=12)box(sun,x,24,z,3.4,1.74,1.76)
   for(const s of [-1,1])box(iron,s*69,10,z,2.2,28,2.2)
 }
 for(let x=-69;x<=69;x+=4)box(iron,x,25,-276,1.38,.55,16)
 cyl(iron,78,-1,-348,9,4.1)
 for(let j=0;j<9;j++)cyl(j%2?0xd64c30:milk,78,3+j*4,-348,6-.32*j,4.04)
 cyl(iron,78,37,-348,4.7,.68)
 cyl(0xffd172,78,39,-348,2.72,4)
 cyl(iron,78,41,-348,3.68,.76)
 put(orb,sun,78,41,-348,3.24,2,3.24)
 // Illuminated slats on the perimeter and three colour-coded vault gates.
 for(const [x,z] of hurdles){
   for(const side of [-1,1]){
     box(navy,x,1.41,z+side*2.1,.19,2.82,.18)
     box(sun,x,2.27,z+side*2.1,.22,1.16,.25)
     for(let j=0;j<3;j++)box(milk,x,2.03+j*.23,z+side*2.1,.24,.06,.26)
   }
 }
 const std=new T.MeshStandardMaterial({roughness:.71})
 for(const [geo,batch] of all){
   const mesh=new T.InstancedMesh(geo,geo===stick?new T.MeshStandardMaterial({metalness:.39,roughness:.27}):std,batch.length)
   batch.forEach(([mat,col],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,col)})
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
}
