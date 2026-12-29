// Abstract unit packs. Attack, protection and deterrence are campaign values.
const armsGroups=[
 ['Infanterie','rifle','iron','Panzer','Sturmgewehre|Maschinengewehre|Präzisionsgewehre|Granatwerfer|Panzerabwehrwaffen|Exoskelett-Trupps'],
 ['Panzer','tank','iron','Infanterie','Spähpanzer|Radpanzer|Schützenpanzer|Jagdpanzer|Kampfpanzer|Unbemannte Kampfpanzer'],
 ['Artillerie','gun','iron','Abwehr','Mörser|Feldhaubitzen|Panzerhaubitzen|Raketenwerfer|Präzisionsartillerie|Elektromagnetische Geschütze'],
 ['Luftwaffe','jet','oil','Artillerie','Erdkampfflugzeuge|Kampfhubschrauber|Abfangjäger|Mehrzweckjäger|Tarnkappenjäger|Strategische Bomber'],
 ['Drohnen','drone','lithium','Marine','Aufklärungsdrohnen|Kampfdrohnen|Drohnenboote|Unterwasserdrohnen|Autonome Begleitdrohnen|Drohnenschwärme'],
 ['Marine','ship','iron','Raketen','Bordkanonen|Seeminen|Torpedos|Seezielflugkörper|U-Jagd-Systeme|Marine-Laser'],
 ['Raketen','rocket','copper','Panzer','Taktische Raketen|Luft-Boden-Raketen|Marschflugkörper|Mittelstreckenraketen|Hyperschallflugkörper|Interkontinentalraketen'],
 ['Abwehr','shield','copper','Luftwaffe','Flugabwehrkanonen|Mobile Flugabwehr|Flugabwehrraketen|Abfangraketen|Raketenabwehrschirm|Laserabwehr'],
 ['Elektronik','radio','lithium','Drohnen','Funkaufklärung|Radarstationen|Elektronische Täuschsysteme|Störsender|Drohnenabwehr|Verbundene Sensoren'],
 ['Orbit','orbit','cobalt','Elektronik','Aufklärungssatelliten|Frühwarnsatelliten|Orbitale Relais|Satellitenschutz|Orbitale Abfangsysteme|Orbitaler Schutzschirm'],
 ['Energiewaffen','bolt','cobalt','Orbit','Blendlaser|Impulssysteme|Mikrowellenabwehr|Hochenergielaser|Mobile Strahlenkanonen|Plasmageschütze'],
 ['Abschreckung','atom','bullion','Energiewaffen','Strategische Reserve|Geschützte Leitstellen|Mobile Abschreckung|Nukleare Abschreckung|Seegestützte Abschreckung|Strategischer Schutzverbund']
]
const armTech=[
 ['','','','mass','armor','ai'],['','','grid','radar','armor','ai'],['','','grid','fleet','signals','fusion'],
 ['','radar','radar','fleet','air','air'],['','','radar','navy','ai','signals'],['','','fuel','navy','navy','fusion'],
 ['','radar','fleet','signals','air','orbit'],['','','radar','fleet','signals','fusion'],
 ['','','cover','agents','scan','signals'],['radar','signals','signals','orbit','orbit','fusion'],
 ['ai','ai','signals','fusion','fusion','fusion'],['','grid','fleet','signals','carrier','orbit']
]
const weaponList=armsGroups.flatMap(([group,icon,ore,versus,names],g)=>names.split('|').map((name,i)=>{
 const factor=[.75,1,1.05,1.22,.84,1,1.14,1,.76,1.2,1.25,1.45][g]
 const base=(13+i*5)*factor
 const bias=[.5,.67,.85,.77,.71,.58,.88,.15,.28,.39,.66,.08][g]+[-.03,-.12,.05,-.08,.06,0][i]
 const price=Math.round((base*7+(i>2?25:0))/5)*5
 const materials={[ore]:Math.ceil((i+1)/2)}
 if(i>=2)materials[ore==='copper'?'iron':'copper']=i>=4?2:1
 return {id:6*g+i,group:g,name,icon,ore,versus,tech:armTech[g][i],cost:{gold:price,...materials},
  atk:Math.round(base*1.55*bias),def:Math.round(base*1.55*(1-bias)),
  deter:g===11?8+i*5:g===6?i+1:0,upkeep:Math.ceil(price/62)}
}))
function equipment(id){
 return id===s.home?s.arms:s.w[id].arms
}
function kit(id,enemy=null){
 let load=equipment(id),foe=enemy?equipment(enemy):null
 let atk=0,def=0,deter=0,upkeep=0,count=0,bonus=0,guard=0
 let types=new Set(foe?Object.keys(foe).map(key=>armsGroups[weaponList[key].group][0]):[])
 for(let key of Object.keys(load)){
  const item=weaponList[key],n=load[key]
  let a=item.atk*n,d=item.def*n
  if(types.has(item.versus)){bonus+=a*.35;guard+=d*.35}
  atk+=a;def+=d;deter+=item.deter*n;upkeep+=item.upkeep*n;count+=n
 }
 return {atk:atk+Math.round(bonus),def:def+Math.round(guard),bonus:Math.round(bonus),guard:Math.round(guard),deter,count,upkeep}
}
function issue(id,code){
 let units=equipment(id)
 units[code]=(units[code]||0)+1
 if(id===s.home&&weaponList[code].group===3)addWing(s,+code)
}
function retire(id,code){
 let units=equipment(id)
 if(id===s.home&&weaponList[code].group===3)retireWing(code)
 if(--units[code]<=0)delete units[code]
}
function armLoss(id){
 let keys=Object.keys(equipment(id))
 if(!keys.length)return
 let code=keys[Math.floor(Math.random()*keys.length)]
 retire(id,code)
 if(id===s.home)log('shield','Ein Verband verloren · '+weaponList[code].name)
}
function mobilize(item){
 issue(s.home,item.id)
 log(item.icon,item.name+' in Dienst gestellt.')
 if(item.deter>=15||item.group===6&&item.deter>=5){
  gain({heat:item.deter>=15?10:4})
  respond('arms',s.home)
 }
 return item.name+' einsatzbereit.'
}
function garrison(id){
 return Math.round(power()+kit(s.home,id).def+fleetBonus(0)+bases().length*8)
}
const techName=k=>technologies.find(t=>t[0]===k)?.[1]
function loadoutSummary(id){
 return Object.entries(equipment(id)).map(([k,n])=>n+' × '+weaponList[k].name).join(' · ')||'Nur reguläre Truppen'
}
function armCard(item,inventory){
 let qty=s.arms[item.id]||0,locked=item.tech&&!has(item.tech),k=item.group
 let requirement=locked?button(icon('science',15)+' '+techName(item.tech),()=>{
  show('tech');changeTab(techRows.findIndex(list=>list.some(t=>t[0]===item.tech)))
 },'btn techLink','Zur erforderlichen Forschung'):''
 let tags=Object.entries(item.cost).map(([key,v])=>v+' '+(resources[key]?.[0]||'Kasse')).join(' · ')
 const btn=inventory?button('Ausmustern',()=>{
  retire(s.home,item.id);gain({gold:Math.floor(item.cost.gold*.25)})
  commit(item.name+' ausgemustert.')
 },'btn','Erstattet ein Viertel des Kaufpreises'):locked?requirement:taskButton('Kaufen',item.cost,'weapon',item.id,item.name,4+Math.floor(item.cost.gold/28))
 return '<article class="armCard '+(qty?'issued':'')+'"><div class="flex">'+medal(item.icon)+'<div class="grow"><b>'+item.name+'</b><small>'+armsGroups[k][0]+' · '+item.upkeep+' Unterhalt</small></div><b class="gold">× '+qty+'</b></div>'+
 '<div class="specs">'+flex('military',item.atk+' Angriff','var(--red)')+flex('shield',item.def+' Schutz','var(--blue)')+(item.deter?flex('atom','+'+item.deter,'var(--gold)'):'')+'</div>'+
 '<small>'+(inventory?'+35 % gegen '+item.versus:tags)+'</small>'+btn+'</article>'
}
function arsenalView(){
 const u=kit(s.home),inv=tab===armsGroups.length,group=armsGroups[tab]
 const items=weaponList.filter(i=>inv?s.arms[i.id]:i.group===tab)
 return '<div class="between"><div><div class="caps">Waffensysteme · '+weaponList.length+'</div><h3>'+u.count+(u.count===1?' Verband':' Verbände')+' im Dienst</h3></div>'+button(icon('military',16)+' Kriegsführung',()=>{show('army');changeTab(1)})+'</div>'+
 ribbon(flex('military','+'+u.atk+' Angriff','var(--red)'),flex('shield','+'+u.def+' Schutz','var(--blue)'),flex('atom',u.deter+' Abschreckung','var(--gold)'),'Unterhalt '+u.upkeep)+
 '<div class="armLayout"><div class="classes">'+[...armsGroups,['Bestand','layers']].map(([t,i],j)=>button(icon(i,19)+t,()=>changeTab(j),tab===j?'chosen':'')).join('')+'</div><div class="grow">'+
 (inv?note('Ausmustern spart Unterhalt und erstattet 25 % des Kaufpreises.'):
 '<div class="armDesc"><b>'+group[0]+'</b> · +35 % gegen '+group[3]+'<small>'+
 (tab===11?'Senkt das Angriffsrisiko. Ab 15 Abschreckung je Kauf +10 Spannung.':tab===6?'Ab 5 Abschreckung je Kauf +4 Spannung.':'Nach Fertigstellung automatisch im Dienst.')+'</small></div>')+
 '<div class="armGrid">'+items.map(i=>armCard(i,inv)).join('')+'</div>'+(items.length?'':note('Keine Waffensysteme im Dienst. Wähle eine Kategorie.'))+'</div></div>'+
 '<div class="tabs">'+button('Zum Weltmarkt','market')+button('Flotten','fleet')+button('Luftwaffe','airforce')+button('Forschung','tech')+'</div>'
}
