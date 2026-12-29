const fs=require('node:fs'),assert=require('node:assert/strict')
const files=['data/packed','src/game','src/systems','src/arsenal','src/world','src/contracts','src/time','data/routes','src/navigation','src/operations','src/plans','src/logistics','src/programs','src/industry','src/air','src/treasury','src/navy','src/taskforces']
new Function('assert','const window={};'+files.map(n=>fs.readFileSync(n+'.js','utf8')).join('\n;\n')+'\n;('+suite.toString()+')()')(assert)
function suite(){
 let seed=812
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 s=extend(fresh())
 for(let id of ids){
  assert(tiles[id].length>0,id)
  let a=extend(fresh(id))
  assert(a.armies.every(u=>regionAt(u.pos)===id))
  assert(a.fleets.every(u=>seaGrid[u.pos]===0))
 }
 let legacy=JSON.parse(JSON.stringify(s))
 delete legacy.armies;legacy.event=7;legacy.deck=[1,2]
 s=initWorld(legacy)
 assert.equal(s.event,null);assert(!s.deck)
 let [a,b,f]=formations()
 assert.equal(s.force,a.men+b.men)
 assert(course(a,centerCell('POL'),'POL'))
 let to=cell(0,56)
 assert.equal(course(f,to),'')
 assert(f.route.path.every(p=>seaGrid[p]===0))
 while(f.route)advanceForces()
 assert.equal(f.pos,to)
 assert(course(f,centerCell('DEU')))
 beginWar('POL',true)
 s.w.POL.force=32
 let gold=s.gold
 assert.equal(course(a,centerCell('POL'),'POL'),'')
 assert.equal(s.gold,gold-35)
 assert(!s.fronts.POL&&a.route.steps.length>1)
 let origin=a.pos
 for(let j=0;j<20&&!a.fight;j++)advanceForces()
 assert(a.fight&&a.pos!==origin)
 let front=s.fronts.POL,old=front.progress
 assert(old>0&&old<100)
 assert.equal(course(b,centerCell('POL'),'POL'),'')
 advanceForces()
 assert(front.progress>old)
 let saved=JSON.stringify(s)
 s=initWorld(JSON.parse(saved))
 assert.equal(s.fronts.POL.progress,front.progress)
 peaceWith('POL')
 assert(!s.fronts.POL&&!s.patrols.POL&&!s.defenses.POL)
 assert(s.armies.every(a=>!a.fight&&!a.route&&friendly(a.pos)))
 s=initWorld(JSON.parse(saved))
 for(let i=0;i<60&&!s.w.POL.owned;i++)advanceForces()
 assert(s.w.POL.owned&&s.tally.win===1)
 assert.equal(s.force,s.armies.reduce((n,a)=>n+a.men,0))
 s=extend(fresh('GBR'))
 beginWar('IRL',true)
 let ship=s.fleets[0]
 ship.ships=[4,0,0];ship.order=2
 navalBattle('IRL')
 let t=s.patrols.IRL
 assert.equal(course(ship,t.pos),'')
 assert(ship.route.path.every(q=>seaGrid[q]===0))
 for(let i=0;i<40&&t.hp>0;i++)advanceForces()
 assert(t.hp<=0&&ship.hull<100&&fleetSupport('IRL',2)>0)
 s=extend(fresh('JPN'))
 assert(course(s.armies[0],centerCell('DEU'),'DEU'))
 s.tech.push('fleet')
 beginWar('DEU',true)
 assert.equal(course(s.armies[0],centerCell('DEU'),'DEU'),'')
 assert(s.armies[0].route.air)
 peaceWith('DEU')
 assert(!s.armies[0].route)
 // Logistics, formation conservation, allied land corridors and veteran effects.
 s=extend(fresh('DEU'))
 let first=s.armies[0],initial=s.force
 let savedArmy=JSON.stringify(s)
 let preview=planCourse(first,centerCell('DEU'),'DEU')
 assert(preview.route&&preview.price===0);assert.equal(JSON.stringify(s),savedArmy)
 first.posture=2
 for(let d=0;d<4;d++)advanceForces()
 assert.equal(first.dig,40);assert(unitFactor(first,false)>1.65)
 assert(divideArmy(first))
 assert.equal(s.armies.length,3);assert.equal(s.armies.reduce((n,a)=>n+a.men,0),initial)
 assert(combineArmy(first));assert.equal(s.armies.length,2)
 annex('ESP',true);first.pos=centerCell('ESP')
 assert.equal(supplyLink(first).flow,0)
 s.w.FRA.ally=true
 assert(supplyLink(first).flow>0)
 s.w.FRA.ally=false
 let escort=s.fleets[0];escort.pos=portAt(first.pos);escort.order=1
 assert.equal(supplyLink(first).kind,'sea')
 escort.order=0
 s.w.ESP.base=1
 assert.equal(supplyLink(first).name,C.ESP.cap)
 first.supply=10
 let poor=unitFactor(first,true),funds=s.gold
 airdrop(first);airdrop(first)
 assert.equal(first.supply,60);assert.equal(s.gold,funds-60);assert(unitFactor(first,true)>poor)
 first.xp=70;assert.equal(rankOf(first),3)
 let previous=JSON.parse(JSON.stringify(s));delete previous.programs;delete previous.armies[0].supply;delete previous.records
 s=initWorld(previous);assert.equal(s.armies[0].supply,100);assert.equal(s.records.length,0)
 s=extend(fresh('DEU'))
 s.influence=500
 assert(!startProgram('energy'));assert(startProgram('works'));assert(!startProgram('corps'))
 s.days=s.focus.due-1;programDay();assert(!enacted('works'))
 s.days++;programDay();assert.equal(maxActions(),5)
 for(let branch of agendas)for(let [id] of branch.items)if(!enacted(id)){
  assert(startProgram(id));s.days=s.focus.due;programDay()
 }
 assert.equal(s.programs.length,9)
 assert(!startProgram('works'));assert(Number.isFinite(yields().gold))
 s=extend(fresh('DEU'));beginWar('POL',true);let before=s.w.POL.force
 let contact={goal:'POL',enemy:'POL',progress:40,days:2}
 enemyReserve(contact);let mobilized=s.w.POL.force
 enemyReserve(contact);assert(mobilized>before&&s.w.POL.force===mobilized)
 rememberBattle(contact,'Rückzug');rememberBattle(contact,'Rückzug')
 assert.equal(s.records.length,1)
 console.log('Verified starts, orders, fronts, battles, peace, transport, logistics, programs, AI reserves and save migration.')
}
