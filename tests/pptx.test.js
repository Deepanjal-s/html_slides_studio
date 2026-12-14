import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {DOMParser as XmlParser} from '@xmldom/xmldom';
import JSZip from 'jszip';
import {importPptx, createPptx} from '../src/lib/pptx.js';

const window = new Window();
globalThis.DOMParser = class {
  parseFromString(text, type) {
    return type === 'text/html' ? new window.DOMParser().parseFromString(text, type) : new XmlParser().parseFromString(text, type);
  }
};
const sample = process.env.PPTX_SAMPLE;

const deck = {title:'Editable test & export',slides:[
  {id:'one',theme:'minimal',customBg:'#ffffff',notes:'Speaker notes survive export',elements:[
    {id:'text',type:'text',x:50,y:60,w:500,h:90,fontSize:32,color:'#123456',content:'<div><b>Hello &amp; goodbye</b></div><div><span style="color:#ff0000;font-size:20px">Second line</span></div>',hyperlink:{slideId:'two'}},
    {id:'shape',type:'shape',shapeType:'triangle',x:60,y:200,w:100,h:80,fillColor:'#22aa66',rotation:30},
    {id:'image',type:'image',x:200,y:200,w:20,h:20,src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='},
  ]},
  {id:'two',theme:'minimal',elements:[]},
]};

test('exports a genuine PPTX and imports editable content, styling, notes and slide links',async()=>{
  const {blob,warnings} = await createPptx(deck);
  assert.deepEqual(warnings,[]);
  const bytes = await blob.arrayBuffer();
  const zip = await JSZip.loadAsync(bytes);
  assert.ok(zip.file('[Content_Types].xml'));
  const xml = await zip.file('ppt/slides/slide1.xml').async('string');
  assert.match(xml, /Hello &amp; goodbye/);
  assert.match(xml, /FF0000|ff0000/);
  assert.match(xml, /hlinkClick/);
  const {presentation} = await importPptx(bytes,'Test.pptx');
  assert.equal(presentation.title,'Test');
  assert.equal(presentation.slides.length,2);
  const [slide] = presentation.slides;
  assert.equal(slide.notes,'Speaker notes survive export');
  const text = slide.elements.find(e=>e.type === 'text');
  assert.match(text.content,/Hello &amp; goodbye/);
  assert.match(text.content,/Second line/);
  assert.match(text.content,/font-weight:700/);
  assert.match(text.content,/#ff0000/);
  assert.equal(text.hyperlink.slideId,presentation.slides[1].id);
  assert.ok(slide.elements.some(e=>e.type==='image' && e.src.startsWith('data:image/png')));
  assert.ok(slide.elements.some(e=>e.type==='shape' && e.shapeType==='triangle' && e.rotation===30));
});

test('invalid and incomplete archives fail with useful errors',async()=>{
  await assert.rejects(importPptx(new TextEncoder().encode('not a pptx')),/not a valid PPTX/);
  const empty = await new JSZip().generateAsync({type:'uint8array'});
  await assert.rejects(importPptx(empty),/missing ppt\/presentation.xml/);
});

test('unsupported export features are reported', async()=>{
  const {warnings} = await createPptx({title:'Warnings',slides:[{id:'a',theme:'waveforms',transition:'fade',elements:[{id:'media',type:'video',x:0,y:0,w:100,h:100,animation:'fade'}]}]});
  assert.ok(warnings.some(w=>w.includes('video')));
  assert.ok(warnings.some(w=>w.includes('Animations')));
  assert.ok(warnings.some(w=>w.includes('Transitions')));
  assert.ok(warnings.some(w=>w.includes('theme')));
});

test('sample game imports all 27 slides, inherited backgrounds, placeholders and game links, then round trips', {skip:!sample},async()=>{
  const {presentation,warnings} = await importPptx(await readFile(sample),'Game.pptx');
  assert.equal(presentation.slides.length,27);
  assert.equal(presentation.pptxBounds.w,720);
  assert.equal(presentation.pptxBounds.h,540);
  assert.ok(presentation.slides[0].backgroundImage?.startsWith('data:image/jpeg'));
  assert.ok(presentation.slides[0].elements.length > 0,'layout graphics must be included');
  const question = presentation.slides[2];
  assert.ok(question.elements.some(e=>e.content?.includes('Which word')),'inherited title placeholder');
  assert.ok(question.elements.some(e=>e.hyperlink?.slideId),'correct answer navigation');
  assert.ok(question.elements.some(e=>e.hyperlink?.action==='next'),'incorrect answer navigation');
  assert.ok(presentation.slides.some(s=>s.elements.some(e=>e.type==='image')));
  assert.ok(warnings.some(w=>w.includes('fonts')));
  assert.equal(warnings.some(w=>w.includes('shapes')),false);
  const {blob} = await createPptx(presentation);
  const {presentation:again} = await importPptx(await blob.arrayBuffer(),'Roundtrip.pptx');
  assert.equal(again.slides.length,27);
  assert.equal(again.pptxBounds.w,720);
  assert.ok(again.slides[2].elements.some(e=>e.content?.includes('gobbled')));
  assert.ok(again.slides[2].elements.some(e=>e.hyperlink?.slideId));
});
