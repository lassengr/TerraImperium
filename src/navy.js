// Use the same sea grid, patrol radius and hull model as navalBattle().
function fleetInBattle(f){
 if(!f||!fleetStrength(f))return false
 return !!f.fight||Object.values(s.patrols).some(t=>t.hp>0&&distance(loc(f.pos),loc(t.pos))<320)
}
function refitTask(f){
 let i=s.fleets.indexOf(f)
 return s.tasks.find(t=>t.kind==='refit'&&t.key===i)
}
function transferRange(a,b){
 if(a===b)return true
 if(distance(loc(a),loc(b))>220)return false
 // Bound the search even for nearby but disconnected inland seas.
 let origin=loc(a),path=findPath(a,b,q=>seaGrid[q]===0&&distance(origin,loc(q))<=220)
 if(!path)return false
 let km=0
 for(let i=1;i<path.length;i++)km+=distance(loc(path[i-1]),loc(path[i]))
 return km<=220
}
function carriesDamage(f,type){
 // Only the leading ship takes damage. Send a spare first when possible.
 return f.hull<100&&f.ships[type]===1&&type===f.ships.findIndex(n=>n>0)
}
function shipTransferProblem(from,to,type){
 let a=s.fleets[from],b=s.fleets[to]
 if(![from,to,type].every(Number.isInteger)||!a||!b||from===to||!shipTypes[type])return 'Eine andere Flotte und einen Schiffstyp wählen.'
 if(onDuty(a)||onDuty(b))return forceLock(a)||forceLock(b)
 if(!a.ships[type])return 'Kein Schiff dieses Typs verfügbar.'
 if(a.route||b.route)return 'Beide Flotten müssen stillliegen.'
 if(refitTask(a)||refitTask(b))return 'Überholung läuft.'
 if(fleetInBattle(a)||fleetInBattle(b))return 'Im Seegefecht ist keine Übergabe möglich.'
 if(!fleetStrength(b))return ''
 if(carriesDamage(a,type)&&b.hull<100)return 'Vor dem Zusammenlegen eine Flotte reparieren.'
 if(!transferRange(a.pos,b.pos))return 'Der Seeweg darf höchstens 220 km betragen.'
 return ''
}
function transferShip(from,to,type){
 let reason=shipTransferProblem(from,to,type)
 if(reason)return reason
 let a=s.fleets[from],b=s.fleets[to]
 if(!fleetStrength(b)){b.pos=a.pos;b.order=0;b.hull=100}
 if(carriesDamage(a,type)){b.hull=a.hull;a.hull=100}
 a.ships[type]--;b.ships[type]++
 if(!fleetStrength(a)){a.pos=portAt(centerCell(s.home));a.order=0;a.hull=100}
 s.played=true
 log('ship',shipTypes[type][0]+' · '+a.name+' → '+b.name)
 return ''
}
function refitProblem(f){
 if(!f||!fleetStrength(f))return 'Keine Schiffe im Verband.'
 if(onDuty(f))return forceLock(f)
 if(fleetInBattle(f))return 'Seegefecht im Gange.'
 if(f.route||f.order!==0)return 'Heimatschutz wählen und Fahrt beenden.'
 if(!inRange(f,s.home)&&f.pos!==portAt(centerCell(s.home)))return 'Zum Heimathafen zurückkehren.'
 if(f.hull>=100)return 'Rumpf vollständig instand.'
 return ''
}
function refitOffer(i){
 let f=s.fleets[i],damage=100-(f?.hull??100)
 let price={gold:Math.ceil((20+damage*.6)*(has('yards')?.7:1)),iron:Math.max(1,Math.ceil(damage/40))}
 let reason=refitProblem(f)||(refitTask(f)?'Überholung läuft.':'')
 return {price,days:Math.max(1,Math.ceil(damage/14)),reason}
}
function refundRefit(t,why){
 for(let [k,v] of Object.entries(t.price)){
  let stock=goods.includes(k)?s.stock:s
  stock[k]+=Math.floor(v/2)
 }
 log('ship',t.name+' abgebrochen · '+why+' Hälfte erstattet.')
}
function checkRefits(){
 for(let i=s.tasks.length-1;i>=0;i--){
  let t=s.tasks[i]
  if(t.kind!=='refit')continue
  let why=refitProblem(s.fleets[t.key])
  if(why){s.tasks.splice(i,1);refundRefit(t,why)}
 }
}
function finishRefit(t){
 let f=s.fleets[t.key],why=refitProblem(f)
 if(why){refundRefit(t,why);return}
 f.hull=100
 log('ship',f.name+' · Werftüberholung abgeschlossen.')
}
