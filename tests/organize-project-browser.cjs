// Optional UI integration check: requires Playwright and Chromium in the test environment.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try {
  for (const kind of ['new','existing','retarget']) {
   const context = await browser.newContext();
   const page = await context.newPage();
   const errors=[];const moves=[];let creates=0;let failImage=true;
   const folders=[{id:42,title:'Finished batch'},{id:77,title:'Existing project'}];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('dialog',d=>{errors.push(d.message());d.dismiss()});
   await page.route('**/*',async route=>{
    const req=route.request(); const url=req.url();
    if(url.includes('/library/get_categories/'))return route.fulfill({json:{data:folders}});
    if(url.includes('/library/add_category/')){
     creates++;folders.push({id:55,title:new URLSearchParams(req.postData()).get('categoryName')});
     return route.fulfill({json:{success:true}});
    }
    if(url.includes('/library/move_item/')){
     const id=url.split('/').pop();
     if(id==='i2'&&failImage){failImage=false;return route.fulfill({json:{success:false,message:'Temporary failure'}})}
     moves.push(id);return route.fulfill({json:{success:true}});
    }
    if(url.includes('/api/library/get_media/'))return route.fulfill({json:{total:0,results:[]}});
    if(req.resourceType()==='document')return route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><html><head><meta name="csrf-token" content="test"></head><body></body></html>'});
    return route.fulfill({body:''});
   });
   await page.goto('https://app.videoexpress.ai/library');
   await page.evaluate(()=>{
    const records={};
    for(let i=1;i<=2;i++)records[`library:4:folder:42:media:i${i}`]={folderId:42,folderTitle:'Finished batch',imageId:`i${i}`,imageName:`00${i} - My prompt`,videoId:`v${i}`,status:'completed',prompt:'Keep my prompt',downloadedAt:i===1?'2026-11-14':null,startedAt:`2026-11-14T10:0${i}:00Z`};
    localStorage.setItem('videoexpress.manager.history.v1',JSON.stringify({records}));
    localStorage.setItem('videoexpress.manager.ui-state.v1',JSON.stringify({selectedFolderId:42,activeTab:'downloads'}));
   });
   async function install(){
    await page.addScriptTag({path:path.resolve(__dirname,'../videoexpress-manager.user.js')});
    await page.waitForFunction(()=>document.querySelector('#ve-batch-folder')?.options.length>=3);
   }
   await install();
   await page.locator('#ve-organize-collect-btn').click();
   assert.equal(await page.locator('#ve-project-retry').isVisible(),false);
   assert.equal(await page.locator('#ve-project-change').isVisible(),false);
   assert.equal(await page.locator('#ve-project-cancel').isVisible(),false);
   assert.match(await page.locator('#ve-project-preview').textContent(),/2 completed videos.*1 awaiting download/s);
   await page.locator('#ve-project-kind').selectOption(kind==='retarget'?'new':kind);
   if(kind!=='existing')await page.locator('#ve-project-name').fill('Archived campaign');
   else await page.locator('#ve-project-destination').selectOption('77');
   if(process.env.VEA_SCREENSHOT_PATH && kind==='new') await page.screenshot({path:process.env.VEA_SCREENSHOT_PATH});
   await page.locator('#ve-project-move').click();
   await page.waitForFunction(()=>document.querySelector('#ve-project-status').textContent.includes('1 need retry'));
   assert.equal(creates,kind!=='existing'?1:0);
   assert.deepEqual(moves,['v1','i1','v2']);
   await page.reload();await install();
   assert.equal(await page.locator('#ve-project-organizer').isVisible(),true);
   assert.match(await page.locator('#ve-project-status').textContent(),/1\/2 moved/);
   if(kind==='retarget') {
    await page.locator('#ve-project-change').click();
    await page.locator('#ve-project-kind').selectOption('existing');
    await page.locator('#ve-project-destination').selectOption('77');
    await page.locator('#ve-project-move').click();
   } else await page.locator('#ve-project-retry').click();
   await page.waitForFunction(()=>document.querySelector('#ve-project-status').textContent.includes('Moved 2 videos'));
   assert.deepEqual(moves,kind==='retarget'?['v1','i1','v2','v1','i1','v2','i2']:['v1','i1','v2','i2']);
   assert.equal(creates,kind!=='existing'?1:0);
   const result=await page.evaluate(()=>({history:JSON.parse(localStorage.getItem('videoexpress.manager.history.v1')),ui:JSON.parse(localStorage.getItem('videoexpress.manager.ui-state.v1'))}));
   const id=kind==='new'?'55':'77';
   assert.equal(String(result.ui.selectedFolderId),id);
   assert.equal(Object.keys(result.history.records).length,2);
   assert.equal(result.history.records[`library:4:folder:${id}:media:i1`].downloadedAt,'2026-11-14');
   assert.equal(result.history.records[`library:4:folder:${id}:media:i2`].prompt,'Keep my prompt');
   await page.locator('#ve-project-view').click();
   assert.match(await page.locator('#ve-queue-download-summary').textContent(),/Completed: 2 \| Downloaded: 1 \| Remaining: 1/);
   assert.deepEqual(errors,[]);
   console.log(`PASS ${kind} project: preview, partial failure, reload, retry, history, download counts`);
   await context.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
