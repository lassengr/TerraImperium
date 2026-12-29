const fs=require('node:fs'),assert=require('node:assert/strict')
const files=['data/packed','src/game','src/systems','src/arsenal','src/world','src/contracts','src/time','data/routes','src/navigation','src/operations','src/plans','src/logistics','src/programs','src/industry','src/air','src/treasury','src/navy','src/taskforces']
new Function('assert','const window={};'+files.map(n=>fs.readFileSync(n+'.js','utf8')).join('\n;\n')+'\n;('+suite.toString()+')()')(assert)
function suite(){
 let seed=812
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const run=n=>{for(let i=0;i<n;i++){s.days++;advanceForces()}}
 const front=()=>[cell(13,53.35),cell(13.9,52.4),cell(13.9,51.25)]
 s=extend(fresh('DEU'))
 let p=newPlan()
 assert.equal(p.units.length,2)
 assert(drawPlanStroke(p,'line',[cell(0,40),cell(-4,41)]))
 assert.equal(drawPlanStroke(p,'line',front()),'')
 assert(drawPlanStroke(p,'arrow',[cell(13.9,52.4),cell(5,57)]))
 assert.equal(startPlan(p),'')
 run(25)
 assert.equal(p.status,'hold')
 assert.notEqual(s.armies[0].pos,s.armies[1].pos)
 let enemyLine={goal:'DEU',origin:centerCell('POL'),progress:0}
 assert(sectorBonus(s.armies[0],enemyLine)>1)
 assert.equal(newPlan().units.length,0)
 assert(course(s.armies[0],centerCell('DEU'),'DEU'))
 stopPlan(p)
 assert.equal(drawPlanStroke(p,'arrow',[cell(13.9,52.4),cell(18,52.5),cell(21,52.3),cell(24.2,52.4),cell(27,53)]),'')
 gain({force:350})
 assert.equal(startPlan(p),'')
 run(5)
 assert.equal(p.status,'wait');assert.equal(p.blockedBy,'POL')
 beginWar('POL',true);s.w.POL.force=20;s.gold=38
 run(1);assert.equal(p.status,'wait');assert.equal(s.gold,38)
 assert(s.armies.every(a=>!a.fight&&!a.route))
 s.gold=1000;run(1);assert.equal(s.gold,930)
 stopPlan(p);assert(!p.active);assert(s.armies.every(a=>!a.route&&!a.fight))
 assert.equal(startPlan(p),'')
 run(55)
 assert(s.w.POL.owned)
 assert.equal(p.blockedBy,'BLR');assert(!s.w.BLR.war)
 s=initWorld(JSON.parse(JSON.stringify(s)));p=s.plans[0]
 beginWar('BLR',true);s.w.BLR.force=16;run(60)
 assert(s.w.BLR.owned);assert.equal(p.status,'done');assert(!p.active)
 assert(s.armies.every(a=>!assignment(a)))
 s=extend(fresh('DEU'))
 let one=newPlan(s.armies[0]),two=newPlan(s.armies[1])
 for(let q of [one,two]){assert.equal(drawPlanStroke(q,'line',q===one?front():[cell(7.5,50),cell(7.6,48.5)]),'');assert.equal(startPlan(q),'')}
 run(20);assert([one,two].every(q=>q.status==='hold'))
 stopPlan(one);assert(two.active)
 console.log('Verified two concurrent lines, defensive positioning, pause, funding checks, successive objectives, neutrality and save/load.')
}
