import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createStudentCloud,normalizeConfig,fetchSchoolConfig,restoreStudentSession,rememberStudentSession,CLOUD_SESSION_KEY} from '../src/lib/studentCloud.js';
import {packCloudDocument} from '../src/lib/cloudDocument.js';

const config={url:'https://school.supabase.co',anonKey:'sb_publishable_testkey'};
const identity={admission_number:'STUDENT-A',name:'Test Student',grade_or_class:'Class 4'};
const session={student:identity,admission:'STUDENT-A',phone:'9990000001',expiresAt:Date.now()+100000,config};
const presentation={id:'local',title:'Cloud test',updatedAt:123,slides:[{id:'s1',theme:'minimal',elements:[{id:'t1',type:'text',x:0,y:0,w:400,h:80,content:'<b>Hello</b>'}]}]};

test('cloud requests use verified RPC credentials in POST bodies, not query strings',async()=>{
  const calls=[];
  const api=createStudentCloud({config,fetcher:async(url,options)=>{
    calls.push({url,options});return Response.json(url.endsWith('choice_student_identity')?identity:[]);
  }});
  const signedIn=await api.signIn(' student-a ',' 9990000001 ');
  await api.list(signedIn);
  assert.equal(calls[0].url,'https://school.supabase.co/rest/v1/rpc/choice_student_identity');
  assert.deepEqual(JSON.parse(calls[0].options.body),{p_admission:'student-a',p_phone:'9990000001'});
  assert.equal(JSON.parse(calls[1].options.body).p_phone,'9990000001');
  assert.equal(calls[0].options.headers.apikey,config.anonKey);
  assert.ok(calls.every(c=>!c.url.includes('9990000001')));
});

test('another student saves a new cloud copy instead of overwriting the original owner',async()=>{
  let body;
  const api=createStudentCloud({config,fetcher:async(_url,options)=>{body=JSON.parse(options.body);return Response.json({id:body.p_payload.id,version:1});}});
  const deck={...presentation,cloudLink:{project:config.url,admission:'student-b',id:'other-id',version:7}};
  await api.save(session,deck,packCloudDocument(deck));
  assert.notEqual(body.p_payload.id,'other-id');
  assert.equal(body.p_payload.expected_version,null);
  await api.save(session,{...deck,cloudLink:{project:config.url,admission:'student-a',id:'own-id',version:2}},packCloudDocument(deck));
  assert.equal(body.p_payload.id,'own-id');assert.equal(body.p_payload.expected_version,2);
});

test('expired sessions, conflict responses and missing migrations produce useful errors',async()=>{
  let called=false;
  const api=createStudentCloud({config,fetcher:async()=>{called=true;return Response.json({code:'P0001',message:'cloud_conflict'},{status:400});}});
  await assert.rejects(api.list({...session,expiresAt:0}),{code:'session_expired'});
  assert.equal(called,false);
  await assert.rejects(api.save(session,presentation,{}),{code:'conflict'});
  const denied=createStudentCloud({config,fetcher:async()=>Response.json({code:'42501'},{status:401})});
  await assert.rejects(denied.signIn('student-a','9990000001'),{code:'42501'});
  const missing=createStudentCloud({config,fetcher:async()=>Response.json({code:'PGRST202'},{status:404})});
  await assert.rejects(missing.list(session),{code:'setup_required'});
});

test('sessions are scoped to tab storage and expire; unsafe connection keys are rejected',()=>{
  const entries=new Map();const storage={getItem:key=>entries.get(key),setItem:(key,value)=>entries.set(key,value),removeItem:key=>entries.delete(key)};
  rememberStudentSession(session,storage);assert.equal(restoreStudentSession(storage).admission,'STUDENT-A');
  entries.set(CLOUD_SESSION_KEY,JSON.stringify({...session,expiresAt:0}));assert.equal(restoreStudentSession(storage),null);
  assert.throws(()=>normalizeConfig({...config,url:'http://school.supabase.co'}),/secure/);
  assert.throws(()=>normalizeConfig({...config,anonKey:'sb_secret_serverkey'}),/private server key/);
  const token=`header.${btoa(JSON.stringify({role:'service_role'}))}.signature`;
  assert.throws(()=>normalizeConfig({...config,anonKey:token}),/public anonymous/);
});

test('school PIN lookup supports the documented aliases and request shape',async()=>{
  let sent;
  const result=await fetchSchoolConfig(' 123456 ',async(url,options)=>{
    sent={url,body:JSON.parse(options.body)};
    return Response.json({success:true,name:'Test school',config:{project_url:'https://school.supabase.co/rest/v1',anon_key:config.anonKey}});
  });
  assert.deepEqual(sent.body,{uuid:'',pin:'123456'});
  assert.equal(result.url,config.url);assert.equal(result.name,'Test school');
});

