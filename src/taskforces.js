// Composition uses the same keys as the fleet desk. Only a running operation
// reserves units. A saved group never duplicates equipment or combat strength.
const commanders=[
 {name:'Gen. Adler',style:'Koordiniert',info:'Alle Teilstreitkräfte treffen möglichst am selben Tag ein.'},
 {name:'Adm. Falk',style:'Marine voraus',info:'Die Marine sichert das Ziel zwei Tage vor Heer und Luftwaffe.'},
 {name:'Gen. Wolf',style:'Soforteinsatz',info:'Alle rücken sofort aus. Schnellere Einheiten können früher eintreffen.'}
]
function initTaskForces(g){
 g.taskForces??=[]
 g.forceSerial??=0
 g.afterAction??=[]
 for(let group of g.taskForces)group.name=forceName(group.name)||'Kampfverband '+group.id
}
function forceRoster(){
 return new Map([
  ...s.armies.map(u=>['land-'+u.uid,u]),
  ...s.fleets.map((u,i)=>['sea-'+i,u]),
  ...s.air.wings.map(u=>['wing-'+u.id,u])
 ])
}
function forceKey(u){
 return u.navy?'sea-'+s.fleets.indexOf(u):u.uid!=null?'land-'+u.uid:'wing-'+u.id
}
function forceOwner(key){return s.taskForces.find(g=>g.keys.includes(key))}
function onDuty(u){
 if(!u||!s.taskForces.length)return
 let key=forceKey(u),g=forceOwner(key)
 if(g?.op?.orders.some(o=>o.key===key&&o.role!=='reserve'))return g
}
function forceLock(u){
 let g=onDuty(u)
 return g?'Im Einsatz mit '+g.name+'. Zuerst den gemeinsamen Einsatz beenden.':''
}
const forceName=t=>String(t||'').replace(/[^\p{L}\p{M}\p{N} ._–-]/gu,'').trim().slice(0,32)
function forceAvailability(u){
 if(!u)return 'Einheit verloren.'
 if(u.navy){
  if(!fleetStrength(u))return 'Keine Schiffe.'
  if(refitTask(u))return 'In der Werft.'
  if(fleetInBattle(u))return 'Im Seegefecht.'
 }else if(u.uid!=null){
  if(!u.men)return 'Keine Truppen.'
  if(assignment(u))return 'Im Schlachtplan.'
  if(u.fight)return 'Im Gefecht.'
 }else if(u.order)return 'Flugauftrag läuft.'
 if(u.route)return 'Unterwegs.'
 return ''
}
function saveForce(draft){
 let g=s.taskForces.find(v=>v.id===draft.id)
 if(g?.op||draft.id&&!g)return 'Verband kann gerade nicht geändert werden.'
 let name=forceName(draft.name),keys=[...new Set(draft.keys)],roster=forceRoster()
 if(!name)return 'Gib dem Verband einen Namen.'
 if(s.taskForces.some(v=>v!==g&&v.name.toLowerCase()===name.toLowerCase()))return 'Dieser Name ist bereits vergeben.'
 if(!keys.length)return 'Wähle mindestens eine Einheit.'
 for(let k of keys){
  let owner=forceOwner(k),u=roster.get(k)
  if(owner&&owner!==g)return 'Schon bei '+owner.name+'.'
  if(!u||!g?.keys.includes(k)&&forceAvailability(u))return 'Zusammenstellung prüfen. Eine Einheit ist nicht mehr frei.'
 }
 if(!g){g={id:++s.forceSerial};s.taskForces.push(g)}
 Object.assign(g,{name,keys,chief:commanders[draft.chief]?draft.chief:0})
 s.played=true
 return g
}
function disbandForce(g){
 if(!s.taskForces.includes(g)||g.op)return false
 s.taskForces.splice(s.taskForces.indexOf(g),1)
 return true
}
function missionRole(u,attack){
 if(u.navy)return attack?'coast':'guard'
 if(u.uid!=null)return attack?'attack':'hold'
 return (attack?['support','recon','supply']:['patrol','supply']).find(role=>airMissions(u).includes(role))||'reserve'
}
const missionRoles={attack:'Vorstoß',hold:'Sicherung',coast:'Küstenschutz',guard:'Heimatschutz',reserve:'Reserve',support:'Frontunterstützung',recon:'Aufklärung',patrol:'Luftraumschutz',supply:'Luftversorgung'}
function missionTargetIssue(goal){
 if(!s.w[goal])return 'Wähle ein Ziel.'
 if(s.w[goal].owned)return ''
 let owner=ruler(goal)
 if(!s.w[owner].war)return 'Kein Krieg mit '+C[owner].n+'. Wähle eigenes Gebiet oder ein Kriegsziel.'
 if(!borderlands(s.home,owner).includes(goal))return 'Zuerst die übrigen Provinzen erobern.'
 return ''
}
// Build a complete schedule before charging anything. Each leg goes through the
// normal terrain, diplomacy, equipment and range checks.
// The sea grid is static. Retain a handful of expensive ocean crossings outside
// saves, but never share an advancing route cursor between two fleets.
const coastalCells=new Map(),seaCrossings=new Map()
function coastalCell(goal){
 if(coastalCells.has(goal))return coastalCells.get(goal)
 let center=centerCell(goal),port=portAt(center)
 if(distance(loc(port),loc(nearestCell(port,q=>regionAt(q)===goal)))>35){
  let best=Infinity
  port=-1
  for(let p of tiles[goal])for(let q of [p-nx,p+nx,adjacent(p,1,0),adjacent(p,-1,0)]){
   if(seaGrid[q]!==0)continue
   let d=gridGap(q,center)
   if(d<best){best=d;port=q}
  }
 }
 coastalCells.set(goal,port)
 return port
}
function seaPassage(u,to){
 let key=u.pos+'/'+to
 if(!seaCrossings.has(key)){
  if(seaCrossings.size>=6)seaCrossings.delete(seaCrossings.keys().next().value)
  seaCrossings.set(key,planCourse(u,to))
 }
 let cached=seaCrossings.get(key)
 return typeof cached==='string'?cached:{price:0,route:{...cached.route}}
}
function prepareMission(g,goal){
 let issue=missionTargetIssue(goal)
 if(issue||g.op)return {issue:issue||'Einsatz läuft bereits.'}
 let roster=forceRoster(),attack=!s.w[goal].owned,orders=[],gold=0,oil=0,arrival=0
 let land=centerCell(goal),port=coastalCell(goal),coast=port>=0
 for(let key of g.keys){
  let u=roster.get(key)
  if(!u)continue
  let role=missionRole(u,attack)
  if(u.navy&&!coast)role='reserve'
  let o={key,role,days:0,due:0,launched:false}
  orders.push(o)
  if(role==='reserve')continue
  let problem=forceAvailability(u)
  if(!problem&&(u.navy||u.uid!=null)){
   let to=u.navy?port:land
   if(u.navy)o.prior=u.order
   if(u.pos!==to){
    let route=u.navy?seaPassage(u,to):planCourse(u,to,goal)
    if(typeof route==='string')problem=route
    else{
     o.route=route.route;o.cost=route.price;gold+=route.price
     o.days=o.route.steps.length-1
    }
   }
  }else if(!problem){
   o.contact=role==='supply'&&attack
   problem=o.contact?(flightKm(u,goal)>airRange(u)?'Außer Reichweite.':''):airProblem(u,role,goal)
   if(!problem&&u.readiness<60)problem='Bereitschaft unter 60 %.'
   o.days=airLeg(u,goal);o.base=u.base;o.oil=flightFuel(u,goal);oil+=o.oil
  }
  if(problem){
   o.issue=problem
   issue||=(u.name||wingName(u))+' · '+problem
  }
  if(!o.contact)arrival=Math.max(arrival,o.days)
 }
 let used=orders.filter(o=>o.role!=='reserve')
 let vanguard=g.chief===1&&used.some(o=>o.role==='attack'||o.role==='hold'||o.oil)
 if(vanguard)for(let o of used)if(o.key.startsWith('sea-'))arrival=Math.max(arrival,o.days+2)
 if(attack&&!used.some(o=>o.role==='attack'))issue='Für einen Angriff braucht der Verband eine Armee.'
 if(!used.length)issue='Keine passende Einheit für dieses Ziel. Bearbeite den Verband.'
 if(!issue&&gold>s.gold)issue='Es fehlen '+(gold-s.gold)+' Gold für den gesamten Einsatz.'
 if(!issue&&oil>s.stock.oil)issue='Es fehlen '+(oil-s.stock.oil)+' Erdöl für die ersten Flüge.'
 for(let o of used){
  if(g.chief!==2&&!o.contact&&o.days)o.due=arrival-o.days-(vanguard&&o.key.startsWith('sea-')?2:0)
 }
 return {goal,owner:ruler(goal),attack,orders,gold,oil,arrival,issue,elapsed:0,convoy:0,sorties:0}
}
function startMission(g,goal,repeat=false,limit=0,fallback=0){
 if(!s.taskForces.includes(g)||g.op)return 'Kein freier Verband.'
 let op=prepareMission(g,goal)
 if(op.issue)return op.issue
 op.repeat=!!repeat;op.limit=op.attack?0:([7,30].includes(limit)?limit:0)
 op.fallback=op.attack&&[20,40].includes(fallback)?fallback:0
 if(lowMissionMorale(op))return 'Eine Armee hat die Rückzugsgrenze bereits erreicht.'
 op.losses=0;op.trucks=0
 s.gold-=op.gold;s.stock.oil-=op.oil
 g.op=op;s.played=true
 dispatchMission(g)
 log('joint',g.name+' · '+(op.attack?'Angriff auf ':'Sicherung von ')+C[goal].n)
 return ''
}
function dispatchMission(g){
 let op=g.op,roster=forceRoster()
 for(let o of op.orders){
  if(o.launched||o.role==='reserve'||o.due>op.elapsed||o.contact&&!s.fronts[op.goal])continue
  let u=roster.get(o.key)
  if(!u||(!o.oil&&!strengthOf(u)))continue
  if(o.oil){
   if(u.base!==o.base||u.readiness<60||airProblem(u,o.role,op.goal))continue
   // Only the first takeoff was paid for when the order was issued.
   if(launchWing(u,o.role,op.goal,op.repeat,g.id,true))continue
  }else{
   if(o.route){u.route=o.route;delete o.route;if(!u.navy)u.dig=0}
   if(u.navy)u.order=op.attack?2:0
  }
  o.launched=true
 }
}
function sendConvoy(g){
 if(!g.op||g.op.convoy||!s.factory.stock.trucks||!g.op.orders.some(o=>o.role==='attack'||o.role==='hold'))return false
 s.factory.stock.trucks--;g.op.convoy=10;g.op.trucks++
 s.played=true;return true
}
function finishMission(g,outcome='Abgebrochen'){
 let op=g.op
 if(!op)return
 let roster=forceRoster(),gold=op.gold,oil=op.oil
 for(let o of op.orders){
  if(!o.launched){
   s.gold+=o.cost||0;gold-=o.cost||0
   s.stock.oil+=o.oil||0;oil-=o.oil||0
   continue
  }
  let u=roster.get(o.key)
  if(!u)continue
  if(o.oil){
   if(u.order?.taskId===g.id)recallWing(u)
  }else if(u.navy){
   if(u.route)haltUnit(u)
   if(fleetStrength(u)&&u.order===(op.attack?2:0))u.order=outcome==='Ziel erobert'?0:o.prior
  }else if(u.fight||u.route?.air)retreat(u,true)
  else if(u.route)haltUnit(u)
 }
 let report={id:g.id,name:g.name,goal:op.goal,outcome,date:dayName(),days:op.elapsed,gold,oil:oil+(op.extraOil||0),sorties:op.sorties,losses:op.losses,trucks:op.trucks}
 s.afterAction.unshift(report);s.afterAction.length=Math.min(24,s.afterAction.length)
 log('joint',g.name+' · '+C[op.goal].n+' · '+outcome)
 delete g.op
}
function missionInvalid(op){
 if(op.attack&&s.w[op.goal].owned)return 'Ziel erobert'
 if(ruler(op.goal)!==op.owner)return 'Gebiet hat den Besitzer gewechselt'
 if(op.attack&&!s.w[op.owner].war)return 'Waffenruhe'
 return ''
}
function lowMissionMorale(op){
 return op.fallback&&s.armies.some(a=>a.men&&a.morale<=op.fallback&&op.orders.some(o=>o.role==='attack'&&o.key===forceKey(a)))
}
function missionDay(){
 for(let g of s.taskForces){
  let op=g.op
  if(!op)continue
  let reason=missionInvalid(op)
  if(reason){finishMission(g,reason);continue}
  dispatchMission(g)
  if(op.convoy){
   for(let a of s.armies)if(g.keys.includes(forceKey(a))&&a.men)a.supply=clamp(a.supply+6)
   op.convoy--
  }
 }
}
function missionResults(){
 if(!s.taskForces.length)return
 let roster=forceRoster()
 for(let g of s.taskForces){
  g.keys=g.keys.filter(k=>roster.has(k))
  let op=g.op
  if(!op)continue
  op.elapsed++
  let reason=missionInvalid(op)
  let live=op.orders.filter(o=>{
   let u=roster.get(o.key)
   if(!u||o.role==='reserve')return false
   if(o.oil)return !o.launched?u.base===o.base:u.order?.taskId===g.id
   if(u.navy)return fleetStrength(u)&&(!o.launched||u.route||inRange(u,op.goal))
   return u.men&&(!o.launched||u.route||u.fight||!op.attack&&regionAt(u.pos)===op.goal)
  })
  if(!reason&&lowMissionMorale(op))reason='Rückzug wegen Moral'
  if(!reason&&op.attack&&!live.some(o=>o.role==='attack'))reason='Rückzug'
  if(!reason&&!live.length)reason='Einsatz beendet'
  if(!reason&&op.limit&&op.elapsed>=op.arrival+op.limit)reason='Sicherung abgeschlossen'
  if(reason)finishMission(g,reason)
 }
}
