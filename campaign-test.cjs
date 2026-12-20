const {chromium}=require('playwright'),assert=require('node:assert')
const url='https://terra.invalid/'
;(async()=>{
let browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking']})
try{
 let p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 await p.context().setOffline(true)
 const shot=async n=>{await p.waitForTimeout(280);await p.screenshot({path:'data/'+n+'.png'})}
 await p.route(url,r=>r.fulfill({path:'desktop/terra.game',contentType:'text/html; charset=utf-8'}))
 await p.goto(url);await p.waitForFunction(()=>ready);await p.evaluate(()=>{paused=true})
 await p.evaluate(()=>{
  s.turn=18;s.gold=2321;s.w.BEL.owned=true;s.w.NLD.trade=true;s.w.FRA.ally=true
  delete s.world;delete s.arms
  for(let w of Object.values(s.w))for(let k of Object.keys(w))if(!['owned','rel','force','trade','ally','spy','red','base','war'].includes(k))delete w[k]
  storeGame()
 })
 await p.reload();await p.waitForFunction(()=>ready);await p.evaluate(()=>{paused=true})
 assert.deepEqual(await p.evaluate(()=>[s.turn,s.gold,ruler('BEL'),s.w.NLD.trade,s.w.FRA.ally]),[18,2321,'DEU',true,true])
 await p.locator('nav [data-go="arsenal"]').click()
 await p.locator('.classes button').nth(1).click()
 await p.locator('.armCard button').first().click()
 await shot('arsenal')
 assert(await p.evaluate(()=>s.tasks[0].key===6&&s.stock.iron===14&&s.tasks.length===1))
 await p.reload();await p.waitForFunction(()=>ready);await p.evaluate(()=>{paused=true})
 assert(await p.evaluate(()=>{for(let i=0;i<7;i++)dayTick();return s.arms[6]===1}))
 await p.keyboard.press('a')
 for(let i=0;i<13;i++)await p.locator('.classes button').nth(i).click()
 await p.locator('.armCard button').first().click()
 assert(await p.evaluate(()=>kit(s.home).count===0))
 await p.evaluate(()=>{
  start('DEU')
  for(let i=0;i<540;i++){dayTick();s.event=null;s.result=null;s.mood=90}
  paused=true;storeGame();show('log')
 })
 await p.locator('.worldStats button').nth(1).click()
 await shot('wars')
 for(let i=0;i<6;i++)await p.locator('#dialog .tabs').first().locator('button').nth(i).click()
 await p.evaluate(()=>{
  let id=other().find(i=>territoryOf(i).length>1)
  examine(id)
 })
 await shot('profile')
 await p.locator('.content button').filter({hasText:'Diplomatie'}).first().click()
 await p.keyboard.press('Escape')
 let checks=await p.evaluate(()=>{
  function check(t,msg){if(!t)throw Error(msg)}
  function click(t){
   let b=[...document.querySelectorAll('.content button')].find(x=>x.textContent.includes(t))
   check(b,'No '+t);b.click()
  }
  start('DEU')
  s.gold=999999;s.tech=technologies.map(x=>x[0]);for(let k of goods)s.stock[k]=9999
  show('arsenal')
  for(let i=0;i<12;i++){
   changeTab(i)
   for(let j=0;j<6;j++){
    document.querySelectorAll('.armCard button')[j].click()
    finishTask(s.tasks.shift())
   }
  }
  check(kit(s.home).count===72&&kit(s.home).deter>0,'all weapons')
  let u=kit(s.home,'FRA');issue('FRA',7);check(kit(s.home,'FRA').atk>u.atk,'counter')
  start('DEU')
  s.world.offers=[{id:'FRA',type:'trade',until:4}]
  show('log');click('Annehmen');check(s.w.FRA.trade,'deal')
  deal('POL','CZE','ally');let rel=s.w.CZE.rel;beginWar('POL',true)
  check(s.w.CZE.rel<rel&&s.w.CZE.alert,'reaction')
  s.w.CZE.force=200;foreignPolicy();check(s.w.CZE.war,'intervention')
  s.w.CZE.force=900;s.w.POL.force=4;annex('BEL',true)
  for(let j=0;j<25;j++)counterAdvance('CZE')
  check(ruler('BEL')==='CZE','territory lost')
  for(let j=0;j<25;j++)counterAdvance('CZE')
  check(s.result==='Hauptstadt gefallen','siege')
  start('DEU')
  occupy('FRA','BEL');occupy('FRA','LUX')
  gain({force:3000})
  selectCountry('BEL',false);show('army');changeTab(1)
  click('Erklären');click('Vorrücken')
  for(let j=0;j<50&&!s.w.BEL.owned;j++)advanceForces()
  check(s.w.BEL.owned&&s.w.FRA.war,'first battle')
  for(let goal of ['LUX','FRA']){
   launchOffensive('FRA',goal)
   for(let j=0;j<50&&!s.w[goal].owned;j++)advanceForces()
  }
  check(s.w.FRA.owned&&s.w.LUX.owned&&wars().length===0,'campaign')
  start('DEU');occupy('ITA','AUT');deal('ITA','FRA','trade');annex('ITA',true)
  check(s.w.AUT.owned&&!ties('FRA','trade').length,'treaty cleanup')
  return true
 })
 assert(checks);assert.deepEqual(errors,[]);console.log('Campaign and legacy saves verified')
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

