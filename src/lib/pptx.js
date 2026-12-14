import JSZip from 'jszip';

const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const uid = () => crypto.randomUUID();
const children = (node, name) => Array.from(node?.childNodes || []).filter(n => n.nodeType === 1 && (!name || n.localName === name));
const child = (node, name) => children(node, name)[0];
const all = (node, name) => Array.from(node?.getElementsByTagNameNS('*', name) || []);
const first = (node, name) => all(node, name)[0];
const attr = (node, name, fallback = '') => node?.getAttribute(name) || fallback;
const relId = node => node?.getAttributeNS(R, 'id');
const escape = text => text.replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const num = (node, name, fallback = 0) => Number(attr(node, name, fallback));
const resolvePath = (base, target) => {
  const parts = target.startsWith('/') ? [] : base.split('/').slice(0, -1);
  for (const part of target.split('/')) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  return parts.join('/');
};
const MIME = {png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', svg:'image/svg+xml', webp:'image/webp'};

// PPTX is an OOXML ZIP archive. Read only embedded resources; never fetch external relationships.
export async function importPptx(data, filename = 'Presentation.pptx') {
  let zip;
  try { zip = await JSZip.loadAsync(data); }
  catch { throw new Error('This is not a valid PPTX file. Choose a PowerPoint .pptx presentation.'); }
  const warnings = new Set();
  const cache = new Map();
  const mediaCache = new Map();
  async function xml(path, required = false) {
    if (!zip.file(path)) {
      if (required) throw new Error(`The PPTX is missing ${path}.`);
      return null;
    }
    if (!cache.has(path)) {
      const source = await zip.file(path).async('string');
      const doc = new DOMParser().parseFromString(source, 'application/xml');
      if (first(doc, 'parsererror')) throw new Error(`Invalid XML in ${path}.`);
      cache.set(path, doc);
    }
    return cache.get(path);
  }
  async function relationships(path) {
    const parts = path.split('/');
    const file = parts.pop();
    const doc = await xml(`${parts.join('/')}/_rels/${file}.rels`);
    return Object.fromEntries(all(doc, 'Relationship').map(n => [attr(n, 'Id'), {
      path: resolvePath(path, attr(n, 'Target')), target: attr(n, 'Target'),
      external: attr(n, 'TargetMode') === 'External', type: attr(n, 'Type').split('/').pop(),
    }]));
  }
  async function part(path) { return {path, doc: await xml(path), rels: await relationships(path)}; }
  async function related(owner, type) {
    const relation = Object.values(owner.rels).find(r => r.type === type && !r.external);
    return relation ? part(relation.path) : {doc:null, rels:{}};
  }
  async function image(owner, blip) {
    const relation = owner.rels[blip?.getAttributeNS(R, 'embed')];
    if (!relation || relation.external) { warnings.add('Linked pictures are not imported.'); return null; }
    const path = relation.path;
    if (!mediaCache.has(path)) {
      const mime = MIME[path.split('.').pop().toLowerCase()];
      if (!mime || !zip.file(path)) { warnings.add('Some image formats are not supported.'); return null; }
      mediaCache.set(path, `data:${mime};base64,${await zip.file(path).async('base64')}`);
    }
    return mediaCache.get(path);
  }
  const presentation = await xml('ppt/presentation.xml', true);
  const presRels = await relationships('ppt/presentation.xml');
  const size = first(presentation, 'sldSz');
  const width = num(size, 'cx', 9144000), height = num(size, 'cy', 5143500);
  if (width <= 0 || height <= 0) throw new Error('The presentation has an invalid slide size.');
  const scale = Math.min(960 / width, 540 / height);
  const bounds = {x:(960 - width * scale) / 2, y:(540 - height * scale) / 2, w:width * scale, h:height * scale};
  const fontScale = 12700 * scale; // OOXML point -> canvas unit
  const slidePaths = all(presentation, 'sldId').map(n => presRels[relId(n)]?.path);
  if (!slidePaths.length || slidePaths.some(p => !p || !zip.file(p))) throw new Error('The PPTX has no readable slides.');
  const slides = slidePaths.map(() => ({id:uid(), theme:'minimal', customBg:'#ffffff', transition:'none', notes:'', elements:[], contentBounds:bounds}));
  for (let index = 0; index < slides.length; index++) {
    const slide = slides[index];
    const owner = await part(slidePaths[index]);
    const layout = await related(owner, 'slideLayout');
    const master = await related(layout, 'slideMaster');
    const theme = await related(master, 'theme');
    const scheme = first(theme.doc, 'clrScheme');
    const colorMap = first(master.doc, 'clrMap');
    function color(node, fallback = '#222222') {
      if (!node) return fallback;
      const c = children(node).find(n => ['srgbClr', 'schemeClr', 'sysClr'].includes(n.localName));
      if (!c) return fallback;
      if (child(c,'alpha') && num(child(c,'alpha'),'val') === 0) return 'transparent';
      let value = attr(c, 'val');
      if (c.localName === 'sysClr') value = attr(c, 'lastClr', '000000');
      if (c.localName === 'schemeClr') {
        value = attr(colorMap, value, ({bg1:'lt1',bg2:'lt2',tx1:'dk1',tx2:'dk2'})[value] || value);
        const entry = child(scheme, value);
        value = attr(child(entry, 'srgbClr'), 'val', attr(child(entry, 'sysClr'), 'lastClr', '222222'));
      }
      if (!/^[0-9a-f]{6}$/i.test(value)) return fallback;
      const mod = num(child(c, 'lumMod'), 'val', 100000) / 100000;
      const off = num(child(c, 'lumOff'), 'val', 0) / 100000;
      const tint = num(child(c, 'tint'), 'val', 0) / 100000;
      const shade = num(child(c, 'shade'), 'val', 100000) / 100000;
      return '#' + value.match(/../g).map(v => {
        let channel = parseInt(v, 16) * mod + 255 * off;
        channel = (channel * (1 - tint) + 255 * tint) * shade;
        return Math.round(Math.min(255, Math.max(0, channel))).toString(16).padStart(2, '0');
      }).join('');
    }
    function placeholder(node) {
      const ph = first(node, 'ph');
      if (!ph) return null;
      return {type:attr(ph, 'type', 'body'), idx:attr(ph, 'idx', '0')};
    }
    function matching(doc, ph) {
      if (!ph) return null;
      const candidates = all(doc, 'sp');
      return candidates.find(n => {
        const p = placeholder(n);
        return p && p.idx === ph.idx && (p.type === ph.type || ['title','ctrTitle'].includes(p.type) && ['title','ctrTitle'].includes(ph.type));
      }) || candidates.find(n => placeholder(n)?.type === ph.type);
    }
    function link(node, source) {
      const click = first(node, 'hlinkClick');
      if (!click) return undefined;
      const action = attr(click, 'action');
      const relation = source.rels[relId(click)];
      if (relation?.type === 'slide' && !relation.external) {
        const target = slidePaths.indexOf(relation.path);
        if (target >= 0) return {slideId:slides[target].id};
      }
      const jump = action.match(/jump=(nextslide|previousslide|firstslide|lastslide)/)?.[1];
      if (jump) return {action:({nextslide:'next',previousslide:'previous',firstslide:'first',lastslide:'last'})[jump]};
      if (relation?.external && /^(https?:|mailto:)/i.test(relation.target)) return {url:relation.target};
      if (action.includes('endshow')) return {action:'end'};
      return undefined;
    }
    function textStyle(nodes) {
      const style = {};
      for (const n of nodes.filter(Boolean)) {
        if (attr(n, 'sz')) style.fontSize = num(n,'sz') / 100 * fontScale;
        if (n.hasAttribute('b')) style.bold = attr(n,'b') === '1';
        if (n.hasAttribute('i')) style.italic = attr(n,'i') === '1';
        if (n.hasAttribute('u')) style.underline = attr(n,'u') !== 'none';
        if (child(n,'solidFill')) style.color = color(child(n,'solidFill'));
        const face = attr(child(n,'latin'), 'typeface');
        if (face) style.fontFamily = face.startsWith('+') ? attr(first(child(first(theme.doc,'fontScheme'), face.startsWith('+mj') ? 'majorFont' : 'minorFont'), 'latin'), 'typeface', 'Arial') : face;
      }
      return style;
    }
    function styleCss(s) {
      return `font-size:${s.fontSize || 18 * fontScale}px;font-family:${(s.fontFamily || 'Arial').replace(/[;"<>]/g,'')},Arial,sans-serif;color:${s.color || '#222222'};font-weight:${s.bold ? 700 : 400};font-style:${s.italic ? 'italic' : 'normal'};text-decoration:${s.underline ? 'underline' : 'none'}`;
    }
    async function readElement(node, source) {
      if (!['sp','pic','cxnSp'].includes(node.localName)) {
        if (['grpSp','graphicFrame'].includes(node.localName)) warnings.add('Grouped objects, tables, charts and SmartArt may not import completely.');
        return;
      }
      const ph = placeholder(node);
      const inherited = [matching(master.doc, ph), matching(layout.doc, ph), node].filter(Boolean);
      const props = inherited.map(n => child(n, 'spPr'));
      const xfrm = props.map(p => child(p,'xfrm')).filter(Boolean).at(-1);
      if (!xfrm) return;
      const offset = child(xfrm,'off'), extent = child(xfrm,'ext');
      const geom = props.map(p => child(p,'prstGeom')).filter(Boolean).at(-1);
      const preset = attr(geom,'prst','rect');
      const fill = props.flatMap(p => children(p).filter(n => ['solidFill','noFill','gradFill','blipFill'].includes(n.localName))).at(-1);
      const line = props.map(p => child(p,'ln')).filter(Boolean).at(-1);
      const shapeMap = {rect:'rect',roundRect:'roundRect',ellipse:'circle',triangle:'triangle',star5:'star',line:'line',leftArrow:'leftArrow',rightArrow:'rightArrow'};
      if (!shapeMap[preset]) warnings.add('Some shapes are approximated as rectangles.');
      if (fill?.localName === 'gradFill') warnings.add('Gradient fills are approximated.');
      const el = {id:uid(), x:bounds.x + num(offset,'x')*scale, y:bounds.y + num(offset,'y')*scale,
        w:num(extent,'cx')*scale, h:num(extent,'cy')*scale, rotation:num(xfrm,'rot') / 60000,
        flipH:attr(xfrm,'flipH') === '1', flipV:attr(xfrm,'flipV') === '1',
        animation:'none', shapeType:shapeMap[preset] || 'rect',
        fillColor:fill?.localName === 'solidFill' ? color(fill) : 'transparent',
        strokeColor:child(line,'solidFill') ? color(child(line,'solidFill')) : 'transparent',
        strokeWidth:num(line,'w',12700)*scale,
        hyperlink:link(node, source)};
      if (node.localName === 'pic') {
        const src = await image(source, first(node, 'blip'));
        if (src) {
          const crop = first(node, 'srcRect');
          slide.elements.push({...el, type:'image', src, objectFit:'fill', crop: crop ? {l:num(crop,'l')/100000,t:num(crop,'t')/100000,r:num(crop,'r')/100000,b:num(crop,'b')/100000} : undefined});
        }
        return;
      }
      const body = child(node,'txBody');
      const paragraphs = children(body,'p');
      const hasText = paragraphs.some(p => first(p,'t'));
      if (!hasText) { slide.elements.push({...el,type:'shape'}); return; }
      const textKind = ph && ['title','ctrTitle'].includes(ph.type) ? 'titleStyle' : ph ? 'bodyStyle' : 'otherStyle';
      const base = textStyle([first(child(first(master.doc,'txStyles'),textKind),'defRPr')]);
      const bodyProps = inherited.map(n => child(child(n,'txBody'),'bodyPr')).filter(Boolean);
      const bodyAttr = (key, fallback) => bodyProps.reduce((v,n) => n.hasAttribute(key) ? attr(n,key) : v, fallback);
      const textHtml = paragraphs.map(p => {
        const pp = child(p,'pPr');
        const level = num(pp,'lvl') + 1;
        const defaults = inherited.map(n => child(child(child(n,'txBody'),'lstStyle'),`lvl${level}pPr`)).filter(Boolean);
        const def = textStyle([child(child(child(first(master.doc,'txStyles'),textKind),`lvl${level}pPr`),'defRPr'), ...defaults.map(n=>child(n,'defRPr')),child(pp,'defRPr')]);
        const align = attr(pp,'algn', defaults.map(n=>attr(n,'algn')).filter(Boolean).at(-1) || 'l');
        const spans = children(p).map(run => {
          if (run.localName === 'br') return '<br>';
          if (!['r','fld'].includes(run.localName)) return '';
          const text = first(run,'t')?.textContent || '';
          return `<span style="${styleCss({...base,...def,...textStyle([child(run,'rPr')])})}">${escape(text)}</span>`;
        }).join('');
        const bullet = child(pp,'buChar') || defaults.map(n=>child(n,'buChar')).find(Boolean);
        return `<div style="text-align:${({l:'left',ctr:'center',r:'right',just:'justify'})[align] || 'left'}">${bullet ? escape(attr(bullet,'char')) + ' ' : ''}${spans || '<br>'}</div>`;
      }).join('');
      const defaultStyle = {...base,...textStyle([first(body,'defRPr'),first(body,'rPr')])};
      slide.elements.push({...el, type:'text', role:ph?.type, ...defaultStyle, content:textHtml,
        padding:[Number(bodyAttr('tIns',45720))*scale,Number(bodyAttr('rIns',91440))*scale,Number(bodyAttr('bIns',45720))*scale,Number(bodyAttr('lIns',91440))*scale],
        verticalAlign:({ctr:'center',b:'flex-end'})[bodyAttr('anchor','t')] || 'flex-start', lineHeight:1.1});
    }
    const backgroundOwner = [owner, layout, master].find(p => first(p.doc,'bg'));
    const bg = first(backgroundOwner?.doc, 'bg');
    slide.customBg = color(first(bg,'solidFill'),'#ffffff');
    if (first(bg,'blip')) slide.backgroundImage = await image(backgroundOwner, first(bg,'blip'));
    for (const source of [master, layout, owner]) {
      if (source !== owner && (attr(owner.doc?.documentElement,'showMasterSp') === '0' || source === master && attr(layout.doc?.documentElement,'showMasterSp') === '0')) continue;
      for (const node of children(first(source.doc, 'spTree'))) {
        if (source !== owner && placeholder(node)) continue;
        await readElement(node, source);
      }
    }
    const notes = await related(owner,'notesSlide');
    slide.notes = all(notes.doc,'sp').filter(n => attr(first(n,'ph'),'type') === 'body').map(n => all(n,'p').map(p => all(p,'t').map(t=>t.textContent).join('')).join('\n')).join('\n');
    if (first(owner.doc,'timing') || first(owner.doc,'transition')) warnings.add('PowerPoint animations and transitions are not imported.');
    if (first(owner.doc,'videoFile') || first(owner.doc,'audioFile')) warnings.add('Embedded audio and video are not imported.');
  }
  if (first(presentation,'embeddedFontLst')) warnings.add('Embedded fonts are not loaded; missing fonts use browser fallbacks.');
  return {presentation:{id:uid(), title:filename.replace(/\.pptx$/i,''), updatedAt:Date.now(), slides, pptxBounds:bounds}, warnings:[...warnings]};
}

function htmlRuns(html) {
  const doc = new DOMParser().parseFromString(`<html><body>${html || ''}</body></html>`, 'text/html');
  const root = doc.body || first(doc,'body');
  const runs = [];
  function visit(node, options = {}) {
    if (node.nodeType === 3) { if (node.textContent) runs.push({text:node.textContent, options:{...options}}); return; }
    const tag = node.localName?.toLowerCase();
    if (tag === 'br') { runs.push({text:'\n',options:{...options}}); return; }
    const style = node.style;
    const next = {...options};
    if (['b','strong'].includes(tag)) next.bold = true;
    if (['i','em'].includes(tag)) next.italic = true;
    if (tag === 'u') next.underline = true;
    if (style) {
      if (style.fontWeight) next.bold = style.fontWeight === 'bold' || Number(style.fontWeight) >= 600;
      if (style.fontStyle) next.italic = style.fontStyle === 'italic';
      if (style.textDecoration?.includes('underline')) next.underline = true;
      if (style.fontSize) next.fontSize = parseFloat(style.fontSize);
      if (style.fontFamily) next.fontFace = style.fontFamily.split(',')[0].replace(/["']/g,'');
      if (style.color) next.color = cssColor(style.color);
      if (style.textAlign) next.align = style.textAlign;
    }
    for (const c of Array.from(node.childNodes || [])) visit(c,next);
    if (['div','p','li'].includes(tag) && node.nextSibling) runs.push({text:'\n',options:{...next}});
  }
  if (root) visit(root);
  return runs;
}
function cssColor(value, fallback = '222222') {
  if (/^#[0-9a-f]{6}$/i.test(value || '')) return value.slice(1);
  const rgb = value?.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
  if (rgb) return rgb.slice(1).map(n=>Number(n).toString(16).padStart(2,'0')).join('');
  return fallback;
}
export async function createPptx(presentation) {
  const {default:PptxGenJS} = await import('pptxgenjs');
  const pptx = new PptxGenJS();
  const bounds = presentation.pptxBounds || {x:0,y:0,w:960,h:540};
  const unit = 10 / bounds.w;
  const pt = unit * 72;
  pptx.defineLayout({name:'STUDIO',width:10,height:bounds.h * unit});
  pptx.layout = 'STUDIO';
  pptx.title = presentation.title;
  pptx.author = 'Slide Studio';
  pptx.subject = 'Presentation exported from Slide Studio';
  const warnings = new Set();
  const themeBackgrounds = {waveforms:'#0f3d5c',facet:'#e8e8e8',ionboardroom:'#0d1b2e',atlas:'#2d1a2e',circuit:'#142b22',integral:'#17375e',organic:'#f0f3e8',parallax:'#b13d28',retrospect:'#e5d1ac',slate:'#2c4058',celestial:'#5c2d91',minimal:'#ffffff'};
  for (const [index, data] of presentation.slides.entries()) {
    const slide = pptx.addSlide();
    slide.background = {color:cssColor(data.customBg || themeBackgrounds[data.theme] || '#ffffff', 'FFFFFF')};
    if (!data.customBg && data.theme !== 'minimal') warnings.add('Studio theme gradients and decorations export as a solid background.');
    if (data.backgroundImage) slide.addImage({data:data.backgroundImage,x:0,y:0,w:10,h:bounds.h * unit});
    function hyperlink(link) {
      if (!link) return undefined;
      if (link.url && /^(https?:|mailto:)/i.test(link.url)) return {url:link.url};
      let target = link.slideId ? presentation.slides.findIndex(s=>s.id === link.slideId) : ({next:index+1,previous:index-1,first:0,last:presentation.slides.length-1})[link.action];
      if (target >= 0 && target < presentation.slides.length) return {slide:target+1};
      return undefined;
    }
    for (const el of data.elements) {
      const box = {x:(el.x-bounds.x)*unit,y:(el.y-bounds.y)*unit,w:Math.max(0.001,el.w*unit),h:Math.max(0.001,el.h*unit),rotate:el.rotation || 0,hyperlink:hyperlink(el.hyperlink)};
      const fill = el.fillColor && el.fillColor !== 'transparent' ? {color:cssColor(el.fillColor)} : {color:'FFFFFF',transparency:100};
      const line = el.strokeColor && el.strokeColor !== 'transparent' ? {color:cssColor(el.strokeColor),width:(el.strokeWidth || 1)*pt} : {color:'FFFFFF',transparency:100};
      const shape = ({circle:'ellipse',triangle:'triangle',star:'star5',roundRect:'roundRect',rect:'rect',line:'line',leftArrow:'leftArrow',rightArrow:'rightArrow'})[el.shapeType] || 'roundRect';
      if (el.type === 'image' && el.src) {
        if (!el.src.startsWith('data:image/')) { warnings.add('External images are omitted.'); continue; }
        slide.addImage({...box,data:el.src,flipH:el.flipH,flipV:el.flipV});
        if (el.crop && Object.values(el.crop).some(Boolean)) warnings.add('Cropped images export without cropping.');
      } else if (el.type === 'text' || el.type === 'sticker') {
        const runs = el.type === 'sticker' ? el.emoji || el.content || '' : htmlRuns(el.content).map(r=>({...r,options:{...r.options,fontSize:(r.options.fontSize || el.fontSize || 20)*pt}}));
        if (Array.isArray(runs)) {
          for (const run of runs) if (box.hyperlink) run.options.hyperlink = {...box.hyperlink};
        }
        const textBox = {...box};
        if (Array.isArray(runs)) delete textBox.hyperlink;
        slide.addText(runs, {...textBox,shape,fill,line,fontFace:el.fontFamily || 'Arial',fontSize:(el.fontSize || 20)*pt,
          color:cssColor(el.color || (data.theme === 'minimal' || data.customBg ? '#222222' : '#ffffff')),
          shadow:el.wordArt ? {type:'outer',color:'D4B6F3',blur:0,angle:45,offset:2,opacity:0.8} : undefined,
          bold:!!el.bold,italic:!!el.italic,underline:!!el.underline,align:el.align || 'left',
          valign:el.verticalAlign === 'center' ? 'middle' : el.verticalAlign === 'flex-end' ? 'bottom' : 'top',
          margin:(el.padding || [6,8,6,8]).map(n=>n*pt),breakLine:false,paraSpaceAfter:0,
          lineSpacingMultiple:el.lineHeight || 1.3});
      } else if (el.type === 'shape') {
        slide.addShape(shape,{...box,fill:el.fillColor ? fill : {color:'E8734A'},line,flipH:el.flipH,flipV:el.flipV});
      } else if (el.type === 'smartart') {
        slide.addText((el.items || []).join('\n'),{...box,fontSize:20*pt,color:'222222',margin:8});
        warnings.add('SmartArt exports as editable text.');
      } else if (['audio','video'].includes(el.type)) warnings.add('Audio and video are omitted from PPTX export.');
      if (el.hyperlink?.action==='end') warnings.add('End-presentation links work in Studio and are not exported.');
      if (el.animation && el.animation !== 'none') warnings.add('Animations are not exported.');
    }
    if (data.notes) slide.addNotes(data.notes);
    if (data.transition && data.transition !== 'none') warnings.add('Transitions are not exported.');
  }
  return {blob:await pptx.write({outputType:'blob',compression:true}),warnings:[...warnings]};
}
export function downloadPptx(blob, title) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(title || 'Presentation').replace(/[<>:"/\\|?*]/g,'_')}.pptx`;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
