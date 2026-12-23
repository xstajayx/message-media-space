/* Key-free OpenFreeMap adapter. Maps and routes are simulated. */
let gMap=null,gOverlay=null,gMode=false,gLoading=false,gRoutes=null,gLastFollow=0,gLine=null,gEpoch=0,gStyle='liberty',gFollowing=false,placement=null;
const geoPlaces=[
{lat:52.9231,lng:-1.4819},{lat:52.9392,lng:-1.4784},{lat:52.9383,lng:-1.5021},
{lat:52.9175,lng:-1.4754},{lat:52.9078,lng:-1.5032},{lat:52.9341,lng:-1.4598},
{lat:52.9179,lng:-1.4489},{lat:52.9267,lng:-1.4693},{lat:52.9224,lng:-1.4773},{lat:52.9105,lng:-1.5151}
];
const defaultGeoPlaces=geoPlaces.map(p=>({...p}));
const validGeo=v=>v&&Number.isFinite(v.lat)&&Number.isFinite(v.lng)&&Math.abs(v.lat)<=85&&Math.abs(v.lng)<=180;
// Custom locations are session-only on the shared public hosting origin.
const northPole={lat:85,lng:0}; // Web Mercator cannot display latitude 90.
const santaStops=[
[0,85,0,'North Pole'],[1,64,169,'Far East'],[3,-36,174,'New Zealand'],[5,-34,151,'Australia'],[7,35,139,'Japan'],[9,13,101,'Southeast Asia'],[11,28,77,'India'],[13,25,55,'Middle East'],[15,-26,28,'Africa'],[17,48,11,'Europe'],[18,52,-1,'United Kingdom'],[20,-23,-46,'South America'],[22,40,-74,'North America'],[23.5,65,-150,'Alaska'],[24,85,0,'North Pole']
];
const santaClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'});
function santaPosition(date=new Date()){
 const v=Object.fromEntries(santaClock.formatToParts(date).map(p=>[p.type,Number(p.value)]));
 if(v.month!==12||v.day!==24)return {...northPole,label:'North Pole',flying:false};
 const h=v.hour+v.minute/60+v.second/3600;let k=santaStops.findIndex(s=>s[0]>h);if(k<1)k=1;const a=santaStops[k-1],b=santaStops[k],f=(h-a[0])/(b[0]-a[0]);const delta=((b[2]-a[2]+540)%360)-180;
 return {lat:a[1]+(b[1]-a[1])*f,lng:((a[2]+delta*f+540)%360)-180,label:'Flying to '+b[3],flying:true};
}
function santaStatus(){return santaPosition().label}
function cancelPlacement(){placement=null;map.classList.remove('placing');$('placementHelp').hidden=true}
function startPlacement(type,index){if(!gMode)return;gFollowing=false;placement={type,index};map.classList.add('placing');$('placementText').textContent=type==='place'?'Tap the new location for '+places[index].name:type==='person'?'Tap where '+people[index].name+' should be':'Tap a destination for '+people[index].name;$('placementHelp').hidden=false;updateUI()}
function handlePlacement(e){
 if(!placement||!e.lngLat)return;const point={lat:e.lngLat.lat,lng:((e.lngLat.lng+540)%360)-180}, {type,index}=placement;if(!validGeo(point))return;
 cancelPlacement();
 if(type==='place'){geoPlaces[index]=point;for(const p of people)if(!p.santa&&p.at===index&&!moving(p)&&!p.gAtName){p.geo={...point};p.wait=90}mapMessage(places[index].name+' updated.');notifyText('📍 '+places[index].name+' moved!')}
 else if(type==='person'){const p=people[index];if(gameReady)cancelMission(p);p.gRequest++;p.gPending=false;p.gRoute=[];p.gFull=[];p.geo=point;p.gAtName='Map location';p.wait=120;notifyText('📍 '+p.name+' placed!')}
 else googleTrip(people[index],-1,point,true);
 updateUI();drawGoogleLines();
}
function notifyText(message){$('toast').textContent=message;$('toast').hidden=false;toastUntil=performance.now()+4000}
function drawGoogleLines(){
 if(!gMode)return;if(rasterMode){drawRasterLines();return}if(!gMap.getSource('little-family-trails-routes'))return;
 const features=[];function add(p,route,history=false,dashed=false){if(route?.length>1)features.push({type:'Feature',geometry:{type:'LineString',coordinates:route.map(q=>[q.lng,q.lat])},properties:{color:p.color,width:history?3:selected===p.i?6:3,opacity:history?.25:selected===p.i?1:.55,dashed}})}
 for(const p of people){if(!p.enabled)continue;if(selected===p.i)for(const h of p.gHistory||[])add(p,h,true,true);const route=p.santa?(santaPosition().flying&&selected===p.i?santaStops.map(s=>({lat:s[1],lng:s[2]})):[]):p.gFull||[];add(p,route,false,!!p.gApprox)}
 gMap.getSource('little-family-trails-routes').setData({type:'FeatureCollection',features});
}
function routeLayer(){if(rasterMode){drawRasterLines();return}if(!gMap.getSource('little-family-trails-routes')){gMap.addSource('little-family-trails-routes',{type:'geojson',data:{type:'FeatureCollection',features:[]}});for(const dashed of [false,true])gMap.addLayer({id:'little-family-trails-route-'+(dashed?'dash':'line'),type:'line',source:'little-family-trails-routes',filter:['==',['get','dashed'],dashed],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':['get','color'],'line-width':['get','width'],'line-opacity':['get','opacity'],...(dashed?{'line-dasharray':[2,2]}:{})}})}drawGoogleLines()}
function showGoogleJourney(){
 const p=people[selected];if(!gMode||!p)return;const path=p.santa?santaStops.map(s=>({lat:s[1],lng:s[2]})):p.gFull;
 if(!path?.length){notifyText('No journey yet. Choose a destination first.');return}
 gFollowing=false;if(p.santa){gMap.flyTo({center:[0,25],zoom:1.5,duration:600})}else{fitGeo(path,17)}updateUI();drawGoogleLines();
}
function quota(kind,limit){
 const day=new Date().toISOString().slice(0,10), key='little-family-trails-quota-'+kind+'-'+day;
 try{let n=Number(localStorage.getItem(key)||0);if(n>=limit)return false;localStorage.setItem(key,String(n+1));return true;}catch{return false}
}
function mapMessage(s){$('mapStatus').textContent=s;}
let maplibre=null,rasterMode=false,rasterMap=null,rasterLines=null;
function googleFallback(message='Pretend map is ready.'){
 gEpoch++;gMode=false;gLoading=false;cancelPlacement();gFollowing=false;
 if(gMap){gMap.remove();gMap=null}rasterMode=false;rasterMap=null;rasterLines=null;
 $('googleMap').hidden=true;$('placePins').hidden=true;$('routeCredit').hidden=true;map.classList.remove('google-active');$('mapName').textContent='Willowbrook · Pretend map';$('mapStyle').textContent='🗺';$('mapStyle').setAttribute('aria-label','Enable real street map');
 for(const p of people){p.gRoute=[];p.gFull=[];p.gHistory=[];p.gApprox=false;p.gCompleted=false;p.gAtName=null;p.gPending=false;p.gRequest=(p.gRequest||0)+1;p.route=[];p.next=0;p.node=places[p.at].node;p.x=nodes[p.node].x;p.y=nodes[p.node].y;p.wait=30+p.i*18}
 if(gameReady)recoverMissions();fit();mapMessage(message);updateUI();
}
async function enableGoogle(){
 if(gLoading||gMode)return;gLoading=true;const epoch=++gEpoch;mapMessage('Loading free real map…');$('mapName').textContent='Loading real map…';
 let timer;
 try{
 if(!maplibre){
  maplibre=await Promise.race([import('https://unpkg.com/maplibre-gl@6.23.1/dist/maplibre-gl.mjs'),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Library timeout')),12000))]);clearTimeout(timer);
 }
 if(epoch!==gEpoch)return;
 rasterMode=false;$('googleMap').hidden=false;
 gMap=new maplibre.Map({container:$('googleMap'),style:'https://tiles.openfreemap.org/styles/'+gStyle,center:[-1.482,52.925],zoom:12.5,attributionControl:false,renderWorldCopies:true,maxPitch:0,dragRotate:false,pitchWithRotate:false});
 gMap.addControl(new maplibre.AttributionControl({compact:true,customAttribution:'<a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>'}),'bottom-right');
 gMap.on('dragstart',()=>{gFollowing=false;updateUI()});
 gMap.on('zoomstart',e=>{if(e.originalEvent){gFollowing=false;updateUI()}});
 gMap.on('click',handlePlacement);
 await new Promise((resolve,reject)=>{timer=setTimeout(()=>reject(Error('Map timeout')),18000);gMap.once('load',()=>{clearTimeout(timer);resolve()})});
 if(epoch!==gEpoch)return;
 activateGoogle();routeLayer();gMap.on('style.load',routeLayer);gMap.on('idle',()=>collectRoads());
 }catch(error){console.warn('Vector map unavailable:',error?.message||error);if(epoch===gEpoch){try{if(gMap){gMap.remove();gMap=null}$('googleMap').replaceChildren();throw Error('Public fallback uses the built-in pretend map')}catch(e){console.warn('Raster map unavailable:',e?.message||e);if(epoch===gEpoch){googleFallback('Real map is temporarily unavailable. Try the map button again.');notifyText('Real map is unavailable. You can still play here.')}}}}finally{clearTimeout(timer);gLoading=false;if(gameReady)updateUI()}
}
function activateGoogle(){
 $('googleMap').hidden=false;$('placePins').hidden=false;map.classList.add('google-active');$('mapName').textContent='Real street map · Simulated family';gMode=true;
 let starts={};for(const p of people){p.route=[];p.gRoute=[];p.gFull=[];p.gHistory=[];p.gApprox=false;p.gCompleted=false;p.gPending=false;p.gRequest=(p.gRequest||0)+1;p.geo=p.santa?santaPosition():validGeo(starts[p.i])?{...starts[p.i]}:{...geoPlaces[p.at]};p.gAtName=!p.santa&&validGeo(starts[p.i])?'Map location':null;p.wait=15+p.i*45;p.pin.hidden=!p.enabled}
 $('mapStyle').textContent='🌙';$('mapStyle').setAttribute('aria-label','Switch street map style');if(gameReady)recoverMissions();fit();mapMessage('Free map enabled. No key required.');updateUI();
}
function toggleFreeStyle(){if(!gMode){enableGoogle();return}gStyle=gStyle==='liberty'?'dark':'liberty';if(rasterMode){$('googleMap').classList.toggle('night',gStyle==='dark');$('mapStyle').textContent=gStyle==='liberty'?'🌙':'☀️';return}gMap.setStyle('https://tiles.openfreemap.org/styles/'+gStyle);$('mapStyle').textContent=gStyle==='liberty'?'🌙':'☀️'}
const geoDist=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lng-b.lng)*68000);
async function googleTrip(p,to,point=null,manual=false){
 if(!gMode||p.santa)return false;const target=point||geoPlaces[to],destinationName=point?'Map destination':places[to].name;
 if(!validGeo(p.geo)||!validGeo(target))return false;
 if(geoDist(p.geo,target)<10&&!p.gRoute.length&&!p.gPending){p.wait=90;if(to>=0){p.at=to;p.gAtName=null;notify(p)}return true}
 if(p.gCompleted&&p.gFull?.length>1)p.gHistory=[...(p.gHistory||[]),p.gFull].slice(-2);
 const epoch=gEpoch,request=(p.gRequest||0)+1;p.gRequest=request;p.gPending=true;p.gRoute=[];p.gFull=[];p.gCompleted=false;p.gApprox=false;p.gToName=destinationName;p.gToIndex=to;if(to>=0)p.to=to;updateUI();drawGoogleLines();
 let route=null;try{route=localRoadPath(p.geo,target);}catch{}
 if(epoch!==gEpoch||p.gRequest!==request||!p.enabled)return false;
 if(!route?.length||geoDist(route[0],p.geo)>300||geoDist(route[route.length-1],target)>300){route=[{...p.geo},{...target}];p.gApprox=true}
 else route=[{...p.geo},...route,{...target}];
 p.gRoute=route.slice(1);p.gFull=route;p.gSpeed=Math.max(.5,route.reduce((sum,q,i)=>sum+(i?geoDist(route[i-1],q):0),0)/setTravelDuration(p,route.reduce((sum,q,i)=>sum+(i?geoDist(route[i-1],q):0),0)));p.gPending=false;updateUI();drawGoogleLines();if(manual&&selected===p.i)showGoogleJourney();if(p.gApprox)notifyText('🧩 Pretend shortcut');return true;
}
let gLastSanta=0;
function googleTick(dt,t){
 if(!paused){for(const p of people){
 if(p.santa||!p.enabled||p.gPending)continue;
 if(p.gRoute.length){let budget=(p.gSpeed||23)*dt;while(p.gRoute.length&&budget>=0){const n=p.gRoute[0],d=geoDist(p.geo,n);if(d<=budget){p.geo=p.gRoute.shift();budget-=d;if(!p.gRoute.length){if(p.gToIndex>=0){p.at=p.gToIndex;p.gAtName=null}else p.gAtName=p.gToName;p.wait=80+p.i*15;p.gCompleted=true;notify(p);updateUI();drawGoogleLines()}}else{p.geo={lat:p.geo.lat+(n.lat-p.geo.lat)*budget/d,lng:p.geo.lng+(n.lng-p.geo.lng)*budget/d};break}}}
 else{p.wait-=dt;}
 }}
 const santa=people.find(p=>p.santa);if(santa&&t-gLastSanta>1000){santa.geo=santaPosition();gLastSanta=t;let label=santa.geo.label;if(label!==santa.lastLabel){santa.lastLabel=label;updateUI();drawGoogleLines()}}
 if(gFollowing&&selected>=0&&t-gLastFollow>1100){gMap.panTo(people[selected].geo);gLastFollow=t}
 if(!gMap)return;
 const placeLayer=$('placePins');if(!placeLayer.children.length){places.forEach(p=>{const label=document.createElement('span');label.className='place-pin';label.textContent=p.emoji;label.title=p.name;placeLayer.append(label)})}
 geoPlaces.forEach((p,i)=>{const xy=gMap.project([p.lng,p.lat]);if(xy){const el=placeLayer.children[i];el.style.left=xy.x+'px';el.style.top=(xy.y+10)+'px'}});
 const located=[];for(const p of people){if(!p.geo||!p.enabled)continue;let xy=gMap.project([p.geo.lng,p.geo.lat]);if(xy){let x=xy.x,y=xy.y;let n=0;while(located.some(q=>Math.hypot(q.x-x,q.y-y)<38)&&n<6){n++;x=xy.x+(n%2?1:-1)*Math.ceil(n/2)*32;y=xy.y+Math.ceil(n/2)*20}located.push({x,y});p.pin.style.left=x+'px';p.pin.style.top=y+'px'}}
}
function fitGeo(points,maxZoom=14){if(rasterMode){rasterMap.fitBounds(points.map(p=>[p.lat,p.lng]),{padding:[65,65],maxZoom,animate:true});return;}const bounds=new maplibre.LngLatBounds();points.forEach(p=>bounds.extend([p.lng,p.lat]));gMap.fitBounds(bounds,{padding:75,maxZoom,duration:450})}
function googleFit(){if(!gMap||!gMode)return;fitGeo(people.filter(p=>!p.santa&&p.enabled).map(p=>p.geo))}
async function startRaster(epoch){
 if(!window.L)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';let t=setTimeout(()=>reject(Error('Leaflet timed out')),10000);script.onload=()=>{clearTimeout(t);resolve()};script.onerror=()=>{clearTimeout(t);reject(Error('Leaflet unavailable'))};document.head.append(script)});
 if(epoch!==gEpoch)return;
 $('googleMap').hidden=false;rasterMode=true;
 rasterMap=L.map('googleMap',{zoomControl:false,attributionControl:true,maxBounds:[[-85,-540],[85,540]],maxZoom:19,minZoom:1}).setView([52.925,-1.482],13);
 const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',referrerPolicy:'strict-origin-when-cross-origin',updateWhenIdle:true,keepBuffer:1}).addTo(rasterMap);
 rasterLines=L.layerGroup().addTo(rasterMap);
 rasterMap.on('dragstart',()=>{gFollowing=false;updateUI()});rasterMap.on('click',e=>handlePlacement({lngLat:e.latlng}));
 gMap={getZoom:()=>rasterMap.getZoom(),setZoom:z=>rasterMap.setZoom(Math.round(z)),panTo:p=>rasterMap.panTo([p.lat,p.lng],{animate:false}),project:([lng,lat])=>rasterMap.latLngToContainerPoint([lat,lng]),resize:()=>rasterMap.invalidateSize({pan:false}),flyTo:o=>rasterMap.setView([o.center[1],o.center[0]],Math.round(o.zoom)),remove:()=>rasterMap.remove()};
 await new Promise((resolve,reject)=>{let timed=setTimeout(()=>reject(Error('Map tiles unavailable')),10000);tiles.once('tileload',()=>{clearTimeout(timed);resolve()})});
}
function drawRasterLines(){if(!rasterLines)return;rasterLines.clearLayers();for(const p of people){if(!p.enabled)continue;const route=p.santa?(santaPosition().flying&&selected===p.i?santaStops.map(s=>({lat:s[1],lng:s[2]})):[]):p.gFull||[];if(selected===p.i)for(const h of p.gHistory||[])L.polyline(h.map(q=>[q.lat,q.lng]),{color:p.color,weight:3,opacity:.25,dashArray:'6 7',interactive:false}).addTo(rasterLines);if(route.length>1)L.polyline(route.map(q=>[q.lat,q.lng]),{color:p.color,weight:selected===p.i?6:3,opacity:selected===p.i?1:.55,dashArray:p.gApprox?'6 7':null,interactive:false}).addTo(rasterLines)}}

