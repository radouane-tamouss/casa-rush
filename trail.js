// A short, soft glow behind the board while Rush mode is on.
import * as T from 'three'
const N=14
export function trail(scene){
 const geo=new T.BufferGeometry(),pos=new Float32Array(N*9),col=new Float32Array(N*9),index=[]
 for(let i=0;i<N-1;i++)for(const a of [i*3,i*3+1])index.push(a,a+1,a+3,a+1,a+4,a+3)
 geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3))
 geo.setIndex(index)
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}))
 mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
 const points=[],hot=new T.Color('#ffd23f'),cool=new T.Color('#ff2d75'),c=new T.Color()
 return p=>{
  if(!p.rush){points.length=0;mesh.visible=false;return}
  const last=points[0]
  // A teleport (retry, get-up) starts a fresh ribbon.
  if(last&&Math.hypot(p.x-last.x,p.z-last.z)>4)points.length=0
  if(!points[0]||Math.hypot(p.x-points[0].x,p.z-points[0].z,p.y-points[0].y)>.12)points.unshift({x:p.x,y:p.y,z:p.z,dir:p.dir})
  points.length=Math.min(points.length,N)
  for(let i=0;i<N;i++){
   const q=points[Math.min(i,points.length-1)],f=1-i/(N-1),w=.2*f
   const sx=-Math.sin(q.dir)*w,sz=Math.cos(q.dir)*w,y=q.y+.07
   pos.set([q.x+sx,y,q.z+sz,q.x,y,q.z,q.x-sx,y,q.z-sz],i*9)
   c.copy(cool).lerp(hot,f).multiplyScalar(f*f*.55)
   col.set([0,0,0,c.r,c.g,c.b,0,0,0],i*9)
  }
  geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
  mesh.visible=points.length>1
 }
}
