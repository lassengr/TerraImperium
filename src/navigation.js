// The navigation mesh is derived from the same country polygons as the globe.
const nx=360*navScale,ny=180*navScale,seaGrid=new Uint8Array(nx*ny)
const tiles=Object.fromEntries(ids.map(i=>[i,[]]))
{
 let k=0
 for(let j=0;j<navRuns.length;j+=2){
  let n=navRuns[j],v=navRuns[j+1]
  seaGrid.fill(v,k,k+n)
  if(v&&v<255)for(let i=k;i<k+n;i++)tiles[navKeys[v]].push(i)
  k+=n
 }
}
const regionAt=p=>navKeys[seaGrid[p]]||''
const loc=p=>({x:(p%nx+.5)/navScale-180,y:90-(Math.floor(p/nx)+.5)/navScale})
const cell=(x,y)=>clamp(Math.floor((90-y)*navScale),0,ny-1)*nx+((Math.floor((x+180)*navScale)%nx)+nx)%nx
const wrapX=d=>d>nx/2?d-nx:d<-nx/2?d+nx:d
const adjacent=(p,x,y)=>p+nx*y+x+(x<0&&p%nx===0?nx:x>0&&p%nx===nx-1?-nx:0)
function nearestCell(p,predicate){
 if(predicate(p))return p
 for(let r=1;r<=nx/2;r++){
  let best=-1,score=Infinity
  for(let i=-r;i<=r;i++){
   if(i*i>=score)continue
   for(let j=0;j<4;j++){
    let q=p%nx+(j<2?i:j===2?-r:r)
    q=(q+nx)%nx+(Math.floor(p/nx)+(j>=2?i:j===0?-r:r))*nx
    if(q>=0&&q<seaGrid.length&&predicate(q)){best=q;score=i*i;break}
   }
  }
  if(best!==-1)return best
 }
 return -1
}
const portAt=p=>nearestCell(p,q=>seaGrid[q]===0)
const centerCell=(i,x=C[i].x,y=C[i].y)=>nearestCell(cell(x,y),q=>regionAt(q)===i)
const friendly=p=>!!regionAt(p)&&(s.w[regionAt(p)].owned||s.w[ruler(regionAt(p))].ally)
// A* wraps across the date line. Traversability is recalculated when alliances change.
function findPath(from,to,allowed){
 if(from===to)return [from]
 const closed=new Set(),cost=new Map([[from,0]]),parent=new Map(),heap=[[0,from]]
 const factor=Math.max(.22,Math.cos(loc(to).y*Math.PI/180))
 const h=p=>Math.hypot(wrapX(to%nx-p%nx)*factor,Math.floor(to/nx)-Math.floor(p/nx))
 function add(key,p){
  let i=heap.length
  while(i>0){let j=(i-1)>>1;if(heap[j][0]<=key)break;heap[i]=heap[j];i=j}
  heap[i]=[key,p]
 }
 while(heap.length&&closed.size<420000){
  let p=heap[0][1],tail=heap.pop()
  if(heap.length){
   let i=0
   while(2*i+1<heap.length){
    let j=2*i+1
    if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++
    if(heap[j][0]>=tail[0])break
    heap[i]=heap[j];i=j
   }
   heap[i]=tail
  }
  if(closed.has(p))continue
  if(p===to){
   let path=[p]
   while(p!==from){p=parent.get(p);path.push(p)}
   return path.reverse()
  }
  closed.add(p)
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
   let q=adjacent(p,x,y)
   if(closed.has(q)||!allowed(q))continue
   let c=cost.get(p)+Math.hypot(x*factor,y)
   if(c>=(cost.get(q)??Infinity))continue
   cost.set(q,c);parent.set(q,p);add(c+h(q)*1.24,q)
  }
 }
 return null
}
// A transport follows the great circle, including paths across the date line.
function transportPath(a,b){
 let u=loc(a),v=loc(b),n=Math.ceil(distance(u,v)/14),rad=Math.PI/180
 let vector=p=>[Math.cos(p.y*rad)*Math.cos(p.x*rad),Math.cos(p.y*rad)*Math.sin(p.x*rad),Math.sin(p.y*rad)]
 let l=vector(u),r=vector(v),omega=distance(u,v)/6371,out=[a]
 for(let j=1;j<n;j++){
  let t=j/n,[x,y,z]=l.map((w,k)=>w*Math.sin((1-t)*omega)+r[k]*Math.sin(t*omega))
  out.push(cell(Math.atan2(y,x)/rad,Math.atan2(z,Math.hypot(x,y))/rad))
 }
 out.push(b);return out
}
// Cache static front geometry outside campaign saves. Each wave is a real row of cells
// reached from the shared frontier, or the nearest landing point for an overseas war.
const frontCache=new Map()
function terrainFront(goal,origin,axis){
 const key=goal+origin+(axis?.length?'/'+axis.join(','):'')
 if(frontCache.has(key))return frontCache.get(key)
 let rows=[],depth=new Map(),queue=[],border=[],all=tiles[goal],start=all[0],min=Infinity
 const dirs=[[-1,0],[1,0],[0,-1],[0,1]]
 function seed(p,d){if(!depth.has(p)){depth.set(p,d);queue.push(p);(rows[d]??=[]).push(p)}}
 for(let p of all){
  let d=Math.hypot(wrapX(p%nx-origin%nx),Math.floor(p/nx)-Math.floor(origin/nx))
  if(d<min){start=p;min=d}
  for(let [x,y] of dirs)if(regionAt(adjacent(p,x,y))===regionAt(origin)&&regionAt(origin)!==goal){
   if(!axis?.length||gridGap(p,origin)<7){border.push([p,x,y]);seed(p,0)}
  }
 }
 if(!queue.length){seed(start,0);for(let [x,y] of dirs)if(regionAt(adjacent(start,x,y))!==goal)border.push([start,x,y])}
 for(let j=0;j<queue.length;j++){
  let p=queue[j]
  for(let [x,y] of dirs){
   let q=adjacent(p,x,y)
   if(regionAt(q)===goal)seed(q,depth.get(p)+1)
  }
 }
 // Disconnected islands follow the nearest wave by geographic distance.
 let length=rows.length
 for(let p of all)if(!depth.has(p))seed(p,Math.min(length-1,Math.floor(distance(loc(p),loc(start))/14)))
 // Moving along the planned axis is faster than clearing its flanks.
 if(axis?.length>1){
  let lane=new Map()
  for(let i=0;i<axis.length;i++)for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++){
   let p=axis[i]+x+y*nx,d=Math.hypot(x,y)
   if(d<=6&&depth.has(p))lane.set(p,Math.max(lane.get(p)||0,1-d/7))
  }
  let waves=[]
  for(let [p,d] of depth){
   let wave=Math.floor(d*(1-.46*(lane.get(p)||0)))
   ;(waves[wave]??=[]).push(p)
  }
  rows=waves.filter(Boolean)
  rows.forEach((row,j)=>row.forEach(p=>depth.set(p,j)))
 }
 let data={rows,depth,border,dirs}
 if(frontCache.size>=24)frontCache.delete(frontCache.keys().next().value)
 frontCache.set(key,data)
 return data
}
function lineAt(f){
 let data=terrainFront(f.goal,f.origin,f.axis)
 let index=Math.min(data.rows.length-1,Math.floor(data.rows.length*f.progress/100))
 return {...data,index,line:data.rows[index]}
}
function linePosition(f,at){
 let {line}=lineAt(f),winner=line[0],best=Infinity
 let waypoint=f.axis?.[Math.min(f.axis.length-1,Math.floor(f.axis.length*f.progress/64))]
 for(let p of line){
  let d=distance(loc(at),loc(p))+(waypoint!=null?distance(loc(waypoint),loc(p))*.84:0)
  if(d<best){best=d;winner=p}
 }
 return winner
}
