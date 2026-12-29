let supplyOverlay=false
const levelColor=n=>n<25?'#ff8b79':n<60?'#ffce75':'#7ce4bc'
function operationOrder(k){
 let a=ownUnit()
 if(k==='supply-overlay'){
  if(!commandMode){
   let i=s.armies.findIndex(v=>v.men>0)
   if(i<0)handleOrders('command');else chooseUnit(i)
   supplyOverlay=true
  }
  else supplyOverlay=!supplyOverlay
  show('');return true
 }
 if(k==='all-formations'){unitIndex=-1;show('');return true}
 if(!a)return false
 if(k.startsWith('posture-')&&!a.navy){
  a.posture=+k.slice(8);s.played=true;commit(a.name+' · '+postures[a.posture].name)
 }else if(k.startsWith('fleet-order-')&&a.navy){
  a.order=+k.slice(12);s.played=true;commit(a.name+' · '+fleets[a.order])
 }else if(k==='airdrop'&&!a.navy)commit(airdrop(a))
 else if(k==='divide'){
  if(divideArmy(a)){unitIndex=s.armies.length-1;commit(ownUnit().name+' aufgestellt.')}
 }else if(k==='combine'){
  if(combineArmy(a)){unitIndex=s.armies.indexOf(a);commit('Verbände zusammengeführt.')}
 }else if(k==='recenter'){chooseUnit(unitIndex)}
 else if(k==='unit-yard'){fleetNo=s.fleets.indexOf(a);show('navy',1)}
 else if(k==='base-here'){
  selected=regionAt(a.pos);show('army');changeTab(2)
 }else return false
 return true
}
function strategicRibbon(){
 let f=s.focus,stock=goods.map(k=>'<span style="color:'+resources[k][3]+'" title="'+resources[k][0]+' · Förderung +'+production(k)+' je Monat">'+icon(resources[k][1],15)+fmt(s.stock[k])+'</span>').join('')
 let progress=f?Math.floor(100*(s.days-f.begin)/(f.due-f.begin)):0
 let agenda=button(icon('crown',19)+'<span>'+programLabel()+'</span>'+(f?'<em>'+(f.due-s.days)+' T.</em><i style="width:'+progress+'%"></i>':icon('right',13)),'programs','nationalGoal','Staatsziele · Z')
 let alerts=wars().length
 let threat=button(icon('military',16)+alerts+'<span>'+(alerts===1?'Krieg':'Kriege')+'</span>','log','situation'+(alerts?' alert':''),'Weltlage')
 let tension=button(icon('council',16)+s.heat+' %','un','situation'+(s.heat>=60?' alert':''),'Weltspannung')
 let supply=button(icon('rail',17)+'Nachschub','supply-overlay','situation'+(supplyOverlay?' lit':''),'Verbindungen einblenden · L')
 let battle=button(icon('news',17)+'Berichte','archive','situation','Deine letzten Gefechte')
 let brief=missionBrief()
 if(brief&&!commandMode){$('#briefing').innerHTML=brief;return}
 if(airPick){$('#briefing').innerHTML=airPickBar();return}
 $('#briefing').innerHTML=commandMode?supply+battle+threat+tension:agenda+button(stock,'market','inventory','Weltmarkt und Lager')+tension
}
function miniature(k,pct,tag,col=levelColor(pct)){
 return '<div class="readout"><div class="between">'+flex(k,tag)+'<b style="color:'+col+'">'+Math.floor(pct)+' %</b></div><div class="gauge"><i style="width:'+clamp(pct)+'%;background:'+col+'"></i></div></div>'
}
function formationPanel(network){
 let list=formations().map((a,i)=>{
  if(!strengthOf(a))return ''
  let col=a.navy?'#77dcff':'#ebc57a'
  let alert=a.fight||a.route?.enemy,qty=a.navy?a.hull:a.supply
  let grade=a.navy?'':Array(rankOf(a)).fill('◆').join('')
  return button('<span class="insignia">'+icon(a.navy?'ship':'tank',23)+'<i>'+grade+'</i></span>'+
  '<span class="grow"><b>'+a.name+'</b><small class="'+(alert?'bad':'')+'">'+orderName(a)+'</small><span class="dual"><i style="width:'+qty+'%;background:'+levelColor(qty)+'"></i></span></span>'+
  '<strong style="color:'+col+'">'+strengthOf(a)+'</strong>','unit-'+i,'unitCard'+(i===unitIndex?' chosen':'')+(a.navy?' sea':''),a.navy?'Auf der Karte zentrieren':'Nachschub '+qty+' % · '+supplyLink(a,network).name)
 }).join('')
 return '<div class="ou-head"><div class="caps">Oberkommando</div><div class="between"><h2>Verbände</h2>'+button(icon('close',17),'standdown','dismiss','Zurück zur Weltkarte · Esc')+'</div></div>'+
 '<div class="unitStack">'+list+'</div><div class="ou-foot">'+button(icon('military',17)+'Heer','army','btn')+button(icon('ship',17)+'Flotte','fleet','btn')+'</div>'+button(icon('globe',16)+'Zur Weltkarte','standdown','backToWorld')
}
function battleCard(f){
 let defense=f.loss===undefined
 let friendly=defense?f.guard:f.power,enemy=defense?f.power:f.guard,total=friendly+enemy||1
 let progress=Math.floor(f.progress)
 return button('<div class="between"><span class="flex">'+flag(f.goal)+'<b>'+C[f.goal].n+'</b></span><strong>'+progress+' %</strong></div>'+
 '<div class="duel"><i style="width:'+Math.floor(100*friendly/total)+'%"></i></div><div class="between"><small>'+(defense?'Abwehr':'Angriff')+' '+friendly+'</small><small class="bad">Gegner '+enemy+'</small></div>'+
 (f.air?'<small class="good">Luftwaffe +'+f.air+'</small>':'')+(defense?'':'<div class="combatFoot">Tag '+f.days+' · Verluste '+f.loss+' / '+f.kills+(f.reserves?' · Reserve +'+f.reserves:'')+'</div>')+meter(progress),'front-'+f.goal,'combatCard'+(defense?' enemy':''),'Front anzeigen')
}
function fieldDetail(u,network){
 if(u.navy){
  return miniature('shield',u.hull,'Rumpf')+'<div class="orderStrip">'+['Schutz','Geleit','Einsatz'].map((t,j)=>button(t,'fleet-order-'+j,'stance'+(j===u.order?' on':''),fleets[j])).join('')+'</div>'+
  '<p class="contextTip">'+['Unterstützt die Küstenabwehr. In Heimatnähe repariert sich der Rumpf.','Erhöht Handelsertrag und versorgt Küstentruppen bis '+(has('convoy')?1100:670)+' km Entfernung.','Unterstützt Küstenoffensiven. Starke Gegner binden die Flotte im Seegefecht.'][u.order]+'</p>'+
  button(icon('ship',16)+'Zur Werft','unit-yard','btn full')
 }
 let l=supplyLink(u,network)
 let warning=u.supply<60?' · Kampfkraft sinkt':''
 let controls='<div class="orderStrip">'+postures.map((p,j)=>button(icon(p.icon,14)+p.name,'posture-'+j,'stance'+(u.posture===j?' on':''),p.info)).join('')+'</div>'
 let status='<div class="rankLine">'+icon('crown',15)+veteranName(u)+' · '+u.xp+' EP<span>Stellung +'+u.dig+' %</span></div>'
 let stock=miniature('heart',u.morale,'Moral')+miniature('rail',u.supply,'Nachschub '+signed(l.delta)+'/T.')
 let path='<div class="supplyLine"><span>'+l.name+(l.km?' · '+fmt(l.km)+' km':'')+'</span><small>Zufluss '+l.flow+' · Bedarf '+l.usage+warning+'</small></div>'
 let send=button(icon('jet',16)+(u.airdrop>s.days?'Bereit in '+(u.airdrop-s.days)+' T.':'Luftbrücke · 60 Gold + 2 Öl'),'airdrop','btn full','Sofort Vorräte und 8 Moral liefern',u.supply>=95||u.airdrop>s.days||s.stock.oil<2||s.gold<60)
 let organize=canOrganize(u)?'<div class="orgRow">'+button('Teilen','divide','btn','Ab 20 Truppen, bis zu acht Armeen',u.men<20||s.armies.length>=8)+button('Vereinen','combine','btn','Im selben Land und höchstens 220 km entfernt',!partnerArmy(u))+button('Basis','base-here','btn','Stützpunkt verwalten')+'</div>':''
 return status+stock+path+controls+send+organize
}
function commandHud(){
 if(editPlan)return
 if(unitIndex>=0&&(!ownUnit()||!strengthOf(ownUnit())))unitIndex=-1
 let network=supplyGraph(),u=ownUnit()
 let lines=[...Object.values(s.fronts),...Object.values(s.defenses).filter(f=>f.progress>0)]
 let danger=lines.find(f=>f.goal===u?.fight),sorted=danger?[danger,...lines.filter(f=>f!==danger)]:lines
 let battles=sorted.map(battleCard).join('')
 let header='<div class="fieldTitle" style="'+picture(u?.navy?1:5)+'"><small>'+(u?orderName(u):'OPERATIONSÜBERSICHT')+'</small><h2>'+(u?u.name:'Lagebericht')+'</h2>'+button(icon(u?'focus':'close',20),u?'recenter':'standdown','square',u?'Zentrieren':'Schließen')+'</div>'
 let low=s.armies.filter(a=>a.men&&a.supply<40).length
 let summary='<div class="hqSummary">'+detail('tank','Landstärke',s.force)+detail('ship','Flottenstärke',s.fleets.reduce((n,f)=>n+fleetStrength(f),0))+detail('rail','Versorgungsengpässe',low)+detail('shield','Stützpunkte',bases().length)+'</div>'
 let stop=u&&(u.route||u.fight)?button(icon('close',15)+(u.fight?'Zurückziehen':'Anhalten'),'stop-unit','btn full abort','',u.route?.air):''
 let assigned=u&&!u.navy&&assignment(u)
 let content=u?onDuty(u)?note(forceLock(u))+dutyLink(u):fieldDetail(u,network)+stop+(assigned?button(planTitle(assigned),'plan:pick:'+assigned.id,'btn full'):''):summary
 let info=u?(u.navy?'Ziel auf See anklicken.':u.fight?'Schicke Verstärkung oder ziehe dich zurück.':'Ziel an Land anklicken. Angriff ab 35 Gold.'):'Wähle links eine Armee oder Flotte. Ziehe ihr Symbol auf der Karte zum Ziel.'
 let sidebar=$('nav'),box=$('#dossier')
 sidebar.innerHTML=formationPanel(network)
 box.innerHTML=header+'<div class="roster">'+content+battles+(!battles?'<p>'+info+'</p>':'')+button(icon('military',16)+'Kriegsführung','war-room','btn full')+'</div>'
}
function drawLogistics(){
 if(!commandMode||!supplyOverlay)return
 let network=supplyGraph()
 ink.save();ink.font='bold 11px Segoe UI';ink.textAlign='center';ink.textBaseline='middle'
 for(let [i,a] of s.armies.entries()){
  if(!a.men)continue
  let l=supplyLink(a,network),color=l.delta<0?'#ff9775':'#72f2cc'
  let chain=[...l.path,a.pos]
  ink.globalAlpha=unitIndex<0||i===unitIndex?1:.53
  ink.beginPath()
  let prev=null
  for(let j=1;j<chain.length;j++){
   let steps=transportPath(chain[j-1],chain[j])
   for(let p of steps){
    let [x,y,z]=plotCell(p)
    if(z>.01){if(prev)ink.lineTo(x,y);else ink.moveTo(x,y)}
    prev=z>.01
   }
  }
  ink.lineWidth=4;ink.strokeStyle='#041521cc';ink.stroke();ink.setLineDash([6,4])
  ink.strokeStyle=color;ink.lineWidth=2;ink.stroke();ink.setLineDash([])
  let [x,y,z]=plotCell(a.pos)
  if(z>.01){ink.fillStyle='#061826f5';ink.fillRect(x-21,y-27,42,16);ink.fillStyle=color;ink.fillText(a.supply+' %',x,y-19)}
 }
 ink.globalAlpha=1
 for(let root of network.keys()){
  let [x,y,z]=plotCell(centerCell(root))
  if(z<=0)continue
  ink.beginPath();ink.arc(x,y,13,0,Math.PI*2);ink.fillStyle='#0b282b';ink.fill()
  ink.lineWidth=2;ink.strokeStyle='#6cf3d9';ink.stroke();ink.fillStyle='#b0fff0';ink.fillText('+',x,y)
 }
 ink.restore()
}
