import React,{useEffect,useState} from 'react';
import {Icon} from './StudioShell';

export default function ShareLinkResult({url,title}){
  const [image,setImage]=useState('');
  const [qrError,setQrError]=useState(false);
  const [copied,setCopied]=useState(false);
  const [copyError,setCopyError]=useState(false);
  useEffect(()=>{
    let cancelled=false;setImage('');setQrError(false);setCopied(false);setCopyError(false);
    import('qrcode').then(({default:QRCode})=>QRCode.toDataURL(url,{width:280,margin:4,errorCorrectionLevel:'M',color:{dark:'#302547',light:'#ffffff'}}))
      .then(result=>{if(!cancelled)setImage(result);}).catch(()=>{if(!cancelled)setQrError(true);});
    return ()=>{cancelled=true;};
  },[url]);
  async function copy(){
    try{await navigator.clipboard.writeText(url);setCopied(true);setCopyError(false);}
    catch{setCopyError(true);const input=document.getElementById('current-share-url');input?.focus();input?.select();}
  }
  return <section className="current-share-result" aria-label="Presentation sharing link">
    <h3>{title}</h3><p>Scan the code to open this presentation on another device.</p>
    <div className="share-qr-frame" aria-busy={!image&&!qrError}>{image?<img src={image} width="280" height="280" alt={`QR code for ${title}`}/>:qrError?<p>QR code unavailable. You can still copy the link below.</p>:<><span className="share-spinner" aria-hidden="true"/><p role="status">Creating your QR code…</p></>}</div>
    <button className="student-primary share-copy-button" onClick={copy}><Icon name="check" size={19}/>{copied?'Copied!':'Copy link'}</button>
    {copied&&<p className="share-copy-notice" role="status">Link copied to clipboard.</p>}
    {copyError&&<p className="share-copy-notice" role="status">Select the link below and copy it with Ctrl+C or ⌘C.</p>}
    <label htmlFor="current-share-url">Presentation share URL</label><input id="current-share-url" value={url} readOnly onFocus={event=>event.target.select()}/>
    <a href={url} target="_blank" rel="noopener noreferrer">Open presentation ↗</a>
    <p className="share-access-note">Anyone with this link can view the saved presentation. The link includes the school connection PIN. Your speaking notes stay private.</p>
  </section>;
}
