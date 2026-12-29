function initForces(g){
 if(g.armies)return
 const i=g.home,c=C[i],base=centerCell(i),port=portAt(base)
 g.armies=[-1,1].map((sign,j)=>({
  name:(j+1)+'. Armee',men:j?Math.floor(g.force*.4):Math.ceil(g.force*.6),
  pos:centerCell(i,c.x+sign*1.7,c.y-sign*1.25),morale:100
 }))
 for(let [j,f] of g.fleets.entries())Object.assign(f,{navy:true,name:(j+1)+'. Flotte',pos:port,hull:100})
 g.fronts={};g.defenses={};g.patrols={}
}
const defensiveProgress=i=>Math.floor(s.defenses[i]?.progress??(s.w[i].pressure||0)*33)
const formations=()=>[...s.armies,...s.fleets]
const strengthOf=u=>u.navy?fleetStrength(u):u.men
function syncArmies(){
 let diff=s.force-s.armies.reduce((n,a)=>n+a.men,0)
 if(!diff)return
 const units=s.armies.slice().sort((a,b)=>a.men-b.men)
 if(diff>0){
  let a=units.find(x=>!x.fight&&regionAt(x.pos)===s.home)||units[0]
  a.men+=diff
 }else for(let a of units.reverse()){let n=Math.min(-diff,a.men);diff+=n;a.men-=n}
}
function haltUnit(u,manual=false){
 let goal=u.fight
 delete u.planFight
 delete u.route;delete u.fight
 if(goal&&!s.armies.some(a=>a.fight===goal)){
  if(manual&&s.fronts[goal])rememberBattle(s.fronts[goal],'Rückzug')
  delete s.fronts[goal]
 }
}
function retreat(u,manual=false){
 haltUnit(u,manual)
 let base=centerCell(s.home)
 if(u.navy){u.order=0;u.pos=portAt(base)}
 else if(!friendly(u.pos))u.pos=nearestCell(u.pos,p=>!!regionAt(p)&&s.w[regionAt(p)].owned)
}
function endConflict(id){
 for(let f of Object.values(s.fronts))if(f.enemy===id)rememberBattle(f,'Waffenruhe')
 for(let a of s.armies)if(a.route?.enemy===id||s.fronts[a.fight]?.enemy===id)retreat(a)
 for(let [key,f] of Object.entries(s.fronts))if(f.enemy===id)delete s.fronts[key]
 delete s.defenses[id];delete s.patrols[id]
}
function planCourse(u,to,goal='',prepaid=false){
 if(onDuty(u))return forceLock(u)
 if(!strengthOf(u))return 'Verband ohne Einheiten.'
 if(u.route?.air)return 'Transport bereits in der Luft.'
 if(u.fight)return 'Erst aus dem Gefecht zurückziehen.'
 if(u.navy&&seaGrid[to]!==0)return 'Wähle einen Punkt auf dem offenen Meer.'
 if(!u.navy&&!goal)return 'Wähle ein Ziel an Land.'
 let enemy='',air=false,price=0
 if(goal&&!u.navy){
  let r=ruler(goal)
  if(r!==s.home&&!s.w[r].ally){
   if(!s.w[r].war)return 'Kein Durchmarschrecht. Schließe ein Bündnis oder erkläre zuerst Krieg.'
   if(!borderlands(s.home,r).includes(goal))return 'Erobere zuerst die übrigen Provinzen.'
   if(u.morale<30)return 'Zu wenig Moral. Lass die Armee ausruhen.'
   enemy=r;price=35
  }
 }
 let path=findPath(u.pos,to,u.navy?q=>seaGrid[q]===0:q=>friendly(q)||(enemy&&regionAt(q)===goal))
 if(!path){
  if(u.navy)return 'Kein durchgehender Seeweg. Wähle einen näheren Wegpunkt.'
  if(!has('air')&&!has('fleet'))return 'Kein Landweg. Für Überseetransporte brauchst du Luftüberlegenheit oder Globale Logistik.'
  path=transportPath(u.pos,to);air=true;price+=45
 }
 let origin=u.pos
 if(enemy&&!air){
  let j=path.findIndex(q=>regionAt(q)===goal)
  if(j>0){origin=path[j-1];path.length=j+1}
 }
 if(prepaid)price=0
 if(price>s.gold)return 'Es fehlen '+(price-s.gold)+' Gold für die Verlegung.'
 let steps=[u.pos],km=0,limit=u.navy?420:air?650:(76+12*s.levels.rail)*postures[u.posture].speed*(enacted('railway')?1.15:1)*(u.supply<25?.65:1)
 for(let j=1;j<path.length;j++){
  km+=distance(loc(path[j-1]),loc(path[j]))
  if(km>=limit||j===path.length-1){steps.push(path[j]);km=0}
 }
 if(steps.length===1)steps.push(to)
 return {price,route:{path,steps,index:0,origin,enemy,goal,air}}
}
function course(u,to,goal='',prepaid=false){
 if(!u.navy&&assignment(u))return 'Diese Armee gehört zu einem Plan. Löse zuerst die Zuweisung.'
 let plan=planCourse(u,to,goal,prepaid)
 if(typeof plan==='string')return plan
 s.gold-=plan.price
 if(!u.navy)u.dig=0
 u.route=plan.route
 s.played=true
 return ''
}
function launchOffensive(id,goal,prepaid=false){
 let sent=0,why=''
 for(let a of s.armies){
  if(!a.men||a.fight||a.route||assignment(a))continue
  let error=course(a,centerCell(goal),goal,prepaid)
  if(!error)sent++
  else why=error
 }
 if(!sent)return why||'Keine freie Armee.'
 return sent+' Armee'+(sent===1?'':'n')+' auf dem Weg nach '+C[goal].n+'.'
}
function movement(u){
 let r=u.route
 if(!r)return
 if(r.enemy&&(!s.w[r.enemy].war||ruler(r.goal)!==r.enemy)){retreat(u);return}
 let next=r.steps[r.index+1]
 if(!u.navy&&!r.air){
  let start=r.path.indexOf(u.pos),end=r.path.indexOf(next,start)
  if(r.path.slice(start,end+1).some(q=>!friendly(q)&&!(r.enemy&&regionAt(q)===r.goal))){
   retreat(u);log('shield',u.name+' · Durchmarschrecht erloschen.');return
  }
 }
 u.pos=next;r.index++
 if(r.index+1<r.steps.length)return
 delete u.route
 if(!r.enemy){
  if(!u.navy&&!friendly(u.pos))retreat(u)
  log(u.navy?'ship':'military',u.name+' hat das Ziel erreicht.');return
 }
 let f=s.fronts[r.goal]??={enemy:r.enemy,goal:r.goal,origin:r.origin,axis:r.axis,progress:0,loss:0,kills:0,days:0}
 u.fight=r.goal;u.pos=linePosition(f,u.pos)
 log('military',u.name+' im Gefecht in '+C[r.goal].n+'.')
}
function inRange(f,goal){
 let p=loc(f.pos)
 return distance(p,C[goal])<650||tiles[goal].some(q=>Math.abs(Math.floor(q/nx)-Math.floor(f.pos/nx))<32&&distance(p,loc(q))<420)
}
function fleetSupport(goal,order){
 return s.fleets.reduce((n,f)=>n+(f.order===order&&fleetStrength(f)&&inRange(f,goal)?fleetStrength(f):0),0)
}
function takeLoss(a,n){
 let loss=Math.min(a.men,n),group=onDuty(a)
 if(group)group.op.losses+=loss
 a.men-=loss;s.force-=loss;return loss
}
function fightFront(f){
 let {goal,enemy}=f,units=s.armies.filter(a=>a.fight===goal&&a.men)
 if(!units.length||ruler(goal)!==enemy||!s.w[enemy].war){
  for(let a of s.armies)if(a.fight===goal)retreat(a)
  delete s.fronts[goal];return
 }
 enemyReserve(f)
 let share=units.reduce((n,a)=>n+a.men*unitFactor(a,true),0)/Math.max(1,s.force)
 f.air=airSupport(goal,'support')
 f.power=Math.round(attack(enemy,goal)*share)+f.air
 f.guard=defense(enemy)
 let ratio=f.power/Math.max(1,f.guard),w=s.w[enemy]
 f.days++
 f.delta=clamp((ratio-.82)*13,-9,12)
 f.progress=clamp(f.progress+f.delta)
 for(let a of units){
  a.xp=clamp(a.xp+(enacted('training')?2:1))
  a.morale=clamp(a.morale-(ratio>=1?1:ratio>=.82?2:6)-Number(a.posture===1)-Number(a.supply<30))
  if(f.days%(has("armor")?6:3)===0)f.loss+=takeLoss(a,Math.max(1,Math.ceil(f.guard*(a.posture===1?.055:a.posture===2?.03:.04)/units.length)))
  if(!a.men||a.morale<=0)retreat(a)
  else a.pos=linePosition(f,a.pos)
 }
 if(f.days%2===0){
  let fallen=Math.min(Math.max(0,w.force-4),Math.ceil(f.power*.035))
  w.force-=fallen;f.kills+=fallen
 }
 if(f.progress>=100&&units.some(a=>a.fight)){
  rememberBattle(f,'Sieg')
  for(let a of units)haltUnit(a)
  delete s.fronts[goal];resolveAssault(enemy,goal,f.loss)
 }else if(!units.some(a=>a.fight)||f.days>5&&f.progress<=0){
  rememberBattle(f,'Rückzug')
  for(let a of units)retreat(a)
  delete s.fronts[goal];armLoss(s.home);gain({mood:-3})
  headline('shield','Rückzug aus '+C[goal].n+' · '+f.loss+' Verluste.',enemy,'player')
 }
}
function counterAdvance(id){
 let w=s.w[id],goal=borderlands(id,s.home)[0]
 if(s.defenses[id]?.goal!==goal)s.defenses[id]={origin:centerCell(id),goal,progress:(w.pressure||0)*33,enemy:id}
 let f=s.defenses[id],local=s.armies.filter(a=>!a.fight&&!a.route?.air&&regionAt(a.pos)===goal)
 let share=local.reduce((n,a)=>n+a.men*unitFactor(a,false)*sectorBonus(a,f),0)/Math.max(1,s.force)
 f.guard=Math.round((power()+kit(s.home,id).def)*(.28+.72*share)+(enacted('bastion')?20:8)*s.w[goal].base+fleetSupport(goal,0)*(enacted('bastion')?1.1:1))
 f.air=airSupport(goal,'patrol');f.guard+=f.air
 f.power=Math.round(incoming(id)*(Object.values(s.fronts).some(t=>t.enemy===id)?.25:1))
 f.progress=clamp(f.progress+clamp((f.power/Math.max(1,f.guard)-1.04)*6,-4,4))
 if(f.progress&&s.days%6===0){
  if(local.length){
   let a=local[Math.floor(s.days/6)%local.length]
   a.xp=clamp(a.xp+(enacted('training')?4:2))
   takeLoss(a,Math.max(1,Math.floor(f.power*.035)))
  }
  w.force=Math.max(4,w.force-Math.ceil(f.guard*.03))
 }
 w.pressure=Math.floor(f.progress/33.333)
 if(f.progress>=100){
  if(goal===s.home){s.result='Hauptstadt gefallen';return}
  occupy(id,goal);w.pressure=0;delete s.defenses[id]
  for(let a of local)retreat(a)
  w.force=Math.max(4,w.force-8);armLoss(s.home)
 }
}
function navalBattle(id){
 let w=s.w[id]
 if(!s.patrols[id]){
  let p=portAt(centerCell(id)),coast=nearestCell(p,q=>regionAt(q)===id)
  s.patrols[id]=distance(loc(p),loc(coast))>35?{inland:true}:{pos:p,hp:Math.max(5,Math.round(w.force*.24)),until:0}
 }
 let t=s.patrols[id]
 if(t.inland)return
 if(t.hp<=0){if(s.days>=t.until)delete s.patrols[id];return}
 let ships=s.fleets.filter(u=>fleetStrength(u)&&distance(loc(u.pos),loc(t.pos))<320)
 t.battle=!!ships.length
 if(!ships.length)return
 t.days=(t.days||0)+1;t.goal=id
 let u=ships[0]
 t.hp-=Math.ceil(ships.reduce((n,f)=>n+fleetStrength(f),0)*.24)
 u.hull=Math.max(0,u.hull-Math.max(4,Math.min(18,t.hp)))
 if(!u.hull){
  let k=u.ships.findIndex(v=>v>0);u.ships[k]--;u.hull=100;retreat(u);t.loss=(t.loss||0)+1
  if(t.hp>0&&ships.length===1){rememberBattle(t,'Seerückzug',true);t.archived=false;t.loss=0;t.days=0}
  headline('ship',u.name+' verliert ein Schiff vor '+C[id].n+'.',id,'player')
 }
 if(t.hp<=0){
  t.battle=false;t.until=s.days+40;t.kills=1;rememberBattle(t,'Seesieg',true);w.force=Math.max(4,w.force-6)
  headline('ship','Seegefecht gewonnen · Küste von '+C[id].n+' gesichert.',id,'player')
 }
}
function advanceForces(){
 syncArmies();planDay();missionDay();supplyDay(supplyGraph());airDay()
 for(let u of formations()){
  if(!strengthOf(u)){if(u.route||u.fight)retreat(u);continue}
  if(u.route)movement(u)
  else if(!u.navy&&!u.fight){
   if(!friendly(u.pos))retreat(u)
   u.morale=clamp(u.morale+(u.supply>45?3:u.supply>0?1:0))
  }else if(u.navy&&u.hull<100&&u.order===0&&!refitTask(u)&&!fleetInBattle(u)&&inRange(u,s.home))u.hull=clamp(u.hull+3)
 }
 for(let f of Object.values(s.fronts))fightFront(f)
 for(let i of wars()){navalBattle(i);counterAdvance(i);if(s.result)break}
 syncArmies();missionResults()
}
