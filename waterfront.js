import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Shared horizon and reflected sunlight, with procedural ripples in world metres.
export function atmosphere(scene,skyMap,normal,daylight){
 const sky=new T.Mesh(new T.SphereGeometry(325,48,32),new T.ShaderMaterial({
  uniforms:{pic:{value:skyMap},daylight},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 direction;uniform sampler2D pic;uniform float daylight;
  void main(){
   vec3 ray=normalize(direction);
   float u=.517+atan(ray.z,ray.x)/3.14159265;
   float v=clamp(.515+asin(ray.y)*.59,.46,.993);
   vec3 sky=texture2D(pic,vec2(abs(mod(u+1.,2.)-1.),v)).rgb;
   float elev=clamp(ray.y,0.,1.);
   vec3 blue=mix(vec3(.69,.77,.84),vec3(.135,.32,.608),pow(clamp(elev*2.75,0.,1.),.49));
   float sun=max(0.,dot(ray,normalize(vec3(.89,.24,-.38))));
   vec3 field=texture2D(pic,vec2(.25+.248*sin(4.9*ray.z+ray.x),.75+.18*sin(3.*ray.y+ray.x))).rgb;
   float cloud=smoothstep(.19,.53,.46*sky.r+.37*field.r+.2*sky.g-.31*sky.b)*smoothstep(.02,.21,elev);
   blue=mix(blue,vec3(1.,.975,.92),.63*cloud);
   blue+=vec3(1.,.73,.39)*(.27*pow(sun,15.)+.83*pow(sun,190.)+3.2*pow(sun,8500.));
   vec3 dusk=mix(vec3(1.,.46,.21),vec3(.064,.115,.28),smoothstep(.015,.59,elev));
   dusk=mix(dusk,vec3(.98,.42,.26),.45*cloud)+vec3(1.,.56,.22)*(pow(sun,32.)*.71+pow(sun,3200.)*2.);
   gl_FragColor=vec4(mix(dusk,blue,daylight),1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=-30;scene.add(sky)
 const time={value:0}
 const sea=new T.Mesh(new T.PlaneGeometry(1800,1800).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms:{time,tex:{value:normal},daylight},
  vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float time;uniform sampler2D tex;uniform float daylight;varying vec3 p;
  void main(){
    // Deep bowls dip below sea level. Keep water outside the park slab.
    if(p.y < -3.0 && abs(p.x)<70.0 && p.z > -372.0 && p.z < 44.0) discard;
    vec3 r=normalize(p-cameraPosition);
    vec2 q=p.xz;
    float dist=distance(cameraPosition,p);
    vec2 uv=q*vec2(.028,.134);
    vec2 small=texture2D(tex,uv+vec2(.013,.025)*time).rg+texture2D(tex,uv.yx*.67-vec2(.01,.018)*time).gr-1.;
    float a=sin(dot(q,vec2(1.3,3.4))+time*1.63+.65*sin(q.x*2.1));
    float b=sin(dot(q,vec2(3.6,-1.3))+time*2.14+.63*sin(q.y*1.18));
    vec2 w=small*1.95+vec2(b,a)*.039+vec2(a,b)*.017;
    vec3 n=normalize(vec3(w.x,1.,w.y));
    vec3 RR=reflect(r,n);
    vec3 S=normalize(vec3(.89,.24,-.38));
    float glint=max(0.,dot(RR,S));
    float f=pow(1.-clamp(dot(-r,n),0.,1.),4.);
    vec3 deep=mix(vec3(.008,.06,.092),vec3(.009,.202,.22),daylight);
    vec3 horizon=mix(vec3(.25,.215,.216),vec3(.232,.397,.485),daylight);
    vec3 rgb=mix(deep,horizon,f*.72)+w.y*.14;
    rgb=mix(rgb,horizon*.78,smoothstep(20.,155.,dist)*.84);
    vec3 gold=mix(vec3(1.,.40,.114),vec3(1.,.87,.64),daylight);
    rgb+=gold*(pow(glint,18.)*.16+pow(glint,280.)*.37+pow(glint,1800.)*2.4);
    gl_FragColor=vec4(max(rgb,vec3(.001)),1.);
    #include <colorspace_fragment>
  }`
 }))
 sea.position.y=-1.66;scene.add(sea)
 return (cam,t,plaza)=>{sea.position.y=plaza?-3.65:-1.66;time.value=t;sky.position.copy(cam.position)}
}

export function shoreline(scene,finish){
 const headland=finish-70
 let seed=82
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const groups=new Map()
 function add(c,x,y,z,l,h,w){
   const g=new T.BoxGeometry(l,h,w).translate(x,y,z)
   if(!groups.has(c))groups.set(c,[])
   groups.get(c).push(g)
 }
 const stone=[0xedddc5,0xe4d6c5,0xb8b8b1,0xe1c2a8,0xdedbce],shade=0x495e62
 // Stepped coastal districts, roof parapets, balconies, recessed windows.
 function house(x,z,l,h,w){
   const m=stone[Math.floor(random()*stone.length)]
   add(m,x,(h-2)/2,z,l,h+2,w)
   add(0xefdfca,x,h+.15,z,l+.4,.3,w+.4)
   add(m,x+.5,h+1,z+.5,l*.44,1.8,w*.49)
   const front=x-l/2-.05
   for(let y=2.1;y<h-1;y+=2.94){
    const band=random()<.33
    if(band)add(shade,front,y,z,.24,1.34,w-.9)
    else for(let k=-w/2+1.3;k<w/2-.8;k+=2.54)add(shade,front,y,z+k,.15,1.31,1.23)
    if(random()>.45)add(0xe1d6c7,front-.23,y-.77,z,.65,.16,w-.54)
    add(shade,x,y,z-w/2-.07,l*.79,1.12,.15)
   }
 }
 add(0xb69b7e,headland+172,-1,16,90,2.9,209)
 for(let row=0;row<3;row++){
   for(let z=-79;z<115;){
    const w=6+Math.floor(random()*10)
    const scale=.36+.64*Math.min(1,Math.max(0,(z+83)/74))
    house(headland+136+row*15+random()*4,z,11,scale*(4+Math.floor(random()*5)*3+row*4),w)
    z+=w+1.8
   }
 }
 add(0x99836a,5,-1,65,266,3,70)
 for(let x=-122;x<126;x+=13)house(x,43+random()*9,11.9,9+Math.floor(random()*6)*3,13)
 // A narrow tiled tower on the headland.
 const x=headland+177,z=-47
 add(0xf4e4ce,x,18,z,6,36,6)
 add(0x166a6a,x-3.05,20,z,.15,22,2.72)
 for(let y=10;y<=31;y+=2)add(0xe2d6bd,x-3.18,y,z,.15,.27,2.8)
 add(0x17736d,x,36.3,z,6.48,1.3,6.48)
 add(0xf2dfc6,x,39,z,3.5,5.4,3.5)
 add(0x146458,x,42,z,4,.84,4)
 add(0xb08a4f,x,43.85,z,.23,4,.23)
 for(const [color,geos] of groups){
   const g=mergeGeometries(geos)
   scene.add(new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.91})))
   for(const geo of geos)geo.dispose()
 }
}

// Painted stucco with an original ocean swell and geometric tile pattern.
export function mural(scene,plaster){
 const c=document.createElement('canvas');c.width=2048;c.height=344
 const ctx=c.getContext('2d')
 ctx.fillStyle='#0c4356';ctx.fillRect(0,0,2048,344)
 const disk=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
 disk(1290,180,253,'#e4552c');disk(1290,180,193,'#ffa048');disk(1290,180,148,'#ffdf9d')
 for(let k=0;k<9;k++){
   ctx.beginPath();ctx.moveTo(0,344)
   for(let x=0;x<=2050;x+=4){
    const y=118+20*k+68*Math.sin(x*.0046-.54+k*.17)+35*Math.cos(x*.009+k*.18)
    ctx.lineTo(x,y)
   }
   ctx.lineTo(2050,344)
   ctx.fillStyle=['#f9ebcf','#1c969b','#0b7688','#073e5d','#f2e4c5','#39999d','#1e7486','#234d68','#0a3041'][k]
   ctx.fill()
 }
 for(let x=0;x<2048;x+=48){
   ctx.save();ctx.translate(x,319)
   ctx.rotate(Math.PI/4);ctx.fillStyle='#c98444';ctx.fillRect(-12,-12,24,24)
   ctx.rotate(Math.PI/4);ctx.fillStyle='#ffdb9e';ctx.fillRect(-12,-12,24,24);ctx.restore()
 }
 ctx.fillStyle='#fff1cc';ctx.font='italic 900 116px Arial';ctx.fillText('CASA',78,141)
 ctx.font='bold 29px Arial';ctx.fillText('A Ï N    D I A B    /    0 1',89,185)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const m=new T.MeshStandardMaterial({map,roughness:.89,bumpMap:plaster,bumpScale:.13})
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=.68+.45*texture2D(bumpMap,vMapUv*vec2(7.,1.4)).r;')}
 const wall=new T.Mesh(new T.PlaneGeometry(12.43,2.08),m)
 wall.position.set(10.55,1.04,-1.031);wall.receiveShadow=true;scene.add(wall)
}