test('cloud documents deduplicate repeated media and strip local cloud ownership metadata',()=>{
  const image='data:image/png;base64,YQ==';
  const original={...presentation,cloudLink:{admission:'student-a'},slides:[{...presentation.slides[0],backgroundImage:image,elements:[{...presentation.slides[0].elements[0],content:'<b>Hello</b><img src=x onerror="alert(1)"><script>alert(1)</script>'},{id:'image',type:'image',x:0,y:0,w:40,h:40,src:image}]}]};
  const packed=packCloudDocument(original);
  assert.equal(packed.assets.length,1);assert.equal(packed.presentation.cloudLink,undefined);
  assert.equal(packed.presentation.slides[0].backgroundImage,'studio-asset:0');
  assert.equal(packed.presentation.slides[0].elements[1].src,'studio-asset:0');
});

test('actual PostgreSQL migration enforces ownership, denies direct reads and rejects stale saves',async()=>{
  const db=new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated;
      create function public.choice_student_identity(p_admission text,p_phone text) returns jsonb language plpgsql security definer set search_path='' as $$
      begin
        if lower(trim(p_admission))='student-a' and p_phone='9990000001' then return '{"admission_number":"STUDENT-A","name":"Test A","grade_or_class":"4"}'::jsonb; end if;
        if lower(trim(p_admission))='student-b' and p_phone='9990000002' then return '{"admission_number":"STUDENT-B","name":"Test B","grade_or_class":"5"}'::jsonb; end if;
        raise exception 'Wrong credentials' using errcode='42501';
      end $$;`);
    await db.exec(await readFile(new URL('../supabase/migrations/20261214_student_cloud.sql',import.meta.url),'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/20261214_presentation_sharing.sql',import.meta.url),'utf8'));
    await db.exec('set role anon');
    const id='11111111-1111-4111-8111-111111111111';
    const action=async(admission,phone,kind,payload={})=>(await db.query('select public.slide_studio_student_action($1,$2,$3,$4::jsonb) as result',[kind,admission,phone,JSON.stringify(payload)])).rows[0].result;
    const saved=await action('student-a','9990000001','save',{id,document:packCloudDocument(presentation)});
    assert.equal(saved.version,1);
    assert.equal((await action('student-a','9990000001','list')).length,1);
    assert.deepEqual(await action('student-b','9990000002','list'),[]);
    await assert.rejects(action('student-b','9990000002','load',{id}),{code:'P0002'});
    await assert.rejects(action('student-a','wrong','list'),{code:'42501'});
    await assert.rejects(db.query('select * from public.slide_studio_presentations'),{code:'42501'});
    await assert.rejects(action('student-a','9990000001','save',{id,document:packCloudDocument(presentation)}),/cloud_conflict/);
    const next=await action('student-a','9990000001','save',{id,expected_version:1,document:packCloudDocument(presentation)});
    assert.equal(next.version,2);
    await assert.rejects(action('student-a','9990000001','save',{id,expected_version:1,document:packCloudDocument(presentation)}),/cloud_conflict/);
    const loaded=await action('student-a','9990000001','load',{id});
    assert.equal(loaded.document.presentation.title,presentation.title);
    await assert.rejects(action('student-b','9990000002','save',{id,expected_version:2,document:packCloudDocument(presentation)}),/cloud_conflict/);
    assert.equal((await action('student-a','9990000001','load',{id})).version,2);
    const share=async(admission,phone,kind)=>(await db.query('select public.slide_studio_share_action($1,$2,$3,$4::uuid) as result',[kind,admission,phone,id])).rows[0].result;
    const readShared=async(token)=>(await db.query('select public.slide_studio_read_shared($1::uuid,$2::uuid) as result',[id,token])).rows[0].result;
    const privateDocument=packCloudDocument({...presentation,slides:[{...presentation.slides[0],notes:'Private teacher reminder'}]});
    await action('student-a','9990000001','save',{id,expected_version:2,document:privateDocument});
    await assert.rejects(readShared(null),{code:'P0002'});
    await assert.rejects(share('student-b','9990000002','share'),{code:'P0002'});
    const shared=await share('student-a','9990000001','share');
    assert.ok(shared.share_token);
    assert.equal((await readShared(shared.share_token)).document.presentation.slides[0].notes,undefined);
    assert.equal((await action('student-a','9990000001','load',{id})).document.presentation.slides[0].notes,'Private teacher reminder');
    await assert.rejects(readShared('22222222-2222-4222-8222-222222222222'),{code:'P0002'});
    await share('student-a','9990000001','unshare');
    await assert.rejects(readShared(shared.share_token),{code:'P0002'});
    const regenerated=await share('student-a','9990000001','share');
    assert.notEqual(regenerated.share_token,shared.share_token);
  } finally {await db.close();}
});
