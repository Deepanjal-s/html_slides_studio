import {test,expect} from '@playwright/test';

function mockSchool() {
  const documents=new Map();
  const flags={offline:false,missing:false};
  let requests=0;
  const install=async page=>page.route('**/rest/v1/rpc/**',async route=>{
    requests++;
    if(flags.offline)return route.abort('failed');
    const body=route.request().postDataJSON();
    const admission=body.p_admission?.toLowerCase();
    const valid=admission==='student-a'&&body.p_phone==='9990000001'||admission==='student-b'&&body.p_phone==='9990000002';
    if(!valid)return route.fulfill({status:403,json:{code:'42501',message:'Wrong credentials'}});
    if(route.request().url().endsWith('choice_student_identity'))return route.fulfill({json:{admission_number:admission.toUpperCase(),name:admission==='student-a'?'Test A':'Test B',grade_or_class:'Class 4'}});
    if(flags.missing)return route.fulfill({status:404,json:{code:'PGRST202',message:'Missing function'}});
    const payload=body.p_payload;
    if(body.p_action==='list')return route.fulfill({json:[...documents.values()].filter(d=>d.owner===admission).map(d=>({id:d.id,title:d.document.presentation.title,slide_count:d.document.presentation.slides.length,version:d.version,updated_at:d.updated_at}))});
    const key=`${admission}:${payload.id}`;
    if(body.p_action==='load')return documents.has(key)?route.fulfill({json:documents.get(key)}):route.fulfill({status:404,json:{code:'P0002'}});
    if(body.p_action==='save'){
      const existing=documents.get(key);
      if(existing&&payload.expected_version!==existing.version || !existing&&payload.expected_version!=null)return route.fulfill({status:400,json:{code:'P0001',message:'cloud_conflict'}});
      const saved={id:payload.id,owner:admission,document:payload.document,version:(existing?.version||0)+1,updated_at:new Date().toISOString()};
      documents.set(key,saved);
      return route.fulfill({json:{id:saved.id,version:saved.version,updated_at:saved.updated_at}});
    }
    return route.fulfill({status:400,json:{code:'22023'}});
  });
  return {documents,flags,install,get requestCount(){return requests;}};
}
async function openCloud(page){await page.locator('.cloud-entry').first().click();await expect(page.getByRole('dialog')).toBeVisible();}
async function signIn(page,student='a'){
  await page.getByLabel('Admission number',{exact:true}).fill(`STUDENT-${student.toUpperCase()}`);
  await page.getByLabel('Registered phone number',{exact:true}).fill(student==='a'?'9990000001':'9990000002');
  await page.getByRole('button',{name:'Sign in to my cloud'}).click();
  await expect(page.getByText(student==='a'?'Hello, Test A!':'Hello, Test B!',{exact:true})).toBeVisible();
}

test('guest creation stays local and sign-in can be dismissed',async({page})=>{
  const school=mockSchool();await school.install(page);await page.goto('/');
  await page.getByRole('button',{name:'New Presentation',exact:false}).click();
  await expect(page.locator('.canvas-normal .slide')).toBeVisible();
  expect(school.requestCount).toBe(0);
  await openCloud(page);
  await page.getByRole('button',{name:'Keep creating on this device'}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(school.requestCount).toBe(0);
});

test('student saves on one device, loads on another, and signs out without losing local work',async({page,browser})=>{
  const school=mockSchool();await school.install(page);await page.goto('/');
  await page.getByRole('button',{name:'New Presentation',exact:false}).click();
  await page.getByLabel('Presentation name').fill('My cloud story');
  await page.locator('.canvas-normal [contenteditable="true"]').first().fill('Hello from my first device');
  await openCloud(page);await signIn(page);
  await page.getByRole('button',{name:'Save to cloud',exact:true}).click();
  await expect(page.locator('.cloud-notice')).toContainText('is saved in your cloud');
  expect(school.documents.size).toBe(1);
  const localStorageText=await page.evaluate(()=>JSON.stringify(localStorage));
  expect(localStorageText).not.toContain('9990000001');
  await page.screenshot({path:'/tmp/slide-studio-cloud.png'});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  const other=await context.newPage();await school.install(other);await other.goto('/');
  await openCloud(other);await signIn(other);
  await other.getByRole('button',{name:'Open cloud presentation My cloud story'}).click();
  await expect(other.getByLabel('Presentation name')).toHaveValue('My cloud story');
  await expect(other.locator('.canvas-normal .slide')).toContainText('Hello from my first device');
  await openCloud(other);await other.getByRole('button',{name:'Sign out',exact:true}).click();
  await signIn(other,'b');
  await expect(other.getByText('Your first cloud creation goes here.',{exact:false})).toBeVisible();
  await expect(other.getByRole('button',{name:'Open cloud presentation My cloud story'})).toHaveCount(0);
  await other.getByRole('button',{name:'Sign out',exact:true}).click();
  await other.getByRole('button',{name:'Keep creating on this device'}).click();
  await expect(other.locator('.canvas-normal .slide')).toContainText('Hello from my first device');
  await context.close();
});

test('wrong credentials, offline saves, conflicts and absent migrations give recoverable feedback',async({page})=>{
  const school=mockSchool();await school.install(page);await page.goto('/');
  await page.getByRole('button',{name:'New Presentation',exact:false}).click();await openCloud(page);
  await page.getByLabel('Admission number',{exact:true}).fill('STUDENT-A');
  await page.getByLabel('Registered phone number',{exact:true}).fill('wrong');
  await page.getByRole('button',{name:'Sign in to my cloud'}).click();
  await expect(page.getByRole('alert')).toContainText('Enter your admission number');
  await page.getByLabel('Registered phone number',{exact:true}).fill('1111111111');
  await page.getByRole('button',{name:'Sign in to my cloud'}).click();
  await expect(page.getByRole('alert')).toContainText('did not match');
  await signIn(page);
  school.flags.offline=true;
  await page.getByRole('button',{name:'Save to cloud',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Check your internet');
  school.flags.offline=false;
  await page.getByRole('button',{name:'Save to cloud',exact:true}).click();
  await expect(page.locator('.cloud-notice')).toContainText('is saved in your cloud');
  const saved=[...school.documents.values()][0];saved.version++;
  await page.getByRole('button',{name:'Save to cloud',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('newer cloud copy');
  await page.getByRole('button',{name:'Save as a new cloud copy'}).click();
  await expect(page.locator('.cloud-notice')).toContainText('is saved in your cloud');
  expect(school.documents.size).toBe(2);
  school.flags.missing=true;
  await page.getByRole('button',{name:'Refresh',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('setup step');
  await page.getByRole('button',{name:'Close student cloud'}).click();
  await expect(page.locator('.canvas-normal .slide')).toBeVisible();
});

test('cloud-loaded text is sanitized in the real browser before rendering',async({page})=>{
  await page.goto('/');
  const result=await page.evaluate(async()=>{
    const {packCloudDocument,unpackCloudDocument}=await import('/src/lib/cloudDocument.js');
    const deck={title:'Test',slides:[{id:'s',elements:[{id:'t',type:'text',x:0,y:0,w:100,h:50,content:'<b>Safe</b><img src=x onerror="window.cloudXss=true"><script>window.cloudXss=true</script>'}]}]};
    const restored=await unpackCloudDocument(packCloudDocument(deck));
    return {html:restored.slides[0].elements[0].content,executed:!!window.cloudXss};
  });
  expect(result.html).toBe('<b>Safe</b>');expect(result.executed).toBe(false);
});
