// The main mode: one timed line from the same start, so scores compare.
export const LENGTH=90,SPOT=6
const key='casa-run-1'
export function scoreRun(){
 let rows=[]
 try{rows=JSON.parse(localStorage.getItem(key)||'[]').filter(n=>Number.isFinite(n)).slice(0,5)}catch{rows=[]}
 const run={
  state:'ready',left:LENGTH,rank:-1,chain:0,falls:0,rushes:0,
  get best(){return rows[0]||0},
  get top(){return rows},
  reset(){Object.assign(run,{state:'ready',left:LENGTH,rank:-1,chain:0,falls:0,rushes:0})},
  start(){if(run.state==='ready')run.state='running'},
  // True once, on the step where time runs out.
  step(dt,score){
   if(run.state!=='running')return false
   run.left-=dt
   if(run.left>1e-6)return false
   run.left=0;run.state='over'
   if(score>0){
    const at=rows.findIndex(n=>score>n),i=at<0?rows.length:at
    rows.splice(i,0,score);rows=rows.slice(0,5);run.rank=i<5?i:-1
    try{localStorage.setItem(key,JSON.stringify(rows))}catch{}
   }
   return true
  }
 }
 return run
}
export const clock=s=>{const n=Math.ceil(s);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
