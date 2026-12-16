import {test,expect} from '@playwright/test';
import {mockSchool,MOCK_PIN,OTHER_SCHOOL_PIN} from './helpers/mockSchool.js';

async function newPresentation(page){
  await page.goto('/');await page.getByRole('button',{name:'New Presentation',exact:false}).click();
}
async function saveCloud(page){
  await page.locator('.cloud-entry').first().click();
  await page.getByLabel('School PIN',{exact:true}).fill(MOCK_PIN);
  await page.getByLabel('Admission number',{exact:true}).fill('STUDENT-A');
  await page.getByLabel('Registered phone number',{exact:true}).fill('9990000001');
  await page.getByRole('button',{name:'Sign in to my cloud'}).click();
  await page.getByRole('button',{name:'Save to cloud',exact:true}).click();
  await expect(page.locator('.cloud-notice')).toContainText('is saved in your cloud');
}

test('Present opens a separate HTML page with a snapshot and leaves the editor intact',async({page})=>{
  await newPresentation(page);
  await page.locator('.canvas-normal [contenteditable="true"]').first().fill('My presentation in a new tab');
  const opening=page.waitForEvent('popup');await page.getByRole('button',{name:'Present',exact:true}).click();
  const viewer=await opening;
  await expect(viewer).toHaveURL(/\/present\.html\?local=/);
  await expect(viewer.locator('.present-overlay .slide')).toContainText('My presentation in a new tab');
  await expect(page.locator('.canvas-normal .slide')).toContainText('My presentation in a new tab');
  expect(await viewer.evaluate(()=>window.opener===null)).toBe(true);
  await viewer.reload();await expect(viewer.locator('.present-overlay .slide')).toContainText('My presentation in a new tab');
  await viewer.keyboard.press('Escape');await expect(viewer.getByRole('heading',{name:'That’s your story!'})).toBeVisible();
  await viewer.getByRole('button',{name:'Watch again'}).click();await expect(viewer.locator('.present-overlay')).toBeVisible();
});

test('copy share URL opens anonymously on another device, shows loading, and can be revoked',async({page,browser})=>{
  const school=mockSchool();await school.install(page);await newPresentation(page);
  await page.getByLabel('Presentation name').fill('A shareable story');
  await page.locator('.canvas-normal [contenteditable="true"]').first().fill('Hello, shared audience!');
  await saveCloud(page);
  await page.getByRole('button',{name:'Copy share URL for A shareable story',exact:true}).click();
  const link=page.getByLabel('Presentation share URL',{exact:true});await expect(link).toHaveValue(/present\.html\?pin=/);
  const href=await link.inputValue();
  const parsed=new URL(href);expect(parsed.searchParams.get('pin')).toBe(MOCK_PIN);expect(new URLSearchParams(parsed.hash.slice(1)).get('share')).toBeTruthy();
  expect(parsed.searchParams.has('phone')).toBe(false);expect(parsed.searchParams.has('admission')).toBe(false);
  const context=await browser.newContext();const viewer=await context.newPage();await school.install(viewer);
  let release;school.flags.sharedResponseGate=new Promise(resolve=>{release=resolve;});
  await viewer.goto(href);
  await expect(viewer.getByRole('status')).toContainText('Loading the shared presentation');
  await expect(viewer.locator('.presenter-spinner')).toBeVisible();
  release();school.flags.sharedResponseGate=null;
  await expect(viewer.locator('.present-overlay .slide')).toContainText('Hello, shared audience!');
  expect(await viewer.evaluate(()=>sessionStorage.getItem('slide-studio-student-session'))).toBe(null);
  expect(await viewer.evaluate(()=>localStorage.getItem('slide-studio-cloud-config'))).toBe(null);
  await viewer.screenshot({path:'/tmp/slide-studio-shared-presenter.png'});
  await page.getByRole('button',{name:'Stop sharing A shareable story',exact:true}).click();
  await expect(page.locator('.cloud-notice')).toContainText('Sharing is off');
  await viewer.reload();await expect(viewer.getByRole('alert')).toContainText('unavailable');
  await context.close();
});

