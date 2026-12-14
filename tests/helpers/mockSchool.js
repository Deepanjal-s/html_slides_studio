import {SCHOOL_CLOUD} from '../../src/lib/cloudConfig.js';

export function mockSchool(){
  const documents=new Map();
  const flags={offline:false,missing:false,sharedResponseGate:null};
  let requests=0;
  const install=async page=>{
    await page.route('https://expressjs-api-intranet-nameserver.onrender.com/api/config/get',async route=>{
      const body=route.request().postDataJSON();
      if(body.pin!=='synthetic-pin')return route.fulfill({status:400,json:{success:false}});
      return route.fulfill({json:{success:true,name:'Test school',config:{url:SCHOOL_CLOUD.url,anonKey:'sb_publishable_testkey'}}});
    });
    await page.route('**/rest/v1/rpc/**',async route=>{
      requests++;
      if(flags.offline)return route.abort('failed');
      const body=route.request().postDataJSON();
      if(route.request().url().endsWith('slide_studio_read_shared')){
        if(flags.sharedResponseGate)await flags.sharedResponseGate;
        const saved=[...documents.values()].find(d=>d.id===body.p_id&&d.share_token&&d.share_token===body.p_share_token);
        if(!saved)return route.fulfill({status:404,json:{code:'P0002'}});
        const result=structuredClone(saved);
        for(const slide of result.document.presentation.slides)delete slide.notes;
        return route.fulfill({json:{id:result.id,document:result.document,version:result.version,updated_at:result.updated_at}});
      }
      const admission=body.p_admission?.toLowerCase();
      const valid=admission==='student-a'&&body.p_phone==='9990000001'||admission==='student-b'&&body.p_phone==='9990000002';
      if(!valid)return route.fulfill({status:403,json:{code:'42501',message:'Wrong credentials'}});
      if(route.request().url().endsWith('choice_student_identity'))return route.fulfill({json:{admission_number:admission.toUpperCase(),name:admission==='student-a'?'Test A':'Test B',grade_or_class:'Class 4'}});
      if(flags.missing)return route.fulfill({status:404,json:{code:'PGRST202',message:'Missing function'}});
      if(route.request().url().endsWith('slide_studio_share_action')){
        const saved=documents.get(`${admission}:${body.p_id}`);
        if(!saved)return route.fulfill({status:404,json:{code:'P0002'}});
        saved.share_token=body.p_action==='share'?(saved.share_token || crypto.randomUUID()):null;
        return route.fulfill({json:{id:saved.id,share_token:saved.share_token,version:saved.version}});
      }
      const payload=body.p_payload;
      if(body.p_action==='list')return route.fulfill({json:[...documents.values()].filter(d=>d.owner===admission).map(d=>({id:d.id,title:d.document.presentation.title,slide_count:d.document.presentation.slides.length,version:d.version,updated_at:d.updated_at}))});
      const key=`${admission}:${payload.id}`;
      if(body.p_action==='load')return documents.has(key)?route.fulfill({json:documents.get(key)}):route.fulfill({status:404,json:{code:'P0002'}});
      if(body.p_action==='save'){
        const existing=documents.get(key);
        if(existing&&payload.expected_version!==existing.version || !existing&&payload.expected_version!=null)return route.fulfill({status:400,json:{code:'P0001',message:'cloud_conflict'}});
        const saved={id:payload.id,owner:admission,document:payload.document,version:(existing?.version||0)+1,updated_at:new Date().toISOString(),share_token:existing?.share_token || null};
        documents.set(key,saved);
        return route.fulfill({json:{id:saved.id,version:saved.version,updated_at:saved.updated_at}});
      }
      return route.fulfill({status:400,json:{code:'22023'}});
    });
  };
  return {documents,flags,install,get requestCount(){return requests;}};
}
