import * as T from 'three'

// Streets are built in frontage coordinates. +Z faces the plaza, Z=0 is the
// kerb. The whole district shares an atlas of painted elevations and a small
// collection of instanced primitives.
export function streets(group,concrete,normal,plaster,low,track){
 let seed=781
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const pick=a=>a[Math.floor(rand()*a.length)]
 const ink=0x24353c,brass=0xa9753b,ivory=0xfff6dc,sea=0x14605a,red=0xc85134
 const pi=Math.PI,root=new T.Object3D(),obj=new T.Object3D(),pool=new Map()
 const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,8)
 const round=new T.SphereGeometry(1,8,6),parasol=new T.CylinderGeometry(.16,1,1,12)
 const tiers=new T.CylinderGeometry(.48,1,1,4).rotateY(pi/4)
 function orient(x,z,angle){
  root.position.set(x,0,z);root.rotation.y=angle;root.updateMatrix()
 }
 function put(g,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  if(!pool.has(g))pool.set(g,[])
  obj.position.set(x,y,z);obj.scale.set(sx,sy,sz)
  obj.rotation.set(rx,ry,rz);obj.updateMatrix()
  pool.get(g).push([new T.Matrix4().multiplyMatrices(root.matrix,obj.matrix),c])
 }
 const block=(...v)=>put(cube,...v)
 const canvas=document.createElement('canvas')
 const tile=low?384:640
 canvas.width=tile*5;canvas.height=tile*5
 const a=canvas.getContext('2d')
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=low?2:8
 const pos=[],uv=[],indices=[]
 function panel(x,y,z,w,h,col,row,rows=1,dir=0){
  const offset=pos.length/3
  for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
   const dx=(i-.5)*w
   const pt=new T.Vector3(x+dx*Math.cos(dir),y+j*h,z-dx*Math.sin(dir)).applyMatrix4(root.matrix)
   pos.push(...pt.toArray());uv.push((col+.003+i*.994)/5,1-(row+rows*(.997-.994*j))/5)
  }
  for(const i of [0,1,2,0,2,3])indices.push(i+offset)
 }
 function rect(c,x,y,w,h){a.fillStyle=c;a.fillRect(x,y,w,h)}
 function fade(x,y,w,h,opacity){
   const g=a.createLinearGradient(x,y,x,y+h)
   g.addColorStop(0,'rgba(36,23,17,'+opacity+')');g.addColorStop(1,'rgba(74,45,33,0)')
   rect(g,x,y,w,h)
 }
 const plasterColors=['#ede5d3','#eac6a7','#f9f6ed','#fcf5db','#cddbdc','#f4eddc','#d6b99b']
 const shopNames=['C A F É   N O U R','CORNER   •   BAKERY','ATLANTIQUE','R I A D   7','دار البحر','S K A T E    C L U B','LE  PALMIER','A Ï N   D I A B','Z E L L I J','L A   M A R I N E','مقهى النخيل','G A L E R I E','SURF   SUPPLY','L E   R I F','S A B L E','PÂTISSERIE','C A S A   B L U E','S A L O N','مكتبة','L A   V A G U E','M O K A']
 let id=0
 // Closed shutters, sun blinds and reflections vary from one window to the next.
 function windowAt(x,y,w,h,frame,shutters){
   rect('#837d72',x-.07,y-.08,w+.14,h+.2)
   rect(frame,x,y,w,h)
   const glass=a.createLinearGradient(0,y,0,y+h)
   glass.addColorStop(0,pick(['#2e4856','#73949e','#294048','#324654']))
   glass.addColorStop(.67,'#20343d');glass.addColorStop(1,'#424341')
   rect(glass,x+.07,y+.06,w-.14,h-.12)
   rect('#ffffff24',x+.09,y+h*.38,w-.18,.033)
   if(rand()>.45)rect('#fbdcb465',x+.09,y+.06,w*.18,h-.12)
   rect(frame,x+w*.5-.025,y,.05,h)
   if(w>2)for(const d of [.25,.75])rect(frame,x+w*d,y,.045,h)
   if(shutters&&rand()>.28){
     const down=rand()*h*.95
     rect('#c9bda8',x,y,w,down)
     for(let t=.045;t<down;t+=.085)rect('#4d3b307d',x,y+t,w,.023)
   }
   fade(x,y,w,.27,.55)
   rect('#f5e8d7',x-.13,y+h,w+.26,.09)
   fade(x-.13,y+h+.09,w+.26,.22,.4)
 }
 function cafe(x,z,c){
  put(pole,brass,x,1.22,z,.025,2.4,.025)
  put(parasol,c,x,2.39,z,1.18,.36,1.18)
  put(pole,c,x,2.14,z,1.18,.17,1.18)
  put(pole,ivory,x,2.09,z,1.19,.038,1.19)
  put(pole,ink,x,.53,z,.054,.78,.054)
  put(pole,ivory,x,.92,z,.42,.05,.42)
  for(const s of [-1,1]){
   block(ink,x+s*.63,.33,z,.31,.42,.35)
   block(c,x+s*.63,.56,z,.38,.07,.39)
   block(c,x+s*.80,.76,z,.048,.42,.39)
  }
 }
 function facade(start,w,style,levels){
  const x=start+w*.5,front=-3.5-rand()*1.08,H=4.5+levels*3.04
  const cols=Math.round(w/(style===1?3.78:2.93)),bay=w/cols,wall=pick(plasterColors)
  const accent=pick([sea,0x304765,red,0xbb7339,0x365963,0x7c3934])
  const slot=id+(id>=14?1:0),col=slot%5,row=Math.floor(slot/5)
  panel(x,0,front,w,H,col,row)
  a.save();a.translate(col*tile,row*tile);a.scale(tile/w,tile/H);a.beginPath();a.rect(0,0,w,H);a.clip()
  rect(wall,0,0,w,H)
  block(new T.Color(wall).getHex(),x,H/2-.2,front-6.03,w-.035,H+.4,12)
  block(ivory,x,H+.11,front-5.8,w+.04,.22,12.12)
  block(0x887e6a,x,H-.08,front+.07,w,.12,.24)
  block(ivory,x,H+.39,front-.03,w,.43,.22)
  const frame=style===1?'#bec1b8':'#664f39'
  for(let i=0;i<levels;i++){
   const base=4.5+i*3.04,top=H-base-3.04
   const balcony=style<=1||style===3&&i%2===0
   if(style===1)rect('#948d80',.42,top+.31,w-.84,2.36)
   for(let j=0;j<cols;j++){
    const ww=style===1?bay-.42:style===2?1.14:1.75
    const cx=(j+.5)*bay
    windowAt(cx-ww/2,top+.52,ww,balcony?2.31:1.73,frame,style!==1)
    if(style===2){
     for(const s of [-1,1]){
       rect('#315352',cx+s*.882-.25,top+.5,.50,1.78)
       for(let t=0;t<16;t++)rect('#183638',cx+s*.882-.22,top+.57+.106*t,.44,.035)
     }
    }
    if(style===3&&j%2===0)block(ivory,start+j*bay+.11,base+1.52,front+.09,.23,3.04,.36)
   }
   fade(0,top,w,balcony?1:.4,.42)
   if(balcony){
     const rad=style===0?.78:.11,span=w-1.2-2*rad
     for(const [off,dep,c] of [[0,.21,ivory],[.31,.49,style===1?0xdad7c9:ivory],[.85,.055,ink],[1,.065,ink]]){
       const solid=off<.5
       block(c,x,base+off,front+(solid&&off===0?.59:1.14),span,dep,off===0?1.2:.125)
       if(style===0)for(const s of [-1,1]){
        for(let k=0;k<5;k++){
         const theta=(k+.5)*pi/10
         block(c,x+s*(span/2+rad*Math.sin(theta)),base+off,front+1.14-rad*(1-Math.cos(theta)),rad*.33,dep,.132,0,s*theta)
        }
       }
     }
     for(let j=-span/2;j<=span/2;j+=1.12)block(ink,x+j,base+.74,front+1.137,.041,.49,.041)
     if(rand()>.33){
       const px=x+(rand()-.5)*span*.83
       block(0xb56644,px,base+.58,front+.96,1.12,.27,.44)
       for(let n=-1;n<=1;n++)put(round,pick([0x476235,0x395942,0x657b37]),px+n*.32,base+.82,front+1.05,.28,rand()*.39+.16,.28)
     }
   }
  }
  // Ground floor shops and arched masonry soffits.
  rect('#5c5548',0,H-4.5,w,4.5)
  rect('#213034',0,H-3.9,w,3.9)
  const bays=Math.round(w/3.45),unit=w/bays
  for(let k=0;k<bays;k++){
    windowAt(k*unit+.25,H-3.2,unit-.5,2.97,'#504637',false)
    for(let n=0;n<3;n++)rect('#ffcb78',k*unit+.51+n*.47,H-2.82,.104,.105)
    if(style===2){
      a.fillStyle=wall;a.beginPath()
      a.moveTo(k*unit,H-4.5);a.lineTo(k*unit,H-2.34)
      a.arc((k+.5)*unit,H-2.34,unit/2,pi,2*pi);a.lineTo((k+1)*unit,H-4.5);a.fill()
    }
    const column=style===2?4.06:3.18
    block(ivory,start+k*unit+.08,column*.5,front+.12,.31,column,.56)
    block(0x887668,start+k*unit+.08,.36,front+.13,.39,.72,.6)
    block(0xb48d63,start+k*unit+.11+unit/2,1.12,front+.06,.035,.45,.128)
  }
  block(ivory,x,4.23,front+.16,w,.29,.7)
  if(style!==2){
    rect('#183037',0,H-4.13,w,.97)
    rect('#d99852',0,H-3.22,w,.035)
    a.save();a.translate(w*.5,H-3.44);a.scale(.015,.011)
    a.fillStyle='#ffe7b6';a.textAlign='center';a.font='bold 49px Arial';a.fillText(shopNames[id],0,0,595);a.restore()
    block(accent,x,2.91,front+.92,w-.4,.09,1.98,.214)
    block(accent,x,2.59,front+1.86,w-.4,.25,.062)
    block(ivory,x,2.49,front+1.89,w-.4,.033,.065)
    if(style===1)for(let r=0;r<14;r++)block(ivory,x+(r-6.5)*w/14,2.96,front+.94,.36,.021,1.93,.214)
    if(style===0||style===1)for(const s of [-1,0,1])cafe(x+s*w*.29,-1.29,accent)
  }
  fade(0,H-4.2,w,1.6,.42)
  a.restore()
  block(ivory,x+w*.19,H+.86,front-5,w*.41,1.7,6.5)
  block(0xeae3d1,x+w*.19,H+1.8,front-5,w*.42,.22,6.74)
  for(let k=0;k<3;k++){
    const tx=x+(rand()-.5)*(w-1.6)
    put(pole,ink,tx,H+.89,front-1.7,.026,1.56,.026)
    put(round,0xc3bbb0,tx,H+1.33,front-1.7,.56,.56,.106,-.41,rand()*2-1)
  }
   // Service cores on the party walls become visible above neighbouring roofs.
   for(const side of [-1,1]){
    const xx=x+side*w*.5
    for(const dz of [-3.42,-8.7]){
      block(0xbba895,xx,H*.48,front+dz,.17,H*.96,.115)
      for(let i=5.6;i<H-.5;i+=3.04){
        block(0x756a5e,xx,i,front+dz-.69,.07,1.28,.83)
        block(0x3b4b51,xx,i,front+dz-.69,.09,1.1,.72)
        block(ivory,xx,i-.61,front+dz-.69,.3,.11,.9)
      }
    }
   }
  id++
 }
 function tower(){
   const x=9,z=-17
   block(0xe6bc8b,x,19,z,8.94,38,8.94)
   block(ivory,x,1.2,z,9.35,2.4,9.35)
   // Glazed turquoise lozenges inside a tall, scalloped stone frame.
   a.save();a.translate(4*tile,2*tile);a.scale(tile/410,3*tile/1590)
   rect('#e6cda7',0,0,410,1590)
   function arch(cx,y,w,h,c){
     a.fillStyle=c;a.beginPath()
     a.moveTo(cx-w/2,y+h);a.lineTo(cx-w/2,y+w*.62)
     a.bezierCurveTo(cx-w*.56,y+w*.23,cx-w*.16,y+w*.17,cx,y)
     a.bezierCurveTo(cx+w*.16,y+w*.17,cx+w*.56,y+w*.23,cx+w/2,y+w*.62)
     a.lineTo(cx+w/2,y+h);a.fill()
   }
   for(const d of [24,359]){
    rect('#966743',d,0,28,1590)
    rect('#fff0cf',d+5,0,20,1590)
   }
   rect('#146057',0,45,410,63)
   for(let i=0;i<=20;i++){
    a.save();a.translate(i*20,75);a.rotate(pi/4);rect('#e9b660',-7,-7,14,14);a.restore()
   }
   for(const X of [106,172,238,304]){
     arch(X,133,54,135,'#fcf2d8');arch(X,144,42,117,'#473732')
   }
   arch(205,286,284,1192,'#895b42');arch(205,302,270,1162,'#ffe4b8')
   arch(205,321,242,1129,'#145c59');a.clip()
   for(let j=0;j<17;j++)for(let k=-3;k<=3;k++){
      a.save();a.translate(205+k*61+(j%2)*30.5,343+j*74);a.scale(1,1.75);a.rotate(pi/4)
      a.strokeStyle='#c3ac74';a.lineWidth=4;a.strokeRect(-24,-24,48,48)
      rect(j%2?'#388784':'#225455',-16,-16,32,32);rect('#0b3532',-10,-10,20,20);a.restore()
   }
   for(let j=0;j<4;j++)for(const d of [-1,1]){
      const X=205+d*35,Y=512+241*j
      arch(X,Y,61,125,'#ebc79b');arch(X,Y+7,48,112,'#13272b')
   }
   a.restore()
   for(let k=0;k<4;k++){
     orient(86,9,pi/2*k)
     panel(0,2.3,4.48,8.94,35.66,4,2,3)
     for(const i of [-1,1])block(ivory,i*4.27,20,4.49,.44,35.9,.17)
     for(let i=-5;i<=5;i++)block(ivory,i*.84,39.1,4.61,.43,.67,.46)
     for(let i=-2;i<=2;i++)block(sea,i*.72,41.1,2.12,.51,2.52,.13)
   }
   for(const [y,w,h,c] of [[36.53,9.17,.24,brass],[37.74,9.36,.41,ivory],[38.11,9.73,.31,sea],[38.5,9.95,.39,ivory],[40.97,4.22,5,ivory],[42.78,4.61,.37,brass],[43.16,4.84,.52,sea]]){
     block(c,0,y,0,w,h,w)
   }
   put(tiers,sea,0,44.33,0,3.67,1.93,3.67)
   put(pole,brass,0,46.41,0,.076,4.31,.076)
   for(let j=0;j<3;j++){
    const r=.64-j*.155
    put(round,brass,0,45.67+j*.89,0,r,r,r)
   }
   orient(69,0,-pi/2)
   block(0xd9be96,x,2.3,-8,24,4.6,6)
   for(let i=-3;i<=3;i++){
     const xx=x+i*3.2
     block(ivory,xx,1.5,-4.56,3.18,3,.81)
     block(0x573728,xx,1.28,-4.12,2.4,2.61,.12)
     put(round,0x573728,xx,2.49,-4.12,1.21,1.29,.10)
     for(let j=-5;j<=5;j++)block(0x39271f,xx+j*.205,1.67,-4.005,.018,3.06-Math.abs(j)*.13,.025)
     for(const s of [-1,1]){
       put(round,brass,xx+.16*s,1.37,-3.96,.057,.057,.057)
       block(brass,xx+.57*s,.59,-4.01,.95,.051,.05)
       block(brass,xx+.57*s,2.48,-4.01,.95,.051,.05)
     }
     block(ivory,xx+1.54,2.25,-4.03,.31,4.51,.4)
     block(ivory,xx+1.54,3.39,-4.03,.58,.31,.54)
   }
   block(ivory,x,4.55,-4.82,23.9,.35,2.56)
   block(sea,x,4.85,-5.12,24.28,.29,3.45)
   block(brass,x,5.04,-5.12,24.28,.1,3.45)
 }
 function side(x,z,angle,from,to,layout){
   orient(x,z,angle)
   block(0xc6b8a4,(from+to)/2,-.29,-27,to-from,.89,54)
   block(0xebd8b7,(from+to)/2,.132,-.08,to-from,.09,.14)
   for(let k=from+.1;k<to;k+=1.82)block(0x8f837b,k,.155,-2,.014,.01,4)
   let left=from
   for(const [right,style,floors] of layout){
    if(style>=0)facade(left,right-left,style,floors)
    left=right
   }
   for(let k=from+5;k<to;k+=13){
     const h=12+rand()*19-(x===69&&Math.abs(k-9)<16?7:0)
     const wall=pick([0xddcfc5,0xc6c5b4,0xe9d5bb]),depth=-31-rand()*3
     block(wall,k,h/2,depth,12.72,h,15)
     const theme=Math.abs(Math.round(k/13))%3
     panel(k,0,depth+7.55,12.72,h,theme,4)
     for(const s of [1,-1])panel(k+s*6.39,0,depth,14.99,h,theme,4,1,s*pi/2)
     block(ivory,k,h+.12,depth,12.93,.24,15.35)
     block(0xcdb9a5,k,h+1.5,-28,6.9,3,7)
     if(theme!==0){
       block(ink,k,h+4.8,-28,.08,5,.08)
       for(let i=0;i<3;i++)block(ink,k,h+6-i*.4,-28,1.54,.06,.06)
     }
   }
 }
 side(0,43,pi,-72,72,[[-55,0,4],[-36,2,3],[-22,3,6],[-2,1,4],[15,2,5],[34,0,6],[52,3,3],[72,1,5]])
 // Reuse the shopfronts, balconies and cafe terraces on the longer courses.
 const frontage={vertices:pos.length/3,count:indices.length,instances:new Map([...pool].map(([g,list])=>[g,list.length]))}
 side(69,0,-pi/2,-37,43,[[-20,1,4],[-3,3,3],[21,-1],[43,0,4]])
 side(-69,0,pi/2,-43,37,[[-26,2,4],[-11,0,5],[6,3,3],[22,1,6],[37,2,4]])
 tower()
 for(let i=0;i<3;i++){
   a.save();a.translate(tile*i,4*tile);a.scale(tile/13,tile/24)
   rect(['#dbc3a6','#ede5cf','#c7c2bb'][i],0,0,13,24)
   for(let y=1;y<24;y+=3.2){
    const ledge=i===1||i===0&&y>9
    if(ledge)rect('#6b6961',.42,y-.2,12.16,2.24)
    for(let j=0;j<5;j++)windowAt(.8+2.52*j,y,1.23,1.84,'#8d897a',true)
    if(ledge){
      rect('#fbf2e0',.23,y+1.5,12.54,.52)
      rect('#5e5143',.23,y+1.16,12.54,.064)
      fade(.23,y+2.02,12.54,.94,.5)
    }
   }
   a.restore()
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 const coating=new T.MeshStandardMaterial({map:texture,roughness:.81})
 coating.onBeforeCompile=s=>{
   s.uniforms.renderTexture={value:plaster}
   s.fragmentShader='uniform sampler2D renderTexture;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 tint=texture2D(renderTexture,vMapUv*vec2(29.,33.)).rgb;
    diffuseColor.rgb*=.78+.33*tint;
    if(diffuseColor.b>diffuseColor.r*1.35 && diffuseColor.r<.14) {
      vec3 direction=inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(vNormal)),viewMatrix);
      diffuseColor.rgb+=vec3(.12,.22,.31)*smoothstep(-.04,.50,direction.y);
    }`)
 }
 const walls=new T.Mesh(geo,coating)
 walls.receiveShadow=true;group.add(walls)
 const mat=new T.MeshStandardMaterial({roughness:.77})
 const shops=new T.Group()
 const front=geo.clone()
 front.setDrawRange(0,frontage.count)
 const skin=new T.Mesh(front,coating)
 skin.receiveShadow=true;shops.add(skin)
 for(const [geometry,instances] of pool){
   const mesh=new T.InstancedMesh(geometry,mat,instances.length)
   instances.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))})
   mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh)
   if(frontage.instances.has(geometry)){
     const row=mesh.clone()
     row.count=frontage.instances.get(geometry)
     row.computeBoundingSphere()
     shops.add(row)
   }
 }

 for(const [x,z,w,h] of [[167,8,.82,.96],[383,10,.91,1.24],[502,8,.74,.82]]){
   const row=shops.clone()
   row.position.set(x,-.76,z-43);row.scale.set(w,h,1)
   track.add(row)
 }
}
