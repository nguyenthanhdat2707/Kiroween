import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const dir='docs/experiments/excalidraw-ext/spike';
const r={started:new Date().toISOString(),undo:[],errors:[],notes:['No Ctrl+A/C between each fresh paste and its attempted undo.','Scene reads happen after undo; each next candidate gets a new paste.']};
const browser=await chromium.launch({headless:true,executablePath:'/home/tdat/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome'});
const ca=await browser.newContext({viewport:{width:1280,height:900},permissions:['clipboard-read','clipboard-write']});
const cb=await browser.newContext({viewport:{width:1280,height:900},permissions:['clipboard-read','clipboard-write']});
const a=await ca.newPage(), b=await cb.newPage();
for(const [name,p] of [['A',a],['B',b]])p.on('pageerror',e=>r.errors.push({name,message:e.message}));
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function scene(p){await p.bringToFront();await p.keyboard.press('Escape');await p.keyboard.press('v');await wait(150);await p.keyboard.press('Control+a');await wait(150);await p.keyboard.press('Control+c');await wait(500);const t=await p.evaluate(()=>navigator.clipboard.readText());await p.keyboard.press('Escape');try{return JSON.parse(t).elements;}catch{return {unparsed:t};}}
async function paste(p,color,x=700,y=400,size=80,strokeWidth=3){
 await p.bringToFront();
 await p.evaluate(({color,x,y,size,strokeWidth})=>{
  const canvas=document.querySelector('canvas.interactive');
  canvas.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:x,clientY:y,pointerId:1,pointerType:'mouse',isPrimary:true}));
  const dt=new DataTransfer();dt.setData('text/plain',JSON.stringify({type:'excalidraw/clipboard',elements:[{type:'rectangle',x:0,y:0,width:size,height:size,strokeColor:color,strokeWidth,roughness:0,backgroundColor:'transparent'}]}));
  canvas.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));
 },{color,x,y,size,strokeWidth});await wait(1800);
}
async function action(method){await a.bringToFront();return a.evaluate(method=>{
 const canvas=document.querySelector('canvas.interactive');
 const focusBefore={tag:document.activeElement?.tagName,class:document.activeElement?.className};
 if(method==='undo-button'){
  const buttons=[...document.querySelectorAll('button')];
  const button=buttons.find(e=>/undo/i.test([e.getAttribute('aria-label'),e.title,e.getAttribute('data-testid')].join(' ')));
  if(!button)return {found:false,buttons:buttons.map(e=>({text:e.textContent,title:e.title,aria:e.getAttribute('aria-label')}))};
  const info={found:true,html:button.outerHTML,disabled:button.disabled};button.click();return info;
 }
 const target=method==='document'?document:method==='window'?window:method==='focused'?document.activeElement:canvas;
 const del=method==='delete';
 const options=del?{key:'Delete',code:'Delete',bubbles:true}:{key:'z',code:'KeyZ',ctrlKey:true,bubbles:true};
 return {focusBefore,target:method,dispatched:target.dispatchEvent(new KeyboardEvent('keydown',options))};
 },method);}
