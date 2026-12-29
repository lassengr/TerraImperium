// Land supply follows actual state borders. Ports and field bases act as independent sources.
const postures=[
 {name:'Linie',icon:'military',info:'Ausgewogenes Tempo und normaler Verbrauch.',attack:1,guard:1,speed:1,drain:0},
 {name:'Stoß',icon:'bolt',info:'+22 % Angriff, +25 % Marschtempo. Höhere Verluste, mehr Verbrauch und −15 % Schutz.',attack:1.22,guard:.85,speed:1.25,drain:3},
 {name:'Halten',icon:'shield',info:'+25 % Schutz. Schnellerer Stellungsbau, −20 % Angriff und Marschtempo.',attack:.8,guard:1.25,speed:.8,drain:-1}
]
function initCommand(g){
 initPlans(g)
 g.records??=[]
 g.serial??=g.armies.length
 g.programs??=[]
 g.focus??=null
 for(let a of g.armies){
  a.supply??=100;a.xp??=0;a.posture??=0;a.dig??=0;a.airdrop??=0
 }
}
const rankOf=a=>a.xp>=70?3:a.xp>=35?2:a.xp>=12?1:0
const veteranName=a=>['Rekruten','Erprobt','Veteranen','Elite'][rankOf(a)]
const connections={}
for(let id of ids)connections[id]=new Set()
for(let p=0;p<seaGrid.length;p++){
 let i=seaGrid[p]
 if(!i||i===255)continue
 for(let q of [p%nx===nx-1?p+1-nx:p+1,p+nx]){
  let j=seaGrid[q]
  if(j&&j<255&&i!==j){
   connections[navKeys[i]].add(navKeys[j]);connections[navKeys[j]].add(navKeys[i])
  }
 }
}
function supplyGraph(){
 let roots=[...new Set([s.home,...bases()])],land=new Map()
 for(let root of roots){
  const reach=new Map([[root,[root]]])
  for(let [i,chain] of reach){
   for(let j of connections[i]){
    if(!reach.has(j)&&(s.w[j].owned||s.w[ruler(j)].ally))reach.set(j,[...chain,j])
   }
  }
  land.set(root,reach)
 }
 return land
}
function supplyLink(a,network=supplyGraph()){
 const r=a.route,front=s.fronts[a.fight],p=loc(a.pos)
 const local=regionAt(a.pos),here=front?regionAt(front.origin):local
 let best={name:'Abgeschnitten',flow:0,km:0,path:[],kind:'none'}
 if(!r?.air)for(let [root,reach] of network){
  let chain=reach.get(here)
  if(!chain||front&&!connections[here]?.has(a.fight))continue
  let km=distance(C[root],p)
  let radius=750+s.levels.rail*380+s.factory.upgrades.trucks*400+(has('fleet')?1250:0)+(enacted('railway')?500:0)
  let flow=clamp(11-Math.ceil(Math.max(0,km-radius)/390)-Math.max(0,chain.length-2),2,11)
  if(flow>best.flow||flow===best.flow&&km<best.km)best={name:C[root].cap,flow,km,path:chain.map(i=>centerCell(i)),kind:'land'}
 }
 for(let f of s.fleets){
  if(f.order!==1||!fleetStrength(f))continue
  let km=distance(loc(f.pos),p),flow=km<=(has('convoy')?1100:670)?Math.min(11,6+Math.floor(fleetStrength(f)/9)):0
  if(flow>best.flow)best={name:f.name+' · Geleit',flow,km,path:[f.pos],kind:'sea'}
 }
 if(r?.air)best={name:'Transport',flow:2,km:0,path:[],kind:'air'}
 // Home territory has a minimum supply level even on outlying islands.
 if(!front&&!r?.air&&local===s.home&&best.flow<7)best={name:C[s.home].cap,flow:7,km:distance(C[s.home],p),path:[centerCell(s.home)],kind:'home'}
 let usage=a.fight?8:r?5:3
 if(r||a.fight)usage+=postures[a.posture].drain
 if(a.men>100)usage++
 if(enacted('corps'))usage--
 return {...best,usage,delta:best.flow-usage}
}
function supplyDay(network){
 for(let a of s.armies){
  if(!a.men)continue
  let before=a.supply,link=supplyLink(a,network)
  a.supply=clamp(a.supply+link.delta)
  if(a.supply<25&&before>=25)log('rail',a.name+' · Nachschub knapp. Geleit oder Luftbrücke anfordern.')
  if(a.supply===0)a.morale=clamp(a.morale-2)
  if(a.route||a.fight)a.dig=0
  else a.dig=clamp(a.dig+(a.posture===2?10:4),0,40)
 }
}
function airdrop(a){
 if(a.supply>=95)return 'Das Lager ist voll.'
 if(a.airdrop>s.days)return 'Transportflugzeuge sind noch gebunden.'
 if(s.gold<60||s.stock.oil<2)return 'Benötigt 60 Gold und 2 Erdöl.'
 s.gold-=60;s.stock.oil-=2;a.airdrop=s.days+12
 a.supply=clamp(a.supply+(has('air')?75:50));a.morale=clamp(a.morale+8)
 s.played=true;return 'Versorgung eingetroffen · '+a.name
}
function unitFactor(a,attack){
 let p=postures[a.posture],skill=1+rankOf(a)*.06
 let strength=(.55+.0045*a.morale)*(.53+.47*Math.min(1,a.supply/60))
 return strength*skill*(attack?p.attack:p.guard*(1+a.dig/100))
}
function canOrganize(a){
 return a&&!a.navy&&!onDuty(a)&&!assignment(a)&&!a.fight&&!a.route&&s.w[regionAt(a.pos)]?.owned
}
function divideArmy(a){
 if(!canOrganize(a)||a.men<20||s.armies.length>=8)return false
 let men=Math.floor(a.men/2)
 a.men-=men
 s.armies.push({...a,name:(++s.serial)+'. Armee',uid:s.serial,men})
 s.played=true
 return true
}
function partnerArmy(a){
 return canOrganize(a)&&s.armies.find(b=>b!==a&&canOrganize(b)&&b.men&&regionAt(a.pos)===regionAt(b.pos)&&distance(loc(a.pos),loc(b.pos))<=220)
}
function combineArmy(a){
 let b=partnerArmy(a)
 if(!b)return false
 let total=a.men+b.men
 for(let k of ['morale','supply','xp','dig'])a[k]=Math.floor((a[k]*a.men+b[k]*b.men)/total)
 a.men=total;a.airdrop=Math.max(a.airdrop,b.airdrop)
 s.armies.splice(s.armies.indexOf(b),1)
 for(let g of s.taskForces)g.keys=g.keys.filter(k=>k!==forceKey(b))
 s.played=true
 return true
}
function rememberBattle(f,outcome,navy=false){
 if(f.archived)return
 f.archived=true
 s.records.unshift({goal:f.goal,day:s.days,date:dayName(),days:f.days,loss:f.loss||0,kills:f.kills||0,outcome,navy})
 s.records.length=Math.min(40,s.records.length)
}
function enemyReserve(f){
 let w=s.w[f.enemy]
 if(f.reserves||f.progress<28||w.money<90||(w.reserveUntil||0)>s.days)return
 let n=Math.max(2,Math.min(w.style===2?14:10,Math.round(w.force*.16)))
 w.force+=n;w.money-=90;w.reserveUntil=s.days+60;f.reserves=n
 w.plan='Front verstärken'
 log('shield',C[f.enemy].n+' mobilisiert '+n+' Reserven bei '+C[f.goal].cap+'.')
}
