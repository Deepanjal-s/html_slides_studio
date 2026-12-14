const ASSET_PREFIX='studio-asset:';
const MAX_BYTES=40*1024*1024;

// Keep repeated PPTX backgrounds and media once instead of uploading them on every slide.
export function packCloudDocument(presentation) {
  const assets=[];
  const ids=new Map();
  const document=JSON.parse(JSON.stringify(presentation,(key,value)=>{
    if(['cloudLink','cloudSavedAt','cloudSavedRevision'].includes(key))return undefined;
    if((key==='src'||key==='backgroundImage')&&typeof value==='string'&&value.startsWith('data:')){
      if(!ids.has(value)){ids.set(value,assets.length);assets.push(value);}
      return `${ASSET_PREFIX}${ids.get(value)}`;
    }
    return value;
  }));
  const packed={schemaVersion:1,presentation:document,assets};
  if(new TextEncoder().encode(JSON.stringify(packed)).byteLength>MAX_BYTES)throw new Error('This presentation is too large for cloud saving (40 MB maximum). Save a PowerPoint copy instead.');
  return packed;
}
function safeMedia(value) {
  return typeof value==='string' && /^data:(image\/(png|jpe?g|gif|svg\+xml|webp)|audio\/[\w.+-]+|video\/[\w.+-]+);base64,[a-z0-9+/=\s]+$/i.test(value);
}
export async function unpackCloudDocument(document) {
  if(document?.schemaVersion!==1 || !Array.isArray(document.assets) || !Array.isArray(document.presentation?.slides) || !document.presentation.slides.length || document.presentation.slides.length>500)throw new Error('This cloud presentation has an unsupported format.');
  const {default:DOMPurify}=await import('dompurify');
  const presentation=structuredClone(document.presentation);
  const restore=value=>{
    if(typeof value==='string'&&value.startsWith(ASSET_PREFIX)) {
      const index=value.slice(ASSET_PREFIX.length);
      if(!/^\d+$/.test(index))throw new Error('A picture in this cloud presentation is missing.');
      value=document.assets[Number(index)];
    }
    if(value==null)return value;
    if(!safeMedia(value))throw new Error('A picture or media file in this cloud presentation could not be opened.');
    return value;
  };
  function box(value) {
    if(!value || !['x','y','w','h'].every(k=>Number.isFinite(value[k])) || value.w<0 || value.h<0)throw new Error('This cloud presentation contains an invalid slide object.');
  }
  if(presentation.pptxBounds)box(presentation.pptxBounds);
  for(const slide of presentation.slides){
    if(!slide || typeof slide.id!=='string' || !Array.isArray(slide.elements))throw new Error('This cloud presentation contains an invalid slide.');
    if(slide.contentBounds)box(slide.contentBounds);
    if(slide.backgroundImage)slide.backgroundImage=restore(slide.backgroundImage);
    for(const el of slide.elements){
      box(el);
      if(!['text','shape','image','sticker','smartart','audio','video'].includes(el.type))throw new Error('This cloud presentation contains an unsupported object.');
      if(el.content)el.content=DOMPurify.sanitize(String(el.content),{ALLOWED_TAGS:['div','p','span','br','b','strong','i','em','u','s','ul','ol','li'],ALLOWED_ATTR:['style']});
      if(el.src)el.src=restore(el.src);
      if(el.hyperlink?.url && !/^(https?:|mailto:)/i.test(el.hyperlink.url))delete el.hyperlink;
    }
  }
  delete presentation.cloudLink;
  delete presentation.cloudSavedAt;
  delete presentation.cloudSavedRevision;
  presentation.title=String(presentation.title || 'My cloud presentation').slice(0,200);
  return presentation;
}
export function cloudLinkFor(session,result) {
  if(!result?.id || !Number.isInteger(result.version) || result.version<1)throw new Error('The cloud did not confirm the save. Please refresh your cloud list before trying again.');
  return {project:session.config.url,admission:session.student.admission_number.toLowerCase().trim(),id:result.id,version:result.version};
}
