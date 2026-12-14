import React, {useEffect, useState} from 'react';
import {flushSync} from 'react-dom';
import {LESSONS} from '../lib/lessons';
import {Icon} from './StudioShell';
import 'intro.js/introjs.css';

export function GuideController({request,prepareStep,onFinished,onEnded}) {
  useEffect(()=>{
    if (!request) return;
    let cancelled=false;
    let tour;
    import('intro.js').then(async({default:introJs})=>{
      if(cancelled)return;
      const lesson=LESSONS.find(l=>l.id===request.id);
      const steps=request.steps || lesson?.steps;
      if(!steps)return;
      tour=introJs.tour();
      tour.setOptions({
        steps:steps.map(([,title,intro])=>({element:document.querySelector('.ribbon') || document.body,title,intro,position:'auto'})),
        nextLabel:'Next →',prevLabel:'← Back',doneLabel:'Let’s try it!',skipLabel:'×',
        showProgress:true,showBullets:false,exitOnOverlayClick:false,exitOnEsc:true,
        tooltipClass:'student-tour',overlayOpacity:0.35,scrollToElement:true,
        disableInteraction:true,keyboardNavigation:true,showStepNumbers:true,
      });
      tour.onBeforeChange((_target,_currentStep,_direction,step)=>{
        if(cancelled)return false;
        const [selector,,,tab]=steps[step.step-1];
        flushSync(()=>prepareStep?.(tab || lesson?.tab));
        const target=document.querySelector(selector);
        step.element=target || document.querySelector('.ribbon') || document.body;
        step.position=target?'auto':'floating';
        return true;
      });
      tour.onAfterChange(()=>document.querySelector('.introjs-skipbutton')?.setAttribute('aria-label','Close guide'));
      tour.onComplete((_step,reason)=>{
        if(!cancelled && reason!=='skip')onFinished?.(request.id);
      });
      tour.onExit(()=>{if(!cancelled)onEnded?.();});
      await tour.start();
    }).catch(error=>{console.error('Unable to start guide',error);onEnded?.();});
    return ()=>{cancelled=true;if(tour?.isActive())tour.exit(true);};
  // A request is a snapshot. A new token restarts the guide; editing state does not.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[request?.token]);
  return null;
}

export function LearningPanel({onLesson,onClose,completedLessons,activeLesson}) {
  const [group,setGroup]=useState('PowerPoint Basics');
  const active=LESSONS.find(l=>l.id===activeLesson);
  return <aside className="learning-panel" aria-label="Learning guides"><header><span className="lesson-icon purple"><Icon name="book"/></span><div><h2>A little help, a big idea</h2><p>Your learning corner</p></div><button className="close-learning" onClick={onClose} aria-label="Close learning guides">×</button></header>
    {active&&<div className="practice-challenge"><span className="eyebrow">YOUR TURN TO TRY</span><h3>{active.title}</h3><p>{active.challenge}</p><button onClick={()=>onLesson(active.id)}>Show the guide again <Icon name="arrow" size={16}/></button></div>}
    <label className="learning-group-label" htmlFor="learning-group">Choose an adventure</label><select id="learning-group" value={group} onChange={e=>setGroup(e.target.value)}><option>PowerPoint Basics</option><option>Presentation Software</option></select>
    <div className="learning-list">{LESSONS.filter(l=>l.group===group).map(l=><button key={l.id} onClick={()=>onLesson(l.id)}><span className={`mini-lesson-icon ${l.color}`}>{l.icon}</span><span><strong>{l.title}</strong><small>{completedLessons.includes(l.id)?'✓ Guide finished':`${l.minutes} min · Step by step`}</small></span><Icon name="arrow" size={16}/></button>)}</div><div className="learning-note"><Icon name="star" size={19}/><span>{completedLessons.length} of {LESSONS.length} guides finished.<br/>Go at your own pace.</span></div>
  </aside>;
}
