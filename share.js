// The end-of-run challenge: the system share sheet, or the clipboard.
export const url='https://casarush.vercel.app/'
export const message=score=>'I scored '+score.toLocaleString('en-US')+' in Casa Rush. Can you beat it?'
export async function share(score,nav=navigator){
 const text=message(score)
 if(nav.share){
  try{await nav.share({title:'Casa Rush',text,url});return 'shared'}
  catch(err){if(err.name==='AbortError')return 'cancelled'}
 }
 try{await nav.clipboard.writeText(text+' '+url);return 'copied'}catch{return 'failed'}
}
