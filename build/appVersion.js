import {randomBytes} from 'node:crypto';
export function createAppVersion(now=new Date()){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now).map(part=>[part.type,part.value]));
  return `${parts.year}.${parts.month}.${parts.day}-${parts.hour}${parts.minute}${parts.second}-${randomBytes(3).toString('hex')}`;
}
export function buildVersionPlugin(version){
  return {
    name:'slide-studio-build-version',
    transformIndexHtml(){return [{tag:'meta',attrs:{name:'app-version',content:version},injectTo:'head'}];},
    generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify({version,timeZone:'Asia/Kolkata'})});},
  };
}
