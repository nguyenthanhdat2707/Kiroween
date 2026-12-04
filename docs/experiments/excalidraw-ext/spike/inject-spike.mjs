import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
const dir = 'docs/experiments/excalidraw-ext/spike';
const result = { started: new Date().toISOString(), methods: [], errors: [], observations: {} };
const browser = await chromium.launch({headless:true,executablePath:'/home/tdat/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome'});
const ctx = () => browser.newContext({viewport:{width:1280,height:900}, permissions:['clipboard-read','clipboard-write']});
const ca = await ctx(), cb = await ctx();
const a = await ca.newPage(), b = await cb.newPage();
for (const [name,p] of [['A',a],['B',b]]) p.on('pageerror',e=>result.errors.push({page:name,message:e.message}));
const pause = ms => new Promise(r=>setTimeout(r,ms));
async function scene(p) {
  await p.bringToFront();
  await p.keyboard.press('Escape');
  await p.keyboard.press('v');
  await pause(150);
  await p.keyboard.press('Control+a');
  await pause(150);
  await p.keyboard.press('Control+c');
  await pause(500);
  const text = await p.evaluate(()=>navigator.clipboard.readText()).catch(e=>String(e));
  await p.keyboard.press('Escape');
  try {const data=JSON.parse(text);return {type:data.type,elements:data.elements};} catch {return {unparsed:text};}
}
async function record(name,extra={}) {
  await pause(1600);
  const A=await scene(a), B=result.room ? await scene(b):null;
  result.methods.push({name,A,B,...extra});
  await a.screenshot({path:`${dir}/${name}-A.png`});
  if(result.room) await b.screenshot({path:`${dir}/${name}-B.png`});
  console.log(name, JSON.stringify({A:A.elements?.map(e=>e.type),B:B?.elements?.map(e=>e.type)}));
}
async function pointer(p,type,x,y,buttons=0) {
 return p.evaluate(({type,x,y,buttons})=>{
 const canvas=document.querySelector('canvas.interactive')||document.querySelector('canvas');
 return {target:canvas?.className,dispatched:canvas?.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons,pressure:buttons?0.5:0}))};
 },{type,x,y,buttons});
}
async function key(key,code,ctrlKey=false) {
 await a.bringToFront();
 return a.evaluate(({key,code,ctrlKey})=>{for(const type of ['keydown','keyup'])(document.querySelector('canvas.interactive')||document.querySelector('canvas')).dispatchEvent(new KeyboardEvent(type,{key,code,ctrlKey,keyCode:key.toUpperCase().charCodeAt(0),which:key.toUpperCase().charCodeAt(0),bubbles:true,cancelable:true}));},{key,code,ctrlKey});
}
async function paste(elements,x=700,y=450) {
 await a.bringToFront();
 await pointer(a,'pointermove',x,y);
 return a.evaluate(elements=>{
 const dt=new DataTransfer();dt.setData('text/plain',JSON.stringify({type:'excalidraw/clipboard',elements}));
 return (document.querySelector('canvas.interactive')||document.querySelector('canvas')).dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));
 },elements);
}
function elements(full=true) {
 return ['rectangle','ellipse','line','freedraw'].map((type,i)=>({
 ...(full?{id:`spike-${type}`,angle:0,backgroundColor:'transparent',fillStyle:'solid',strokeStyle:'solid',roughness:0,opacity:100,groupIds:[],frameId:null,index:null,roundness:null,seed:100+i,version:1,versionNonce:100+i,isDeleted:false,boundElements:null,updated:Date.now(),link:null,locked:false}:{}),
 type,x:100+i*120,y:100,width:80,height:60,strokeColor:['#e03131','#2f9e44','#1971c2','#9c36b5'][i],strokeWidth:3,
 ...(['line','freedraw'].includes(type)?{points:[[0,0],[40,60],[80,0]]}:{}),
 ...(type==='line'?{startBinding:null,endBinding:null,startArrowhead:null,endArrowhead:null}:{}),
 ...(type==='freedraw'?{pressures:[],simulatePressure:true,lastCommittedPoint:null}:{}),
 }));
}
try {
 await a.goto('https://excalidraw.com',{waitUntil:'domcontentloaded'});
 await a.locator('canvas').first().waitFor({timeout:45000});
 await pause(2000);
 result.observations.initialButtons=await a.getByRole('button').allTextContents();
 console.log('buttons',result.observations.initialButtons);
 try {
   await a.getByRole('button',{name:/live collaboration|share/i}).first().click({timeout:6000});
   console.log('dialog',await a.locator('body').innerText());
   await a.getByRole('button',{name:/start session/i}).click({timeout:6000});
   await a.waitForURL(/#room=/,{timeout:15000});
   result.room=true;
   const roomUrl=a.url();
   result.observations.roomUrlShape=roomUrl.replace(/#room=.*/,'#room=<redacted>');
   await a.keyboard.press('Escape');
   await b.goto(roomUrl,{waitUntil:'domcontentloaded'});
   await b.locator('canvas').first().waitFor();
   await pause(3500);
 } catch(e) {result.collaborationFailure=e.message;await a.keyboard.press('Escape');}
 // Native baseline proves later undo preserves previous scene content.
 await a.bringToFront();await a.mouse.click(200,700);await a.keyboard.press('r');await pause(200);await a.mouse.move(250,650);await a.mouse.down();await a.mouse.move(350,710);await a.mouse.up();
 await record('baseline');
 const full=elements();result.observations.fullInput=full;
 await paste(full);await record('paste-full',{pointer:{x:700,y:450}});
 await key('z','KeyZ',true);await record('undo-synthetic');
 const minimal=elements(false);result.observations.minimalInput=minimal;
 await paste(minimal,800,350);await record('paste-minimal',{pointer:{x:800,y:350}});
 const lean=minimal.map(({type,x,y,width,height,strokeColor,strokeWidth,points})=>({type,x,y,width,height,strokeColor,strokeWidth,...(points?{points}:{})}));
 result.observations.leanInput=lean;await paste(lean,700,250);await record('paste-lean',{pointer:{x:700,y:250}});
 await a.bringToFront();await key('r','KeyR');await pause(150);
 await pointer(a,'pointerdown',400,600,1);await pointer(a,'pointermove',530,680,1);await pointer(a,'pointerup',530,680);
 await record('pointer-rectangle');
 await a.bringToFront();await key('p','KeyP');await pause(150);
 await pointer(a,'pointerdown',600,600,1);
 for(const [x,y] of [[620,610],[650,650],[680,620],[720,640]]){await pointer(a,'pointermove',x,y,1);await pause(80);}
 await pointer(a,'pointerup',720,640);await record('pointer-freedraw');
 if(result.room){
 await a.bringToFront(); await pointer(a,'pointermove',900,500);await pause(1000);
 result.observations.cursorB=await b.evaluate(()=>({text:document.body.innerText,pointers:[...document.querySelectorAll('[class*="pointer"],[class*="cursor"]')].map(e=>({tag:e.tagName,class:e.className,style:e.getAttribute('style'),text:e.textContent,html:e.outerHTML.slice(0,1200)}))}));
 await b.screenshot({path:`${dir}/cursor-B.png`});
 }
 result.observations.viewport=await a.evaluate(()=>({zoomLabels:[...document.querySelectorAll('button')].filter(e=>/%/.test(e.textContent)).map(e=>({text:e.textContent,title:e.title})),appState:JSON.parse(localStorage.getItem('excalidraw-state')||'null'),storageKeys:Object.keys(localStorage),hasWindowH:!!window.h}));
await a.bringToFront();await a.mouse.move(800,500);await a.keyboard.down('Control');await a.mouse.wheel(0,-100);await a.keyboard.up('Control');await pause(2000);
 result.observations.afterZoom=await a.evaluate(()=>({zoomLabels:[...document.querySelectorAll('button')].filter(e=>/%/.test(e.textContent)).map(e=>e.textContent),state:JSON.parse(localStorage.getItem('excalidraw-state')||'null')}));
 await a.mouse.move(800,500);await a.mouse.down({button:'middle'});await a.mouse.move(900,550);await a.mouse.up({button:'middle'});await pause(2000);
 result.observations.afterPan=await a.evaluate(()=>({state:JSON.parse(localStorage.getItem('excalidraw-state')||'null')}));
} catch(e) {result.fatal=e.stack;console.error(e);}
finally {await writeFile(`${dir}/results-codex.json`,JSON.stringify(result,null,2));await browser.close();console.log('Saved results');}
