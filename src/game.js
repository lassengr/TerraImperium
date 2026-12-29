'use strict'
const ids=Object.keys(C).sort((a,b)=>C[a].n.localeCompare(C[b].n,'de'))
const clamp=(v,l=0,h=100)=>Math.min(h,Math.max(l,v)), fmt=x=>Math.round(x).toLocaleString('de-DE'), signed=x=>x>0?'+'+fmt(x):fmt(x)
const pop=x=>x>=1e9?(x/1e9).toFixed(2).replace('.',',')+' Mrd.':x>=1e6?(x/1e6).toFixed(1).replace('.',',')+' Mio.':fmt(x)
const distance=(a,b)=>{let r=Math.PI/180;return Math.acos(clamp(Math.sin(a.y*r)*Math.sin(b.y*r)+Math.cos(a.y*r)*Math.cos(b.y*r)*Math.cos((a.x-b.x)*r),-1,1))*6371}
const date=t=>new Date(2026,t-1,1).toLocaleDateString('de-DE',{month:'long',year:'numeric'})
const strength=id=>Math.round(9+Math.pow(Math.max(0,C[id].gdp)/1000,.4)*2+Math.sqrt(C[id].pop/1e6)*1.5)
let s
function fresh(home='DEU',difficulty=1){
 let w={}
 for(let id of ids){
 const d=distance(C[home],C[id])
 w[id]={owned:id===home,rel:Math.round(15+Math.max(0,20-d/180)+Math.random()*18),force:strength(id),trade:false,ally:false,spy:0,red:0,base:0,war:false}
 }
 return {home,difficulty,w,turn:1,gold:1200,influence:90,science:60,mood:76,force:strength(home)+12,heat:0,tax:1,
 levels:{industry:1,market:0,rail:1,energy:0,health:0,lab:0,office:0},tech:[],timers:{},tasks:[],log:[[1,'flag','Regierungsantritt in '+C[home].cap],[1,'mission','Drei neue Aufträge verfügbar'],[1,'council','Der Weltrat eröffnet die Sitzung']],done:[],tally:{built:0,spies:0,treaties:0,votes:0,peace:0,win:0},event:null,result:null,stance:0,council:0,played:false}
}
const own=()=>ids.filter(i=>s.w[i].owned),other=()=>ids.filter(independent),partners=()=>other().filter(i=>s.w[i].trade),allies=()=>other().filter(i=>s.w[i].ally),wars=()=>other().filter(i=>s.w[i].war)
const bases=()=>own().filter(i=>s.w[i].base),has=k=>s.tech.includes(k),active=k=>(s.timers[k]||0)>0
const maxActions=()=>4+Number(enacted('works'))+Number(has('gov'))+Math.min(5,Math.floor(own().length/8))
function yields(){
 let L=s.levels,o=own(),a=allies().length,p=partners().length
 let income=Math.round((75+o.reduce((sum,id)=>sum+8+Math.round(strength(id)*.42),0)+L.industry*36+L.market*16+L.energy*20+L.rail*10)*[.75,1,1.3][s.tax]*(has('automation')?1.3:1)*(active('prosper')?1.35:1)*(s.stance==1?1.15:1)*(s.mood<35?.7:1))
 let trade=p*(30+L.market*5)*(has('bank')?2:1)*(active('embargo')?0:1)
 let upkeep=Math.floor(s.force/6)+bases().length*10+wars().length*22
 let influence=9+L.office*6+a*4+Math.floor(o.length*.65)+(has('treaty')?10:0)+(s.stance==2?7:0)-Math.floor(s.heat/15)
 let science=Math.round((10+L.lab*12+Math.floor(o.length/2)+a*2)*(has('ai')?1.65:1)*(active('scholars')?2:1))
 let mood=[3,0,-4][s.tax]+Math.min(4,L.health)+Number(has('med'))+Number(active('games'))*3-wars().length*2-(s.heat>65?3:0)-(s.mood>85?1:0)
 return economy({income,trade,upkeep,gold:income+trade-upkeep,influence,science,mood})
}
function power(){return Math.round(s.force*(s.gov==3?1.2:1)*(has('radar')?1.23:1)*(s.stance==3?1.15:1)*(active('surge')?1.25:1)*(s.mood<30?.7:1)+allies().length*6)}
function attack(id,goal=frontTarget(id)){
 let range=Math.min(...[s.home,...bases()].map(i=>distance(C[i],C[goal]))), penalty=clamp((range-1600-s.levels.rail*700-s.factory.upgrades.trucks*400-(has('fleet')?7000:0))/22000,0,.55)
 return Math.round((power()+kit(s.home,id).atk+fleetSupport(goal,2)*(has("carrier")?1.5:1))*(1-penalty)*(s.w[id].spy>=2?(has("deep")?1.43:1.18):1)*(has("air")?1.35:1))
}
function defense(i){
 const a=ruler(i)
 if(a===s.home)return garrison()
 return Math.max(4,Math.round((foreignPower(a,s.home)+support(a,s.home))*[.8,1,1.28][s.difficulty]))
}
function gain(o){for(let [k,v] of Object.entries(o)){if(k=='force'||k=='gold'||k=='science'||k=='influence')s[k]=Math.max(0,s[k]+v);else if(k=='mood'||k=='heat')s[k]=clamp(s[k]+v);else s.timers[k]=v}if('force' in o&&s.armies)syncArmies()}
function log(icon,msg){s.log.unshift([s.turn,icon,msg]);s.log.length=Math.min(100,s.log.length)}
function annex(id,peace){
 if(!independent(id))return
 const w=s.w[id],lands=territoryOf(id)
 if(!peace&&lands.length>1)return
 if(!peace)respond('invasion',id)
 for(let land of lands)release(land,s.home)
 gain({force:peace?Math.round(w.force*.4):5,mood:peace?3:has('med')?-2:-5,heat:peace?-5:has('charter')?7:14})
 s.tally[peace?'peace':'win']+=lands.length
 log(peace?'peace':'flag',C[id].n+(peace?' tritt deiner Föderation bei.':' ist unter deiner Kontrolle.'))
}
const buildings={
 industry:['Industriepark','factory',240,'+1 Fertigungslinie und +36 Steuern je Runde'],
 market:['Handelshafen','ship',200,'+16 Steuern und +5 je Handelspartner'],
 rail:['Schnellbahnnetz','rail',185,'+10 Steuern und +700 km Versorgung'],
 energy:['Energieverbund','bolt',220,'+3 Strom, +20 Steuern und sofort +4 Zufriedenheit'],
 health:['Kliniknetz','heart',270,'+1 Zufriedenheit je Runde bis Stufe 4, sofort +6'],
 lab:['Forschungszentrum','science',250,'+12 Forschung je Runde'],
 office:['Auswärtiges Amt','peace',240,'+6 Einfluss je Runde']
}
function cost(k){return Math.round(buildings[k][2]*(1+s.levels[k]*.35)*(has('grid')?.75:1))}
const technologies=[
 ['grid','Vorfertigung','factory',50,'','Baukosten sinken um 25 %'],
 ['automation','Robotik','bolt',120,'grid','+30 % Steuereinnahmen und +25 % Fertigungstempo'],
 ['bank','Welthandel','coins',220,'automation','Doppelte Handelserträge'],
 ['ai','Quantencomputer','science',90,'','+65 % Forschungsleistung'],
 ['med','Biomedizin','heart',160,'ai','+1 Zufriedenheit und geringere Kriegsfolgen'],
 ['gov','Digitale Verwaltung','bank',240,'med','Ein zusätzlicher paralleler Auftrag'],
 ['radar','Frühwarnsystem','shield',65,'','+23 % militärische Stärke'],
 ['fleet','Globale Logistik','ship',130,'radar','+7.000 km Reichweite und Überseetransport'],
 ['signals','Satellitennetz','spy',210,'fleet','Alle Spionageeinsätze gelingen'],
 ['treaty','Diplomatenakademie','peace',60,'','+10 Einfluss je Runde'],
 ['charter','Völkerrecht','council',150,'treaty','Eroberungen erzeugen weniger Spannung'],
 ['union','Föderationsvertrag','globe',240,'charter','Beitritt ab 75 Vertrauen und weniger Diplomatiekosten']
]
const resolutions=[
 ['Freie Handelswege','prosper','+35 % Steuereinnahmen'],
 ['Forschungsabkommen','scholars','Doppelte Forschungsleistung'],
 ['Weltspiele','games','+3 Zufriedenheit je Runde'],
 ['Abrüstungskonferenz','détente','Sofort −35 Weltspannung und Ende der Sanktionen']
]
const missions=[
 ['Das Fundament','factory','Errichte ein Gebäude.',()=>s.tally.built,1,{gold:180}],
 ['Offene Märkte','peace','Schließe ein Handelsabkommen.',()=>partners().length,1,{influence:45}],
 ['Neue Horizonte','science','Erforsche eine Technologie.',()=>s.tech.length,1,{science:55}],
 ['Ein starkes Mandat','heart','Erreiche 90 % Zufriedenheit.',()=>s.mood,90,{gold:350}],
 ['Augen und Ohren','spy','Führe drei erfolgreiche Einsätze durch.',()=>s.tally.spies,3,{influence:90}],
 ['Diplomatisches Parkett','council','Bringe eine Resolution durch.',()=>s.tally.votes,1,{gold:280}],
 ['Zwei Banner','flag','Kontrolliere zwei Länder.',()=>own().length,2,{force:25}],
 ['Gemeinsame Zukunft','peace','Gewinne ein Land durch Beitritt.',()=>s.tally.peace,1,{science:180}],
 ['Übersee','ship','Unterhalte drei Stützpunkte.',()=>bases().length,3,{force:60}],
 ['Exportnation','coins','Verdiene 500 pro Runde nach Kosten.',()=>yields().gold,500,{gold:750}],
 ['An der Spitze','science','Erforsche alle Technologien.',()=>s.tech.length,40,{influence:350}],
 ['Großmacht','globe','Kontrolliere zehn Länder.',()=>own().length,10,{gold:1200}],
 ['Kontinentalmacht','flag','Kontrolliere 30 Länder.',()=>own().length,30,{force:250}],
 ['Weltmacht','crown','Vereine 100 Länder.',()=>own().length,100,{influence:1200}]
]
const openMissions=()=>missions.map((m,i)=>i).filter(i=>!s.done.includes(i)).slice(0,3)
function checkEnd(){
 if(own().length===ids.length)s.result='Sieg'
 else if(s.mood<=0)s.result='Regierungssturz'
}
function monthTick(){
 let y=yields();worldTick();industrialMonth();treasuryMonth();s.turn++
 gain({mood:y.mood,heat:(wars().length?1:-4)-(has('culture')?3:0)})
 for(let k in s.timers)s.timers[k]=Math.max(0,s.timers[k]-1)
 foreignPolicy()
 for(let id of other())if(s.w[id].red)s.w[id].red--
 governmentOffer()
 if(s.result)return
 if(s.heat>=60&&!active('embargo')){gain({embargo:3});log('council','Der Weltrat verhängt ein Handelsembargo für 3 Runden.')}
 contractTick()
 s.council=Math.max(0,s.council-1)
 checkEnd()
}
