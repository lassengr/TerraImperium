// A government owns its capital and zero or more provinces. Owners never point to a province.
const styles=['Expansion','Handel','Sicherheit','Forschung','Diplomatie']
const pickOne=a=>a[Math.floor(Math.random()*a.length)]
const byDistance=Object.fromEntries(ids.map(i=>[i,ids.filter(j=>j!==i).sort((a,b)=>distance(C[a],C[i])-distance(C[b],C[i]))]))
const materialsByLand=Object.fromEntries(ids.map(i=>[i,deposits(i)]))
const ruler=i=>s.w[i].owner
const territoryOf=i=>ids.filter(j=>ruler(j)===i)
const independent=i=>i!==s.home&&ruler(i)===i
const pairKey=(a,b)=>a<b?a+b:b+a
const relations=()=>Object.values(s.world.links)
const ties=(id,field)=>relations().filter(e=>e[field]&&(e.a===id||e.b===id)).map(e=>e.a===id?e.b:e.a)
const commonBorder=(a,b)=>byDistance[a].slice(0,10).includes(b)||byDistance[b].slice(0,10).includes(a)
function initWorld(g){
 initTime(g);initForces(g);initCommand(g);initIndustry(g);initAir(g);initTreasury(g);initTaskForces(g)
 if(g.world)return g
 g.arms={}
 g.world={links:{},offers:[],history:[],alarm:[],since:g.turn,conquests:0,volume:0}
 for(let id of ids){
  const w=g.w[id],profile=Math.floor(Math.random()*styles.length)
  Object.assign(w,{owner:w.owned?g.home:id,style:profile,money:70+strength(id),industry:1,research:0,arms:{},
   grudge:0,peaceUntil:0,pressure:0,plan:'Aufbau',last:'',exports:0,imports:0,turnover:0,alert:0})
 }
 return g
}
function pair(a,b){
 let key=pairKey(a,b)
 return s.world.links[key]??={a,b,trade:false,ally:false,war:null,until:0}
}
function headline(ic,msg,id,kind='world'){
 s.world.history.unshift({turn:s.turn,ic,msg,id,kind})
 s.world.history.length=Math.min(220,s.world.history.length)
 if(kind!=='trade'&&kind!=='pact')log(ic,msg)
 if(kind==='player'){
  s.world.alarm.unshift(msg)
  s.world.alarm.length=Math.min(s.world.alarm.length,5)
 }
}
function release(i,owner){
 // Sever treaties only if a government falls. A province cannot act independently.
 let w=s.w[i]
 if(w.owner===i){
  if(w.war)endConflict(i)
  for(let [key,e] of Object.entries(s.world.links))if(e.a===i||e.b===i)delete s.world.links[key]
  s.world.offers=s.world.offers.filter(o=>o.id!==i)
  if(s.request?.id===i)s.request=null
 }
 if(w.owned&&owner!==s.home)loseField(i)
 Object.assign(w,{owner,owned:owner===s.home,base:0,trade:false,ally:false,war:false,red:0,spy:0,pressure:0,alert:0})
 for(let e of relations())if(e.war?.goal===i)e.war.goal=borderlands(e.war.from,e.war.to)[0]
}
function borderlands(a,b){
 // Territory is taken one province at a time, with the seat of government last.
 let choices=territoryOf(b).filter(i=>i!==b)
 if(!choices.length)return [b]
 return choices.sort((i,j)=>distance(C[a],C[i])-distance(C[a],C[j]))
}
function frontTarget(id){
 let choices=borderlands(s.home,id)
 return choices.includes(s.w[id].objective)?s.w[id].objective:choices[0]
}
function occupy(attacker,region){
 let old=ruler(region)
 if(old===attacker||region===s.home||region===old&&territoryOf(old).length>1)return false
 let p=s.w[region],protectedLand=p.ally||p.trade||p.owned
 if(old===s.home){
  gain({mood:-8})
  for(let k of goods)delete s.mines[region+k]
 }
 release(region,attacker)
 s.world.conquests++
 let a=s.w[attacker]
 a.industry+=.5;a.money+=45;a.rel=clamp(a.rel-(protectedLand?24:3))
 let msg=C[attacker].n+' übernimmt '+C[region].n+(old!==region?' von '+(old===s.home?'dir':C[old].n):'')+'.'
 headline('flag',msg,region,protectedLand?'player':'conquest')
 return true
}
function foreignPower(i,enemy,offensive=false){
 let w=s.w[i],gear=kit(i,enemy)
 return Math.max(4,Math.round((w.force+(offensive?gear.atk:gear.def))*(w.red&&enemy===s.home?.6:1)))
}
function support(i,against){
 let bonus=0
 for(let friend of ties(i,'ally')){
  if(friend===against||s.world.links[pairKey(friend,against)]?.ally||against===s.home&&s.w[friend].ally)continue
  bonus+=Math.min(25,Math.ceil(s.w[friend].force*.22))
 }
 if(s.w[i].ally&&against!==s.home&&!s.w[against]?.ally)bonus+=Math.min(65,Math.round(garrison(against)*.18))
 return bonus
}
function incoming(i){
 return Math.round(foreignPower(i,s.home,true)*[.8,1,1.28][s.difficulty])
}
function respond(kind,id){
 let w=s.w[id],eventName={aid:'Entwicklungshilfe',trade:'Handelsvertrag',ally:'Bündnis',threat:'Ultimatum',spy:'Enttarnter Agent',war:'Kriegserklärung',peace:'Friedensvertrag',breach:'Vertragsbruch',arms:'Strategische Aufrüstung',invasion:'Eroberung'}[kind]
 const friendly=['aid','trade','ally','peace'].includes(kind)
 if(id!==s.home){
  w.grudge=clamp(w.grudge+({aid:-15,trade:-10,ally:-25,threat:35,spy:30,war:55,peace:-25,breach:40,invasion:35}[kind]||0))
  w.last=eventName+' · '+date(s.turn)
  if(kind==='aid')w.money+=85
 }
 let contacts=ties(id,'ally'),customers=ties(id,'trade'),rivals=ties(id,'war')
 let changes=0,first
 for(let i of other()){
  if(i===id||s.w[i].war)continue
  let v=s.w[i],partner=contacts.includes(i),local=commonBorder(id,i)
  let delta=0
  if(kind==='arms')delta=v.ally?1:local||v.style===2?-6:0
  else if(friendly){
   if(partner||customers.includes(i))delta=kind==='ally'?6:3
   else if(rivals.includes(i))delta=-10
   else if(local)delta=kind==='peace'?5:1
  }else if(partner)delta=kind==='war'?-30:-15
  else if(rivals.includes(i))delta=6
  else if(local||customers.includes(i))delta=kind==='war'||kind==='invasion'?-10:-4
  if(!delta)continue
  if(delta<0&&v.ally&&!partner)delta=Math.ceil(delta*.5)
  v.rel=clamp(v.rel+delta);v.grudge=clamp(v.grudge-delta)
  v.last=eventName+(id===s.home?'':' · '+C[id].n)+' · Vertrauen '+signed(delta)
  if(!first||Math.abs(delta)>Math.abs(first.delta))first={i,delta}
  changes++
  if(partner&&kind==='war'&&!v.ally&&v.peaceUntil<=s.turn)v.alert=Math.max(v.alert,4)
 }
 if(first)headline('peace',eventName+' · '+changes+' Reaktionen, darunter '+C[first.i].n+' ('+signed(first.delta)+' Vertrauen).',first.i,'reaction')
}
function deal(a,b,type,quiet=false){
 const e=pair(a,b)
 if(e.war||e.until>s.turn||e[type])return
 e[type]=true
 if(!quiet)headline(type==='trade'?'market':'peace',C[a].n+' und '+C[b].n+(type==='trade'?' eröffnen eine Handelsroute.':' schließen ein Schutzbündnis.'),a,type==='trade'?'trade':'pact')
}
function openFront(a,b){
 let e=pair(a,b)
 if(e.war||e.trade||e.ally||e.until>s.turn)return false
 e.war={from:a,to:b,goal:borderlands(a,b)[0],score:0,age:0}
 s.w[a].money-=45
 headline('military',C[a].n+' greift '+C[b].n+' an.',b,s.w[b].ally?'player':'war')
 return true
}
function closeFront(e,msg){
 e.war=null;e.until=s.turn+9
 if(msg)headline('peace',msg,e.b,'peace')
}
function battles(){
 for(let e of relations()){
  if(!e.war||!independent(e.a)||!independent(e.b))continue
  let f=e.war,{from:a,to:b}=f,A=s.w[a],B=s.w[b]
  f.goal=borderlands(a,b)[0]
  let offense=foreignPower(a,b,true)+Math.round(support(a,b)*.4)
  let guard=foreignPower(b,a)+support(b,a)
  let ratio=offense/guard
  f.age++
  f.score+=ratio*(.8+Math.random()*.4)>1?.1:-.1
  if(f.age%10===0){
  A.force=Math.max(4,A.force-Math.ceil(Math.min(guard,offense)*.05))
  B.force=Math.max(4,B.force-Math.ceil(Math.min(guard,offense)*.045))
  }
  if(f.score>=2.999){
   if(Math.random()<.5)armLoss(b)
   closeFront(e)
   occupy(a,f.goal)
  }else if(f.score<=-1.999||f.age>=70){
   if(f.score<0)armLoss(a)
   closeFront(e,C[a].n+' und '+C[b].n+' vereinbaren einen Waffenstillstand.')
  }
 }
}
function empireIndex(){
 let empires={}
 for(let i of other())empires[i]={lands:[],goods:new Set(),trade:[],ally:[],war:[]}
 for(let id of ids){
  let x=empires[ruler(id)]
  if(!x)continue
  x.lands.push(id)
  for(let k of materialsByLand[id])x.goods.add(k)
 }
 for(let e of relations())for(let k of ['ally','trade','war'])if(e[k]){
  empires[e.a][k].push(e.b);empires[e.b][k].push(e.a)
 }
 return empires
}
function commerce(empires){
 s.world.volume=0
 for(let i of Object.keys(empires)){
  let w=s.w[i]
  w.imports=0;w.exports=0;w.turnover=0
  if(w.trade&&!active('embargo'))w.turnover+=8
 }
 for(let e of relations()){
  if(!e.trade)continue
  let A=empires[e.a],B=empires[e.b],a=s.w[e.a],b=s.w[e.b]
  let out=[...A.goods].filter(k=>!B.goods.has(k)),back=[...B.goods].filter(k=>!A.goods.has(k))
  a.exports+=out.length;b.imports+=out.length;b.exports+=back.length;a.imports+=back.length
  e.flow=out.concat(back)
  e.value=4+e.flow.reduce((n,k)=>n+Math.ceil(s.prices[k]/8),0)
  a.turnover+=e.value;b.turnover+=e.value;s.world.volume+=e.value
 }
}
function invest(i,x){
 let w=s.w[i],military=w.war||x.war.length||w.alert
 let funds=Math.round((13+strength(i)*.15+w.industry*2+x.lands.length*6+w.turnover*.75)*(.94+s.difficulty*.06))
 w.net=funds-Math.floor(w.force*.13)-kit(i).upkeep
 w.money=Math.min(2000,w.money+w.net)
 if(w.money<0){
  w.money=0;w.force=Math.max(4,w.force-4);armLoss(i);w.plan='Haushalt sanieren';return
 }
 w.research+=1+Number(w.style===3)+Math.min(2,w.imports)
 if(!military&&w.industry<14&&w.money>=100+w.industry*16&&Math.random()<(w.style===1?.7:.35)){
  w.money-=100+w.industry*16;w.industry++;w.plan='Industrie ausbauen';return
 }
 let arsenal=kit(i)
 if(w.money>=90&&arsenal.count<2+Math.floor(w.industry/2)+x.lands.length&&Math.random()<(military?.6:.24)){
  let preferred=[[1,2,3,6],[4,5,8],[0,7,11],[4,9,10],[0,3,7]][w.style]
  let limit=Math.min(5,Math.floor(w.research/18))
  let options=weaponList.filter(p=>p.id%6<=limit&&(!p.tech||w.research>=techLimit(p.tech))&&p.cost.gold<=w.money)
  if(options.length){
   let best=options.filter(p=>preferred.includes(p.group))
   let item=pickOne(best.length&&Math.random()<.75?best:options)
   w.money-=item.cost.gold;issue(i,item.id);w.plan=item.name;return
  }
 }
 if(w.money>55&&w.force<strength(i)+20+8*w.industry+10*x.lands.length){
  w.money-=55;w.force+=military?6:4;w.plan=military?'Mobilisierung':'Rekrutierung'
 }else w.plan=w.imports?'Handel ausbauen':'Rücklagen bilden'
}
function techLimit(tech){
 const p=technologies.find(x=>x[0]===tech)
 return p?Math.ceil(p[3]/3):0
}
function neighbors(x){
 return [...new Set(x.lands.flatMap(i=>byDistance[i].slice(0,14).map(ruler)))].filter(i=>i!==s.home&&i!==ruler(x.lands[0]))
}
function diplomacyTick(empires,weekly=false){
 let pace=weekly?.25:1
 let countries=Object.keys(empires)
 // Shuffle each month so alphabetical order never grants first choice.
 for(let i=countries.length-1;i>0;i--){
  let j=Math.floor(Math.random()*(i+1));[countries[i],countries[j]]=[countries[j],countries[i]]
 }
 let launched=0,tradeCount=0,allyCount=0
 for(let i of countries){
  const w=s.w[i],x=empires[i]
  if(w.war||x.war.length)continue
  let near=neighbors(x)
  let candidates=near.filter(j=>{
   let e=s.world.links[pairKey(i,j)]
   return !e?.war&&!(e?.until>s.turn)
  })
  let wantsWar=w.style===0?.12:w.style===2?.023:.012
  if(launched<3&&w.money>=45&&Math.random()<wantsWar*pace){
   let targets=candidates.filter(j=>!x.trade.includes(j)&&!x.ally.includes(j)&&!empires[j].war.length)
   let choices=targets.map(j=>{
    let v=s.w[j],y=empires[j]
    let value=foreignPower(i,j,true)/(foreignPower(j,i)+support(j,i)+kit(j).deter)
    let loot=[...y.goods].filter(k=>!x.goods.has(k)).length
    return {j,value,score:Math.min(2,value)+.24*loot+Math.random()*.7+(v.grudge>50&&w.grudge<15?.15:0)}
   }).filter(r=>r.value>.87).sort((a,b)=>b.score-a.score)
   if(choices.length){
    let j=choices[0].j
    if(openFront(i,j)){x.war.push(j);empires[j].war.push(i);launched++;continue}
   }
  }
  if(tradeCount<9&&x.trade.length<(w.style===1?6:3)&&Math.random()<(w.style===1?.22:.052)*pace){
   const partners=candidates.filter(j=>!x.trade.includes(j)&&empires[j].trade.length<6&&!empires[j].war.length)
   const fit=j=>[...empires[j].goods].filter(k=>!x.goods.has(k)).length+Math.random()*1.5
   let j=partners.map(j=>[j,fit(j)]).sort((a,b)=>b[1]-a[1])[0]?.[0]
   if(j){deal(i,j,'trade');x.trade.push(j);empires[j].trade.push(i);tradeCount++}
  }
  if(allyCount<5&&x.ally.length<(w.style===4?3:2)&&Math.random()<(w.style>=2?.053:.018)*pace){
   let friends=candidates.filter(j=>!x.ally.includes(j)&&empires[j].ally.length<3&&!empires[j].war.length)
   let j=pickOne(friends.filter(j=>x.trade.includes(j)||s.w[j].style===w.style||s.w[j].grudge>20&&w.grudge>20))||pickOne(friends)
   if(j){deal(i,j,'ally');x.ally.push(j);empires[j].ally.push(i);allyCount++}
  }
 }
 for(let [key,e] of Object.entries(s.world.links)){
  if(e.war||e.until>s.turn)continue
  if(e.trade&&Math.random()<.025*pace){e.trade=false;e.value=0;e.flow=[]}
  if(e.ally&&Math.random()<.012*pace)e.ally=false
  if(!e.trade&&!e.ally)delete s.world.links[key]
 }
}
function governmentOffer(){
 s.world.offers=s.world.offers.filter(o=>o.until>=s.turn&&independent(o.id)&&!s.w[o.id].war&&!s.w[o.id][o.type])
 if(s.world.offers.length>=2||(s.turn-s.world.since)%5!==2)return
 let candidates=other().filter(i=>{
  let w=s.w[i]
  return !w.war&&!w.ally&&w.rel>=32&&w.grudge<22&&(!w.trade||w.rel>=55)&&!s.world.offers.some(o=>o.id===i)
 })
 candidates.sort((a,b)=>s.w[b].rel-s.w[a].rel)
 let id=pickOne(candidates.slice(0,7))
 if(!id)return
 const type=s.w[id].rel>=55&&(s.w[id].trade||s.w[id].style>=2)?'ally':'trade'
 s.world.offers.push({id,type,until:s.turn+(enacted('envoys')?6:3)})
 headline('peace',C[id].n+' bietet '+(type==='ally'?'ein Bündnis':'Handel')+' an.',id,'player')
}
function negotiate(id,accept){
 let offer=s.world.offers.find(o=>o.id===id),w=s.w[id]
 if(!offer)return
 s.world.offers=s.world.offers.filter(o=>o!==offer)
 if(!accept){w.rel=clamp(w.rel-4);w.last='Angebot abgelehnt · −4 Vertrauen';return 'Angebot abgelehnt.'}
 w[offer.type]=true;w.rel=clamp(w.rel+6)
 if(offer.type==='trade')s.tally.treaties++
 respond(offer.type,id)
 log('peace','Abkommen mit '+C[id].n+' geschlossen.')
 return 'Abkommen in Kraft.'
}
function beginWar(i,player){
 let w=s.w[i]
 w.war=true;w.trade=false;w.ally=false;w.rel=0;w.pressure=0;w.alert=0
 s.world.offers=s.world.offers.filter(o=>o.id!==i)
 if(player){gain({heat:9,mood:-3});respond('war',i)}
 headline('military',player?'Krieg mit '+C[i].n:C[i].n+' erklärt dir den Krieg.',i,'player')
}
function peaceWith(id){
 for(let g of s.taskForces)if(g.op?.owner===id)finishMission(g,'Waffenruhe')
 endConflict(id)
 let w=s.w[id]
 w.war=false;w.pressure=0;w.alert=0;w.rel=15;w.peaceUntil=s.turn+6
 gain({heat:-12});respond('peace',id);log('peace','Frieden mit '+C[id].n)
}
function foreignPolicy(){
 let challengers=[],mine=own(),defenders=garrison(),deterrence=kit(s.home).deter
 for(let id of other()){
  let w=s.w[id]
  if(w.war)continue
  if(w.trade)w.rel=clamp(w.rel+2)
  if(w.ally)w.rel=clamp(w.rel+1)
  if(s.turn%4===0)w.rel=clamp(w.rel+Math.floor(Math.random()*7)-3-(s.heat>50&&!w.ally?7:0))
  if((w.trade||w.ally)&&(w.grudge>=45||w.rel<16)){
   w.ally=w.trade=false
   headline('peace',C[id].n+' kündigt deine Verträge wegen Vertrauensverlust.',id,'player')
  }
  if(w.alert)w.alert--
  let near=commonBorder(id,s.home)||mine.some(i=>byDistance[i].slice(0,5).includes(id))
  let ratio=incoming(id)/(defenders+deterrence+1)
  let upset=w.alert||w.grudge>=42||s.heat>=50&&w.rel<30
  let opportunity=s.turn-s.world.since>14&&w.style===0&&near&&ratio>1.55&&w.rel<23&&s.difficulty>0
  if(!w.ally&&!w.trade&&w.peaceUntil<=s.turn&&(upset||opportunity)&&!ties(id,'war').length){
   let score=w.grudge+s.heat+Number(near)*14+Math.min(60,ratio*24)+w.alert*16-w.rel-deterrence*.4
   challengers.push({id,score,opportunity})
  }
  w.grudge=Math.max(0,w.grudge-1)
 }
 let c=challengers.sort((a,b)=>b.score-a.score)[0]
 if(c&&wars().length<2&&c.score>40&&(s.w[c.id].alert||s.turn%4===0)&&(!c.opportunity||Math.random()<.22))beginWar(c.id,false)
}

