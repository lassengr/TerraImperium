const resources={
 oil:['Erdöl','drop',16,'#ffc460','USA SAU RUS','CAN IRN CHN IRQ BRA ARE KWT KAZ NOR MEX NGA QAT','ARG LBY DZA VEN AGO OMN COL GUY IND GBR IDN AZE DNK DEU'],
 iron:['Eisenerz','gem',10,'#b3cde2','AUS BRA','CHN IND RUS IRN ZAF USA CAN UKR','KAZ SWE PER TUR CHL MRT MEX'],
 copper:['Kupfer','gem',14,'#f59d71','CHL COD PER','CHN USA IDN RUS AUS KAZ MEX ZMB','CAN POL IND'],
 lithium:['Lithium','bolt',26,'#67f0de','AUS CHL CHN','ZWE ARG BRA','CAN NAM PRT USA'],
 cobalt:['Kobalt','gem',24,'#81aaff','COD','IDN RUS','USA AUS CAN CUB MDG PNG PHL TUR'],
 bullion:['Gold','coins',32,'#ffde7d','CHN RUS AUS','CAN USA GHA KAZ MEX UZB','IDN PER ZAF BRA BFA COL MLI TZA']
}
const goods=Object.keys(resources)
function deposit(id,k){
 let i=resources[k].slice(4).findIndex(g=>g.split(' ').includes(id))
 return [6,3,1][i]||0
}
function deposits(id){return goods.filter(k=>deposit(id,k))}
function production(k){
 let native=own().reduce((v,i)=>v+deposit(i,k)*(1+(s.mines[i+k]||0)),0)
 return Math.floor(native*(has('drill')?1.5:1)*(has('refine')?1.4:1))+(active('embargo')?0:partners().filter(i=>territoryOf(i).some(j=>deposit(j,k))).length*(has('cargo')?2:1))
}
const governments=[
 ['Republik','+1 Zufriedenheit je Runde'],['Handelsliga','+20 % Steuern, −1 Zufriedenheit'],['Technokratie','+30 % Forschung, −3 Einfluss'],['Kaiserreich','+20 % Kampfstärke, +1 Spannung je Runde']
]
const cabinets=[
 ['Ausgleich','Keine Zuschläge'],['Wirtschaft','+15 % Steuern'],['Diplomatie','+7 Einfluss pro Runde'],['Verteidigung','+15 % Kampfstärke']
]
const fleets=['Heimatschutz','Handelsgeleit','Einsatzgruppe']
const shipTypes=[['Fregatte',120,12,{iron:3,copper:1}],['U-Boot',210,24,{iron:5,copper:2,lithium:1}],['Flugzeugträger',380,50,{iron:8,copper:4,cobalt:2}]]
function fleetStrength(f){return Math.round(f.ships.reduce((n,x,i)=>n+x*shipTypes[i][2],0)*(has('navy')?1.3:1))}
function fuel(){return s.fleets.reduce((n,f)=>n+((f.order||f.route)?Math.ceil(f.ships.reduce((a,b)=>a+b,0)/(has('fuel')?4:2)):0),0)}
function fleetBonus(order){return s.fleets.reduce((n,f)=>n+(f.order===order?fleetStrength(f):0),0)}
function groups(){
 return [['Arbeitnehmer',clamp(s.mood+8-10*s.tax+s.levels.health*4+(s.law==1?15:0))],['Unternehmen',clamp(s.mood+4-8*s.tax+3*partners().length+(s.stance==1?12:0))],['Wissenschaft',clamp(s.mood-13+4*s.levels.lab+(s.law==2?22:0)+s.tech.length)],['Streitkräfte',clamp(s.mood-10+bases().length*6+(s.stance==3?15:0)+Math.floor(s.force/10))]]
}
function extend(g){
 g.gov=0;g.law=0;g.mines={};g.stock={oil:15,iron:15,copper:10,lithium:5,cobalt:5,bullion:3}
 g.prices=Object.fromEntries(goods.map(k=>[k,resources[k][2]]))
 g.fleets=[{ships:[1,0,0],order:0},{ships:[0,0,0],order:0},{ships:[0,0,0],order:0}]
 return initWorld(g)
}
function worldTick(){
 for(let k of goods){
 s.stock[k]+=production(k)
 let disruption=Math.min(.35,relations().filter(e=>e.war&&(deposit(e.a,k)||deposit(e.b,k))).length*.04)
 let base=resources[k][2]*((k==='oil'?1+s.heat/140:1)+disruption)
 s.prices[k]=Math.max(3,Math.round((s.prices[k]*.56+base*.44)*(.81+.38*Math.random())))
 }
 if(s.stock.oil<fuel()){
 s.fleets.forEach(f=>{f.order=0;haltUnit(f)});log('drop','Treibstoffmangel! Alle Flotten stoppen.')
 }else s.stock.oil-=fuel()
 if(s.gov===3)gain({heat:1})
 if(groups().some(g=>g[1]<25)){gain({mood:-2});log('people','Proteste im Land. −2 Zufriedenheit.')}
}
const branches=['Industrie','Wissenschaft','Verteidigung','Diplomatie','Rohstoffe','Marine','Gesellschaft','Nachrichtendienst']
for(let [n,row] of [
 [['eff','Präzisionsbau','−25 % Truppenunterhalt'],['mass','Serienfertigung','+10 Truppen je Rekrutierung']],
 [['orbit','Orbitalstation','+25 Forschung je Runde'],['fusion','Kernfusion','+150 Steuern je Runde']],
 [['armor','Verbundpanzerung','Verluste bei Angriffen halbiert'],['air','Luftüberlegenheit','+35 % Angriffsstärke und Lufttransport']],
 [['summit','Gipfeltreffen','Gespräche bringen 20 mehr Vertrauen'],['accord','Weltföderation','Friedlicher Beitritt in ganzen Regionen']],
 [['drill','Tiefbohrung','+50 % Förderung'],['cargo','Frachtlogistik','Doppelte Vertragslieferungen'],['refine','Erzaufbereitung','+40 % Förderung'],['exchange','Rohstoffbörse','Verkauf zum vollen Marktpreis und +10 % für Fertigwaren'],['recycle','Recycling','Schiffbau braucht halb so viel Metall']],
 [['fuel','Hybridantrieb','Weniger Flottentreibstoff'],['navy','Flottenverbund','+30 % Flottenstärke'],['yards','Großwerften','Schiffe kosten 30 % weniger Geld'],['carrier','Trägerdoktrin','+50 % Expeditionsstärke der Flotten'],['convoy','Konvois','Doppelte Geleiteinnahmen']],
 [['housing','Wohnungsbau','+1 Zufriedenheit je Runde'],['media','Öffentlicher Rundfunk','+8 Einfluss je Runde'],['culture','Kulturaustausch','−3 Spannung je Runde'],['schools','Bildungsreform','+20 Forschung je Runde'],['utopia','Grundsicherung','+3 Zufriedenheit je Runde']],
 [['cover','Tarnidentitäten','+15 % Erfolgschance'],['agents','Agentenschule','Halbe Einsatzkosten'],['scan','Fernerkundung','Zeigt feindliche Stärke'],['deep','Tiefenaufklärung','Spionagenetz bringt +25 % Angriff'],['leak','Wissenstransfer','Doppelte Forschung bei Spionage']]
].entries()){
 let prev=['bank','gov','signals','union'][n]||''
 row.forEach(([id,name,desc],j)=>{technologies.push([id,name,['factory','science','shield','peace','gem','ship','people','spy'][n],[55,105,155,220,300][n<4?j+3:j],prev,desc]);prev=id})
}
const techRows=branches.map((_,i)=>i<4?[...technologies.slice(i*3,i*3+3),...technologies.slice(12+i*2,14+i*2)]:technologies.slice(20+(i-4)*5,25+(i-4)*5))
function economy(y){
 y.income=Math.round(y.income*(s.gov==1?1.2:1))+(has('fusion')?150:0)
 y.trade+=active('embargo')?0:fleetBonus(1)*(has('convoy')?2:1)
 y.upkeep+=kit(s.home).upkeep+s.fleets.reduce((n,f)=>n+Math.floor(fleetStrength(f)/5),0)+(s.law?40:0)-(has('eff')?Math.floor(s.force/24):0)
 if(enacted('energy')){y.income=Math.round(y.income*1.15);y.mood++}
 if(enacted('customs')&&!active('embargo'))y.trade+=partners().length*18
 if(enacted('envoys'))y.influence+=4
 if(enacted('academy'))y.science+=8+allies().length*4
 y.gold=y.income+y.trade-y.upkeep
 y.mood+=[1,-1,0,0][s.gov]+(s.law==1?3:0)+Number(has('housing'))+(has('utopia')?3:0)
 y.science=Math.round(y.science*(s.gov==2?1.3:1))+(has('orbit')?25:0)+(has('schools')?20:0)+(s.law==2?20:0)
 y.influence+=(has('media')?8:0)-(s.gov==2?3:0)
 return budgetYields(y)
}
