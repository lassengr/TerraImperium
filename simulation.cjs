const fs=require('fs'), assert=require('node:assert')
const core=['data/packed','src/game','src/systems','src/arsenal','src/world','src/contracts','src/time','data/routes','src/navigation','src/operations','src/plans','src/logistics','src/programs','src/industry','src/air','src/treasury','src/navy','src/taskforces'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n;\n')
new Function('assert','const window={};'+core+'\n;('+suite.toString()+')()')(assert)
function suite(){
 let seed=137
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 function check(){
  assert.equal(own().length+other().reduce((n,i)=>n+territoryOf(i).length,0),ids.length)
  for(const id of ids){
   let w=s.w[id]
   assert.equal(ruler(w.owner),w.owner)
   assert.equal(w.owned,w.owner===s.home)
   assert(!w.war||!w.trade&&!w.ally)
   if(!independent(id))assert(!w.war&&!w.trade&&!w.ally)
   assert(Number.isFinite(w.money)&&Number.isFinite(w.force))
  }
  for(const e of relations()){
   assert(e.a!==e.b&&independent(e.a)&&independent(e.b))
   assert(!e.war||(!e.trade&&!e.ally&&ruler(e.war.goal)===e.war.to))
  }
 }
 for(const i of ['DEU','USA','SMR']){
  s=extend(fresh(i));let now=Date.now()
  for(let turn=1;turn<=120;turn++){
   // Isolate foreign policy from player intervention and domestic events.
   for(let d=0;d<30;d++){dayTick();assert.equal(s.event,null);s.result=null;s.mood=90}
   if([1,5,12,25,60,120].includes(turn)){
    check()
    let x=empireIndex()
    let strongest=Object.keys(x).sort((a,b)=>x[b].lands.length-x[a].lands.length)[0]
    console.log(i,turn,other().length,'independent',s.world.conquests,'conquests',relations().filter(e=>e.trade).length,'routes',relations().filter(e=>e.ally).length,'pacts',relations().filter(e=>e.war).length,'wars',strongest,x[strongest].lands.length,'lands',Date.now()-now+'ms')
   }
  }
  assert(s.world.conquests>0&&s.world.volume>0&&relations().some(e=>e.ally))
  other().forEach(i=>annex(i,true));checkEnd();assert.equal(s.result,'Sieg');check()
 }
}
