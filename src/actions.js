const key='TerraImperium:1:'
function read(slot){
 try{let g=JSON.parse(localStorage.getItem(key+slot));if(g&&C[g.home]&&g.w&&g.fleets)return initWorld(g)}catch{}
}
function storeGame(slot=0){try{let raw=JSON.stringify(s);localStorage.setItem(key+slot,raw);if(nativeHost)nativeHost.postMessage('save'+slot+raw);return true}catch{toast('Speicher nicht verfügbar. Browser-Speicher aktivieren.');return false}}
function saves(){
 return '<p>Die App speichert deine Kampagne automatisch. Drei zusätzliche Plätze sichern frühere Spielstände.</p>'+[0,1,2,3].map(i=>{
 let g=read(i)
 return row('save',i?'Spielstand '+i:'Automatische Sicherung',g?C[g.home].n+' · '+date(g.turn)+' · '+Object.values(g.w).filter(w=>w.owned).length+' Länder':'Leer',
 (i?button('Speichern',()=>{if(g&&!confirm('Spielstand '+i+' überschreiben?'))return;if(storeGame(i))toast('Spiel gespeichert.');render()}):'')+button('Laden',()=>{if(!confirm('Diesen Spielstand laden?'))return;s=g;resetUI();storeGame()},'btn','',!g))
 }).join('')
}
function resetUI(){editPlan=0;stroke=null;pen='';planUndo=[];drag=null;supplyOverlay=false;priorLayer=0;unitIndex=-1;commandMode=false;elapsed=0;paused=false;speed=1;spinToken++;coarse=false;target=other().sort((a,b)=>distance(C[a],C[s.home])-distance(C[b],C[s.home]))[0]||s.home;layer=0;zoom=1;fleetNo=0;selected=s.home;lon=C[s.home].x;lat=clamp(C[s.home].y*.7,-66,66);show('')}
function start(id){s=extend(fresh(id,s?.difficulty??1));resetUI();storeGame()}
function commit(msg){
 if(s.request&&(s.w[s.request.id].owned||s.w[s.request.id].war))s.request=null
 checkEnd();let old=page,scroll=$('.content')?.scrollTop||0
 if(!independent(target)&&other().length)target=independent(ruler(selected))?ruler(selected):other()[0]
 s.world.offers=s.world.offers.filter(o=>independent(o.id)&&!s.w[o.id][o.type]&&!s.w[o.id].war)
 storeGame();render();if(old===page&&$('.content'))$('.content').scrollTop=scroll
 if(msg)toast(msg)
}
function action(label,price,fn,reason='',free=false){
 let delay=({'Verhandeln':6,'Anbieten':6,'Einsetzen':7,'Fordern':15,'Einladen':20,'Starten':15,'Auszahlen':10})[label]||0
 let channel=page+(['diplo','spy'].includes(page)?target:'')+label
 let remaining=(s.readyAt[channel]||0)-s.days
 let why=reason||(delay&&remaining>0?'Wieder in '+remaining+' Tagen verfügbar.':'')
 for(let [k,v] of Object.entries(price)){
 if(!why&&(goods.includes(k)?s.stock[k]:s[k])<v)why='Zu wenig '+(resources[k]?.[0]||names[k])+'.'
 }
 let cost=Object.entries(price).map(([k,v])=>v?flex(({gold:'coins',science:'science',influence:'peace'})[k]||resources[k]?.[1],v,resources[k]?.[3]):'').join('')
 return button((label?'<span>'+label+'</span>':'')+cost,()=>{
 if(why)return toast(why)
 for(let [k,v] of Object.entries(price))if(goods.includes(k))s.stock[k]-=v;else s[k]-=v
 if(delay)s.readyAt[channel]=s.days+delay
 s.played=true;let msg=fn();commit(msg||'Auftrag ausgeführt.')
 },'btn '+(why?'unavailable':''),why||Object.entries(price).map(([k,v])=>v+' '+(resources[k]?.[0]||names[k])).join(', '))
}
function build(k){
 let [name,ic,base,d]=buildings[k]
 return row(ic,name+' · Stufe '+s.levels[k],d,taskButton('Bauen',{gold:cost(k)},'build',k,name,10+s.levels[k]*3,s.levels[k]>=12?'Höchste Stufe erreicht.':''))
}
function policies(arr,index,k,cost){
 return arr.map(([name,d],i)=>row('bank',name,d,index===i?'<span class="good">Aktiv</span>':action('Wählen',{influence:cost},()=>{s[k]=i;log('bank',name+' beschlossen.')}))).join('')
}
function countriesSelect(type,id,arr){
 return '<select aria-label="Land wählen" class="full" data-select="'+type+'">'+arr.map(i=>'<option value="'+i+'" '+(i===id?'selected':'')+'>'+C[i].n+(s.w[i].war?' · Krieg':s.w[i].ally?' · Bündnis':s.w[i].trade?' · Handel':'')+'</option>').join('')+'</select>'
}
function departments(y){
 let id=target,w=s.w[id],c=C[id],n=c.n,relation=w.war?'Krieg':w.ally?'Bündnis':w.trade?'Handel':'Neutral'
 let intel=w.spy||has('scan')
 let foreign=()=>countriesSelect('foreign',id,other())+'<div class="row">'+flag(id)+'<div class="grow"><b>'+n+' · '+relation+'</b><small>Vertrauen '+w.rel+' / 100 · Verteidigung '+(intel?defense(id):'≈ '+Math.round(defense(id)/10)*10)+' · '+(deposits(id).map(k=>resources[k][0]).join(', ')||'Kein Abbau')+'</small></div>'+button('Profil',()=>show('profile'))+button('Zeigen','pick-'+id)+'</div>'
 switch(page){
 case 'economy':
 return industryLink()+ribbon('Steuern '+signed(y.income),'Handel '+signed(y.trade),'Unterhalt −'+y.upkeep,'Bilanz '+signed(y.gold))+'<h3>Steuerlast</h3>'+tabs(['Niedrig · −25 %','Normal','Hoch · +30 %'],s.tax,i=>{s.tax=i;s.played=true;commit('Steuerlast angepasst.')})+note('Niedrige Steuern geben 3 Zufriedenheit je Runde, hohe kosten 4. Aktuelle Veränderung '+signed(y.mood)+'.')+['industry','market','energy'].map(build).join('')+button('Zum Weltmarkt','market','btn full')
 case 'infra':
 return industryLink()+['rail','health','lab','office','industry','energy','market'].map(build).join('')+'<h3>Rohstoffförderung</h3>'+button('Minen und Ölfelder verwalten',()=>{show('market');changeTab(1)},'btn full')
 case 'government':return button(icon('crown')+'Staatsziele · '+programLabel(),'programs','btn full')+ribbon(flex('crown',governments[s.gov][0]),flex('globe',own().length+' Länder'),flex('bolt',s.heat+' % Spannung'))+tabs(['Staatsform','Kabinett','Gesetze','Territorien'],tab,changeTab)+[
 ()=>policies(governments,s.gov,'gov',50),
 ()=>policies(cabinets,s.stance,'stance',20),
 ()=>policies([['Schuldenbremse','Keine laufenden Kosten'],['Sozialversicherung','+3 Zufriedenheit für 40 je Runde'],['Bildungsoffensive','+20 Forschung für 40 je Runde']],s.law,'law',25),
 ()=>own().map(i=>row('flag',C[i].n,i==s.home?'Stammland':s.w[i].base?'Stützpunkt':'Verwaltetes Gebiet',button('Ansehen','pick-'+i))).join('')][tab]()+note('Aktive Effekte · '+(Object.keys(s.timers).filter(active).map(k=>names[k]+' ('+s.timers[k]+' Rd.)').join(', ')||'keine'))
 case 'society':return ribbon(flex('people',pop(own().reduce((n,i)=>n+C[i].pop,0))),flex('smile',s.mood+' %  ('+signed(y.mood)+')'),flex('bolt','Spannung '+s.heat+' %'))+'<h3>Rückhalt im Volk</h3>'+groups().map(([name,v])=>row('people',name+' · '+v+' %',meter(v))).join('')+note('Unter 25 % Rückhalt einer Gruppe kosten Proteste 2 Zufriedenheit je Runde. Steuern, Gesetze, Bündnisse, Gebäude und Militär verändern den Rückhalt.')+row('heart','Familienbonus','Sofort +12 Zufriedenheit',action('Auszahlen',{gold:145},()=>gain({mood:12})))+row('peace','Friedenskampagne','−15 Weltspannung',action('Starten',{influence:30},()=>gain({heat:-15})))+build('health')+button('Gesetze ändern',()=>{show('government');changeTab(2)},'btn full')
 case 'tech':
 return '<h3>Forschungsbaum · '+s.tech.length+' / 40</h3>'+tabs(branches,tab,changeTab)+techRows[tab].map(([k,name,ic,price,prev,d],j)=>{
 let req=prev&&!has(prev)?'Erfordert '+technologies.find(x=>x[0]===prev)[1]:''
 return row(ic,(j+1)+' · '+name,d+(req?'<br>'+req:''),has(k)?'<span class="good">Erforscht</span>':taskButton('Erforschen',{science:price},'tech',k,name,Math.ceil(price/8)+4,req))
 }).join('')+build('lab')
 case 'market':return marketView()
 case 'fleet':return fleetView()
 case 'diplo':{
 let threshold=has('union')?75:90,lands=territoryOf(id),price=(has('union')?35:55)+20*(lands.length-1)
 let regional=other().filter(i=>C[i].region==c.region&&!s.w[i].war)
 let area=regional.reduce((v,i)=>v+territoryOf(i).length,0)
 return foreign()+incomingOffer(id)+tabs(['Gespräche','Verträge','Bündnisse & Kriege'],tab,changeTab)+(tab===0?
 note('„'+(w.war?'Wir hören uns eure Friedensbedingungen an.':w.ally?'Unsere Nationen stehen Seite an Seite.':w.rel>=50?'Wir sind bereit, enger zusammenzuarbeiten.':'Beweist zuerst, dass wir euch vertrauen können.')+'“')+
 (w.war?armistice(id):row('peace','Staatsbesuch','+'+(has('summit')?40:20)+' Vertrauen',action('Verhandeln',{influence:12},()=>{w.rel=clamp(w.rel+(has('summit')?40:20));return n+' · Vertrauen '+w.rel}))+
 row('coins','Entwicklungshilfe','+30 Vertrauen und −3 Spannung',action('Anbieten',{gold:135},()=>{w.rel=clamp(w.rel+30);respond('aid',id);gain({heat:-3})}))+
 row('shield','Ultimatum','Bei doppelter Angriffsstärke · +150 Kasse, −35 Vertrauen, +18 Spannung',action('Fordern',{},()=>{w.rel=clamp(w.rel-35);respond("threat",id);gain({gold:150,heat:18})},attack(id)<2*defense(id)||w.rel<35?'Zu wenig Stärke oder Vertrauen.':'')))+button('Verträge aushandeln',()=>changeTab(1),'btn full'):
 tab===1?
 (w.war?armistice(id):
 row('market','Handelsabkommen','Ab 40 Vertrauen · Einnahmen, Rohstoffe und +2 Vertrauen je Runde',w.trade?'<span class="good">Aktiv</span>':action('Abschließen',{influence:15},()=>{w.trade=true;respond('trade',id);s.tally.treaties++;log('peace','Handelsvertrag mit '+n);return 'Vertrag unterzeichnet.'},w.rel<40?'Erst Vertrauen aufbauen.':''))+
 row('peace','Verteidigungsbündnis','Ab 65 Vertrauen · +6 Stärke, +4 Einfluss, +2 Forschung',w.ally?'<span class="good">Aktiv</span>':action('Verbünden',{influence:25},()=>{w.ally=true;respond('ally',id);log('peace',n+' ist verbündet.')},w.rel<65?'65 Vertrauen benötigt.':''))+
 row('flag','Freiwilliger Beitritt','Ab '+threshold+' Vertrauen mit Bündnis · '+lands.length+' Gebiete und 40 % der Truppen übernehmen',action('Vereinen',{influence:price},()=>{annex(id,true);return n+' ist beigetreten.'},!w.ally||w.rel<threshold?'Bündnis und '+threshold+' Vertrauen benötigt.':''))+
 (has('accord')?row('globe','Regionale Föderation',c.region+' · '+regional.length+' friedliche Staaten mit '+area+' Gebieten',action('Vereinen',{influence:area*20,gold:area*85},()=>{regional.forEach(i=>annex(i,true));return 'Region vereint.'},!w.ally?'Bündnis im Zielland benötigt.':'')):'')+
 ((w.ally||w.trade)?button('Verträge kündigen',()=>{w.trade=w.ally=false;respond('breach',id);w.rel=clamp(w.rel-25);commit('Verträge beendet.')},'btn full'):'')):
 (other().filter(i=>s.w[i].war||s.w[i].trade||s.w[i].ally).map(i=>row('flag',C[i].n,s.w[i].war?'Krieg':s.w[i].ally?'Bündnis':'Handel',button('Auswählen',()=>{target=i;changeTab(0)}))).join('')||note('Noch keine Verträge oder Konflikte.')))+
 '<div class="tabs">'+button('Geheimdienst','spy')+button('Militär','army')+'</div>'
 }
 case 'spy':{
 let chance=has('signals')?100:Math.min(96,72+(has('cover')?15:0)+w.spy*6)
 function mission(cost,fn){return action('Einsetzen',{gold:has('agents')?cost/2:cost},()=>{
 if(Math.random()*100>=chance){w.rel=clamp(w.rel-18);gain({heat:8});respond('spy',id);log('spy','Agent enttarnt in '+n);return 'Enttarnt! −18 Vertrauen, +8 Spannung.'}
 s.tally.spies++;fn();log('spy','Einsatz in '+n+' erfolgreich.');return 'Operation erfolgreich.'
 })}
 return foreign()+(intel?note('Arsenal · '+loadoutSummary(id)):'')+note('Netzwerk '+w.spy+' / 3 · Erfolgschance '+chance+' % · Bei Enttarnung −18 Vertrauen und +8 Spannung.')+
 row('spy','Agent einschleusen','Stufe 1 zeigt die Verteidigung. Ab Stufe 2 steigt die Angriffsstärke.',w.spy<3?mission(90,()=>w.spy++):'Ausgebaut')+
 row('bolt','Versorgung sabotieren','−40 % Verteidigung für 3 Runden',mission(130,()=>w.red=3))+
 row('science','Forschungspläne beschaffen','+'+(has('leak')?130:65)+' Forschung',mission(140,()=>gain({science:has('leak')?130:65})))+
 row('peace','Kontakte knüpfen','+25 Vertrauen',mission(80,()=>w.rel=clamp(w.rel+25)))
 }
 case 'army':return military(id,foreign)
 case 'arsenal':return arsenalView()
 case 'un':return worldCouncil()
 }
}
function armistice(id){return row('peace','Friedensvertrag','6 Runden Waffenruhe und −12 Spannung.',action('Schließen',{},()=>peaceWith(id)))}
function military(id,foreign){
 let w=s.w[id],v=attack(id),enemy=defense(id),place=s.w[selected].owned?selected:s.home
 let strengthText=w.spy||has('scan')?enemy:'≈ '+Math.round(enemy/10)*10
 let block=w.ally?'Zuerst das Bündnis auflösen.':w.peaceUntil>s.turn?'Waffenruhe bis '+date(w.peaceUntil):''
 let goal=frontTarget(id),goals=borderlands(s.home,id),friendly=kit(s.home,id)
 let forces=garrison(id),threat=incoming(id)
 return ribbon('Truppen '+s.force,'Angriff '+(power()+kit(s.home).atk),'Schutz '+garrison(),'Stützpunkte '+bases().length,'Kriege '+wars().length)+tabs(['Streitkräfte','Kriegsführung','Stützpunkte'],tab,changeTab)+'<div class="tabs">'+button(icon('offensive',18)+' Schlachtplan zeichnen','plan:open')+button(icon('military',18)+' Verbände','command')+'</div>'+button(icon('tank',22)+' Arsenal · '+weaponList.length+' Waffensysteme','arsenal','btn full armOpen')+(tab===0?
 row('military','Brigaden rekrutieren','+'+(has('mass')?30:20)+' Truppen · Unterhalt steigt',taskButton('Rekrutieren',{gold:170},'troops',has('mass')?30:20,'Brigade',7))+
 row('shield','Mechanisierte Division','+45 Truppen · 5 Erz und 3 Öl',taskButton('Aufstellen',{gold:220,iron:5,oil:3},'troops',45,'Mechanisierte Division',12))+
 row('ship','Marine','Flotten bauen und entsenden',button('Verwalten','fleet'))+button('Konflikt planen',()=>changeTab(1),'btn full'):
 tab===1?foreign()+
 (goals[0]!==id?'<h3>Gebiet auswählen</h3>'+countriesSelect('objective',goal,goals)+note('Das Kernland kann erst fallen, wenn alle anderen Gebiete erobert sind.'):'')+
 ribbon('Ziel '+C[goal].n,flex('military',v+' Angriff','var(--gold)'),flex('shield',strengthText+' Verteidigung','var(--red)'))+
 note('Dein Schutz '+forces+' · Gegnerischer Angriff '+(w.spy||has('scan')?threat:'≈ '+Math.round(threat/10)*10)+' · Konterbonus +'+friendly.bonus+' Angriff, +'+friendly.guard+' Schutz.'+(w.red?' Sabotage aktiv · '+w.red+' Rd.':'')+(defensiveProgress(id)?' Vormarsch auf '+C[borderlands(id,s.home)[0]].n+' · '+defensiveProgress(id)+' %.':''))+
 (w.war?row('military','Offensive · '+C[goal].n,'Alle freien Armeen entsenden · je 35 Gold, Überseetransport zusätzlich 45. Verstärke laufende Kämpfe auf der Karte.',button('Vorrücken',()=>{let msg=launchOffensive(id,goal);if(!commandMode)priorLayer=layer;commandMode=true;unitIndex=-1;layer=3;zoom=6;selectCountry(goal);commit(msg)}))+armistice(id):
 row('military','Krieg erklären','+9 Spannung, −3 Zufriedenheit. Handel endet. Gegenangriffe laufen in Echtzeit.',action('Erklären',{},()=>{beginWar(id,true)},block)))+button('Aufklärung','spy','btn full')+
 wars().map(i=>row('military',C[i].n,'Aktiver Konflikt · Vormarsch '+defensiveProgress(i)+' %',button('Anwählen',()=>{target=i;render()}))).join(''):
 countriesSelect('base',place,own())+row('shield','Stützpunkt in '+C[place].n,'+8 bei Gegenangriffen, neuer Versorgungspunkt · 10 Unterhalt',s.w[place].base?'Aktiv':taskButton('Bauen',{gold:210},'base',place,'Basis · '+C[place].n,12))+note('Aktive Standorte · '+(bases().map(i=>C[i].n).join(', ')||'keine')))
}
function worldCouncil(){
 let chance=clamp(58+5*allies().length+partners().length*2-Math.round(s.heat*.55)+(s.stance===2?10:0),10,98)
 return note('Weltspannung '+s.heat+' % · Mehrheit mit '+chance+' % Wahrscheinlichkeit. Verbündete und Handelspartner stärken deine Position. Ab 60 % Spannung drohen Sanktionen.')+
 resolutions.map(([name,k,d])=>row('council',name,d+(k==='détente'?'':' · 6 Runden'),s.council?'Sitzung in '+s.council+' Rd.':action('Abstimmen',{influence:30},()=>{
 s.council=3;let pass=Math.random()*100<chance
 if(pass){s.tally.votes++;gain(k==='détente'?{heat:-35,embargo:0}:{[k]:6})}
 let msg=name+(pass?' angenommen.':' abgelehnt.');log('council',msg);return msg
 }))).join('')+row('peace','Delegationen empfangen','+5 Vertrauen bei allen friedlichen Ländern und −10 Spannung.',action('Einladen',{gold:190},()=>{other().forEach(i=>{let w=s.w[i];if(!w.war)w.rel=clamp(w.rel+5)});gain({heat:-10})}))
}
