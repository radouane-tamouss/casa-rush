import * as T from 'three'

// Decorative quay, in local pier coordinates. Geometry shares a single
// vertex-colour batch. Surface UVs are in metres, including sloped roofs.
export function harbor(group,plaster,finish){
 const {sin,cos,PI}=Math
 let seed=197
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const sand=0xe9c5a0,chalk=0xfff0d6,terra=0xbc583b,ochre=0xeca745,jade=0x177b79
 const bay=0x2465a1,timber=0x754533,black=0x192d33,deep=0x234354
 const finishes=[terra,ochre,jade,bay],lime=[0xecd8b9,0xe8b695,0xf7eedb,0xc9e0df,0xd59065]
 const pos=[],uv=[],colors=[],indices=[],palette=new Map()
 const vec=(...args)=>new T.Vector3(...args)
 // Tapered walls, cloth, reveals and railing panels all use flat quads.
 function quad(c,a,b,d,e,t=1,bottom=1){
   if(!palette.has(c))palette.set(c,new T.Color(c))
   const {r,g,b:B}=palette.get(c),i=pos.length/3
   pos.push(...a,...b,...d,...e)
   const dx=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/3
   const l=dx(a,b),h=dx(b,d),k=t*bottom
   uv.push(0,0,l,0,l,h,0,h)
   colors.push(r*k,g*k,B*k,r*k,g*k,B*k,r*t,g*t,B*t,r*t,g*t,B*t)
   indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 function box(c,x,y,z,L,H,W,ao=.84){
  const l=x-L/2,r=x+L/2,u=y+H/2,v=y-H/2,a=z-W/2,b=z+W/2
  quad(c,[l,v,b],[r,v,b],[r,u,b],[l,u,b],1,ao)
  quad(c,[r,v,a],[l,v,a],[l,u,a],[r,u,a],1,ao)
  quad(c,[l,v,a],[l,v,b],[l,u,b],[l,u,a],1,ao)
  quad(c,[r,v,b],[r,v,a],[r,u,a],[r,u,b],1,ao)
  quad(c,[l,u,b],[r,u,b],[r,u,a],[l,u,a])
  quad(c,[l,v,a],[r,v,a],[r,v,b],[l,v,b],.66)
 }
 function beam(c,a,b,r){
  const p=vec(...a),q=vec(...b),d=q.clone().sub(p).normalize()
  const s=vec(0,1,0).cross(d)
  if(!s.lengthSq())s.set(1,0,0)
  s.setLength(r)
  const w=s.clone().cross(d)
  const path=[s,w,s.clone().negate(),w.clone().negate(),s]
  for(let i=0;i<4;i++){
   let A=path[i],B=path[i+1]
   quad(c,p.clone().add(A),q.clone().add(A),q.clone().add(B),p.clone().add(B))
  }
 }
 function lettering(text,x,y,z,w,side){
  const c=document.createElement('canvas');c.width=640;c.height=96
  const a=c.getContext('2d')
  a.fillStyle='#192d33';a.fillRect(0,0,640,96)
  a.strokeStyle='#cb9955';a.lineWidth=3;a.strokeRect(6,6,628,84)
  a.font='bold 54px Georgia';a.fillStyle='#ffe5aa';a.textAlign='center';a.fillText(text,320,67,582)
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  const sign=new T.Mesh(new T.PlaneGeometry(w,w*.15),new T.MeshStandardMaterial({map:texture}))
  sign.position.set(x,y,z);sign.rotation.y=side>0?PI:0;sign.receiveShadow=true;group.add(sign)
 }
 function bush(x,y,z,r){
  const tint=rnd()>.55?0x395847:0x57713b
  for(let i=0;i<17;i++){
   const an=i*2.4,dx=sin(an)*r,dz=cos(an)*r,l=.23+.8*rnd(),w=.13
   const tip=[x+dx*l,y+r*(1.28-l+.32*rnd()),z+dz*l]
   quad(tint,[x,y,z],[x+dx*l*.56+dz*w,y+r*.46,z+dz*l*.56-dx*w],tip,[x+dx*l*.56-dz*w,y+r*.46,z+dz*l*.56+dx*w],.8+rnd()*.65,.34)
  }
 }
 function planter(x,z,n){
  box(terra,x,.201,z,n,.41,.69,.45);box(sand,x,.423,z,n+.06,.074,.74)
  box(timber,x,.46,z,n-.05,.02,.63)
  for(let i=.3;i<n;i+=.46)bush(x+i-n*.5,.43,z,.43+.49*rnd())
 }
 function arch(x,y,z,L,H,c,side){
  const r=L*.5
  box(black,x,y+H/2,z,L,H,.08)
  for(let k of [-1,1])box(c,x+k*(r+.055),y+H/2,z-.05*side,.14,H,.27)
  for(let i=0;i<12;i++){
   const p=(j,R,d)=>[x+cos(j*PI/12)*R,y+H+sin(j*PI/12)*R,z-d*side]
   quad(i%2?c:chalk,p(i,r,.15),p(i+1,r,.15),p(i+1,r+.14,.15),p(i,r+.14,.15))
   quad(black,p(i,r,.05),p(i+1,r,.05),[x,y+H,z-.05*side],[x,y+H-.08,z-.05*side])
  }
  box(timber,x,y+H*.56,z-.06*side,.056,H*1.12,.08)
  box(timber,x,y+H,z-.06*side,L,.052,.08)
 }
 function block(x,z,w,h,s,index,shop){
  const body=lime[index%lime.length],trim=finishes[(index+2)%4]
  const Z=d=>z-d*s
  box(body,x,(h-2)*.5,Z(-2.87),w,h+2,5.74,.54)
  box(chalk,x,h,Z(-2.87),w+.19,.26,6.13)
  box(body,x,h+.32,Z(-.03),w,.48,.22)
  box(chalk,x,h+.605,Z(-.03),w+.07,.09,.3)
  box(body,x+.87,h+.74,Z(-2.34),w*.47,1.5,2.9)
  box(chalk,x+.87,h+1.52,Z(-2.34),w*.47+.23,.14,3.12)
  box(black,x-.62,h+1.82,Z(-1),.036,3.7,.036)
  for(let k=0;k<4;k++)box(black,x-.62,h+3.1+.13*k,Z(-1),1.34,.019,.019)
  // Narrow side windows on the return walls, including the street corners.
  for(let y=1.65;y<h-.68;y+=3.1)for(let z=1;z<5;z+=2.45){
   const a=x-w*.5
   box(chalk,a,y,Z(-z),.13,1.71,1.44)
   box(deep,a-.076,y,Z(-z),.06,1.49,1.28)
   box(chalk,a-.115,y,Z(-z),.06,1.51,.055)
   box(chalk,a-.09,y-.8,Z(-z),.37,.117,1.52)
  }
  for(let y=4.44;y<h-.74;y+=3.1){
   const bal=rnd()>.32
   for(let k=-1;k<=1;k++){
    const a=x+k*w*.30
    box(chalk,a,y,Z(.055),1.41,1.9,.17)
    box(deep,a,y,Z(.16),1.22,1.72,.07,.6)
    box(chalk,a,y,Z(.206),.046,1.73,.061)
    box(chalk,a,y+.33,Z(.206),1.23,.049,.06)
    box(chalk,a,y-.93,Z(.12),1.62,.124,.52)
    for(const j of [-1,1])box(trim,a+j*.82,y,Z(.16),.32,1.81,.091)
    if(!bal&&rnd()>.53){
     box(terra,a,y-.74,Z(.34),.81,.28,.36);bush(a,y-.66,Z(.34),.46)
    }
   }
   if(bal){
    box(chalk,x,y-1,Z(.55),w-.58,.18,1.21)
    box(black,x,y-.08,Z(1.08),w-.58,.054,.046)
    box(black,x,y-.65,Z(1.08),w-.58,.044,.042)
    for(let j=.3;j<w-.24;j+=.204)box(black,x-w/2+j,y-.51,Z(1.08),.025,.89,.025)
   }
  }
  box(trim,x,.38,Z(.042),w,.77,.12)
  for(let k=-1;k<=1;k++)arch(x+k*w*.29,0,Z(.13),1.47,1.89,sand,s)
  if(shop){
   lettering(shop,x,3.19,Z(.19),4.14,s)
   const n=21
   for(let j=0;j<n;j++){
    const a=x+(j/n-.5)*(w-.44),b=a+(w-.44)/n,c=j%2?chalk:trim
    quad(c,[a,2.35,Z(1.87)],[b,2.35,Z(1.87)],[b,2.85,Z(.12)],[a,2.85,Z(.12)])
    quad(c,[a,2.14,Z(1.87)],[b,2.14,Z(1.87)],[b,2.35,Z(1.87)],[a,2.35,Z(1.87)])
   }
   for(const k of [-1,1]){
    const X=x+k*2.1
    box(timber,X,.39,Z(1.24),1.8,.78,.77,.55)
    for(let i=0;i<6;i++)box(sand,X,.13*i+.1,Z(1.64),1.8,.019,.02)
    box(chalk,X,.82,Z(1.25),1.94,.09,.93)
    for(let j=0;j<3;j++){
     const a=X+(j-1)*.59
     box(timber,a,.94,Z(1.24),.56,.19,.68)
     for(let k=0;k<3;k++)box([ochre,terra,0x869633][j],a+.14*(k-1),1.027+.055*rnd(),Z(1.24),.14,.18,.55)
    }
   }
  }
  beam(timber,[x-w*.5+.18,.07,Z(.15)],[x-w*.5+.18,h+.13,Z(.15)],.075)
 }
 // High clearances over the route keep the wide chase view open.
 function archway(x,c){
  for(const k of [-1,1]){
   box(c,x,2.28,3.81*k,1.4,4.56,1.52)
   box(chalk,x,4.43,3.81*k,1.59,.25,1.89)
   box(terra,x,.58,3.81*k,1.53,1.16,1.66)
  }
  for(let i=0;i<24;i++){
   const p=(u,d,r)=>[x+d,4.55+r*sin(u*PI/24),r*cos(u*PI/24)]
   const roof=(u,d)=>[x+d,8.36,4.58*cos(u*PI/24)]
   for(let s of [-.7,.7]){
    quad(i%2?chalk:ochre,p(i,s*1.03,3.03),p(i+1,s*1.03,3.03),p(i+1,s*1.03,3.36),p(i,s*1.03,3.36))
    const outer=j=>[x+s,4.55+3.03*sin(j*PI/24),4.58*cos(j*PI/24)]
    quad(c,outer(i),outer(i+1),roof(i+1,s),roof(i,s))
    quad(c,p(i,s,3.03),p(i+1,s,3.03),outer(i+1),outer(i))
   }
   quad(sand,p(i,.7,3.03),p(i+1,.7,3.03),p(i+1,-.7,3.03),p(i,-.7,3.03))
  }
  box(chalk,x,8.44,0,1.58,.19,9.29)
  for(let i=-5;i<=5;i++)box(c,x,8.79,i*.82,1.37,.62,.52)
 }
 // Canvas shades with curved edges and alternating slats.
 function canopy(x,L){
  for(const k of [-1,1]){
   box(timber,x+L*.5,5.62,3.4*k,L+.6,.18,.19)
   for(let i=0;i<=2;i++)box(timber,x+i*L*.5,2.89,3.4*k,.17,5.78,.17)
  }
  for(let i=0;i<L;i++){
   const X=x+i
   box(timber,X,5.81,0,.084,.123,7.48)
   const c=[terra,ochre,sand,chalk][i%4]
   const corner=(k,j)=>[X+.05+k*.84,5.73-.84*sin(j*PI/12)+.094*k,(j/6-1)*3.35]
   for(let j=0;j<12;j++)quad(c,corner(0,j),corner(1,j),corner(1,j+1),corner(0,j+1))
  }
 }
 function bunting(x){
  const point=i=>[x+i*.088,5.84-1.21*sin(i*PI/26),(i-13)*.43]
  for(let i=0;i<26;i++){
   const a=point(i),b=point(i+1),c=point(i+.45)
   beam(black,a,b,.013)
   quad(finishes[i%4],a,b,[c[0]+.11,c[1]-.54,c[2]+.024],[c[0]+.11,c[1]-.54,c[2]])
  }
  for(const i of [0,26]){
   const [a,b,d]=point(i);box(timber,a,b*.5,d,.13,b,.13)
  }
 }
 function quay(a,b,s){
  box(black,(a+b)*.5,-1.01,5.63*s,b-a,1.82,5.67)
  box(sand,(a+b)*.5,-.094,5.63*s,b-a,.178,5.67)
  for(let i=a+.2;i<b;i+=1.64)box(timber,i,-.006,3.99*s,.014,.009,2.35)
 }
 function crane(x,z){
  box(deep,x,0,z,5,1.6,3.5)
  for(const j of [-1,1])for(let s of [-1,1])beam(ochre,[x+2*j,.8,z+1.4*s],[x+1.1*j,6,z+1.1*s],.21)
  box(ochre,x,6,z,3.81,.46,3.38)
  box(deep,x-.37,6.97,z,2.54,1.61,2.6)
  box(ochre,x-.37,7.76,z,2.81,.21,2.87)
  for(const s of [-1,1]){
    for(let y of [0,1.05])beam(ochre,[x-9,8+y,z+s*.56],[x+4,8+y,z+s*.56],.091)
    for(let j=-9;j<4;j++)beam(ochre,[x+j,8.02+(j+9)%2,z+s*.56],[x+j+1,8.02+(j+10)%2,z+s*.56],.055)
    beam(black,[x-9,9,z+s*.56],[x,12.5,z+s*.56],.029)
    beam(black,[x+4,9,z+s*.56],[x,12.5,z+s*.56],.029)
    beam(ochre,[x,9,z+s*.56],[x,12.5,z+s*.56],.109)
    beam(black,[x-7,8,z+s*.34],[x-7,4,z],.021)
  }
  box(deep,x+3.11,7.97,z,1.87,1.76,1.69)
  box(ochre,x-7,4,z,.37,.65,.49)
 }
 function boat(x,z,c){
  box(c,x,-1.42,z,5.9,.85,2.26,.4)
  box(chalk,x,-1.09,z,5.92,.11,2.29)
  box(chalk,x+.4,-.39,z,2.91,1.22,1.89)
  box(deep,x+.4,-.11,z,2.97,.52,1.91)
  box(c,x+.4,.28,z,3.36,.14,2.14)
  box(timber,x,.94,z,.087,3.53,.083)
  beam(black,[x-2.9,-1,z],[x,2.68,z],.026)
  beam(black,[x+2.9,-1,z],[x,2.68,z],.026)
  for(const k of [-1,1])for(const j of [-2,0,2]){
   box(black,x+j,-1.26,z+1.19*k,.35,.61,.23)
  }
 }
 box(black,-18,-1.19,-13.22,35,2.34,3.4)
 box(sand,-18,-.06,-13.22,35,.14,3.62)
 crane(-23,-13);crane(-6,-13)
 for(const [x,z,c] of [[-86,-5.89,bay],[-46,-6.17,jade],[-36,-5.68,terra],[-28,-8.61,bay],[-19,-6.41,terra],[-11,-8.6,jade],[2,-6.19,bay],[5,6,terra],[14,-7.61,jade],[46,-5.88,ochre]])boat(x,z,c)
 for(const [i,x] of [-33,-27,-19,-13,-3].entries()){
  for(let j=0;j<1+i%3;j++){
   const y=.89+j*1.79
   box(finishes[(i+j)%4],x,y,-12.96,4.79,1.76,2.03,.66)
   for(let d=-2.31;d<2.39;d+=.21)box(finishes[(i+j)%4],x+d,y,-11.9,.062,1.76,.11,.56)
   box(chalk,x-1.5,y+.35,-11.83,1.19,.49,.06)
  }
 }
 const names=['DAR   ATLANTIQUE','CAFÉ   ZINA','LES   ÉPICES','LE   RIF','PORT   SUD','CAFÉ   MARINA','CASA   SURF']
 for(const [a,b,s] of [[-102,-30,1],[-90,-85,-1],[-81,-49,-1],[-4,4,-1],[-29,-17,1],[-12,-10,1],[-7,6,1],[11,82,1],[19,39,-1],[52,82,-1]])quay(a,b,s)
 for(const [i,x] of [-96,-87,-78,-69,-60,-51,-42,-24,-2,17,26,35,44,53,62,71,80].entries()){
  block(x,5.78+rnd()*.87,8.65,6.18+Math.floor(rnd()*4)*3.1,1,i,i%3!==1?names[i%7]:null)
 }
 for(const [i,x] of [-76,-67,-58,25,34,58,67,76].entries()){
  block(x,-6.73-rnd()*.87,8.58,5.99+Math.floor(rnd()*3)*3.1,-1,i+2,i%2?names[(i+1)%7]:null)
 }
 for(let x of [-88,-81,-73,-54,-42,-24,-3,15,22,38,49,59,69])planter(x,3.33,2.4)
 for(let x of [-72,-60,-2,24,35,57,65])planter(x,-3.34,2.56)
 archway(-78.5,terra);archway(32.3,sand);archway(70.15,terra)
 canopy(-70,13);canopy(19,8);canopy(55,11)
 for(const x of [-90,-82,-54,-2,21,36,53,66])bunting(x)
 // The market opens onto a suspension span above the fishing fleet.
 for(const side of [-1,1]){
   const z=side*3.09
   box(deep,103,-.33,z,43,.54,.67)
   for(const x of [87,119]){
     box(black,x,-.88,z,2.2,2.14,1.84)
     box(jade,x,5.32,z,1.06,10.64,.94)
     for(const y of [.55,8.8,10.45])box(chalk,x,y,z,1.21,.32,1.11)
   }
   const cable=x=>[x,4.5+5.8*((x-103)/16)**2,z]
   for(let x=87;x<119;x++){
     beam(ochre,cable(x),cable(x+1),.098)
     if(x%2===0)beam(black,cable(x),[x,0,z],.035)
   }
   for(const [x,d] of [[87,-1],[119,1]])beam(ochre,cable(x),[x+d*5,.03,z],.098)
   for(let x=82;x<124;x+=2)box(deep,x,.45,z,.08,1.18,.08)
   for(const y of [.48,1])box(deep,103,y,z,42,.076,.076)
 }
 for(const x of [87,119]){
   for(const y of [8.1,9.62])box(jade,x,y,0,.77,.42,6.24)
   for(let i=0;i<6;i++)beam(chalk,[x,i%2?8.1:9.62,i-3],[x,i%2?9.62:8.1,i-2],.095)
 }
 for(const [x,z,c] of [[89,-8,ochre],[99,6.4,bay],[110,-9.9,jade],[117,6.9,terra],[187,-7.6,terra],[199,-6.1,bay],[211,6,jade],[222,-9.7,ochre]])boat(x,z,c)
 // Container stacks and loading cranes flank the second climb.
 for(const s of [-1,1]){
   quay(121,181,s)
   crane(s<0?134:166,6.3*s)
   for(let x=125;x<181;x+=6.3){
     if(Math.abs(x-(s<0?134:166))<6)continue
     const n=1+Math.floor(3*rnd())
     for(let j=0;j<n;j++){
       const ink=finishes[Math.floor(rnd()*4)],y=1.22+2.44*j,z=5.91*s
       box(ink,x,y,z,6.02,2.41,2.39,.6)
       for(let a=-2.8;a<2.85;a+=.26)box(ink,x+a,y,z-1.21*s,.072,2.32,.097)
       for(const a of [-1,1])box(black,x-3.03,y,z+a*.65*s,.085,2.4,.068)
       box(chalk,x-1.67,y+.38,z-1.28*s,1.81,.55,.046)
     }
   }
 }
 // Navigation lights on the breakwater lead to the striped lighthouse.
 for(let x=183;x<229;x+=4.5)for(const k of [-1,1]){
   box(deep,x,-.68,2.82*k,.54,2.46,.43)
   box(chalk,x,.32,2.82*k,.56,.13,.45)
   box(k<0?terra:jade,x,.7,2.82*k,.37,.32,.37)
 }
 quay(228,finish+12,-1);quay(228,finish+12,1)
 const tower=finish+6
 const point=(i,y,r)=>[tower+cos(i*PI/12)*r,y,-6.4+sin(i*PI/12)*r]
 for(let i=0;i<24;i++){
   const ring=(c,y,h,r,R)=>quad(c,point(i,y,r),point(i+1,y,r),point(i+1,y+h,R),point(i,y+h,R))
   for(let j=0;j<7;j++)ring(j%2?terra:chalk,j*3-2,3,3.3-.2*j,3.1-.2*j)
   ring(deep,19,.65,1.9,2.83);ring(chalk,19.65,.23,2.83,2.83)
   ring(black,19.88,0,2.83,1.66);ring(ochre,19.88,2.25,1.66,1.66)
   if(i%2===0)beam(black,point(i,19.88,1.68),point(i,22.16,1.68),.085)
   ring(terra,22.13,1.72,2.13,.15)
 }
 for(let x=231;x<247;x+=5)for(const s of [-1,1])planter(x,3.68*s,3.5)
 bunting(232);bunting(243)
 archway(finish,jade)
 box(black,finish,5.65,0,1.45,1,6.1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 const m=new T.MeshStandardMaterial({map:plaster,side:T.DoubleSide,vertexColors:true,roughness:.77})
 // Clear nearby shop columns when rotating into a side or wide replay.
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    if(length(vViewPosition)<2.3) discard;
    diffuseColor.rgb*=.61+.69*texture2D(map,vMapUv).rgb;
 `)}
 const market=new T.Mesh(geo,m)
 market.castShadow=market.receiveShadow=true;group.add(market)
}
