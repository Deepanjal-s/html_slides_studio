import {test} from 'node:test';
import assert from 'node:assert/strict';
import {describeSlideLink,makeSlideLink,newLinkedButton,resolveSlideLink,slideLinkLabel} from '../src/lib/slideLinks.js';
const slides=[{id:'question',elements:[{type:'text',content:'7 + 5 = ?'}]},{id:'wrong',elements:[{type:'text',content:'<b>Oh no!</b>'}]},{id:'correct',elements:[{type:'text',content:'Correct!'}]}];

test('specific slide destinations remain stable after reorder and missing destinations are explained',()=>{
  const link=makeSlideLink('slide',{slideId:'correct'},slides);
  assert.equal(resolveSlideLink(link,slides,0),2);
  assert.equal(resolveSlideLink(link,[slides[2],slides[0],slides[1]],0),0);
  assert.match(describeSlideLink(link,slides,0),/Slide 3 — Correct!/);
  assert.match(describeSlideLink(link,slides.slice(0,2),0),/Missing destination/);
  assert.throws(()=>makeSlideLink('slide',{slideId:'deleted'},slides),/Choose a destination/);
});

test('navigation actions respect slide boundaries and no link removes the action',()=>{
  assert.equal(resolveSlideLink({action:'next'},slides,0),1);
  assert.equal(resolveSlideLink({action:'previous'},slides,0),-1);
  assert.equal(resolveSlideLink({action:'first'},slides,2),0);
  assert.equal(resolveSlideLink({action:'last'},slides,0),2);
  assert.equal(makeSlideLink('none',{},slides),undefined);
  assert.equal(describeSlideLink(undefined,slides,0),'No link yet');
});

test('linked button labels are escaped and only safe external protocols are allowed',()=>{
  const button=newLinkedButton('<Answer & go>',{slideId:'correct'},{x:120,y:0,w:720,h:540});
  assert.equal(button.content,'&lt;Answer &amp; go&gt;');assert.equal(button.role,'button');assert.equal(button.fillColor,'#7654b6');
  assert.deepEqual(button.hyperlink,{slideId:'correct'});
  assert.ok(button.x>=120&&button.x+button.w<=840);
  assert.throws(()=>newLinkedButton(' ',{action:'next'}),/label/);
  assert.throws(()=>newLinkedButton('Go',undefined),/where/);
  assert.throws(()=>makeSlideLink('url',{url:'javascript:alert(1)'},slides),/https/);
  assert.deepEqual(makeSlideLink('url',{url:'https://example.com'},slides),{url:'https://example.com'});
  assert.equal(slideLinkLabel(slides[1],1),'Slide 2 — Oh no!');
});
