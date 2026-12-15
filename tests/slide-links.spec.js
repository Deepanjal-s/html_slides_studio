import {test,expect} from '@playwright/test';

async function makeQuiz(page){
  await page.goto('/');await page.getByRole('button',{name:'New Presentation',exact:false}).click();
  await page.locator('.canvas-normal [contenteditable="true"]').first().fill('Question: 7 + 5 = ?');
  for(const title of ['Wrong answer','Correct answer']){
    await page.getByRole('button',{name:'New Slide',exact:false}).first().click();
    await page.getByRole('button',{name:'Title Text',exact:true}).click();
    await page.locator('.canvas-normal [contenteditable="true"]').first().fill(title);
  }
  await page.locator('.slide-thumb').nth(0).click();
}

test('create a linked answer button, inspect and change its destination, follow it in Present, and remove it',async({page})=>{
  await makeQuiz(page);
  await page.getByRole('button',{name:'+ Linked button',exact:true}).click();
  await page.getByLabel('Button label',{exact:true}).fill('12');
  await page.getByLabel('When clicked, go to').selectOption('slide');
  await page.getByLabel('Destination slide').selectOption({label:'Slide 3 — Correct answer'});
  await page.getByRole('button',{name:'Add button',exact:true}).click();
  await expect(page.getByLabel('Button and link tools')).toContainText('Slide 3 — Correct answer');
  await page.getByRole('button',{name:'Go to linked slide',exact:false}).click();
  await expect(page.locator('#status-bar')).toContainText('Slide 3 of 3');
  await page.locator('.slide-thumb').nth(0).click();
  await page.locator('.canvas-normal .slide-el').filter({hasText:/^12$/}).click();
  await page.getByRole('button',{name:'Edit link',exact:true}).click();
  await expect(page.locator('.existing-link')).toContainText('Slide 3 — Correct answer');
  await page.getByLabel('Destination slide').selectOption({label:'Slide 2 — Wrong answer'});
  await page.getByRole('button',{name:'Save link',exact:true}).click();
  await expect(page.getByLabel('Button and link tools')).toContainText('Slide 2 — Wrong answer');
  await page.screenshot({path:'/tmp/slide-studio-link-editor.png'});
  const opening=page.waitForEvent('popup');await page.getByRole('button',{name:'Present',exact:true}).click();
  const viewer=await opening;
  await viewer.locator('.present-overlay .slide-el').filter({hasText:/^12$/}).click();
  await expect(viewer.locator('.present-overlay .slide')).toContainText('Wrong answer');
  await viewer.close();
  await page.getByRole('button',{name:'Edit link',exact:true}).click();
  await page.getByRole('button',{name:'Remove link',exact:true}).click();
  await expect(page.getByLabel('Button and link tools')).toContainText('No link yet');
  await expect(page.getByRole('button',{name:'Add link',exact:true})).toBeVisible();
});

test('unsafe website links are rejected and action links can be assigned to existing objects',async({page})=>{
  await makeQuiz(page);
  await page.locator('.canvas-normal [contenteditable="true"]').first().click();
  await page.getByRole('button',{name:'Add link',exact:true}).click();
  await page.getByLabel('When clicked, go to').selectOption('url');
  await page.getByLabel('Website or email link').fill('javascript:alert(1)');
  await page.getByRole('button',{name:'Save link',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('https://');
  await page.getByLabel('When clicked, go to').selectOption('last');
  await page.getByRole('button',{name:'Save link',exact:true}).click();
  await expect(page.getByLabel('Button and link tools')).toContainText('Last slide → Slide 3');
});

test('view and edit the imported maths quiz answer links',async({page})=>{
  test.skip(!process.env.MATHS_QUIZ_SAMPLE,'Set MATHS_QUIZ_SAMPLE to include the reference quiz.');
  await page.goto('/');
  await page.getByLabel('Import PowerPoint presentation').setInputFiles(process.env.MATHS_QUIZ_SAMPLE);
  await expect(page.locator('#status-bar')).toContainText('of 27');
  const report=page.getByRole('button',{name:'Continue',exact:true});if(await report.isVisible())await report.click();
  await page.locator('.slide-thumb').nth(2).click();
  await page.locator('.canvas-normal .slide-el').filter({hasText:/^12$/}).click();
  await expect(page.getByLabel('Button and link tools')).toContainText('Slide 5 — Correct!');
  await page.getByRole('button',{name:'Edit link',exact:true}).click();
  await expect(page.getByLabel('Destination slide')).toHaveValue(await page.getByLabel('Destination slide').locator('option').nth(4).getAttribute('value'));
  await page.getByLabel('Destination slide').selectOption({index:3});
  await page.getByRole('button',{name:'Save link',exact:true}).click();
  await expect(page.getByLabel('Button and link tools')).toContainText('Slide 4 — Oh no!');
});
