// Rates feed the existing daily accrual. Cash history uses posted gold so that
// fractional carry, changing policies and payment defaults reconcile exactly.
const budgetPrograms={
 science:{name:'Forschungsstipendien',icon:'science',price:24,benefit:8,unit:'Forschung'},
 influence:{name:'Auslandsvertretungen',icon:'peace',price:22,benefit:4,unit:'Einfluss'}
}
const bondTerms={payout:360,payment:42,months:10}
function ledgerPeriod(g){
 return {turn:g.turn,day:g.day||1,opening:g.gold,posted:0,regularIncome:0,regularCosts:0}
}
function initTreasury(g){
 g.treasury??={science:0,influence:0,bond:null,current:ledgerPeriod(g),history:[]}
}
function bondPayment(){
 let bond=s.treasury.bond
 return bond&&s.turn>=bond.start?bondTerms.payment:0
}
function programBudget(){
 return Object.entries(budgetPrograms).reduce((sum,[key,p])=>sum+p.price*s.treasury[key],0)
}
function budgetYields(y){
 for(let [key,p] of Object.entries(budgetPrograms))y[key]+=s.treasury[key]*p.benefit
 y.upkeep+=programBudget()+bondPayment()
 y.gold=y.income+y.trade-y.upkeep
 return y
}
function treasuryDay(y,days,posted){
 let m=s.treasury.current
 m.posted+=posted
 m.regularIncome+=(y.income+y.trade)/days
 m.regularCosts+=y.upkeep/days
}
function treasuryBalance(){
 let m=s.treasury.current
 return {...m,closing:s.gold,extra:s.gold-m.opening-m.posted}
}
function treasuryMonth(){
 let b=s.treasury
 b.history.unshift(treasuryBalance())
 b.history.length=Math.min(11,b.history.length)
 b.current={...ledgerPeriod(s),turn:s.turn+1,day:1}
 if(bondPayment()&&--b.bond.left===0){
  b.bond=null
  log('bank','Staatsanleihe vollständig zurückgezahlt.')
 }
}
function setBudget(key,level){
 if(!Object.hasOwn(budgetPrograms,key)||!Number.isInteger(level)||level<0||level>3)return false
 s.treasury[key]=level;s.played=true
 return true
}
function issueBond(){
 if(s.treasury.bond)return false
 s.treasury.bond={start:s.turn+1,left:bondTerms.months}
 s.gold+=bondTerms.payout;s.played=true
 log('bank','Staatsanleihe ausgegeben · +'+bondTerms.payout+' in der Staatskasse.')
 return true
}
// Book reconciliation rounds the tax multiplier only in yields(). The residual
// captures all percentage modifiers exactly, including nested rounding.
function treasuryLines(y){
 let L=s.levels,base=75+own().reduce((n,id)=>n+8+Math.round(strength(id)*.42),0)
 let built=L.industry*36+L.market*16+L.energy*20+L.rail*10,energy=has('fusion')?150:0
 let customs=active('embargo')||!enacted('customs')?0:partners().length*18
 let escorts=active('embargo')?0:fleetBonus(1)*(has('convoy')?2:1)
 let income=[
  ['flag','Grundbetrag & Gebiete',base,'government'],
  ['factory','Industrie & Infrastruktur',built,'infra'],
  ['bolt','Kernfusion',energy,'tech'],
  ['bank','Steuersatz & weitere Effekte',y.income-base-built-energy,'economy'],
  ['market',active('embargo')?'Handel gesperrt':'Handelsverträge',y.trade-escorts-customs,'diplo'],
  ['crown','Zollunion',customs,'programs'],
  ['ship','Handelsgeleit',escorts,'fleet']
 ]
 let costs=[
  ['military','Truppen',Math.floor(s.force/6)-(has('eff')?Math.floor(s.force/24):0),'army'],
  ['tank','Ausrüstung & Flugzeuge',kit(s.home).upkeep,'arsenal'],
  ['ship','Flotten',s.fleets.reduce((n,f)=>n+Math.floor(fleetStrength(f)/5),0),'fleet'],
  ['shield','Stützpunkte',bases().length*10,'army'],
  ['front','Kriege',wars().length*22,'army'],
  ['bank','Gesetze',s.law?40:0,'government'],
  ['science','Förderprogramme',programBudget(),()=>changeTab(1)],
  ['coins','Schuldendienst',bondPayment(),()=>changeTab(1)]
 ]
 return {income,costs}
}
function treasurySummary(y){
 return '<div class="fundStats">'+[
  ['coins','Staatskasse',fmt(s.gold),'var(--gold)'],
  ['market','Einnahmen',fmt(y.income+y.trade),'var(--green)'],
  ['bank','Ausgaben',fmt(y.upkeep),'var(--red)'],
  ['bars','Monatssaldo',signed(y.gold),y.gold>=0?'var(--teal)':'var(--red)']
 ].map(([ic,name,v,c])=>'<div style="--fund:'+c+'">'+icon(ic,19)+'<span>'+name+'<b>'+v+'</b></span></div>').join('')+'</div>'
}
function treasuryOverview(y){
 let rows=treasuryLines(y),scale=Math.max(y.income+y.trade,y.upkeep,1)
 function side(label,entries,total,color){
  return '<section class="fundBox" style="--fund:'+color+'"><div class="fundHead"><b>'+label+'</b><strong>'+fmt(total)+'</strong></div>'+
   '<div class="fundTrack"><i style="width:'+100*total/scale+'%"></i></div>'+
   entries.map(([ic,name,v,cmd])=>button(icon(ic,16)+'<span>'+name+'</span><b class="'+(v<0?'bad':'')+'">'+fmt(v)+'</b>'+icon('right',13),cmd,'fundLine'+(v?'':' muted'))).join('')+'</section>'
 }
 let balance=treasuryBalance()
 return '<div class="fundSplit">'+side('Einnahmen',rows.income,y.income+y.trade,'var(--green)')+side('Ausgaben',rows.costs,y.upkeep,'var(--red)')+'</div>'+
  '<div class="fundFoot"><span><b>'+date(s.turn)+'</b><small>Bis heute gebucht</small></span><span>Laufend <b>'+signed(balance.posted)+'</b></span><span>Sonstige <b>'+signed(balance.extra)+'</b></span>'+button('Verlauf',()=>changeTab(2),'btn')+'</div>'+
  '<small>Die Monatssätze gelten bei gleichbleibenden Bedingungen. Klicke einen Posten an, um den zuständigen Bereich zu öffnen.</small>'
}
function treasuryPrograms(y){
 let b=s.treasury,bond=b.bond
 let cards=Object.entries(budgetPrograms).map(([key,p])=>{
  let n=b[key]
  return '<section class="fundBox"><div class="fundHead">'+icon(p.icon,19)+'<b>'+p.name+'</b></div>'+
   '<p>Je Stufe <b>+'+p.benefit+' '+p.unit+'</b> für '+p.price+' Gold im Monat.</p>'+
   '<div class="fundSteps">'+[0,1,2,3].map(i=>button(i?'Stufe '+i:'Aus',()=>{
    if(setBudget(key,i))commit(p.name+(i?' · Stufe '+i:' beendet.'))
   },'btn '+(i===n?'active':''),'Neuer Monatssaldo '+signed(y.gold+(n-i)*p.price),i===n)).join('')+'</div>'+
   '<div class="fundEffect"><span>+'+n*p.benefit+' '+p.unit+'</span><span>'+fmt(n*p.price)+' Gold</span></div></section>'
 }).join('')
 let text=bond?(bondPayment()?'Die aktuelle Rate ist im Monatssaldo enthalten.':'Die Tilgung beginnt im nächsten Monat.')+' Noch '+bond.left+' von '+bondTerms.months+' Raten einschließlich laufender Zahlungen.':
  'Sofort '+bondTerms.payout+' Gold. Ab dem nächsten Monat zahlst du '+bondTerms.months+' Monatsraten zu '+bondTerms.payment+' Gold. Gesamtkosten inklusive Zinsen sind '+bondTerms.months*bondTerms.payment+' Gold.'
 let after=y.gold-(bondPayment()?0:bondTerms.payment)
 return '<div class="fundSplit">'+cards+'</div><small>Änderungen wirken ab dem nächsten Spieltag. Die Kosten und die Erträge werden anteilig gebucht.</small>'+
  '<section class="fundBox bondCard"><div class="fundHead">'+icon('bank',20)+'<b>Staatsanleihe</b><strong>'+(bond?'Aktiv':'Verfügbar')+'</strong></div><p>'+text+'</p>'+
  (bond?meter(100*(bondTerms.months-bond.left)/bondTerms.months):'')+
  '<div class="fundFoot"><span>Monatssaldo während der Tilgung <b class="'+(after<0?'bad':'good')+'">'+signed(after)+'</b></span>'+
   (bond?'<span>Letzte Rate · '+date(bond.start+bondTerms.months-1)+'</span>':button('Anleihe ausgeben',()=>{if(issueBond())commit('Staatsanleihe ausgegeben.')},'btn active'))+'</div></section>'
}
function treasuryHistory(){
 let all=[treasuryBalance(),...s.treasury.history],peak=Math.max(1,...all.map(m=>m.closing))
 let bars=all.slice().reverse().map(m=>{
  let d=new Date(2026,m.turn-1,1).toLocaleDateString('de-DE',{month:'short'}).slice(0,3)
  return '<div title="'+date(m.turn)+' · '+fmt(m.closing)+' Gold"><b>'+fmt(m.closing)+'</b><i style="height:'+Math.max(1,m.closing/peak*80)+'px"></i><small>'+d+'</small></div>'
 }).join('')
 return '<section class="fundBox"><div class="fundHead"><b>Stand der Staatskasse</b><small>Bis zu 12 Monate</small></div><div class="fundChart">'+bars+'</div></section>'+
  '<table class="fundTable"><thead><tr><th>Zeitraum</th><th>Anfang</th><th>Laufend</th><th>Sonstige</th><th>Änderung</th><th>Stand</th></tr></thead><tbody>'+
  all.map((m,i)=>'<tr><td>'+date(m.turn)+(i?'':' · heute')+(m.day>1?' (ab '+m.day+'.)':'')+'</td><td>'+fmt(m.opening)+'</td><td title="Anteilig berechnet · '+fmt(m.regularIncome)+' Einnahmen und '+fmt(m.regularCosts)+' Ausgaben">'+signed(m.posted)+'</td><td>'+signed(m.extra)+'</td><td class="'+(m.closing>=m.opening?'good':'bad')+'">'+signed(m.closing-m.opening)+'</td><td>'+fmt(m.closing)+'</td></tr>').join('')+
  '</tbody></table><small>Laufende Buchungen sind die täglichen Einnahmen abzüglich Ausgaben. Sonstige Buchungen umfassen Käufe, Bauaufträge, Industriehandel, Anleihen und Belohnungen.</small>'
}
function treasuryView(){
 let y=yields()
 return '<div class="treasury">'+treasurySummary(y)+tabs(['Haushalt','Programme','Verlauf'],tab,changeTab)+[treasuryOverview,treasuryPrograms,treasuryHistory][tab](y)+'</div>'
}
