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

