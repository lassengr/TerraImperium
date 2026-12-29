const fs=require('node:fs'),assert=require('node:assert/strict')
const files=['data/packed','src/game','src/systems','src/arsenal','src/world','src/contracts','src/time','data/routes','src/navigation','src/operations','src/plans','src/logistics','src/programs','src/industry','src/air','src/treasury','src/navy','src/taskforces']
new Function('assert','const window={};'+files.map(n=>fs.readFileSync(n+'.js','utf8')).join('\n;\n')+'\n;('+suite.toString()+')()')(assert)
function suite(){
 let seed=812
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 s=extend(fresh())

 const days=n=>{for(let i=0;i<n;i++)industrialDay()}
 let old=JSON.parse(JSON.stringify(s));delete old.factory
 s=initWorld(old)
 assert.equal(millCapacity(),4);assert.equal(gridCapacity(),6)
 const stockBefore={...s.stock},cashBefore=s.gold
 days(10)
 assert.equal(s.factory.stock.blocks,2);assert.deepEqual(stockBefore,s.stock);assert.equal(s.gold,cashBefore)
 assert(!setLines('steel',3));assert(!setLines('steel',-1));assert(!setLines('steel',.5))
 assert(setLines('steel',2))
 days(2);assert.equal(s.stock.iron,13)
 assert(setLines('steel',0));days(4);assert.equal(s.factory.work.steel,16)
 s=initWorld(JSON.parse(JSON.stringify(s)))
 assert(setLines('steel',2));s.factory.once.steel=true;days(3)
 assert.equal(s.stock.iron,13);assert.equal(s.factory.stock.steel,3)
 assert.equal(s.factory.lines.steel,0);assert.equal(s.factory.work.steel,0)
 let prev={...s.factory.lines}
 assert(!setSchedule('Technik'));assert.deepEqual(s.factory.lines,prev)
 assert(setSchedule('Konsum'));assert.equal(millLoad().power,5)
 days(20)
 assert(s.factory.stock.wares>=4)
 let mood=s.mood;assert(allocateGoods('wares'));assert.equal(s.mood,mood+4)
 assert(!allocateGoods('chips'))
 s=extend(fresh());setSchedule('Stopp')
 let f=s.factory
 s.stock.lithium=0;s.stock.cobalt=1
 assert(setLines('cells',1));days(1)
 assert.equal(s.stock.cobalt,1);assert.equal(f.work.cells,0)
 f.sourcing=true;s.gold=250+s.prices.lithium-1;days(1)
 assert.equal(f.month.imports,0)
 s.gold++;s.timers.embargo=2;days(1);assert.equal(f.month.imports,0)
 s.timers.embargo=0;days(1)
 assert.equal(f.month.imports,s.prices.lithium);assert.equal(s.gold,250);assert.equal(s.stock.cobalt,0)
 days(11);assert.equal(f.stock.cells,3);assert(upgradeMill('cells'));assert.equal(gridCapacity(),8)
 assert(!upgradeMill('cells'));assert(!setSchedule('Mobilität'))
 assert(setSchedule('Technik'));s.gold=3000;days(50)
 assert(f.stock.tools>=3);assert(upgradeMill('tools'));assert.equal(millCapacity(),5)
 assert(!setSchedule('Mobilität'))
 s.levels.energy++;assert(setSchedule('Mobilität'));days(65)
 assert(f.stock.trucks>=2);assert(upgradeMill('trucks'));assert.equal(f.upgrades.trucks,1)
 let task={kind:'weapon',due:s.days+6}
 s.tasks.push(task);f.stock.tools=6
 assert(expedite(task));assert.equal(task.due,s.days+2);assert(expedite(task));assert(!expedite(task))
 assert.equal(f.stock.tools,2);assert.equal(task.due,s.days+1)
 s.w.FRA.trade=true
 let order=millOrders()[0];assert.equal(order.id,'FRA')
 f.stock[order.k]=order.qty
 s.timers.embargo=1
 assert(!millDeliver('FRA'));assert(!millSale(order.k,1))
 s.timers.embargo=0
 let money=s.gold,rel=s.w.FRA.rel
 assert(millDeliver('FRA'));assert(!millDeliver('FRA'))
 assert.equal(s.gold,money+order.value);assert.equal(s.w.FRA.rel,rel+4);assert.equal(f.month.orders,1)
 setSchedule('Stopp');f.stock.blocks=15;f.sell.blocks=true;days(1)
 assert.equal(f.stock.blocks,10);assert.equal(f.month.revenue,order.value+5*millPrice('blocks'))
 industrialMonth();s.turn++
 assert.equal(f.history[0].orders,1);assert.equal(f.month.revenue,0);assert.equal(millOrders().length,1)
 for(let i=0;i<15;i++){industrialMonth();s.turn++}
 assert.equal(f.history.length,11)
 s=extend(fresh('SAU'))
 assert.equal(districtYield('SAU','chemical'),2);assert.equal(districtYield('SAU','precision'),1)
 finishTask({kind:'district',key:'SAU',extra:'chemical',name:'Chemiepark'})
 assert.equal(millRate('polymer'),6);assert.equal(millRate('chips'),4)
 s.tech.push('automation');assert.equal(millRate('polymer'),7);assert.equal(millDays('polymer'),5)
 finishTask({kind:'district',key:'FRA',extra:'heavy',name:'Schwerindustrie'})
 assert(!s.factory.sites.FRA)
 release('FRA',s.home);finishTask({kind:'district',key:'FRA',extra:'heavy',name:'Schwerindustrie'})
 assert.equal(districtBonus('steel'),1);release('FRA','FRA');assert.equal(districtBonus('steel'),0)
 s=extend(fresh());s.factory.once.blocks=true
 for(let j=0;j<31;j++)dayTick()
 assert.equal(s.turn,2);assert.equal(s.factory.history[0].made.blocks,2);assert.equal(s.factory.month.turn,2)
 console.log('Industry: migration, inputs, plans, capacity, upgrades, trading, embargo, sites, calendar and ledger passed.')
}
