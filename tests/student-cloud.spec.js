import {test,expect} from '@playwright/test';

import {mockSchool} from './helpers/mockSchool.js';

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
  expect(school.requestCount).toBeGreaterThanOrEqual(1);
  await openCloud(page);
  await page.getByRole('button',{name:'Keep creating on this device'}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(school.requestCount).toBeGreaterThanOrEqual(1);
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
  await expect(other.getByText('Open a presentation, then choose Save to cloud.',{exact:false})).toBeVisible();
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
  await expect(page.getByRole('alert')).toContainText('Unable to verify');
  await page.getByLabel('Registered phone number',{exact:true}).fill('1111111111');
  await page.getByRole('button',{name:'Sign in to my cloud'}).click();
  await expect(page.getByRole('alert')).toContainText('Unable to verify');
  await signIn(page);
  school.flags.offline=true;
  await page.getByRole('button',{name:'Save to cloud',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('internet connection');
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
