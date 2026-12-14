import React,{useEffect,useRef,useState} from 'react';
import {Icon} from './StudioShell';
import {describeSlideLink,makeSlideLink,newLinkedButton,resolveSlideLink,slideLinkLabel} from '../lib/slideLinks';
import '../links.css';

function LinkDialog({element,isNew,slides,currentIndex,bounds,onSave,onClose}){
  const original=element?.hyperlink;
  const [kind,setKind]=useState(original?.slideId?'slide':original?.url?'url':original?.action || (isNew?'next':'none'));
  const [slideId,setSlideId]=useState(original?.slideId || slides[Math.min(currentIndex+1,slides.length-1)]?.id || '');
  const [url,setUrl]=useState(original?.url || '');
  const [label,setLabel]=useState('My button');
  const [error,setError]=useState('');
  const ref=useRef(null);
  useEffect(()=>{const modal=ref.current;modal.showModal();return ()=>modal.close();},[]);
  const destination=kind==='slide'?slides.findIndex(slide=>slide.id===slideId):-1;
  function save(event){
    event.preventDefault();setError('');
    try{
      const hyperlink=makeSlideLink(kind,{slideId,url},slides);
      onSave(isNew?newLinkedButton(label,hyperlink,bounds):hyperlink);
    }catch(reason){setError(reason.message);}
  }
  return <dialog ref={ref} className="link-dialog" aria-labelledby="link-dialog-title" onCancel={event=>{event.preventDefault();onClose();}}>
    <header><span className="link-dialog-icon">↗</span><div><span className="eyebrow">MAKE YOUR SLIDES INTERACTIVE</span><h2 id="link-dialog-title">{isNew?'Add a linked button':'Edit this object’s link'}</h2></div><button type="button" aria-label="Close link editor" onClick={onClose}>×</button></header>
    <p>{isNew?'Create a button for a quiz answer, a menu, or the next part of your story.':'Choose what happens when someone clicks this object in Present mode.'}</p>
    {!isNew&&<div className="existing-link"><strong>Current link</strong><span>{describeSlideLink(original,slides,currentIndex)}</span></div>}
    <form onSubmit={save}>
      {isNew&&<><label htmlFor="button-label">Button label</label><input id="button-label" value={label} onChange={event=>setLabel(event.target.value)} maxLength={100} required autoFocus/></>}
      <label htmlFor="link-kind">When clicked, go to</label><select id="link-kind" value={kind} onChange={event=>setKind(event.target.value)} autoFocus={!isNew}>
        {!isNew&&<option value="none">No link</option>}<option value="slide">A specific slide</option><option value="next">Next slide</option><option value="previous">Previous slide</option><option value="first">First slide</option><option value="last">Last slide</option><option value="end">End presentation</option><option value="url">A website or email address</option>
      </select>
      {kind==='slide'&&<><label htmlFor="link-slide">Destination slide</label><select id="link-slide" value={slideId} onChange={event=>setSlideId(event.target.value)}>
        {destination<0&&<option value={slideId} disabled>Missing slide — choose another</option>}{slides.map((slide,index)=><option value={slide.id} key={slide.id}>{slideLinkLabel(slide,index)}</option>)}
      </select>{destination===currentIndex&&<small>This links back to the slide you are editing.</small>}</>}
      {kind==='url'&&<><label htmlFor="link-url">Website or email link</label><input id="link-url" type="text" placeholder="https://example.com" value={url} onChange={event=>setUrl(event.target.value)} required/><small>Use https://, http://, or mailto:. It opens separately in Present mode.</small></>}
      {kind==='end'&&<small>Ends the presentation in Studio. This action does not export to PowerPoint.</small>}
      {error&&<p role="alert" className="link-error">{error}</p>}
      <footer>{!isNew&&original&&<button className="remove-link" type="button" onClick={()=>onSave(undefined)}>Remove link</button>}<button type="button" onClick={onClose}>Cancel</button><button type="submit" className="student-primary">{isNew?'Add button':'Save link'}</button></footer>
    </form>
  </dialog>;
}

export default function LinkTools({currentPres,currentSlide,currentSlideIndex,selectedElementId,updateCurrentSlide,addElement,setCurrentSlideIndex,setSelectedElementId,setView}){
  const [editing,setEditing]=useState(null);
  const opener=useRef(null);
  const selected=currentSlide?.elements.find(el=>el.id===selectedElementId);
  const target=resolveSlideLink(selected?.hyperlink,currentPres.slides,currentSlideIndex);
  function open(isNew){opener.current=document.activeElement;setEditing({isNew,element:selected,slideId:currentSlide.id});}
  function close(){setEditing(null);requestAnimationFrame(()=>opener.current?.focus());}
  function apply(value){
    if(editing.slideId!==currentSlide.id){close();return;}
    if(editing.isNew)addElement(value);
    else updateCurrentSlide({elements:currentSlide.elements.map(el=>el.id===editing.element.id?{...el,hyperlink:value}:el)});
    close();
  }
  return <>
    <div className="editor-link-tools" aria-label="Button and link tools"><span className="link-tools-symbol">↗</span><div className="link-tools-summary"><strong>{selected?'Selected object’s link':'Buttons & links'}</strong><span title={selected?describeSlideLink(selected.hyperlink,currentPres.slides,currentSlideIndex):undefined}>{selected?describeSlideLink(selected.hyperlink,currentPres.slides,currentSlideIndex):'Select an object to view its link, or make a new button.'}</span></div>
      {selected&&target>=0&&<button onClick={()=>{setView('normal');setSelectedElementId(null);setCurrentSlideIndex(target);}}>Go to linked slide <Icon name="arrow" size={15}/></button>}
      <button disabled={!selected} onClick={()=>open(false)}>{selected?.hyperlink?'Edit link':'Add link'}</button><button className="add-linked-button" onClick={()=>open(true)}>+ Linked button</button>
    </div>
    {editing&&<LinkDialog key={`${editing.slideId}-${editing.element?.id || 'new'}-${editing.isNew}`} element={editing.element} isNew={editing.isNew} slides={currentPres.slides} currentIndex={currentSlideIndex} bounds={currentSlide.contentBounds} onSave={apply} onClose={close}/>}
  </>;
}
