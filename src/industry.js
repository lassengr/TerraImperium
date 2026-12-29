// Industrial output is separate from ore reserves and the state project queue.
// One batch consumes its inputs once, when the first day of work starts.
const recipes={
 blocks:{name:'Baustoffe',plant:'Recyclinghof',icon:'bricks',color:'#f9c38b',days:10,power:1,inputs:{},qty:2,price:6,use:'Beschleunigt Bauprojekte, Stützpunkte und Minen.'},
 steel:{name:'Stahl',plant:'Stahlwerk',icon:'beam',color:'#afcce3',days:9,power:2,inputs:{iron:2},qty:3,price:13,use:'Für Maschinen, Fahrzeuge und die Marine. Beschleunigt den Schiffbau.'},
 polymer:{name:'Kunststoff',plant:'Raffinerie',icon:'molecule',color:'#71d4e5',days:8,power:1,inputs:{oil:1},qty:3,price:11,use:'Grundstoff für die Elektronik- und Konsumgüterindustrie.'},
 chips:{name:'Elektronik',plant:'Chipfabrik',icon:'chip',color:'#5ee4bf',days:10,power:2,inputs:{copper:1,polymer:1},qty:2,price:24,use:'Für Maschinen und Fahrzeuge. Liefert dem Labor zusätzliche Forschung.'},
 cells:{name:'Batterien',plant:'Zellfabrik',icon:'cell',color:'#9fdd7a',days:12,power:2,inputs:{lithium:1,cobalt:1},qty:3,price:26,use:'Für die Fahrzeugfertigung oder als Speicher im Stromnetz.'},
 tools:{name:'Maschinen',plant:'Maschinenbau',icon:'tools',color:'#aca9ff',days:12,power:2,inputs:{steel:2,chips:1},qty:2,price:42,use:'Erweitert den Maschinenpark. Beschleunigt die Rüstungsproduktion.'},
 wares:{name:'Konsumgüter',plant:'Montagewerk',icon:'crate',color:'#ffa68a',days:8,power:1,inputs:{polymer:1,steel:1},qty:4,price:12,use:'Versorge Haushalte, um die Zufriedenheit zu erhöhen.'},
 trucks:{name:'Fahrzeuge',plant:'Fahrzeugwerk',icon:'truck',color:'#e3aeeb',days:14,power:3,inputs:{steel:2,cells:1,chips:1},qty:2,price:60,use:'Motorisiere den Nachschub, um die Versorgungsreichweite zu erhöhen.'}
}
const products=Object.keys(recipes)
const productMap=fn=>Object.fromEntries(products.map(k=>[k,fn(k)]))
const millLedger=turn=>({turn,made:productMap(()=>0),sold:0,imports:0,revenue:0,orders:0})
function initIndustry(g){
 g.factory??={
  lines:productMap(k=>Number(k==='blocks')),work:productMap(()=>0),stock:productMap(()=>0),
  once:productMap(()=>false),sell:productMap(()=>false),sourcing:false,
  upgrades:{tools:0,cells:0,trucks:0},delivered:[],history:[],month:millLedger(g.turn)
 }
 g.factory.sites??={}
}
const districtTypes={
 heavy:{name:'Schwerindustrie',icon:'beam',outputs:['steel','tools'],local:['iron']},
 chemical:{name:'Chemiepark',icon:'molecule',outputs:['polymer','wares'],local:['oil']},
 precision:{name:'Elektrotechnik',icon:'chip',outputs:['chips','cells'],local:['copper','lithium','cobalt']},
 transit:{name:'Logistikzentrum',icon:'truck',outputs:['blocks','trucks'],local:['bullion']}
}
const districtYield=(id,d)=>districtTypes[d].local.some(k=>deposit(id,k))?2:1
function districtBonus(k){
 let bonus=0
 for(let [id,d] of Object.entries(s.factory.sites)){
  if(s.w[id].owned&&districtTypes[d].outputs.includes(k))bonus+=districtYield(id,d)
 }
 return Math.min(2,bonus)
}
const millRate=k=>4+Number(has('automation'))+districtBonus(k)
const industrialLevel=id=>s.w[id].owned?s.levels.industry:Math.floor(s.w[ruler(id)].industry)
const millCapacity=()=>3+s.levels.industry+s.factory.upgrades.tools
const gridCapacity=()=>6+s.levels.energy*3+2*s.factory.upgrades.cells
const millStock=k=>recipes[k]?s.factory.stock[k]:s.stock[k]
const millName=k=>recipes[k]?.name||resources[k][0]
const millPrice=k=>Math.floor(recipes[k].price*(100+Math.min(20,s.levels.market*4)+(has('exchange')?10:0))/100)
const millDays=(k,n=s.factory.lines[k])=>Math.ceil((recipes[k].days*4-s.factory.work[k])/(millRate(k)*Math.max(n,1)))
function millLoad(lines=s.factory.lines){
 let count=0,power=0
 for(let k of products){count+=lines[k];power+=lines[k]*recipes[k].power}
 return {count,power}
}
function lineLimit(k,lines=s.factory.lines){
 let {count,power}=millLoad(lines)
 return count>=millCapacity()?'Alle Linien belegt':power+recipes[k].power>gridCapacity()?'Zu wenig Strom':''
}
function setLines(k,n){
 if(!recipes[k]||!Number.isInteger(n)||n<0)return false
 let next={...s.factory.lines,[k]:n},u=millLoad(next)
 if(u.count>millCapacity()||u.power>gridCapacity())return false
 s.factory.lines=next
 return true
}
const schedules={
 'Aufbau':['blocks','steel','blocks','steel'],
 'Konsum':['steel','polymer','wares','wares'],
 'Technik':['polymer','chips','steel','tools'],
 'Mobilität':['steel','polymer','chips','cells','trucks']
}
function setSchedule(name){
 let lines=productMap(()=>0)
 for(let k of schedules[name]||[]){
  if(lineLimit(k,lines))return false
  lines[k]++
 }
 s.factory.lines=lines;s.factory.once=productMap(()=>false)
 return true
}
function millSupply(k){
 let f=s.factory,amount=0,missing=''
 if(!f.work[k])for(let [id,n] of Object.entries(recipes[k].inputs)){
  let need=n-millStock(id)
  if(need<=0)continue
  if(recipes[id]||!f.sourcing||active('embargo')){missing=id;break}
  amount+=need*s.prices[id]
 }
 return {amount,missing,blocked:missing?millName(missing)+' fehlt':amount&&s.gold-amount<250?'Geldreserve erreicht':''}
}
function millSale(k,n){
 let f=s.factory
 if(active('embargo')||!Number.isInteger(n)||n<1||n>f.stock[k])return false
 let revenue=n*millPrice(k)
 f.stock[k]-=n;f.month.sold+=n;f.month.revenue+=revenue;s.gold+=revenue
 return true
}
function industrialDay(){
 let f=s.factory
 for(let k of products){
  if(!f.lines[k])continue
  let r=recipes[k],labor=f.lines[k]*millRate(k)
  while(labor>0){
   if(!f.work[k]){
    let {amount,blocked}=millSupply(k)
    if(blocked)break
    // Only the deficit in raw materials is purchased. Intermediate goods must be made.
    s.gold-=amount;f.month.imports+=amount
    for(let [id,n] of Object.entries(r.inputs)){
     let bag=recipes[id]?f.stock:s.stock
     bag[id]=Math.max(0,bag[id]-n)
    }
   }
   let used=Math.min(labor,r.days*4-f.work[k])
   labor-=used;f.work[k]+=used
   if(f.work[k]<r.days*4)break
   f.stock[k]+=r.qty;f.month.made[k]+=r.qty;f.work[k]=0
   if(f.once[k]){f.once[k]=false;f.lines[k]=0;break}
  }
 }
 for(let k of products)if(f.sell[k]&&f.stock[k]>10)millSale(k,f.stock[k]-10)
}
function industrialMonth(){
 let f=s.factory
 f.history.unshift(f.month);f.history.length=Math.min(11,f.history.length)
 f.month=millLedger(s.turn+1);f.delivered=[]
}
function millOrders(){
 // A country's order stays the same throughout the month, including after reload.
 return partners().filter(id=>!s.w[id].war&&!s.factory.delivered.includes(id)).slice(0,3).map(id=>{
  let i=ids.indexOf(id)+s.turn,k=products[i%products.length],qty=2+i%3
  return {id,k,qty,value:Math.ceil(millPrice(k)*qty*1.5)}
 })
}
function millDeliver(id){
 let o=millOrders().find(x=>x.id===id),f=s.factory
 if(!o||active('embargo')||f.stock[o.k]<o.qty)return false
 f.stock[o.k]-=o.qty;f.month.sold+=o.qty;f.month.orders++;f.month.revenue+=o.value
 s.gold+=o.value;f.delivered.push(id);s.w[id].rel=clamp(s.w[id].rel+4)
 log('market','Lieferung an '+C[id].n+' · +'+o.value+' Einnahmen')
 return true
}
const millProjects={build:'blocks',airfield:'blocks',airlift:'tools',district:'blocks',base:'blocks',mine:'blocks',weapon:'tools',ship:'steel'}
function expedite(t){
 let k=millProjects[t.kind]
 if(!k||!s.tasks.includes(t)||t.due<=s.days+1||s.factory.stock[k]<2)return false
 t.due=Math.max(s.days+1,t.due-4);s.factory.stock[k]-=2
 return true
}
const millUpgrades={
 tools:['Werkzeugpark','+1 Fertigungslinie',3],
 cells:['Netzspeicher','+2 Stromkapazität',3],
 trucks:['Motorlogistik','+400 km Versorgungsreichweite',2]
}
function upgradeMill(k){
 let f=s.factory,n=f.upgrades[k],cost=millUpgrades[k][2]*(1+n)
 if(n>=4||f.stock[k]<cost)return false
 f.stock[k]-=cost;f.upgrades[k]++
 return true
}
function allocateGoods(k){
 let f=s.factory
 if(!['wares','chips'].includes(k)||f.stock[k]<2||(k==='wares'&&s.mood>=100))return false
 f.stock[k]-=2;gain(k==='wares'?{mood:4}:{science:15})
 return true
}
