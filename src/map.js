const $=q=>document.querySelector(q),D=Math.PI/180
const space=$('#space'),planet=$('#planet'),map=$('#map'),ctx=map.getContext('2d'),bg=space.getContext('2d')
let W,H,X,Y,R,ratio,zoom=1,lon=13,lat=35,layer=0,labels=true,selected='DEU',hover='',drag=null,spinToken=0,dirty=false,paths={},markers=[],ready=false,coarse=false
const gl=planet.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false})
const photo=new Image(),cloud=new Image()
let weather=true
let gpu,cpu,pixels,tw,th
function initMap(){
 if(gl){
 let p=gl.createProgram()
 function shader(type,src){
 let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
 gl.attachShader(p,sh)
 }
 shader(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 uniform sampler2D earth;
 uniform sampler2D cloudTex;
 uniform float haze;
 uniform vec3 disk;
 uniform vec2 angle;
 void main(){
 vec2 q=(gl_FragCoord.xy-disk.xy)/disk.z;
 float d=length(q);
 if(d>1.) discard;
 float z=sqrt(max(0.,1.-d*d));
 float ca=cos(angle.y),sa=sin(angle.y);
 float u=.5+(angle.x+atan(q.x,ca*z-sa*q.y))/6.2831853;
 float v=.5-asin(clamp(sa*z+ca*q.y,-1.,1.))/3.14159265;
 vec3 c=texture2D(earth,vec2(u,v),-0.45).rgb;
 float cover=texture2D(cloudTex,vec2(u,v)).r*smoothstep(0.,.16,min(v,1.-v));
 float ocean=smoothstep(.02,.16,c.b-c.r);
 c=mix(c*vec3(.97,1.08,1.04)+vec3(.018,.035,.038),c*vec3(.62,1.06,1.08)+vec3(.0,.053,.085),ocean);
 float light=dot(vec3(q,z),normalize(vec3(-.5,.65,.82)));
 vec2 pole=vec2(cos(u*6.2831853),sin(u*6.2831853))*v;
 float ice=texture2D(cloudTex,vec2(.45,.63)+pole*vec2(1.7,3.4)).r;
 c=mix(c,vec3(.23,.44,.62)+ice*vec3(.54,.51,.4),1.-smoothstep(.002,.047+ice*.018,v));
 c=mix(c,vec3(.94,.965,1.),haze*cover*(.45+.32*ocean));
 c=mix(c,c*vec3(.39,.73,.87)+vec3(.013,.036,.048),ocean*.8);
 c*=.26+.84*smoothstep(-.55,.97,light);
 c+=vec3(.03,.24,.49)*pow(1.-z,2.)+vec3(.26,.64,.92)*pow(1.-z,7.);
 c+=vec3(.58,.8,.93)*pow(1.-z,3.)*pow(max(0.,dot(q,vec2(-.66,.75))),9.);
 gl_FragColor=vec4(c,1.);
 }`)
 gl.linkProgram(p);gl.useProgram(p)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 let a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 let img=photo
 if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<8192){img=document.createElement('canvas');img.width=4096;img.height=2048;img.getContext('2d').drawImage(photo,0,0,4096,2048)}
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.activeTexture(gl.TEXTURE1)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,cloud)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.uniform1i(gl.getUniformLocation(p,'cloudTex'),1)
 const haze=gl.getUniformLocation(p,'haze')
 gl.haze=haze
 gpu=()=>{gl.viewport(0,0,planet.width,planet.height);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform3f(gl.getUniformLocation(p,'disk'),X*ratio,planet.height-Y*ratio,R*ratio);gl.uniform2f(gl.getUniformLocation(p,'angle'),lon*D,lat*D);gl.drawArrays(gl.TRIANGLES,0,3)}
 }else{
 cpu=planet.getContext('2d');let c=document.createElement('canvas');c.width=tw=4096;c.height=th=2048
 let t=c.getContext('2d');t.drawImage(photo,0,0,tw,th);pixels=t.getImageData(0,0,tw,th).data
 }
 ready=true;resize()
}
function software(){
 let scale=1
 let w=Math.round(W*scale),h=Math.round(H*scale)
 if(planet.width!==w||planet.height!==h){planet.width=w;planet.height=h}
 let im=cpu.createImageData(w,h),b=im.data
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 let x=(i/scale-X)/R,y=(Y-j/scale)/R,z=1-x*x-y*y
 if(z<0)continue;z=Math.sqrt(z)
 let u=Math.floor((1.5+(lon*D+Math.atan2(x,ca*z-sa*y))/(2*Math.PI))*tw)&(tw-1),v=clamp(Math.floor((.5-Math.asin(sa*z+ca*y)/Math.PI)*th),0,th-1)
 let a=4*(u+v*tw),o=4*(j*w+i),l=.72+.48*(-x*.5+.65*y+z*.82),f=(1-z)**3
 b[o]=pixels[a]*l+42*f;b[o+1]=pixels[a+1]*l+14+125*f;b[o+2]=pixels[a+2]*l+20+200*f;b[o+3]=255
 }
 cpu.putImageData(im,0,0)
}
let seed=27
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function glow(c,x,y,r,color){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function stars(){
 seed=331
 bg.fillStyle='#020710';bg.fillRect(0,0,W,H)
 glow(bg,W*.19,H*.33,W*.54,'#103459');glow(bg,W*.86,H*.58,W*.43,'#0e2741')
 for(let i=0;i<1000;i++){
 let x=rnd()*W,y=H*(.9-x/W*.85)+(rnd()+rnd()-1)*H*.42
 glow(bg,x,y,10+rnd()*92,i%2?'#9c87a00c':'#459ad60c')
 }
 for(let i=0;i<W*H/260;i++){
 let x=rnd()*W,y=rnd()*H,r=rnd()**6*1.1+.2
 bg.fillStyle='rgba(190,220,255,'+(.15+rnd()*.8)+')';bg.fillRect(x,y,r,r)
 if(r>1.24){glow(bg,x,y,r*5,'#79bbff71');bg.fillStyle='#fff';bg.fillRect(x,y,1.25,1.25)}
 }
}
function resize(){
 W=innerWidth;H=innerHeight;ratio=Math.min(devicePixelRatio,1.65)
 for(let c of [map,space,planet,forceCanvas]){c.width=W*ratio;c.height=H*ratio}
 bg.setTransform(ratio,0,0,ratio,0,0);ctx.setTransform(ratio,0,0,ratio,0,0)
 X=W<850?W*.5:W*.437;Y=H*.526
 stars();draw()
}
const cart=(a,b)=>[Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)]
let sa,ca,so,co
const points={}
for(let id of ids){
 points[id]=geo[id].map(p=>p.map(r=>{
 let v=new Float32Array(r.length*1.5)
 for(let i=0,j=0;i<r.length;i+=2){let a=r[i]*D*.001,b=r[i+1]*D*.001;v[j++]=Math.cos(b)*Math.cos(a);v[j++]=Math.cos(b)*Math.sin(a);v[j++]=Math.sin(b)}
 return v
 }))
}
function project(a,b){
 let [x,y,z]=cart(a*D,b*D),k=x*co+y*so
 return [X+R*(y*co-x*so),Y-R*(z*ca-k*sa),z*sa+k*ca]
}
function pt(id){return project(C[id].x,C[id].y)}
function trace(id){
 let path=new Path2D(),visible=false
 for(let poly of points[id]){
 for(let ring of poly){
 let seen=false
 for(let j=0;j<ring.length;j+=3)if(ring[j+2]*sa+(ring[j]*co+ring[j+1]*so)*ca>0){seen=true;break}
 if(!seen)continue
 visible=true
 let px=1e6,py=1e6
 for(let j=0;j<ring.length;j+=3){
 let a=ring[j],b=ring[j+1],c=ring[j+2],k=a*co+b*so,x=b*co-a*so,y=k*sa-c*ca,z=c*sa+k*ca
 if(z<0){let l=Math.sqrt(x*x+y*y);x/=l;y/=l}
 x=X+x*R;y=Y+y*R
 if((x-px)**2+(y-py)**2<(coarse?3:.24))continue
 if(!j)path.moveTo(x,y);else path.lineTo(x,y);px=x;py=y
 }
 path.closePath()
 }
 }
 return visible?path:null
}
function circle(x,y,r,fill,stroke,width=1){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
}
function territory(id,emphasis){
 let p=paths[id];if(!p)return
 let root=ruler(id),w=s.w[root],self=w.owned,sel=id===selected,h=id===hover
 let col=self?'#ffbf39':w.war?'#f0503f':w.ally?'#2fe5af':w.trade?'#56dfff':null
 if(layer===4&&!emphasis)col=deposit(id,mode)?resources[mode][3]:'#081528'
 if(layer===5)col=self?s.factory.sites[id]?'#ffbf39':'#e18e46':'hsl(184 80% '+Math.min(72,13+industrialLevel(id)*5)+'%)'
 if(!self&&layer===1)col='hsl('+((ids.indexOf(root)*137)%360)+' 64% 61%)'
 if(layer===0&&!col&&root!==id)col='hsl('+((ids.indexOf(root)*137)%360)+' 65% 58%)'
 if(!col&&layer===2)col='hsl('+(w.rel*1.45)+' 75% 55%)'
 if(!self&&layer===3&&!commandMode)col='hsl('+(210-Math.min(210,defense(id)*2))+' 80% 56%)'
 if(commandMode&&layer===3)col=self?'#21c1b6':w.war?'#f25955':w.ally?'#78bcff':'#18314b'
 if(emphasis&&!self&&!w.war&&layer!==4&&layer!==1)col=sel?'#55deff':'#cdf4ff'
 if(col){
 ctx.globalAlpha=commandMode&&layer===3?(self?.54:w.war?.56:w.ally?.48:.45):emphasis?.55:layer===5?.73:layer===4?(deposit(id,mode)?.68:.32):self?.62:layer?.42:.29;ctx.fillStyle=col;ctx.fill(p,'evenodd');ctx.globalAlpha=1
 }
 ctx.lineJoin='round';ctx.lineWidth=emphasis?1.8:self?1.4:zoom>1.7?.9:.63
 ctx.strokeStyle=emphasis||self?(self?(commandMode?'#5effed':'#ffdf78'):w.war?'#ff796b':'#a2edff'):'rgba(183,225,249,.56)'
 
 ctx.stroke(p)
}
function draw(){
 if(!ready)return
 X=W<850?W*.5:W*(commandMode?.474:.437)
 R=Math.min(H*.386,W*(W<850?.42:.288))*zoom
 sa=Math.sin(lat*D);ca=Math.cos(lat*D);so=Math.sin(lon*D);co=Math.cos(lon*D)
 if(gl){gl.uniform1f(gl.haze,weather&&layer===0?.73*clamp(2-zoom,.15,1):0);gpu()}else software()
 ctx.clearRect(0,0,W,H)
 orbitalRing();mapReadout()
 ctx.save()
  circle(X,Y,R+.5,null,'#7fdcff',2.2);circle(X,Y,R,null,'#c8f7ff',1.25)
 ctx.clip()
 paths={}
 for(let id of ids){paths[id]=trace(id);if(id!=selected&&id!=hover)territory(id,false)}
 chartGrid()
 territory(selected,true);if(hover&&hover!=selected)territory(hover,true)
 let root=ruler(selected)
 function route(from,to,color,width){
  let [a,b,z]=pt(from),[x,y,q]=pt(to);if(z<=0||q<=0)return
  ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo((a+x)/2,(b+y)/2-Math.abs(a-x)*.28-15,x,y)
  ctx.setLineDash([6,3]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();ctx.setLineDash([])
  circle(x,y,3,color,'#142335')
 }
 for(let i of new Set([...allies(),...partners()]))if(layer!==4)route(s.home,i,s.w[i].war?'#ff715c':s.w[i].ally?'#65ffc3':'#75dfff',1.7)
 for(let e of relations()){
  if(!e.war&&layer===2&&(root===e.a||root===e.b))route(e.a,e.b,e.ally?'#60ffb5':'#63d5ff',2)
 }
 if(layer===1&&root!==s.home)for(let land of territoryOf(root))if(land!==root)route(root,land,'#fff2bb',1.4)
 drawFronts()
 ctx.restore()

 drawForces();labelMap()
}
function labelMap(){
 markers=[]
 const boxes=counterRects.map(({x,y,half})=>[x-half-4,y-15,x+half+4,y+15])
 let list=[...new Set([selected,s.home,...(layer===4?ids.filter(i=>deposit(i,mode)).sort((a,b)=>deposit(b,mode)-deposit(a,mode)):[]),...(layer===5?own():[]),...bases(),...wars(),...partners(),...['GBR','ESP','FRA','ITA','POL','TUR','RUS','EGY','DZA','NOR','SWE','UKR','IRN','SAU','MAR','ETH','KAZ','IND','CHN','USA','BRA','CAN','AUS','ZAF','JPN'],...ids.slice().sort((a,b)=>C[b].pop-C[a].pop)])]
 let scale=clamp(R/350,.85,1.28)
 for(let id of list){
 let [x,y,z]=pt(id),sel=id===selected,home=id==s.home,m=home||sel,w=s.w[id],important=m||w.base||w.war||w.trade
 if(z<(important?.01:.39)||x<-20||y<0||x>W+20||y>H)continue
 if(layer===4&&!m&&!deposit(id,mode))continue
 if(!important&&layer!==4&&(!labels||zoom<.8||zoom<1.75&&!list.slice(0,26).includes(id)))continue
 let t=({GBR:'Britannien',RUS:'Russland',COD:'DR Kongo',ARE:'Emirate'})[id]||C[id].n
 if(t.length>14)t=id;if(layer===1&&ruler(id)!==id)t+=' · '+ruler(id);if(layer===4&&deposit(id,mode))t+=" +"+deposit(id,mode)
 if(layer===5)t+=' · '+industrialLevel(id)
 let size=m?12:clamp(10*scale+Math.log2(zoom),9,14)
 ctx.font=(m?'700 ':'600 ')+size+'px "Segoe UI", sans-serif'
 ctx.textAlign='center';ctx.textBaseline='middle'
 let txt=t.toUpperCase().split('').join(' '),wid=ctx.measureText(txt).width+8
 let yy=y+(m?-32:13),h=m?52:24,top=m?yy-10:y-4
 if(!m&&boxes.some(([a,b,c,d])=>x+wid/2>a&&x-wid/2<c&&top+h>b&&top<d))continue
 boxes.push([x-wid/2-3,top-3,x+wid/2+3,top+h+3])
 let col=w.owned?'#ffd77c':w.war?'#ff9078':sel?'#86efff':'#ebf3f6'
 if(m){
 circle(x,y,12,'#071625',col,1.6);circle(x,y,15,null,col+'85')
 ctx.save();ctx.translate(x,y);ctx.beginPath()
 for(let j=0;j<10;j++){let a=Math.PI*j/5,r=j%2?3.5:8;ctx.lineTo(Math.sin(a)*r,-Math.cos(a)*r)}
 ctx.fillStyle=col;ctx.fill();ctx.restore()
 }else circle(x,y,w.base?5:2.5,w.base?'#f7ba4e':'#f1f8fe','#133040',1)
 markers.push([x,y,id])
 ctx.strokeStyle='rgba(4,13,22,.86)';ctx.lineWidth=3;ctx.lineJoin='round'
 ctx.strokeText(txt,x,yy);ctx.fillStyle=col;ctx.fillText(txt,x,yy)
 }
 if(!labels||coarse||layer>=4||zoom<1.6)return
 ctx.save()
 ctx.textAlign='left';ctx.textBaseline='middle'
 for(let [a,b,name,capital,population] of towns){
 if(!capital&&population<(editPlan?21000000:7500000)/(zoom**2))break
 let [x,y,z]=project(a,b)
 if(z<.28||x<0||x>W||y<0||y>H)continue
 ctx.font=(capital?'600 12':'11')+'px Segoe UI,sans-serif'
 let width=ctx.measureText(name).width+12
 if(boxes.some(([u,v,r,t])=>x+width>u&&x-6<r&&y+9>v&&y-9<t))continue
 boxes.push([x-6,y-9,x+width,y+9])
 if(capital)circle(x,y,5,'#182635','#ffdc90')
 circle(x,y,capital?2.5:2,capital?'#ffdc90':'#c3d6e5','#172530')
 ctx.strokeStyle='#071420d9';ctx.lineWidth=3;ctx.strokeText(name,x+8,y)
 ctx.fillStyle=capital?'#ffdd9c':'#dae6ed';ctx.fillText(name,x+8,y)
 }
 ctx.restore()
}
function schedule(){if(!dirty){dirty=true;requestAnimationFrame(()=>{dirty=false;draw()})}}
function focusOn(id,where=C[id]){
 let a=lon,b=lat,delta=((where.x-a+540)%360+360)%360-180,start=performance.now(),n=++spinToken
 function tick(t){
 if(spinToken!=n)return
 let f=clamp((t-start)/540,0,1),k=f*f*(3-2*f)
 lon=a+delta*k;lat=b+(where.y-b)*k;coarse=f<1;draw()
 if(f<1)requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
function hit(x,y){
 if((x-X)**2+(y-Y)**2>R**2)return ''
 for(let [a,b,i] of markers)if((x-a)**2+(y-b)**2<36)return i
 for(let i of ids)if(paths[i]&&ctx.isPointInPath(paths[i],x*ratio,y*ratio,'evenodd'))return i
 return ''
}
function magnify(k){zoom=clamp(zoom*k,.69,15);schedule()}
map.onwheel=e=>{e.preventDefault();if(stroke)return;magnify(Math.exp(-e.deltaY*.0015))}
map.onpointerdown=e=>{spinToken++;map.setPointerCapture(e.pointerId);$('#tip').hidden=true;if(beginStroke(e))return;drag={x:e.clientX,y:e.clientY,a:lon,b:lat,unit:e.button===0&&!editPlan&&!airPick&&!forceDesk.pick?hitUnit(e.clientX,e.clientY):-1,button:e.button};$('#tip').hidden=true}
map.onpointermove=e=>{
 let x=e.clientX,y=e.clientY
 if(extendStroke(e)){drawForces();return}
 if(editPlan&&!drag){map.style.cursor=pen?'crosshair':'grab';return}
 clearTimeout(orderTimer)
 if(drag){
 let dx=x-drag.x,dy=y-drag.y
 if(drag.unit>=0){if(Math.hypot(dx,dy)>4){drag.moved=true;drag.end=[x,y];previewOrder(x,y);drawForces()}return}
 if(Math.hypot(dx,dy)>3||drag.moved){drag.moved=true;coarse=true;hover='';lon=drag.a-dx*66/R;lat=clamp(drag.b+dy*66/R,-89,89);schedule()}
 }else{
 let ui=hitUnit(x,y),i=hit(x,y),t=$('#tip');t.hidden=!i
 if(forceDesk.pick){
  map.style.cursor='crosshair';hover=i;schedule()
  if(i){
   t.textContent=C[i].n+' · '+(missionTargetIssue(i)||(s.w[i].owned?'Gebiet sichern':'Angriff planen'))
   t.style.left=clamp(x+15,6,W-t.offsetWidth-6)+'px';t.style.top=clamp(y+17,6,H-t.offsetHeight-6)+'px'
  }
  return
 }
 if(airHover(x,y,i,ui,t))return
 if(ui>=0){t.hidden=false;t.textContent=formations()[ui].name+' · Ziehen oder anklicken';t.style.left=Math.min(x+15,W-215)+'px';t.style.top=(y+17)+'px';map.style.cursor='pointer';return}
 if(unitIndex>=0){map.style.cursor='crosshair';t.hidden=true;previewOrder(x,y);return}
 if(i){t.textContent=C[i].n+' · '+(ruler(i)!==i?C[ruler(i)].n+' · ':'')+(layer===5?'Industriestufe '+industrialLevel(i)+(s.w[i].owned&&s.factory.sites[i]?' · '+districtTypes[s.factory.sites[i]].name:''):layer===4?resources[mode][0]+' +'+deposit(i,mode):C[i].cap);t.style.left=Math.min(x+15,W-215)+'px';t.style.top=(y+17)+'px'}
 if(i!=hover){hover=i;map.style.cursor=i?'pointer':'grab';schedule()}
 }
}
map.oncontextmenu=e=>e.preventDefault()
map.onpointerup=e=>{
 clearTimeout(orderTimer);$('#tip').hidden=true
 if(endStroke(e))return
 if(editPlan){drag=null;coarse=false;schedule();return}
 if(drag?.unit>=0){
  chooseUnit(drag.unit,false)
  if(drag.moved)issueAt(e.clientX,e.clientY)
 }else if(drag&&!drag.moved){
  if(forceDesk.pick){let id=hit(e.clientX,e.clientY);drag=null;if(id)chooseMissionTarget(id);return}
  if(airClick(e.clientX,e.clientY)){drag=null;return}
  if(unitIndex>=0)issueAt(e.clientX,e.clientY)
  else {let id=hit(e.clientX,e.clientY);if(id){if(commandMode)handleOrders('standdown');selectCountry(id,false)}}
 }
 drag=null;coarse=false;schedule()
}
map.onpointercancel=()=>{stroke=null;clearTimeout(orderTimer);$('#tip').hidden=true;drag=null;coarse=false;schedule()}
map.onpointerleave=()=>{clearTimeout(orderTimer);$('#tip').hidden=true;hover='';schedule()}
window.addEventListener('resize',resize)
photo.src='data:image/jpeg;base64,'+surface;cloud.src='data:image/jpeg;base64,'+clouds
Promise.all([photo.decode(),cloud.decode()]).then(initMap)
