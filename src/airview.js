let wingId=1,airKind='patrol',airZone='',airRepeat=false,airPick=false,airMarkers=[],airOrigin=null
// The terrain fills the banner, while the aircraft keeps its original proportions.
const airScenery=`<svg class="airSky" aria-hidden="true" viewBox="0 0 1000 112" preserveAspectRatio="none">
 <defs>
  <linearGradient id="flightDusk" x2="0" y2="1">
   <stop stop-color="#293958"/><stop offset=".37" stop-color="#796e91"/><stop offset=".69" stop-color="#ef9a80"/><stop offset="1" stop-color="#ffce91"/>
  </linearGradient>
  <linearGradient id="airHaze">
   <stop stop-color="#0b1c2a"/><stop offset=".20" stop-color="#0b1c2bf8"/><stop offset=".48" stop-color="#0b1c2b56"/><stop offset=".78" stop-color="#16233b00"/><stop offset="1" stop-color="#1018297a"/>
  </linearGradient>
 </defs>
 <path fill="url(#flightDusk)" d="M0 0h1000v112H0z"/>
 <circle fill="#ffddaa" cx="747" cy="71" r="31"/>
 <path fill="#f3b4a57a" d="M350 39l147-9 96 4-38 2 52 2-234 4zm278-24 81-4 93 1 98-5-27 4 49 2-123 3zm38 50 126-6-21 4 121-1-35 3zm-250-8 80-4 30 3 127-1-59 4z"/>
 <path fill="#61566c" d="M238 93 325 68l49 5 54-18 83 21 55-12 81 7 28-7 52 14 31 1 42-7 25 6 46-19 47 10 54-11 38 6v43H238z"/>
 <path fill="#374260" d="m254 90 108-26 80 20 82-15 76 17 58-11 29 6 26-4 57 13 52-9 18 2 33-10 48 9 44-12 35 6v29H254z"/>
 <path fill="#19283f" d="m189 75 110 6 38 9 70-12 46 7 53 5 41-5 89 9 116-6 69 8 64-9 60-2 55-5v32H189z"/>
 <g transform="translate(440 33)">
  <path fill="#0d1b32" d="M-39 74V59l17-5 14 5V29l-5-3v-4h3l-5-10h-2V9h11V6h12v3h12v3h-2l-5 10h3v4l-6 3v32l26-4 18 3v12Z"/>
  <path fill="#efb28e" d="m-13 13 3 7h3l-2-7zm6 0 2 7h4v-7zm8 0v7h4l2-7zm8 0-2 7h3l4-7z"/>
  <path stroke="#182338" d="M0-15V8M5-5v14m4-8v10m-13-5V1"/>
  <path stroke="#ee9270" d="M0-15v2M-17 9h33M9 29v23"/>
 </g>
 <path fill="#0b192c" d="M0 97h431l54-4h515v19H0Z"/>
 <path fill="#647695" d="m346 108 195-8h329l-259 2Z"/>
 <path stroke="#ffcb8b" stroke-width="2" stroke-dasharray="3 14" d="M295 99H1000"/>
 <path stroke="#bce3f8" stroke-dasharray="7 11" d="M397 110 884 99"/>
 <path fill="url(#airHaze)" d="M0 0h1000v112H0z"/>
</svg>`
const airInterceptor=`<svg class="airJet" aria-hidden="true" viewBox="0 0 470 116" fill="none">
 <g stroke="#fff1d2" stroke-width="1" opacity=".6"><path d="M185 66 8 81m172-10L0 90"/><path opacity=".6" d="M195 68 80 81"/></g>
 <g stroke-linejoin="round" stroke-width="1.2">
  <path fill="#203149" d="m263 53-89-36 24-1 116 27 16 6-31 6Z"/>
  <path fill="#8f9eba" d="m197 16 109 26-9 1-114-26z"/>
  <path fill="#35405d" stroke="#1b2840" d="m194 56-23-44 13-1 50 42zm-39 6-38-11 7-3 74 9-16 7z"/>
  <path fill="#fbd19d" d="m170 12 14-1 3 3-16 1z"/>
  <path d="m167 58 99-12 27-9 24-4q16-10 32-6l12 3 27-1q17 0 52 6l-61 16-114 21-98 5z" fill="#19293e" stroke="#101c2c"/>
  <path d="m162 59 91-14 40-8 23-5 11 1 26-2 25-2q35 0 62 6l-93 8-83 14-85 10z" fill="#8ca0bc"/>
  <path d="m219 58 41-13 65-10 43-5 35 1-8 2-48 5-53 10z" fill="#d7dbea"/>
  <path d="m402 31 39 4-39 6-5-5z" fill="#465975"/>
  <path d="m312 35 17-11q15-9 40 6z" fill="#142331" stroke="#c5cfee"/>
  <path d="m337 23 10-1 15 6-20 1z" fill="#ffd18d"/><path d="m335 24 4 5-17 3z" fill="#9e9bd7"/>
  <path d="m143 61 24-4 4 13-27 2z" fill="#263746"/><path d="m145 62 3 8-31-1z" fill="#fea68a"/>
  <path d="m143 61 2 11m6-11 2 10m5-12 3 11" stroke="#919ca7"/>
  <path fill="#425774" stroke="#1c2e45" d="m173 65-41-43 19-1 80 36z"/>
  <path fill="#647b99" d="m171 58-35-34 12-1 47 30z"/>
  <path d="m133 21 18-1 9 4-24 1z" fill="#ffca83"/><path d="m151 33 12-1 12 5-19 1z" fill="#dde0ea"/>
  <path fill="#17283c" d="m239 59 69-9-17 15-44 7-35 2z"/>
  <path fill="#7189a7" d="m245 69 74-20-9 12-36 8z"/>
  <path d="m288 62-85 39-41 4 31-20-7-11 37-8-27-4 79-11 30 2z" stroke="#142739" fill="#435a76"/>
  <path d="m224 66 52-13 30-1-99 39-32 9z" fill="#758dad"/>
  <path d="m165 105 139-53-3 5-119 47z" fill="#9db0cc"/>
  <path d="m161 106 140-54m7-3 13-2 32-3" stroke="#ffe0a4"/>
  <path d="m206 88 47-24m-68 30 19-11 31-15m-87 5 49-6m41 2 11 4" stroke="#253b55"/>
  <path d="m162 105 12-5 12 2-22 5z" fill="#f2bc86"/>
  <path d="m185 74-62 15-20-1 44-14z" fill="#374b68" stroke="#21344c"/>
  <path d="M107 87 169 73" stroke="#bfc8db"/>
 </g>
</svg>`
function airHeader(){
 return '<div class="airHero">'+airScenery+airInterceptor+'<div class="moduleGlyph">'+icon('jet',29)+'</div><div><div class="caps">'+C[s.home].n+' &nbsp; / &nbsp; '+date(s.turn)+'</div><h1>Luftwaffe</h1></div>'+button(icon('close'),'close','square close','Schließen')+'</div>'
}
function resetAirView(){wingId=1;airKind='patrol';airZone='';airRepeat=false;airPick=false;airMarkers=[]}
const activeWing=()=>s.air.wings.find(w=>w.id===wingId)||s.air.wings[0]
function selectWing(w){
 wingId=w.id;airKind=w.order?.kind||aircraft[w.type][3][0]
 airZone=w.order?.id||'';airRepeat=w.order?.repeat||false
 show('airforce')
}
const airTargets=w=>[w.base,...byDistance[w.base]].filter(id=>!airProblem(w,airKind,id))
const airServiceDays=(w,goal)=>Math.max(0,Math.ceil((goal-w.readiness)/(8+4*s.air.fields[w.base])))
function wingDelay(w,id){
 let days=airServiceDays(w,60)
 if(days)return 'Wartung · '+days+' T.'
 if(id&&s.stock.oil<flightFuel(w,id))return 'Zu wenig Erdöl'
 return ''
}
function wingGlyph(w,n){
 if(w.type==='cargo')return icon('crate',n)
 if(w.type===19)return icon('drone',n)
 return icon('jet',n)
}
function airView(){
 let w=activeWing(),wings=s.air.wings
 wingId=w.id
 if(!airMissions(w).includes(airKind))airKind=aircraft[w.type][3][0]
 let flying=wings.filter(a=>a.order&&a.order.phase!=='ready').length
 let summary=[['jet','In der Luft',flying+' / '+wings.length],['flag','Flugplätze',airBases().length],['drop','Erdöl',fmt(s.stock.oil)],['bars','Einsätze',s.air.sorties]]
 return '<div class="airStats">'+summary.map(([ic,k,v])=>'<div>'+icon(ic,19)+'<span>'+k+'</span><b>'+v+'</b></div>').join('')+'</div>'+
 tabs(['Staffeln','Flugplätze','Beschaffung'],tab,changeTab)+
 (tab===0?'<div class="airDeck"><div class="hangar">'+wings.map(u=>{
  let busy=u.order&&u.order.phase!=='ready'
  let state=wingStatus(u)+(u.order?.repeat?' · ↻':'')
  return button(wingGlyph(u,20)+'<span><b>'+wingName(u)+'</b><small>'+state+'</small>'+meter(u.readiness)+'</span><strong>'+u.readiness+' %</strong>',()=>selectWing(u),'wingRow'+(u.id===w.id?' selected':'')+(busy?' flying':'')+(u.readiness<60?' service':''),'Flugplatz · '+C[u.base].n+' · Bereitschaft '+u.readiness+' %')
 }).join('')+button(icon('plus',15)+' Staffel aufstellen',()=>changeTab(2),'btn full')+'</div><div class="airDesk">'+flightPanel(w)+'</div></div>':tab===1?airFields():airProcurement())
}
function wingReport(w){
 let o=w.order,kind=o?.kind||onDuty(w)?.op.orders.find(step=>step.key===forceKey(w))?.role||airKind
 let effect=kind==='supply'?'+'+wingPower(w)+' Nachschub und +2 Moral pro Tag':kind==='patrol'?'+'+wingPower(w)+' Schutz gegen Gegenangriffe':kind==='support'?'+'+wingPower(w)+' Angriff an der Front':kind==='recon'?'15 Tage Aufklärung ab dem letzten Überflug':'Neuer Ausgangspunkt für künftige Einsätze'
 return '<div class="airStrip"><div><small>Flugplatz · '+C[w.base].n+' · Stufe '+s.air.fields[w.base]+'</small><b>'+wingName(w)+'</b><small>'+fmt(airRange(w))+' km Radius &nbsp; / &nbsp; '+w.sorties+(w.sorties===1?' Einsatz':' Einsätze')+'</small></div>'+wingGlyph(w,65)+'</div><p>'+airOrders[kind][2]+' <b>'+effect+'.</b></p>'
}
function flightProgress(w){
 let o=w.order
 let phases=o.kind==='move'?[['out','Verlegung']]:[['out','Anflug'],['station','Einsatz'],['back','Rückflug'],['ready','Wartung']]
 let stage=phases.findIndex(([id])=>id===o.phase)
 let progress=phases.map(([id,text],i)=>'<span class="'+(stage===i?'current':stage>i?'done':'')+'">'+text+'</span>').join('')
 let days=o.phase==='station'?6:o.leg,remaining=days-o.days
 let next=airServiceDays(w,90),fuel=flightFuel(w,o.id)
 let status=o.phase==='ready'?
  (next?'Wartung · noch '+next+' T. bis 90 %':'Bereit')+' · '+(s.stock.oil<fuel?'Erdöl fehlt':fuel+' Erdöl für Neustart'):
  (o.phase==='station'?'Max. ':'')+remaining+' T. bis '+({out:o.kind==='move'?'zur Ankunft':'zum Einsatz',station:'zum Rückflug',back:'zur Landung'}[o.phase])
 return '<div class="flightProgress">'+progress+'</div><small>'+status+'</small>'
}
function flightPanel(w){
 if(onDuty(w))return wingReport(w)+(w.order?flightProgress(w):note('Wartet auf den gemeinsamen Start.'))+dutyLink(w)
 let o=w.order
 if(o){
  return wingReport(w)+'<div class="airRoute">'+flag(o.id)+'<div><b>'+airOrders[o.kind][0]+'</b><small>'+wingStatus(w)+'</small></div></div>'+
   flightProgress(w)+
   '<div class="airActions">'+button(icon('focus',16)+' Auf Karte zeigen',()=>{if(commandMode)handleOrders('standdown');if(layer>=4)layer=0;show('');zoom=Math.max(2.7,zoom);focusOn(['back','ready'].includes(o.phase)?w.base:o.id)},'btn')+
   button(o.phase==='ready'?'Auftrag beenden':'Zurückrufen',()=>{recallWing(w);airRepeat=false;commit(w.order?'Rückflug eingeleitet.':'Auftrag beendet.')},'btn','',o.phase==='back')+'</div>'+
   (o.kind==='move'?'':button(icon(o.repeat?'check':'calendar',16)+' Wiederholen · '+(o.repeat?'An':'Aus')+' · '+flightFuel(w,o.id)+' Erdöl je Start',()=>{if(o.phase==='ready'){w.order=null;airRepeat=false}else o.repeat=!o.repeat;commit()},'btn full '+(o.repeat?'active':'')))
 }
 let zones=airTargets(w)
 if(!zones.includes(airZone))airZone=zones.includes(selected)?selected:zones[0]||''
 let id=airZone,cost=id?flightFuel(w,id):0,reason=wingDelay(w,id)
 let hint={patrol:'Kein eigenes Gebiet in Reichweite.',support:'Nur gegnerische Gebiete im Krieg sind zulässig.',recon:'Aufklärung erfordert einen Kriegsgegner in Reichweite.',supply:'Kein versorgbares Gebiet in Reichweite.',move:'Baue zuerst einen zweiten Flugplatz.'}[airKind]
 return wingReport(w)+'<div class="airTypes">'+airMissions(w).map(k=>button(icon(airOrders[k][1],15)+airOrders[k][0],()=>{airKind=k;airZone='';render()},'btn '+(airKind===k?'active':''),airOrders[k][2])).join('')+'</div>'+
  (id?'<div class="airRoute">'+flag(id)+countriesSelect('air-zone',id,zones)+'</div><div class="airTerms">'+flex('globe',w.base===id?'Heimatgebiet':fmt(flightKm(w,id))+' km')+flex('calendar',airLeg(w,id)+' T. Anflug')+flex('drop',cost+' Erdöl je Start')+'</div>':note(hint))+
  (airKind==='move'?'':button(icon(airRepeat?'check':'calendar',16)+' Nach Wartung wiederholen · '+(airRepeat?'An':'Aus'),()=>{airRepeat=!airRepeat;render()},'btn full '+(airRepeat?'active':''),'Jeder weitere Start verbraucht erneut Erdöl.'))+
  '<div class="airActions">'+button(icon('globe',16)+' Auf Karte wählen',()=>beginAirPick(w),'btn','Ziel auf der Erde wählen')+
  button(icon('run',15)+(reason||'Starten'),confirmAirTarget,'btn active','',!id||!!reason)+'</div><small class="airHint">'+
  (airKind==='move'?'Verlegungen zu eigenen Flugplätzen sind auch außerhalb des Einsatzradius möglich.':airRepeat?'Bis zu 6 Tage vor Ort. Neuer Start ab 90 % Bereitschaft und genügend Erdöl.':'Bis zu 6 Tage vor Ort. Flugabwehr und Jäger verkürzen die Einsatzdauer.')+'</small>'
}
function airFields(){
 return note('Ein Flugplatz in jedem eigenen Gebiet ist möglich. Jede weitere Stufe erhöht den Einsatzradius um 20 % und verkürzt die Wartung. Verlege Staffeln im Reiter „Staffeln“.')+
 own().map(id=>{
  let n=s.air.fields[id]||0,count=s.air.wings.filter(w=>w.base===id).length
  return row('jet',C[id].n+' · '+(n?'Stufe '+n+'/3':'Kein Flugplatz'),count+' Staffeln · '+(n?'+'+(8+4*n)+' % Bereitschaft pro Tag':'Neuer Stützpunkt für Flugzeuge'),
   button('Karte','pick-'+id,'btn')+(n===3?'Maximum':taskButton(n?'Ausbauen':'Bauen',{gold:210+100*n,iron:2+n},'airfield',id,'Flugplatz · '+C[id].n,12+4*n)))
 }).join('')
}
function airProcurement(){
 return note('Jeder fertige Luftwaffenverband aus dem Arsenal stellt eine steuerbare Staffel am Heimatflugplatz. Deine vorhandenen Verbände wurden übernommen. Die Luftversorgung ergänzt die sofortige Luftbrücke des Heeres.')+
 row('crate','Transportstaffel','3.600 km · Versorgt Armeen in eigenen oder verbündeten Gebieten und an aktiven Fronten.',taskButton('Aufstellen',{gold:160,iron:3,oil:2},'airlift','cargo','Transportstaffel',10))+
 weaponList.filter(t=>t.group===3).map(t=>{
  let [,range,,roles]=aircraft[t.id],locked=t.tech&&!has(t.tech)
  return row('jet',t.name+' · '+(s.arms[t.id]||0)+' im Dienst',fmt(range)+' km · '+roles.map(r=>airOrders[r][0]).join(' / ')+'<br>'+t.upkeep+' Unterhalt je Monat',locked?button(icon('science',15)+techName(t.tech),()=>openTechnology(t.tech),'btn'):taskButton('Aufstellen',t.cost,'weapon',t.id,t.name,4+Math.floor(t.cost.gold/28)))
 }).join('')+button('Arsenal öffnen',()=>show('arsenal',3),'btn full')
}
function beginAirPick(w){
 airOrigin={page,tab,zone:airZone,scroll:$('.jointRows')?.scrollTop||0}
 if(commandMode)handleOrders('standdown')
 if(layer>=4)layer=0
 airPick=true;airZone='';zoom=Math.min(3.2,Math.max(1.7,zoom))
 show('');focusOn(w.base)
}
function cancelAirPick(){
 airPick=false
 airZone=airOrigin?.zone||''
 show(airOrigin?.page||'airforce',airOrigin?.tab)
 if($('.jointRows'))$('.jointRows').scrollTop=airOrigin.scroll
 airOrigin=null
}
function confirmAirTarget(){
 let w=activeWing()
 if(w.id!==wingId){cancelAirPick();return}
 let reason=launchWing(w,airKind,airZone,airRepeat)
 if(reason)return toast(reason)
 let fromMap=airPick
 airPick=false;airRepeat=false
 commit(airOrders[airKind][0]+' · '+C[airZone].n)
 if(fromMap)focusOn(airZone)
}
function airPickBar(){
 let w=activeWing()
 if(w.id!==wingId){airPick=false;return ''}
 let reason=airZone?airProblem(w,airKind,airZone)||wingDelay(w,airZone):''
 return '<div class="pickWing">'+icon('jet',21)+'<div><b>'+airOrders[airKind][0]+' · '+(airZone?C[airZone].n:'Ziel wählen')+'</b><small class="'+(reason?'bad':'')+'">'+(reason||(airZone?fmt(flightKm(w,airZone))+' km · '+flightFuel(w,airZone)+' Erdöl'+(airRepeat&&airKind!=='move'?' je Start · ↻':''):C[w.base].n+' · '+(airKind==='move'?'Flugplatz anklicken':fmt(airRange(w))+' km Radius')))+'</small></div>'+
 button('Starten','air-target','btn active','',!airZone||!!reason)+button(icon('close',17),'air-cancel','square','Abbrechen · Esc')+'</div>'
}

