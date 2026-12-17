import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildShareUrl,parsePresenterLink} from '../src/lib/presenter.js';
import {createStudentCloud} from '../src/lib/studentCloud.js';
const id='11111111-1111-4111-8111-111111111111';
const token='22222222-2222-4222-8222-222222222222';

test('single-school share URLs (no PIN) keep the read-only token in the fragment',()=>{
  const href=buildShareUrl({pin:null,id,token,start:2},'https://example.test/studio/index.html');
  const url=new URL(href);
  assert.equal(url.pathname,'/studio/present.html');assert.equal(url.searchParams.has('pin'),false);assert.equal(url.searchParams.get('id'),id);
  assert.equal(url.searchParams.has('share'),false);assert.equal(new URLSearchParams(url.hash.slice(1)).get('share'),token);
  assert.deepEqual(parsePresenterLink(href),{pin:null,id,token,start:2});
  assert.equal(url.searchParams.has('phone'),false);assert.equal(url.searchParams.has('admission'),false);
});

test('malformed, incomplete, and invalid start links are rejected before connecting',()=>{
  for(const href of ['https://example.test/present.html',`https://example.test/present.html?pin=123&id=${id}`,`https://example.test/present.html?local=${id}&start=-1`])assert.throws(()=>parsePresenterLink(href));
  assert.deepEqual(parsePresenterLink(`https://example.test/present.html?local=${id}`),{local:id,start:0});
});

test('without a PIN, share URLs and shared reads send only ID/token to SSO (single-school servers)',async()=>{
 const href=buildShareUrl({id,token},'https://example.test/index.html');assert.equal(new URL(href).searchParams.has('pin'),false);
 assert.deepEqual(parsePresenterLink(href),{pin:null,id,token,start:0});
 let request;const service=createStudentCloud({fetcher:async(url,options)=>{request={url:String(url),options};return Response.json({data:{document:{schemaVersion:1}}});}});
 await service.readShared(id,token);assert.ok(request.url.endsWith('/api/shared/slidestudio/read'));assert.deepEqual(JSON.parse(request.options.body),{id,token});assert.equal(request.options.headers.apikey,undefined);
});

test('multi-school share URLs carry the school PIN in the query, and shared reads send it to SSO',async()=>{
 const href=buildShareUrl({pin:' 5050 ',id,token,start:1},'https://example.test/index.html');const url=new URL(href);
 assert.equal(url.searchParams.get('pin'),'5050');assert.equal(new URLSearchParams(url.hash.slice(1)).get('share'),token);assert.equal(url.hash.includes('5050'),false);
 assert.deepEqual(parsePresenterLink(href),{pin:'5050',id,token,start:1});
 let request;const service=createStudentCloud({fetcher:async(u,options)=>{request={url:String(u),options};return Response.json({data:{document:{schemaVersion:1}}});}});
 await service.readShared(id,token,'5050');assert.deepEqual(JSON.parse(request.options.body),{id,token,pin:'5050'});
});
