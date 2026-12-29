let millFocus='steel',millRegion=''
Object.assign(glyphs,{
 bricks:'M2 5h20v14H2zM2 12h20M12 5v7m-5 0v7m10-7v7',
 beam:'M3 9 10 4h11v4l-7 5H3zM3 9h11l7-5M6 13v3l-3 1v3h11l7-5v-3h-3V9m-4 11v-3l-3-1v-3m3 4 7-5',
 chip:'M5 5h14v14H5zM9 9h6v6H9zM8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3M2 8h3m-3 4h3m-3 4h3m14-8h3m-3 4h3m-3 4h3',
 cell:'M8 4h8v17H8zM11 2h2m0 5-3 6h4l-3 5',
 molecule:'M7 17h10M6 14l4-8m4 0 4 8M9 4a3 3 0 1 0 6 0 3 3 0 1 0-6 0M1 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0M17 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 crate:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10m-5-17 9 5v4',
 tools:'M15 3a6 6 0 0 0-6 8l-7 7 4 4 7-7a6 6 0 0 0 8-7l-4 4-5-5 4-4z',
 truck:'M2 6h12v11H9m-5 0H2zm12 4h5l3 4v3h-2m-6 0h2M4 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M16 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 bars:'M3 3v18h18M7 16v-4m5 4V6m5 10V9'
})
// Layered vector panorama, independent of screen DPI.
const millSky=(()=>{
 let repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 let stack=(x,y,w)=>'<g transform="translate('+x+' '+y+')"><path fill="#132c3a" d="M-3 100 0 0h'+w+'l3 100"/><path stroke="#b87750" stroke-width="'+w+'" stroke-dasharray="6 8" d="M'+w/2+' 2v29"/><path stroke="#ffd484" d="M-1 0h'+(w+2)+'"/><path stroke="#f59f67" d="M0 0l-2 86"/></g>'
 let crane=x=>'<g transform="translate('+x+' 0)" fill="none" stroke="#1b3544"><path stroke-width="2" d="M-4 92V35L0 20l5 15v55M-32 40v-4l98 1v3Zm12 0v6h-9v-6"/><path d="M-30 36 0 21l63 16M50 40v19l-2 2m4-20v17M-4 42l9 10-9 10 9 10-9 10M5 42l-9 10 9 10-9 10 9 10"/></g>'
 return '<svg class="millSky" viewBox="0 0 1100 104" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs>'+
 '<linearGradient id="dawn" x2="0" y2="1"><stop stop-color="#183649"/><stop offset=".34" stop-color="#486373"/><stop offset=".72" stop-color="#de8f61"/><stop offset="1" stop-color="#ffce84"/></linearGradient>'+
 '<linearGradient id="fade"><stop stop-color="#0b1c2b"/><stop offset=".3" stop-color="#0b1c2bf8"/><stop offset=".6" stop-color="#10283840"/><stop offset=".84" stop-color="#17223300"/><stop offset="1" stop-color="#0a1c2b80"/></linearGradient></defs>'+
 '<path fill="url(#dawn)" d="M0 0h1100v104H0z"/><circle fill="#ffdb92" cx="817" cy="69" r="36"/>'+
 '<path fill="#ffd8a04a" d="M438 55l148-6 30 2 90-1 57 3zm190-32 88-4 112 4-146 1zm100 25 86-4 54 3 66-2-26 5zm166-18 134-6 72 4v2z"/>'+
 '<path fill="#384957" d="M360 100V75l110-17 34 9 140-16 99 23 62-6 22 3 106-19 41 10 133-27v65Z"/>'+
 repeat(60,i=>'<path fill="#263e4d" d="M'+(380+i*13)+' 101v-'+(24+i*71%21)+'h'+(10+i*7%16)+'v46Z"/>')+
 crane(522)+crane(730)+crane(972)+stack(575,11,8)+stack(601,24,7)+stack(886,4,11)+stack(910,19,8)+
 '<g fill="#132937"><path d="M630 90Q644 61 639 36h39q-5 25 9 54m236 2q9-22 6-45h23q-4 23 5 45"/><path d="M436 104V77l75-23v24l67-21v24h111V64h19v16h27v24zM843 95V58l30-8v13h56v40h-86z"/></g>'+
 '<g fill="none" stroke="#0c202e"><path stroke-width="4" d="M655 103V67h50v27h51l97-25h88v23h71V62h23v42"/><path d="M740 91 850 62h85M707 75h62v28m-74-24h68v23m42-24v26m-3-25v25m-46-17v17m-3-16v16"/></g>'+
 '<path fill="#091c29" d="M0 104V90h490V73h97v19h19V78h65v16h48v-8h29v11h100V81l49-13v15l44-14v19h15v-9h24V61l42-4v18l78-10v39Z"/>'+
 repeat(88,i=>'<path fill="'+(i%4?'#f4af64':'#8de1e0')+'" d="M'+(445+i*7.47)+' '+(i%2?95:89)+'h'+(2+(i*5)%4)+'v2h-4z"/>')+
 '<path fill="url(#fade)" d="M0 0h1100v104H0z"/></svg>'
})()
function openIndustry(i,k){
 visit('industry',i)
 if(k)millFocus=k
 render()
}
function millHeader(){
 return '<div class="millHero">'+millSky+'<div class="stamp">'+icon('factory',29)+'</div><div><div class="caps">'+C[s.home].n+' &nbsp; / &nbsp; '+date(s.turn)+'</div><h1>Industriezentrale</h1></div>'+button(icon('close'),'close','square close','Schließen')+'</div>'+
 '<div class="millNav">'+['Fertigung','Lager & Handel','Ausbau','Bilanz','Standorte'].map((name,i)=>button(icon(['factory','crate','tools','bars','globe'][i],17)+name,()=>changeTab(i),i===tab?'active':'')).join('')+'<span>'+cash(s.gold)+'</span></div>'
}
function factoryMonitor(){
 let {count}=millLoad(),blocked=products.filter(k=>s.factory.lines[k]&&millSupply(k).blocked).length
 return button(icon('factory',20)+'<span><b>Industrie</b><small>'+(blocked?blocked+' mit Engpass':count===millCapacity()?'Voll belegt':(millCapacity()-count)+(millCapacity()-count===1?' Linie frei':' Linien frei'))+'</small></span><strong>'+count+'/'+millCapacity()+'</strong>'+icon('right',14),'industry','monitor'+(blocked?' warning':''),'Fertigung öffnen · I')
}
function industryLink(){
 let {count,power}=millLoad()
 return button(icon('factory')+' Industrie · '+count+'/'+millCapacity()+' Linien · '+power+'/'+gridCapacity()+' Strom '+icon('right',14),'industry','btn full')
}
function millAction(fn,msg){
 return ()=>{if(fn()===false)return toast('Auftrag nicht mehr verfügbar.');s.played=true;commit(msg)}
}
function expediteButton(t){
 let k=millProjects[t.kind],n=Math.min(4,t.due-s.days-1)
 if(!k||n<1)return ''
 let ready=s.factory.stock[k]>=2
 return button(icon(recipes[k].icon,16)+' 2 '+millName(k)+(ready?' · −'+n+' T.':' ↗'),ready?millAction(()=>expedite(t),'Projekt beschleunigt.'):()=>openIndustry(0,k),'btn quick',ready?'Projekt um '+n+' Tage verkürzen':'Zur Fertigung · 2 '+millName(k)+' beschleunigen das Projekt')
}
const productBadge=k=>'<span class="productBadge" style="--metal:'+recipes[k].color+'">'+icon(recipes[k].icon,22)+'</span>'
const millSum=stock=>Object.values(stock).reduce((a,b)=>a+b,0)
const millGauge=(ic,title,val,cap,i)=>button(icon(ic,20)+'<span>'+title+'<strong>'+val+(cap?'<em> / '+cap+'</em>':'')+'</strong></span>'+(cap?meter(100*val/cap):''),()=>changeTab(i),'millGauge')
function industryView(){
 let {count,power}=millLoad(),f=s.factory
 return '<div class="gauges">'+millGauge('factory','Linien belegt',count,millCapacity(),2)+millGauge('bolt','Strombedarf',power,gridCapacity(),2)+millGauge('crate','Lagerbestand',fmt(millSum(f.stock)),0,1)+millGauge('bars','Produziert · Monat',fmt(millSum(f.month.made)),0,3)+'</div>'+
 [productionView,warehouseView,millExpansion,millBalance,siteView][tab]()
}
function productionView(){
 let f=s.factory
 return '<div class="factoryFloor"><section><div class="millColumns"><span>Produkt</span><span>Charge</span><span>Status</span><span>Linien</span></div>'+
 products.map(k=>{
  let r=recipes[k],n=f.lines[k],stop=millSupply(k).blocked,why=lineLimit(k)
  let state=n?stop||millDays(k)+' T. bis +'+r.qty:f.work[k]?'Pausiert':'Inaktiv'
  let assign=d=>millAction(()=>{millFocus=k;return setLines(k,n+d)})
  return '<div class="millRow '+(millFocus===k?'picked':'')+'" data-product="'+k+'">'+
   button(productBadge(k)+'<span><b>'+r.name+'</b><small>'+r.plant+'</small></span><span class="batchSize">+'+r.qty+' &nbsp; '+flex('bolt',r.power)+'</span><span class="flow '+(n?stop?'shortage':'making':'')+'">'+state+meter(f.work[k]*25/r.days)+'</span>',()=>openIndustry(0,k),'productSelect','Details · '+r.name)+
   '<div class="lineControl">'+button(icon('minus',14),assign(-1),'less',r.name+' · Linie entfernen',!n)+'<b>'+n+'</b>'+button(icon('plus',14),assign(1),'more',why||r.name+' · Linie zuweisen',!!why)+'</div></div>'
 }).join('')+'</section><aside>'+plantDetails(millFocus)+'</aside></div>'
}
function inputRow(k,need,reserved){
 let n=millStock(k),raw=!recipes[k],good=n>=need||reserved,price=raw?s.prices[k]*5:0
 return '<div class="material">'+icon(raw?resources[k][1]:recipes[k].icon,16)+'<span>'+need+' '+millName(k)+'</span><b class="'+(good?'':'shortage')+'">'+n+' im Lager</b>'+
 (raw?action('+5',{gold:price},()=>{s.stock[k]+=5;s.factory.month.imports+=price;return 'Rohstoffe eingelagert.'},active('embargo')?'Handelssperre aktiv.':''):button('Fertigen ↗',()=>openIndustry(0,k),'btn'))+'</div>'
}
function plantDetails(k){
 let r=recipes[k],f=s.factory,n=f.lines[k],{blocked}=millSupply(k)
 let inputs=Object.entries(r.inputs),labor=millDays(k),reason=n?blocked:lineLimit(k)
 let cycle=once=>millAction(()=>{f.once[k]=once})
 let pack=name=>(schedules[name]||[]).reduce((a,id)=>a+recipes[id].power,0)
 return '<div class="blueprint"><div class="millTitle">'+productBadge(k)+'<div><small>'+r.plant+(millRate(k)>4?' · +'+(millRate(k)-4)*25+' % Tempo':'')+'</small><b>'+r.name+'</b></div><strong>'+fmt(f.stock[k])+' <small>im Lager</small></strong></div>'+
 '<p>'+r.use+'</p><div class="recipeInfo">'+flex('calendar',labor+' T.'+(n?'':' bei 1 Linie'))+flex('bolt',r.power+' je Linie')+flex('crate','+'+r.qty)+'</div>'+
 '<h4>Einsatz pro Charge '+(f.work[k]?'<em>Material gebucht</em>':'')+'</h4>'+
 (inputs.length?inputs.map(([id,v])=>inputRow(id,v,!!f.work[k])).join(''):'<p>Recycling aus Bauschutt. Kein Rohstoffverbrauch.</p>')+
 '<div class="switchRow">'+button('Eine Charge',cycle(true),f.once[k]?'on':'','Nach der nächsten Charge alle Linien dieses Produkts freigeben')+
 button('Dauerbetrieb',cycle(false),!f.once[k]?'on':'','Fortlaufende Produktion')+'</div>'+
 (reason?button(reason+' · '+(n?'Bedarf prüfen':'Ausbauen')+' ↗',()=>{if(!n)return changeTab(2);let id=millSupply(k).missing;recipes[id]?openIndustry(0,id):show('market')},'millCTA issue'):
 button(icon(n?'pause':'run',16)+(n?'Linien freigeben':'Linie starten'),millAction(()=>setLines(k,n?0:1)),'millCTA'))+'</div>'+
 '<div class="presets"><h4>Produktionsplan laden</h4><div>'+[...Object.keys(schedules),'Stopp'].map(name=>{
  let plan=schedules[name]||[],why=pack(name)>gridCapacity()||plan.length>millCapacity()
  return button(name,millAction(()=>setSchedule(name),name==='Stopp'?'Alle Linien freigegeben.':'Plan „'+name+'“ aktiv.'),'btn',plan.length?(why?'Benötigt '+plan.length+' Linien und '+pack(name)+' Strom · ':'')+plan.map(millName).join(' + '):'Alle Linien freigeben',why)
 }).join('')+'</div><small>Ersetzt die Belegung. Fortschritt bleibt erhalten.</small></div>'+
 button('<span><b>Rohstoffe automatisch kaufen</b><small>Für alle Linien · 250 Geldreserve</small></span><i></i>',millAction(()=>{f.sourcing=!f.sourcing}),'autoSupply '+(f.sourcing?'on':''),'Nur fehlende Rohstoffe zum Börsenpreis kaufen.')
}
function warehouseView(){
 let f=s.factory,orders=millOrders(),embargo=active('embargo')
 return (embargo?note('Handelssperre aktiv. Verkäufe und Importe sind ausgesetzt.'):'')+
 '<div class="storeFloor"><section><div class="millHead"><h3>Fertigwaren</h3>'+button('Rohstoffbörse ↗','market','btn')+'</div>'+
 '<div class="stockHead"><span>Produkt</span><span>Bestand</span><span>Stückpreis</span><span>Verkauf</span><span>Auto</span></div>'+
 products.map(k=>{
  let stock=f.stock[k]
  return '<div class="stockRow">'+button(productBadge(k)+recipes[k].name,()=>openIndustry(0,k),'stockName','Zur Fertigung')+
   '<b>'+fmt(stock)+'</b>'+cash(millPrice(k))+'<div>'+[1,5].map((n,i)=>button(i?'×5':'×1',millAction(()=>millSale(k,n),'Verkauft · +'+fmt(millPrice(k)*n)),'btn',i?'5 verkaufen':'1 verkaufen',embargo||stock<(i?5:1))).join('')+'</div>'+
   button(f.sell[k]?'An':'Aus',millAction(()=>{f.sell[k]=!f.sell[k]}),'btn '+(f.sell[k]?'active':''),'Jeden Tag alles oberhalb von 10 Stück verkaufen')+'</div>'
 }).join('')+'<p>Automatischer Verkauf behält je Produkt 10 Stück im Lager. Jede Hafenstufe erhöht die Preise um 4 % bis maximal 20 %, die Börsentechnologie um weitere 10 %.</p></section>'+
 '<aside><div class="blueprint"><h3>Lieferaufträge</h3><p>Handelspartner zahlen 50 % Aufschlag. Jede Lieferung bringt 4 Vertrauen. Neue Aufträge zum Monatswechsel.</p>'+
 (orders.map(o=>'<div class="customer">'+flag(o.id)+'<span><b>'+C[o.id].n+'</b><small>'+o.qty+' '+millName(o.k)+'</small></span>'+
 (f.stock[o.k]>=o.qty?button('+'+o.value,millAction(()=>millDeliver(o.id),'Lieferung abgeschlossen.'),'btn active','Auftrag bedienen',embargo):button('Fertigen ↗',()=>openIndustry(0,o.k),'btn'))+'</div>').join('')||note(partners().length?'Alle verfügbaren Aufträge erfüllt.':'Schließe ein Handelsabkommen in der Diplomatie.'))+
 button('Diplomatie','diplo','btn full')+'</div><div class="blueprint"><h3>Inland versorgen</h3>'+
 [['chips','+15 Forschung'],['wares','+4 Zufriedenheit']].map(([k,desc])=>'<div class="customer">'+productBadge(k)+'<span><b>'+desc+'</b><small>2 '+millName(k)+'</small></span>'+button('Zuteilen',millAction(()=>allocateGoods(k),desc),'btn','',f.stock[k]<2||(k==='wares'&&s.mood>=100))+'</div>').join('')+'</div></aside></div>'
}
function millExpansion(){
 let f=s.factory,tasks=s.tasks.filter(t=>millProjects[t.kind]&&t.due>s.days+1)
 return '<div class="expansion"><section><h3>Industriestandort</h3>'+['industry','energy','market'].map(build).join('')+
 '<h3>Projekt beschleunigen</h3>'+(tasks.map(t=>row('calendar',t.name,'Noch '+(t.due-s.days)+' Tage',expediteButton(t))).join('')||note('Starte ein Bauprojekt, ein Schiff oder einen Rüstungsauftrag. Passende Waren verkürzen die Restzeit um bis zu vier Tage.'))+
 '<div class="tabs">'+button('Bau','infra')+button('Flotten','fleet')+button('Arsenal','arsenal')+button('Projekte','projects')+'</div></section>'+
 '<section><h3>Werkserweiterungen</h3>'+Object.entries(millUpgrades).map(([k,[name,desc,base]])=>{
  let n=f.upgrades[k],cost=base*(n+1)
  return row(recipes[k].icon,name+' · '+n+'/4',desc+(n<4?'<br>'+f.stock[k]+' / '+cost+' '+millName(k):''),n>=4?'Maximum':f.stock[k]<cost?button('Fertigen ↗',()=>openIndustry(0,k),'btn'):button('Ausbauen',millAction(()=>upgradeMill(k),name+' ausgebaut.'),'btn active'),recipes[k].color)
 }).join('')+'<h3>Technologie</h3>'+row('science','Robotik','+25 % Fertigungstempo',has('automation')?'<span class="good">Aktiv</span>':button('Forschen','tech'))+
 button('Rohstoffförderung ↗',()=>{show('market');changeTab(1)},'btn full')+'</section></div>'
}
function millBalance(){
 let f=s.factory,months=[f.month,...f.history],max=Math.max(1,...months.map(m=>millSum(m.made)))
 return '<div class="millHead"><h3>Produktionsverlauf</h3><span>Stück pro Monat · bis zu 12 Monate</span></div><div class="trend">'+
 months.slice().reverse().map(m=>'<div><strong>'+fmt(millSum(m.made))+'</strong><span style="height:'+Math.max(1,100*millSum(m.made)/max)+'px"></span><small>'+date(m.turn).substring(0,3)+'</small></div>').join('')+
 '</div><div class="ledger"><b>Zeitraum</b><b>Produziert</b><b>Verkauft</b><b>Aufträge</b><b>Verkaufserlös</b><b>Zukäufe</b><b>Saldo</b>'+
 months.map(m=>'<span>'+date(m.turn)+'</span><span>'+millSum(m.made)+'</span><span>'+m.sold+'</span><span>'+m.orders+'</span><span>'+fmt(m.revenue)+'</span><span>'+fmt(m.imports)+'</span><strong class="'+(m.revenue>=m.imports?'good':'shortage')+'">'+signed(m.revenue-m.imports)+'</strong>').join('')+'</div>'+
 note('Der Saldo erfasst Zahlungen in der Industriezentrale. Eigene Rohstoffe, Einkäufe auf der Rohstoffbörse und Baukosten sind nicht eingerechnet.')
}
function siteView(){
 let f=s.factory,lands=own(),id=lands.includes(millRegion)?millRegion:s.home
 let current=f.sites[id],job=s.tasks.find(t=>t.kind==='district'&&t.key===id)
 return '<div class="factoryFloor districts"><section class="blueprint"><div class="siteHead">'+flag(id)+countriesSelect('district',id,lands)+button(icon('globe',16)+' Karte',()=>{layer=5;selectCountry(id)},'btn')+'</div>'+
 '<p>Vorkommen in '+C[id].n+' · '+(deposits(id).map(millName).join(', ')||'Keine Förderung')+'</p>'+
 Object.entries(districtTypes).map(([d,r])=>{
  let bonus=districtYield(id,d),raw=r.local.map(millName).join(' / ')
  let call=job?.extra===d?button('Noch '+(job.due-s.days)+' Tage','projects'):current===d?'<span class="good">Aktiv</span>':
   taskButton(current?'Umbau':'Bauen',{gold:current?180:260},'district',id,r.name+' · '+C[id].n,current?12:18,job?'Hier läuft schon ein Projekt.':'',d)
  return row(r.icon,r.name+' <span class="'+(bonus===2?'gold':'good')+'">+'+bonus*25+' %</span>',r.outputs.map(millName).join(' und ')+'<br>'+(bonus===2?'Standortvorteil · ':'Vorteil bei ')+raw,call,bonus===2?'var(--gold)':'var(--teal)')
 }).join('')+'<p>Ein Schwerpunkt pro Gebiet. Beim Umbau bleibt der alte Standort bis zum Abschluss aktiv.</p></section>'+
 '<aside><div class="blueprint"><h3>Tempo im Reich</h3><p>Jeder Standort gibt seinen zwei Branchen +25 %. Ein lokales Vorkommen verdoppelt diesen Bonus. Pro Branche zählen bis zu +50 % aus Standorten.</p>'+
 Object.entries(districtTypes).map(([d,r])=>'<div class="customer">'+icon(r.icon,18)+'<span>'+r.name+'</span><b>+'+districtBonus(r.outputs[0])*25+' %</b></div>').join('')+
 '<div class="customer">'+icon('science',18)+'<span>Robotik für alle Branchen</span><b>+'+(has('automation')?25:0)+' %</b></div></div>'+
 '<div class="blueprint"><h3>Industriekarte</h3><p>Gold markiert dein Reich. Je heller das Türkis, desto höher die Industriestufe der anderen Staaten. Wähle ein eigenes Gebiet auf der Karte, um es zu entwickeln.</p>'+
 button(icon('globe',17)+' Industrie auf dem Globus',()=>{layer=5;selectCountry(id)},'btn full')+'</div></aside></div>'
}

