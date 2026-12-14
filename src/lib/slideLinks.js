const ACTIONS={next:'Next slide',previous:'Previous slide',first:'First slide',last:'Last slide',end:'End presentation'};
export function slideLinkLabel(slide,index){
  const text=slide?.elements?.find(el=>el.type==='text'&&el.content)?.content || '';
  const title=String(text).replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim();
  return `Slide ${index+1}${title?` — ${title.slice(0,65)}`:' — Untitled slide'}`;
}
export function resolveSlideLink(link,slides,currentIndex){
  if(!link)return -1;
  if(link.slideId)return slides.findIndex(slide=>slide.id===link.slideId);
  const target=({next:currentIndex+1,previous:currentIndex-1,first:0,last:slides.length-1})[link.action];
  return Number.isInteger(target)&&target>=0&&target<slides.length?target:-1;
}
export function describeSlideLink(link,slides,currentIndex){
  if(!link)return 'No link yet';
  if(link.url)return `Website / email — ${link.url}`;
  const index=resolveSlideLink(link,slides,currentIndex);
  if(link.slideId)return index<0?'Missing destination slide — choose a new link':slideLinkLabel(slides[index],index);
  return `${ACTIONS[link.action] || 'Unknown link'}${index>=0?` → Slide ${index+1}`:link.action==='end'?'':' — no slide in that direction'}`;
}
export function makeSlideLink(kind,{slideId,url},slides){
  if(kind==='none')return undefined;
  if(kind==='slide'){
    if(!slides.some(slide=>slide.id===slideId))throw new Error('Choose a destination slide that is still in this presentation.');
    return {slideId};
  }
  if(kind==='url'){
    const value=String(url || '').trim();
    let parsed;try{parsed=new URL(value);}catch{throw new Error('Enter a full website address starting with https://, http://, or mailto:.');}
    if(!['https:','http:','mailto:'].includes(parsed.protocol))throw new Error('Use an https://, http://, or mailto: link.');
    return {url:value};
  }
  if(ACTIONS[kind])return {action:kind};
  throw new Error('Choose a link destination.');
}
export function newLinkedButton(label,hyperlink,bounds={x:0,y:0,w:960,h:540}){
  const text=String(label || '').trim();
  if(!text)throw new Error('Give your button a short label.');
  if(!hyperlink)throw new Error('Choose where your new button should go.');
  const content=text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  return {id:crypto.randomUUID(),type:'text',role:'button',content,x:bounds.x+bounds.w-260,y:bounds.y+bounds.h-100,w:220,h:64,fontFamily:'Arial',fontSize:24,bold:true,color:'#ffffff',align:'center',verticalAlign:'center',padding:[8,14,8,14],shapeType:'roundRect',fillColor:'#7654b6',strokeColor:'transparent',animation:'none',hyperlink};
}
