const fs=require('node:fs'),assert=require('node:assert/strict')
const files=['data/packed','src/game','src/systems','src/arsenal','src/world','src/contracts','src/time','data/routes','src/navigation','src/operations','src/plans','src/logistics','src/programs','src/industry','src/air','src/treasury','src/navy','src/taskforces']
new Function('assert','const window={};'+files.map(n=>fs.readFileSync(n+'.js','utf8')).join('\n;\n')+'\n;('+suite.toString()+')()')(assert)
function suite(){
 let seed=501
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const all=['land-1','land-2','sea-0','wing-1']
 const snapshot=()=>JSON.stringify(s)
 const reload=()=>{s=initWorld(JSON.parse(snapshot()));return s.taskForces[0]}
 const run=n=>{for(let i=0;i<n;i++){s.days++;advanceForces()}}
 function reset(chief=0,keys=all){
  s=extend(fresh('DEU'));s.w.NLD.war=true;s.w.NLD.force=10
  let g=saveForce({name:'Liberte',keys,chief})
  assert.equal(g.id,1)
  return g
 }
 function reject(g,id){
  let before=snapshot()
  assert(startMission(g,id))
  assert.equal(snapshot()===before,true,'A rejected operation changed the world')
 }
 let g=reset()
 delete s.taskForces;delete s.afterAction;delete s.forceSerial
 reload()
 assert.deepEqual(s.taskForces,[])
 assert.equal(s.forceSerial,0)
 g=reset()
 assert.equal(typeof saveForce({name:'Doppelt',keys:['land-1']}),'string')
 assert.equal(typeof saveForce({name:'Leer',keys:[]}),'string')
 assert.equal(forceName('A</b> "B"'),'Ab B')
 reject(g,'BEL')
 s.gold=69;reject(g,'NLD');s.gold=1200
 s.stock.oil=0;reject(g,'NLD');s.stock.oil=15
 s.air.wings[0].readiness=45;reject(g,'NLD');s.air.wings[0].readiness=100
 s.w.JPN.war=true;reject(g,'JPN');s.w.JPN.war=false
 let p=newPlan(s.armies[0]);reject(g,'NLD');s.plans=[]
 assert.equal(coastalCell('AUT'),-1)
 s.w.AUT.war=true
 assert.equal(prepareMission(g,'AUT').orders[2].role,'reserve')
 s.w.AUT.war=false

 assert.equal(startMission(g,'NLD',true),'')
 let arrival=g.op.arrival
 assert.equal(s.gold,1130);assert.equal(s.stock.oil,14)
 assert(!disbandForce(g))
 assert(!divideArmy(s.armies[0]))
 assert(course(s.armies[0],centerCell('DEU'),'DEU'))
 assert(shipTransferProblem(0,1,0))
 assert(refitProblem(s.fleets[0]))
 assert(launchWing(s.air.wings[0],'patrol','DEU'))
 assert(!newPlan().units.length)
 s.plans=[]
 run(2);g=reload();run(arrival-3)
 assert(!s.fronts.NLD)
 run(1)
 assert(s.armies.every(a=>a.fight==='NLD'))
 assert.equal(s.fronts.NLD.air,12)
 assert(fleetSupport('NLD',2)>0)
 addWing(s,'cargo')
 g=reload()
 run(11)
 assert(!g.op&&s.w.NLD.owned)
 assert.equal(s.afterAction[0].outcome,'Ziel erobert')
 assert(s.afterAction[0].losses>0)
 assert(!onDuty(s.armies[0]))
 assert.equal(s.fleets[0].order,0)

 g=reset(1)
 assert.equal(startMission(g,'NLD'),'')
 assert.equal(g.op.orders[2].due+g.op.orders[2].days,g.op.arrival-2)
 let paid=g.op.orders.filter(o=>o.launched).reduce((n,o)=>n+(o.cost||0),0)
 peaceWith('NLD')
 assert(!g.op)
 assert.equal(s.afterAction[0].outcome,'Waffenruhe')
 assert.equal(s.gold,1200-paid)
 assert.equal(s.stock.oil,15)
 assert(!s.armies.some(a=>a.route||a.fight))

 g=reset(2)
 assert.equal(startMission(g,'NLD',true,0,40),'')
 assert(g.op.orders.every(o=>o.launched))
 s.armies[0].morale=35
 run(1)
 assert(!g.op);assert.equal(s.afterAction[0].outcome,'Rückzug wegen Moral')
 assert(!s.armies.some(a=>a.route||a.fight))
 assert(!s.fleets[0].route&&!s.air.wings[0].order?.repeat)

 g=reset(0,['land-1','wing-1'])
 let h=saveForce({name:'Triton',keys:['land-2','sea-0'],chief:1})
 assert.equal(startMission(g,'DEU',true,30),'')
 assert.equal(startMission(h,'NLD'),'')
 run(2);finishMission(h)
 assert(g.op&&onDuty(s.armies[0])===g)
 s.factory.stock.trucks=2;s.armies[0].supply=5
 assert(sendConvoy(g));assert(!sendConvoy(g))
 assert.equal(s.factory.stock.trucks,1)
 g=reload();run(10)
 assert.equal(g.op.convoy,0)
 assert(s.armies[0].supply>50)
 run(25)
 assert(!g.op);assert.equal(s.afterAction[0].outcome,'Sicherung abgeschlossen')
 assert(s.afterAction[0].sorties>1)
 assert.equal(s.afterAction[0].trucks,1)
 assert.equal(s.afterAction[0].oil,15-s.stock.oil)
 assert(disbandForce(g));assert.equal(s.armies.length,2)

 g=reset()
 addWing(s,'cargo')
 g=saveForce({...g,keys:[...all,'wing-2']})
 assert.equal(startMission(g,'NLD'),'')
 run(g.op.arrival);assert(!s.air.wings[1].order)
 run(1);assert.equal(s.air.wings[1].order.kind,'supply')
 let after=s.stock.oil
 finishMission(g)
 assert.equal(s.stock.oil,after)
 assert(!s.fronts.NLD)
 console.log('Task forces: migration, staging, conflicts, resource reservations, defense, convoy, supply, retreat, peace, conquest and reload verified.')
}
