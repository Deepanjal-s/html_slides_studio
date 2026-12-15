import {registerSW} from 'virtual:pwa-register';

let state={install:null,installed:window.matchMedia('(display-mode: standalone)').matches||Boolean(navigator.standalone),offline:!navigator.onLine,ready:false,update:false,dismissed:false};
const listeners=new Set();
const publish=patch=>{state={...state,...patch};listeners.forEach(fn=>fn());};
export const subscribe=fn=>{listeners.add(fn);return()=>listeners.delete(fn);};
export const getSnapshot=()=>state;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();publish({install:event});});
window.addEventListener('appinstalled',()=>publish({installed:true,install:null}));
window.matchMedia('(display-mode: standalone)').addEventListener('change',event=>publish({installed:event.matches}));
window.addEventListener('online',()=>publish({offline:false}));
window.addEventListener('offline',()=>publish({offline:true}));
export const dismissInstall=()=>publish({dismissed:true});
export async function installApp(){
  const event=state.install;
  if(!event)return;
  await event.prompt();
  const choice=await event.userChoice;
  publish({install:null,dismissed:choice.outcome!=='accepted',installed:choice.outcome==='accepted'});
}
let registration,workerUrl,lastCheck=0,checking=false,reloadAccepted=false,reloading=false;
function reloadAcceptedUpdate(){if(reloadAccepted&&!reloading){reloading=true;window.location.reload();}}
// Also handles a waiting worker installed by another tab or discovered soon after startup.
navigator.serviceWorker?.addEventListener('controllerchange',reloadAcceptedUpdate);
async function checkForUpdates(){
  if(!registration||registration.installing||!navigator.onLine||document.visibilityState==='hidden'||checking||Date.now()-lastCheck<30000)return;
  checking=true;lastCheck=Date.now();
  try{
    // Bypass the HTTP cache before asking the browser to discover a newer worker.
    const response=await fetch(workerUrl,{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(response.ok)await registration.update();
  }catch{/* Offline editing and the active version remain available. */}
  finally{checking=false;}
}
const activateUpdate=registerSW({
  immediate:true,
  onNeedRefresh:()=>publish({update:true}),
  onOfflineReady:()=>publish({ready:true}),
  onNeedReload:reloadAcceptedUpdate,
  onRegisteredSW(url,registered){registration=registered;workerUrl=url;checkForUpdates();},
});
export async function updateApp(){
  reloadAccepted=true;
  if(registration?.waiting){registration.waiting.postMessage({type:'SKIP_WAITING'});await activateUpdate(true);}
  else reloadAcceptedUpdate();
}
window.addEventListener('online',()=>{lastCheck=0;checkForUpdates();});
window.addEventListener('focus',checkForUpdates);
document.addEventListener('visibilitychange',checkForUpdates);
setInterval(checkForUpdates,60*60*1000);
export const dismissUpdate=()=>publish({update:false});

export const dismissReady=()=>publish({ready:false});
