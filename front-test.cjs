const fs=require('node:fs'),assert=require('node:assert/strict')
const files=['data/packed','src/game','src/systems','src/arsenal','src/world','src/contracts','src/time','data/routes','src/navigation','src/operations']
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
 console.log('Verified all starts, orders, fronts, battles, peace, transport and save migration.')
}
