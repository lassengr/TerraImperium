const agendas=[
 {title:'Aufbau',art:2,color:'#eec67e',items:[
  ['works','Industrieoffensive','factory',30,20,'Ein zusätzlicher Platz für parallele Projekte.'],
  ['railway','Transportring','rail',45,30,'+500 km Reichweite für Bahnversorgung. +15 % Marschtempo.'],
  ['energy','Verbundwirtschaft','bolt',75,45,'+15 % Steuern und +1 Zufriedenheit pro Monat.']
 ]},
 {title:'Zusammenarbeit',art:4,color:'#76d9cb',items:[
  ['envoys','Auswärtiger Dienst','peace',30,20,'+4 Einfluss pro Monat. Diplomatische Angebote bleiben länger gültig.'],
  ['academy','Forschungsverbund','science',50,30,'+8 Forschung pro Monat und weitere 4 je Bündnis.'],
  ['customs','Zollunion','market',70,45,'+18 Gold pro Handelspartner im Monat. Embargos bleiben wirksam.']
 ]},
 {title:'Sicherheit',art:5,color:'#96c8ff',items:[
  ['corps','Logistikkorps','rail',30,20,'Alle Armeen verbrauchen täglich eine Einheit Nachschub weniger.'],
  ['training','Offiziersschule','military',45,30,'Doppelte Gefechtserfahrung. Rekrutierung und Schiffbau sind 20 % schneller.'],
  ['bastion','Schutz der Heimat','shield',75,45,'Stützpunkte geben zusätzlich 12 Schutz vor Gegenangriffen. +10 % Heimatschutz.']
 ]}
]
const enacted=k=>s.programs.includes(k)
const programById=k=>agendas.flatMap(t=>t.items).find(row=>row[0]===k)
function startProgram(k){
 let track=agendas.find(b=>b.items.some(x=>x[0]===k))
 if(!track||s.focus||enacted(k))return false
 let j=track.items.findIndex(r=>r[0]===k)
 if(j&&!enacted(track.items[j-1][0]))return false
 let [id,name,icon,duration,cost]=track.items[j]
 if(s.influence<cost)return false
 s.influence-=cost;s.focus={id,begin:s.days,due:s.days+duration};s.played=true
 log(icon,name+' beschlossen · '+duration+' Tage.')
 return true
}
function programDay(){
 if(!s.focus||s.focus.due>s.days)return
 let [id,name,icon]=programById(s.focus.id)
 s.programs.push(id);s.focus=null;log(icon,name+' umgesetzt.')
}
function programLabel(){
 if(!s.focus)return s.programs.length===9?'Alle Ziele erreicht':'Staatsziel wählen'
 return programById(s.focus.id)[1]
}
function programView(){
 let f=s.focus
 let top=f?'<div class="focusProgress"><div class="between"><b>'+programLabel()+'</b><span>Noch '+(f.due-s.days)+' Tage</span></div>'+meter(100*(s.days-f.begin)/(f.due-f.begin))+'</div>':
 note('Wähle ein Staatsziel. Jeder Zweig wird von oben nach unten freigeschaltet. Es läuft immer ein Programm gleichzeitig, unabhängig von deinen Bauprojekten. Erreichte Vorteile bleiben bestehen.')
 return top+'<div class="agendas">'+agendas.map(b=>'<section style="--program:'+b.color+'"><div class="agendaBanner" style="'+picture(b.art)+'"><h2>'+b.title+'</h2></div>'+b.items.map(([id,n,ic,d,c,info],j)=>{
  let done=enacted(id),running=f?.id===id,locked=j&&!enacted(b.items[j-1][0])
  let caption=done?'Umgesetzt':running?'Noch '+(f.due-s.days)+' Tage':locked?'Vorstufe fehlt':c+' Einfluss · '+d+' Tage'
  let tip=f&&!running?'Ein Staatsziel läuft bereits.':s.influence<c?'Zu wenig Einfluss.':'Staatsziel beginnen'
  return '<article class="'+(done?'done':running?'underway':locked?'locked':'')+'"><div class="flex">'+icon(done?'check':ic,19)+'<b>'+n+'</b></div><small>'+info+'</small>'+button(caption,()=>{if(startProgram(id))commit(n+' begonnen.')},'btn full',done||locked?'':tip,!!f||locked||done||s.influence<c)+'</article>'
 }).join('')+'</section>').join('')+'</div>'
}
function archiveView(){
 return note('Die jüngsten 40 abgeschlossenen Land- und Seegefechte deiner Streitkräfte.')+(s.records.map(f=>row(f.navy?'ship':'military',f.outcome+' · '+C[f.goal].n,f.date+' · '+f.days+' Tage · '+(f.navy?'Schiffsverluste ':'Truppenverluste ')+f.loss+' · Gegner '+f.kills,button('Karte',()=>focusWorld(f.goal,3)))).join('')||'<p>Noch keine abgeschlossenen Gefechte.</p>')
}
