import React, {useEffect,useRef,useState} from 'react';

export default function SlideViewport({children}) {
  const ref=useRef(null);
  const [scale,setScale]=useState(0.65);
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      setScale(Math.max(0.1,Math.min(1,(width-48)/960,(height-48)/540)));
    });
    observer.observe(ref.current);
    return ()=>observer.disconnect();
  },[]);
  return <div className="canvas-wrap student-slide-viewport" ref={ref}><div className="student-slide-frame" style={{transform:`translate(-50%, -50%) scale(${scale})`}}>{children}</div></div>;
}
