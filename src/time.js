// The desktop host feeds elapsed milliseconds from its monotonic clock.
// Simulation time only moves while a campaign is active.
const nativeHost=window.chrome?.webview
let paused=false,speed=1,elapsed=0,gameReady=false,appHidden=false
const windowPauses=()=>['help','menu','save','restart','start','countries','quick'].includes(page)
const timeStops=()=>paused||appHidden||!gameReady||s.result||windowPauses()
const calendarDay=()=>new Date(2026,s.turn-1,s.day)
const dayName=()=>calendarDay().toLocaleDateString('de-DE',{day:'2-digit',month:'short',year:'numeric'})
const monthLength=()=>new Date(2026,s.turn,0).getDate()
const available=()=>maxActions()-s.tasks.length
function initTime(g){
 g.event=null;delete g.deck
 g.day??=1;g.days??=0;g.tasks??=[];g.fraction??={gold:0,influence:0,science:0}
 g.readyAt??={};delete g.act
 if(!techIndex[g.researchGoal]||g.tech.includes(g.researchGoal))g.researchGoal=''
 return g
}
// A goal is a single chain in the research tree. Only active projects cost points.
const techIndex=Object.fromEntries(technologies.map(t=>[t[0],t]))
const techBranch=k=>techRows.findIndex(branch=>branch.some(t=>t[0]===k))
const techDays=price=>Math.ceil(price/8)+4
const activeResearch=k=>s.tasks.find(t=>t.kind==='tech'&&t.key===k)
function missingTech(k=s.researchGoal){
 const path=[]
 while(k&&!has(k)){path.unshift(k);k=techIndex[k][4]}
 return path
}
function researchStatus(){
 let k=missingTech()[0]
 if(!k)return ''
 let [,name,,cost]=techIndex[k],t=activeResearch(k)
 if(t)return name+' · noch '+(t.due-s.days)+' Tage'
 if(available()<=0)return name+' · wartet auf freien Projektplatz'
 if(s.science<cost)return name+' · noch '+(cost-s.science)+' Forschung nötig'
 return name+' · startet morgen für '+cost+' Forschung'
}
function pursueResearch(){
 if(!s.researchGoal)return
 let k=missingTech()[0]
 if(!k){s.researchGoal='';return}
 if(available()<=0||activeResearch(k))return
 let [,name,,science]=techIndex[k]
 if(s.science<science)return
 s.science-=science
 s.tasks.push({kind:'tech',key:k,name,start:s.days,due:s.days+techDays(science),price:{science}})
 log('science','Forschungsplan · '+name+' begonnen.')
}
function workName(k){return {refit:'Überholung',airfield:'Flugplatz',airlift:'Luftwaffe',district:'Industriestandort',build:'Bau',tech:'Forschung',weapon:'Rüstung',troops:'Rekrutierung',ship:'Werft',base:'Stützpunkt',mine:'Förderung',assault:'Offensive'}[k]}
function taskButton(t,price,kind,key,name,days,reason='',extra=null){
 if(enacted('training')&&['troops','ship'].includes(kind))days=Math.ceil(days*.8)
 const pending=s.tasks.find(j=>j.kind===kind&&j.key===key&&(extra===null||extra===j.extra))
 if(pending&&!['troops','ship','weapon'].includes(kind))return button('Noch '+(pending.due-s.days)+' Tage','projects','btn')
 let why=reason||(available()<=0?'Alle Projekte belegt. Warte auf die Fertigstellung.':'')
 return action(t+' · '+days+' T.',price,()=>{
  s.tasks.push({kind,key,name,extra,start:s.days,due:s.days+days,price})
  return name+' · '+days+' Tage'
 },why)
}
function projectList(){
 return note(s.tasks.length+' von '+maxActions()+' Plätzen belegt. Alle Projekte laufen gleichzeitig. Bei Abbruch erhältst du die Hälfte der eingesetzten Mittel zurück.')+
 s.tasks.map((t,j)=>row('calendar',t.name,workName(t.kind)+' · noch '+(t.due-s.days)+' Tage'+meter((s.days-t.start)/(t.due-t.start)*100),
 expediteButton(t)+button('Abbrechen',()=>{
  for(let [k,v] of Object.entries(t.price)){let wallet=goods.includes(k)?s.stock:s;wallet[k]+=Math.floor(v*.5)}
  let stopped=t.kind==='tech'&&missingTech().includes(t.key)
  if(stopped)s.researchGoal=''
  s.tasks.splice(j,1);commit(stopped?'Auftrag abgebrochen und Forschungsziel entfernt.':'Auftrag abgebrochen.')
 }))).join('')+'<div class="tabs">'+button('Industrie','industry')+button('Bauen','infra')+button('Forschen','tech')+button('Arsenal','arsenal')+button('Flotten','fleet')+'</div>'
}
function finishTask(t){
 let k=t.key
 switch(t.kind){
 case 'refit':finishRefit(t);return
 case 'airfield':
  if(!s.w[k].owned){log('jet','Bauplatz verloren · '+t.name);return}
  s.air.fields[k]=(s.air.fields[k]||0)+1;s.tally.built++;break
 case 'airlift':addWing(s,'cargo');break
 case 'district':
  if(!s.w[k].owned){log('factory','Standort verloren · '+t.name);return}
  s.factory.sites[k]=t.extra;s.tally.built++;break
 case 'build':s.levels[k]++;s.tally.built++;if(k==='energy'||k==='health')gain({mood:k==='health'?6:4});break
 case 'tech':s.tech.push(k);break
 case 'weapon':mobilize(weaponList[k]);return
 case 'troops':gain({force:k});break
 case 'ship':s.fleets[t.extra].ships[k]++;break
 case 'base':
  if(!s.w[k].owned){log('shield','Bauplatz verloren · '+t.name);return}
  s.w[k].base=1;s.tally.built++;break
 case 'mine':
  if(!s.w[k.slice(0,3)].owned){log('gem','Gebiet verloren · '+t.name);return}
  s.mines[k]=(s.mines[k]||0)+1;s.tally.built++;break
 case 'assault':if(s.w[k]?.war&&ruler(t.extra)===k)log('military',launchOffensive(k,t.extra,true));else gain({gold:70});return
 }
 log(t.kind==='tech'?'science':'check',t.name+' abgeschlossen.')
}
function resolveAssault(id,goal,fallen){
 let w=s.w[id]
 if(goal!==id){
  release(goal,s.home);w.force=Math.max(4,Math.round(w.force*.85));armLoss(id);gain({heat:8,mood:-3});s.tally.win++;respond('invasion',id)
 }else annex(id,false)
 headline('flag',C[goal].n+' erobert · '+fallen+' Verluste.',goal,'player')
}
function accrue(){
 const cashflow=yields(),days=monthLength(),oldBalance=s.gold
 for(let k of ['gold','science','influence']){
  s.fraction[k]+=cashflow[k]/days
  const whole=Math.trunc(s.fraction[k]+Math.sign(s.fraction[k])*1e-8)
  s.fraction[k]-=whole
  if(k==='gold'&&s.gold+whole<0&&!s.defaulted){
   s.defaulted=true;gain({mood:-10,force:-15});log('coins','Zahlungsausfall! −10 Zufriedenheit, −15 Truppen.')
  }
  s[k]=Math.max(0,s[k]+whole)
 }
 treasuryDay(cashflow,days,s.gold-oldBalance)
}
function dayTick(){
 if(s.result)return
 s.world.alarm=[]
 accrue()
 s.days++;s.day++;programDay()
 checkRefits()
 let finished=s.tasks.filter(t=>t.due<=s.days)
 s.tasks=s.tasks.filter(t=>t.due>s.days)
 for(let t of finished)finishTask(t)
 pursueResearch();industrialDay()
 checkEnd()
 if(s.result)return
 // Distinct schedules keep economic, diplomatic and combat decisions independent.
 if(s.days%7===2){
  let states=empireIndex()
  diplomacyTick(states,true)
  commerce(states)
 }
 advanceForces();if(s.result)return
 battles()
 if(s.days%7===1){
  let states=empireIndex()
  for(let [i,x] of Object.entries(states))if((ids.indexOf(i)%4)===Math.floor(s.days/7)%4)invest(i,x)
 }
 if(s.day>monthLength()){
  s.day=1;s.defaulted=false;monthTick()
 }
 checkEnd()
}
function clockControls(){
 const stop=timeStops()
 $('#round').setAttribute('aria-disabled',String(windowPauses()))
 return '<div class="clockTop"><span class="liveState '+(stop?'frozen':'')+'">'+(stop?'Pause':'Echtzeit')+'</span><b class="reading">'+dayName()+'</b>'+button(icon('factory',14)+s.tasks.length+'/'+maxActions(),'projects','queueBtn','Laufende Projekte · P')+'</div>'+
 '<div class="speedControls">'+button(icon(stop?'run':'pause',18)+(windowPauses()?'Angehalten':stop?'Start':'Pause'),'toggle','primary',windowPauses()?'Die Zeit steht in diesem Fenster still.':'Leertaste',windowPauses())+
 [1,2,4,8].map(n=>button(n+'×','speed'+n,speed===n?'current':'','',windowPauses())).join('')+'</div><div class="monthLine"><i></i></div>'
}
function clockLabel(){
 const stop=timeStops()
 for(let el of document.querySelectorAll('.reading'))el.textContent=dayName()
 let line=$('.monthLine i')
 if(line)line.style.width=(100*(s.day-1+elapsed/1000)/monthLength())+'%'
 let pill=$('#liveClock')
 if(pill){
  pill.hidden=!page||['menu','save','help','restart','countries','start','end','quick'].includes(page)
  let label=(stop?'▶ Weiter':'Ⅱ Pause')+'  ·  '+dayName()+'  ·  '+speed+'×'
  if(pill.textContent!==label)pill.textContent=label
 }
}
function toggleTime(n){
 if(s.result||windowPauses())return
 if(n){speed=n;paused=false}else paused=!paused
 $('#round').innerHTML=clockControls();clockLabel()
}
function advance(ms){
 if(timeStops())return
 elapsed+=Math.max(0,Math.min(ms,500))*speed
 let changed=false,notice
 while(elapsed>=1000&&!timeStops()){
  elapsed-=1000
  dayTick()
  if(s.world.alarm.length)notice=s.world.alarm[0]
  changed=true
 }
 if(changed){
  if(elapsed>=1000)elapsed=0
  if(s.request&&(!independent(s.request.id)||s.w[s.request.id].war))s.request=null
  if(!independent(target)){
   const controller=ruler(target)
   if(['profile','army','spy','diplo'].includes(page)){
    page=''
    notice=C[target].n+' ist jetzt Teil von '+C[controller].n+'.'
   }
   target=independent(controller)?controller:other()[0]||s.home
  }
  if(!s.result&&page==='log'&&tab===0&&s.world.offers.length)notice=undefined
  if(!s.result&&page==='profile'&&target===s.home)page=''
  if(s.result||s.days%5===0||notice)storeGame()
  if(!page&&!$('#veil').hidden)render(true)
  else refreshTime()
  if(notice)toast(notice)
 }
 if(!changed&&!page&&ready&&(formations().some(u=>u.route||u.fight)||s.plans.some(p=>p.active)||s.air.wings.some(w=>w.order)))drawForces()
 clockLabel()
}
function refreshTime(){
 if(!s.result&&document.querySelector('button:active'))return
 if(!page&&!s.result){hud();schedule();return}
 // Do not interrupt a native dropdown or replace an element under the mouse mid-click.
 if(!s.result&&(document.activeElement?.id==='forceName'||document.activeElement?.tagName==='SELECT'||document.querySelector('#dialog button:active')))return
 let content=$('.content'),scroll=content?.scrollTop||0
 document.body.classList.add('tick')
 render(true)
 if($('.content'))$('.content').scrollTop=scroll
 document.body.classList.remove('tick')
}
function setupTime(){
 const label=document.createElement('button')
 label.id='liveClock';label.title='Anhalten oder fortsetzen · Leertaste';label.onclick=()=>toggleTime()
 $('#viewTools').appendChild(label)
 if(nativeHost){
  nativeHost.addEventListener('message',e=>{
   if(typeof e.data==='number')advance(e.data)
   if(e.data==='hide'){appHidden=true;storeGame();clockLabel()}
   if(e.data==='show'){appHidden=false;clockLabel()}
   if(e.data==='close'){storeGame();nativeHost.postMessage('closed')}
   if(e.data==='saveError')toast('Speicherdatei konnte nicht geschrieben werden.')
  })
  nativeHost.postMessage('ready')
 }else{
  let before=performance.now()
  setInterval(()=>{let now=performance.now();advance(now-before);before=now},100)
  window.addEventListener('pagehide',()=>storeGame())
 }
 gameReady=true;clockLabel()
}
