const fs=require('node:fs'),assert=require('node:assert/strict')
const files=['data/packed','src/game','src/systems','src/arsenal','src/world','src/contracts','src/time','data/routes','src/navigation','src/operations','src/plans','src/logistics','src/programs','src/industry','src/air','src/treasury','src/navy','src/taskforces']
new Function('assert','const window={};'+files.map(n=>fs.readFileSync(n+'.js','utf8')).join('\n;\n')+'\n;('+suite.toString()+')()')(assert)
function suite(){
 let seed=192
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 function checkTotals(){
  const y=yields(),rows=treasuryLines(y)
  let total=entries=>entries.reduce((n,r)=>n+r[2],0)
  assert.equal(total(rows.income),y.income+y.trade)
  assert.equal(total(rows.costs),y.upkeep)
  assert.equal(total(rows.income)-total(rows.costs),y.gold)
 }
 s=extend(fresh())
 let before=yields(),cash=s.gold
 assert.equal(programBudget(),0)
 assert.equal(bondPayment(),0)
 assert(!setBudget('science',4));assert(!setBudget('influence',-1));assert(!setBudget('other',1))
 assert(setBudget('science',2));assert(setBudget('influence',3))
 assert.equal(yields().science,before.science+16)
 assert.equal(yields().influence,before.influence+12)
 assert.equal(yields().gold,before.gold-114)
 assert.equal(s.gold,cash)
 checkTotals()
 for(let i=0;i<5;i++)dayTick()
 let old=JSON.parse(JSON.stringify(s))
 delete old.treasury
 old=initWorld(old)
 assert.equal(old.treasury.current.day,6)
 assert.equal(old.treasury.current.opening,s.gold)
 let posted=s.gold-cash
 assert.equal(treasuryBalance().posted,posted)
 gain({gold:165})
 assert(issueBond());assert(!issueBond());assert.equal(bondPayment(),0)
 assert.equal(treasuryBalance().extra,525)
 s=initWorld(JSON.parse(JSON.stringify(s)))
 assert.equal(treasuryBalance().extra,525)
 while(s.turn===1)dayTick()
 assert.equal(bondPayment(),42)
 let row=s.treasury.history[0]
 assert.equal(row.closing,row.opening+row.posted+row.extra)
 assert.equal(row.extra,525)
 let paid=0
 for(let i=0;i<10;i++){
  assert.equal(s.treasury.bond.left,10-i)
  paid+=bondPayment()
  treasuryMonth();s.turn++
 }
 assert.equal(paid,420);assert.equal(s.treasury.bond,null);assert.equal(bondPayment(),0)
 s.tax=2;s.law=2;s.stance=1;s.gov=1;s.mood=30
 s.tech.push('eff','bank','convoy','fusion','automation')
 s.programs.push('energy','customs')
 s.w.FRA.trade=true;s.w.BEL.trade=true;s.w.POL.war=true
 s.fleets[0].order=1;s.levels.industry=5;s.levels.market=2
 issue(s.home,18);checkTotals()
 s.timers.embargo=2;checkTotals()
 for(let i=0;i<13;i++){treasuryMonth();s.turn++}
 assert.equal(s.treasury.history.length,11)
 console.log('Treasury: rates, cash history, old saves, grants, debt, tariffs and embargo verified.')
}
