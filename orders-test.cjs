const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url='https://terra.invalid/'
;(async()=>{
let browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking']})
try{
 let p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 await p.context().setOffline(true)
 await p.route(url,r=>r.fulfill({path:'desktop/terra.game',contentType:'text/html; charset=utf-8'}))
 await p.goto(url);await p.waitForFunction(()=>ready)
 await p.evaluate(()=>{paused=true;beginWar('POL',true);s.w.POL.force=33;render()})
 await p.keyboard.press('b')
 await p.waitForTimeout(720)
 const shot=async n=>{await p.waitForTimeout(220);await p.screenshot({path:'data/'+n+'.png'})}
 await shot('orders')
 const move=async(i,where)=>{
  let [u,b]=await p.evaluate(([i,where])=>[unitBoxes.find(q=>q.i===i),where==='POL'?pt('POL'):project(4,56)],[i,where])
  assert(u&&b[2]>0)
  await p.mouse.move(u.x,u.y);await p.mouse.down();await p.mouse.move(b[0],b[1],{steps:6})
  await p.waitForFunction(()=>drag?.plan&&document.querySelector('#tip').innerText.includes('Tag'),null,{timeout:3500})
  assert(await p.evaluate(i=>!formations()[i].route,i))
  await p.mouse.up()
  assert(await p.evaluate(i=>!!formations()[i].route,i),'Route '+i)
 }
 await move(0,'POL')
 await move(2,'sea')
 await shot('march')
 await p.evaluate(()=>{for(let k=0;k<15&&!s.fronts.POL;k++)dayTick();dayTick();dayTick();storeGame()})
 await p.reload();await p.waitForFunction(()=>ready)
 await p.evaluate(()=>{paused=true;chooseUnit(0);zoom=7})
 await p.waitForTimeout(760)
 assert(await p.evaluate(()=>s.fronts.POL?.progress>0&&s.armies[0].fight==='POL'))
 await shot('front')
 await p.locator('[data-go="stop-unit"]').click()
 assert(await p.evaluate(()=>!s.armies[0].fight&&friendly(s.armies[0].pos)&&s.records[0].outcome==='Rückzug'))
 await p.keyboard.press('Escape')
 assert(await p.evaluate(()=>!page&&!commandMode))
 await p.evaluate(()=>{for(let j=0;j<90;j++)dayTick();render()})
 assert(await p.evaluate(()=>!page&&s.event===null))
 assert.deepEqual(errors,[])
 console.log('Map drag, sea route, save, reload, front, retreat and uninterrupted calendar verified.')
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

