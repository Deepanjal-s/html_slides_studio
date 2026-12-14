import React, { useState, useEffect, useRef } from 'react';
import Desktop from './components/Desktop';
import ImportPage from './components/ImportPage';
import SlideViewport from './components/SlideViewport';
import {GuideController, LearningPanel} from './components/StudentGuides';
import {Brand, Icon} from './components/StudioShell';
import {LESSONS, STARTERS} from './lib/lessons';
import './student.css';
import StudentCloud, {CloudButton} from './components/StudentCloud';
import Ribbon from './components/Ribbon';
import SlidePanel from './components/SlidePanel';
import Canvas from './components/Canvas';
import OutlineView from './components/OutlineView';
import ReadingViewControls from './components/ReadingViewControls';
import PresentOverlay from './components/PresentOverlay';

import { loadPresentations, storePresentations } from './lib/presentationStorage';


const uid = () => Math.random().toString(36).slice(2, 10);

export const THEMES = {
  waveforms:    { label: 'Waveforms',     cls: 'theme-waveforms',    accent: '#1e7ba0' },
  facet:        { label: 'Facet',         cls: 'theme-facet',        accent: '#4b6178' },
  ionboardroom: { label: 'Ion Boardroom', cls: 'theme-ionboardroom', accent: '#1e4d7b' },
  atlas:        { label: 'Atlas',         cls: 'theme-atlas',        accent: '#8b3a62' },
  circuit:      { label: 'Circuit',       cls: 'theme-circuit',      accent: '#2e7d5e' },
  integral:     { label: 'Integral',      cls: 'theme-integral',     accent: '#1a4b8c' },
  organic:      { label: 'Organic',       cls: 'theme-organic',      accent: '#5e7a28' },
  parallax:     { label: 'Parallax',      cls: 'theme-parallax',     accent: '#c23b22' },
  retrospect:   { label: 'Retrospect',    cls: 'theme-retrospect',   accent: '#b07334' },
  slate:        { label: 'Slate',         cls: 'theme-slate',        accent: '#395c7a' },
  celestial:    { label: 'Celestial',     cls: 'theme-celestial',    accent: '#6a3d8f' },
  minimal:      { label: 'Minimal',       cls: 'theme-minimal',      accent: '#333333' },
};

export const ANIMATIONS = { none:'None', fade:'Fade', appear:'Appear', flyin:'Fly In', floatin:'Float In', split:'Split', wipe:'Wipe', zoom:'Zoom' };
export const TRANSITIONS = { none:'None', cut:'Cut', fade:'Fade', push:'Push', wipe:'Wipe', reveal:'Reveal', randombars:'Random Bars', shape:'Shape', clock:'Clock' };

export function blankSlide(layout) {
  const s = { id: uid(), theme: 'minimal', customBg: '#fffdf7', transition: 'none', notes: '', elements: [] };
  if(layout === 'title'){
    s.elements.push({ id: uid(), type:'text', role:'title', x:80, y:210, w:800, h:80, content:'', fontFamily:'Calibri', fontSize:44, color:'#222222', bold:true, italic:false, underline:false, align:'center', placeholder:'Click to add title', animation:'none' });
    s.elements.push({ id: uid(), type:'text', role:'subtitle', x:80, y:300, w:800, h:50, content:'', fontFamily:'Calibri', fontSize:22, color:'#222222', bold:false, italic:false, underline:false, align:'center', placeholder:'Click to add subtitle', animation:'none' });
  } else if(layout === 'title-picture'){
    s.elements.push({ id: uid(), type:'text', role:'title', x:60, y:30, w:840, h:60, fontSize:32, bold:true, align:'left', placeholder:'Click to add title', animation:'none' });
    s.elements.push({ id: uid(), type:'image', x:230, y:120, w:500, h:340, src:null, animation:'none' });
  } else if(layout === 'title-text'){
    s.elements.push({ id: uid(), type:'text', role:'title', x:60, y:30, w:840, h:60, fontSize:32, bold:true, align:'left', placeholder:'Click to add title', animation:'none' });
    s.elements.push({ id: uid(), type:'text', role:'body', x:80, y:120, w:800, h:360, fontSize:22, align:'left', placeholder:'Click to add text', animation:'none' });
  } else if(layout === 'picture-only'){
    s.elements.push({ id: uid(), type:'image', x:180, y:60, w:600, h:420, src:null, animation:'none' });
  }
  return s;
}

