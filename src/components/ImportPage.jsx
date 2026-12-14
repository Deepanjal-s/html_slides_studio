import React, {useState} from 'react';
import StudioShell, {Icon} from './StudioShell';

export default function ImportPage({onNavigate,onTour,onChoose,onFile,fileBusy,onBack}) {
  const [dragging,setDragging]=useState(false);
  return <StudioShell page="import" onNavigate={onNavigate} onTour={onTour}>
    <header className="page-heading"><div><span className="eyebrow">BRING YOUR IDEAS ALONG</span><h1>Your PowerPoint. A new adventure. <span className="greeting-spark">✦</span></h1><p>Open a presentation from your device and keep creating.</p></div><span className="student-level"><span/>Class 4 & 5</span></header>
    <div className="import-layout"><section className="import-card"><div className="import-steps" aria-label="Import steps"><span className="active"><b>1</b>Pick your file</span><i/><span><b>2</b>Make it yours</span><i/><span><b>3</b>Share your story</span></div>
      <div id="import-dropzone" className={`import-dropzone ${dragging?'dragging':''} ${fileBusy?'processing':''}`} onDragOver={e=>{e.preventDefault();if(!fileBusy)setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);if(!fileBusy&&e.dataTransfer.files[0])onFile(e.dataTransfer.files[0]);}} aria-busy={fileBusy}>
        <span className="import-folder"><Icon name="folder" size={58}/><span>✦</span></span><h2>{fileBusy?'Getting your slides ready…':'Let’s open your presentation'}</h2><p>{fileBusy?'A little moment while we unpack your ideas.':'Drag a PowerPoint file here, or pick one from your device.'}</p><button className="student-primary" id="import-choose" disabled={fileBusy} onClick={onChoose}><Icon name="upload"/>{fileBusy?'Opening your slides…':'Choose a PPTX file'}</button><span className="import-filetype">PowerPoint files ending in .pptx</span>
      </div>
      <div className="import-privacy"><span className="privacy-icon"><Icon name="check" size={18}/></span><div><strong>Your file stays on this device</strong><p>There’s no upload. We open your slides right in your browser.</p></div></div>
    </section><aside className="import-tips" id="import-tips"><span className="tip-star">✧</span><span className="eyebrow">A FEW HELPFUL HINTS</span><h2>Ready for a<br/>fresh start?</h2><div className="import-tip"><span>01</span><div><strong>Pick a PowerPoint</strong><p>Look for .pptx at the end of the file name. Ask a grown-up if you need help finding it.</p></div></div><div className="import-tip"><span>02</span><div><strong>Give it a little look</strong><p>Some fonts or effects may look different. We’ll tell you if anything needs a check.</p></div></div><div className="import-tip"><span>03</span><div><strong>Make it your own</strong><p>Change the words, try new colours, and use Present to show your story.</p></div></div><div className="import-limits">Older .ppt files? Ask a teacher to save them as .pptx first.</div></aside></div>
    <button className="back-link" disabled={fileBusy} onClick={onBack || (()=>onNavigate('home'))}>← {onBack?'Back to my presentation':'Back to my studio'}</button>
  </StudioShell>;
}
