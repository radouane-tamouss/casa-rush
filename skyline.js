import * as T from 'three'
// Each tower shares the window atlas. Recessed shadows and reflected sky vary by floor.
export function skyline(group,drop){
 const cubes=[],glass=[],m=new T.Object3D()
 const cube=(list,c,x,y,z,w,h,d)=>{
   m.position.set(x,y,z);m.scale.set(w,h,d);m.updateMatrix()
   list.push([m.matrix.clone(),new T.Color(c)])
 }
 function tower(x,z,w,d,n,tone,style){
  const h=n*2.95
  cube(glass,tone,x,h/2-2,z,w,h+4,d)
  const trim=style===2?0x886b5b:style===1?0xc7c5b8:0xf3e5cb
  for(let i=1;i<=n;i++){
    const y=i*2.95-.3
    cube(cubes,trim,x,y,z,w+.32,.32,d+.32)
    if(style===0||i%5===0)cube(cubes,trim,x,y+.12,z,w+1.35,.18,d+1.35)
  }
  for(let j of [-1,1]){
   for(let t=-w/2+.2;t<=w/2;t+=style===2?2.25:4.3)
    cube(cubes,trim,x+t,h/2,z+j*d/2,.23,h,.39)
   for(let t=-d/2+.2;t<=d/2;t+=style===2?2.25:4.3)
    cube(cubes,trim,x+j*w/2,h/2,z+t,.39,h,.23)
   cube(cubes,trim,x+j*w*.346,h/2,z,style===1?1.74:.4,h+.7,d+1.11)
  }
  cube(cubes,trim,x,h+.29,z,w+.8,.75,d+.8)
  cube(cubes,trim,x,h+1.45,z,w*.58,2.9,d*.58)
  cube(cubes,0x444347,x+1,h+4.3,z,.16,6.5,.16)
 }
 const cool=0x77a5b6,dark=0x4b6777,smoke=0x9c9687
 if(drop){
   for(const [x,z,w,d,h,t,s] of [
    [-101,-16,19,16,12,dark,2],[-77,-17,14,18,8,smoke,0],[-48,-20,19,17,11,cool,1],[-8,-23,16,20,5,dark,2],
    [-103,19,17,18,13,smoke,0],[-83,23,19,17,10,cool,1],[-60,19,17,19,7,smoke,2],[-32,20,20,17,14,dark,0],
    [6,29,16,11,12,smoke,1],[39,30,21,12,16,cool,0],[91,28,20,15,12,cool,1],
    [134,31,19,21,17,dark,2],[150,-50,22,19,11,smoke,0],[171,39,24,19,22,cool,1]
   ])tower(x,z,w,d,h,t,s)
   for(const x of [-84,-33]){
    const y=x===-84?28:15
    cube(glass,dark,x,y,0,4.5,3.5,28)
    for(const s of [-1,1])cube(cubes,0xe0cdae,x,y+1.86*s,0,5,.37,28)
    for(let z=-12;z<12;z+=1.35)cube(cubes,0xbbbcb0,x,y,z,4.7,3.51,.11)
   }
   cube(cubes,0x897f73,-53,-1.88,-23,120,3.2,28)
 }else{
   for(const row of [
    [103,-22,17,23,16,cool,0],[129,-6,24,19,10,smoke,2],[113,37,19,16,19,dark,1],
    [92,61,21,25,13,cool,2],[46,85,19,23,19,cool,0],[11,90,21,15,14,dark,2],
    [-29,95,16,20,22,cool,1],[-62,82,22,16,17,smoke,0],[-105,32,17,19,14,cool,0],
    [-108,-11,25,22,19,dark,2],[-131,-30,22,15,13,cool,1]
   ])tower(...row)
 }
 const glazing=new T.MeshStandardMaterial({roughness:.29})
 glazing.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 building;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n building=(instanceMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 building;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 tile=vec2((building.x+building.z)/1.52,building.y/2.95);
    float t=fract(tile.x);
    float f=fract(tile.y);
    vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float v=fract(sin(dot(floor(tile),vec2(43.76,78.53)))*713.91);
    vec3 hue=mix(vec3(.043,.064,.083),vec3(.35,.52,.66),smoothstep(-.36,.32,ray.y+v*.065));
    vec3 pane=mix(hue,outgoingLight,.28+v*.21)*(.61+.46*v);
    if(v<.21)pane=mix(pane,vec3(.6,.54,.45),.46);
    outgoingLight=pane*(1.-.55*smoothstep(.64,.92,f))*(.65+.35*smoothstep(0.,.065,min(t,1.-t)));
    #include <opaque_fragment>`)
 }
 for(const list of [cubes,glass]){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),list===glass?glazing:new T.MeshStandardMaterial({roughness:.7}),list.length)
  list.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)})
  mesh.receiveShadow=mesh.castShadow=!!drop;group.add(mesh)
 }
}
