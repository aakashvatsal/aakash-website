/** Initial editorial test windows in Asia/Kolkata; not measured optimal times. */
export function suggestedPostingTime(brand: "personal"|"8lete"|"frayto", date:string, platform:string, format:string):string {
  const weekday=new Date(`${date}T00:00:00Z`).getUTCDay();
  const weekend=weekday===0||weekday===6;
  if(platform==='linkedin')return weekend?'10:00 AM':brand==='frayto'?'09:00 AM':'09:30 AM';
  if(platform==='instagram')return format==='story'?'08:30 AM':weekend?'06:00 PM':format==='carousel'?'07:00 PM':'07:30 PM';
  if(platform==='youtube')return weekend?'05:00 PM':format==='long_video'||format==='youtube-long'?'06:00 PM':'08:00 PM';
  if(platform==='x')return '12:30 PM';
  if(platform==='email')return '10:30 AM';
  if(platform==='website')return '11:00 AM';
  if(platform==='facebook')return '06:30 PM';
  if(platform==='whatsapp')return '08:30 AM';
  return '12:00 PM';
}
