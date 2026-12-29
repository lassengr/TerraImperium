const fs=require('node:fs'),assert=require('node:assert/strict')
const files=['data/packed','src/game','src/systems','src/arsenal','src/world','src/contracts','src/time','data/routes','src/navigation','src/operations','src/plans','src/logistics','src/programs','src/industry','src/air','src/treasury','src/navy','src/taskforces']
new Function('assert','const window={};'+files.map(n=>fs.readFileSync(n+'.js','utf8')).join('\n;\n')+'\n;('+suite.toString()+')()')(assert)
function suite(){
 let seed=501
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const reset=()=>{s=extend(fresh('DEU'));return s.air.wings[0]}
 const copy=g=>JSON.parse(JSON.stringify(g))
 const reload=()=>{s=initWorld(copy(s))}
 const fly=n=>{for(let i=0;i<n;i++){s.days++;airDay()}}
 function deny(w,kind,id){
  const before=JSON.stringify(s)
  assert(launchWing(w,kind,id),kind+' should not launch in '+id)
  assert.equal(JSON.stringify(s)===before,true,'Refusing a flight changed the campaign')
 }

 // A pre-air-force campaign gets one home wing and keeps its aircraft, including duplicates.
 reset()
 s.arms={0:1,18:2,20:1,42:1}
 delete s.air;delete s.researchGoal
 reload();reload()
 assert.equal(s.researchGoal,'')
 assert.deepEqual(airBases(),['DEU'])
 assert.deepEqual(s.air.wings.map(w=>w.type),['home',18,18,20])
 finishTask({kind:'weapon',key:21})
 finishTask({kind:'airlift',name:'Transportstaffel'})
 assert.deepEqual(s.air.wings.slice(-2).map(w=>w.type),[21,'cargo'])
 assert.equal(new Set(s.air.wings.map(w=>w.id)).size,s.air.wings.length)
 let scout=s.air.wings[1]
 deny(scout,'support','POL');deny(scout,'recon','POL');deny(scout,'patrol','DEU')
 assert.equal(wars().length,0)
 beginWar('POL',true)
 issue('POL',20);issue('POL',42)
 assert.equal(s.air.wings.length,6,'Foreign aircraft cannot join the player')
 assert.equal(launchWing(scout,'recon','POL'),'')
 retire(s.home,18)
 assert(s.air.wings.includes(scout),'Retire an idle wing first')
 fly(1)
 assert(airIntel('POL'));assert(!airIntel('FRA'))
 assert(scout.readiness<94,'Air opposition should increase wear')
 retire(s.home,18);assert(!s.air.wings.includes(scout));deny(scout,'recon','POL')
 fly(14);assert(airIntel('POL'));fly(1);assert(!airIntel('POL'))

 // Compare two copies of the same campaign at the instant an army reaches the frontier.
 reset();beginWar('POL',true)
 let army=s.armies[0]
 assert.equal(course(army,centerCell('POL'),'POL'),'')
 for(let i=0;i<30&&army.route;i++)movement(army)
 assert.equal(army.fight,'POL')
 let state=copy(s)
 for(let kind of ['support','patrol']){
  let compare=enabled=>{
   s=initWorld(copy(state))
   let w=s.air.wings[0],id=kind==='support'?'POL':s.home
   if(enabled)assert.equal(launchWing(w,kind,id,true),'')
   assert.equal(airSupport(id,kind),0,'No bonus before arrival')
   advanceForces()
   return [s.fronts.POL.power,s.defenses.POL.guard]
  }
  let plain=compare(false),boosted=compare(true)
  assert.deepEqual(boosted.map((n,i)=>n-plain[i]),kind==='support'?[12,0]:[0,12])
  if(kind==='support'){
   peaceWith('POL');let fuel=s.stock.oil
   assert.equal(airSupport('POL','support'),0)
   fly(16);assert.equal(s.air.wings[0].order,null);assert.equal(s.stock.oil,fuel)
  }
 }

 // Overlapping attacks are capped. Heavy air opposition forces an early return.
 reset();beginWar('POL',true)
 for(let i=0;i<6;i++)issue('POL',42)
 for(let i=0;i<3;i++){
  issue(s.home,23)
  assert.equal(launchWing(s.air.wings.at(-1),'support','POL'),'')
 }
 fly(1);assert.equal(airSupport('POL','support'),85)
 assert.equal(airSupport('FRA','support'),0)
 fly(5);assert.equal(airSupport('POL','support'),0)
 assert(s.air.wings.slice(1).every(w=>w.order.phase==='back'))

 // A transport supplies only units assigned to the destination and leaves airdrop cooldowns alone.
 s=initWorld(copy(state))
 finishTask({kind:'airlift',name:'Transportstaffel'})
 let cargo=s.air.wings.at(-1),[front,home]=s.armies
 front.supply=home.supply=30;front.morale=70;front.airdrop=9
 deny(cargo,'supply','FRA');deny(cargo,'support','POL')
 assert.equal(launchWing(cargo,'supply','POL'),'')
 fly(1)
 assert.deepEqual([front.supply,front.morale,front.airdrop,home.supply],[38,72,9,30])
 peaceWith('POL');fly(1);assert.equal(front.supply,38)

 // Readiness and fuel control both explicit launches and automatic repeats.
 let wing=reset()
 deny(wing,'patrol','FRA');deny(wing,'move','DEU')
 wing.readiness=59;deny(wing,'patrol','DEU');wing.readiness=60
 s.stock.oil=0;deny(wing,'patrol','DEU');s.stock.oil=1
 assert.equal(launchWing(wing,'patrol','DEU',true),'')
 deny(wing,'patrol','DEU')
 fly(6);assert.equal(airSupport('DEU','patrol'),12)
 fly(1);assert.equal(airSupport('DEU','patrol'),0)
 fly(1);assert.equal(wing.order.phase,'ready')
 fly(10);assert.equal(wing.sorties,1);assert.equal(s.stock.oil,0)
 s.stock.oil=2;fly(1)
 assert.equal(wing.sorties,2);assert.equal(s.stock.oil,1)
 fly(1);recallWing(wing);fly(14)
 assert.equal(wing.order,null);assert.equal(wing.sorties,2)

 // A long journey can be cancelled in flight or resumed from a save.
 wing=reset()
 beginWar('USA',true);deny(wing,'support','USA')
 peaceWith('USA')
 release('USA',s.home);deny(wing,'move','USA')
 finishTask({kind:'airfield',key:'USA',name:'Flugplatz'})
 let km=flightKm(wing,'USA'),cost=1+Math.floor(km/2400)
 assert(cost>1);s.stock.oil=cost-1;deny(wing,'move','USA')
 s.stock.oil=2*cost
 assert.equal(launchWing(wing,'move','USA',true),'')
 assert.equal(s.stock.oil,cost);assert.equal(wing.order.repeat,false)
 fly(2);recallWing(wing);fly(2);assert.equal(wing.base,s.home);assert.equal(wing.order,null)
 assert.equal(launchWing(wing,'move','USA'),'')
 fly(1);reload();wing=s.air.wings[0]
 assert.equal(wing.order.days,1);assert.equal(s.stock.oil,0)
 fly(wing.order.leg-1)
 assert.equal(wing.base,'USA');assert.equal(wing.order,null)
 finishTask({kind:'airfield',key:'USA',name:'Ausbau'})
 assert.equal(airRange(wing),1860)
 s.tech.push('air');assert.equal(airRange(wing),2325)
 release('USA','USA')
 assert.equal(wing.base,s.home);assert.equal(wing.readiness,0)
 finishTask({kind:'airfield',key:'USA',name:'Verlorener Flugplatz'})
 assert.deepEqual(airBases(),[s.home]);fly(5);assert.equal(wing.readiness,60)

 // Automatic research must respect capacity, cost, prerequisites and existing work.
 reset();s.researchGoal='air'
 const chain=['radar','fleet','signals','armor','air']
 assert.deepEqual(missingTech(),chain)
 s.science=64;pursueResearch()
 assert.equal(s.tasks.length,0);assert.equal(s.science,64)
 s.science=1000;s.tasks=Array.from({length:maxActions()},()=>({kind:'build',key:'industry'}))
 pursueResearch();assert(!activeResearch('radar'));assert.equal(s.science,1000)
 s.tasks=[]
 let points=s.science
 for(let k of chain){
  pursueResearch();reload();pursueResearch()
  let task=activeResearch(k)
  assert(task);assert.equal(s.tasks.length,1)
  points-=techIndex[k][3]
  assert.equal(s.science,points);assert.equal(task.due-task.start,techDays(techIndex[k][3]))
  s.days=task.due;finishTask(s.tasks.pop())
 }
 pursueResearch();assert.equal(s.researchGoal,'');assert.equal(s.tasks.length,0)
 assert.deepEqual(s.tech,chain)
 // Exercise the real daily scheduler rather than only its helpers.
 reset();s.science=200;s.researchGoal='automation'
 dayTick();assert(activeResearch('grid'));assert(!activeResearch('automation'))
 for(let j=0;j<30;j++)dayTick()
 assert.deepEqual(s.tech,['grid','automation']);assert.equal(s.researchGoal,'')
 assert.equal(s.science,40,'200 initial + 10 monthly - 50 - 120')
 console.log('Air wings, campaigns, combat effects, supply, orders, fuel and research plans passed.')
}
