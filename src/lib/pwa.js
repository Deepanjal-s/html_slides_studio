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
export const updateApp=registerSW({immediate:true,onNeedRefresh:()=>publish({update:true}),onOfflineReady:()=>publish({ready:true})});
export const dismissUpdate=()=>publish({update:false});

export const dismissReady=()=>publish({ready:false});
