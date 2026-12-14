import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildShareUrl,parsePresenterLink} from '../src/lib/presenter.js';
import {createStudentCloud,fetchSchoolConfig} from '../src/lib/studentCloud.js';
const id='11111111-1111-4111-8111-111111111111';
const token='22222222-2222-4222-8222-222222222222';

test('share URLs encode the school PIN and row UUID and retain the token in the fragment',()=>{
  const href=buildShareUrl({pin:'class 4&5',id,token,start:2},'https://example.test/studio/index.html');
  const url=new URL(href);
  assert.equal(url.pathname,'/studio/present.html');assert.equal(url.searchParams.get('pin'),'class 4&5');assert.equal(url.searchParams.get('id'),id);
  assert.equal(url.searchParams.has('share'),false);assert.equal(new URLSearchParams(url.hash.slice(1)).get('share'),token);
  assert.deepEqual(parsePresenterLink(href),{pin:'class 4&5',id,token,start:2});
  assert.equal(url.searchParams.has('phone'),false);assert.equal(url.searchParams.has('admission'),false);
});

test('malformed, incomplete, and invalid start links are rejected before connecting',()=>{
  for(const href of ['https://example.test/present.html',`https://example.test/present.html?pin=123&id=${id}`,`https://example.test/present.html?local=${id}&start=-1`])assert.throws(()=>parsePresenterLink(href));
  assert.deepEqual(parsePresenterLink(`https://example.test/present.html?local=${id}`),{local:id,start:0});
});

test('shared reads need only ID/token and publishable keys are not sent as bearer JWTs',async()=>{
  let request;
  const service=createStudentCloud({config:{url:'https://school.supabase.co',anonKey:'sb_publishable_example'},fetcher:async(url,options)=>{request={url,options};return Response.json({document:{schemaVersion:1}});}});
  await service.readShared(id,token);
  assert.ok(request.url.endsWith('/rpc/slide_studio_read_shared'));
  assert.deepEqual(JSON.parse(request.options.body),{p_id:id,p_share_token:token});
  assert.equal(request.options.headers.Authorization,undefined);
  assert.equal(request.options.headers.apikey,'sb_publishable_example');
});

test('shared viewer configuration lookups do not change this browser’s school settings',async()=>{
  let writes=0;
  const previous=globalThis.localStorage;
  globalThis.localStorage={setItem:()=>writes++};
  try{
    const config=await fetchSchoolConfig('synthetic-pin',async()=>Response.json({success:true,config:{url:'https://school.supabase.co',anonKey:'sb_publishable_example'}}),{persist:false});
    assert.equal(config.url,'https://school.supabase.co');assert.equal(writes,0);
  }finally{globalThis.localStorage=previous;}
});
