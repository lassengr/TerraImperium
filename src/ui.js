let page='',tab='',queries='',target='FRA',fleetNo=0,mode='oil',callbacks=[],toastTimer,audioCtx,sound=true
const layers=['Gelände','Politisch','Diplomatie','Militär','Rohstoffe']
const sections={
 programs:['Staatsziele','crown',7],archive:['Gefechtsberichte','military',5],
 map:['Weltkarte','globe',3],government:['Regierung','bank',7],society:['Gesellschaft','people',7],economy:['Wirtschaft','coins',1],infra:['Infrastruktur','rail',2],market:['Weltmarkt','market',1],tech:['Forschung','science',3],diplo:['Diplomatie','peace',4],army:['Militär','military',5],fleet:['Flotten','ship',5],spy:['Geheimdienst','spy',6],un:['Weltrat','council',4],
 projects:['Laufende Projekte','factory',2],arsenal:['Arsenal','tank',5],profile:['Länderprofil','flag',4],missions:['Missionen','mission',7],log:['Weltlage','news',4],countries:['Länderverzeichnis','search',3],start:['Startland wählen','flag',7],menu:['Spielmenü','menu',7],help:['Spielanleitung','help',3],save:['Spielstände','save',7],layers:['Kartenmodus','layers',3],end:['Kampagnenende','crown',7],restart:['Neue Kampagne','flag',7]
}
const picture=i=>'background-image:url(data:image/webp;base64,'+art[i]+')'
const flag=i=>'<img alt="" class="flag" src="data:image/webp;base64,'+C[i].flag+'">'
const medal=(k,c='')=>'<span class="medal" style="color:'+c+'">'+icon(k)+'</span>'
function button(title,cmd,css='btn',tip='',off=false){
 if(typeof cmd==='function')cmd='@'+(callbacks.push(cmd)-1)
 return '<button class="'+css+'" data-go="'+cmd+'" title="'+tip+'" '+(off?'disabled':'')+'>'+title+'</button>'
}
const sq=(i,c,t)=>button(icon(i),c,'square',t)
const flex=(i,t,color='')=>'<span class="flex" style="color:'+color+'">'+icon(i,17)+t+'</span>'
const row=(k,t,desc,buttons='',color='')=>'<div class="row">'+(k?medal(k,color):'')+'<div class="grow"><b>'+t+'</b><small>'+desc+'</small></div>'+buttons+'</div>'
const meter=v=>'<div class="bar"><span style="width:'+clamp(v)+'%"></span></div>'
const ribbon=(...items)=>'<div class="ribbon">'+items.map(value=>'<div>'+value+'</div>').join('')+'</div>'
const note=t=>'<div class="note">'+t+'</div>'
const tabs=(arr,sel,handler)=>'<div class="tabs">'+arr.map((t,i)=>button(t,()=>handler(i),'btn '+(sel==i?'active':''))).join('')+'</div>'
const cash=n=>flex('coins',fmt(n),'var(--gold)')
const names={gold:'Kasse',mood:'Zufriedenheit',science:'Forschung',force:'Truppen',influence:'Einfluss',heat:'Spannung',prosper:'Wachstum',surge:'Manöver',games:'Kulturfest',scholars:'Wissensaustausch',embargo:'Handelssperre'}
function rewards(o){return Object.entries(o).map(([k,v])=>k in s?signed(v)+' '+names[k]:(names[k]||k)+' · '+v+' Rd.').join(' · ')}
function toast(t){let el=$('#toast');el.hidden=false;el.textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3200)}
function tone(hz=430){
 if(!sound)return
 try{audioCtx??=new AudioContext();let a=audioCtx,t=a.currentTime,o=a.createOscillator(),v=a.createGain();o.type='sine';o.frequency.value=hz;o.connect(v);v.connect(a.destination);v.gain.setValueAtTime(.043,t);v.gain.exponentialRampToValueAtTime(.0001,t+.21);o.start();o.stop(t+.22)}catch{}
}
function stat(label,value,plus,i,color,go){
 return button('<span style="color:'+color+'">'+icon(i,29)+'</span><div><small>'+label+'</small><strong>'+value+'</strong>'+(plus===null?'':'<em style="color:'+(plus<0?'var(--red)':'')+'">'+signed(plus)+'</em>')+'</div>',go,'stat',label+' · '+(plus===null?'Dein Reich':signed(plus)+' je Runde'))
}
function detail(i,k,v){return '<div class="between">'+flex(i,k)+'<b>'+v+'</b></div>'}
function panelTitle(k,v,c){return button(icon(k,19)+'<h3>'+v+'</h3>'+icon('right',16),c,'panelTitle')}
function hud(){
 let dossierScroll=$('#dossier').scrollTop,navScroll=$('nav').scrollTop
 let y=yields(),o=own(),id=selected,c=C[id],w=s.w[ruler(id)],home=id==s.home
 $('header').innerHTML=button(emblem()+'<div><span>TERRA</span>IMPERIUM</div>','menu','brand','Spielmenü')+'<div class="stats">'+
 stat('Staatskasse',fmt(s.gold),y.gold,'coins','#f3c66e','economy')+
 stat('Einfluss',fmt(s.influence),y.influence,'peace','#be9af9','diplo')+
 stat('Forschung',fmt(s.science),y.science,'science','#73d8ff','tech')+
 stat('Bevölkerung',pop(o.reduce((n,i)=>n+C[i].pop,0)),null,'people','#a6c8ff','society')+
 stat('Zufriedenheit',s.mood+' %',y.mood,'smile','#6ee3aa','society')+
 '</div><div class="flex options">'+sq('help','help','Spielanleitung')+sq('save','save','Speichern & Laden')+sq('menu','menu','Spielmenü')+'</div>'
 $('nav').innerHTML=['map','log','government','society','economy','infra','market','tech','diplo','army','arsenal','fleet','spy','un'].map((k,j)=>([2,7,9].includes(j)?'<hr>':'')+button(icon(sections[k][1],22)+sections[k][0]+(k==='log'&&s.world.offers.length?'<span class="ping">'+s.world.offers.length+'</span>':''),k,'',sections[k][0])).join('')
 let status=home?'Dein Imperium':w.owned?'Eigenes Gebiet':ruler(id)!==id?'Reich · '+C[ruler(id)].n:w.war?'Im Krieg':w.ally?'Verbündet':w.trade?'Handelspartner':'Ausland'
 let d=deposits(id),switchable=!s.played
 $('#dossier').innerHTML='<div class="hero" style="'+picture(id=='DEU'?0:w.owned?7:w.war?5:1)+'"><span class="tag">'+status+'</span>'+flag(id)+'<div class="grow"><h2 style="'+(c.n.length>16?'font-size:1.26rem':'')+'">'+c.n+'</h2><small>'+c.cap+' · '+c.region+'</small></div></div><div class="detail">'+
 (home?detail('flag','Kontrollierte Länder',o.length+' / '+ids.length)+detail('military','Militärstärke',fmt(power()+kit(s.home).atk))+detail('peace','Bündnisse',allies().length)+detail('factory','Projekte',button(s.tasks.length+' / '+maxActions(),'projects','gold')):
 detail('people','Bevölkerung',pop(c.pop))+detail('peace','Vertrauen',w.owned?'Eigen':w.rel+' / 100')+detail('military','Verteidigung',w.owned?s.w[id].base?'Basis':'–':w.spy||has('scan')?defense(id):'≈ '+Math.round(defense(id)/10)*10)+detail('gem','Vorkommen',d.length?d.map(k=>'<span title="'+resources[k][0]+'" style="display:inline-block;color:'+resources[k][3]+'">'+icon(resources[k][1],15)+'</span>').join(' '):'–'))+
 (home?button(icon(switchable?'switch':'bank',17)+(switchable?'Startland wechseln':'Reich verwalten'),switchable?'start':'government','btn full'):button(icon(w.owned?'shield':'peace',18)+(w.owned?'Stützpunkt verwalten':'Verhandeln & Aktionen'),w.owned?'army':'diplo','btn full'))+'</div>'
 document.documentElement.style.setProperty('--dh',$('#dossier').offsetHeight+'px')
 $('#missions').innerHTML=panelTitle('mission',s.request?'Missionen · Eilauftrag':'Missionen','missions')+(openMissions().map(i=>{
 let [t,k,desc,get,n,r]=missions[i],v=get()
 return button(medal(k,['#e2bc73','#8ee6cd','#95cfff'][i%3])+'<span class="grow">'+t+'<small>'+rewards(r)+'</small></span><span class="'+(v>=n?'good':'sub')+'">'+(v>=n?icon('check',19):v+' / '+n)+'</span>','missions','assignment',desc)
 }).join('')||'<p>Alle Missionen abgeschlossen.</p>')
 $('#reports').innerHTML=panelTitle('news',s.world.offers.length?'Weltlage · Posteingang':'Weltlage','log')+s.log.slice(0,3).map(([t,k,msg])=>'<div class="report">'+icon(k,15)+'<span>'+msg+'</span></div>').join('')
 $('#tools').innerHTML='<div class="panel">'+sq('search','countries','Land suchen')+button(icon('layers',18)+(layer==4?resources[mode][0]:layers[layer])+icon('right',14),'layers','btn')+'</div><div class="panel">'+sq('minus','out','Verkleinern')+sq('focus','focus','Eigenes Land zentrieren')+sq('plus','in','Vergrößern')+'</div>'
 tacticalHud()
 if(commandMode){$('#dossier').scrollTop=dossierScroll;$('nav').scrollTop=navScroll}
 $('#round').innerHTML=clockControls()
}
function selectCountry(id,center=true){
 unitIndex=-1;
 selected=id;if(!s.w[id].owned){target=ruler(id);if(id!==target)s.w[target].objective=id}
 page='';render();if(center)focusOn(id)
}
function show(k){page=k;tab=(k==='army'&&s.w[selected]?.owned&&selected!==s.home)?2:0;queries='';render()}
function render(tick=false){
 callbacks=[]
 if(!tick)$('#toast').hidden=true
 if(s.result){if(page!=='save')page='end'}
 hud();schedule();clockLabel()
 $('#veil').hidden=!page
 $('#tip').hidden=true
 if(!page){$('#dialog').innerHTML='';return}
 let [title,ic,pic]=sections[page],sub='Terra Imperium   /   '+date(s.turn),locked=page==='end'
 if(page=='end'){title=s.result;sub='Kampagne beendet'}
 if(page=='missions')sub='Kampagne   /   '+s.done.length+' von '+missions.length+' abgeschlossen'
 if(['army','diplo','spy'].includes(page)&&target&&C[target])sub=C[s.home].n+'   /   '+C[target].n
 if(page==='missions'&&s.request)pic=requestText(s.request)[2]
 $('#dialog').classList.toggle('wide',['arsenal','log','programs'].includes(page))
 if(page==='programs')sub=s.programs.length+' von 9 umgesetzt   /   '+s.influence+' Einfluss'
 if(page==='arsenal')sub='Streitkräfte   /   '+C[s.home].n
 if(page==='log')sub='Weltlage   /   '+date(s.turn)
 let html=content()
 $('#dialog').innerHTML='<div class="hero" style="'+picture(pic)+'"><div><div class="caps">'+sub+'</div><h1>'+title+'</h1></div>'+(locked?'':button(icon('close'),'close','square close','Schließen'))+'</div><div class="content">'+html+'</div>'
 if($('#filter')){$('#filter').value=queries;$('#filter').oninput=e=>{queries=e.target.value;$('#results').innerHTML=countryRows()};$('#filter').focus()}
}
function changeTab(i){tab=i;render()}
function countryRows(){
 return ids.filter(id=>(C[id].n+' '+C[id].cap+' '+id).toLowerCase().includes(queries.toLowerCase())).map(id=>{
 let c=C[id],w=s.w[id]
 return button(flag(id)+'<div class="grow"><b>'+c.n+'</b><small>'+c.cap+' · '+c.region+'</small></div><small>'+pop(c.pop)+'</small>'+deposits(id).map(k=>'<span style="color:'+resources[k][3]+'" title="'+resources[k][0]+'">'+icon(resources[k][1],16)+'</span>').join('')+icon('right',17),'pick-'+id,'row')
 }).join('')||note('Keine Treffer.')
}
function campaign(){
 return '<p>Vereine alle '+ids.length+' Länder durch Beitritte oder Eroberungen. Kein Zeitlimit. Sinkt die Zufriedenheit auf null, stürzt deine Regierung.</p>'+meter(own().length/ids.length*100)+
 contractUI()+'<h3>Aktive Nebenmissionen</h3>'+openMissions().map(i=>{
 let [t,k,d,get,n,r]=missions[i],v=get()
 return row(k,t,d+' · '+v+' / '+n+meter(v/n*100)+'<span class="gold">'+rewards(r)+'</span>',v>=n?button('Belohnung abholen',()=>{s.done.push(i);gain(r);s.played=true;log('mission',t+' abgeschlossen.');commit('Belohnung erhalten.')} ,'primary'):button('Zum Bereich', ['infra','diplo','tech','society','spy','un','army','diplo','army','economy','tech','diplo','diplo','diplo'][i]))
 }).join('')+'<h3>Abgeschlossen</h3>'+(s.done.map(i=>missions[i][0]).join(' · ')||'Noch keine Aufträge abgeschlossen.')
}
function content(){
 let y=yields()
 switch(page){
 case 'programs':return programView()
 case 'archive':return archiveView()
 case 'projects':return projectList()
 case 'missions':return campaign()
 case 'log':return worldView()
 case 'profile':return profileView()
 case 'help':return '<h3>Dein erster Monat</h3><p>Wähle dein Startland vor dem ersten Auftrag. Baue einen Industriepark und erforsche die Vorfertigung. Öffne dann die Missionen, um Belohnungen abzuholen. Klicke ein Nachbarland an und eröffne Gespräche.</p><h3>Globus und Aktionen</h3><p>Ziehen dreht die Erde, das Mausrad zoomt. Die Lupe findet jedes Land. Gold zeigt dein Reich, Türkis Handel und Bündnisse, Rot Krieg. Ein Spieltag dauert bei einfacher Geschwindigkeit eine Sekunde. Die Zeit läuft auch in den Ministerien weiter. Das Spielmenü und Minimieren halten die Zeit an. Meldungen in der Weltlage unterbrechen das Spiel nicht. Leertaste pausiert, 1 bis 4 wählen das Tempo, P öffnet die parallelen Projekte und F11 wechselt den Vollbildmodus. Esc schließt Fenster. M öffnet die Missionen, F die Forschung, W die Weltlage und A das Arsenal.</p><h3>Einheiten und Fronten</h3><p>B öffnet die Befehlsansicht. Klicke eine Einheit und danach ihr Ziel an oder ziehe das Symbol direkt dorthin. Gold steht für Armeen, Blau für Flotten. Das Mausrad vergrößert die Front. Esc beendet den Befehlsmodus. In neutralen Staaten brauchst du ein Bündnis. Ein Marsch in Feindgebiet kostet 35 Gold und löst beim Eintreffen eine Schlacht aus. Globale Logistik oder Luftüberlegenheit ermöglichen Transporte für weitere 45 Gold. Verlege die zweite Armee zur Verstärkung oder lass sie zum Schutz im eigenen Land. Schicke Einsatzgruppen in Küstennähe.</p><h3>Armeeführung und Staatsziele</h3><p>Mit L blendest du die Versorgung ein. Bahnlinien, Stützpunkte und Geleitflotten halten die Vorräte gefüllt. Unter 60 % sinkt die Kampfkraft. Wähle eine Armee, um ihre Haltung und Versorgung zu ändern. Ruhende Verbände bauen Stellungen. Teile und vereinige Truppen in eigenen Gebieten. Z öffnet die Staatsziele. Sie laufen unabhängig von Bauprojekten.</p><h3>Rivalen und Rüstung</h3><p>Andere Staaten bauen Reiche auf und reagieren auf deine Entscheidungen. Unter Weltlage findest du Angebote, laufende Kriege und den Einfluss deiner Politik. Klicke einen Staat an und öffne sein Profil über die Diplomatie. Auf der politischen Karte haben Gebiete eines Reichs dieselbe Farbe. Die Diplomatiekarte zeigt Verträge des gewählten Reichs und die Militärkarte aktive Fronten.</p><p>Im Arsenal kaufst du Verbände für Angriff oder Schutz. Sie wirken sofort. Ein passender Konter gibt 35 % auf den Beitrag des Verbands. Erreicht ein feindlicher Vorstoß 100 %, fällt ein Gebiet. Rüste auf oder schließe Frieden, bevor die Hauptstadt fällt.</p><h3>Versorgung und Konflikte</h3><p>Nutze die Rohstoffkarte, schließe Lieferverträge oder kaufe am Weltmarkt. Stützpunkte und Schienen erleichtern entfernte Angriffe. Bündnisse und Spione helfen gegen starke Gegner. Bei 60 Spannung drohen Sanktionen. Unter 35 % Zufriedenheit sinken die Steuern. Bei 0 % verlierst du.</p><h3>Spielwelt und Quellen</h3><p>Moderne, vereinfachte Spielwelt. Die Startwerte sind Spielwerte. Karten und Bevölkerungsbasis von Natural Earth, Stand der Bevölkerungsdaten überwiegend 2019. Erdbild von NASA Earth Observatory, Blue Marble / Juli 2004. Flaggen von flag-icons (MIT). Rohstoffe nach ausgewählten Förderländern aus USGS Mineral Commodity Summaries 2025, Our World in Data und BVEG. Keine vollständige Lagerstättenkarte.</p>'+button('Missionen ansehen','missions')
 case 'menu':return ['save','restart','projects','missions','countries','layers','help'].map(k=>button(icon(sections[k][1])+sections[k][0],k,'row full')).join('')+button(icon('sound')+'Klänge '+(sound?'an':'aus'),()=>{sound=!sound;render()},'row full')+button('Zurück zum Globus','close','btn full')
 case 'restart':return note('Eine neue Kampagne ersetzt die automatische Sicherung. Manuelle Spielstände bleiben erhalten.')+button('Neue Kampagne beginnen',()=>{start('DEU');show('start')},'primary')+' '+button('Abbrechen','menu')
 case 'save':return saves()
 case 'countries':case 'start':return (page==='start'?'<h3>Schwierigkeit</h3>'+tabs(['Entspannt','Standard','Anspruchsvoll'],s.difficulty,i=>{s.difficulty=i;render()})+'<p>Ein Klick startet deine Regierung. Bis zum ersten Auftrag kannst du das Land wechseln.</p>':'<p>Auswahl auf dem Globus anzeigen. Die Symbole kennzeichnen heimische Rohstoffe.</p>')+'<input id="filter" placeholder="Land, Hauptstadt oder Kürzel suchen …"><div id="results" class="list">'+countryRows()+'</div>'
 case 'layers':return layers.map((name,i)=>row(['globe','flag','peace','military','gem'][i],name,['Satellitenbild und Grenzen','Gemeinsame Farbe für alle Gebiete eines Reichs','Vertrauen und Verträge der Auswahl · Grün für Bündnisse, Blau für Handel','Verteidigungsstärke und rote Frontlinien','Farbe und Ertrag der Förderländer'][i],button(i===layer?'Aktiv':'Anzeigen',()=>{layer=i;show('')},'btn '+(layer===i?'active':'')))).join('')+'<h3>Rohstoffkarte</h3>'+tabs(goods.map(k=>resources[k][0]),layer==4?goods.indexOf(mode):-1,i=>{layer=4;mode=goods[i];show('')})+(gl?button('Wolken '+(weather?'ausblenden':'einblenden'),()=>{weather=!weather;show('')})+' ':'')+button('Ländernamen '+(labels?'ausblenden':'einblenden'),()=>{labels=!labels;show('')})
 case 'end':return note(s.result==='Sieg'?'Dein Imperium vereint die ganze Erde.':s.result==='Hauptstadt gefallen'?'Dein letztes Gebiet wurde eingenommen.':'Das Volk hat dich abgesetzt. Deine Regierung ist am Ende.')+ribbon(dayName(),own().length+' Länder',s.tally.peace+' Beitritte',s.tally.win+' Eroberungen')+button('Neue Kampagne',()=>{start('DEU');show('start')},'primary')+' '+button('Spielstand laden','save')
 default:return ribbon(cash(s.gold),flex('peace',s.influence,'#c7abff'),flex('science',s.science,'#93d9ff'),button(flex('factory',s.tasks.length+' / '+maxActions()+' Projekte','var(--gold)'),'projects'))+(departments(y)||'')
 }
}
