const fs=require('node:fs'),assert=require('node:assert/strict')
const files=['data/packed','src/game','src/systems','src/arsenal','src/world','src/contracts','src/time','data/routes','src/navigation','src/operations','src/plans','src/logistics','src/programs','src/industry','src/air','src/treasury','src/navy','src/taskforces']
new Function('assert','const window={};'+files.map(n=>fs.readFileSync(n+'.js','utf8')).join('\n;\n')+'\n;('+suite.toString()+')()')(assert)
function suite(){
 let seed=301
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 function reset(){s=extend(fresh());return s.fleets}
 function blocked(...args){
  let before=JSON.stringify(s)
  assert(shipTransferProblem(...args))
  assert.equal(transferShip(...args),shipTransferProblem(...args))
  assert(JSON.stringify(s)===before,'Rejected transfers must have no side effects')
 }
 function refit(){
  let {price,days,reason}=refitOffer(0)
  assert.equal(reason,'')
  s.gold-=price.gold;s.stock.iron-=price.iron
  let t={kind:'refit',key:0,name:'Überholung · 1. Flotte',start:s.days,due:s.days+days,price}
  s.tasks.push(t)
  return t
 }

 let [a,b,c]=reset()
 blocked(0,0,0);blocked(0,1,1);blocked(0,3,0);blocked(0,1,-1);blocked(0,1,.5)
 let home=a.pos
 a.ships=[2,1,0];a.hull=35;a.order=2
 a.pos=cell(-30,20)
 let total=s.fleets.reduce((n,f)=>n+fleetStrength(f),0)
 assert.equal(transferShip(0,1,0),'')
 assert.equal(b.pos,a.pos);assert.equal(b.order,0)
 assert.equal(a.hull,35);assert.equal(b.hull,100)
 assert.equal(transferShip(0,1,0),'')
 assert.equal(a.hull,100);assert.equal(b.hull,35)
 assert.equal(transferShip(0,1,1),'')
 assert.equal(a.pos,home);assert.equal(a.order,0)
 assert.equal(b.hull,35)
 assert.equal(s.fleets.reduce((n,f)=>n+fleetStrength(f),0),total)
 assert.deepEqual(b.ships,[2,1,0])
 assert.equal(transferShip(1,2,0),'')
 c.hull=90
 blocked(1,2,0)
 assert.equal(transferShip(2,0,0),'')
 assert.equal(a.hull,90);assert.equal(c.hull,100);assert.equal(a.pos,b.pos)
 assert.equal(transferShip(0,2,0),'')
 assert.equal(c.hull,90);assert.equal(a.hull,100)
 c.hull=100;c.route={};blocked(1,2,0);delete c.route
 b.route={};blocked(1,2,0);delete b.route
 c.pos=cell(-20,20);blocked(1,2,0)
 c.pos=cell(-29,20);assert.equal(shipTransferProblem(1,2,0),'')
 // A land barrier cannot be crossed even if the destinations are close.
 const barrier=cell(-29.5,20)
 for(let j=-20;j<=20;j++)seaGrid[barrier+j*nx]=255
 blocked(1,2,0)
 for(let j=-20;j<=20;j++)seaGrid[barrier+j*nx]=0
 s.patrols.FRA={hp:10,pos:c.pos}
 assert(fleetInBattle(b));blocked(1,2,0)
 s.patrols.FRA.hp=0;assert.equal(shipTransferProblem(1,2,0),'')
 b.pos=cell(-179.7,5);c.pos=cell(179.7,5)
 assert.equal(shipTransferProblem(1,2,0),'')

 ;[a,b,c]=reset()
 assert(refitOffer(0).reason);assert(refitOffer(1).reason)
 a.hull=40;a.order=1;assert(refitOffer(0).reason)
 a.order=0;a.pos=cell(-30,20);assert(refitOffer(0).reason)
 a.pos=home
 let price=refitOffer(0).price.gold
 s.tech.push('yards');assert(refitOffer(0).price.gold<price)
 let t=refit()
 assert.equal(refitTask(a),t);assert(refitOffer(0).reason)
 blocked(0,1,0)
 s=initWorld(JSON.parse(JSON.stringify(s)));a=s.fleets[0]
 assert.equal(refitTask(a).due,t.due)
 for(let i=1;i<t.due;i++){
  dayTick()
  assert.equal(a.hull,40,'Passive repairs cannot run during refit')
 }
 dayTick()
 assert.equal(a.hull,100);assert.equal(refitTask(a),undefined)
 // One dock's interrupted repair must not cancel repairs or builds in others.
 ;[a,b,c]=reset()
 a.hull=31;b.ships[0]=1;b.hull=39
 refit()
 let other={kind:'refit',key:1,name:'2. Flotte',start:0,due:3,price:{gold:57,iron:2}}
 let ship={kind:'ship',key:0,extra:2,name:'Fregatte',start:0,due:3,price:{gold:120,iron:3,copper:1}}
 s.tasks.push(other,ship)
 blocked(1,2,0)
 a.order=1;checkRefits()
 assert.deepEqual(s.tasks,[other,ship])
 assert.equal(a.hull,31);assert.equal(b.hull,39)
 for(let i=0;i<3;i++)dayTick()
 assert.equal(a.hull,31);assert.equal(b.hull,100);assert.equal(c.ships[0],1)
 assert.equal(s.tasks.length,0)
 for(let reason of ['movement','order','battle']){
  ;[a]=reset();a.hull=17
  let gold=s.gold,iron=s.stock.iron
  t=refit()
  if(reason==='movement')a.route={}
  if(reason==='order')a.order=1
  if(reason==='battle')s.patrols.FRA={hp:5,pos:a.pos}
  checkRefits();checkRefits()
  assert.equal(refitTask(a),undefined)
  assert.equal(a.hull,17)
  assert.equal(s.gold,gold-Math.ceil(t.price.gold/2))
  assert.equal(s.stock.iron,iron-Math.ceil(t.price.iron/2))
 }
 console.log('Navy: guarded transfers, hull preservation, sea routes, repairs, cancellation, refunds and reload passed.')
}
