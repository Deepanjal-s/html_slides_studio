import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {Icon} from './StudioShell';
import {createStudentCloud,fetchSchoolConfig,getCloudConfig,restoreStudentSession,rememberStudentSession,forgetStudentSession} from '../lib/studentCloud';
import {cloudLinkFor,packCloudDocument,unpackCloudDocument} from '../lib/cloudDocument';
import '../cloud.css';

const CloudContext=createContext(null);
export function CloudButton({compact=false}) {
  const cloud=useContext(CloudContext);
  if(!cloud)return null;
  return <button className={`cloud-entry ${compact?'cloud-entry-compact':''}`} onClick={cloud.open}><Icon name="cloud" size={20}/><span>{cloud.session?'My cloud':'Student sign in'}{!compact&&<small>{cloud.session?cloud.session.student.name:'Optional · Save across devices'}</small>}</span></button>;
}

export default function StudentCloud({children,currentPresentation,onLoad,onSaved}) {
  const [session,setSession]=useState(()=>restoreStudentSession());
  const [visible,setVisible]=useState(false);
  const [config,setConfig]=useState(()=>{try{return getCloudConfig();}catch{return null;}});
  const [admission,setAdmission]=useState('');
  const [phone,setPhone]=useState('');
  const [showPhone,setShowPhone]=useState(false);
  const [pin,setPin]=useState('');
  const [showPin,setShowPin]=useState(false);
  const [items,setItems]=useState([]);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState(null);
  const [notice,setNotice]=useState('');
  const [listed,setListed]=useState(false);
  const dialog=useRef(null);
  const opener=useRef(null);
  const activeSession=useRef(session);
  activeSession.current=session;
  const service=(student=session)=>{
    const connection=student?.config || config;
    if(!connection)throw new Error('The school connection needs setting up. Ask your teacher to enter a school connection PIN.');
    return createStudentCloud({config:connection});
  };
  function report(reason){
    setError({message:reason.message,code:reason.code});
    if(['session_expired','42501'].includes(reason.code)&&activeSession.current){
      activeSession.current=null;forgetStudentSession();setSession(null);setItems([]);setListed(false);
    }
  }
  async function refresh(student=session){
    setItems([]);setListed(false);
    const result=await service(student).list(student);
    if(activeSession.current && activeSession.current.admission!==student.admission)return;
    setItems(result);setListed(true);
  }
  const open=()=>{
    opener.current=document.activeElement;
    setVisible(true);setError(null);setNotice('');setItems([]);setListed(false);
    setPhone('');setShowPhone(false);setAdmission('');setPin('');setShowPin(false);
  };
  const close=()=>{
    if(busy)return;
    setVisible(false);setPhone('');setShowPhone(false);setPin('');setShowPin(false);setError(null);
    requestAnimationFrame(()=>opener.current?.focus());
  };
  useEffect(()=>{
    if(!visible)return;
    const modal=dialog.current;
    modal?.showModal();
    if(session){
      setBusy('Loading your cloud');
      refresh(session).catch(report).finally(()=>setBusy(''));
    }
    return ()=>modal?.close();
  // Opening the dialog refreshes from the server; login and retry refresh explicitly.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[visible]);
  async function login(event){
    event.preventDefault();setError(null);setNotice('');setBusy('Checking your student details');
    try{
      const verified=await service(null).signIn(admission,phone);
      activeSession.current=verified;setSession(verified);rememberStudentSession(verified);setPhone('');setShowPhone(false);
      try{await refresh(verified);}catch(reason){report(reason);}
    }catch(reason){report(reason);}finally{setBusy('');}
  }
  async function connect(event){
    event.preventDefault();setError(null);setBusy('Connecting to your school');
    try{const next=await fetchSchoolConfig(pin);setConfig(next);setPin('');setShowPin(false);setNotice(`Connected to ${next.name}. You can sign in now.`);}catch(reason){report(reason);}finally{setBusy('');}
  }
  function signOut(){
    forgetStudentSession();activeSession.current=null;setSession(null);setItems([]);setListed(false);setError(null);setNotice('Signed out. Your presentations on this device are still here.');setPhone('');setShowPhone(false);setAdmission('');
  }
  async function saveToCloud(asNew=false){
    if(!currentPresentation || !session)return;
    const snapshot=structuredClone(currentPresentation);
    setBusy('Saving your ideas to the cloud');setError(null);setNotice('');
    try{
      const document=packCloudDocument(snapshot);
      const result=await service().save(session,snapshot,document,asNew);
      const link=cloudLinkFor(session,result);
      await onSaved(snapshot.id,link,result.updated_at,snapshot.updatedAt);
      setNotice(`“${snapshot.title}” is saved in your cloud.`);
      try{await refresh(session);}catch{setListed(false);setNotice('Your presentation was saved. Refresh the cloud list to see it.');}
    }catch(reason){report(reason);}finally{setBusy('');}
  }
  async function loadFromCloud(item){
    setBusy(`Opening ${item.title}`);setError(null);setNotice('');
    try{
      const result=await service().load(session,item.id);
      const presentation=await unpackCloudDocument(result.document);
      await onLoad({...presentation,cloudLink:cloudLinkFor(session,result),cloudSavedAt:result.updated_at});
      setVisible(false);
    }catch(reason){report(reason);}finally{setBusy('');}
  }
  async function retry(){setError(null);setBusy('Refreshing your cloud');try{await refresh();}catch(reason){report(reason);}finally{setBusy('');}}
  return <CloudContext.Provider value={{session,open}}>{children}
    {visible&&<dialog ref={dialog} className="student-cloud-dialog" aria-labelledby="cloud-title" onCancel={e=>{e.preventDefault();close();}}>
      <header className="cloud-dialog-header"><span className="cloud-symbol"><Icon name="cloud" size={30}/></span><div><span className="eyebrow">YOUR IDEAS CAN TRAVEL</span><h2 id="cloud-title">{session?'Your cloud creations':'Student sign in'}</h2></div><button className="cloud-close" aria-label="Close student cloud" disabled={!!busy} onClick={close}>×</button></header>
      {!session?<>
        <p className="cloud-intro">Want to open your work on another device? Sign in with your school details. You can also keep creating without signing in.</p>
        <form className="cloud-login-form" onSubmit={login}><label htmlFor="student-admission">Admission number</label><input id="student-admission" autoFocus autoComplete="username" value={admission} onChange={e=>setAdmission(e.target.value)} placeholder="Your school admission number" required disabled={!!busy}/><label htmlFor="student-phone">Registered phone number</label><div className="cloud-phone-field"><input id="student-phone" type={showPhone?'text':'password'} inputMode="tel" autoComplete="off" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="The phone number your school has" required disabled={!!busy}/><button type="button" aria-controls="student-phone" aria-pressed={showPhone} aria-label={showPhone?'Hide registered phone number':'Show registered phone number'} disabled={!!busy} onClick={()=>setShowPhone(!showPhone)}>{showPhone?'Hide':'Show'}</button></div><small>Ask a grown-up if you need help finding these details.</small><button type="submit" className="student-primary" disabled={!!busy}>{busy||'Sign in to my cloud'}<Icon name="arrow" size={18}/></button></form>
        <details className="school-connection"><summary>School connection (for teachers)</summary><p>Use the existing school connection, or enter a connection PIN provided by your teacher.</p><span>Current connection: {config?.name || 'Not configured'}</span><form onSubmit={connect}><label htmlFor="school-pin">School connection PIN</label><div><input id="school-pin" type={showPin?'text':'password'} autoComplete="off" value={pin} onChange={e=>setPin(e.target.value)} disabled={!!busy} required/><button type="button" aria-controls="school-pin" aria-pressed={showPin} aria-label={showPin?'Hide school PIN':'Show school PIN'} disabled={!!busy} onClick={()=>setShowPin(!showPin)}>{showPin?'Hide':'Show'}</button><button type="submit" disabled={!!busy}>Connect</button></div></form></details>
      </>:<>
        <div className="cloud-student-bar"><span><strong>Hello, {session.student.name}!</strong><small>{session.student.grade_or_class || 'Your school cloud'} · Signed in for this browser tab</small></span><button onClick={signOut} disabled={!!busy}>Sign out</button></div>
        {currentPresentation&&<section className="cloud-save-card"><span className="eyebrow">OPEN IN YOUR EDITOR</span><h3>{currentPresentation.title}</h3><p>{currentPresentation.cloudSavedAt?`Last cloud save: ${new Date(currentPresentation.cloudSavedAt).toLocaleString()}`:'Keep a cloud copy so you can open it on another device.'}</p><button className="student-primary" disabled={!!busy} onClick={()=>saveToCloud(false)}><Icon name="cloud" size={19}/>Save to cloud</button>{error?.code==='conflict'&&<button className="cloud-new-copy" disabled={!!busy} onClick={()=>saveToCloud(true)}>Save as a new cloud copy</button>}</section>}
        <section className="cloud-library"><div className="cloud-library-heading"><h3>Saved in your cloud</h3><button onClick={retry} disabled={!!busy}>Refresh</button></div>
          {!listed&&!busy?<p className="cloud-empty">Your cloud list has not loaded. Choose Refresh to try again.</p>:listed&&!items.length?<p className="cloud-empty">Your first cloud creation goes here. Open a presentation, then choose Save to cloud.</p>:<ul>{items.map(item=><li key={item.id}><span className="cloud-file-icon"><Icon name="folder"/></span><span><strong>{item.title}</strong><small>{item.slide_count} {item.slide_count===1?'slide':'slides'} · {new Date(item.updated_at).toLocaleDateString()}</small></span><button onClick={()=>loadFromCloud(item)} disabled={!!busy} aria-label={`Open cloud presentation ${item.title}`}>Open <Icon name="arrow" size={16}/></button></li>)}</ul>}
        </section><p className="cloud-local-note">Saving on this device is automatic. Cloud saves happen only when you choose Save to cloud. Opening a cloud presentation creates a local copy and keeps your other work.</p>
      </>}
      {busy&&<p className="cloud-status" role="status">{busy}…</p>}
      {error&&<p className="cloud-error" role="alert">{error.message}</p>}
      {notice&&<p className="cloud-notice" role="status">{notice}</p>}
      {!session&&<button className="cloud-skip" onClick={close} disabled={!!busy}>Keep creating on this device</button>}
    </dialog>}
  </CloudContext.Provider>;
}