test('invalid links fail before network access and network errors offer retry',async({page})=>{
  let requests=0;
  await page.route('https://sso.technikh.com/api/shared/slidestudio/read',route=>{requests++;return route.abort('failed');});
  await page.goto('/present.html?pin=synthetic-pin&id=not-a-uuid');
  await expect(page.getByRole('alert')).toContainText('incomplete');expect(requests).toBe(0);
  await page.goto('/present.html?pin=synthetic-pin&id=11111111-1111-4111-8111-111111111111#share=22222222-2222-4222-8222-222222222222');
  await expect(page.getByRole('alert')).toContainText('internet connection');
  await page.getByRole('button',{name:'Try again',exact:true}).click();
  await expect.poll(()=>requests).toBeGreaterThanOrEqual(2);
});

test('From Current opens the selected slide in the new presenter',async({page})=>{
  await newPresentation(page);
  await page.getByRole('button',{name:'New Slide',exact:false}).first().click();
  await page.getByRole('button',{name:'Title Text',exact:true}).click();
  await page.locator('.canvas-normal [contenteditable="true"]').first().fill('Start on this second slide');
  await page.getByRole('button',{name:'Slideshow',exact:true}).click();
  const opening=page.waitForEvent('popup');
  await page.getByRole('button',{name:'From Current (Shift+F5)',exact:false}).click();
  const viewer=await opening;
  await expect(viewer).toHaveURL(/start=1/);
  await expect(viewer.locator('.present-overlay .slide')).toContainText('Start on this second slide');
});

test('share links carry the school PIN; cookie sign-in survives a reload',async({page})=>{
 const school=mockSchool();await school.install(page);await newPresentation(page);await saveCloud(page);
 await page.reload();await expect(page.getByRole('button',{name:'My cloud',exact:false}).first()).toBeVisible();
 await page.getByRole('button',{name:'Open My brilliant presentation',exact:true}).click();await page.getByRole('button',{name:'Share',exact:true}).click();
 const link=page.getByLabel('Presentation share URL',{exact:true});await expect(link).toHaveValue(/present\.html\?pin=/);expect(new URL(await link.inputValue()).searchParams.get('pin')).toBe(MOCK_PIN);
 expect(await page.evaluate(()=>JSON.stringify(sessionStorage))).not.toContain('9990000001');
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('9990000001');
});

test('a device without a remembered PIN asks for it before sharing, and refuses another school\'s PIN',async({page,browser})=>{
 const school=mockSchool();await school.install(page);await newPresentation(page);
 await page.getByLabel('Presentation name').fill('Signed in from another app');await saveCloud(page);
 // Same as signing in from HTML Studio: the cookie session is here, but this device has no PIN.
 await page.evaluate(()=>localStorage.removeItem('slide-studio-school-pin'));await page.reload();
 await page.getByRole('button',{name:'My cloud',exact:false}).first().click();
 await page.getByRole('button',{name:'Copy share URL for Signed in from another app',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Enter your school PIN');
 await page.getByLabel('School PIN for the link',{exact:true}).fill(OTHER_SCHOOL_PIN);
 await page.getByRole('button',{name:'Create link with this PIN'}).click();
 await expect(page.getByRole('alert')).toContainText('different school');
 await expect(page.getByLabel('Presentation share URL',{exact:true})).toHaveCount(0);
 await page.getByLabel('School PIN for the link',{exact:true}).fill(MOCK_PIN);
 await page.getByRole('button',{name:'Create link with this PIN'}).click();
 const link=page.getByLabel('Presentation share URL',{exact:true});await expect(link).toHaveValue(/present\.html\?pin=/);
 const href=await link.inputValue();expect(new URL(href).searchParams.get('pin')).toBe(MOCK_PIN);
 expect(await page.evaluate(()=>localStorage.getItem('slide-studio-school-pin'))).toBe(MOCK_PIN);
 // The link opens the right school's copy; the same link with another school's PIN does not.
 const context=await browser.newContext();const viewer=await context.newPage();await school.install(viewer);
 await viewer.goto(href);await expect(viewer.locator('.present-overlay .slide')).toBeVisible();
 const wrong=new URL(href);wrong.searchParams.set('pin',OTHER_SCHOOL_PIN);
 await viewer.goto(wrong.href);await expect(viewer.getByRole('alert')).toContainText('unavailable');
 await context.close();
});
