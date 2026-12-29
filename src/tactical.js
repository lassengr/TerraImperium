const forceCanvas=$('#forces'),ink=forceCanvas.getContext('2d')
let counterRects=[],orderTimer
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
 if(!formations()[i]||!strengthOf(formations()[i]))return
 if(editPlan)dropEditor()
 if(!commandMode)priorLayer=layer
 unitIndex=i;commandMode=true;layer=3
 show('')
 if(center){zoom=Math.max(zoom,6);focusOn(null,loc(ownUnit().pos))}
}
function handleOrders(k){
 if((k==='defend-unit'||k==='stop-unit'||k.startsWith('fleet-order-')||k.startsWith('posture-'))&&onDuty(ownUnit())){
  openForce(onDuty(ownUnit()));return true
 }
 if(plannerAction(k))return true
 if(editPlan&&['focus','map','countries','layers','command','standdown'].includes(k))dropEditor()
 if(operationOrder(k))return true
 if(k.startsWith('unit-')){chooseUnit(+k.slice(5));return true}
 if(k==='command'){
  if(!commandMode)priorLayer=layer
  commandMode=true;layer=3;unitIndex=-1;zoom=Math.max(zoom,5);show('');focusOn(s.home)
 }else if(k==='standdown'){
  if(commandMode)layer=priorLayer
  supplyOverlay=false
  commandMode=false;unitIndex=-1;show('')
 }else if(k==='war-room'){
  if(wars().length&&!s.w[target]?.war)target=wars()[0]
  show('army');changeTab(1)
 }else if(k==='stop-unit'){
  let u=ownUnit()
  if(!u.navy&&assignment(u)){openEditor(assignment(u));return}
  if(u.route?.air)toast('Ein Transport läuft bereits.')
  else {if(u.fight)retreat(u,true);else haltUnit(u);commit('Befehl aufgehoben.')}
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
function pointOrder(x,y,u){
 let p=unproject(x,y)
 if(p===null||!u)return
 let goal=regionAt(p)
 if(!u.navy){
  let id=hit(x,y)
  if(id&&id!==goal&&(!goal||tiles[id].length<40)){goal=id;p=centerCell(id)}
 }
 return [u,p,u.navy?'':goal]
}
function previewOrder(x,y){
 let panel=$('#tip'),u=drag?.unit>=0?formations()[drag.unit]:ownUnit()
 panel.hidden=true
 if(!u||u.fight||u.route?.air)return
 if(drag)delete drag.plan
 let pointer=drag,was=unitIndex
 orderTimer=setTimeout(()=>{
  if(page||drag!==pointer||was!==unitIndex)return
  let args=pointOrder(x,y,u)
  if(!args)return
  let plan=planCourse(...args),problem=typeof plan==='string'
  let dest=args[2]?C[args[2]].n:'Seeweg',info
  if(problem)info=plan
  else{
   let {route:r,price}=plan,n=r.steps.length-1
   info=(r.air?'Transport':r.enemy?'Angriff':u.navy?'Kurs':'Marsch')+' · '+n+(n===1?' Tag':' Tage')+(price?' · '+price+' Gold':'')
   if(pointer?.end){pointer.plan=plan.route;drawForces()}
  }
  panel.innerHTML='<b class="'+(problem?'bad':'gold')+'">'+u.name+' · '+dest+'</b><small>'+info+'</small>'
  panel.hidden=false
  panel.style.left=clamp(x+18,5,W-panel.offsetWidth-6)+'px'
  panel.style.top=clamp(y+20,5,H-panel.offsetHeight-6)+'px'
 },155)
}
function issueAt(x,y){
 let u=ownUnit(),args=pointOrder(x,y,u)
 if(!args)return
 let why=course(...args)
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
 if(page){
  $('#missions').hidden=false;$('#dossier').classList.remove('command')
  document.body.classList.remove('commanding','planning')
  return
 }
 $('#tools .panel').insertAdjacentHTML('beforeend',button(icon('military',20),commandMode?'standdown':'command','square battleToggle'+(commandMode?' active':''),'Verbände befehligen · B'))
 $('#missions').hidden=commandMode
 $('#dossier').classList.toggle('command',commandMode)
 document.body.classList.toggle('commanding',commandMode)
 strategicRibbon()
 if(commandMode)commandHud()
 document.body.classList.toggle('planning',!!editPlan)
 if(editPlan){$('nav').innerHTML=planRoster(currentPlan());$('#dossier').innerHTML=planPanel(currentPlan())}
 planBar();map.style.cursor=pen?'crosshair':'grab'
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
    if(f.axis)for(let [dx,dy] of dirs)if(depth.get(adjacent(p,dx,dy))>=index)segment(p,dx,dy)
    let [x,y,z]=plotCell(p)
    if(z>0&&x>-size&&x<W+size&&y>-size&&y<H+size)area.rect(x-size*.5,y-size*.5,size,size)
   }
   ctx.fill(area);ctx.restore()
   if(!f.axis)for(let p of line)for(let [x,y] of dirs)if(depth.get(adjacent(p,x,y))<index)segment(p,x,y)
  }else for(let edge of border)segment(...edge)
  ctx.strokeStyle='#270d0c';ctx.lineCap='round';ctx.lineWidth=5;ctx.stroke(rim)
  ctx.strokeStyle=col;ctx.lineWidth=2.7;ctx.stroke(rim)
  let [x,y,z]=plotCell(line[Math.floor(line.length/2)])
  if(z>.01){
   ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle'
   let caption=(f.ai?'⚔ ':f.loss===undefined?'▼ ':'▲ ')+Math.round(f.progress)+' %'
   ctx.fillStyle='#280f10ed';ctx.fillRect(x-25,y-22,50,19);ctx.fillStyle=col;ctx.fillText(caption,x,y-13)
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
 unitBoxes=[];counterRects=[];airMarkers=[]
 if(!s||layer===4&&!commandMode)return
 drawLogistics();drawPlans();drawMissionGoals()
 let units=formations(),placed=counterRects
 for(let a of units)if(a.route)drawRoute(a,a.navy?'#78dcff':a.route.enemy?'#ff8560':'#ffdc7f')
 function marker(p,label,col,navy,i=-1,active=false){
  let [ax,ay,z]=plotCell(p),u=units[i]
  if(z<.02||ax<0||ax>W||ay<0||ay>H)return
  if(u?.route){
   let r=u.route,first=r.path.indexOf(u.pos),last=r.path.indexOf(r.steps[r.index+1],first)
   let at=first+(last-first)*elapsed/1000,j=Math.floor(at),f=at-j
   if(j>=0&&j<r.path.length){
    let [x,y,t]=plotCell(r.path[j]),[b,c,q]=plotCell(r.path[Math.min(j+1,last)])
    if(t>0&&q>0){ax=x+(b-x)*f;ay=y+(c-y)*f}
   }
  }
  ink.font='700 12px Segoe UI';ink.textAlign='left';ink.textBaseline='middle'
  let half=Math.ceil(ink.measureText(label).width/2)+17
  let sign=navy||i===0?-1:1,far=zoom<3?48:32
  let x=ax+sign*(navy&&zoom<3?far+17:far),y=ay+(navy?(zoom<3?-52:-32):zoom<3?26:14)
  for(let n=0;n<10&&placed.some(b=>Math.abs(x-b.x)<half+b.half+4&&Math.abs(y-b.y)<29);n++)y+=navy?-30:30
  placed.push({x,y,half});if(i>=0)unitBoxes.push({x,y,half,i})
  ink.beginPath();ink.moveTo(ax,ay);ink.lineTo(x,y);ink.lineWidth=2.8;ink.strokeStyle='#03101f';ink.stroke();ink.strokeStyle=col;ink.lineWidth=1.2;ink.stroke()
  ink.beginPath();ink.arc(ax,ay,active?6:3.6,0,Math.PI*2);ink.fillStyle=col;ink.fill();ink.strokeStyle='#061020';ink.stroke()
  ink.save();ink.translate(x,y)
  let selected=i>=0&&i===unitIndex
  
  ink.beginPath();ink.roundRect(-half,-12,half*2,24,4)
  ink.fillStyle=selected?col:'#071625f5';ink.fill()
  ink.strokeStyle=selected?'white':col;ink.lineWidth=selected?2:1.2;ink.stroke();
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
 drawAirTraffic()
 if(drag?.plan)drawRoute({pos:drag.plan.path[0],route:drag.plan},drag.plan.enemy?'#ff785f':'#80ecc9')
 else if(drag?.end){
  ink.beginPath();ink.moveTo(drag.x,drag.y);ink.lineTo(...drag.end);ink.strokeStyle='#ffdc78';ink.setLineDash([5,4]);ink.stroke();ink.setLineDash([])
 }
}
