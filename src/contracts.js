// Time-limited requests from non-player governments.
function requestText(q){
 const cargo=q.amount+' '+resources[q.k][0]
 return [
 ['Eilauftrag für '+C[q.id].cap,'Liefere '+cargo+' an unseren Hafen. Wir bieten '+q.reward+' aus der Staatskasse und einen Handelsvertrag.',1],
 ['Gemeinsames Manöver','Verlege eine Flotte mit mindestens '+q.amount+' Stärke in eine Einsatzgruppe. Unser Generalstab bietet dafür +60 Einfluss und ein Bündnis.',5],
 ['Ein Institut für '+C[q.id].cap,'Investiere '+q.amount+' Forschung und schließe ein Handelsabkommen mit uns. Wir zahlen dafür '+q.reward+' und entsenden Lehrkräfte für vier Runden.',3],
 ['Eine Brücke zum Frieden','Verbessere unser Vertrauen auf mindestens 65 und senke die Weltspannung auf höchstens 30. Wir bieten +80 Einfluss und +8 Zufriedenheit.',4]
 ][q.type]
}
function contractTick(){
 let q=s.request
 if(q&&(s.turn>q.until||s.w[q.id].owned||s.w[q.id].war)){
 log('mission','Auftrag aus '+C[q.id].cap+' beendet.');s.request=null
 }
 if(s.request||s.turn%6!==3)return
 let type=Math.floor(s.turn/6)%4,k=goods[Math.floor(Math.random()*goods.length)]
 let pool=other().filter(i=>!s.w[i].war&&!s.w[i].ally&&(type!==0||!territoryOf(i).some(j=>deposit(j,k))))
 if(!pool.length)return
 let id=pool[Math.floor(Math.random()*pool.length)]
 s.request={type,id,k,amount:[10,24,65,0][type],until:s.turn+4,reward:type===0?resources[k][2]*18:375}
 log('mission',C[id].n+' bittet um Hilfe. Siehe Missionen.')
}
function contractUI(){
 let q=s.request
 if(!q||s.w[q.id].owned||s.w[q.id].war)return ''
 let [name,desc]=requestText(q),w=s.w[q.id]
 let ready=[true,fleetBonus(2)>=q.amount,w.trade,w.rel>=65&&s.heat<=30][q.type]
 return '<div class="row">'+flag(q.id)+'<b class="grow">'+name+'</b><span class="gold">Bis '+date(q.until)+'</span></div>'+note('„'+desc+'“')+
 '<div class="tabs">'+button(['Zur Börse','Zur Flotte','Abkommen schließen','Verhandeln'][q.type],()=>{target=q.id;show(['market','fleet','diplo','diplo'][q.type]);if(q.type===2)changeTab(1)})+
 action('Auftrag erfüllen',[{[q.k]:q.amount},{},{science:q.amount},{}][q.type],()=>{
 if(q.type===0){gain({gold:q.reward});w.trade=true;respond('trade',q.id)}
 if(q.type===1){gain({influence:60});w.ally=true;respond('ally',q.id)}
 if(q.type===2)gain({gold:q.reward,scholars:4})
 if(q.type===3)gain({influence:80,mood:8})
 w.rel=clamp(w.rel+20);s.request=null;log('mission','Auftrag aus '+C[q.id].cap+' erfüllt.');return 'Auftrag erfüllt. +20 Vertrauen.'
 },ready?'':'Bedingungen noch nicht erfüllt.')+'</div>'
}
