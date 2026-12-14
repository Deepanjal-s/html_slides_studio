import {test,expect} from '@playwright/test';
import {LESSONS} from '../src/lib/lessons.js';

test('home, import and editor have working student paths',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Hello, creator!'})).toBeVisible();
  await page.screenshot({path:'/tmp/slide-studio-home.png',fullPage:true});
  await page.getByRole('button',{name:'Show me around'}).click();
  await expect(page.locator('.introjs-tooltip-title')).toHaveText('Welcome to your creative space');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Open a PowerPoint',exact:true}).click();
  await expect(page.getByRole('button',{name:'Choose a PPTX file'})).toBeVisible();
  await page.screenshot({path:'/tmp/slide-studio-import.png',fullPage:true});
  await page.getByLabel('Import PowerPoint presentation').setInputFiles({name:'notes.txt',mimeType:'text/plain',buffer:Buffer.from('My notes')});
  await expect(page.getByRole('heading',{name:'Choose a PPTX file'})).toBeVisible();
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByRole('button',{name:'Back to my studio',exact:false}).click();
  await page.getByRole('button',{name:'Animal adventure',exact:false}).click();
  await expect(page.getByRole('textbox',{name:'Presentation name'})).toHaveValue('Animal adventure');
  await expect(page.locator('.canvas-normal .slide')).toContainText('My amazing animal');
  await page.screenshot({path:'/tmp/slide-studio-editor.png',fullPage:true});
  await page.getByRole('button',{name:'Insert',exact:true}).click();
  await page.getByRole('button',{name:'Bullet List',exact:false}).click();
  await expect(page.locator('.canvas-normal .slide')).toContainText('My first idea');
  await page.getByRole('button',{name:'Numbered List',exact:false}).click();
  await expect(page.locator('.canvas-normal .slide')).toContainText('1. Start with an idea');
  await page.getByRole('button',{name:'WordArt',exact:false}).click();
  await expect(page.locator('.canvas-normal .slide')).toContainText('My wonderful world');
  await page.getByRole('button',{name:'Animations',exact:true}).click();
  await page.getByRole('button',{name:'Animate with Fade',exact:true}).click();
  await page.getByRole('button',{name:'Transitions',exact:true}).click();
  await page.getByRole('button',{name:'Push',exact:false}).click();
  const opening=page.waitForEvent('popup');
  await page.getByRole('button',{name:'Present',exact:true}).click();
  const presenter=await opening;
  await expect(presenter.locator('.present-overlay .trans-push-enter')).toBeVisible();
  await expect(presenter.locator('.present-overlay .anim-fade')).toHaveCount(1);
  await presenter.getByRole('button',{name:'Esc to Exit'}).click();
  await presenter.close();
  expect(errors).toEqual([]);
});

test('all nine guides point to real controls, finish and persist progress',async({page})=>{
  test.setTimeout(90000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  for(const lesson of LESSONS){
    await page.getByRole('button',{name:'Learn & explore',exact:true}).click();
    await page.locator('.lesson-card').filter({hasText:lesson.title}).click();
    for(let i=0;i<lesson.steps.length;i++){
      const [selector,title]=lesson.steps[i];
      await expect(page.locator('.introjs-tooltip-title')).toHaveText(title);
      await expect(page.locator(selector).first()).toBeVisible();
      await expect.poll(async()=>{
        const target=await page.locator(selector).first().boundingBox();
        const helper=await page.locator('.introjs-helperLayer').boundingBox();
        return Math.abs(helper.width-target.width);
      }).toBeLessThan(30);
      await page.locator(i===lesson.steps.length-1?'.introjs-donebutton':'.introjs-nextbutton').click();
    }
    await expect(page.locator('.introjs-tooltip')).toHaveCount(0);
    await expect(page.locator('.introjs-helperLayer')).toHaveCount(0);
    await page.getByRole('button',{name:'← My studio',exact:true}).click();
  }
  await page.reload();
  await expect(page.locator('.lesson-progress')).toContainText('9 / 9 guides finished');
  expect(errors).toEqual([]);
});

test('student pages and slide canvas fit a narrow screen',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Hello, creator!'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({path:'/tmp/slide-studio-mobile.png',fullPage:true});
  await page.getByRole('button',{name:'New Presentation',exact:false}).click();
  const rect=await page.locator('.canvas-normal .slide').boundingBox();
  expect(rect.x).toBeGreaterThanOrEqual(0);
  expect(rect.x+rect.width).toBeLessThanOrEqual(390);
  expect(rect.height).toBeGreaterThan(100);
});
