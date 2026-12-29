// Campaign state uses geographic grid cells and stable army numbers, never screen coordinates.
function initPlans(g){
 g.plans=(g.plans||[]).filter(p=>p.line.length);g.planNumber??=0
 for(let a of g.armies)a.uid??=parseInt(a.name,10)
}
const planUnits=p=>s.armies.filter(a=>p.units.includes(a.uid)&&a.men)
const assignment=a=>s.plans.find(p=>p.units.includes(a.uid)&&p.status!=='done')
const planTitle=p=>'Operation '+String(p.id).padStart(2,'0')
const planStates={draft:'Entwurf',form:'Aufmarsch',hold:'Front halten',move:'Vormarsch',battle:'Im Gefecht',wait:'Wartet',paused:'Angehalten',done:'Ziel erreicht'}
function newPlan(lead){
 let free=s.armies.filter(a=>a.men&&!a.route&&!a.fight&&!assignment(a)&&!onDuty(a))
 const p={id:++s.planNumber,units:(free.includes(lead)?[lead]:free).map(a=>a.uid),line:[],arrow:[],stages:[],step:0,status:'draft',active:false,formed:false,note:''}
 s.plans.push(p);return p
}
function gridGap(a,b){return Math.hypot(wrapX(a%nx-b%nx),Math.floor(a/nx)-Math.floor(b/nx))}
function densify(cells){
 let out=[cells[0]]
 for(let j=1;j<cells.length;j++){
  const a=cells[j-1],b=cells[j],dx=wrapX(b%nx-a%nx),dy=Math.floor(b/nx)-Math.floor(a/nx),n=Math.max(Math.abs(dx),Math.abs(dy))
  for(let k=1;k<=n;k++)out.push((a%nx+Math.round(dx*k/n)+nx)%nx+(Math.floor(a/nx)+Math.round(dy*k/n))*nx)
 }
 return out
}
function landSnap(p,test,range){
 if(test(p))return p
 return cellAround(p,range,test)
}
function cellAround(p,r,test){
 let best=-1,score=Infinity
 for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
  let d=x*x+y*y
  if(d>=score||d>r*r)continue
  let i=(p%nx+x+nx)%nx+(Math.floor(p/nx)+y)*nx
  if(i>=0&&i<seaGrid.length&&test(i)){best=i;score=d}
 }
 return best
}
function traceFront(cells){
 // Snap small overshoots to accessible ground, then bridge gaps along the friendly side.
 let out=[]
 for(let p of cells){
  let q=landSnap(p,friendly,13)
  if(q<0)return null
  let last=out.at(-1)
  if(q===last)continue
  if(last!=null&&gridGap(last,q)>1.5){
   let path=findPath(last,q,i=>friendly(i)&&gridGap(q,i)<28)
   if(!path)return null
   out.push(...path.slice(1))
  }else out.push(q)
 }
 return out
}
function drawPlanStroke(p,kind,points){
 if(p.active||!points?.length)return 'Plan zuerst anhalten.'
 let cells=densify(points)
 if(cells.length<3)return 'Ziehe eine längere Linie auf dem Globus.'
 if(cells.length>2400)return 'Zeichne einen kürzeren Abschnitt.'
 if(kind==='line'){
  let line=traceFront(cells)
  if(!line||line.length<2)return 'Die Front muss auf eigenem oder verbündetem Boden liegen.'
  p.line=line;p.arrow=[]
 }else{
  if(!p.line.length)return 'Zuerst eine Frontlinie zeichnen.'
  let tip=landSnap(cells.at(-1),q=>!!regionAt(q),3)
  if(tip<0)return 'Der Angriffspfeil muss an Land enden.'
  // Connect the tail to the closest point of the front even when drawn a little away.
  let hook=p.line.reduce((a,b)=>gridGap(a,cells[0])<gridGap(b,cells[0])?a:b)
  if(gridGap(hook,cells[0])>45)return 'Beginne den Pfeil näher an deiner Front.'
  p.arrow=densify([hook,...cells,tip])
 }
 resetPlan(p);return ''
}
function resetPlan(p){
 p.step=0;p.formed=false;p.active=false;p.status='draft';p.note='';p.stages=[];p.slots={};delete p.blockedBy
}
function stagesFor(p){
 let parts=[]
 for(let q of p.arrow){
  let goal=regionAt(q)
  if(!goal)continue
  if(parts.at(-1)?.goal!==goal)parts.push({goal,axis:[]})
  parts.at(-1).axis.push(q)
 }
 // Friendly bends are waypoints. Hostile sections shape the advance across the target.
 // Keep each army in its own sector until the order to enter foreign territory is legal.
 if(parts.length>1&&friendly(parts[0].axis[0])&&parts[0].axis.length<=14)parts.shift()
 let stages=[]
 for(let part of parts){
  let {goal,axis}=part
  if(friendly(axis[0])){
   for(let j=9;j<axis.length-2;j+=10)stages.push({goal,axis:[axis[j]]})
  }
  stages.push({goal,axis})
 }
 return stages
}
function armySlots(p,units){
 let pool=units.slice(),slots={}
 for(let j=0;j<units.length;j++){
  const mark=p.line[Math.round((p.line.length-1)*(j+.5)/units.length)]
  let a=pool.reduce((a,b)=>distance(loc(mark),loc(a.pos))<distance(loc(mark),loc(b.pos))?a:b)
  slots[a.uid]=mark;pool.splice(pool.indexOf(a),1)
 }
 return slots
}
function startPlan(p){
 const units=planUnits(p)
 if(!p.line.length||!units.length)return 'Zeichne eine Front und weise mindestens eine Armee zu.'
 if(units.some(onDuty))return 'Einheit ist mit einem Kampfverband im Einsatz.'
 if(units.some(a=>assignment(a)&&assignment(a)!==p))return 'Ein Verband gehört bereits zu einem anderen Plan.'
 if(units.some(a=>a.fight||a.route))return 'Ein Verband hat noch einen laufenden Befehl.'
 if(p.line.some(i=>!friendly(i))&&!p.formed)return 'Die Front liegt nicht mehr auf zugänglichem Gebiet.'
 if(!p.formed||p.status==='done'){
  p.slots=armySlots(p,units);p.stages=stagesFor(p);p.step=0;p.formed=false
 }
 p.active=true;p.note='';p.status=p.formed?'move':'form';s.played=true
 log('military',planTitle(p)+' gestartet.');return ''
}
function stopPlan(p,note=''){
 for(let a of planUnits(p)){
  if(a.route?.plan===p.id){
   if(a.route.air)retreat(a)
   else haltUnit(a)
  }
  if(a.fight&&a.planFight===p.id)retreat(a,true)
  delete a.planFight
 }
 const step=p.stages[p.step]
 if(step){step.sent=false;step.invaded=false;step.secured=false}
 p.status='paused';p.active=false;p.note=note
}
function planWait(p,text,enemy){
 p.status='wait';p.note=text;p.blockedBy=enemy
}
// A defensive line is most effective where it actually meets the enemy advance.
function sectorBonus(a,f){
 let p=assignment(a)
 if(!p?.active||a.route||a.pos!==p.slots?.[a.uid])return 1
 let reach=350
 for(let q of lineAt(f).line)reach=Math.min(reach,distance(loc(a.pos),loc(q)))
 return 1+.18*clamp((350-reach)/200,0,1)
}
function planDay(){
 for(let p of s.plans){
  if(!p.active)continue
  const units=planUnits(p)
  if(!units.length){stopPlan(p,'Keine einsatzfähigen Truppen.');continue}
  let engaged=units.filter(a=>a.fight),moving=units.filter(a=>a.route)
  if(engaged.length||moving.length){
   p.status=engaged.length?'battle':p.formed?'move':'form'
   continue
  }
  p.note='';delete p.blockedBy
  if(!p.formed&&units.every(a=>a.pos===p.slots[a.uid]))p.formed=true
  if(p.formed&&!p.arrow.length){
   if(units.some(a=>a.pos!==p.slots[a.uid])){stopPlan(p,'Abschnitt verloren. Neue Front zeichnen.');continue}
   p.status='hold';continue
  }
  let stage=p.formed?p.stages[p.step]:null
  if(p.formed&&stage){
   if(stage.invaded&&!s.w[stage.goal].owned){
    stopPlan(p,'Angriff abgebrochen. Prüfe Stärke und Versorgung.');continue
   }
   if(stage.sent){
    if(!friendly(stage.axis.at(-1))){stopPlan(p,'Zutritt entfallen.');continue}
    if(stage.invaded&&!stage.secured){
     // Regroup at the drawn objective before carrying on to the next country.
     stage.secured=true;stage.invaded=false;stage.sent=false
    }else stage=p.stages[++p.step]
   }
  }
  if(p.formed&&!stage){
   p.active=false;p.status='done';p.units=[];log('flag',planTitle(p)+' · Ziel erreicht.');continue
  }
  if(!p.formed&&units.some(a=>!friendly(p.slots[a.uid]))){
   planWait(p,'Die Front ist nicht mehr zugänglich.');continue
  }
  let hostile=stage&&!friendly(stage.axis[0]),id=stage&&ruler(stage.goal)
  if(hostile&&!s.w[id].war){planWait(p,'Kein Kriegszustand mit '+C[id].n+'.',id);continue}
  if(hostile&&units.some(a=>a.morale<30||a.supply<20)){
   planWait(p,'Erholung nötig · 30 % Moral und 20 % Nachschub.');continue
  }
  const orders=[]
  let cost=0,reason=''
  for(let a of units){
   let dest=stage?stage.axis.at(-1):p.slots[a.uid]
   if(a.pos===dest)continue
   let order=planCourse(a,dest,regionAt(dest))
   if(typeof order==='string'){reason=order;break}
   cost+=order.price;orders.push([a,order.route])
  }
  if(reason||cost>s.gold){
   planWait(p,reason||'Nicht genug Gold · '+cost+' benötigt.');continue
  }
  // Commit one batch, so a failed path or an empty treasury cannot split an army group.
  s.gold-=cost
  for(let [a,r] of orders){
   a.dig=0;r.plan=p.id
   if(hostile){r.axis=stage.axis;a.planFight=p.id}
   a.route=r
  }
  if(stage){stage.sent=true;stage.invaded=!!hostile}
  p.status=p.formed?'move':'form'
 }
}
