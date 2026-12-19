import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {Icon} from './StudioShell';
import {createStudentCloud,forgetStudentSession,storedPin,rememberPin,forgetPin} from '../lib/studentCloud';
import {cloudLinkFor,packCloudDocument,unpackCloudDocument} from '../lib/cloudDocument';
import {buildShareUrl} from '../lib/presenter';
import ShareLinkResult from './ShareLinkResult';
import '../cloud.css';
const CloudContext=createContext(null);
// Errors that mean the share link needs (a different) school PIN.
const PIN_ERRORS=['PIN_REQUIRED','SCHOOL_PIN_REJECTED','SCHOOL_PIN_MISMATCH'];
export function CloudButton({compact=false,share=false}){
  const cloud=useContext(CloudContext);if(!cloud)return null;
  return <button className={`cloud-entry ${compact?'cloud-entry-compact':''}`} aria-label={share?'Share':cloud.session?'My cloud':'Student sign in'} onClick={()=>cloud.open(share?'share':'library')}><Icon name="cloud" size={20}/><span>{share?'Share':cloud.session?'My cloud':'Student sign in'}{!compact&&<small>{cloud.session?cloud.session.student.name:'Optional · Save across devices'}</small>}</span></button>;
}
export default function StudentCloud({children,currentPresentation,onLoad,onSaved}){
  const api=useRef(null);if(!api.current)api.current=createStudentCloud();
  const [session,setSession]=useState(null),[visible,setVisible]=useState(false),[mode,setMode]=useState('library');
  const [admission,setAdmission]=useState(''),[phone,setPhone]=useState(''),[showPhone,setShowPhone]=useState(false);
  const [method,setMethod]=useState('class_pin'),[classPin,setClassPin]=useState(''),[password,setPassword]=useState('');
  const clearSecrets=()=>{setPhone('');setShowPhone(false);setClassPin('');setPassword('');};
  const [pin,setPin]=useState(''),[showPin,setShowPin]=useState(false),[pinStored,setPinStored]=useState(false),[sharePin,setSharePin]=useState('');
  const [items,setItems]=useState([]),[listed,setListed]=useState(false),[busy,setBusy]=useState(''),[error,setError]=useState(null),[notice,setNotice]=useState(''),[shareUrl,setShareUrl]=useState('');
  const active=useRef(null),generation=useRef(0),dialog=useRef(null),opener=useRef(null),restoreGeneration=useRef(0),pendingShare=useRef(null);
  function replaceSession(next){
    if(active.current?.accountKey!==next?.accountKey){generation.current++;setItems([]);setListed(false);setShareUrl('');}
    active.current=next;setSession(next);
  }
  function report(reason){setError({message:reason.message,code:reason.code});if(reason.status===401||reason.code==='SIGN_IN_REQUIRED')replaceSession(null);}
  // One server session is restored across all apps; never restore phone credentials from storage.
  useEffect(()=>{
    forgetStudentSession();let disposed=false;
    const restore=async()=>{const version=++restoreGeneration.current;try{const next=await api.current.restore();if(!disposed&&version===restoreGeneration.current)replaceSession(next);}catch(reason){if(!disposed&&version===restoreGeneration.current&&reason.status===401)replaceSession(null);}};
    restore();window.addEventListener('focus',restore);
    return()=>{disposed=true;window.removeEventListener('focus',restore);};
  },[]);
  async function refresh(student=active.current){
    if(!student)return;const version=generation.current;setItems([]);setListed(false);
    let result;try{result=await api.current.list(student);}catch(reason){if(version===generation.current)throw reason;return;}
    if(version!==generation.current||active.current?.accountKey!==student.accountKey)return;
    setItems(result);setListed(true);
  }
  function close(){if(busy)return;setVisible(false);clearSecrets();setAdmission('');setPin('');setShowPin(false);setSharePin('');setShareUrl('');setError(null);requestAnimationFrame(()=>opener.current?.focus());}
  function open(nextMode='library'){opener.current=document.activeElement;setMode(nextMode);setVisible(true);setError(null);setNotice('');setShareUrl('');clearSecrets();setAdmission('');const remembered=storedPin();setPin(remembered);setPinStored(!!remembered);setShowPin(false);setSharePin('');}
  useEffect(()=>{
    if(!visible)return;dialog.current?.showModal();const modal=dialog.current;
    // showModal() focuses the first control; start where the student types next (PIN, or admission when the PIN is remembered).
    if(!session)document.getElementById(storedPin()?'student-admission':'student-pin')?.focus();
    if(session){setBusy(mode==='share'?'Preparing your share link':'Loading your cloud');(mode==='share'?prepareShare(session):refresh(session)).catch(report).finally(()=>setBusy(''));}
    return()=>modal?.close();
  // Each dialog opening reads current server data; login explicitly refreshes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[visible]);
  async function login(event){
    event.preventDefault();const schoolPin=pin.trim();
    if(!schoolPin){setError({message:'Enter your school PIN.',code:'PIN_REQUIRED'});document.getElementById('student-pin')?.focus();return;}
    setBusy('Checking your student details');setError(null);setNotice('');restoreGeneration.current++;
    try{await signedIn(method==='password'?await api.current.signInWithPassword(admission,password,schoolPin):await api.current.signIn(admission,phone,schoolPin,classPin.trim()),schoolPin);}
    catch(reason){
      // A remembered PIN that no longer works is forgotten, so the next try starts clean.
      if(reason.code==='SCHOOL_PIN_REJECTED'&&schoolPin===storedPin()){forgetPin();setPinStored(false);}
      report(reason);
    }finally{clearSecrets();setBusy('');}
  }
  async function signedIn(next,schoolPin){rememberPin(schoolPin);setPinStored(true);replaceSession(next);clearSecrets();setAdmission('');if(mode==='share')await prepareShare(next);else await refresh(next);}
  function changePassword(){
    setError(null);
    Promise.resolve().then(()=>api.current.setPassword({pin:pin.trim()||storedPin(),admission:session?'':admission.trim(),onSignedIn:async(next,schoolPin)=>{
      restoreGeneration.current++;setBusy('Loading your cloud');setError(null);
      try{await signedIn(next,schoolPin);setNotice('Your password is saved.');}catch(reason){report(reason);}finally{setBusy('');}
    }})).catch(report);
  }
  function forgetRememberedPin(){forgetPin();setPin('');setPinStored(false);document.getElementById('student-pin')?.focus();}
  // Share links carry the school PIN so they open the right school's copy. The PIN remembered at sign-in is used;
  // if this device has none (signed in from another app), the dialog asks for it and remembers it once it works.
  async function makeShareUrl(student,id,schoolPin=storedPin()){
    pendingShare.current=id;
    const shared=await api.current.share(student,id,schoolPin);
    if(schoolPin&&schoolPin!==storedPin()){rememberPin(schoolPin);setPinStored(true);}
    pendingShare.current=null;setSharePin('');
    return buildShareUrl({pin:schoolPin,id:shared.id,token:shared.share_token});
  }
  async function shareWithPin(event){
    event.preventDefault();const schoolPin=sharePin.trim(),student=active.current,id=pendingShare.current;
    if(!schoolPin){setError({message:'Enter your school PIN.',code:'PIN_REQUIRED'});return;}
    if(!student||!id)return;const version=generation.current;setBusy('Creating your presentation link');setError(null);
    try{const url=await makeShareUrl(student,id,schoolPin);if(version===generation.current)setShareUrl(url);}
    catch(reason){if(version===generation.current)report(reason);}finally{setBusy('');}
  }
  async function signOut(){
    setBusy('Signing out of your apps');setError(null);restoreGeneration.current++;
    try{await api.current.signOut();replaceSession(null);setNotice('Signed out of your connected apps. Your work on this device is still here.');setPhone('');setAdmission('');setShowPhone(false);}
    catch(reason){report(reason);}finally{setBusy('');}
  }
  async function saveToCloud(asNew=false){
    const student=active.current;if(!student||!currentPresentation)return;
    const version=generation.current,snapshot=structuredClone(currentPresentation);setBusy('Saving your ideas to the cloud');setError(null);setNotice('');
    try{const result=await api.current.save(student,snapshot,packCloudDocument(snapshot),asNew);if(version!==generation.current)return;
      await onSaved(snapshot.id,cloudLinkFor(student,result),result.updated_at,snapshot.updatedAt);setNotice(`“${snapshot.title}” is saved in your cloud.`);
      try{await refresh(student);}catch{setNotice('Saved. Refresh your cloud list to see it.');}
    }catch(reason){if(version===generation.current)report(reason);}finally{setBusy('');}
  }
  async function loadFromCloud(item){
    const student=active.current,version=generation.current;setBusy(`Opening ${item.title}`);setError(null);
    try{const result=await api.current.load(student,item.id),presentation=await unpackCloudDocument(result.document);if(version!==generation.current)return;
      await onLoad({...presentation,cloudLink:cloudLinkFor(student,result),cloudSavedAt:result.updated_at});setVisible(false);
    }catch(reason){if(version===generation.current)report(reason);}finally{setBusy('');}
  }
  async function prepareShare(student=active.current,asNew=false){
    if(!student)return;if(!currentPresentation)throw new Error('Open a presentation before sharing.');
    const version=generation.current,snapshot=structuredClone(currentPresentation);setError(null);setShareUrl('');
    const saved=await api.current.save(student,snapshot,packCloudDocument(snapshot),asNew);if(version!==generation.current)return;
    await onSaved(snapshot.id,cloudLinkFor(student,saved),saved.updated_at,snapshot.updatedAt);
    const url=await makeShareUrl(student,saved.id);if(version!==generation.current)return;
    setShareUrl(url);
  }
  async function shareCurrent(asNew=false){setBusy('Creating your presentation link');try{await prepareShare(active.current,asNew);}catch(reason){report(reason);}finally{setBusy('');}}
  async function copyShareUrl(item){
    const version=generation.current;setBusy('Preparing your presentation link');setError(null);
    try{const url=await makeShareUrl(active.current,item.id);if(version!==generation.current)return;
      setShareUrl(url);try{await navigator.clipboard.writeText(url);setNotice('Share URL copied. Anyone with the link can view it.');}catch{setNotice('Your link is ready below.');}
    }catch(reason){if(version===generation.current)report(reason);}finally{setBusy('');}
  }
  async function stopSharing(item){const version=generation.current;setBusy('Turning off sharing');setError(null);try{await api.current.unshare(active.current,item.id);if(version!==generation.current)return;setShareUrl('');setNotice(`Sharing is off for “${item.title}”.`);}catch(reason){if(version===generation.current)report(reason);}finally{setBusy('');}}
  async function retry(){setBusy('Refreshing your cloud');setError(null);try{await refresh();}catch(reason){report(reason);}finally{setBusy('');}}
  return <CloudContext.Provider value={{session,open}}>{children}{visible&&<dialog ref={dialog} className="student-cloud-dialog" aria-labelledby="cloud-title" onCancel={event=>{event.preventDefault();close();}}>
    <header className="cloud-dialog-header"><span className="cloud-symbol"><Icon name="cloud" size={30}/></span><div><span className="eyebrow">YOUR IDEAS CAN TRAVEL</span><h2 id="cloud-title">{mode==='share'?'Share your presentation':session?'Your cloud creations':'Student sign in'}</h2></div><button className="cloud-close" aria-label="Close student cloud" disabled={!!busy} onClick={close}>×</button></header>
    {!session?<><p className="cloud-intro">Sign in with your school details. Your sign-in works across Slide Studio, HTML Studio and Sheet Studio. You can also keep creating on this device.</p>
    <form className="cloud-login-form" onSubmit={login}><label htmlFor="student-pin">School PIN</label><div className="cloud-phone-field"><input id="student-pin" type={showPin?'text':'password'} autoComplete="off" maxLength={64} required disabled={!!busy} value={pin} onChange={e=>{setPin(e.target.value);setError(null);}} placeholder="Your teacher gives you this"/><button type="button" aria-controls="student-pin" aria-pressed={showPin} aria-label={showPin?'Hide school PIN':'Show school PIN'} disabled={!!busy} onClick={()=>setShowPin(!showPin)}>{showPin?'Hide':'Show'}</button></div>{pinStored&&<small className="cloud-pin-remembered">This device remembers your school PIN. <button type="button" className="cloud-pin-forget" disabled={!!busy} onClick={forgetRememberedPin}>Forget it</button></small>}<fieldset className="cloud-method" disabled={!!busy}><legend>Sign in with</legend>{[['class_pin','Class PIN'],['password','My password']].map(([value,label])=><label key={value}><input type="radio" name="student-method" value={value} checked={method===value} onChange={()=>{setMethod(value);setError(null);}}/> {label}</label>)}</fieldset><label htmlFor="student-admission">Admission number</label><input id="student-admission" autoComplete="username" maxLength={128} required disabled={!!busy} value={admission} onChange={e=>{setAdmission(e.target.value);setError(null);}} placeholder="Your school admission number"/>{method==='password'?<><label htmlFor="student-password">Password</label><input id="student-password" type="password" autoComplete="off" maxLength={72} required disabled={!!busy} value={password} onChange={e=>{setPassword(e.target.value);setError(null);}}/></>:<><label htmlFor="student-class-pin">Class PIN</label><input id="student-class-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={20} disabled={!!busy} value={classPin} onChange={e=>{setClassPin(e.target.value);setError(null);}} placeholder="6 digits from your teacher"/><small>Leave it empty if your school does not use class PINs.</small><label htmlFor="student-phone">Registered phone number</label><div className="cloud-phone-field"><input id="student-phone" type={showPhone?'text':'password'} inputMode="tel" autoComplete="off" maxLength={64} required disabled={!!busy} value={phone} onChange={e=>{setPhone(e.target.value);setError(null);}} placeholder="The phone number your school has"/><button type="button" aria-controls="student-phone" aria-pressed={showPhone} aria-label={showPhone?'Hide registered phone number':'Show registered phone number'} disabled={!!busy} onClick={()=>setShowPhone(!showPhone)}>{showPhone?'Hide':'Show'}</button></div></>}<button type="button" className="cloud-pin-forget" disabled={!!busy} onClick={changePassword}>Set or change my password</button><small>Ask a grown-up if you need help finding these details.</small><button className="student-primary" type="submit" disabled={!!busy}>{busy||'Sign in to my cloud'}<Icon name="arrow" size={18}/></button></form><p className="cloud-local-note">The school PIN tells the sign-in service which school you are in. Ask your teacher if you don’t know it.</p></>:mode==='share'?<>
      {!shareUrl&&!busy&&<section className="current-share-setup"><h3>{currentPresentation?.title||'Your presentation'}</h3><p>Save this presentation and create a link anyone can view.</p><button className="student-primary" onClick={()=>shareCurrent(false)}>Create share link</button>{error?.code==='VERSION_CONFLICT'&&<button onClick={()=>shareCurrent(true)}>Share as a new cloud copy</button>}</section>}
      {busy&&<div className="current-share-loading" aria-busy="true"><span className="share-spinner" aria-hidden="true"/><p role="status">{busy}…</p><small>Your QR code and link will appear here.</small></div>}{shareUrl&&<ShareLinkResult url={shareUrl} title={currentPresentation?.title||'Your presentation'}/>}
    </>:<>
      <div className="cloud-student-bar"><span><strong>Hello, {session.student.name}!</strong><small>Shared sign-in across your connected apps</small></span><button disabled={!!busy} onClick={signOut}>Sign out</button></div>
      {session.mustSetPassword&&<p className="cloud-local-note">You have no password yet. <button type="button" className="cloud-pin-forget" disabled={!!busy} onClick={changePassword}>Set a password</button> to sign in without a class PIN.</p>}
      {currentPresentation&&<section className="cloud-save-card"><span className="eyebrow">OPEN IN YOUR EDITOR</span><h3>{currentPresentation.title}</h3><p>Keep a cloud copy so you can open it on another device.</p><button className="student-primary" disabled={!!busy} onClick={()=>saveToCloud(false)}><Icon name="cloud" size={19}/>Save to cloud</button>{error?.code==='VERSION_CONFLICT'&&<button className="cloud-new-copy" disabled={!!busy} onClick={()=>saveToCloud(true)}>Save as a new cloud copy</button>}</section>}
      <section className="cloud-library"><div className="cloud-library-heading"><h3>Saved in your cloud</h3><button disabled={!!busy} onClick={retry}>Refresh</button></div>{!listed&&!busy?<p className="cloud-empty">Choose Refresh to load your cloud.</p>:listed&&!items.length?<p className="cloud-empty">Open a presentation, then choose Save to cloud.</p>:<ul>{items.map(item=><li key={item.id}><span className="cloud-file-icon"><Icon name="folder"/></span><span><strong>{item.title}</strong><small>{item.slide_count} slides · {new Date(item.updated_at).toLocaleDateString()}</small></span><button disabled={!!busy} onClick={()=>loadFromCloud(item)} aria-label={`Open cloud presentation ${item.title}`}>Open <Icon name="arrow" size={16}/></button><div className="cloud-item-sharing"><button disabled={!!busy} onClick={()=>copyShareUrl(item)} aria-label={`Copy share URL for ${item.title}`}>Copy share URL</button><button disabled={!!busy} onClick={()=>stopSharing(item)} aria-label={`Stop sharing ${item.title}`}>Stop sharing</button></div></li>)}</ul>}</section><p className="cloud-local-note">This device saves automatically. Cloud saves happen when you choose Save to cloud.</p>
    </>}{mode==='library'&&shareUrl&&<ShareLinkResult url={shareUrl} title="Your presentation"/>}{session&&!busy&&PIN_ERRORS.includes(error?.code)&&pendingShare.current&&<form className="cloud-login-form cloud-share-pin" onSubmit={shareWithPin} noValidate><label htmlFor="share-pin">School PIN for the link</label><div className="cloud-phone-field"><input id="share-pin" type={showPin?'text':'password'} autoComplete="off" maxLength={64} value={sharePin} onChange={e=>{setSharePin(e.target.value);}} placeholder="Your teacher gives you this"/><button type="button" aria-controls="share-pin" aria-pressed={showPin} aria-label={showPin?'Hide school PIN':'Show school PIN'} onClick={()=>setShowPin(!showPin)}>{showPin?'Hide':'Show'}</button></div><small>Share links include your school PIN so they open your school’s copy.</small><button className="student-primary" type="submit">Create link with this PIN</button></form>}{busy&&(!session||mode!=='share')&&<p className="cloud-status" role="status">{busy}…</p>}{error&&<p className="cloud-error" role="alert">{error.message}</p>}{notice&&<p className="cloud-notice" role="status">{notice}</p>}{!session&&<button className="cloud-skip" onClick={close} disabled={!!busy}>Keep creating on this device</button>}
  </dialog>}</CloudContext.Provider>;
}
