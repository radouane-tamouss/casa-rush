import * as T from 'three'
import {causeway} from './causeway.js'
import {skyline} from './skyline.js'
import {district} from './district.js'
import {shoreline,atmosphere} from './waterfront.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {ground,ramps,rails,clamp,mix,grade,smooth,lip,end} from './ride.js'
const vec=(...a)=>new T.Vector3(...a)
export function city(renderer,scene,cam,coast,maps,low){
 const [skyMap,concrete,normal,plaster]=maps
 for(let t of maps){
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=low?2:6
  if(t!==normal)t.colorSpace=T.SRGBColorSpace
 }
 const light=new T.DirectionalLight(0xffdeb0,3.18),hemi=new T.HemisphereLight(0xcce0ff,0xffd7bf,1.9)
 scene.add(light,light.target,hemi)
 const rim=new T.DirectionalLight(0xffeadd,.94);rim.position.set(-3,4,2);scene.add(rim)
 light.castShadow=true
 const res=low?1536:3072
 light.shadow.mapSize.set(res,res)
 Object.assign(light.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:105})
 light.shadow.normalBias=.013;light.shadow.bias=-.00019
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.fog=new T.FogExp2(0xe9c5b0,.0069)
 const daylight={value:0}
 const sky=atmosphere(scene,skyMap,normal,daylight)
 const track=new T.Group(),plaza=new T.Group()
 scene.add(track,plaza)
 shoreline(track,end)
 const trees=new T.Group()
 coast.traverse(o=>{if(o.isMesh&&/^(Fronds|Palm bark)/.test(o.material.name)&&o.geometry.boundingBox.max.y>2)trees.add(o.clone())})
 let slab,metal
 const batches=new Map(),tinted=new Set()
 // Soft occlusion at the bases of planters, rails and the seawall.
 const ao=document.createElement('canvas');ao.width=2048;ao.height=320
 const pen=ao.getContext('2d')
 pen.fillStyle='#fff';pen.fillRect(0,0,2048,320)
 function contact(x,z,l,w,amount){
   const fade=pen.createRadialGradient(0,0,0,0,0,1)
   fade.addColorStop(0,'rgba(0,0,0,'+amount+')')
   fade.addColorStop(.48,'rgba(0,0,0,'+amount*.55+')')
   fade.addColorStop(1,'rgba(0,0,0,0)')
   pen.save();pen.translate(16*(x+8),16*(z+10));pen.scale(l*16,w*16)
   pen.fillStyle=fade;pen.fillRect(-1,-1,2,2);pen.restore()
 }
 for(const [x,X,z] of rails){
   contact((x+X)/2,z,(X-x)*.76,.52,.19)
   for(let i=x+.19;i<X;i+=1.55)contact(i,z,.28,.28,.47)
 }
 for(let i=4.4;i<13.65;i+=.5)contact(i,-1.16,1,.57,.35)
 for(let i=-6;i<114;i+=1.5){
   contact(i,8,3,3.35,.29);contact(i,-5.83,2.8,1.14,.21)
 }
 const contactMap=new T.CanvasTexture(ao);contactMap.flipY=false
 function paving(shader){
   shader.uniforms.groundShade={value:contactMap}
   shader.vertexShader='varying vec3 pavingPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pavingPos=(modelMatrix*vec4(position,1.)).xyz;')
   shader.fragmentShader='varying vec3 pavingPos;uniform sampler2D groundShade;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.427,.408,.387),.39);
     if(pavingPos.x> -5.75&&pavingPos.z<9.) diffuseColor.rgb*=texture2D(groundShade,(pavingPos.xz+vec2(8.,10.))/vec2(128.,20.)).r;
   `)
 }
 coast.updateMatrixWorld(true)
 coast.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material
  if(m.name.startsWith('Distant'))o.visible=false
  if(m.name==='Ivory'&&o.geometry.boundingBox.max.x>130){
   const pos=o.geometry.attributes.position,ix=o.geometry.index.array,keep=[]
   for(let i=0;i<ix.length;i+=3)if(pos.getX(ix[i])<113)keep.push(ix[i],ix[i+1],ix[i+2])
   o.geometry.setIndex(keep)
  }
  o.receiveShadow=true;o.castShadow=!/Distant|Cement/.test(m.name)
  if(/Atlantic/.test(m.name)){
    m.map=concrete;m.normalMap=normal;m.normalScale.setScalar(.33);m.roughness=.76
    m.onBeforeCompile=paving
    m.color.setRGB(1,.97,.908);slab=m
  }
  if(/Rough limestone/.test(m.name)){m.map=plaster}
  if(/Brushed/.test(m.name)){m.metalness=.39;m.roughness=.29;metal=m}
  if(/Shutter/.test(m.name)){
    m.roughness=.24
    m.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       outgoingLight+=mix(vec3(.011,.031,.043),vec3(.26,.39,.50),smoothstep(-.19,.22,dir.y))*(.84-.48*abs(dir.z));
       #include <opaque_fragment>`)
    }
  }
  if(m.name==='Palm bark 0'){
    const center=o.getWorldPosition(vec())
    contact(center.x,center.z,1.93,1.55,.52)
  }
  if(/bark/.test(m.name)&&!tinted.has(m)){
    tinted.add(m)
    const g=o.geometry,pos=g.attributes.position,uv=[]
    for(let i=0;i<pos.count;i++)uv.push((pos.getX(i)+pos.getZ(i))*.98,pos.getY(i)*1.7)
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    m.map=concrete;m.bumpMap=concrete;m.bumpScale=.064
    m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=diffuse.rgb*(.51+.54*texture2D(map,vMapUv).r+.42*texture2D(map,vMapUv*vec2(4.,2.)).g);')}
  }
  if(/Fronds/.test(m.name)&&!tinted.has(m)){
    tinted.add(m);m.roughness=.7;m.emissive.copy(m.color).multiplyScalar(.19)
  }
  if(/Fronds|bark/.test(m.name)){
    if(!batches.has(o.geometry))batches.set(o.geometry,[])
    batches.get(o.geometry).push(o)
  }
 })
 for(let [g,list] of batches){
  if(list.length<2)continue
  const inst=new T.InstancedMesh(g,list[0].material,list.length)
  list.forEach((o,i)=>{inst.setMatrixAt(i,o.matrixWorld);o.removeFromParent()})
  inst.castShadow=inst.receiveShadow=true;track.add(inst)
 }
 track.add(coast)
 const groups=new Map()
 function piece(g,m){
   if(!groups.has(m))groups.set(m,[])
   groups.get(m).push(g.index?g.toNonIndexed():g)
 }
 const mat=color=>new T.MeshStandardMaterial({color,roughness:.64,side:T.DoubleSide})
 const ink=mat(0x18333a),cream=mat(0xffe7bc),gold=mat(0xe66927),teal=mat(0x138181)
 function box(m,x,y,z,l,h,w){piece(new T.BoxGeometry(l,h,w).translate(x,y,z),m)}
 function rod(m,from,to,r){
   const a=vec(...from),b=vec(...to),d=b.clone().sub(a),mid=a.lerp(b,.5)
   piece(new T.CylinderGeometry(r,r,d.length(),10).applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.normalize())).translate(...mid),m)
 }
 function surface(m,x,X,z,Z,y,Y,drop=0){
   const g=new T.BufferGeometry()
   const positions=drop?[x,y,z,X,Y,z,X,Y-drop,z,x,y-drop,z]:[x,y,z,x,y,Z,X,Y,Z,X,Y,z]
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   g.setAttribute('uv',new T.Float32BufferAttribute([x/3,z/3,x/3,Z/3,X/3,Z/3,X/3,z/3],2))
   g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();piece(g,m)
 }
 box(ink,-56,-1.28,17.3,101,.95,10.3)
 box(slab,-56,-.81,17.3,101,.24,10.3)
 box(ink,-56,-1.31,12.18,101,1.19,.41)
 box(cream,-56,-.66,12.18,101,.14,.5)
 for(let i=-105;i< -6;i+=3.5)rod(ink,[i,-.6,12.15],[i,.27,12.15],.05)
 rod(ink,[-106,.27,12.15],[-6,.27,12.15],.05)
 for(const [a,b] of ramps){
  const count=Math.ceil((b-a)*2)
  for(let i=0;i<count;i++){
   const x=mix(a,b,i/count),X=mix(a,b,(i+1)/count)
   const h=ground(x,0),H=ground(X,0)
   surface(slab,x,X,-4.55,4.55,h,H)
   for(let k of [-1,1]){
    surface(ink,x,X,k*4.54,k*4.54,h,H,.52)
    surface(teal,x,X,k*4.14,k*4.54,h+.008,H+.008)
    surface(cream,x,X,k*4.10,k*4.14,h+.01,H+.01)
    if(i%6<4)surface(gold,x,X,k*4.29,k*4.38,h+.014,H+.014)
    if((i%8===0||i===count-1)&&x< -68){
     rod(ink,[x,h,k*4.43],[x,h+.61,k*4.43],.036)
    }
    if(x< -68)rod(ink,[x,h+.61,k*4.43],[X,H+.61,k*4.43],.04)
   }
   if(i%4===0)box(ink,x,h+.001,0,.012,.005,8.22)
  }
  for(let x=a+2;x<b;x+=6){
   const h=ground(x,0)
   for(let z of [-3.6,3.6])box(ink,x,(h-2.6)*.5,z,.88,h+1.8,.89)
   box(teal,x,h-.87,0,.78,.36,8.3)
  }
 }
 for(const x of [-59,-16,-45,-5.748]){
  const h=ground(x,0)
  box(ink,x,h-.26,0,.095,.52,9.1)
  box(gold,x,h-.082,0,.14,.164,9.13)
  for(let k of [-1,1]){
    box(cream,x,h+.61,k*4.5,.095,1.22,.095)
    box(gold,x,h+1.1,k*4.5,.13,.35,.13)
  }
 }
 for(let i=1;i<rails.length;i++){
   if(i>2&&i<7)continue
   const [a,b,z,y]=rails[i]
   rod(metal,[a,y-.034,z],[b,y-.034,z],.034)
   for(let x=a+.19;x<=b;x+=1.55){
    const floor=ground(x,z)
    rod(ink,[x,floor,z],[x,y-.046,z],.026)
    box(metal,x,floor+.013,z,.17,.031,.14)
   }
 }
 for(let j=0;j<2;j++)for(let i=0;i<34;i++)box((i+j)%2?cream:ink,end+j*.28,-.59,.7+(i-16.5)*.3,.28,.009,.3)
 for(let z of [-4.37,5.77]){
  rod(ink,[end,-.6,z],[end,3.4,z],.052)
  box(gold,end,2.1,z,.06,2.48,.53)
  for(let j=0;j<3;j++)box(cream,end-.04,1.4+.26*j,z,.02,.085,.53)
 }
 for(let [m,geos] of groups){
   const mesh=new T.Mesh(mergeGeometries(geos),m)
   mesh.castShadow=mesh.receiveShadow=true;track.add(mesh)
 }
 const drop=new T.Group()
 track.add(drop)
 skyline(plaza,false);skyline(drop,true)
 district(plaza,trees,concrete,normal,plaster,low,track)
 causeway(track,trees,concrete,normal,low)
 function update(p,t){
   drop.visible=p.route===1;track.visible=!p.free;plaza.visible=!!p.free
   scene.fog.density=p.free?.0049:p.route===1?.006:.0069
   sky(cam,t,p.free)
   const x=Math.floor(p.x/6)*6+6,y=Math.floor(p.y/3)*3,z=p.free?Math.round(p.z/4)*4:p.walking?-16:0
   light.position.set(x+25,y+(daylight.value?21:13),z-21);light.target.position.set(x,y,z)
 }
 update.day=day=>{
   daylight.value=Number(day)
   light.color.set(day?0xffe0b6:0xffac66);hemi.color.set(day?0xc2ddff:0xb3c6fc)
   light.intensity=day?4.36:4.94;hemi.intensity=day?1.74:1.4
   hemi.groundColor.set(day?0xc0aca1:0xe5a888)
   scene.fog.color.set(day?0xf7e5cd:0xf3b387)
   rim.position.set(-4,2.5,2.8);rim.intensity=day?.83:.66
 }
 return update
}
