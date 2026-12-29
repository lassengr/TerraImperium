let editPlan=0,pen='',stroke=null,planUndo=[]
const currentPlan=()=>s.plans.find(p=>p.id===editPlan)
const planColors=['#49eee3','#c29aff','#87c9ff','#aeea77','#ff94ca','#fbe278']
const planTint=p=>planColors[(p.id-1)%planColors.length]
const two=n=>String(n).padStart(2,'0')
function dropEditor(){
 let p=currentPlan()
 if(p&&!p.line.length&&!p.active)s.plans=s.plans.filter(v=>v!==p)
 editPlan=0;pen='';stroke=null;planUndo=[];drag=null
 map.style.cursor='grab'
}
function openEditor(p){
 if(!commandMode)priorLayer=layer
 if(editPlan!==p.id)dropEditor()
 editPlan=p.id;commandMode=true;unitIndex=-1;layer=3;supplyOverlay=false
 pen=p.line.length?'':'line'
 let anchor=p.line[Math.floor(p.line.length/2)]??planUnits(p)[0]?.pos??centerCell(s.home)
 if(!p.line.length&&zoom<4){zoom=6;focusOn(null,loc(anchor))}
 if(p.line.length){zoom=Math.max(zoom,5);focusOn(null,loc(anchor))}
 show('')
}
function plannerAction(k){
 if(!k.startsWith('plan:'))return false
 let [,action,arg]=k.split(':'),p=currentPlan()
 if(action==='open'||action==='new'){
  let old=action==='open'&&(p||s.plans.find(v=>v.active)||s.plans.find(v=>v.status!=='done'))
  if(!old&&s.plans.length>=6){openEditor(s.plans[0]);toast('Sechs Pläne gespeichert. Lösche zuerst einen alten Plan.');return true}
  openEditor(old||newPlan(ownUnit()));return true
 }
 if(action==='pick'){let q=s.plans.find(v=>v.id===+arg);if(q)openEditor(q);return true}
 if(!p)return true
 if(action==='exit'){dropEditor();show('');return true}
 if(action==='war'){
  let r=planDiplomacy(p)
  if(r){target=r;selected=r;show('army');changeTab(1)}
  return true
 }
 if(action==='view'){
  let goal=p.stages[p.step]?.axis||p.arrow
  focusOn(null,loc(goal[Math.floor(goal.length/2)]??p.line[Math.floor(p.line.length/2)]??centerCell(s.home)))
  return true
 }
 if(action==='run'){
  if(p.active)stopPlan(p)
  else {let reason=startPlan(p);if(reason){toast(reason);return true}}
  pen='';stroke=null;commit(p.active?(paused?'Plan aktiv · Leertaste startet die Zeit.':'Befehle erteilt.'):'Plan angehalten.');return true
 }
 if(p.active)return true
 if(action==='tool'){pen=pen===arg?'':arg;stroke=null;render();return true}
 if(action==='undo'){
  let before=planUndo.pop()
  if(before){p.line=before.line;p.arrow=before.arrow}
  else if(p.arrow.length)p.arrow=[]
  else p.line=[]
  resetPlan(p);pen=p.line.length?'arrow':'line'
 }else if(action==='assign'){
  let u=s.armies.find(a=>a.uid===+arg)
  if(!u||onDuty(u)||u.route||u.fight||assignment(u)&&assignment(u)!==p)return true
  if(p.units.includes(u.uid))p.units=p.units.filter(k=>k!==u.uid)
  else p.units.push(u.uid)
  resetPlan(p)
 }else if(action==='all'){
  let available=s.armies.filter(a=>a.men&&!onDuty(a)&&!a.route&&!a.fight&&(!assignment(a)||assignment(a)===p))
  p.units=available.every(a=>p.units.includes(a.uid))?[]:available.map(a=>a.uid);resetPlan(p)
 }else if(action==='remove'){
  s.plans=s.plans.filter(v=>v!==p);dropEditor()
  if(s.plans.length)openEditor(s.plans.at(-1))
 }
 commit();return true
}
function planDiplomacy(p){
 if(p.status==='done')return
 if(p.blockedBy&&independent(p.blockedBy)&&!s.w[p.blockedBy].war)return p.blockedBy
 for(let q of p.arrow){
  let i=regionAt(q)
  if(i&&!friendly(q)&&!s.w[ruler(i)].war)return ruler(i)
 }
}
function beginStroke(e){
 if(!editPlan||!pen||e.button!==0||currentPlan()?.active)return false
 const p=unproject(e.clientX,e.clientY)
 if(p===null)return false
 stroke={id:e.pointerId,kind:pen,points:[p]};drag=null;hover=''
 clearTimeout(orderTimer);return true
}
function extendStroke(e){
 if(!stroke||stroke.id!==e.pointerId)return false
 const p=unproject(e.clientX,e.clientY)
 if(p!==null&&stroke.points.at(-1)!==p&&stroke.points.length<1400)stroke.points.push(p)
 return true
}
function endStroke(e){
 if(!extendStroke(e))return false
 let p=currentPlan(),old={line:p.line,arrow:p.arrow},drawing=stroke
 stroke=null
 let error=drawPlanStroke(p,drawing.kind,drawing.points)
 if(error){toast(error);schedule();return true}
 planUndo.push(old);if(planUndo.length>10)planUndo.shift()
 pen=drawing.kind==='line'?'arrow':''
 s.played=true;commit();return true
}
function plannerKeys(e){
 if(page)return false
 if(e.key.toLowerCase()==='g'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){plannerAction('plan:open');return true}
 if(!editPlan)return false
 if(e.key==='Escape'){
  if(stroke||pen){stroke=null;pen='';drag=null;render()}
  else plannerAction('plan:exit')
  return true
 }
 let k=e.ctrlKey&&e.key.toLowerCase()==='z'?'undo':e.key==='Enter'?'run':({q:'tool:line',e:'tool:arrow'})[e.key.toLowerCase()]
 if(k){e.preventDefault();plannerAction('plan:'+k);return true}
 return false
}
function planRoster(p){
 const units=planUnits(p),sum=units.reduce((n,a)=>n+a.men,0)
 let link=supplyGraph()
 return '<div class="ou-head"><div class="caps">Heeresgruppe</div><div class="between"><h2>Armeen</h2>'+button('Alle','plan:all','miniAction','Alle freien Armeen umschalten',p.active)+'</div></div><div class="unitStack">'+s.armies.map(a=>{
  let busy=assignment(a),checked=p.units.includes(a.uid),locked=p.active||onDuty(a)||a.fight||a.route||!a.men||(busy&&busy!==p)
  return button('<span class="choice">'+(checked?icon('check',15):'')+'</span><span class="grow"><b>'+a.name+'</b><small>'+(onDuty(a)?.name||(busy&&busy!==p?planTitle(busy):orderName(a)))+'</small><span class="dual"><i style="width:'+a.supply+'%;background:'+levelColor(a.supply)+'"></i></span></span><strong>'+a.men+'</strong>','plan:assign:'+a.uid,'unitCard'+(checked?' chosen':''),a.name+' · '+supplyLink(a,link).name,locked&&!checked||p.active)
 }).join('')+'</div><div class="groupSum"><span>'+units.length+' zugewiesen</span><strong>'+sum+' Truppen</strong></div>'+button(icon('left',16)+'Zum Oberkommando','plan:exit','backToWorld')
}
function planPanel(p){
 let war=planDiplomacy(p),units=planUnits(p)
 let ready=units.filter(a=>a.pos===p.slots?.[a.uid]).length
 let goals=[...new Set(p.arrow.map(regionAt).filter(Boolean))]
 let target=p.arrow.length?regionAt(p.arrow.at(-1)):null
 let text=p.status==='done'?'Ziel erreicht. Die Armeen stehen wieder zur Verfügung.':p.note||(!units.length?'Wähle mindestens eine Armee links.':pen==='line'?'Ziehe die Front auf eigenem oder verbündetem Gebiet.':pen==='arrow'?'Ziehe von der Front aus einen Pfeil ins Zielgebiet.':!p.line.length?'Zeichne eine Frontlinie.':p.status==='hold'?'Die Armeen halten die Front. Bis zu 18 % mehr Schutz in der Nähe eines gegnerischen Vorstoßes.':!p.active?(p.arrow.length?'Der Angriff startet nach dem Aufmarsch. Jeder feindliche Abschnitt kostet 35 Gold je Armee, ein Transport zusätzlich 45.':'Ohne Pfeil halten die Truppen die Front. Mit Pfeil rücken sie nach dem Aufmarsch vor.'):p.formed?'Die Verbände rücken selbstständig vor.':'Die Armeen beziehen ihre Stellungen.')
 let busy=Object.values(s.fronts).filter(f=>units.some(a=>a.fight===f.goal))
 let steps=units.map(a=>a.route?a.route.steps.length-a.route.index-1:0)
 let current=p.stages[p.step]?.goal
 let row=p.active&&p.formed?'Abschnitt '+Math.min(p.step+1,p.stages.length)+' / '+p.stages.length:units.length+' '+(units.length===1?'Armee':'Armeen')
 if(p.status==='done')row='Abgeschlossen'
 if(p.status==='hold')row=ready+' in Stellung'
 if(p.active&&!p.formed)row=ready+' / '+units.length+' in Stellung'
 let done=p.status==='done'?100:!p.active?0:p.formed?(p.stages.length?(p.step+(busy[0]?.progress||0)/100)*100/p.stages.length:100):ready*100/Math.max(1,units.length)
 return '<div class="planTop"><div class="between"><span class="caps">Schlachtpläne</span>'+button(icon('plus',15)+'Neu','plan:new','miniAction','Weiteren Plan anlegen',s.plans.length>=6||!p.line.length)+'</div><div class="planTabs">'+s.plans.map(q=>button('<i style="background:'+planTint(q)+'"></i>'+two(q.id),'plan:pick:'+q.id,q===p?'on':'',planTitle(q)+' · '+planStates[q.status])).join('')+'</div></div>'+
 '<div class="planSheet"><div class="between"><h2>'+planTitle(p)+'</h2>'+sq('focus','plan:view','Auf der Karte anzeigen')+'</div>'+
 '<div class="between"><b class="'+(p.active?'good':'gold')+'">'+planStates[p.status]+'</b><small>'+row+'</small></div>'+meter(done)+
 '<div class="planSteps">'+detail('front','Frontlinie',p.line.length?fmt(pathLength(p.line))+' km':'Offen')+
 detail('offensive','Angriffsziel',target?C[target].n:'Halten')+
 (current?detail('flag','Abschnitt',C[current].n):'')+(Math.max(...steps)>0?detail('calendar','Ankunft',Math.max(...steps)+' T.'):'')+'</div>'+
 (goals.length>1?'<div class="itinerary">'+goals.map(i=>'<span title="'+C[i].n+'">'+flag(i)+i+'</span>').join(icon('right',12))+'</div>':'')+
 '<p class="planNote">'+text+'</p>'+
 (war?button(icon('military',16)+C[war].n+' · Krieg & Frieden','plan:war','btn full','Kriegsführung öffnen'):'')+busy.map(battleCard).join('')+
 '<div class="planSmall">'+button(icon('undo',16)+'Zurück','plan:undo','miniAction','Zeichnung zurücknehmen · Strg+Z',p.active||!p.line.length)+button(icon('trash',15)+'Löschen','plan:remove','miniAction','Plan entfernen',p.active)+'</div></div>'
}
function pathLength(points){let n=0;for(let i=1;i<points.length;i++)n+=distance(loc(points[i-1]),loc(points[i]));return n}
function planBar(){
 let p=currentPlan(),bar=$('#planbar')
 if(!p){
  let active=s.plans.filter(v=>v.active).length
  bar.innerHTML=button(icon('offensive',21)+'Schlachtplan'+(active?'<b>'+active+'</b>':'<kbd>G</kbd>'),'plan:open','planOpen','Fronten und Angriffspfeile zeichnen')
  return
 }
 bar.innerHTML='<div class="drawTools">'+button(icon('front',21)+'Frontlinie<kbd>Q</kbd>','plan:tool:line',pen==='line'?'drawing':'','Auf eigenem Boden ziehen',p.active)+
 button(icon('offensive',21)+'Angriff<kbd>E</kbd>','plan:tool:arrow',pen==='arrow'?'drawing arrow':'','Pfeil von der Front ins Ziel ziehen',p.active||!p.line.length)+
 button(icon(p.active?'pause':'run',17)+(p.active?'Anhalten':p.status==='paused'?'Fortsetzen':'Ausführen'),'plan:run','execute'+(p.active?' running':''),'Plan aktivieren · Eingabe',!p.active&&(!p.line.length||!planUnits(p).length))+
 button(icon('close',17),'plan:exit','dismiss','Planansicht schließen')+'</div>'
}
// Render the stored geographic strokes every time the globe rotates or zooms.
function paintPath(cells,arrow,color,alpha,number,live){
 if(!cells?.length)return
 let path=new Path2D(),pts=[],last=null,remaining=0,ticks=[]
 const raw=cells.map(plotCell)
 for(let j=0;j<raw.length;j++){
  let [x,y,z]=raw[j]
  // Smooth the raster staircase while preserving the original endpoints and waypoints.
  let radius=Math.min(j,raw.length-j-1,arrow?4:2)
  if(radius){
   let n=1
   for(let k=1;k<=radius;k++){x+=raw[j-k][0]+raw[j+k][0];y+=raw[j-k][1]+raw[j+k][1];n+=2}
   x/=n;y/=n
  }
  if(z<=.025){last=null;continue}
  if(!last)path.moveTo(x,y)
  else{
   path.lineTo(x,y)
   remaining+=Math.hypot(x-last.x,y-last.y)
   if(remaining>15){ticks.push([x,y,Math.atan2(y-last.y,x-last.x)]);remaining=0}
  }
  last={x,y};pts.push(last)
 }
 if(!pts.length)return
 ink.save();ink.globalAlpha=alpha;ink.lineCap='round';ink.lineJoin='round'
 let strokeWith=(style,w)=>{ink.lineWidth=w;ink.strokeStyle=style;ink.stroke(path)}
 strokeWith('#03111ee0',arrow?14:7);strokeWith(color,arrow?10:4)
 if(arrow){
  strokeWith('#27192688',6);ink.setLineDash([6,7]);ink.lineDashOffset=live?-(s.days+elapsed/1000)*5:0;strokeWith('#ffe2bb',1.8);ink.setLineDash([])
  let tip=pts.at(-1),start=pts.slice().reverse().find(p=>Math.hypot(tip.x-p.x,tip.y-p.y)>16)||pts[0]
  if(last&&tip!==start){
   ink.save();ink.translate(tip.x,tip.y);ink.rotate(Math.atan2(tip.y-start.y,tip.x-start.x));ink.beginPath()
   ink.moveTo(6,0);ink.lineTo(-18,14);ink.lineTo(-12,0);ink.lineTo(-18,-14);ink.closePath()
   ink.strokeStyle='#151520';ink.lineWidth=3;ink.stroke();ink.fillStyle=color;ink.fill();ink.restore()
  }
 }else{
  for(let [x,y,a] of ticks){
   ink.save();ink.translate(x,y);ink.rotate(a);ink.fillStyle=color;ink.fillRect(-1.3,-7,2.6,14);ink.restore()
  }
  for(let q of [pts[0],pts.at(-1)]){
   ink.beginPath();ink.arc(q.x,q.y,5,0,Math.PI*2);ink.fillStyle='#061627';ink.fill();ink.strokeStyle=color;ink.lineWidth=2;ink.stroke()
  }
  if(number){
   let q=pts[0];ink.fillStyle='#04121d';ink.fillRect(q.x-17,q.y-29,34,19);ink.fillStyle=color;ink.font='bold 12px Consolas';ink.textAlign='center';ink.fillText(two(number),q.x,q.y-15)
  }
 }
 ink.restore()
}
function drawPlans(){
 for(let p of s.plans){
  if(editPlan!==p.id&&!commandMode&&layer!==3&&!p.active)continue
  let alpha=editPlan===p.id?1:editPlan?.4:p.active?.9:.53
  if(editPlan!==p.id||stroke?.kind!=='line')paintPath(p.line,false,planTint(p),alpha,p.id,p.active)
  if(editPlan!==p.id||!stroke)paintPath(p.arrow,true,'#ff815e',alpha,p.id,p.active)
 }
 if(stroke)paintPath(stroke.points,stroke.kind==='arrow',stroke.kind==='arrow'?'#ff8b67':planTint(currentPlan()),1,0,false)
}
