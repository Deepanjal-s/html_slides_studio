import {useSyncExternalStore} from 'react';
import {subscribe,getSnapshot,installApp,dismissInstall,updateApp,dismissUpdate,dismissReady} from '../lib/pwa';
import './pwa.css';

export function InstallPrompt(){
  const state=useSyncExternalStore(subscribe,getSnapshot);
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(state.installed||state.dismissed||(!state.install&&!ios))return null;
  return <aside className="install-card" aria-label="Install Slide Studio"><span className="install-star" aria-hidden="true">✦</span><div><strong>Keep your creativity one tap away!</strong><p>{state.install?'Add Slide Studio to your home screen. Create and present offline.':'To install, open Share in Safari, then choose Add to Home Screen.'}</p></div>{state.install&&<button onClick={()=>installApp().catch(()=>{})}>Install Slide Studio</button>}<button className="pwa-secondary" onClick={dismissInstall}>Not now</button></aside>;
}

export default function PwaStatus(){
  const state=useSyncExternalStore(subscribe,getSnapshot);
  if(!state.offline&&!state.update&&!state.ready)return null;
  return <aside className="pwa-status" role="status">{state.update?<><span>A new version is ready. Save your work before updating.</span><button onClick={()=>updateApp(true)}>Update now</button><button onClick={dismissUpdate}>Later</button></>:<span>{state.offline?'You’re offline. Create and present here; cloud features need internet.':'Ready for offline adventures! Your app is saved on this device.'}</span>}{state.ready&&!state.offline&&!state.update&&<button onClick={dismissReady} aria-label="Dismiss offline ready message">Got it</button>}</aside>;
}
