// Shared cross sections for the timed skating routes, in metres.
export const end=520
export const seam=112.70
export const gates=[104,204,324,432]
// Ramp foot, takeoff, end of bank, height above the deck.
export const kickers=[
 [121,129,139,1.85],[176,182,191,1.3],
 [269,278,290,2.2],[350,356,365,1.24],[453,462,476,2.35]
]
export const extensionRails=[
 [78,91,-1.32],[96,102,2.92],[149,164,1.46],
 [152,161,-1.7],[211,221,-.46],[245,259,1.46],
 [244,256,-2.14],[302,315,2.87],[333,341,1.46],
 [376,388,-1.37],[396,408,1.46],[393,405,3.71],
 [417,426,-.64],[481,492,1.46],[497,508,-1.32]
].map(([a,b,z])=>{
 const h=deck(a)+.49
 return [a,b,z,h,h]
})
function ease(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
export function deck(x){
 // Lift over the marina, then descend under the arcades.
 let y=-.6+4.6*ease(222,242,x)*ease(320,296,x)
 for(const [a,b,c,h] of kickers){
   if(x>=a&&x<c)return y+h*(x<b?((x-a)/(b-a))**2:ease(c,b,x))
 }
 return y
}
export function approach(x){
 return kickers.find(([a,b])=>x>a-6&&x<b)
}
