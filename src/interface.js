const consoleLogo='<svg viewBox="0 0 52 52" width="48" height="48" fill="none" aria-hidden="true"><circle cx="26" cy="26" r="20" stroke="#77e2e4" stroke-width="1.5" stroke-dasharray="85 7 28 6"/><path d="M6 38 26 6l20 32-20-10Z" fill="#6ef4ed"/><path d="M26 6v22L6 38Z" fill="#32959f"/><path d="m13 38 13-6 13 6-13 6Z" fill="#f3bc75"/><path d="M1 26h6m38 0h6M26 1v6m0 38v6" stroke="#fff" stroke-width="1.7"/></svg>'
const shortcuts=['map','log','government','society','economy','industry','infra','market','tech','diplo','army','arsenal','fleet','navy','airforce','spy','un']
function drawNavigation(){
 let html=shortcuts.map((k,j)=>{
  let [text,g]=sections[k],badge=k==='log'?s.world.offers.length:k==='army'?wars().length:k==='fleet'?s.taskForces.filter(t=>t.op).length:0
  return ([2,4,9,10,15].includes(j)?'<hr>':'')+button(icon(g,21)+'<span class="dockText">'+({spy:'Spionage',infra:'Infrastruktur'}[k]||text)+'</span>'+(badge?'<i>'+badge+'</i>':''),k,'dockItem'+(k===(page||'map')?' current':k==='industry'?' industryShortcut':''),({industry:'Industrie · I',airforce:'Luftwaffe · V',fleet:'Alle Verbände · N / Kampfverbände · K',navy:'Marine & Werft'})[k]||text)
 }).join('')
 let dock=$('nav')
 if(dock.innerHTML!==html)dock.innerHTML=html
}
function countryCard(){
 let id=selected,c=C[id],w=s.w[ruler(id)],home=id===s.home
 let state=home?'Heimat':w.owned?'Eigenes Gebiet':w.war?'Im Krieg':w.ally?'Verbündet':w.trade?'Handelspartner':'Neutral'
 let stats=home?[
 ['flag','Territorien',own().length+' <i>/ '+ids.length+'</i>','countries'],
 ['military','Stärke',fmt(power()+kit(s.home).atk),'army'],
 ['peace','Bündnisse',allies().length,'diplo'],
 ['factory','Projekte',s.tasks.length+' <i>/ '+maxActions()+'</i>','projects']
 ]:[
 ['people','Einwohner',pop(c.pop),'countries'],
 ['peace','Vertrauen',w.owned?'Eigen':w.rel+' <i>/ 100</i>',w.owned?'government':'diplo'],
 ['shield','Verteidigung',w.owned?s.w[id].base?'Basis':'–':w.spy||has('scan')||airIntel(ruler(id))?defense(id):'≈ '+Math.round(defense(id)/10)*10,'army'],
 ['gem','Vorkommen',deposits(id).map(k=>'<span style="color:'+resources[k][3]+'">'+icon(resources[k][1],16)+'</span>').join('')||'–','market']
 ]
 let cmd=home?s.played?'government':'start':w.owned?'army':'diplo'
 let headline=home?s.played?'Reich verwalten':'Startland wechseln':w.owned?'Stützpunkt verwalten':'Diplomatie öffnen'
 if(layer===5){
  stats[home?1:2]=['factory','Industriestufe',industrialLevel(id),w.owned?'districts':'profile']
  if(w.owned){cmd='districts';headline=districtTypes[s.factory.sites[id]]?.name||'Standort entwickeln'}
 }
 return '<div class="countryArt" style="'+picture(id==='DEU'?0:w.owned?7:w.war?5:1)+'"><div class="countryMeta"><span><i></i>'+state+'</span><b>'+id+'</b></div><div class="countryTitle">'+flag(id)+'<div><h2>'+c.n+'</h2><small>'+c.cap+' · '+c.region+'</small></div></div></div>'+
 '<div class="countryStats">'+stats.map(([g,name,v,k])=>button(icon(g,18)+'<span><small>'+name+'</small><strong>'+v+'</strong></span>',k,'metric',name)).join('')+'</div><div class="countryActions">'+
 button(icon(cmd==='districts'?'factory':sections[cmd][1],16)+headline+icon('right',14),cmd,'btn full')+
 (!w.owned?button(icon('military',18),'conflict','btn','Kriegsführung'):'')+'</div>'
}
function missionCards(){
 let rows=openMissions().map(i=>{
  let [title,g,desc,get,n,reward]=missions[i],v=get()
  return button('<span class="objective">'+icon(g,17)+'</span><span class="grow"><b>'+title+'</b><small>'+rewards(reward)+'</small></span><span class="'+(v>=n?'good':'sub')+'">'+(v>=n?icon('check',19):v+' / '+n)+'</span><i style="width:'+clamp(100*v/n)+'%"></i>','missions','assignment',desc)
 }).join('')
 return panelTitle('mission',s.request?'Eilauftrag verfügbar':'Missionen','missions')+(rows||'<p>Alle Missionen abgeschlossen.</p>')
}
function topBar(y){
 return button(consoleLogo+'<div>TERRA<span>IMPERIUM</span></div>','menu','brand','Spielmenü')+
 '<div class="stats">'+stat('Staatskasse',fmt(s.gold),y.gold,'coins','#ffcc7b','treasury')+
 stat('Einfluss',fmt(s.influence),y.influence,'peace','#c3a9ff','diplo')+
 stat('Forschung',fmt(s.science),y.science,'science','#65ddfd','tech')+
 stat('Bevölkerung',pop(own().reduce((n,i)=>n+C[i].pop,0)),null,'people','#a4bded','society')+
 stat('Zufriedenheit',s.mood+' %',y.mood,'smile','#68e8bb','society')+'</div>'+
 '<div class="flex options">'+sq('search','quick','Schnellzugriff · Strg + K')+sq('help','help','Spielanleitung · H')+sq('save','save','Speichern & Laden')+sq('menu','menu','Spielmenü')+'</div>'
}
function renderDashboard(){
 let box=$('#dossier'),dock=$('nav'),scroll=box.scrollTop,ns=dock.scrollTop
 $('header').innerHTML=topBar(yields())
 if(!commandMode||page){
  drawNavigation()
  box.innerHTML=countryCard()
  $('#missions').innerHTML=activeForceCards()+missionCards()
 }
 $('#reports').innerHTML=(commandMode?'':factoryMonitor())+panelTitle('radio',s.world.offers.length?'Weltlage · '+s.world.offers.length+' neu':'Weltlage','log')+s.log.slice(0,3).map(([t,k,msg])=>'<div class="report" title="'+msg.replaceAll('"','&quot;')+'">'+icon(k,14)+'<span>'+msg+'</span></div>').join('')
 $('#tools').innerHTML='<div class="panel">'+sq('search','countries','Land suchen')+button(icon('layers',18)+'<span>'+(layer===4?resources[mode][0]:layers[layer])+'</span>','layers','btn','Kartenmodus')+'</div><div class="panel">'+sq('minus','out','Verkleinern')+sq('focus','focus','Eigenes Land zentrieren')+sq('plus','in','Vergrößern')+'</div>'
 tacticalHud()
 if(commandMode&&!page){box.scrollTop=scroll;dock.scrollTop=ns}
 $('#round').innerHTML=clockControls()
}
function mapReadout(){
 let latitude=Math.abs(lat).toFixed(1)+'° '+(lat<0?'S':'N'),l=((lon+180)%360+360)%360-180
 let longitude=Math.abs(l).toFixed(1)+'° '+(l<0?'W':'O')
 $('#mapInfo').innerHTML='<span>'+latitude+' &nbsp; '+longitude+'</span><b>'+zoom.toFixed(1)+'×</b>'
}
function chartGrid(){
 if(coarse||zoom>10)return
 let lines=new Path2D()
 function add(f,n){
  let visible=false
  for(let i=0;i<=n;i++){
   let [x,y,z]=f(i)
   if(z>0){if(visible)lines.lineTo(x,y);else lines.moveTo(x,y)}
   visible=z>0
  }
 }
 let step=zoom<2?15:5
 for(let a=-180;a<180;a+=step)add(i=>project(a,i*2-90),90)
 for(let b=-90+step;b<90;b+=step)add(i=>project(i*2-180,b),180)
 ctx.strokeStyle=commandMode?'#bfdce426':'#bbebff18';ctx.lineWidth=.68;ctx.stroke(lines)
}
function orbitalRing(){
 if(zoom>1.21||coarse)return
 ctx.save();ctx.translate(X,Y)
 ctx.strokeStyle='#7adbeb36';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,R+13,0,Math.PI*2);ctx.stroke()
 for(let j=0;j<180;j++){
  ctx.rotate(Math.PI/90);ctx.beginPath();ctx.moveTo(0,-R-12);ctx.lineTo(0,-R-(j%15===0?22:j%5===0?18:15));ctx.strokeStyle=j%15===0?'#99ecefc9':'#7adbeb52';ctx.stroke()
 }
 ctx.restore()
}
