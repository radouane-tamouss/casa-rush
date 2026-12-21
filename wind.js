import * as T from 'three'
import {smooth} from './ride.js'

// Thin, tapered trails at the edge of the lens. Their timing follows the
// recorded run so pausing or scrubbing also stops or rewinds the effect.
export function wind(scene){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const positions=[],seeds=[]
 for(let i=0;i<62;i++){
  const phase=(i*.618034)%1
  const x=(i%2?1:-1)*(i%5?1:phase*1.66-.83)
  const y=i%5?((i*.41421356)%1-.5)*1.94:i%2?1:-1
  for(const [u,v] of [[0,0],[.63,-1],[.63,1],[.63,1],[.63,-1],[1,0]]){
    positions.push(u,v,0);seeds.push(x,y,phase)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('seed',new T.Float32BufferAttribute(seeds,3))
 const uniforms={time:{value:0},force:{value:0},turn:{value:0},aspect:{value:1}}
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
  blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:`
    attribute vec3 seed;
    uniform float time,force,turn,aspect;
    varying float alpha;
    void main(){
      float phase=fract(seed.z+time*(1.6+1.4*seed.z));
      vec2 ray=seed.xy;
      vec2 origin=vec2(turn*.15,.09);
      float r= .63+.59*phase+(.08+.24*force)*position.x*(.65+seed.z*.6);
      vec2 xy=mix(origin,ray,r);
      vec2 normal=normalize(vec2(-ray.y,ray.x*aspect));
      xy+=normal*vec2(1./aspect,1.)*position.y*(.002+.0025*seed.z);
      alpha=(1.-abs(position.x-.63))*force*(.24+.49*seed.z)*sin(3.14159*phase);
      gl_Position=vec4(xy,0.,1.);
    }`,
  fragmentShader:`
    varying float alpha;
    void main(){gl_FragColor=vec4(.87,.95,1.,alpha);}
  `
 })
 material.forceSinglePass=true
 const trails=new T.Mesh(g,material)
 trails.frustumCulled=false;trails.renderOrder=999;scene.add(trails)
 return (p,t,camera,side)=>{
   const speed=smooth(6,20,p.v)
   const gust=smooth(0,1,p.wind||0)
   const force= Math.min(1,.72*speed+.58*gust+((p.free&&p.boost>0)?.13:0))
   trails.visible=!reduced.matches&&!side&&!p.foot&&!p.walking&&!p.crash&&p.v>3&&force>.015
   uniforms.time.value=t
   uniforms.force.value=force*smooth(3,8,p.v)
   uniforms.turn.value=p.bank
   uniforms.aspect.value=camera.aspect
 }
}
