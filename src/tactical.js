const forceCanvas=$('#forces'),ink=forceCanvas.getContext('2d')
let commandMode=false,unitIndex=-1,unitBoxes=[],priorLayer=0
const ownUnit=()=>formations()[unitIndex]
const hitUnit=(x,y)=>unitBoxes.find(b=>Math.abs(x-b.x)<b.half+2&&Math.abs(y-b.y)<14)?.i??-1
const plotCell=p=>{let a=loc(p);return project(a.x,a.y)}
function unproject(x,y){
 let u=(x-X)/R,v=(Y-y)/R,d=1-u*u-v*v
 if(d<0)return null
 let z=Math.sqrt(d)
 return cell(lon+Math.atan2(u,ca*z-sa*v)/D,Math.asin(clamp(sa*z+ca*v,-1,1))/D)
}
function chooseUnit(i,center=true){
 if(!strengthOf(formations()[i]))return
 if(!commandMode)priorLayer=layer
 unitIndex=i;commandMode=true;layer=3
 show('')
 if(center){zoom=Math.max(zoom,6);focusOn(null,loc(ownUnit().pos))}
}
function handleOrders(k){
 if(k.startsWith('unit-')){chooseUnit(+k.slice(5));return true}
 if(k==='command'){
  if(!commandMode)priorLayer=layer
  commandMode=true;layer=3;unitIndex=-1;zoom=Math.max(zoom,5);show('');focusOn(s.home)
 }else if(k==='standdown'){
  if(commandMode)layer=priorLayer
  commandMode=false;unitIndex=-1;show('')
 }else if(k==='stop-unit'){
  let u=ownUnit()
  if(u.route?.air)toast('Ein Transport läuft bereits.')
  else {if(u.fight)retreat(u);else haltUnit(u);commit('Befehl aufgehoben.')}
 }else if(k.startsWith('front-')){
  let goal=k.slice(6);unitIndex=-1;zoom=Math.max(6,zoom);focusOn(goal);show('')
 }else if(k==='defend-unit'){
  let u=ownUnit();u.order=(u.order+1)%3;commit(fleets[u.order])
 }else {
  if(['focus','map','countries','layers'].includes(k)){unitIndex=-1;commandMode=false}
  return false
 }
 return true
}
function issueAt(x,y){
 let p=unproject(x,y),u=ownUnit()
 if(p===null||!u)return
 let goal=regionAt(p)
 if(!u.navy){
  let id=hit(x,y)
  if(id&&id!==goal&&(!goal||tiles[id].length<40)){goal=id;p=centerCell(id)}
 }
 let why=course(u,p,u.navy?'':goal)
 if(why)return toast(why)
 let r=u.route
 commit(u.name+' · '+(r.air?'Transport':r.enemy?'Offensive':u.navy?'Kurs gesetzt':'Marsch')+' · '+(r.steps.length-1)+' Tage')
}
function orderName(u){
 let v=u.route
 if(v)return (v.air?'Transport':u.navy?'Auf See':v.enemy?'Angriff':'Marsch')+' · '+(v.steps.length-v.index-1)+' T.'
 if(u.fight)return 'Gefecht · '+u.fight
 if(u.navy)return Object.values(s.patrols).some(t=>t.hp>0&&t.battle&&distance(loc(u.pos),loc(t.pos))<320)?'Seegefecht':fleets[u.order]
 return 'Bereit · '+regionAt(u.pos)
}
function tacticalHud(){
 $('#tools .panel').insertAdjacentHTML('beforeend',button(icon('military',20),commandMode?'standdown':'command','square battleToggle'+(commandMode?' active':''),'Verbände befehligen · B'))
 $('#missions').hidden=commandMode
 $('#dossier').classList.toggle('command',commandMode)
 if(!commandMode)return
 let u=ownUnit()
 let list=formations().map((a,i)=>strengthOf(a)?button(icon(a.navy?'ship':'tank',20)+'<span class="grow">'+a.name+'<small>'+orderName(a)+'</small></span><b>'+strengthOf(a)+'</b>','unit-'+i,'unitRow'+(i===unitIndex?' selected':'')+(a.navy?' navy':''),'Verband zentrieren'):'').join('')
 let land=u&&!u.navy&&!u.route?.air?regionAt(u.pos):''
 let status=u?'<section class="orders"><div class="between"><b>'+(u.navy?'Rumpf':'Moral')+' '+(u.navy?u.hull:u.morale)+' %</b><span>'+(land?C[land].n:u.navy?'Marine':'Transport')+'</span></div>'+meter(u.navy?u.hull:u.morale)+
 (u.navy?button(fleets[u.order]+' ↻','defend-unit','btn full','Auftrag wechseln'):'')+
 (u.route||u.fight?button(u.fight?'Zurückziehen':'Anhalten','stop-unit','btn full','',u.route?.air):'')+'</section>':''
 let lines=[...Object.values(s.fronts),...Object.values(s.defenses).filter(f=>f.progress>0)]
 let battles=lines.map(f=>button('<div class="between"><b>'+C[f.goal].n+'</b><strong>'+Math.floor(f.progress)+' %</strong></div>'+meter(f.progress)+'<small>'+(f.loss===undefined?'Abwehr · '+f.guard+' gegen '+f.power:'Angriff · '+f.power+' gegen '+f.guard+' · −'+f.loss)+'</small>','front-'+f.goal,'lineRow'+(f.loss===undefined?' enemy':''))).join('')
 let info=!u?'Verband auswählen oder ein Symbol auf dem Globus ziehen.':u.fight?'Die Armee rückt mit der Front vor. Schicke Verstärkung oder ziehe dich zurück.':u.navy?'Auf See klicken, um Kurs zu setzen. Einsatzgruppen unterstützen Angriffe an der Küste.':'Ziel auf der Karte anklicken. Ein Angriff kostet 35 Gold. Verbündete gewähren Durchmarsch.'
 $('#dossier').innerHTML='<div class="fieldTitle" style="'+picture(5)+'"><small>OBERKOMMANDO</small><h2>Verbände</h2>'+button('×','standdown','square','Befehle schließen · Esc')+'</div><div class="roster">'+list+status+(battles?'<h3>Fronten</h3>'+battles:'')+'<p>'+info+'</p>'+button('Kriegsführung','army','btn full')+'</div>'
}
// Render actual boundaries between occupied and defending cells onto the globe.
function drawFronts(){
 let fronts=[...Object.values(s.fronts),...Object.values(s.defenses).filter(f=>f.progress>0)]
 if(layer===3)for(let {war:f} of relations())if(f)fronts.push({goal:f.goal,origin:centerCell(f.from),progress:clamp(f.score*100/3),ai:true})
 for(let f of fronts){
  if(!paths[f.goal])continue
  let {rows,index,line,border,dirs,depth}=lineAt(f)
  let col=f.ai?'#fa9648':f.loss===undefined?'#ff5749':'#ffce61'
  let rim=new Path2D()
  function segment(p,dx,dy){
   let a=loc(p),step=.5/navScale
   let [x,y,z]=project(a.x+(dx+dy)*step,a.y+(-dy+dx)*step)
   let [b,c,t]=project(a.x+(dx-dy)*step,a.y+(-dy-dx)*step)
   if(z>0&&t>0){rim.moveTo(x,y);rim.lineTo(b,c)}
  }
  ctx.save()
  if(index){
   ctx.save();ctx.clip(paths[f.goal],'evenodd')
   ctx.fillStyle=col+'5c'
   let area=new Path2D(),size=R*D/navScale+1
   for(let j=0;j<index;j++)for(let p of rows[j]){
    let [x,y,z]=plotCell(p)
    if(z>0&&x>-size&&x<W+size&&y>-size&&y<H+size)area.rect(x-size*.5,y-size*.5,size,size)
   }
   ctx.fill(area);ctx.restore()
   for(let p of line)for(let [x,y] of dirs)if(depth.get(adjacent(p,x,y))<index)segment(p,x,y)
  }else for(let edge of border)segment(...edge)
  ctx.strokeStyle='#270d0c';ctx.lineCap='round';ctx.lineWidth=5;ctx.stroke(rim)
  ctx.strokeStyle=col;ctx.lineWidth=2.7;ctx.shadowColor=col;ctx.shadowBlur=6;ctx.stroke(rim)
  let [x,y,z]=plotCell(line[Math.floor(line.length/2)])
  if(z>.01){
   ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle'
   let caption=(f.ai?'⚔ ':f.loss===undefined?'▼ ':'▲ ')+Math.round(f.progress)+' %'
   ctx.fillStyle='#280f10ed';ctx.fillRect(x-25,y-22,50,19);ctx.shadowBlur=0;ctx.fillStyle=col;ctx.fillText(caption,x,y-13)
  }
  ctx.restore()
 }
}
function drawRoute(u,col){
 let r=u.route,path=r.path,last=false
 ink.beginPath()
 for(let j=Math.max(0,path.indexOf(u.pos));j<path.length;j++){
  let [x,y,z]=plotCell(path[j])
  if(z>0){if(last)ink.lineTo(x,y);else ink.moveTo(x,y)}
  last=z>0
 }
 ink.strokeStyle='#061320';ink.lineWidth=4;ink.stroke()
 ink.setLineDash([6,4]);ink.lineDashOffset=-elapsed/100;ink.strokeStyle=col;ink.lineWidth=2;ink.stroke();ink.setLineDash([])
 let [x,y,z]=plotCell(path.at(-1))
 if(z>0){ink.beginPath();ink.arc(x,y,7,0,Math.PI*2);ink.stroke()}
}
function drawForces(){
 ink.setTransform(ratio,0,0,ratio,0,0);ink.clearRect(0,0,W,H)
 unitBoxes=[]
 if(!s||layer===4&&!commandMode)return
 let units=formations(),placed=[]
 for(let a of units)if(a.route)drawRoute(a,a.navy?'#78dcff':a.route.enemy?'#ff8560':'#ffdc7f')
 function marker(p,label,col,navy,i=-1,active=false){
  let [ax,ay,z]=plotCell(p),u=units[i]
  if(z<.02||ax<0||ax>W||ay<0||ay>H)return
  if(u?.route){
   let [tx,ty,tz]=plotCell(u.route.steps[u.route.index+1])
   if(tz>0){ax+=(tx-ax)*elapsed/1000;ay+=(ty-ay)*elapsed/1000}
  }
  ink.font='700 12px Segoe UI';ink.textAlign='left';ink.textBaseline='middle'
  let half=Math.ceil(ink.measureText(label).width/2)+17
  let sign=navy||i===0?-1:1,far=zoom<3?48:32
  let x=ax+sign*far,y=ay+(navy?-32:zoom<3?22:14)
  for(let n=0;n<10&&placed.some(b=>Math.abs(x-b.x)<half+b.half+4&&Math.abs(y-b.y)<29);n++)y+=navy?-30:30
  placed.push({x,y,half});if(i>=0)unitBoxes.push({x,y,half,i})
  ink.beginPath();ink.moveTo(ax,ay);ink.lineTo(x,y);ink.lineWidth=2.8;ink.strokeStyle='#03101f';ink.stroke();ink.strokeStyle=col;ink.lineWidth=1.2;ink.stroke()
  ink.beginPath();ink.arc(ax,ay,active?6:3.6,0,Math.PI*2);ink.fillStyle=col;ink.fill();ink.strokeStyle='#061020';ink.stroke()
  ink.save();ink.translate(x,y)
  let selected=i>=0&&i===unitIndex
  ink.shadowColor=active?'#ff5835':selected?col:'#000';ink.shadowBlur=active?12:6
  ink.beginPath();ink.roundRect(-half,-12,half*2,24,4)
  ink.fillStyle=selected?col:'#071625f5';ink.fill()
  ink.strokeStyle=selected?'white':col;ink.lineWidth=selected?2:1.2;ink.stroke();ink.shadowBlur=0
  ink.fillStyle=ink.strokeStyle=selected?'#021526':col
  ink.fillText(label,-half+24,0)
  ink.translate(-half+5,-6)
  if(navy){
   ink.fillRect(4,3,7,3);ink.fillRect(6,0,2,4)
   ink.beginPath();ink.moveTo(0,7);ink.lineTo(15,7);ink.lineTo(11,11);ink.lineTo(3,11);ink.closePath();ink.fill()
  }else{
   ink.strokeRect(0,1.5,14,9);ink.beginPath();ink.moveTo(0,1.5);ink.lineTo(14,10.5);ink.moveTo(14,1.5);ink.lineTo(0,10.5);ink.stroke()
  }
  ink.restore()
 }
 for(let [i,u] of units.entries())if(strengthOf(u))marker(u.pos,String(strengthOf(u)),u.navy?'#75e0ff':'#ffda82',!!u.navy,i,!!u.fight)
 for(let id of wars()){
  let t=s.patrols[id],f=Object.values(s.fronts).find(f=>f.enemy===id)||s.defenses[id]
  if(t?.hp>0)marker(t.pos,String(t.hp),'#ff8777',true,-1,t.battle)
  if(f)marker(linePosition(f,centerCell(id)),id+' '+s.w[id].force,'#ff8673',false,-1,f.progress>0)
 }
 if(drag?.end){
  ink.beginPath();ink.moveTo(drag.x,drag.y);ink.lineTo(...drag.end);ink.strokeStyle='#ffdc78';ink.setLineDash([5,4]);ink.stroke();ink.setLineDash([])
 }
}
