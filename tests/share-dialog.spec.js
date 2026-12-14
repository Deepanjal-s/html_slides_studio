import {test,expect} from '@playwright/test';
import jsQR from 'jsqr';
import {mockSchool} from './helpers/mockSchool.js';

async function create(page){
  await page.goto('/');await page.getByRole('button',{name:'New Presentation',exact:false}).click();
  await page.getByLabel('Presentation name').fill('Share this current story');
  await page.locator('.canvas-normal [contenteditable="true"]').first().fill('My latest idea, ready to share');
}
async function credentials(page){
  await page.getByLabel('Admission number',{exact:true}).fill('STUDENT-A');
  await page.getByLabel('Registered phone number',{exact:true}).fill('9990000001');
  await page.getByRole('button',{name:'Sign in to my cloud'}).click();
}

test('one click Share saves the current presentation and shows a scannable QR and clipboard button',async({page})=>{
  const school=mockSchool();await school.install(page);await create(page);
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await page.locator('.cloud-entry').first().click();
  await page.getByText('School connection (for teachers)',{exact:true}).click();
  await page.getByLabel('School connection PIN',{exact:true}).fill('synthetic-pin');
  await page.getByRole('button',{name:'Connect',exact:true}).click();
  await expect(page.locator('.cloud-notice')).toContainText('Connected');
  await credentials(page);await expect(page.getByText('Hello, Test A!',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Close student cloud'}).click();
  await page.getByRole('button',{name:'Share',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Share your presentation',exact:true})).toBeVisible();
  const qr=page.getByRole('img',{name:'QR code for Share this current story'});
  await expect(qr).toBeVisible();
  await expect(page.getByRole('heading',{name:'Saved in your cloud',exact:true})).toHaveCount(0);
  expect(school.documents.size).toBe(1);
  const saved=[...school.documents.values()][0];
  expect(saved.document.presentation.slides[0].elements[0].content).toContain('My latest idea, ready to share');
  const url=await page.getByLabel('Presentation share URL',{exact:true}).inputValue();
  const pixels=await qr.evaluate(img=>{
    const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
    const context=canvas.getContext('2d');context.drawImage(img,0,0);
    return {data:Array.from(context.getImageData(0,0,canvas.width,canvas.height).data),width:canvas.width,height:canvas.height};
  });
  const decoded=jsQR(new Uint8ClampedArray(pixels.data),pixels.width,pixels.height);
  expect(decoded?.data).toBe(url);
  await page.getByRole('button',{name:'Copy link',exact:true}).click();
  await expect(page.getByRole('button',{name:'Copied!',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(url);
  await page.screenshot({path:'/tmp/slide-studio-share-qr.png'});
});

test('Share continues after sign-in and a missing PIN, without a separate cloud-save step',async({page})=>{
  const school=mockSchool();await school.install(page);await create(page);
  await page.getByRole('button',{name:'Share',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Share your presentation',exact:true})).toBeVisible();
  await credentials(page);
  await page.getByLabel('School connection PIN',{exact:true}).fill('synthetic-pin');
  await page.getByRole('button',{name:'Create share link',exact:true}).click();
  await expect(page.getByRole('img',{name:'QR code for Share this current story'})).toBeVisible();
  expect(school.documents.size).toBe(1);
});

test('one-click Share preserves conflict protection and can share a separate copy',async({page})=>{
  const school=mockSchool();await school.install(page);await create(page);
  await page.getByRole('button',{name:'Share',exact:true}).click();await credentials(page);
  await page.getByLabel('School connection PIN',{exact:true}).fill('synthetic-pin');
  await page.getByRole('button',{name:'Create share link',exact:true}).click();
  await expect(page.getByRole('img',{name:'QR code for Share this current story'})).toBeVisible();
  await page.getByRole('button',{name:'Close student cloud'}).click();
  const previous=[...school.documents.values()][0];previous.version++;
  await page.getByRole('button',{name:'Share',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('newer cloud copy');
  await page.getByRole('button',{name:'Share as a new cloud copy',exact:true}).click();
  await expect(page.getByRole('img',{name:'QR code for Share this current story'})).toBeVisible();
  expect(school.documents.size).toBe(2);
});
