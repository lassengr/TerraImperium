// Air wings share the aircraft inventory of the arsenal. Campaign saves only
// contain orders and timers. Projected flight paths are derived by the map.
const airOrders={
 patrol:['Luftraumschutz','shield','Verstärkt die Abwehr in einem eigenen Gebiet.'],
 support:['Frontunterstützung','military','Verstärkt deinen Angriff in einem feindlichen Gebiet.'],
 recon:['Aufklärung','spy','Zeigt die Stärke und Ausrüstung des Gegners für 15 Tage.'],
 supply:['Luftversorgung','crate','Versorgt eigene Armeen im Gebiet oder an der Front.'],
 move:['Verlegung','globe','Wechselt den Heimatflugplatz der Staffel.']
}
const aircraft={
 home:['Heimatstaffel',1550,12,['patrol','support']],
 cargo:['Transportstaffel',3600,8,['supply']],
 18:['Erdkampfflugzeuge',1500,18,['support','recon']],
 19:['Kampfhubschrauber',950,16,['support','supply']],
 20:['Abfangjäger',2200,23,['patrol','recon']],
 21:['Mehrzweckjäger',2750,24,['patrol','support','recon']],
 22:['Tarnkappenjäger',3400,30,['patrol','support','recon']],
 23:['Strategische Bomber',5200,38,['support']]
}
function addWing(g,type){
 let a=g.air
 a.wings.push({id:a.next++,type,base:g.home,readiness:100,sorties:0,order:null})
}
function initAir(g){
 if(g.air)return
 g.air={next:1,fields:{[g.home]:1},wings:[],intel:{},sorties:0}
 addWing(g,'home')
 for(let [code,n] of Object.entries(g.arms||{}))if(weaponList[code]?.group===3){
  for(let i=0;i<n;i++)addWing(g,+code)
 }
}
function retireWing(code){
 let roster=s.air.wings
 let i=roster.findLastIndex(w=>w.type===+code&&!w.order)
 if(i<0)i=roster.findLastIndex(w=>w.type===+code)
 if(i>=0)roster.splice(i,1)
}
const airIntel=id=>(s.air.intel[id]||0)>s.days
const wingName=w=>w.id+'. '+aircraft[w.type][0]
const airBases=()=>own().filter(id=>s.air.fields[id])
const airRange=w=>Math.round(aircraft[w.type][1]*(1+.2*((s.air.fields[w.base]||1)-1)+(has('air')?.3:0)))
const flightKm=(w,id)=>w.base===id?0:Math.round(distance(C[w.base],C[id]))
const flightFuel=(w,id)=>1+Math.floor(flightKm(w,id)/2400)
const wingPower=w=>aircraft[w.type][2]
const airLeg=(w,id)=>Math.max(1,Math.ceil(flightKm(w,id)/1300))
const airMissions=w=>[...aircraft[w.type][3],'move']
function airProblem(w,kind,id){
 if(!s.w[id]||!airMissions(w).includes(kind))return 'Kein gültiges Ziel.'
 let owner=ruler(id),self=s.w[id].owned
 if(kind==='move'){
  if(id===w.base)return 'Hier ist die Staffel bereits stationiert.'
  return self&&s.air.fields[id]?'':'Ein eigener Flugplatz ist erforderlich.'
 }
 if(kind==='patrol'&&!self)return 'Schutz nur im eigenen Gebiet.'
 if(['support','recon'].includes(kind)&&!s.w[owner].war)return 'Nur im Krieg möglich.'
 if(kind==='supply'&&!self&&!s.w[owner].ally&&!s.fronts[id])return 'Keine eigene Front oder verbündetes Gebiet.'
 if(flightKm(w,id)>airRange(w))return 'Außer Reichweite.'
 return ''
}
function launchWing(w,kind,id,repeat=false,taskId=0,prepaid=false){
 let group=onDuty(w)
 if(group&&group.id!==taskId)return forceLock(w)
 if(!s.air.wings.includes(w)||w.order)return 'Staffel ist gebunden.'
 let why=airProblem(w,kind,id)
 if(why)return why
 if(w.readiness<60)return 'Wartung läuft. 60 % Bereitschaft erforderlich.'
 let fuel=flightFuel(w,id)
 if(!prepaid&&s.stock.oil<fuel)return 'Zu wenig Erdöl.'
 if(!prepaid)s.stock.oil-=fuel
 if(group){
  group.op.sorties++
  if(!prepaid)group.op.extraOil=(group.op.extraOil||0)+fuel
 }
 w.order={kind,id,taskId,repeat:repeat&&kind!=='move',phase:'out',days:0,leg:airLeg(w,id)}
 w.sorties++;s.air.sorties++;s.played=true
 return ''
}
function recallWing(w){
 let o=w.order
 if(!o)return
 if(o.phase==='ready'){w.order=null;return}
 o.repeat=false
 if(o.phase==='back')return
 o.days=o.phase==='out'?o.leg-o.days:0
 if(o.days>=o.leg){w.order=null;return}
 o.phase='back'
}
function loseField(id){
 if(!s.air.fields[id]||id===s.home)return
 delete s.air.fields[id]
 for(let w of s.air.wings){
  if(w.base===id){w.base=s.home;w.order=null;w.readiness=0}
  else if(w.order?.id===id)recallWing(w)
 }
 log('jet','Flugplatz verloren · '+C[id].n+' · Staffeln in die Heimat evakuiert.')
}
function airSupport(id,kind){
 let bonus=0
 for(let w of s.air.wings){
  let o=w.order
  if(o?.phase==='station'&&o.kind===kind&&o.id===id&&!airProblem(w,kind,id))bonus+=wingPower(w)
 }
 return Math.min(85,bonus)
}
function airOpposition(id){
 let foe=ruler(id)
 if(!s.w[foe].war)return 0
 return Math.min(12,Object.entries(equipment(foe)).reduce((v,[code,n])=>v+([3,7].includes(weaponList[code].group)?n*2:0),0))
}
function airDay(){
 for(let w of s.air.wings){
  let o=w.order
  if(!o||o.phase==='ready'){
   w.readiness=clamp(w.readiness+8+4*s.air.fields[w.base])
   if(!o)continue
   if(airProblem(w,o.kind,o.id)){w.order=null;continue}
   if(w.readiness>=90&&s.stock.oil>=flightFuel(w,o.id)){
    w.order=null;launchWing(w,o.kind,o.id,true,o.taskId)
   }
   continue
  }
  if(o.phase!=='back'&&airProblem(w,o.kind,o.id)){
   recallWing(w)
   if(!w.order)continue
  }
  if(o.phase==='back'){
   if(++o.days>=o.leg){
    if(o.repeat&&!airProblem(w,o.kind,o.id)){o.phase='ready';o.days=0}
    else w.order=null
   }
   continue
  }
  if(o.phase==='out'){
   if(++o.days<o.leg)continue
   if(o.kind==='move'){w.base=o.id;w.order=null;log('jet',wingName(w)+' in '+C[w.base].n+' stationiert.');continue}
   o.phase='station';o.days=0
  }else o.days++
  if(o.days>=6||w.readiness<=20){o.phase='back';o.days=0;continue}
  let opposition=airOpposition(o.id)
  w.readiness=clamp(w.readiness-6-(w.type===22?Math.floor(opposition/2):opposition))
  if(o.kind==='recon')s.air.intel[ruler(o.id)]=s.days+15
  if(o.kind==='supply')for(let u of s.armies){
   if(!u.men||u.route?.air||(u.fight||regionAt(u.pos))!==o.id)continue
   u.supply=clamp(u.supply+wingPower(w));u.morale=clamp(u.morale+2)
  }
 }
}
function wingStatus(w){
 let o=w.order
 if(!o)return w.readiness<60?'Wartung':'Bereit'
 let phase={out:'Anflug',station:'Im Einsatz',back:'Rückflug',ready:w.readiness<90?'Wartung':'Wartet auf Öl'}[o.phase]
 return phase+' · '+C[o.id].n
}
