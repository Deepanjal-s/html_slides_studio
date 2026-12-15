export function mockSchool(){
  const documents=new Map(),sessions=new Map();const flags={offline:false,missing:false,sharedResponseGate:null};let requests=0;
  const install=async page=>{
    await page.route('https://sso.technikh.com/api/**',async route=>{
      requests++;if(flags.offline)return route.abort('failed');
      const req=route.request(),path=new URL(req.url()).pathname,body=req.postData()?req.postDataJSON():{};
      const failure=(status,code,message)=>route.fulfill({status,json:{error:{code,message}}});
      const send=data=>route.fulfill({json:data});
      const token=req.headers().cookie?.match(/mock-sso=([^;]+)/)?.[1],student=sessions.get(token);
      if(path==='/api/auth/login'){
        const admission=body.admission?.toLowerCase();
        if(!(admission==='student-a'&&body.phone==='9990000001'||admission==='student-b'&&body.phone==='9990000002'))return failure(401,'STUDENT_REJECTED','Unable to verify these details. Check your admission number and registered phone number, or contact the school.');
        const next={student:{name:admission==='student-a'?'Test A':'Test B'},accountKey:admission,csrfToken:crypto.randomUUID(),expiresAt:Date.now()+28800000};
        const id=crypto.randomUUID();sessions.set(id,next);
        return route.fulfill({headers:{'Set-Cookie':`mock-sso=${id}; Path=/; Secure; HttpOnly; SameSite=None`},json:next});
      }
      if(path==='/api/shared/slidestudio/read'){
        if(flags.sharedResponseGate)await flags.sharedResponseGate;
        const saved=[...documents.values()].find(d=>d.id===body.id&&d.share_token&&d.share_token===body.token);
        if(!saved)return failure(404,'NOT_FOUND','This shared presentation is unavailable.');
        const result=structuredClone(saved);for(const slide of result.document.presentation.slides)delete slide.notes;return send({data:result});
      }
      if(!student)return failure(401,'SIGN_IN_REQUIRED','Sign in to your student account.');
      if(path==='/api/auth/session')return send(student);
      if(path==='/api/auth/logout'){sessions.delete(token);return route.fulfill({status:204});}
      if(req.headers()['x-csrf-token']!==student.csrfToken)return failure(403,'CSRF_REQUIRED','Restore your session.');
      if(flags.missing)return failure(503,'APP_NOT_CONFIGURED','Your school cloud needs a setup step.');
      const owner=student.accountKey;
      if(path==='/api/apps/slidestudio/share'){
        const saved=documents.get(`${owner}:${body.id}`);if(!saved)return failure(404,'NOT_FOUND','Presentation unavailable.');
        saved.share_token=body.action==='share'?(saved.share_token||crypto.randomUUID()):null;return send({data:{id:saved.id,share_token:saved.share_token,version:saved.version}});
      }
      const payload=body.payload||{};
      if(body.action==='list')return send({data:[...documents.values()].filter(d=>d.owner===owner).map(d=>({id:d.id,title:d.document.presentation.title,slide_count:d.document.presentation.slides.length,version:d.version,updated_at:d.updated_at}))});
      const key=`${owner}:${payload.id}`;
      if(body.action==='load')return documents.has(key)?send({data:documents.get(key)}):failure(404,'NOT_FOUND','Presentation unavailable.');
      if(body.action==='save'){
        const existing=documents.get(key);if(existing&&payload.expected_version!==existing.version||!existing&&payload.expected_version!=null)return failure(409,'VERSION_CONFLICT','There is a newer cloud copy. Open it or save a new copy.');
        const saved={id:payload.id,owner,document:payload.document,version:(existing?.version||0)+1,updated_at:new Date().toISOString(),share_token:existing?.share_token||null};documents.set(key,saved);return send({data:{id:saved.id,version:saved.version,updated_at:saved.updated_at}});
      }
      return failure(400,'INVALID_ACTION','Invalid action.');
    });
  };
  return {documents,flags,install,get requestCount(){return requests;}};
}
