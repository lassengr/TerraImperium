function marketView(){
 let blocked=active('embargo')?'Handelssperre aktiv.':''
 return button(icon('crate',17)+' Fertigwaren & Lieferaufträge',()=>openIndustry(1),'btn full')+tabs(['Börse','Förderung','Lieferländer'],tab,changeTab)+(tab===0?
 note(blocked||'Bestand · Zufluss je Monat · Preis pro Einheit. Käufe und Verkäufe gelten für je 5 Einheiten und sind sofort wirksam.')+
 goods.map(k=>{
 let [name,ic,p,col]=resources[k],price=s.prices[k],buy=price*5,sell=Math.floor(buy*(has('exchange')?1:.8))
 return row(ic,name+' · '+s.stock[k]+' <span class="good">+'+production(k)+'</span>',fmt(price)+' je Einheit · Basis '+p,action('Kaufen',{gold:buy},()=>{s.stock[k]+=5;return '5 Einheiten gekauft.'},blocked,true)+action('Verkaufen '+sell,{[k]:5},()=>{s.gold+=sell;return '5 Einheiten verkauft.'},blocked,true),col)
 }).join('')+note('Flotten verbrauchen '+fuel()+' Erdöl pro Monat. Handelsverträge liefern je Förderland '+(has('cargo')?2:1)+' zusätzliche Einheiten jedes dort geförderten Rohstoffs.'):
 tab===1?
 (own().flatMap(i=>deposits(i).map(k=>{
 let l=s.mines[i+k]||0
 return row(resources[k][1],C[i].n+' · '+resources[k][0],'Stufe '+(l+1)+' · Grundförderung '+deposit(i,k)*(l+1)+' je Monat',l>=4?'Maximum':taskButton('Ausbauen',{gold:180+l*90},'mine',i+k,'Förderung · '+C[i].n,12),resources[k][3])
 })).join('')||note('Kein eigener Abbau. Nutze Lieferabkommen oder die Börse.')):
 tabs(goods.map(k=>resources[k][0]),goods.indexOf(mode),i=>{mode=goods[i];render()})+button('Auf der Karte anzeigen',()=>{layer=4;show('')},'btn full')+
 ids.filter(i=>deposit(i,mode)).sort((a,b)=>deposit(b,mode)-deposit(a,mode)).map(i=>row(resources[mode][1],C[i].n,'Grundförderung '+deposit(i,mode)+(s.w[ruler(i)].trade?' · Vertrag aktiv':''),button(s.w[i].owned?'Eigenes Land':'Verhandeln',()=>{if(s.w[i].owned)return selectCountry(i);target=ruler(i);show('diplo')}),resources[mode][3])).join(''))
}
function go(k){
 if(!k)return
 if(k.startsWith('task-view-')){openForce(taskById(+k.slice(10)));return}
 if(k==='task-open'){openForce(taskById(forceDesk.watch));return}
 if(k==='task-cancel'){chooseMissionTarget(forceDesk.goal);return}
 if(k==='task-hide'){forceDesk.watch=0;render();return}
 if(k.startsWith('plan:')||['command','map','focus','supply-overlay'].includes(k)){forceDesk.pick=false;forceDesk.watch=0}
 if(k==='air-cancel'){cancelAirPick();return}
 if(k==='air-target'){confirmAirTarget();return}
 if(k==='airforce'&&airPick){airPick=false;airZone='';show('airforce');return}
 if(airPick&&(k.startsWith('plan:')||['map','focus','command','supply-overlay'].includes(k))){airPick=false;airZone=''}
 if(k==='view-back'||k==='view-next'){navigateHistory(k==='view-next');return}
 if(k.startsWith('jump:')){jumpTo(+k.slice(5));return}
 if(k==='districts'){millRegion=selected;openIndustry(4);return}
 if(k==='conflict'){target=ruler(selected);show('army');changeTab(1);return}
 if(handleOrders(k))return
 tone(k=='toggle'?660:410)
 if(k[0]==='@'){callbacks[+k.slice(1)]?.();return}
 if(k.startsWith('pick-')){let i=k.slice(5);if(page==='start')start(i);else selectCountry(i);return}
 if(k==='map'||k==='close'){if(k==='map'){layer=0;zoom=1;selectCountry(s.home);return}show('');return}
 if(k==='toggle'){toggleTime();return}
 if(k.startsWith('speed')){toggleTime(+k.slice(5));return}
 if(k==='focus'){zoom=1;selectCountry(s.home);return}
 if(k==='in'||k==='out'){magnify(k==='in'?1.4:1/1.4);return}
 if(k==='diplo'&&s.w[selected].owned===false&&!page)target=ruler(selected)
 show(k)
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if(b&&(!s.result||b.closest('#dialog'))){
  // Only live controls receive clicks. The backdrop still shields the globe.
  if(b.closest('#dossier')&&['diplo','profile'].includes(b.dataset.go)&&!s.w[selected].owned)target=ruler(selected)
  go(b.dataset.go)
 }
 else if(e.target===$('#veil')&&!s.result)show('')
})
document.addEventListener('change',e=>{
 if(e.target.dataset.select==='air-zone'){airZone=e.target.value;render()}
 if(e.target.dataset.select==='foreign'){target=e.target.value;selected=target;render()}
 if(e.target.dataset.select==='objective'){s.w[target].objective=e.target.value;selected=e.target.value;render()}
 if(e.target.dataset.select==='district'){millRegion=e.target.value;render()}
 if(e.target.dataset.select==='base'){selected=e.target.value;render()}
})
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing)return
 if(e.key==='Escape'&&forceDesk.pick){go('task-cancel');return}
 if(e.key==='Escape'&&forceDesk.watch){go('task-hide');return}
 if(e.key==='Enter'&&e.target.id==='forceName'){submitDraft();return}
 if(e.key==='Escape'&&airPick){cancelAirPick();return}
 if(!e.repeat&&routeKey(e))return
 if(!s.result&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='k'){show('fleet',5);return}
 if(forceDesk.pick&&e.key.toLowerCase()==='g')forceDesk.pick=false
 if(!e.repeat&&plannerKeys(e))return
 if(e.key==='Escape'){if(!page&&commandMode){handleOrders('standdown');return}if(s.result&&page==='save')show('end');else if(!s.result)show(page?'':'menu');return}
 if(e.code==='Space'&&!e.repeat&&!['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();toggleTime();return}
 if(e.key==='F11'&&nativeHost){e.preventDefault();nativeHost.postMessage('fullscreen');return}
 if(s.result||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
 let k={n:'fleet',v:'airforce',i:'industry',z:'programs',l:'supply-overlay',b:'command',p:'projects','1':'speed1','2':'speed2','3':'speed4','4':'speed8',m:'missions',f:'tech',w:'log',a:'arsenal','+':'in','-':'out',h:'help'}[e.key.toLowerCase()]
 if(k&&!(page&&['in','out'].includes(k))){e.preventDefault();if(k!==page)go(k)}
})
window.addEventListener('resize',()=>{if(s)hud()})
s=read(0)||extend(fresh());resetUI();setupTime()
