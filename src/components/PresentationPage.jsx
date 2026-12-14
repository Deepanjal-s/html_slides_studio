import React,{useEffect,useState} from 'react';
import PresentOverlay from './PresentOverlay';
import {loadPresenterSnapshot,parsePresenterLink} from '../lib/presenter';
import {createStudentCloud,fetchSchoolConfig} from '../lib/studentCloud';
import {unpackCloudDocument} from '../lib/cloudDocument';

export default function PresentationPage(){
  const [presentation,setPresentation]=useState(null);
  const [start,setStart]=useState(0);
  const [progress,setProgress]=useState('Getting your presentation ready…');
  const [error,setError]=useState('');
  const [attempt,setAttempt]=useState(0);
  const [ended,setEnded]=useState(false);
  useEffect(()=>{
    let cancelled=false;
    let timer;
    setError('');setPresentation(null);setEnded(false);
    const run=async()=>{
      const link=parsePresenterLink(window.location.href);
      let deck;
      if(link.local){
        setProgress('Opening your slides from this device…');
        const deadline=Date.now()+10000;
        while(!cancelled&&Date.now()<deadline){
          deck=await loadPresenterSnapshot(link.local);
          if(deck)break;
          await new Promise(resolve=>{timer=setTimeout(resolve,150);});
        }
        if(cancelled)return;
        if(!deck)throw new Error('These local slides are no longer available. Choose Present again in the editor. Local preview links work only in the browser where they were created.');
      }else{
        setProgress('Connecting to the school cloud…');
        const config=await fetchSchoolConfig(link.pin,fetch,{persist:false});
        if(cancelled)return;
        setProgress('Loading the shared presentation…');
        const saved=await createStudentCloud({config}).readShared(link.id,link.token);
        if(cancelled)return;
        setProgress('Preparing pictures and slides…');
        deck=await unpackCloudDocument(saved.document);
      }
      if(cancelled)return;
      if(!deck?.slides?.length)throw new Error('This presentation has no slides to show.');
      if(link.start>=deck.slides.length)throw new Error('The starting slide is outside this presentation. Ask the sender for a new link.');
      document.title=`${deck.title || 'Presentation'} · Slide Studio`;
      setStart(link.start);setPresentation(deck);
    };
    run().catch(reason=>{if(!cancelled)setError(reason.message);});
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[attempt]);
  if(error)return <main className="presenter-message"><span className="presenter-symbol">✦</span><h1>We couldn’t open these slides</h1><p role="alert">{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Try again</button><a href="./">Open Slide Studio</a></main>;
  if(!presentation)return <main className="presenter-message" aria-busy="true"><span className="presenter-spinner" aria-hidden="true"/><h1>Your story is on its way</h1><p role="status" aria-live="polite">{progress}</p></main>;
  if(ended)return <main className="presenter-message"><span className="presenter-symbol">✦</span><h1>That’s your story!</h1><p>Watch again, or open Slide Studio to create a story of your own.</p><button onClick={()=>setEnded(false)}>Watch again</button><a href="./">Open Slide Studio</a></main>;
  return <PresentOverlay key={attempt} currentPres={presentation} startIndex={start} onClose={()=>setEnded(true)}/>;
}

