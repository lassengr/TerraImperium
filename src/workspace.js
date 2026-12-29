// Window navigation is transient. Restoring a view never replays a game action.
const pastViews=[],futureViews=[]
const rememberView=()=>({page,tab,queries,target,selected,mode,fleetNo,millFocus,millRegion,inspectedTech,wingId,airKind,airZone,airRepeat,jointKey,
 scroll:$('.content')?.scrollTop||0,list:$('#results')?.scrollTop||0})
let inspectedTech=''
function visit(k,initialTab){
 if(page!==k&&page&&k&&!s.result){
  if(!['start','restart','quick'].includes(page)){
   pastViews.push(rememberView())
   if(pastViews.length>24)pastViews.shift()
  }
  futureViews.length=0
 }
 page=k;queries='';inspectedTech=''
 tab=initialTab??((k==='army'&&s.w[selected]?.owned&&selected!==s.home)?2:0)
}
function navigateHistory(forward){
 if(!page||s.result)return
 let from=forward?futureViews:pastViews,to=forward?pastViews:futureViews
 while(from.length){
  let view=from.pop()
  // An old diplomatic target may have been annexed while another window was open.
  if(view.page==='profile'&&!independent(view.target))continue
  if(!['start','restart','quick'].includes(page))to.push(rememberView())
  ;({page,tab,queries,selected,mode,fleetNo,millFocus,millRegion,inspectedTech,wingId,airKind,airZone,airRepeat,jointKey}=view)
  if(independent(view.target))target=view.target
  render()
  if($('.content'))$('.content').scrollTop=view.scroll
  if($('#results'))$('#results').scrollTop=view.list
  return
 }
 render()
}
function mountWorkspace(){
 if(page){airPick=false;forceDesk.pick=false;forceDesk.watch=0}
 const open=!!page&&!s.result
 document.body.classList.toggle('workspace',open)
 document.body.classList.toggle('wideWorkspace',['industry','arsenal','log','programs'].includes(page))
 if(!open){pastViews.length=futureViews.length=0}
 $('#dialog').setAttribute('aria-modal',String(!!s.result))
 $('#dialog').setAttribute('aria-label',sections[page]?.[0]||'Weltkarte')
 for(let el of document.querySelectorAll('body > header,body > nav,#inspector,#round'))el.inert=!!s.result
 if(!open){$('#switchbar').innerHTML='';return}
 let historyKey=(stack,key,glyph,hint)=>button(icon(glyph,18),key,'stepView',hint+(stack.length?' · '+sections[stack.at(-1).page][0]:''),!stack.length)
 let link=(k,glyph,name,hint=name,extra='')=>button(icon(glyph,17)+'<span>'+name+'</span>',k,'viewLink '+extra+(page===k?' active':''),hint)
 let html=historyKey(pastViews,'view-back','left','Zurück · Alt + ←')+historyKey(futureViews,'view-next','right','Vor · Alt + →')+
 '<i></i>'+link('quick','search','Suche','Schnellzugriff · Strg + K','jumpLink')+
 link('programs','crown','Staatsziele','Staatsziele · Z')+link('missions','mission','Missionen','Missionen · M')+
 link('projects','factory','Projekte '+s.tasks.length+'/'+maxActions(),'Projekte · P','projectLink')+
 link('countries','globe','Länder','Land suchen')+link('layers','layers','Karten','Kartenmodus')+
 link(commandMode?'close':'plan:open',editPlan||!commandMode?'offensive':'military',commandMode&&!editPlan?'Verbände':'Schlachtplan',commandMode?'Zurück zur Befehlsansicht':'Schlachtplan · G','commandLink')
 if($('#switchbar').innerHTML!==html)$('#switchbar').innerHTML=html
}
function routeKey(e){
 if(s.result)return false
 if(e.altKey&&page&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();navigateHistory(e.key==='ArrowRight');return true
 }
 if(e.ctrlKey&&!e.altKey&&!e.metaKey&&e.key.toLowerCase()==='k'){
  e.preventDefault()
  if(page==='quick')$('#jumpFilter').select()
  else show('quick')
  return true
 }
 if(e.target.matches('input,select,textarea,[contenteditable]')&&e.key!=='Escape'&&e.key!=='F11')return true
 if(!page||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return false
 let key=e.key.toLowerCase()
 if(key==='g'||key==='b'||key==='l'){
  e.preventDefault()
  if(commandMode&&key==='b'||editPlan&&key==='g')show('')
  else go({g:'plan:open',b:'command',l:'supply-overlay'}[key])
  return true
 }
 return false
}

// A searchable list of destinations. These shortcuts open a screen, never buy or issue orders.
let jumpItems=[],jumpIndex=0
const normalizeJump=t=>t.toLocaleLowerCase('de-DE').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ß','ss')
function quickItems(search){
 let list=[]
 const add=(glyph,title,detail,cmd,words='')=>list.push({glyph,title,detail,cmd,words})
 for(let g of s.taskForces)if(search.trim()||g.op)add('joint',g.name,g.op?C[g.op.goal].n+' · '+missionPhase(g.op):'Kampfverband öffnen',()=>openForce(g),'Kampfverband Flotte')
 if(!search.trim()){
  let grounded=s.air.wings.filter(w=>w.order?.phase==='ready'&&s.stock.oil<flightFuel(w,w.order.id))
  if(grounded.length)add('jet','Ölmangel bei der Luftwaffe',grounded.length+' Staffeln warten auf Treibstoff','airforce')
  for(let k of products.filter(k=>s.factory.lines[k]&&millSupply(k).blocked)){
   add(recipes[k].icon,recipes[k].name+' · '+millSupply(k).blocked,'Engpass beheben',()=>openIndustry(0,k))
  }
  if(s.world.offers.length)add('peace','Diplomatische Angebote',s.world.offers.length+' offen','log')
  if(!s.focus)add('crown','Staatsziel wählen','Politische Richtung festlegen','programs')
  let free=millCapacity()-millLoad().count
  if(free)add('factory','Freie Fertigungslinien',free+' von '+millCapacity()+' verfügbar','industry')
  let ready=millOrders().filter(o=>millStock(o.k)>=o.qty)
  if(ready.length&&!active('embargo'))add('market','Lieferaufträge bereit',ready.length+' sofort lieferbar',()=>openIndustry(1))
  let army=s.armies.findIndex(u=>u.men>0&&u.supply<40)
  if(army>=0)add('rail',s.armies[army].name+' · Nachschub knapp',Math.floor(s.armies[army].supply)+' % Versorgung','unit-'+army)
  if(s.mood<40)add('heart','Rückhalt im Volk',s.mood+' % Zufriedenheit','society')
  if(s.researchGoal)add('science',techIndex[s.researchGoal][1],researchStatus(),()=>openTechnology(s.researchGoal))
  else if(s.tech.length<technologies.length)add('science','Forschungsziel wählen',fmt(s.science)+' Forschung verfügbar','tech')
  add('bank','Staatshaushalt',signed(yields().gold)+' Gold je Monat','treasury')
  add('calendar','Laufende Projekte',s.tasks.length+' von '+maxActions()+' Plätzen belegt','projects')
  add('offensive','Schlachtplan','Auf dem Globus öffnen','plan:open')
  add('joint','Flotten','Heer, Marine und Luftwaffe gemeinsam verwalten','fleet')
  return list
 }
 for(let [key,[name,glyph]] of Object.entries(sections)){
  if(!['quick','start','end','restart','profile'].includes(key))add(glyph,name,'Bereich öffnen',key)
 }
 for(let [key,names] of Object.entries({
  fleet:['Alle Verbände','Heer','Seestreitkräfte','Fliegerstaffeln','Sammelbefehle','Kampfverbände'],navy:['Einsatz','Werft','Umgruppieren'],treasury:['Haushalt','Programme','Verlauf'],airforce:['Staffeln','Flugplätze','Beschaffung'],industry:['Fertigung','Lager & Handel','Ausbau','Bilanz','Standorte'],
  market:['Börse','Förderung','Lieferländer'],government:['Staatsform','Kabinett','Gesetze','Territorien'],
  diplo:['Gespräche','Verträge','Bündnisse & Kriege'],army:['Streitkräfte','Kriegsführung','Stützpunkte'],
  log:['Berichte','Rangliste','Kriege','Bündnisse','Handel','Reaktionen'],arsenal:armsGroups.map(row=>row[0])
 }))names.forEach((name,i)=>add(sections[key][1],name,sections[key][0],()=>show(key,i)))
 add('offensive','Schlachtplan','Auf dem Globus öffnen','plan:open','Frontlinie Angriff')
 add('military','Oberkommando','Armeen und Flotten','command','Verbände Nachschub')
 for(let k of products)add(recipes[k].icon,recipes[k].name,'Industrie · '+recipes[k].plant,()=>openIndustry(0,k))
 for(let [k,name,ic] of technologies)add(ic,name,'Forschung · '+branches[techBranch(k)],()=>openTechnology(k))
 for(let k of goods)add(resources[k][1],resources[k][0],'Weltmarkt · Lieferländer',()=>{visit('market',2);mode=k;render()})
 for(let i of ids)add('flag',C[i].n,C[i].cap+' · Auf der Karte anzeigen','pick-'+i,i)
 let query=normalizeJump(search.trim()),words=query.split(/\s+/)
 const weight=item=>normalizeJump(item.title)===query?0:normalizeJump(item.title).startsWith(query)?1:2
 return list.filter(item=>{
  let value=normalizeJump(item.title+' '+item.detail+' '+item.words)
  return words.every(w=>value.includes(w))
 }).sort((a,b)=>weight(a)-weight(b))
}
function jumpView(){
 return '<div class="jumpSearch">'+icon('search',21)+'<input id="jumpFilter" type="search" autocomplete="off" aria-label="Schnellzugriff" placeholder="Bereich, Land, Technologie oder Produkt suchen …"><kbd>↵</kbd></div><div class="jumpCaption"></div><div id="jumpResults"></div>'
}
function setupJump(){
 let field=$('#jumpFilter'),box=$('#jumpResults')
 if(!field)return
 function refresh(){
  jumpIndex=0;jumpItems=quickItems(field.value)
  $('.jumpCaption').textContent=field.value.trim()?jumpItems.length+' Treffer':'Aktuelle Lage · Spielzeit angehalten'
  box.innerHTML=jumpItems.map(({glyph,title,detail},j)=>button(icon(glyph,19)+'<span><b>'+title+'</b><small>'+detail+'</small></span>'+icon('right',16),'jump:'+j,'jumpRow'+(!j?' picked':''))).join('')||note('Keine Treffer. Versuche ein kürzeres Stichwort.')
  box.scrollTop=0
 }
 field.oninput=refresh
 field.onkeydown=e=>{
  if(!jumpItems.length||e.isComposing)return
  if(e.key==='Enter'){e.preventDefault();go('jump:'+jumpIndex);return}
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  box.children[jumpIndex].classList.remove('picked')
  jumpIndex=(jumpIndex+(e.key==='ArrowUp'?-1:1)+jumpItems.length)%jumpItems.length
  box.children[jumpIndex].classList.add('picked')
  box.children[jumpIndex].scrollIntoView({block:'nearest'})
 }
 refresh();field.focus()
}
function jumpTo(j){
 if(page!=='quick'||!jumpItems[j])return
 let cmd=jumpItems[j].cmd
 if(typeof cmd==='function')cmd()
 else go(cmd)
}
function openTechnology(k){
 visit('tech',techBranch(k));inspectedTech=k;render()
 $('.highlight')?.scrollIntoView({block:'nearest'})
}
function setResearchGoal(k){
 s.researchGoal=k;s.played=true
 commit(k?'Forschungsziel · '+techIndex[k][1]:'Forschungsziel entfernt. Laufende Projekte bleiben bestehen.')
}
function researchView(){
 const goal=s.researchGoal,path=missingTech(),openCost=path.reduce((v,k)=>v+(activeResearch(k)?0:techIndex[k][3]),0)
 let title=goal?'Ziel · '+techIndex[goal][1]:'Forschungsplan'
 let desc=goal?researchStatus()+' · '+fmt(openCost)+' Punkte offen':'Wähle ein Ziel. Ab morgen starten fehlende Vorstufen automatisch, sobald Punkte und ein Platz frei sind.'
 let controls=goal?button('Zum Ziel',()=>openTechnology(goal),'btn')+button(icon('close',16),()=>setResearchGoal(''),'btn','Nur das Ziel entfernen'):''
 let plan='<div class="researchCourse">'+icon('science',25)+'<div class="grow"><b>'+title+'</b><small>'+desc+'</small></div>'+controls+'</div>'
 return plan+'<h3>Forschungsbaum · '+s.tech.length+' / '+technologies.length+'</h3>'+tabs(branches,tab,i=>{inspectedTech='';changeTab(i)})+
 '<div class="researchTree">'+techRows[tab].map(([k,name,ic,price,prev,d],j)=>{
  let req=prev&&!has(prev)?'Erfordert '+techIndex[prev][1]:''
  let total=missingTech(k).reduce((v,id)=>v+(activeResearch(id)?0:techIndex[id][3]),0)
  let target=goal===k,waiting=path.includes(k)
  let label=target?'Ziel entfernen':(goal?'Ziel wechseln · ':'Ziel setzen · ')+fmt(total)+' Forschung einschließlich Vorstufen'
  let controls=has(k)?'<span class="good">Erforscht</span>':taskButton('Erforschen',{science:price},'tech',k,name,techDays(price),req)+
   button(icon('focus',17)+(target?'Ziel':'Plan'),()=>setResearchGoal(target?'':k),'btn setGoal'+(target?' planned':''),label)
  let extra=target?' targetTech':waiting?' onPath':''
  if(inspectedTech===k)extra+=' highlight'
  return row(ic,(j+1)+' · '+name,d+(req?'<br><span class="techCost">'+req+'</span>':''),controls).replace('class="row"','class="row'+extra+'" data-tech="'+k+'"')
 }).join('')+'</div>'+build('lab')
}

