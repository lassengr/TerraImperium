function incomingOffer(i){
 let offer=s.world.offers.find(o=>o.id===i)
 if(!offer)return ''
 let terms=offer.type==='trade'?'Handelsabkommen':'Verteidigungsbündnis'
 return '<div class="row diplomatic">'+flag(i)+'<div class="grow"><b>'+C[i].n+' · '+terms+'</b><small>Gültig bis '+date(offer.until)+' · +6 Vertrauen bei Annahme</small></div>'+
 button('Annehmen',()=>{s.played=true;commit(negotiate(i,true))},'primary')+button('Ablehnen',()=>{s.played=true;commit(negotiate(i,false))},'btn','−4 Vertrauen')+'</div>'
}
function examine(i){
 target=ruler(i)
 if(target===s.home){selectCountry(i);return}
 show('profile')
}
const profileLink=i=>button(flag(i)+C[i].n,()=>examine(i),'countryLink')
function profileView(){
 const i=target,w=s.w[i],lands=territoryOf(i),known=w.spy||has('scan')||airIntel(i),stock=kit(i)
 const namesOf=k=>ties(i,k).map(profileLink).join('')||'<small>Keine</small>'
 return '<div class="row">'+flag(i)+'<div class="grow"><b>'+C[i].n+' · '+styles[w.style]+'</b><small>'+C[i].cap+' · '+lands.length+' Gebiete · '+w.rel+' Vertrauen</small></div>'+button('Diplomatie','diplo')+button('Auf Karte','pick-'+i)+'</div>'+
 incomingOffer(i)+ribbon('Industrie '+w.industry.toLocaleString('de-DE'),'Forschung '+w.research,'Handelsertrag +'+w.turnover,'Importe '+w.imports,'Exporte '+w.exports)+
 note((w.last||'Keine direkte Reaktion bisher.')+(w.alert?' · Bereitet Beistand im Krieg vor.':'')+(w.peaceUntil>s.turn?' · Waffenruhe bis '+date(w.peaceUntil):''))+
 row('spy','Nachrichtendienst',known?'Kasse '+fmt(w.money)+' · Letzter Auftrag · '+w.plan+'<br>Angriff '+incoming(i)+' · Verteidigung '+defense(i)+' · Davon Bündnishilfe vor Modifikatoren +'+support(i,s.home)+'<br>'+loadoutSummary(i):
 'Verteidigung ≈ '+Math.round(defense(i)/10)*10+' · Aufklärung enthüllt Waffen, Haushalt und Vorhaben.',button('Aufklärung','spy'))+
 '<h3>Gebiete</h3><div class="flex wrap">'+lands.map(j=>button(flag(j)+C[j].n,'pick-'+j,'countryLink')).join('')+'</div>'+
 ['war','ally','trade'].map((k,j)=>'<h3>'+['Im Krieg mit','Verbündete','Handelspartner'][j]+'</h3><div class="flex wrap">'+(w[k]?profileLink(s.home):'')+(w[k]&&!ties(i,k).length?'':namesOf(k))+'</div>').join('')+
 '<div class="tabs">'+button('Weltlage','log')+button('Kriegsführung',()=>{show('army');changeTab(1)})+'</div>'
}
function focusWorld(id,view){
 commandMode=false;layer=view;zoom=view===3?6:1.6;selectCountry(id)
}
function worldView(){
 const links=relations(),trade=links.filter(e=>e.trade),pacts=links.filter(e=>e.ally),conflicts=links.filter(e=>e.war)
 const empires=empireIndex(),list=Object.keys(empires)
 const stats=[['globe',list.length+1,'Reiche'],['military',conflicts.length+wars().length,'Kriege'],['peace',pacts.length+allies().length,'Bündnisse'],['market',trade.length+partners().length,'Handelsrouten']]
 let top='<div class="worldStats">'+stats.map(([ic,n,t],j)=>button(icon(ic,24)+'<div><strong>'+n+'</strong><small>'+t+'</small></div>',()=>changeTab(j+1),tab===j+1?'lit':'')).join('')+'</div>'+
 tabs(['Berichte','Rangliste','Kriege','Bündnisse','Handel','Reaktionen'],tab,changeTab)
 if(tab===0){
  let highlights=s.world.history.filter(h=>h.turn===s.turn&&(h.kind==='pact'||h.kind==='trade'))
  return top+s.world.offers.map(o=>incomingOffer(o.id)).join('')+
  '<div class="between"><h3>Chronik</h3>'+button(icon('globe',17)+' Politische Karte',()=>focusWorld(s.home,1))+'</div>'+
  (highlights.length?'<p>'+highlights.filter(h=>h.kind==='trade').length+' neue Handelsrouten und '+highlights.filter(h=>h.kind==='pact').length+' neue Bündnisse zwischen anderen Staaten in diesem Monat.</p>':'')+
  s.log.map(([t,k,msg])=>row(k,msg,date(t))).join('')
 }
 if(tab===1){
  let ranking=[...list,s.home].map(i=>{
   let home=i===s.home
   return {id:i,size:home?own().length:empires[i].lands.length,army:home?garrison():defense(i)}
  }).sort((a,b)=>b.size-a.size||b.army-a.army)
  return top+note('Sortiert nach Gebieten, bei Gleichstand nach Verteidigung. Dein Rang · '+(ranking.findIndex(x=>x.id===s.home)+1)+' von '+ranking.length)+
   ranking.map(({id,size,army},j)=>'<div class="row"><span class="rank">'+(j+1)+'</span>'+flag(id)+'<div class="grow"><b class="'+(id===s.home?'gold':'')+'">'+C[id].n+'</b><small>'+(id===s.home?'Dein Reich':styles[s.w[id].style])+' · '+size+' Gebiete · Schutz '+(id===s.home||has('scan')||s.w[id].spy?army:'≈ '+Math.round(army/10)*10)+'</small></div>'+(id===s.home?'':button('Profil',()=>examine(id)))+button('Karte',()=>focusWorld(id,1))+'</div>').join('')
 }
 if(tab===2){
  let mine=wars().map(i=>row('military',C[i].n+' gegen dein Reich','Vormarsch auf '+C[borderlands(i,s.home)[0]].n+' · '+defensiveProgress(i)+' %'+meter(defensiveProgress(i)),button('Reagieren',()=>{target=i;show('army');changeTab(1)}))).join('')
  let fronts=conflicts.map(({war:f})=>'<div class="row"><div class="grow"><div class="flex wrap">'+profileLink(f.from)+icon('military',17)+profileLink(f.to)+'</div><small>Ziel '+C[f.goal].n+' · '+f.age+' Tage · '+(f.score<0?'Verteidigung im Vorteil':'Vormarsch '+Math.round(f.score*100/3)+' %')+'</small>'+meter(f.score*100/3)+'</div>'+button('Front zeigen',()=>focusWorld(f.goal,3))+'</div>').join('')
  return top+mine+(fronts||note('Zurzeit gibt es keine Kriege zwischen anderen Staaten.'))+'<h3>Letzte Gebietswechsel</h3>'+
   (s.world.history.filter(h=>h.kind==='conquest'||h.ic==='flag').slice(0,12).map(h=>row(h.ic,h.msg,date(h.turn),button('Karte',()=>focusWorld(h.id,1)))).join('')||'<small>Noch keine Eroberungen.</small>')
 }
 if(tab===3||tab===4){
  const isPact=tab===3,edges=isPact?pacts:trade,ours=isPact?allies():partners()
  return top+note(isPact?'Bündnispartner unterstützen die Verteidigung und können in einen Krieg gegen dich eingreifen.':'Handelswert zwischen anderen Reichen zuletzt · '+fmt(s.world.volume)+'. Unterschiedliche Rohstoffe steigern den Ertrag beider Seiten.')+
   (ours.length?'<h3>Deine Partner</h3><div class="flex wrap">'+ours.map(profileLink).join('')+'</div>':'')+
   '<h3>Internationale Verträge</h3>'+ (edges.sort((a,b)=>(b.value||0)-(a.value||0)).map(e=>'<div class="row"><div class="grow"><div class="flex wrap">'+profileLink(e.a)+icon(isPact?'shield':'switch',17)+profileLink(e.b)+'</div>'+
   (isPact?'':'<small>'+(e.flow?.map(k=>resources[k][0]).join(' · ')||'Warenhandel')+' · +'+(e.value||0)+' je Staat</small>')+'</div>'+button('Karte',()=>focusWorld(e.a,2))+'</div>').join('')||'<p>Die ersten Verhandlungen laufen.</p>')
 }
 return top+s.world.offers.map(o=>incomingOffer(o.id)).join('')+
  (s.world.history.filter(h=>h.kind==='reaction'||h.kind==='player').map(h=>row(h.ic,h.msg,date(h.turn),button('Zeigen',()=>examine(h.id)))).join('')||note('Hier siehst du die Reaktionen auf deine Entscheidungen.'))
}
