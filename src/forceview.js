// Transient controls. Only confirmed compositions and issued orders enter a save.
const forceDesk={id:0,draft:null,pick:false,watch:0,goal:'',limit:7,fallback:0,repeat:false,confirm:'',reports:false}
const taskById=id=>s.taskForces.find(g=>g.id===id)
function resetForceDesk(id=0){
 Object.assign(forceDesk,{id,draft:null,pick:false,watch:0,goal:'',limit:7,fallback:0,repeat:false,confirm:'',reports:false})
}
function openForce(g){
 resetForceDesk(g?.id)
 show('fleet',5)
}
function dutyLink(u){
 let g=onDuty(u)
 return button(icon('joint',16)+g.name+' · Einsatz öffnen',()=>openForce(g),'btn full forceDuty')
}
function forceDraft(g){
 let keys=g?g.keys.slice():[...forceRoster()].filter(([k,u])=>!forceOwner(k)&&!forceAvailability(u)).map(([k])=>k)
 return {id:g?.id||0,name:g?.name||'Expeditionsflotte '+(s.forceSerial+1),keys,chief:g?.chief||0}
}
function switchDraft(g){
 forceDesk.confirm='';forceDesk.draft=forceDraft(g);render()
}
function submitDraft(){
 let result=saveForce(forceDesk.draft)
 if(typeof result==='string')return toast(result)
 resetForceDesk(result.id);commit(result.name+' · Verband bereit.')
}
function chooseMissionTarget(goal){
 forceDesk.goal=goal;forceDesk.pick=false;forceDesk.confirm=''
 show('fleet',5)
}
function pickMission(){
 if(commandMode)handleOrders('standdown')
 unitIndex=-1;forceDesk.pick=true;forceDesk.watch=0
 if(layer>=4)layer=0
 show('');focusOn(forceDesk.goal)
}
function watchMission(g){
 if(commandMode)handleOrders('standdown')
 unitIndex=-1;forceDesk.watch=g.id;layer=3;zoom=Math.max(4.8,zoom)
 show('');focusOn(g.op.goal)
}
function missionPhase(op){
 let front=op.attack&&s.fronts[op.goal]
 if(front)return 'Gefecht · '+Math.floor(front.progress)+' %'
 if(op.elapsed<op.arrival)return 'Ankunft in '+(op.arrival-op.elapsed)+' T.'
 if(op.attack)return 'Vorstoß'
 return op.limit?'Sicherung · noch '+(op.arrival+op.limit-op.elapsed)+' T.':'Gebiet sichern'
}
function activeForceCards(){
 let groups=s.taskForces.filter(g=>g.op)
 if(!groups.length)return ''
 return '<div class="forceStrip">'+groups.map(g=>{
  let op=g.op,front=op.attack&&s.fronts[op.goal]
  let pct=front?front.progress:100*op.elapsed/Math.max(1,op.arrival)
  return button(flag(op.goal)+'<div class="grow"><b>'+g.name+'</b><small>'+C[op.goal].n+' · '+missionPhase(op)+'</small></div>'+icon('right',16)+'<i style="width:'+clamp(pct)+'%"></i>','task-view-'+g.id,'activeForce'+(op.attack?' strike':''),'Kampfverband öffnen · K')
 }).join('')+'</div>'
}
function missionBrief(){
 if(forceDesk.pick){
  let g=taskById(forceDesk.id)
  return '<div class="pickWing forcePick">'+icon('focus',21)+'<div><b>'+g.name+' · Ziel wählen</b><small>Land anklicken, danach den Auftrag prüfen.</small></div>'+button(icon('close',17),'task-cancel','square','Abbrechen · Esc')+'</div>'
 }
 let g=taskById(forceDesk.watch)
 if(!g?.op){forceDesk.watch=0;return ''}
 return '<div class="pickWing forcePick">'+flag(g.op.goal)+'<div><b>'+g.name+'</b><small>'+C[g.op.goal].n+' · '+missionPhase(g.op)+'</small></div>'+button('Einsatz','task-open','btn active')+button(icon('close',17),'task-hide','square','Ausblenden')+'</div>'
}
function drawMissionGoals(){
 if(editPlan||airPick||layer===5)return
 ink.save()
 for(let g of s.taskForces){
  if(!g.op)continue
  let [x,y,z]=pt(g.op.goal)
  if(z<.03)continue
  let color=g.op.attack?'#ff9b76':'#61efdd'
  ink.save();ink.translate(x,y)
  ink.lineWidth=2;ink.strokeStyle=color;ink.shadowColor='#021725'
  for(let n=0;n<4;n++){
   ink.rotate(Math.PI/2);ink.beginPath();ink.arc(0,0,23,.19,1.38);ink.moveTo(16,0);ink.lineTo(30,0);ink.stroke()
  }
  ink.restore()
 }
 ink.restore()
}
const unitTitle=u=>u.name||wingName(u)
const branchIcon=k=>k.startsWith('land-')?'military':k.startsWith('sea-')?'ship':'jet'
function forceMemberStatus(u,o,op){
 if(o.role==='reserve')return 'Reserve'
 if(!o.launched)return o.contact?'Wartet auf Front':'Start in '+Math.max(0,o.due-op.elapsed)+' T.'
 if(o.oil)return u.order?wingStatus(u):'Zurück'
 if(u.navy&&!fleetStrength(u)||!u.navy&&!u.men)return 'Ausgefallen'
 if(u.fight||u.route||u.navy&&fleetInBattle(u))return orderName(u)
 if(u.navy?!inRange(u,op.goal):regionAt(u.pos)!==op.goal)return 'Rückzug'
 return 'Vor Ort'
}
function forceRosterView(g,draft,plan){
 let roster=forceRoster(),keys=(draft||g).keys
 let available=[...roster].filter(([k,u])=>keys.includes(k)||draft&&(!u.navy||fleetStrength(u)))
 let count=keys.filter(k=>roster.has(k)).length
 let pickAll=draft?button(count?'Auswahl leeren':'Alle freien',()=>{
  draft.keys=count?[]:available.filter(([k,u])=>!forceAvailability(u)&&(!forceOwner(k)||forceOwner(k).id===draft.id)).map(([k])=>k)
  render()
 },'clearForce'):''
 let title='<div class="forceCaption"><span>'+(draft?'Einheiten auswählen':'Einsatzgliederung')+'</span><b>'+count+'</b>'+pickAll+'</div>'
 let html=available.map(([k,u])=>{
  let branch=branchIcon(k),owner=forceOwner(k),chosen=keys.includes(k)
  let reason=draft&&!chosen?(owner&&owner.id!==draft.id?'Bei '+owner.name:forceAvailability(u)):''
  let o=plan?.orders?.find(v=>v.key===k),op=draft?null:g?.op
  let detail=reason||(o?missionRoles[o.role]:forceAvailability(u)||(branch==='jet'?C[u.base].n:u.navy?formationCount(u)+(formationCount(u)===1?' Schiff':' Schiffe'):C[regionAt(u.pos)]?.n||orderName(u)))
  let level=u.navy?u.hull:branch==='jet'?u.readiness:u.supply
  let status=op&&o?forceMemberStatus(u,o,op):o?.issue?'Prüfen':o&&o.role!=='reserve'?(o.contact?'Ab Front':!o.days?'Vor Ort':'Tag '+(o.due+o.days)):branch==='jet'?u.readiness+' %':u.navy?fleetStrength(u):u.men
  let tag=u.navy?'Rumpfzustand':branch==='jet'?'Bereitschaft':'Nachschub'
  let morale=branch==='military'&&!draft?' <span class="unitMorale'+(u.morale<=40?' bad':'')+'" title="Moral">'+icon('heart',12)+Math.round(u.morale)+' %</span>':''
  let body=icon(branch,19)+'<div class="grow"><b>'+unitTitle(u)+'</b><small>'+detail+morale+'</small><div class="unitGauge"><i style="width:'+level+'%"></i></div></div>'+
   '<span class="forceEta'+(o?.issue?' bad':'')+'">'+status+'</span>'+(draft?'<i class="forceCheck">'+(chosen?icon('check',14):'')+'</i>':'')
  let css='forceUnit '+branch+(chosen?' linked':'')
  if(!draft)return '<div class="'+css+'" title="'+(o?.issue||tag+' · '+level+' %')+'">'+body+'</div>'
  return button(body,()=>{
   draft.keys=chosen?keys.filter(z=>z!==k):[...keys,k];render()
  },css,reason||tag+' · '+level+' %',!!reason)
 }).join('')
 let counts=['land','sea','wing'].map(b=>keys.filter(k=>k.startsWith(b+'-')&&roster.has(k)).length)
 return '<section>'+title+'<div class="forceList jointRows">'+(html||note('Keine Einheiten. Über Bearbeiten neu besetzen.'))+'</div>'+
 '<div class="forceCounts">'+['Heer','Marine','Luftwaffe'].map((name,i)=>flex(['military','ship','jet'][i],name+' · '+counts[i])).join('')+'</div></section>'
}
function commanderBadge(i){
 return '<svg class="chiefBadge" viewBox="0 0 42 48" aria-hidden="true"><path d="M2 4L21 1 40 4V26Q40 38 21 47Q2 38 2 26Z" fill="#102c42" stroke="currentColor"/><path d="M6 22L21 31 36 22M8 29L21 37 34 29" fill="none" stroke="currentColor" stroke-width="2.7"/><path transform="translate(9,4)" fill="currentColor" d="'+['M12 1L15 8H23L17 13 19 21 12 16 5 21 7 13 1 8H9Z','M11 7H7V5H11V1H13V5H17V7H13V17Q18 16 19 12H16L21 9 23 14 21 13Q19 19 12 21Q5 19 3 13L1 14 3 9 8 12H5Q6 16 11 17Z','M13 1L4 13H11L9 22 21 9H14L17 1Z'][i]+'"/></svg>'
}
function forceEditor(d){
 return '<section class="forceSheet"><label class="forceCaption" for="forceName">Name des Kampfverbands</label>'+
 '<input id="forceName" maxlength="32" autocomplete="off" spellcheck="false" value="'+forceName(d.name)+'">'+
 '<div class="forceCaption">Oberbefehl</div><div class="chiefOptions">'+commanders.map((c,i)=>
 button(commanderBadge(i)+'<div class="grow"><b>'+c.name+' · '+c.style+'</b><small>'+c.info+'</small></div>'+(d.chief===i?icon('check',17):''),()=>{d.chief=i;render()},'chiefOption'+(d.chief===i?' picked':''))).join('')+'</div>'+
 '<div class="forceActions">'+(s.taskForces.length?button('Abbrechen',()=>{forceDesk.draft=null;render()}):'')+
 button(icon('check',17)+(d.id?'Änderungen speichern':'Verband aufstellen'),submitDraft,'primary establish','',!d.keys.length)+'</div></section>'
}
function forceTargets(){
 let rank=k=>s.w[ruler(k)].war?0:s.w[k].owned?1:2
 return [...ids].sort((a,b)=>rank(a)-rank(b))
}
function missionWindow(g){
 let d=forceDesk,op=g.op,goal=op?.goal||d.goal,plan=op||prepareMission(g,goal),chief=commanders[g.chief]
 let upper='<div class="chiefLine">'+commanderBadge(g.chief)+'<div><b>'+chief.name+' · '+chief.style+'</b><small>'+chief.info+'</small></div></div>'
 let html=''
 if(op){
  let front=op.attack&&s.fronts[goal]
  let pct=front?front.progress:100*op.elapsed/Math.max(1,op.arrival)
  html='<div class="forceTarget">'+flag(goal)+'<div class="grow"><b>'+C[goal].n+'</b><small>'+missionPhase(op)+'</small></div>'+
   button(icon('globe',16)+' Lage',()=>watchMission(g),'btn watchMission')+'</div>'+meter(pct)+
   '<div class="forceCounts">'+flex('calendar','Tag '+op.elapsed)+flex('military',op.losses+(op.losses===1?' Verlust':' Verluste'))+flex('jet',op.sorties+(op.sorties===1?' Flug':' Flüge'))+flex('drop',(op.oil+(op.extraOil||0))+' Öl')+'</div>'+
   (op.fallback?'<small>Automatischer Rückzug bei '+op.fallback+' % Moral.</small>':'')+
   (op.orders.some(o=>o.role==='attack'||o.role==='hold')?'<div class="forceLogistics">'+flex('truck',op.convoy?'Nachschub · '+op.convoy+' T.':'Nachschubkonvoi')+'<small>Ein Fahrzeug versorgt alle Armeen 10 Tage lang mit je +6 Nachschub pro Tag.</small>'+
   (op.convoy?meter(op.convoy*10):s.factory.stock.trucks?button('Konvoi senden · 1 Fahrzeug',()=>{if(sendConvoy(g))commit('Nachschubkonvoi unterwegs.')},'btn full sendConvoy','',!op.orders.some(o=>o.role==='hold'||o.role==='attack')):button('Fahrzeuge produzieren',()=>openIndustry(0,'trucks'),'btn full'))+'</div>':'')+
   button(icon('close',16)+' Einsatz beenden',()=>{finishMission(g);commit('Einsatz beendet. Ausstehende Starts wurden erstattet.')},'btn full endMission')
 }else{
  let valid=!plan.issue
  let hasWing=plan.orders?.some(o=>o.oil)
  let arrivals=plan.orders?.filter(o=>o.role!=='reserve'&&!o.contact)||[]
  html='<div class="forceCaption">Einsatzziel</div><div class="forceTarget">'+flag(goal)+countriesSelect('force-goal',goal,forceTargets())+
   button(icon('globe',17)+' Karte',pickMission,'btn pickMission','Ziel auf dem Globus wählen')+'</div>'+
   (valid?'<div class="forceQuote">'+flex('coins',plan.gold+' Gold')+flex('drop',plan.oil+' Öl')+flex('calendar',plan.arrival?'Bis zu '+plan.arrival+' T.':'Vor Ort')+'</div>':'<div class="forceIssue">'+plan.issue+'</div>')+
   (valid&&arrivals.length?'<div class="forceTimeline">'+['military','ship','jet'].map((b,i)=>{
    let units=arrivals.filter(o=>branchIcon(o.key)===b)
    if(!units.length)return ''
    let from=Math.min(...units.map(o=>o.due)),end=Math.max(...units.map(o=>o.due+o.days)),max=Math.max(1,plan.arrival)
    return '<div class="'+b+'">'+icon(b,14)+'<span>'+['Heer','Marine','Luftwaffe'][i]+'</span><i><em style="left:'+100*from/max+'%;width:'+100*(end-from)/max+'%"></em></i><b>'+(end?'Tag '+end:'Vor Ort')+'</b></div>'
   }).join('')+'</div>':'')+
   (valid&&!plan.attack?'<div class="duration"><span>Sichern</span>'+[7,30,0].map(n=>button(n?n+' Tage':'Dauerhaft',()=>{d.limit=n;render()},'btn'+(d.limit===n?' active':''))).join('')+'</div>':'')+
   (valid&&plan.attack?'<div class="duration fallback"><span>Rückzug bei Moral</span>'+[0,20,40].map(n=>button(n?n+' %':'Aus',()=>{d.fallback=n;render()},'btn'+(d.fallback===n?' active':''),'Sobald eine Armee diese Moral erreicht, zieht sich der Verband zurück.')).join('')+'</div>':'')+
   (valid&&hasWing?button(icon(d.repeat?'check':'calendar',16)+' Flüge nach Wartung wiederholen · '+(d.repeat?'An':'Aus'),()=>{d.repeat=!d.repeat;render()},'btn full repeatFlights'+(d.repeat?' active':''),'Jeder weitere Flug kostet erneut Erdöl.'):'')+
   (plan.orders?.some(o=>o.role==='reserve')?'<small>Einheiten ohne passenden Auftrag bleiben in Reserve.</small>':'')+
   (valid||s.w[ruler(goal)].war||s.w[goal].owned?button(icon(plan.attack?'offensive':'shield',17)+(s.w[goal].owned?'Gebiet sichern':'Angriff starten'),()=>{
    let why=startMission(g,goal,d.repeat,d.limit,d.fallback)
    if(why){render();toast(why)}else commit(g.name+' · Einsatz gestartet.')
   },'primary full startMission','',!valid):button('Diplomatie öffnen',()=>{target=ruler(goal);show('diplo')},'btn full'))
 }
 return '<div class="forceGrid">'+forceRosterView(g,null,plan)+'<section class="forceSheet">'+upper+html+'</section></div>'
}
function forceHistory(){
 return '<div class="forceBar">'+button(icon('left',16)+' Zurück',()=>{forceDesk.reports=false;render()})+'<b>Einsatzberichte</b></div>'+
 (s.afterAction.map(r=>row('joint',forceName(r.name)+' · '+C[r.goal].n,r.date+' · '+r.days+' T. · '+r.losses+(r.losses===1?' Verlust':' Verluste')+' · '+r.sorties+(r.sorties===1?' Flug':' Flüge')+' · '+r.gold+' Gold · '+r.oil+' Öl für Flüge · '+r.trucks+(r.trucks===1?' Konvoi':' Konvois'),'<b>'+r.outcome+'</b>')).join('')||note('Hier erscheinen die letzten 24 abgeschlossenen Einsätze.'))
}
function forceView(){
 let d=forceDesk,g=taskById(d.id)||s.taskForces[0]
 if(d.reports)return forceHistory()
 if(!g&&!d.draft)d.draft=forceDraft()
 if(d.draft){
  let draft=d.draft
  return (!g&&s.afterAction.length?button('Einsatzberichte',()=>{d.reports=true;render()},'btn recordsForce'):'')+'<div class="forceGrid">'+forceRosterView(g,draft)+forceEditor(draft)+'</div>'
 }
 d.id=g.id
 if(!s.w[d.goal])d.goal=(selected!==s.home&&s.w[ruler(selected)].war?selected:null)||(wars().length?frontTarget(wars()[0]):selected&&s.w[selected].owned?selected:s.home)
 let bar='<div class="forceBar">'+icon('joint',20)+'<select data-select="force-id" aria-label="Kampfverband">'+s.taskForces.map(t=>'<option value="'+t.id+'" '+(t===g?'selected':'')+'>'+forceName(t.name)+(t.op?' · '+t.op.goal:'')+'</option>').join('')+'</select>'+
  button(icon('plus',15)+' Neu',()=>switchDraft(),'btn newForce')+
  button('Bearbeiten',()=>switchDraft(g),'btn editForce','',!!g.op)+button('Auflösen',()=>{d.confirm=g.id;render()},'btn removeForce','',!!g.op)+
  button(icon('news',16)+' Einsätze',()=>{d.reports=true;render()},'btn recordsForce')+'</div>'
 if(d.confirm===g.id)return bar+note(g.name+' auflösen? Alle Einheiten bleiben erhalten.')+button('Abbrechen',()=>{d.confirm='';render()})+' '+button('Verband auflösen',()=>{if(disbandForce(g)){resetForceDesk();commit('Kampfverband aufgelöst.')}},'btn confirmRemove')
 return bar+missionWindow(g)
}
document.addEventListener('input',e=>{
 if(e.target.id==='forceName'&&forceDesk.draft)forceDesk.draft.name=e.target.value
})
document.addEventListener('change',e=>{
 let type=e.target.dataset.select
 if(type==='force-id')openForce(taskById(+e.target.value))
 if(type==='force-goal')chooseMissionTarget(e.target.value)
})
