import React from 'react';
import {CloudButton} from './StudentCloud';

export function Icon({name, size=22}) {
  const paths = {
    home:<><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" /></>,
    book:<><path d="M12 5v16M3 3h4a6 6 0 0 1 5 2 6 6 0 0 1 5-2h4v16h-4a6 6 0 0 0-5 2 6 6 0 0 0-5-2H3Z" /></>,
    folder:<path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />,
    arrow:<><path d="M4 12h16m-6-6 6 6-6 6" /></>,
    plus:<path d="M12 5v14M5 12h14" />,
    play:<path d="m8 4 12 8-12 8Z" />,
    star:<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z" />,
    upload:<><path d="M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5" /></>,
    check:<path d="m5 12 4 4L19 6" />,
    cloud:<><path d="M6 19a5 5 0 0 1-1-9.9 7 7 0 0 1 13.5-1.6A5.8 5.8 0 0 1 18 19H6Z" /></>,
    help:<><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 2-2.5 2-2.5 4M12 17h.01" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.star}</svg>;
}
export function Brand() {
  return <span className="studio-brand"><span className="brand-mark"><Icon name="play" size={19}/></span><span>slide<span className="brand-light">studio</span><span className="brand-dot">✦</span></span></span>;
}
export function SlideArt({small=false}) {
  return <div className={`slide-art ${small ? 'small-art' : ''}`} aria-hidden="true">
    <div className="art-orbit"/><span className="art-spark spark-one">✦</span><span className="art-spark spark-two">✧</span>
    <div className="art-slide art-slide-back"><span/><span/><span/></div>
    <div className="art-slide art-slide-front"><span className="art-label">MY BIG IDEA</span><div className="art-title">A little<br/>wonder goes<br/>a long way.</div><div className="art-landscape"><div className="art-sun"/><div className="art-hill hill-one"/><div className="art-hill hill-two"/></div><div className="art-bottom"><i/><i/><i/></div></div>
    <span className="art-sticker">★</span><span className="art-pencil">✎</span><span className="art-caption">made by you <span>↗</span></span>
  </div>;
}
export default function StudioShell({page,onNavigate,onTour,children}) {
  return <div className="student-shell">
    <aside className="student-sidebar">
      <button className="brand-button" aria-label="Slide Studio home" onClick={()=>onNavigate('home')}><Brand/></button>
      <span className="sidebar-caption">YOUR CREATIVE SPACE</span>
      <nav aria-label="Main navigation">
        {[['home','home','My studio'],['lessons','book','Learn & explore'],['import','folder','Open a PowerPoint']].map(([id,icon,label])=><button key={id} className={`student-nav ${page===id?'selected':''}`} aria-current={page===id?'page':undefined} onClick={()=>onNavigate(id)}><Icon name={icon}/>{label}{page===id&&<span className="nav-dot"/>}</button>)}
      </nav>
      <CloudButton/>
      <div className="sidebar-bottom"><div className="sidebar-note"><span>✦</span><strong>Small steps.<br/>Big possibilities.</strong><p>You don’t have to be an expert to make something great.</p></div><button className="sidebar-help" onClick={onTour}><Icon name="help"/>Show me around</button><div className="class-badge"><span className="class-avatar">✿</span><span>Made for young creators<small>Class 4 & Class 5</small></span></div></div>
    </aside>
    <main className="student-main">{children}<footer className="student-footer"><span>A little imagination. A lot of possibilities.</span><span>Made for curious minds ✦</span></footer></main>
  </div>;
}
