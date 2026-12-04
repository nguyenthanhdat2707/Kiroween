import {chromium} from 'playwright';import {resolve} from 'node:path';import {writeFile,rm} from 'node:fs/promises';
const dir=resolve('docs/experiments/excalidraw-ext/spike'),ext=resolve(dir,'iframe-extension-r2'),profile=resolve(dir,'temporary-iframe-profile-r2');
const result={started:new Date().toISOString(),phases:[],caveat:'Fake devices are used throughout; fake UI auto-grants only in phase 1. This does not exercise real camera hardware, microphone content, or MediaPipe.'};
let context;
try{
for(const fakeUI of [true,false]){
 context=await chromium.launchPersistentContext(profile,{headless:true,executablePath:'/home/tdat/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',viewport:{width:1280,height:900},args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`,'--use-fake-device-for-media-stream',...(fakeUI?['--use-fake-ui-for-media-stream']:[])]});
 const phase={fakeUI,errors:[]};result.phases.push(phase);
 let worker=context.serviceWorkers()[0];if(!worker)worker=await context.waitForEvent('serviceworker',{timeout:15000});
 const id=new URL(worker.url()).host;phase.extensionId=id;
 // Visible top-level extension page represents helper setup, only during fake-UI phase.
 if(fakeUI){const setup=await context.newPage();await setup.goto(`chrome-extension://${id}/panel.html`);await setup.waitForTimeout(3500);phase.topLevelSetup=await setup.evaluate(()=>window.captureResult);await setup.close();}
 const page=await context.newPage();page.on('pageerror',e=>phase.errors.push(e.message));await page.goto('https://excalidraw.com',{waitUntil:'domcontentloaded'});
 await page.locator('#vj-capture-spike').waitFor({timeout:20000});
 await page.waitForTimeout(12000);
 const frame=page.frames().find(f=>f.url().startsWith(`chrome-extension://${id}/`));phase.frameUrl=frame?.url();phase.capture=frame?await frame.evaluate(()=>window.captureResult):null;
 await page.screenshot({path:resolve(dir,`iframe-${fakeUI?'fake-grant':'restart-no-fake-ui'}-r2.png`)});
 if(fakeUI){await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(4000);phase.afterReload=await page.frames().find(f=>f.url().startsWith(`chrome-extension://${id}/`)).evaluate(()=>window.captureResult);}
 console.log(JSON.stringify(phase));await context.close();context=null;
}
}catch(e){result.fatal=e.stack;console.error(e);}finally{if(context)await context.close();await writeFile(resolve(dir,'results-iframe-codex-r2.json'),JSON.stringify(result,null,2));await rm(profile,{recursive:true,force:true});}
