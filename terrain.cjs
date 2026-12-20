// Rasterize Natural Earth polygons by scanline, preserving holes, islands and shared borders.
const fs=require('fs')
const {C,geo}=new Function(fs.readFileSync('data/packed.js','utf8')+';return {C,geo}')()
const keys=['',...Object.keys(C).sort()],scale=8,W=360*scale,H=W/2,N=W*H
const grid=new Uint8Array(N)
function index(x,y){return Math.floor((90-y)*scale)*W+Math.floor((180+x)*scale)}
for(let n=1;n<keys.length;n++){
 for(let poly of geo[keys[n]]){
  const spans=new Map()
  for(let ring of poly){
   for(let j=2;j<ring.length;j+=2){
    let x1=(180+ring[j-2]/1000)*scale,y1=(90-ring[j-1]/1000)*scale
    let x2=(180+ring[j]/1000)*scale,y2=(90-ring[j+1]/1000)*scale
    for(let y=Math.ceil(Math.min(y1,y2)-.5);y<Math.max(y1,y2)-.5;y++){
     if(!spans.has(y))spans.set(y,[])
     spans.get(y).push(x1+(x2-x1)*(y+.5-y1)/(y2-y1))
    }
   }
  }
  for(let [y,sp] of spans){
   sp.sort((a,b)=>a-b)
   for(let j=0;j+1<sp.length;j+=2)grid.fill(n,y*W+Math.ceil(sp[j]-.5),y*W+Math.ceil(sp[j+1]-.5))
  }
 }
}
grid.fill(255,155*scale*W)
// Preserve navigable channels narrower than a grid cell.
for(let route of [
 [[-80,8],[-79.56,8.92],[-79.91,9.3],[-79.9,9.65]],
 [[32.32,31.5],[32.34,30.6],[32.57,29.9],[33.1,28.7]],
 [[-6.1,35.9],[-5.48,35.98],[-5.1,36.03]],
 [[10.5,56],[11,55.25],[10.9,54.68],[12.35,54.62],[13.2,55.1]],
 [[25.9,39.8],[26.4,40.17],[27.2,40.5],[28.93,40.93],[29.1,41.25],[29,41.6]],
 [[42.7,13.2],[43.45,12.58],[44.5,12.25]],
 [[103.25,1.27],[104,1.2],[104.7,1.33]],
 [[50.9,26.8],[55,26.6],[56.6,26.5],[57.5,25.9]]
]){
 for(let j=1;j<route.length;j++){
  const [x,y]=route[j-1],[u,v]=route[j]
  for(let i=0;i<=120;i++)grid[index(x+(u-x)*i/120,y+(v-y)*i/120)]=0
 }
}
let count=new Uint32Array(256)
for(let t of grid)count[t]++
for(let i=1;i<keys.length;i++)if(!count[i]){
 let {x,y}=C[keys[i]]
 grid[index(x,y)]=i
}
let queue=new Int32Array(N),front=0,end=0
function mark(i){if(i>=0&&i<N&&!grid[i]){grid[i]=254;queue[end++]=i}}
mark(index(-30,20))
while(front<end){
 let i=queue[front++]
 for(let j of [-W,0,W]){mark(i+j);mark(i+j+1);mark(i+j-1)}
}
let runs=[],start=0
for(let i=0;i<=N;i++){
 if(grid[i]===254)grid[i]=0
 else if(!grid[i])grid[i]=255
 if(grid[i]!==grid[start]||i===N){runs.push(i-start,grid[start]);start=i}
}
console.log('Ocean',end,'RLE',runs.length)
fs.writeFileSync('data/routes.js','const navScale='+scale+',navKeys='+JSON.stringify(keys)+',navRuns='+JSON.stringify(runs)+';')
