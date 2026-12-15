import {test,expect} from '@playwright/test';
import JSZip from 'jszip';
import {readFile} from 'node:fs/promises';

test('production app, lazy editor and presenter work after going offline',async({page,context})=>{
  await page.goto('/');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  const manifest=await (await page.request.get('/manifest.webmanifest')).json();
  expect(manifest.display).toBe('standalone');expect(manifest.icons).toHaveLength(2);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading',{name:'Hello, creator!'})).toBeVisible();
  await page.getByRole('button',{name:'New Presentation',exact:false}).click();
  await page.locator('.canvas-normal [contenteditable="true"]').first().fill('Created offline!');
  await page.getByRole('button',{name:'File',exact:true}).click();
  const downloading=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export PPTX'}).click();
  const download=await downloading;
  const archive=await JSZip.loadAsync(await readFile(await download.path()));
  expect(archive.file('ppt/presentation.xml')).toBeTruthy();
  const popup=page.waitForEvent('popup');
  await page.getByRole('button',{name:'Present',exact:true}).click();
  const viewer=await popup;
  await expect(viewer.locator('.present-overlay .slide')).toContainText('Created offline!');
  await viewer.reload();
  await expect(viewer.locator('.present-overlay .slide')).toContainText('Created offline!');
  await page.reload();
  await page.getByRole('button',{name:'Open My brilliant presentation',exact:true}).click();
  await expect(page.locator('.canvas-normal .slide')).toContainText('Created offline!');
  const cached=await page.evaluate(async()=>{const urls=(await Promise.all((await caches.keys()).map(async name=>(await (await caches.open(name)).keys()).map(r=>r.url)))).flat();return urls;});
  expect(cached.some(url=>url.includes('pptxgen'))).toBe(true);
  expect(cached.every(url=>new URL(url).origin==='http://127.0.0.1:4174')).toBe(true);
});

test('home install prompt uses a click and disappears after installation',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{const event=new Event('beforeinstallprompt',{cancelable:true});event.prompt=async()=>{window.installClicked=true;};event.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(event);});
  await expect(page.getByRole('button',{name:'Install Slide Studio',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>window.installClicked)).toBeUndefined();
  await page.getByRole('button',{name:'Install Slide Studio',exact:true}).click();
  expect(await page.evaluate(()=>window.installClicked)).toBe(true);
  await expect(page.getByRole('button',{name:'Install Slide Studio',exact:true})).toHaveCount(0);
  await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));
  await expect(page.getByRole('complementary',{name:'Install Slide Studio'})).toHaveCount(0);
});

test('installed mode suppresses the home install card',async({page})=>{
  await page.addInitScript(()=>{
    const match=window.matchMedia.bind(window);
    window.matchMedia=query=>query==='(display-mode: standalone)'?{matches:true,addEventListener(){}}:match(query);
  });
  await page.goto('/');
  await page.evaluate(()=>{const event=new Event('beforeinstallprompt',{cancelable:true});window.dispatchEvent(event);});
  await expect(page.getByRole('complementary',{name:'Install Slide Studio'})).toHaveCount(0);
});
