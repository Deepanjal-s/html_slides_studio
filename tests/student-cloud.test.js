import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStudentCloud} from '../src/lib/studentCloud.js';
import {packCloudDocument,cloudLinkFor} from '../src/lib/cloudDocument.js';
const session={student:{name:'Synthetic A'},accountKey:'account-a',csrfToken:'csrf',expiresAt:Date.now()+100000,server:'https://sso.technikh.com'};
const presentation={id:'local',title:'Cloud test',updatedAt:123,slides:[{id:'s1',theme:'minimal',elements:[{id:'t1',type:'text',x:0,y:0,w:400,h:80,content:'<b>Hello</b>'}]}]};
test('SSO cloud sends admission/phone only at login, uses cookies and CSRF thereafter',async()=>{
 const calls=[];const api=createStudentCloud({fetcher:async(url,options)=>{calls.push({url:String(url),options});return Response.json(String(url).endsWith('/login')?session:{data:[]});}});
 const signed=await api.signIn('00123','+12025550123');await api.list(signed);
 assert.deepEqual(JSON.parse(calls[0].options.body),{method:'class_pin',admission:'00123',phone:'+12025550123'});
 assert.deepEqual(JSON.parse(calls[1].options.body),{action:'list',payload:{}});
 assert.equal(calls[1].options.credentials,'include');assert.equal(calls[1].options.headers['X-CSRF-Token'],'csrf');
 assert.equal(calls[1].options.headers.apikey,undefined);assert.ok(calls.every(c=>!c.url.includes('00123')));
});
test('cloud associations use opaque accounts and legacy/another account links save a new copy',async()=>{
 let body;const api=createStudentCloud({fetcher:async(url,options)=>{if(String(url).endsWith('/session'))return Response.json(session);body=JSON.parse(options.body);return Response.json({data:{id:body.payload.id,version:1}});}});
 const deck={...presentation,cloudLink:{server:session.server,accountKey:'other',id:'other-id',version:7}};
 await api.save(session,deck,packCloudDocument(deck));assert.notEqual(body.payload.id,'other-id');assert.equal(body.payload.expected_version,null);
 await api.save(session,{...deck,cloudLink:{server:session.server,accountKey:session.accountKey,id:'own-id',version:2}},packCloudDocument(deck));assert.equal(body.payload.id,'own-id');assert.equal(body.payload.expected_version,2);
 assert.deepEqual(cloudLinkFor(session,{id:'id',version:1}),{server:session.server,accountKey:session.accountKey,id:'id',version:1});
});
test('API conflict and sign-in errors retain their actionable codes',async()=>{
 const api=createStudentCloud({fetcher:async(url)=>String(url).endsWith('/session')?Response.json(session):Response.json({error:{code:'VERSION_CONFLICT',message:'Newer copy'}},{status:409})});
 await assert.rejects(api.save(session,presentation,{}),{code:'VERSION_CONFLICT',status:409});
});
test('cloud documents deduplicate repeated media and strip local cloud ownership metadata',()=>{
  const image='data:image/png;base64,YQ==';
  const original={...presentation,cloudLink:{admission:'student-a'},slides:[{...presentation.slides[0],backgroundImage:image,elements:[{...presentation.slides[0].elements[0],content:'<b>Hello</b><img src=x onerror="alert(1)"><script>alert(1)</script>'},{id:'image',type:'image',x:0,y:0,w:40,h:40,src:image}]}]};
  const packed=packCloudDocument(original);
  assert.equal(packed.assets.length,1);assert.equal(packed.presentation.cloudLink,undefined);
  assert.equal(packed.presentation.slides[0].backgroundImage,'studio-asset:0');
  assert.equal(packed.presentation.slides[0].elements[1].src,'studio-asset:0');
});

test('broken optional SSO configuration returns a recoverable error without crashing guest startup',async()=>{
 const api=createStudentCloud({baseUrl:'invalid'});await assert.rejects(api.restore(),/keep creating/);
});
test('the school PIN goes to login and share exactly like HTML Studio sends it, and never in later calls',async()=>{
 const calls=[];const api=createStudentCloud({fetcher:async(url,options)=>{calls.push({url:String(url),body:options.body?JSON.parse(options.body):null});const u=String(url);return Response.json(u.endsWith('/login')?session:u.endsWith('/action')?{data:[]}:{data:{id:'p',share_token:'t'}});}});
 const signed=await api.signIn('00123','+12025550123','5050');await api.list(signed);await api.share(signed,'p','5050');await api.unshare(signed,'p');
 assert.deepEqual(calls[0].body,{method:'class_pin',admission:'00123',phone:'+12025550123',pin:'5050'});
 assert.deepEqual(calls[1].body,{action:'list',payload:{}});
 assert.deepEqual(calls[2].body,{action:'share',id:'p',pin:'5050'});assert.deepEqual(calls[3].body,{action:'unshare',id:'p'});
});
