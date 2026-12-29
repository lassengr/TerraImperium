// Fleet command uses the campaign's actual units, not copies of their orders.
let jointKey='sea-0'
Object.assign(glyphs,{
 joint:'M12 2l2 5v4l7 4v2l-7-2v3l3 2-1 1-4-1-4 1-1-1 3-2v-3l-7 2v-2l7-4V7zM2 5l4 2m16-2-4 2',
 anchor:'M12 8a3 3 0 1 1 .01 0M12 8v13M7 11h10M2 14q2 6 10 7 8-1 10-7m0 4v-4h-4M2 18v-4h4',
 transfer:'M3 7h17l-4-4m5 14H4l4 4'
})
const harborArt=`<svg class="seaScene" viewBox="0 0 1000 114" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
 <defs>
 <linearGradient id="strait" x2="0" y2="1"><stop stop-color="#213552"/><stop offset=".54" stop-color="#6488a9"/><stop offset=".76" stop-color="#efbb8c"/><stop offset=".77" stop-color="#365976"/><stop offset="1" stop-color="#071929"/></linearGradient>
 <linearGradient id="coast"><stop stop-color="#0b1c2a"/><stop offset=".3" stop-color="#0b1c2aeb"/><stop offset=".68" stop-color="#0b1c2a10"/><stop offset="1" stop-color="#1528423c"/></linearGradient>
 <g id="cutter">
 <path d="M0 79h42l9-10h124l5-3 116-5-20 23-25 7H43L8 88Z" fill="#192d45"/>
 <path d="M41 78l51-6 28-8 108 2-39 9-51 8-112 1Z" fill="#33495a"/>
 <path d="M55 75V55h30l7-11 13 3 9 10 13-3V34h30l9 23 14 6 9 10Z" fill="#22364d"/>
 <path d="M128 35l-6-6h36l4 6-16 5h-17zm11-8 4-23h5l5 23zm45 38 7-11h16l8 6 34-4-33 7-1 4Z" fill="#23364c"/>
 <path d="M79 72V25m-13 8h29M80 10v19m-6-5h12m60-24v8m-12 5h23M130 23h28m-37 18h42m-23-23-9 10m18-9 8 11M57 55h33M16 79V63m-5 5h11" stroke="#1b2b40" stroke-width="2"/>
 <path d="M56 77V56h18l-3 20m62-35h9l5 21 24 6h-46zm-40 5h9l1 14h-14Z" fill="#455e73"/>
 <path d="M127 34h28M64 59h18m81 9h15m-87-5h16" stroke="#f8cc8d" stroke-width="2" stroke-dasharray="4 3"/>
 <path d="M8 80h37l7-9h127l4-3 110-5M60 55h21m57-15h19m-29-12h29" stroke="#a8bdcc" fill="none"/>
 <path d="M-25 89h78l65 3 131-2 29-8-4 5 31-5-35 11-68-1-72 3H73Z" fill="#91bede"/>
 </g></defs>
 <rect width="1000" height="114" fill="url(#strait)"/>
 <circle cx="777" cy="63" r="28" fill="#ffdfa1"/>
 <path d="m348 48 165-9 61 6 118 3-96 2zm309-18 134-8 45 4 120-2-62 7zm68 29 85-1 140-6-87 9z" fill="#d9e3eb44"/>
 <path d="M0 70l222-39 146 24 55-5 105 27 66-13 70 14 99-2 93-15 29 3 56-3 66 8v21H0Z" fill="#4a637c"/>
 <path d="m271 84 167-19 63 17 53-4 30 5 75-1 139 5 135-23 74 5v21H242Z" fill="#2c455d"/>
 <path d="M345 95h107m55 2h138m166 0h150m-410 9h213m-381-5h98m244 11h230m-15-22h77" stroke="#80b7d59e"/>
 <use href="#cutter" transform="translate(391 43) scale(.5)"/><use href="#cutter" transform="translate(859 52) scale(.38)"/><use href="#cutter" transform="translate(540 9) scale(1.02)"/>
 <g fill="#152939"><path id="wingLine" d="m0 5 12-1L21 0l-3 4 6 1-6 1 3 4-9-4-12 1 2-1z"/><use href="#wingLine" x="581" y="16"/><use href="#wingLine" x="553" y="29"/><use href="#wingLine" x="528" y="14"/></g>
 <rect width="1000" height="114" fill="url(#coast)"/>
</svg>`
function harborHeader(){
 let all=page==='fleet'
 return '<div class="seaHero">'+harborArt+'<div class="moduleGlyph">'+icon(all?'joint':'anchor',31)+'</div><div><div class="caps">'+C[s.home].n+' &nbsp; / &nbsp; '+(all?'Oberkommando':'Admiralität')+'</div><h1>'+(all?'Flotten':'Marine')+'</h1></div>'+button(icon('close'),'close','square close','Schließen')+'</div>'
}
function formationCount(f){return f.ships.reduce((a,b)=>a+b,0)}
function seaOrder(f,n){
 if(!fleetStrength(f)||refitTask(f))return
 f.order=n;s.played=true;commit(f.name+' · '+fleets[n])
}
function seaControls(f,i){
 if(onDuty(f))return dutyLink(f)
 let active=!!fleetStrength(f),repair=refitTask(f)
 return '<div class="fleetTypes">'+fleets.map((name,n)=>button(icon(['shield','coins','offensive'][n],15)+name,()=>seaOrder(f,n),'btn '+(active&&n===f.order?'active':''),name,!active||!!repair)).join('')+'</div>'+
 '<p>'+(repair?'In Überholung · '+(repair.due-s.days)+' Tage verbleiben.':active?['Schützt eine nahe Küste und repariert Schäden in Heimatnähe.','Bringt Handelserträge und versorgt nahe Truppen.','Unterstützt den Angriff deiner Truppen an nahen Küsten.'][f.order]:'Baue ein Schiff oder versetze eines aus einer anderen Flotte.')+'</p>'+
 (active?button(icon('focus',16)+' Auf dem Globus befehligen','unit-'+(s.armies.length+i),'btn full','Kurs festlegen'):'')+
 (active&&!repair&&f.pos!==portAt(centerCell(s.home))&&!f.route?button(icon('anchor',15)+' Zum Heimathafen',()=>{let why=course(f,portAt(centerCell(s.home)));if(why)return toast(why);f.order=0;commit('Heimathafen angesteuert.')},'btn full'):'')+
 (f.route?button(icon('pause',15)+' Fahrt anhalten',()=>{haltUnit(f,true);commit('Fahrt angehalten.')},'btn full'):'')
}
function seaReadout(f){
 return '<div class="seaReadout">'+shipTypes.map(([name],i)=>'<div>'+icon('ship',16)+'<b>'+f.ships[i]+'</b><small>'+name+'</small></div>').join('')+'</div>'
}
function seaRoster(){
 return '<div class="seaRoster">'+s.fleets.map((f,i)=>{
  let state=refitTask(f)?'Werft':fleetInBattle(f)?'Gefecht':!fleetStrength(f)?'Reserve':f.route?'Auf See':fleets[f.order]
  return button(icon('ship',21)+'<span><b>'+f.name+'</b><small>'+state+'</small></span><strong>'+fleetStrength(f)+'</strong>',()=>{fleetNo=i;render()},'seaUnit'+(fleetNo===i?' picked':''),'Flottenstärke '+fleetStrength(f))
 }).join('')+'</div>'
}
function seaRefit(f){
 let {price,days,reason}=refitOffer(fleetNo),job=refitTask(f)
 return '<div class="refitLine">'+icon('tools',22)+'<span class="grow"><b>Überholung</b><small>'+(job?'Bei Abfahrt oder Gefecht endet die Reparatur.':reason||'Setzt den Rumpf vollständig instand.')+'</small></span>'+
 (job?button('Noch '+(job.due-s.days)+' T.','projects'):taskButton('Überholen',price,'refit',fleetNo,'Überholung · '+f.name,days,reason))+'</div>'
}
function buildShips(f){
 return '<div class="shipyard">'+shipTypes.map(([name,price,v,mat],j)=>{
  let req=Object.fromEntries(Object.entries(mat).map(([k,a])=>[k,Math.ceil(a/(has('recycle')?2:1))]))
  return row('ship',name+' · '+f.ships[j]+' im Dienst','+'+v+' Grundstärke · '+Object.entries(req).map(([k,x])=>x+' '+resources[k][0]).join(', '),taskButton('Bauen',{gold:Math.round(price*(has('yards')?.7:1)),...req},'ship',j,name,10+10*j,'',fleetNo))
 }).join('')+seaRefit(f)+
 '<div class="tabs">'+button('Rohstoffe kaufen','market')+button('Marineforschung',()=>show('tech',5))+button('Projekte','projects')+'</div></div>'
}
function transferView(f){
 return note('Wähle oben die abgebende Flotte. Eine leere Zielflotte entsteht an ihrer Position. Zwei besetzte Flotten müssen stillliegen und über See höchstens 220 km voneinander entfernt sein.')+
 shipTypes.map(([name],type)=>row('transfer',name+' × '+f.ships[type],'Jeweils ein Schiff versetzen',s.fleets.map((dest,i)=>{
  if(i===fleetNo)return ''
  let reason=shipTransferProblem(fleetNo,i,type)
  return button(icon('right',14)+dest.name,()=>{
   let why=transferShip(fleetNo,i,type)
   if(why)return toast(why)
   s.played=true;commit(name+' an '+dest.name+' übergeben.')
  },'btn transferShip',reason||'Schiff versetzen',!!reason)
 }).join(''))).join('')+
 '<div class="tabs">'+button('Auf Karte zeigen','unit-'+(s.armies.length+fleetNo),'btn','',!fleetStrength(f))+button('Alle Verbände','fleet')+'</div>'
}
function navyView(){
 let f=s.fleets[fleetNo]
 let count=s.fleets.reduce((n,u)=>n+formationCount(u),0)
 let summary=ribbon(flex('military','Stärke '+s.fleets.reduce((n,u)=>n+fleetStrength(u),0)),flex('ship',count+(count===1?' Schiff':' Schiffe')),flex('drop',fuel()+' Öl / Monat'),cash(s.gold))
 return '<div class="naval">'+summary+seaRoster()+tabs(['Einsatz','Werft','Umgruppieren'],tab,changeTab)+
 (tab===1?buildShips(f):tab===2?transferView(f):
 '<div class="seaPanel">'+seaReadout(f)+miniature('shield',f.hull,'Rumpfzustand')+seaControls(f,fleetNo)+
 '<div class="tabs">'+button(icon('tools',15)+' Zur Werft',()=>changeTab(1))+button('Alle Verbände','fleet')+button('Gefechtsberichte','archive')+'</div></div>')+'</div>'
}
function jointList(){
 let rows=[]
 for(let [i,u] of s.armies.entries())if(u.men)rows.push({key:'land-'+u.uid,branch:1,i,name:u.name,desc:orderName(u),value:u.men,u})
 for(let [i,u] of s.fleets.entries())rows.push({key:'sea-'+i,branch:2,i,name:u.name,desc:refitTask(u)?'Überholung':!fleetStrength(u)?'Reserve':fleetInBattle(u)?'Im Gefecht':u.route?'Auf See':fleets[u.order],value:fleetStrength(u),u})
 for(let [i,u] of s.air.wings.entries())rows.push({key:'wing-'+u.id,branch:3,i,name:wingName(u),desc:wingStatus(u),value:u.readiness+' %',u})
 return rows.filter(r=>!tab||r.branch===tab)
}
function jointOrders(entry){
 let {i,u,branch,name}=entry
 if(onDuty(u))return '<div class="seaPanel"><h3>'+name+'</h3>'+note(forceLock(u))+dutyLink(u)+'</div>'
 if(branch===3){
  if(wingId!==u.id){wingId=u.id;airZone='';airRepeat=false;airKind=aircraft[u.type][3][0]}
  if(!airMissions(u).includes(airKind))airKind=aircraft[u.type][3][0]
  return '<div class="airDesk">'+flightPanel(u)+button('Luftwaffe öffnen','airforce','btn full')+'</div>'
 }
 if(branch===2){
  return '<div class="seaPanel"><h3>'+name+' · Marine</h3>'+seaReadout(u)+miniature('shield',u.hull,'Rumpfzustand')+seaControls(u,i)+
   button('Marine & Werft',()=>{visit('navy',1);fleetNo=i;render()},'btn full')+'</div>'
 }
 let link=supplyLink(u,supplyGraph())
 return '<div class="seaPanel"><h3>'+name+' · Heer</h3><div class="rankLine">'+icon('crown',16)+veteranName(u)+' · '+u.xp+' EP<span>Stellung +'+u.dig+' %</span></div>'+
 miniature('heart',u.morale,'Moral')+miniature('rail',u.supply,'Nachschub '+signed(link.delta)+'/T.')+
 '<div class="fleetTypes">'+postures.map((p,j)=>button(icon(p.icon,15)+p.name,()=>{u.posture=j;s.played=true;commit(name+' · '+p.name)},'btn '+(j===u.posture?'active':''),p.info)).join('')+'</div>'+
 '<p>'+postures[u.posture].info+'</p>'+button(icon('focus',16)+' Auf dem Globus befehligen','unit-'+i,'btn full')+
 button(icon('jet',16)+' Luftbrücke · 60 Gold + 2 Öl',()=>commit(airdrop(u)),'btn full','',u.supply>=95||u.airdrop>s.days||s.stock.oil<2||s.gold<60)+
 button('Schlachtplan',()=>{let plan=assignment(u);if(plan)openEditor(plan);else {unitIndex=i;plannerAction('plan:new')}},'btn full','',!!(u.route||u.fight)&&!assignment(u))+'</div>'
}
function collectiveOrders(){
 let land=s.armies.filter(a=>a.men&&!onDuty(a)),sea=s.fleets.filter(f=>fleetStrength(f)&&!refitTask(f)&&!onDuty(f))
 let flying=s.air.wings.filter(w=>!onDuty(w)&&w.order&&(w.order.phase!=='back'||w.order.repeat))
 let orders=(group,list,key,names)=>'<div class="fleetTypes">'+names.map((label,j)=>button(label,()=>{
  list.forEach(u=>u[key]=j);s.played=true;commit(group+' · '+label+' für '+list.length+' Verbände.')
 },'btn '+(list.length&&list.every(u=>u[key]===j)?'active':''),'Für alle verfügbaren Verbände übernehmen',!list.length)).join('')+'</div>'
 return (s.taskForces.some(g=>g.op)?note('Einheiten im gemeinsamen Einsatz folgen ihrem Kampfverband.'):'')+'<div class="groupOrders">'+
  '<section>'+flex('military','Heer · '+land.length)+'<p>Ändere die Haltung aller Armeen. Laufende Märsche und Schlachtpläne bleiben erhalten.</p>'+orders('Heer',land,'posture',postures.map(v=>v.name))+'</section>'+
  '<section>'+flex('anchor','Marine · '+sea.length)+'<p>Weise allen besetzten Flotten denselben Auftrag zu. Verbände in Überholung bleiben in der Werft.</p>'+orders('Marine',sea,'order',fleets)+'</section>'+
  '<section>'+flex('jet','Luftwaffe · '+flying.length+' mit Auftrag')+'<p>Beende alle Flugaufträge einschließlich automatischer Wiederholungen und Verlegungen.</p>'+
  button(icon('undo',16)+' Alle Staffeln zurückrufen',()=>{flying.forEach(recallWing);commit('Staffeln zurückgerufen.')},'btn full','',!flying.length)+'</section></div>'
}
function jointView(){
 const bar='<div class="jointTabs">'+tabs(['Alle Verbände','Heer','Marine','Luftwaffe','Sammelbefehle','Kampfverbände'],tab,i=>{if(i===5)forceDesk.reports=false;changeTab(i)})+button(icon('news',16)+' Berichte','archive','btn')+'</div>'
 if(tab===5)return bar+forceView()
 if(tab===4)return bar+collectiveOrders()
 let rows=jointList(),item=rows.find(r=>r.key===jointKey)||rows[0]
 if(!item)return bar+note('Keine einsatzfähigen Verbände.')+button('Heer aufstellen','army')
 jointKey=item.key
 let list=rows.map(r=>button(icon(['','military','ship','jet'][r.branch],20)+'<span class="grow"><b>'+r.name+'</b><small>'+(forceOwner(r.key)?forceOwner(r.key).name+' · ':'')+r.desc+'</small></span><strong>'+r.value+'</strong>',()=>{jointKey=r.key;render()},'jointRow branch'+r.branch+(item===r?' picked':''),r.branch===3?'Bereitschaft':r.branch===2?'Flottenstärke':'Truppen')).join('')
 return bar+
 '<div class="jointDesk"><div class="jointRows">'+list+'</div><div>'+jointOrders(item)+'</div></div>'
}