function App() {
  const [presentations, setPresentations] = useState([]);
  const [currentPresId, setCurrentPresId] = useState(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [selectedElementId, setSelectedElementId] = useState(null);
  const [view, setView] = useState('normal'); // normal, sorter, notes, outline, reading
  const [clipboard, setClipboard] = useState(null);
  const [showPresenter, setShowPresenter] = useState(false);
  const [presentFromIndex, setPresentFromIndex] = useState(0);
  const [toastMessage, setToastMessage] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [fileBusy, setFileBusy] = useState(false);
  const [fileReport, setFileReport] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const importInput = useRef(null);
  const [screen,setScreen]=useState('home');
  const [showLearning,setShowLearning]=useState(false);
  const [activeLesson,setActiveLesson]=useState(null);
  const [tourRequest,setTourRequest]=useState(null);
  const [completedLessons,setCompletedLessons]=useState(()=>{
    try {const saved=JSON.parse(localStorage.getItem('slide-studio-guides') || '[]');return Array.isArray(saved)?saved.filter(id=>LESSONS.some(l=>l.id===id)):[];} catch{return [];}
  });
  const navigate=(destination)=>{
    setTourRequest(null);
    if(destination!=='import')setCurrentPresId(null);
    setScreen(destination);
  };
  const finishGuide=(id)=>{
    if(!LESSONS.some(l=>l.id===id))return;
    setCompletedLessons(previous=>{
      const next=[...new Set([...previous,id])];
      try{localStorage.setItem('slide-studio-guides',JSON.stringify(next));}catch{/* Guides still work when browser storage is unavailable. */}
      return next;
    });
    showToast('Guide finished! Now try your idea.');
  };
  const startLesson=(id)=>{
    const lesson=LESSONS.find(l=>l.id===id);
    if(!lesson)return;
    if(!currentPresId){createPres(`Practice: ${lesson.title}`,'practice');}
    else if(currentSlide){
      const text=currentSlide.elements.find(el=>el.type==='text');
      if(text)setSelectedElementId(text.id);
      else if(['formatting','effects'].includes(id)){
        const text={id:uid(),type:'text',x:100,y:160,w:700,h:100,content:'My bright idea',fontSize:44,color:'#513598',animation:'none'};
        addElement(text);
      }
    }
    setView('normal');
    setActiveTab(lesson.tab);
    setActiveLesson(id);
    setShowLearning(true);
    setTourRequest({id,token:uid()});
  };
  const startPageTour=()=>{
    const steps=screen==='import'?[
      ['#import-dropzone','Bring your presentation along','Choose a .pptx file, or drag one into this box. Your file stays on this device.'],
      ['#import-tips','A little help before you start','These hints explain which file to choose and what may look different.'],
      ['#import-choose','Ready when you are','Finish this guide, then choose your file. We’ll open your slides for you.'],
    ]:screen==='lessons'?[
      ['#lesson-library','Pick a little adventure','There are nine guides in two groups. Pick a skill to open a practice presentation and follow along.'],
      ['.lesson-progress','Go at your own pace','A guide is marked finished when you reach its end. Try the activity afterwards to practise what you learned.'],
    ]:[
      ['#home-create','Welcome to your creative space','Choose New Presentation to start with an empty slide. There are no wrong ideas here.'],
      ['#home-import','Already have a PowerPoint?','Open a .pptx file from your device and keep working on it here.'],
      ['#home-learn','Let’s learn together','Short guides show you the buttons and give you something fun to try.'],
      ['#home-starters','Borrow a little inspiration','A template gives you example words and a design. Make it your own!'],
      ['#home-projects','Your ideas live here','Come back to your creations in this browser. Export a PowerPoint copy to keep a backup.'],
    ];
    setTourRequest({id:'page',steps,token:uid()});
  };

  // Load presentations on mount
  useEffect(() => {
    loadPresentations().then(setPresentations).catch(error => {
      console.error(error);
      setFileReport({title:'Unable to load saved presentations', messages:['Browser storage is unavailable. Check browser permissions before editing.']});
    }).finally(() => setLoaded(true));
  }, []);

  const save = (updated) => {
    setPresentations(updated);
    return storePresentations(updated).then(() => {
      const el = document.getElementById('save-indicator');
      if (el) {
        el.classList.add('show');
        setTimeout(() => el.classList.remove('show'), 1400);
      }
      return true;
    }).catch(error => {
      console.error(error);
      setFileReport({title:'Presentation was not saved', messages:['Browser storage is full or unavailable. Export your presentation before closing this page.']});
      return false;
    });
  };

  const importFile = async (file) => {
    if (!file) return;
    if (!/\.pptx$/i.test(file.name)) {
      setFileReport({title:'Choose a PPTX file', messages:['Legacy .ppt files are not supported. Save the file as .pptx in PowerPoint first.']});
      return;
    }
    setFileBusy(true);
    try {
      const {importPptx} = await import('./lib/pptx');
      const {presentation, warnings} = await importPptx(await file.arrayBuffer(), file.name);
      const saved = await save([presentation, ...presentations]);
      openPres(presentation.id);
      if (!saved) return;
      if (warnings.length) setFileReport({title:`Imported ${presentation.slides.length} slides`, messages:warnings});
      else showToast(`Imported ${presentation.slides.length} slides`);
    } catch (error) {
      setFileReport({title:'Could not import presentation', messages:[error.message]});
    } finally { setFileBusy(false); }
  };

  const exportPresentation = async () => {
    if (!currentPres || fileBusy) return;
    setFileBusy(true);
    try {
      const {createPptx, downloadPptx} = await import('./lib/pptx');
      const {blob, warnings} = await createPptx(currentPres);
      downloadPptx(blob, currentPres.title);
      if (warnings.length) setFileReport({title:'PPTX exported with compatibility notes', messages:warnings});
      else showToast('PowerPoint presentation exported');
    } catch (error) {
      setFileReport({title:'Could not export presentation', messages:[error.message]});
    } finally { setFileBusy(false); }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    const t = document.getElementById('toast');
    if (t) {
      t.classList.add('show');
      setTimeout(() => t.classList.remove('show'), 1800);
    }
  };

  const currentPres = presentations.find(p => p.id === currentPresId);
  const currentSlide = currentPres ? currentPres.slides[currentSlideIndex] : null;

  const createPres = (title,templateId) => {
    const slide=blankSlide('title');
    const starter=STARTERS.find(t=>t.id===templateId);
    if(starter || templateId==='practice'){
      slide.customBg=starter?.background || '#f0ebfc';
      slide.elements[0]={...slide.elements[0],content:starter?.heading || 'My bright idea',color:starter?.ink || '#513598'};
      slide.elements[1]={...slide.elements[1],content:starter?.subtitle || 'A little imagination goes a long way.',color:starter?.ink || '#513598'};
      if(starter)slide.elements.push({id:uid(),type:'sticker',x:420,y:65,w:120,h:120,emoji:starter.icon,animation:'none'});
    }
    const p = { id: uid(), title: title || 'Untitled Presentation', updatedAt: Date.now(), slides: [slide] };
    const updated = [p, ...presentations];
    save(updated);
    openPres(p.id);
    setSelectedElementId(slide.elements[0]?.id);
  };

  const openPres = (id) => {
    setScreen('home');
    setTourRequest(null);
    setCurrentPresId(id);
    setCurrentSlideIndex(0);
    setSelectedElementId(null);
    setView('normal');
    setActiveTab('home');
  };

  const duplicatePres = (id) => {
    const p = presentations.find(x => x.id === id);
    if (!p) return;
    const copy = JSON.parse(JSON.stringify(p));
    copy.id = uid();
    delete copy.cloudLink;
    delete copy.cloudSavedAt;
    delete copy.cloudSavedRevision;
    copy.title = p.title + ' (Copy)';
    copy.updatedAt = Date.now();
    save([copy, ...presentations]);
  };

  const deletePres = (id) => {
    if (!confirm('Delete this presentation?')) return;
    save(presentations.filter(x => x.id !== id));
  };

  const updateCurrentPres = (patch) => {
    if (!currentPres) return;
    const updated = presentations.map(p => {
      if (p.id === currentPresId) {
        return { ...p, ...patch, updatedAt: Date.now() };
      }
      return p;
    });
    save(updated);
  };

  const updateCurrentSlide = (patch) => {
    if (!currentPres || !currentSlide) return;
    if (patch.elements) {
      const properties = {fontFamily:'fontFamily',fontSize:'fontSize',bold:'fontWeight',italic:'fontStyle',underline:'textDecoration',color:'color',align:'textAlign'};
      patch = {...patch, elements:patch.elements.map(el => {
        const previous = currentSlide.elements.find(item => item.id === el.id);
        if (el.type !== 'text' || !previous || !el.content) return el;
        const changed = Object.keys(properties).filter(key => el[key] !== previous[key]);
        if (!changed.length) return el;
        const container = document.createElement('div');
        container.innerHTML = el.content;
        for (const node of container.querySelectorAll('*')) {
          for (const key of changed) {
            const value = key === 'fontSize' ? `${el[key]}px` : key === 'bold' ? (el[key] ? '700' : '400')
              : key === 'italic' ? (el[key] ? 'italic' : 'normal') : key === 'underline' ? (el[key] ? 'underline' : 'none') : el[key];
            node.style[properties[key]] = value;
          }
        }
        return {...el,content:container.innerHTML};
      })};
    }
    const updatedSlides = [...currentPres.slides];
    updatedSlides[currentSlideIndex] = { ...currentSlide, ...patch };
    updateCurrentPres({ slides: updatedSlides });
  };

  const addElement = (el) => {
    if (!currentSlide) return;
    const elements = [...currentSlide.elements, el];
    updateCurrentSlide({ elements });
    setSelectedElementId(el.id);
  };

  const deleteSelectedElement = () => {
    if (!currentSlide || !selectedElementId) return;
    const elements = currentSlide.elements.filter(e => e.id !== selectedElementId);
    updateCurrentSlide({ elements });
    setSelectedElementId(null);
  };

  const duplicateSelectedElement = () => {
    if (!currentSlide || !selectedElementId) return;
    const el = currentSlide.elements.find(e => e.id === selectedElementId);
    if (!el) return;
    const copy = { ...JSON.parse(JSON.stringify(el)), id: uid(), x: el.x + 20, y: el.y + 20 };
    updateCurrentSlide({ elements: [...currentSlide.elements, copy] });
    setSelectedElementId(copy.id);
  };

  const openCloudPresentation=async(presentation)=>{
    const local={...presentation,id:uid(),updatedAt:Date.now()};
    local.cloudSavedRevision=local.updatedAt;
    const stored=await save([local,...presentations]);
    if(!stored)throw new Error('Your cloud copy is safe, but this device could not save it. Free some browser storage and try again.');
    openPres(local.id);
  };
  const recordCloudSave=async(localId,cloudLink,cloudSavedAt,cloudSavedRevision)=>{
    const updated=presentations.map(p=>p.id===localId?{...p,cloudLink,cloudSavedAt,cloudSavedRevision}:p);
    const stored=await save(updated);
    if(!stored)throw new Error('Your presentation was saved in the cloud, but its save details could not be stored on this device. Open it from My cloud before saving again.');
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (showPresenter) return;
      if (!currentPresId) return;

      const typing = document.activeElement && (
        document.activeElement.isContentEditable || 
        ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      );

      if (e.key === 'F5') {
        e.preventDefault();
        setPresentFromIndex(e.shiftKey ? currentSlideIndex : 0);
        setShowPresenter(true);
        return;
      }

      if (typing) return;

      if (e.ctrlKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        // Trigger layout modal or just blank slide
        const s = blankSlide('title-text');
        const slides = [...currentPres.slides];
        slides.splice(currentSlideIndex + 1, 0, s);
        updateCurrentPres({ slides });
        setCurrentSlideIndex(currentSlideIndex + 1);
        setSelectedElementId(null);
      } else if (e.ctrlKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (selectedElementId) {
          duplicateSelectedElement();
        } else {
          // duplicate slide
          const copy = JSON.parse(JSON.stringify(currentSlide));
          copy.id = uid();
          copy.elements.forEach(el => el.id = uid());
          const slides = [...currentPres.slides];
          slides.splice(currentSlideIndex + 1, 0, copy);
          updateCurrentPres({ slides });
          setCurrentSlideIndex(currentSlideIndex + 1);
        }
      } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
        if (selectedElementId) {
          const el = currentSlide.elements.find(x => x.id === selectedElementId);
          if (el) setClipboard(JSON.parse(JSON.stringify(el)));
        }
      } else if (e.ctrlKey && e.key.toLowerCase() === 'v') {
        if (clipboard) {
          const copy = { ...JSON.parse(JSON.stringify(clipboard)), id: uid(), x: clipboard.x + 20, y: clipboard.y + 20 };
          addElement(copy);
        }
      } else if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save(presentations);
        showToast('Saved ✓');
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedElementId) {
          deleteSelectedElement();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPresId, currentSlideIndex, selectedElementId, clipboard, presentations, showPresenter]);

  return (
    <StudentCloud currentPresentation={currentPres} onLoad={openCloudPresentation} onSaved={recordCloudSave}>
    <div className="student-app">
      <input ref={importInput} type="file" accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" hidden onChange={event=>{const file=event.target.files?.[0];event.target.value='';importFile(file);}} aria-label="Import PowerPoint presentation" />
      {!loaded ? <p role="status">Getting your studio ready…</p> : screen==='import' ? (
        <ImportPage onNavigate={navigate} onTour={startPageTour} onChoose={()=>importInput.current?.click()} onFile={importFile} fileBusy={fileBusy} onBack={currentPresId?()=>setScreen('home'):undefined}/>
      ) : !currentPresId ? (
        <Desktop 
          page={screen}
          onNavigate={navigate}
          onTour={startPageTour}
          onLesson={startLesson}
          completedLessons={completedLessons}
          onImport={() => setScreen('import')}
          fileBusy={fileBusy}
          presentations={presentations}
          createPres={createPres}
          openPres={openPres}
          duplicatePres={duplicatePres}
          deletePres={deletePres}
          showToast={showToast}
        />
      ) : (
        <div className={`editor-container ${view === 'reading' ? 'reading-view-active' : ''}`}>
          <div className="topbar">
            <button className="home-link" onClick={() => navigate('home')}>← My studio</button><Brand/>
            <input 
              aria-label="Presentation name"
              id="pres-title" 
              type="text" 
              value={currentPres.title} 
              onChange={(e) => updateCurrentPres({ title: e.target.value })}
            />
            <span id="save-indicator" className="save-indicator">Saved ✓</span>
            <div className="spacer"></div>
            <CloudButton compact/>
            <button className={`learn-button ${showLearning?'active':''}`} onClick={()=>setShowLearning(!showLearning)}><Icon name="book" size={18}/>Learn with me</button>
            <button className="editor-export" disabled={fileBusy} onClick={exportPresentation}><Icon name="upload" size={18}/>Save a copy</button>
            <button className="present-btn" onClick={() => { setPresentFromIndex(0); setShowPresenter(true); }}><Icon name="play" size={17}/>Present</button>
          </div>

          <Ribbon 
            createPres={createPres}
            onImport={() => setScreen('import')}
            onExport={exportPresentation}
            fileBusy={fileBusy}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            currentPres={currentPres}
            currentSlide={currentSlide}
            selectedElementId={selectedElementId}
            updateCurrentSlide={updateCurrentSlide}
            updateCurrentPres={updateCurrentPres}
            setCurrentSlideIndex={setCurrentSlideIndex}
            currentSlideIndex={currentSlideIndex}
            addElement={addElement}
            setSelectedElementId={setSelectedElementId}
            view={view}
            setView={setView}
            setShowPresenter={setShowPresenter}
            setPresentFromIndex={setPresentFromIndex}
            setCurrentPresId={setCurrentPresId}
            showToast={showToast}
          />

          <div className="editor-tip"><span>✦</span><strong>Your idea, your slide.</strong><span>Click to select. Click again to write. Drag the corners to resize.</span><button onClick={()=>startLesson('create')}>Show me how <Icon name="arrow" size={15}/></button></div>
          <div className="editor-body-main" id="slide-workspace">
            {view !== 'reading' && view !== 'sorter' && (
              <SlidePanel 
                currentPres={currentPres}
                currentSlideIndex={currentSlideIndex}
                setCurrentSlideIndex={setCurrentSlideIndex}
                updateCurrentPres={updateCurrentPres}
                setSelectedElementId={setSelectedElementId}
                view={view}
              />
            )}

            <div className="canvas-area">
              {view === 'normal' && (
                <div className="canvas-normal">
                  <SlideViewport>
                    <Canvas 
                      slide={currentSlide}
                      interactive={true}
                      selectedElementId={selectedElementId}
                      setSelectedElementId={setSelectedElementId}
                      updateCurrentSlide={updateCurrentSlide}
                      showToast={showToast}
                    />
                  </SlideViewport>
                  <div className="notes-strip">
                    <div className="lbl">My speaking notes <span>What will you say out loud?</span></div>
                    <textarea 
                      value={currentSlide ? currentSlide.notes : ''} 
                      onChange={(e) => updateCurrentSlide({ notes: e.target.value })}
                      placeholder="Write a little reminder for yourself…"
                    />
                  </div>
                </div>
              )}

              {view === 'sorter' && (
                <div className="sorter-view">
                  <div className="sorter-grid">
                    {currentPres.slides.map((slide, idx) => (
                      <div 
                        key={slide.id} 
                        className={`sorter-card ${idx === currentSlideIndex ? 'selected' : ''}`}
                        onClick={() => { setCurrentSlideIndex(idx); setView('normal'); }}
                      >
                        <div className="sc-num">Slide {idx + 1}</div>
                        <div className="sorter-thumb">
                          <div className="sorter-inner">
                            <Canvas slide={slide} interactive={false} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {view === 'notes' && (
                <div className="notespage-view">
                  <div className="np-slide-wrap">
                    <div className="np-inner">
                      <Canvas slide={currentSlide} interactive={false} />
                    </div>
                  </div>
                  <textarea 
                    value={currentSlide ? currentSlide.notes : ''} 
                    onChange={(e) => updateCurrentSlide({ notes: e.target.value })}
                    placeholder="Write a little reminder for yourself…"
                  />
                </div>
              )}

              {view === 'outline' && (
                <div className="outline-view">
                  <OutlineView 
                    currentPres={currentPres} 
                    updateCurrentPres={updateCurrentPres} 
                    currentSlide={currentSlide}
                    updateCurrentSlide={updateCurrentSlide}
                  />
                </div>
              )}

              {view === 'reading' && (
                <SlideViewport>
                  <Canvas slide={currentSlide} interactive={false} />
                </SlideViewport>
              )}

              {view !== 'reading' && (
                <div id="status-bar" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '4px 16px', background: '#fff', borderTop: '1px solid var(--border)', fontSize: '12px', color: '#5a5a5a' }}>
                  <span>Slide {currentSlideIndex + 1} of {currentPres.slides.length}</span>
                  <span>Keep it clear. Make it yours. Have fun! ✦</span>
                </div>
              )}
            </div>
            {showLearning&&<LearningPanel onLesson={startLesson} onClose={()=>setShowLearning(false)} completedLessons={completedLessons} activeLesson={activeLesson}/>}
          </div>

          {view === 'reading' && (
            <ReadingViewControls 
              currentSlideIndex={currentSlideIndex}
              setCurrentSlideIndex={setCurrentSlideIndex}
              totalSlides={currentPres.slides.length}
              setView={setView}
            />
          )}
        </div>
      )}

      {showPresenter && (
        <PresentOverlay 
          currentPres={currentPres}
          startIndex={presentFromIndex}
          onClose={() => setShowPresenter(false)}
        />
      )}

      <GuideController request={tourRequest} prepareStep={tab=>{if(tab)setActiveTab(tab);}} onFinished={finishGuide} onEnded={()=>setTourRequest(null)}/>
      {fileBusy && <div className="file-progress" role="status">Processing PowerPoint presentation…</div>}
      {fileReport && <div className="modal-overlay"><section className="modal" role="dialog" aria-modal="true" aria-labelledby="file-report-title">
        <h3 id="file-report-title">{fileReport.title}</h3>
        <ul>{fileReport.messages.map(message => <li key={message}>{message}</li>)}</ul>
        <button autoFocus onClick={() => setFileReport(null)}>Continue</button>
      </section></div>}
      <div id="toast" className="toast">{toastMessage}</div>
    </div>
    </StudentCloud>
  );
}

export default App;
