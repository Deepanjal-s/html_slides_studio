const DB_NAME='slide-studio-presenter';
const SNAPSHOT_TTL=24*60*60*1000;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function database(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB_NAME,1);
    request.onupgradeneeded=()=>request.result.createObjectStore('snapshots');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
export async function storePresenterSnapshot(id,presentation){
  const db=await database();
  try{
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('snapshots','readwrite');
      const store=tx.objectStore('snapshots');
      store.put({presentation,createdAt:Date.now()},id);
      const cursor=store.openCursor();
      cursor.onsuccess=()=>{const row=cursor.result;if(row){if(row.value.createdAt<Date.now()-SNAPSHOT_TTL)row.delete();row.continue();}};
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close();}
}
export async function loadPresenterSnapshot(id){
  if(!UUID.test(id))throw new Error('This local presentation link is invalid. Open Present from your editor.');
  const db=await database();
  try{
    const snapshot=await new Promise((resolve,reject)=>{
      const request=db.transaction('snapshots').objectStore('snapshots').get(id);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    if(snapshot&&snapshot.createdAt>Date.now()-SNAPSHOT_TTL)return snapshot.presentation;
    return null;
  }finally{db.close();}
}
export function presenterUrl(base=window.location.href){return new URL('present.html',base);}
export async function openLocalPresenter(presentation,start=0){
  const id=crypto.randomUUID();
  const url=presenterUrl();url.searchParams.set('local',id);url.searchParams.set('start',String(Math.max(0,start)));
  // Open synchronously during the click/keyboard event so popup blockers can recognise it.
  const tab=window.open(url.href,'_blank');
  if(!tab)throw new Error('Your browser blocked the new presentation tab. Allow pop-ups for Slide Studio and try again.');
  tab.opener=null;
  try{await storePresenterSnapshot(id,structuredClone(presentation));}
  catch{throw new Error('This device could not prepare your slides. Free some browser storage or save a PowerPoint copy.');}
}
// pin: the school PIN. The shared sign-in server serves several schools, and the PIN tells it which one holds the presentation.
export function buildShareUrl({pin,id,token,start=0},base=window.location.href){
  if(!UUID.test(id || '')||!UUID.test(token || ''))throw new Error('A valid shared presentation and token are required.');
  const url=presenterUrl(base);
  if(String(pin || '').trim())url.searchParams.set('pin',String(pin).trim());
  url.searchParams.set('id',id);
  if(start>0)url.searchParams.set('start',String(Math.floor(start)));
  url.hash=new URLSearchParams({share:token}).toString();
  return url.href;
}
export function parsePresenterLink(href){
  const url=new URL(href);
  const start=Number(url.searchParams.get('start') || 0);
  if(!Number.isSafeInteger(start)||start<0)throw new Error('The starting slide in this link is invalid.');
  const local=url.searchParams.get('local');
  if(local){if(!UUID.test(local))throw new Error('This local presentation link is invalid.');return {local,start};}
  const pin=url.searchParams.get('pin');const id=url.searchParams.get('id');
  const token=new URLSearchParams(url.hash.slice(1)).get('share');
  if(!UUID.test(id || '')||!UUID.test(token || ''))throw new Error('This share link is incomplete. Ask the sender to copy a fresh presentation link.');
  return {pin:pin?.trim()||null,id,token,start};
}
