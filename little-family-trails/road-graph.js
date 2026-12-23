/* Approximate toy journeys over already visible OpenStreetMap road geometry.
   Not navigation: no traffic, turn restrictions, or real location tracking. */
const roadNodes=new Map(), maxRoadNodes=65000;
const routeCache=[], persistedRoutes=new Map();
// Only save default fictional destination pairs, never custom starting locations.
function demoRouteKey(a,b){const pointKey=p=>{const idx=defaultGeoPlaces.findIndex(q=>roadDistance(p,q)<90);return idx};const from=pointKey(a),to=pointKey(b);return from>=0&&to>=0&&from!==to?from+':'+to:null}
function readDemoRoutes(){try{const saved=JSON.parse(localStorage.getItem('little-family-trails-demo-routes-v1')||'[]');if(Array.isArray(saved))for(const [k,points] of saved.slice(-24)){if(/^\d:\d$/.test(k)&&Array.isArray(points)&&points.length>1&&points.length<=2500&&points.every(validGeo))persistedRoutes.set(k,points)}}catch{}}
function saveDemoRoute(a,b,points){const key=demoRouteKey(a,b);if(!key||points.length>2500)return;try{persistedRoutes.set(key,points);while(persistedRoutes.size>24)persistedRoutes.delete(persistedRoutes.keys().next().value);localStorage.setItem('little-family-trails-demo-routes-v1',JSON.stringify([...persistedRoutes]))}catch{}}
function cachedDemoRoute(a,b){if(!persistedRoutes.size)readDemoRoutes();const key=demoRouteKey(a,b);if(!key)return null;const rev=key.split(':').reverse().join(':');const direct=persistedRoutes.get(key),reverse=persistedRoutes.get(rev);const path=direct||reverse;if(!path)return null;$('routeCredit').hidden=false;return (direct?path:[...path].reverse()).map(q=>({...q}))}

let roadLastCollected=0,manualLastRequest=0,manualQueue=Promise.resolve(),manualQueued=0;
const roadKey=([lng,lat])=>Math.round(lng*1e5)+','+Math.round(lat*1e5);
function roadDistance(a,b){const cos=Math.cos((a.lat+b.lat)/2*Math.PI/180);return Math.hypot((a.lat-b.lat)*111320,(a.lng-b.lng)*111320*cos)}
function addRoadLine(line){let prev=null;for(const coord of line){const key=roadKey(coord);if(!roadNodes.has(key)){if(roadNodes.size>=maxRoadNodes){prev=null;continue}roadNodes.set(key,{lng:coord[0],lat:coord[1],links:new Map()})}const p=roadNodes.get(key);if(prev&&prev!==key){const q=roadNodes.get(prev),d=roadDistance(q,p);q.links.set(key,d);p.links.set(prev,d)}prev=key}}
function collectRoads(force=false){
 if(!gMode||!gMap||rasterMode||gMap.getZoom()<10)return;const now=performance.now();if(!force&&now-roadLastCollected<2000)return;roadLastCollected=now;
 const sources=gMap.getStyle()?.sources||{};for(const [id,source] of Object.entries(sources)){if(source.type!=='vector')continue;let features=[];try{features=gMap.querySourceFeatures(id,{sourceLayer:'transportation'})}catch{}
 for(const f of features){let p=f.properties||{};if(!['motorway','trunk','primary','secondary','tertiary','minor','service','residential','unclassified'].includes(p.class))continue;if(f.geometry.type==='LineString')addRoadLine(f.geometry.coordinates);else if(f.geometry.type==='MultiLineString')f.geometry.coordinates.forEach(addRoadLine)}
 }}
function nearestRoad(p){let best=null,d=Infinity;for(const [k,n] of roadNodes){const a=roadDistance(p,n);if(a<d){d=a;best=k}}return d<=300?best:null}
function localRoadPath(a,b){for(const path of routeCache){if(roadDistance(a,path[0])<300&&roadDistance(b,path.at(-1))<300)return path.map(q=>({...q}));if(roadDistance(b,path[0])<300&&roadDistance(a,path.at(-1))<300)return [...path].reverse().map(q=>({...q}))}if(typeof gMap!=='undefined'&&gMap)collectRoads(true);const start=nearestRoad(a),goal=nearestRoad(b);if(!start||!goal)return null;
 const dist=new Map([[start,0]]),prev=new Map(),heap=[[0,start]];
 function push(item){heap.push(item);let i=heap.length-1;while(i){let j=(i-1)>>1;if(heap[j][0]<=heap[i][0])break;[heap[j],heap[i]]=[heap[i],heap[j]];i=j}}
 function pop(){const out=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;while(true){let l=i*2+1,r=l+1,j=i;if(l<heap.length&&heap[l][0]<heap[j][0])j=l;if(r<heap.length&&heap[r][0]<heap[j][0])j=r;if(j===i)break;[heap[j],heap[i]]=[heap[i],heap[j]];i=j}}return out}
 let count=0;while(heap.length&&count++<maxRoadNodes*2){const [d,k]=pop();if(d!==dist.get(k))continue;if(k===goal){let path=[];for(let v=k;v;v=prev.get(v)){const n=roadNodes.get(v);path.push({lat:n.lat,lng:n.lng})}return path.reverse()}for(const [v,w] of roadNodes.get(k).links){const next=d+w;if(next<(dist.get(v)??Infinity)){dist.set(v,next);prev.set(v,k);push([next,v])}}}return null;
}
function manualRoadRoute(){return Promise.resolve(null)}
