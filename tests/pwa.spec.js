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

test('version badge matches the build metadata and stays in the bottom-left on mobile',async({page})=>{
  const {version}=await (await page.request.get('/version.json')).json();
  expect(version).toMatch(/^\d{4}\.\d{2}\.\d{2}-\d{6}-[a-f0-9]{6}$/);
  await page.goto('/');
  const badge=page.getByLabel(`Slide Studio version ${version}`,{exact:true});
  await expect(badge).toHaveText(`v${version}`);
  await expect(page.locator('meta[name="app-version"]')).toHaveAttribute('content',version);
  await page.setViewportSize({width:390,height:844});
  const box=await badge.boundingBox();expect(box.x).toBeLessThan(20);expect(box.y+box.height).toBeGreaterThan(824);expect(box.x+box.width).toBeLessThan(390);
  await page.goto('/present.html');await expect(badge).toBeVisible();
});

test('a newer deployment busts the app cache, asks before updating, and preserves local work',async({page})=>{
  test.setTimeout(60000);
  const {mkdtemp,cp,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join,extname}=await import('node:path');
  const {createServer}=await import('node:http');
  const {execFile}=await import('node:child_process');
  const {promisify}=await import('node:util');
  const folder=await mkdtemp(join(tmpdir(),'slide-studio-update-'));
  const first=join(folder,'first'),second=join(folder,'second');
  await cp('dist',first,{recursive:true});let active=first;
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};
  const server=createServer(async(req,res)=>{
    try{const pathname=new URL(req.url,'http://localhost').pathname;const file=pathname==='/'?'index.html':pathname.slice(1);const data=await readFile(join(active,file));res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}
    catch{res.writeHead(404);res.end();}
  });
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate(()=>navigator.serviceWorker.ready);
    await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
    const oldVersion=JSON.parse(await readFile(join(first,'version.json'),'utf8')).version;
    await page.getByRole('button',{name:'New Presentation',exact:false}).click();
    await page.locator('.canvas-normal [contenteditable="true"]').first().fill('Keep my ideas across an update');
    await promisify(execFile)(process.execPath,['node_modules/vite/bin/vite.js','build','--outDir',second],{cwd:process.cwd(),timeout:30000});
    const newVersion=JSON.parse(await readFile(join(second,'version.json'),'utf8')).version;
    expect(newVersion).not.toBe(oldVersion);active=second;
    await page.evaluate(()=>window.dispatchEvent(new Event('online')));
    await expect(page.getByRole('button',{name:'Update now',exact:true})).toBeVisible({timeout:15000});
    await expect(page.locator('.app-version')).toHaveText(`v${oldVersion}`);
    await expect(page.locator('.canvas-normal .slide')).toContainText('Keep my ideas across an update');
    await page.getByRole('button',{name:'Update now',exact:true}).click();
    await expect(page.locator('.app-version')).toHaveText(`v${newVersion}`,{timeout:15000});
    await page.getByRole('button',{name:'Open My brilliant presentation',exact:true}).click();
    await expect(page.locator('.canvas-normal .slide')).toContainText('Keep my ideas across an update');
  }finally{
    server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(folder,{recursive:true,force:true});
  }
});
