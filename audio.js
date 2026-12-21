// All sounds run on a single audio clock. The recorded deck hits and wheel
// bed are embedded as 24 kHz PCM so the first push needs no network/decode.
export function sound(options){
 let ctx,master,noise,wheels,wind,steel,skid,bank={},step=0,beat=0,next=0
 const jitter=()=>.94+.12*Math.random()
 function sample(name){
  const str=atob(document.getElementById(name+'.pcm').textContent)
  const raw=new Int16Array(Uint8Array.from(str,c=>c.charCodeAt(0)).buffer)
  const blend=name==='roll'?2400:0
  const buf=ctx.createBuffer(1,raw.length-blend,24000)
  const out=buf.getChannelData(0)
  for(let i=0;i<out.length;i++){
   const t=i<blend?i/blend:1
   out[i]=(t===1?raw[i]:raw[i]*Math.sin(t*Math.PI/2)+raw[i+out.length]*Math.cos(t*Math.PI/2))/32768
  }
  return buf
 }
 function loop(buf,type,freq,q){
  const src=ctx.createBufferSource(),gain=ctx.createGain(),eq=ctx.createBiquadFilter()
  src.buffer=buf;src.loop=true;eq.type=type;eq.frequency.value=freq;eq.Q.value=q
  gain.gain.value=0;src.connect(eq).connect(gain).connect(master);src.start(0,Math.random()*.35)
  return (level,rate,hz,t=.065)=>{
   gain.gain.setTargetAtTime(level,ctx.currentTime,t)
   src.playbackRate.setTargetAtTime(rate,ctx.currentTime,.078)
   eq.frequency.setTargetAtTime(hz,ctx.currentTime,.085)
  }
 }
 function start(){
  if(!window.AudioContext)return
  if(!ctx){
   ctx=new AudioContext()
   master=ctx.createGain()
   const limiter=ctx.createDynamicsCompressor()
   limiter.threshold.value=-9;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.135
   master.connect(limiter).connect(ctx.destination)
   for(const n of ['pop','land','roll'])bank[n]=sample(n)
   noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
   const samples=noise.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   wheels=loop(bank.roll,'lowpass',3300,.38)
   steel=loop(bank.roll,'bandpass',1650,2.8)
   skid=loop(noise,'bandpass',2350,1.9)
   wind=loop(noise,'lowpass',490,.54)
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  master.gain.setTargetAtTime(options.mute?0:.69,ctx.currentTime,.015)
 }
 function hit(buf,level,rate,hz,seconds,delay=0,type='lowpass'){
  const src=ctx.createBufferSource(),eq=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime+delay
  src.buffer=buf;src.playbackRate.value=rate*jitter()
  eq.type=type;eq.frequency.value=hz;eq.Q.value=type==='bandpass'?2:.64
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.003)
  g.gain.exponentialRampToValueAtTime(.0001,t+seconds)
  src.connect(eq).connect(g).connect(master);src.start(t,buf===noise?Math.random():0);src.stop(t+seconds+.01)
 }
 function play(event,p){
  if(!ctx||options.mute)return
  const onFoot=p?.foot||p?.walking,impact=p?.impact??.5
  if(event==='clear'||event==='ring'){
   // A pair of soft, short bell partials only for objectives.
   for(const [i,f] of (event==='clear'?[587,880,1174]:[880,1174]).entries()){
    const src=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.083
    src.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.068,t+.008)
    g.gain.exponentialRampToValueAtTime(.0001,t+.36)
    src.connect(g).connect(master);src.start(t);src.stop(t+.37)
   }
  }else if(event==='step'||event==='push'||onFoot&&(event==='land'||event==='pop')){
   const weight=event==='land'?.54:event==='push'?.29:.22
   hit(bank.land,weight,.64+.045*(step++%2),480,.16)
   hit(noise,.082,1,1460,event==='push'?.26:.13,.013,'bandpass')
  }else if(event==='pop'){
   hit(bank.pop,.72,1.21,8200,.24)
   hit(noise,.05,1,2900,.22,.045,'bandpass')
  }else if(event==='land'){
   hit(bank.land,.4+.38*impact,1.16-.21*impact,5200,.35)
   hit(bank.pop,.12+.14*impact,.84,2200,.14,.046)
  }else if(event==='grind'){
   hit(bank.pop,.46,1.4,3900,.24)
   hit(noise,.24,1,2400,.17,0,'bandpass')
  }else if(event==='rush'){
   for(const [i,f] of [330,440,554,880].entries())thump(ctx.currentTime+i*.07,f,f*1.5,.12,.3,'square')
  }else if(event==='stumble'){
   hit(bank.land,.46,.9,2200,.22)
   hit(noise,.18,1,1500,.3,.03,'bandpass')
  }else if(event==='bail'){
   hit(bank.land,.86,.75,3100,.48)
   hit(bank.pop,.54,.86,4900,.24,.21)
   hit(bank.land,.31,1.06,2600,.38,.38)
  }
 }
 function thump(t,from,to,level,length,type='sine'){
  const src=ctx.createOscillator(),g=ctx.createGain()
  src.type=type;src.frequency.setValueAtTime(from,t);src.frequency.exponentialRampToValueAtTime(to,t+length)
  g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.0001,t+length)
  src.connect(g).connect(master);src.start(t);src.stop(t+length+.01)
 }
 // The Rush beat: eighth notes at 132 bpm, scheduled just ahead of the clock.
 function music(){
  if(next<ctx.currentTime){next=ctx.currentTime+.02;beat=0}
  while(next<ctx.currentTime+.15){
   const n=beat%8
   if(n%2===0)thump(next,150,48,.5,.16)
   else hit(noise,.11,1,7200,.07,Math.max(0,next-ctx.currentTime),'highpass')
   if(n===2||n===6)hit(noise,.2,1,1900,.15,Math.max(0,next-ctx.currentTime),'bandpass')
   const note=[55,55,82.4,55,65.4,55,98,82.4][n]
   thump(next,note*2,note*2,.13,.2,'sawtooth')
   beat++;next+=60/132/2
  }
 }
 function roll(p){
  if(!ctx)return
  if(p?.rush&&!options.mute)music()
  const v=p?Math.min(1.35,p.v/17):0,rail=!!p?.rail
  const pressure=p?.on&&!rail?Math.min(1,v*2.1):0
  const gust=Math.min(1,Math.max(0,v-.28)+(p?.wind||0)*.22*Math.min(1,v*2))
  wheels(pressure*(.235+.24*v),.66+.87*v,1850+4300*v,.029)
  steel(rail?.53+.18*v:0,1.34+1.1*v,p?.boardslide?1120:2120+600*v,.031)
  skid(rail?.094:pressure*(p?.brake||0)*.21,1,rail?2850:1340+v*510,.046)
  wind(.12*gust,.82+.17*v,310+gust*590,.16)
 }
 return {start,play,roll}
}
