const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url='https://terra.invalid/'
;(async()=>{
let browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking']})
try{
 let p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 await p.context().setOffline(true)
 await p.route(url,r=>r.fulfill({path:'desktop/terra.game',contentType:'text/html; charset=utf-8'}))
 await p.goto(url);await p.waitForFunction(()=>ready)
 const shot=async n=>{await p.waitForTimeout(260);await p.screenshot({path:'data/'+n+'.png'})}
 const click=key=>p.locator('[data-go="'+key+'"]').first().click({timeout:2600})
 await p.evaluate(()=>{paused=true;render()})
 const tap=q=>p.locator(q).first().click({timeout:3000})
 const state=()=>p.evaluate(()=>s.factory)
 const layout=async()=>{
  let faults=await p.evaluate(()=>{
   let out=[]
   let foot=document.querySelector('footer').getBoundingClientRect(),report=document.querySelector('#reports').getBoundingClientRect()
   if(report.width&&foot.left<report.right)out.push('reports/footer overlap')
   for(let b of document.querySelectorAll('.dockText')){
    let r=b.getBoundingClientRect(),dock=b.closest('nav').getBoundingClientRect(),css=getComputedStyle(b)
    if(r.left<dock.left||r.right>dock.right||r.bottom>innerHeight||r.height<10||css.opacity==='0')out.push(b.innerText)
   }
   for(let el of document.querySelectorAll('#dialog,.content,.millNav,.factoryFloor,.millRow,.productSelect,.material,.blueprint,.stockRow,.ledger,.gauges')){
    if(el.scrollWidth>el.clientWidth+1)out.push(el.className+' overflow '+(el.scrollWidth-el.clientWidth))
   }
   for(let e of document.querySelectorAll('body *'))if(getComputedStyle(e).backdropFilter.includes('blur('))out.push('blur')
   return out
  })
  assert.deepEqual(faults,[])
 }
 await shot('welt31');await layout()
 await click('industry')
 await tap('[data-product="steel"] .more')
 await tap('[data-product="polymer"] .more')
 await tap('[data-product="wares"] .more')
 await p.evaluate(()=>{for(let i=0;i<14;i++)dayTick();render()})
 await shot('industrie31');await layout()
 assert.equal((await state()).stock.steel,2)
 await tap('[data-product="wares"] .less')
 await tap('[data-product="steel"] .productSelect')
 await tap('.switchRow button')
 await tap('.autoSupply')
 assert.equal((await state()).sourcing,true)
 await p.evaluate(()=>{for(let i=0;i<4;i++)dayTick();render()})
 assert.equal((await state()).lines.steel,0)
 await tap('.millNav button:nth-child(2)')
 await shot('lager31');await layout()
 let before=(await state()).stock.steel
 await tap('.stockRow:nth-child(4) div button')
 assert.equal((await state()).stock.steel,before-1)
 await tap('.millNav button:nth-child(3)')
 await shot('ausbau31');await layout()
 await tap('.expansion .row button')
 assert.equal(await p.evaluate(()=>s.tasks[0].key),'industry')
 await tap('.expansion .quick')
 assert.equal(await p.evaluate(()=>s.tasks[0].due-s.days),9)
 await tap('.millNav button:nth-child(4)')
 await shot('bilanz31');await layout()
 await tap('.millNav button:nth-child(5)')
 await shot('standorte31');await layout()
 await tap('.districts .row:nth-of-type(3) button')
 assert.equal(await p.evaluate(()=>s.tasks.some(t=>t.kind==='district')),true)
 await tap('.siteHead button')
 assert.equal(await p.evaluate(()=>layer),5)
 await shot('karte31')
 await tap('#dossier [data-go="districts"]')
 assert.equal(await p.evaluate(()=>tab),4)
 await p.keyboard.press('Escape')
 await p.keyboard.press('i')
 assert.equal(await p.evaluate(()=>page),'industry')
 await tap('.presets button:nth-child(2)')
 await p.reload();await p.waitForFunction(()=>ready)
 assert.equal((await state()).lines.wares,2)
 assert.equal((await state()).sourcing,true)
 await p.evaluate(()=>{paused=true})
 for(let [width,height] of [[1280,720],[900,600],[1920,1080],[1366,768]]){
  await p.setViewportSize({width,height})
  await shot('welt31-'+width);await layout()
  await p.keyboard.press('i')
  await tap('[data-product="trucks"] .productSelect')
  await shot('industrie31-'+width);await layout()
  await tap('.millNav button:nth-child(2)');await layout()
  await tap('.millNav button:nth-child(3)');await layout()
  await tap('.millNav button:nth-child(4)');await layout()
  await tap('.millNav button:nth-child(5)');await layout()
  await p.keyboard.press('Escape')
 }
 assert.deepEqual(errors,[])
 console.log('Industry, controls, inventory, construction, reload and HUD layouts passed.')
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