// Great-circle positions evaluated at the same fractional day as moving armies.
function flightArc(a,b){
 let u=cart(C[a].x*D,C[a].y*D),v=cart(C[b].x*D,C[b].y*D)
 let angle=distance(C[a],C[b])/6371
 if(angle<.00001)return ()=>pt(a)
 return t=>{
  let f=Math.sin((1-t)*angle),g=Math.sin(t*angle)
  let [x,y,z]=u.map((n,i)=>n*f+v[i]*g)
  return project(Math.atan2(y,x)/D,Math.atan2(z,Math.hypot(x,y))/D)
 }
}
function drawAirTrack(at,color){
 let last=false
 ink.beginPath()
 for(let j=0;j<=96;j++){
  let [x,y,z]=at(j/96)
  if(z>0){if(last)ink.lineTo(x,y);else ink.moveTo(x,y)}
  last=z>0
 }
 ink.setLineDash([6,5]);ink.strokeStyle=color;ink.lineWidth=1.6;ink.stroke();ink.setLineDash([])
}
function airRadius(w){
 let a=C[w.base].y*D,b=C[w.base].x*D,r=airRange(w)/6371
 drawAirTrack(t=>{
  let theta=t*2*Math.PI,y=Math.asin(clamp(Math.sin(a)*Math.cos(r)+Math.cos(a)*Math.sin(r)*Math.cos(theta),-1,1))
  let x=b+Math.atan2(Math.sin(theta)*Math.sin(r)*Math.cos(a),Math.cos(r)-Math.sin(a)*Math.sin(y))
  return project(x/D,y/D)
 },'#a4f6df')
}
const planeShape=new Path2D(glyphs.jet)
function paintPlane(x,y,angle,col,w){
 ink.save();ink.translate(x,y)
 ink.beginPath();ink.arc(0,0,13,0,Math.PI*2);ink.fillStyle='#061725';ink.fill()
 ink.strokeStyle=col;ink.lineWidth=1.2;ink.stroke()
 ink.rotate(angle);ink.scale(.8,.8);ink.translate(-12,-12);ink.fillStyle=col;ink.fill(planeShape);ink.restore()
 if(w&&!commandMode)airMarkers.push({x,y,id:w.id})
}
function drawAirTraffic(){
 if(editPlan||layer===5)return
 ink.save()
 if(airPick){
  let w=activeWing()
  if(airKind!=='move')airRadius(w)
  for(let id of airTargets(w)){
   let [x,y,z]=pt(id)
   if(z<=0)continue
   ink.beginPath();ink.arc(x,y,10,0,Math.PI*2);ink.strokeStyle='#6bf5c0';ink.lineWidth=2;ink.stroke()
  }
  if(airZone){
   let col=airProblem(w,airKind,airZone)?'#ff927a':'#7bfff0'
   drawAirTrack(flightArc(w.base,airZone),col)
   let [x,y,z]=pt(airZone)
   if(z>0){ink.beginPath();ink.arc(x,y,17,0,Math.PI*2);ink.strokeStyle=col;ink.stroke()}
  }
 }
 if(!commandMode)for(let id of airBases()){
  let [a,b,z]=pt(id)
  if(z<.03||a<0||a>W||b<0||b>H)continue
  let wings=s.air.wings.filter(w=>w.base===id&&(!w.order||w.order.phase==='ready'))
  if(!wings.length&&!airPick)continue
  let x=a+60,y=b-54
  for(let j=0;j<7&&counterRects.some(r=>Math.abs(x-r.x)<r.half+20&&Math.abs(y-r.y)<29);j++)y-=30
  if(y<18)y=b+52
  ink.strokeStyle='#cca7ff';ink.lineWidth=1.4;ink.beginPath();ink.moveTo(a,b);ink.lineTo(x,y);ink.stroke()
  ink.beginPath();ink.roundRect(x-22,y-12,44,24,5);ink.fillStyle='#15182d';ink.fill();ink.stroke()
  ink.font='bold 12px Segoe UI';ink.textAlign='left';ink.textBaseline='middle'
  ink.fillStyle='#d9bbff';ink.fillText(String(wings.length),x+2,y)
  ink.save();ink.translate(x-20,y-8);ink.scale(.68,.68);ink.fill(planeShape);ink.restore()
  if(wings.length)airMarkers.push({x,y,id:wings[0].id,base:true})
  counterRects.push({x,y,half:22})
 }
 for(let w of s.air.wings){
  let o=w.order
  if(!o||o.phase==='ready')continue
  let at=flightArc(w.base,o.id),t=(o.days+elapsed/1000)/o.leg
  if(w.base!==o.id)drawAirTrack(at,'#d7adff')
  let angle,x,y,z
  if(o.phase==='station'||w.base===o.id){
   let theta=w.id*2+(s.days+elapsed/1000)*1.6,r=38+7*(w.id%4)
   ;[x,y,z]=pt(o.id);x+=r*Math.cos(theta);y+=r*.68*Math.sin(theta);angle=Math.atan2(.68*Math.cos(theta),-Math.sin(theta))+Math.PI/2
  }else{
   if(o.phase==='back')t=1-t
   ;[x,y,z]=at(t)
   let [a,b]=at(t+(o.phase==='back'?-.002:.002))
   angle=Math.atan2(b-y,a-x)+Math.PI/2
  }
  if(z>.01)paintPlane(x,y,angle,o.phase==='back'?'#ffcd89':'#dabbff',w)
 }
 ink.restore()
}
const hitWing=(x,y)=>airMarkers.find(m=>Math.abs(m.x-x)<(m.base?23:14)&&Math.abs(m.y-y)<14)
function airClick(x,y){
 if(airPick){
  airZone=hit(x,y)||'';hover=airZone
  strategicRibbon();schedule();return true
 }
 if(commandMode)return false
 let mark=hitWing(x,y),w=mark&&s.air.wings.find(w=>w.id===mark.id)
 if(!w)return false
 selectWing(w);return true
}
function airHover(x,y,id,ui,tip){
 let mark=hitWing(x,y),w=mark&&s.air.wings.find(w=>w.id===mark.id)
 if(airPick){
  hover=id;schedule();map.style.cursor='crosshair'
  if(!id){tip.hidden=true;return true}
  tip.textContent=C[id].n+' · '+(airProblem(activeWing(),airKind,id)||fmt(flightKm(activeWing(),id))+' km')
 }else if(!commandMode&&ui<0&&w){
  tip.textContent=wingName(w)+' · '+wingStatus(w);map.style.cursor='pointer'
 }else return false
 tip.hidden=false;tip.style.left=clamp(x+14,6,W-tip.offsetWidth-6)+'px';tip.style.top=clamp(y+17,6,H-tip.offsetHeight-6)+'px'
 return true
}