async function snap(name,p=a){await p.screenshot({path:`${dir}/${name}-r2.png`});}
try{
 await a.goto('https://excalidraw.com',{waitUntil:'domcontentloaded'});await a.locator('canvas').first().waitFor();await wait(1500);
 r.sessionStart=[];
 for(const label of ['Live collaboration','Start session']){await a.getByRole('button',{name:new RegExp(label,'i')}).first().waitFor();r.sessionStart.push(await a.evaluate(label=>{const button=[...document.querySelectorAll('button')].find(e=>new RegExp(label,'i').test([e.textContent,e.getAttribute('aria-label'),e.title].join(' ')));const item={label,html:button.outerHTML};button.addEventListener('click',e=>item.isTrusted=e.isTrusted,{once:true});button.click();return item;},label));}
 await a.waitForURL(/#room=/);const room=a.url();await a.keyboard.press('Escape');
 await b.goto(room,{waitUntil:'domcontentloaded'});await b.locator('canvas').first().waitFor();await wait(4500);r.liveRoom=true;
 await a.bringToFront();await a.mouse.click(200,700);
 await paste(a,'#00ff00',300,600,60,2);r.baseline={A:await scene(a),B:await scene(b)};
 const methods=['document','window','focused','canvas','undo-button','delete'];
 for(const [i,method] of methods.entries()){
  const color=['#e03131','#1971c2','#9c36b5','#f08c00','#0c8599','#c2255c'][i];
  await paste(a,color,550+i*45,350,50);
  await snap(`before-${method}`);
  const invocation=await action(method);await wait(2200);
  await snap(`after-${method}-A`);await snap(`after-${method}-B`,b);
  const A=await scene(a),B=await scene(b);
  const success=Array.isArray(A)&&Array.isArray(B)&&!A.some(e=>e.strokeColor===color)&&!B.some(e=>e.strokeColor===color);
  r.undo.push({method,color,invocation,A,B,success});console.log('undo',method,success,A.length,B.length);
  if(success){r.workingMethod=method;break;}
 }
 if(r.workingMethod){
  await paste(a,'#a61e4d',650,450,70);await paste(b,'#1864ab',900,650,70);
  // Observe only screenshots, never selection/copy, until A's undo has executed.
  await snap('concurrent-before-A');await snap('concurrent-before-B',b);
  const invocation=await action(r.workingMethod);await wait(2500);
  await snap('concurrent-after-A');await snap('concurrent-after-B',b);
  const A=await scene(a),B=await scene(b);
  r.concurrent={method:r.workingMethod,invocation,A,B,localPasteRemoved:[A,B].every(es=>!es.some(e=>e.strokeColor==='#a61e4d')),remoteShapePreserved:[A,B].every(es=>es.some(e=>e.strokeColor==='#1864ab'))};
  console.log('concurrent',r.concurrent.localPasteRemoved,r.concurrent.remoteShapePreserved);
 }
 await a.bringToFront();await a.mouse.move(800,500);await a.keyboard.down('Control');await a.mouse.wheel(0,-100);await a.keyboard.up('Control');await wait(1500);
 r.zoom=await a.evaluate(()=>{const suggested=document.querySelector('.reset-zoom-button');const button=suggested||[...document.querySelectorAll('button')].find(e=>/^\d+(?:\.\d+)?%$/.test(e.textContent.trim()));if(!button)throw new Error('No visible zoom percent button');return {label:button.textContent,suggestedSelectorPresent:!!suggested,buttonHTML:button.outerHTML};});r.zoom.factor=parseFloat(r.zoom.label)/100;
 await a.keyboard.press('Escape');await snap('zoom-before-pan');
 await a.mouse.move(800,500);await a.mouse.down({button:'middle'});await a.mouse.move(900,550,{steps:10});await a.mouse.up({button:'middle'});await wait(1000);await snap('zoom-after-pan');
 r.zoom.panGesture={from:[800,500],to:[900,550]};r.zoom.pointer={x:700,y:500};r.zoom.inputSize=100/r.zoom.factor;r.zoom.inputStrokeWidth=2/r.zoom.factor;
 await paste(a,'#ff00ff',700,500,r.zoom.inputSize,r.zoom.inputStrokeWidth);await a.keyboard.press('Escape');await wait(400);
 await snap('zoom-paste-A');await snap('zoom-paste-B',b);r.zoom.A=await scene(a);r.zoom.B=await scene(b);
 console.log('zoom',r.zoom.label,r.zoom.inputSize);
}catch(e){r.fatal=e.stack;console.error(e);}
finally{await writeFile(`${dir}/results-codex-r2.json`,JSON.stringify(r,null,2));await browser.close();console.log('Saved results-r2');}
