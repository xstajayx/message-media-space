"use strict";
const $=id=>document.getElementById(id), canvas=$("world"), map=$("map"), ctx=canvas.getContext("2d");
const W=1000,H=1000, xs=[65,228,405,585,760,935],ys=[78,238,414,585,765,930], nodes=[], adj=[];
for(let r=0;r<6;r++)for(let c=0;c<6;c++){nodes.push({x:xs[c]+(r%3===1?10:r%3===2?-9:0),y:ys[r]+(c%3===1?-9:c%3===2?9:0)});adj.push([])}
const edge=(a,b)=>{adj[a].push(b);adj[b].push(a)};for(let r=0;r<6;r++)for(let c=0;c<6;c++){let i=r*6+c;if(c<5)edge(i,i+1);if(r<5)edge(i,i+6);}
const places=[
{name:"Home",emoji:"🏠",node:7,px:147,py:165,kind:"house"},
{name:"School",emoji:"🏫",node:10,px:842,py:151,kind:"school"},
{name:"Park",emoji:"🌳",node:14,px:501,py:329,kind:"park"},
{name:"Shops",emoji:"🛒",node:22,px:847,py:500,kind:"shop"},
{name:"Grandma's",emoji:"🏡",node:25,px:143,py:678,kind:"house"},
{name:"Café",emoji:"☕",node:28,px:680,py:848,kind:"cafe"},
{name:"Football",emoji:"⚽",node:16,px:680,py:350,kind:"sport"},
{name:"Work",emoji:"💼",node:13,px:318,py:330,kind:"work"},
{name:"Library",emoji:"📚",node:20,px:500,py:500,kind:"library"},
{name:"Hospital",emoji:"🏥",node:33,px:675,py:927,kind:"hospital"}
];
const data=[
["Mum","👩","#ca6c9a","#fbe3ed",0,3],
["Dad","👨","#398ed3","#e1efff",3,0],
["Nan","👵","#9879cc","#f1eafb",4,5],
["Grandad","👴","#d48b38","#fff0d8",5,2],
["Lily","👧","#3c9e86","#e0f7eb",1,4],
["Ben","👦","#cf6249","#ffe8db",2,1]
];
let seed=14;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const bg=document.createElement("canvas");bg.width=W*2;bg.height=H*2;const b=bg.getContext("2d");b.scale(2,2);
function rect(x,y,w,h,color,r=0){b.fillStyle=color;b.beginPath();b.roundRect(x,y,w,h,r);b.fill()}
function tree(x,y,s){b.fillStyle="#465e4524";b.beginPath();b.arc(x+2,y+3,s,0,Math.PI*2);b.fill();b.fillStyle=["#a6cba0","#8fb889","#b2cf9e"][Math.floor(rand()*3)];b.beginPath();b.arc(x,y,s,0,Math.PI*2);b.fill()}
function building(x,y,w,h,color){rect(x+3,y+4,w,h,"#a8aa9450",2);rect(x,y,w,h,"#c7c1b1",2);rect(x+2,y+2,w-4,h-4,color,1);b.strokeStyle="#a5a09660";b.lineWidth=1;b.beginPath();b.moveTo(x+w/2,y+3);b.lineTo(x+w/2,y+h-3);b.stroke()}
b.fillStyle="#e9eadf";b.fillRect(0,0,W,H);
for(let row=0;row<5;row++)for(let col=0;col<5;col++){
 let x=xs[col]+27,y=ys[row]+27,w=xs[col+1]-xs[col]-54,h=ys[row+1]-ys[row]-54;
 let park=(row===1&&col===2)||(row===3&&col===2)||(row===0&&col===2)||(row===4&&col===0);
 rect(x,y,w,h,park?"#cde2b9":"#dee5cf",6);
 if(park){for(let n=0;n<12;n++)tree(x+8+rand()*(w-16),y+8+rand()*(h-16),5+rand()*8);if(row===1&&col===2){rect(x+14,y+h/2-10,w-28,13,"#e9e0bb",9);b.fillStyle="#abd9df";b.beginPath();b.ellipse(x+w*.69,y+h*.65,24,16,-.3,0,Math.PI*2);b.fill()}}
 else {for(let yy=0;yy<2;yy++)for(let xx=0;xx<3;xx++){let bw=(w-10)/3-7,bh=(h-10)/2-10;let bx=x+7+xx*(w-10)/3,by=y+7+yy*(h-10)/2;rect(bx-2,by-2,bw+5,bh+7,"#e8e9dd",2);building(bx+2,by+2,bw-4,bh-6,["#dfc7b6","#c8c4bb","#d5c7bf","#e1d1bd","#bdbfb9"][Math.floor(rand()*5)]);tree(bx+bw-3,by+bh-1,3+rand()*3)}}
}
// Main roads and quiet streets, following the actual journey graph.
function roads(pass){for(let i=0;i<nodes.length;i++)for(let j of adj[i])if(i<j){let major=(i%6===j%6&&(i%6===2||i%6===4))||(Math.floor(i/6)===Math.floor(j/6)&&Math.floor(i/6)===3);b.lineWidth=(major?24:15)+(pass===0?4:0);b.strokeStyle=pass===0?"#d2d2c2":major?"#fff2c8":"#fff";b.lineCap="round";b.lineJoin="round";b.beginPath();b.moveTo(nodes[i].x,nodes[i].y);b.lineTo(nodes[j].x,nodes[j].y);b.stroke()}}
roads(0);roads(1);
b.textAlign="center";b.font="12px system-ui";b.fillStyle="#92988c";
for(let r=0;r<6;r++){b.fillText(["Oak Lane","Willow Road","Mill Street","High Street","Meadow Lane","Brook Road"][r],318,ys[r]+4)}
function label(p){let x=p.px,y=p.py;b.fillStyle="#ffffffea";b.beginPath();b.roundRect(x-46,y-27,92,53,12);b.fill();b.font="23px system-ui";b.fillText(p.emoji,x,y-5);b.fillStyle="#435a50";b.font="bold 12px system-ui";b.fillText(p.name,x,y+15)}
places.forEach(label);
b.font="bold 15px system-ui";b.fillStyle="#849a81";b.fillText("W I L L O W B R O O K",505,52);
function path(a,z){const queue=[a], prev=new Map([[a,-1]]);for(let i=0;i<queue.length;i++){const u=queue[i];if(u===z)break;for(let v of adj[u])if(!prev.has(v)){prev.set(v,u);queue.push(v)}}const out=[];for(let v=z;v!==-1;v=prev.get(v))out.unshift(v);return out}
let people=data.map(([name,emoji,color,light,from,to],i)=>({name,emoji,color,light,i,at:from,to,from,x:nodes[places[from].node].x,y:nodes[places[from].node].y,node:places[from].node,route:[],next:0,wait:0,speed:20+i*1.5}));
people.push({name:"Santa",emoji:"🎅",color:"#c92f44",light:"#ffe6e4",i:6,at:0,to:0,from:0,x:0,y:0,node:places[0].node,route:[],gRoute:[],next:0,wait:Infinity,speed:0,santa:true});
// Santa keeps index 6 so existing family names and starting locations stay compatible.
for(const [name,emoji,color,light,from,to] of [["Auntie","👩‍🦱","#bc699e","#fbe8f5",0,2],["Uncle","🧔","#467fa2","#e3f3fa",5,3]]){
 const i=people.length,node=places[from].node;people.push({name,emoji,color,light,i,at:from,to,from,x:nodes[node].x,y:nodes[node].y,node,route:[],next:0,wait:0,speed:20+i*1.5})
}
let familySize=6;
try{const saved=Number(localStorage.getItem("little-family-trails-family-size"));if(Number.isInteger(saved)&&saved>=1&&saved<=8)familySize=saved}catch{}
const familyRank=p=>p.santa?Infinity:p.i>=7?p.i-1:p.i;
people.forEach(p=>p.enabled=p.santa||familyRank(p)<familySize);
function changeFamilySize(n){
 familySize=Math.max(1,Math.min(8,Math.floor(Number(n)||6)));
 for(const p of people){
  const enabled=p.santa||familyRank(p)<familySize;
  if(!enabled&&p.enabled){releaseTransport(p,true);p.mission=null;p.deferredRequest=null;p.route=[];p.gRoute=[];p.gFull=[];p.gPending=false;p.gRequest=(p.gRequest||0)+1;p.next=0;p.node=places[p.at].node;p.x=nodes[p.node].x;p.y=nodes[p.node].y;if(gMode&&!p.gAtName)p.geo={...geoPlaces[p.at]};p.cooldown=0}
  p.enabled=enabled;p.card.hidden=!enabled;p.pin.hidden=!enabled||(!gMode&&p.santa);
 }
 $("people").style.setProperty("--family-cols",String(familySize+1));
 try{localStorage.setItem("little-family-trails-family-size",String(familySize))}catch{}
 if(selected>=0&&!people[selected].enabled)fit();else if(gMode&&selected<0)googleFit();
 viewKey="";if(!activeCount()&&!people.some(p=>familyEnabled(p)&&moving(p)))seedRequest();updateUI();drawGoogleLines()
}
let selected=-1,paused=false,sound=false,audioContext=null,zoom=1,cx=500,cy=500,w=1,h=1,scale=1,ox=0,oy=0,clock=9*60+24,toastUntil=0,last=0;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function trip(p,to){if(gMode)return googleTrip(p,to,null,true);if(p.route.length){const target=p.route[p.next];p.route=[target,...path(target,places[to].node).slice(1)];}else p.route=path(p.node,places[to].node).slice(1);p.next=0;p.to=to;p.wait=0;const length=p.route.reduce((sum,n,i)=>sum+distance(i?nodes[p.route[i-1]]:p,nodes[n]),0);p.toySpeed=Math.max(.5,length/setTravelDuration(p,length*4));if(!p.route.length){p.at=to;p.wait=75;notify(p)}updateUI();return true}
function moving(p){if(p.santa)return santaPosition().flying;return gMode?!!(p.gPending||p.gRoute?.length):!!p.route.length}
function status(p){if(p.santa)return santaStatus();return moving(p)?"To "+(gMode&&p.gToName?p.gToName:places[p.to].name):(gMode&&p.gAtName?p.gAtName:places[p.at].name)}
function theme(p){return "--color:"+p.color+";--light:"+p.light}
for(const p of people){const pin=document.createElement("button");pin.className="pin";pin.style.cssText=theme(p);pin.setAttribute("aria-label","Follow "+p.name);pin.innerHTML='<span class="face">'+p.emoji+'</span><span class="request-bubble" hidden></span><span class="pin-name">'+p.name+'</span>';pin.onclick=()=>choose(p.i);$("pins").append(pin);p.pin=pin;if(p.santa||!p.enabled)pin.hidden=true;
const card=document.createElement("button");card.className="person";card.style.cssText=theme(p);card.innerHTML='<span class="avatar">'+p.emoji+'</span><div><b>'+p.name+'</b><small></small></div><span class="chev">›</span>';card.onclick=()=>choose(p.i);$("people").append(card);p.card=card;card.hidden=!p.enabled;if(p.santa)card.classList.add("santa");}
$("people").append(people[6].card);$("people").style.setProperty("--family-cols",String(familySize+1));
places.forEach((p,i)=>{let btn=document.createElement("button");btn.className="destination";btn.textContent=p.emoji;btn.setAttribute("aria-label",p.name);btn.title=p.name;btn.onclick=()=>dispatchTrip(i);btn.disabled=true;$("destinations").append(btn)});
function updateUI(){people.forEach(p=>{p.pin.classList.toggle("selected",selected===p.i);p.card.classList.toggle("selected",selected===p.i);p.card.setAttribute("aria-pressed",selected===p.i);p.pin.setAttribute("aria-pressed",selected===p.i);p.card.querySelector("small").textContent=p.santa?(santaPosition().flying?"🛷":"❄️"):moving(p)?transportIcon(p)+" "+places[p.to].emoji:places[p.at].emoji});
 const p=people[selected];$("quickPlay").hidden=true;$("editMapControls").hidden=!p||!gMode||!(p.gFull?.length||p.santa);$("unfollow").hidden=selected<0;$("unfollow").textContent=gMode&&!gFollowing?"👁":"◉";$("liveText").textContent=paused?"⏸":p?p.name:"👥";
 if(gameReady)renderGame();
}
function choose(i){if(!people[i]?.enabled)return;if(gameReady)shopOpen=false;selected=i;if(people[i]?.card){const c=people[i].card,strip=$("people");if(strip.scrollWidth>strip.clientWidth){const left=c.offsetLeft-strip.offsetLeft;strip.scrollLeft=Math.max(0,left-strip.clientWidth/2+c.offsetWidth/2)}}if(gMode){cancelPlacement();gFollowing=true;gMap.panTo(people[i].geo);gMap.setZoom(people[i].santa?3:14);updateUI();drawGoogleLines();return;}if(people[i].santa){updateUI();notifyText("🎅 "+santaStatus()+" · Enable real map to visit Santa.");return;}zoom=Math.max(zoom,1.65);cx=people[i].x;cy=people[i].y;updateUI()}
function fit(){if(gameReady)shopOpen=false;selected=-1;if(gMode){cancelPlacement();gFollowing=false;googleFit();updateUI();drawGoogleLines();return;}zoom=1;cx=500;cy=500;updateUI()}
function togglePause(){paused=!paused;$("pause").textContent=paused?"▶":"Ⅱ";$("pause").setAttribute("aria-label",paused?"Resume journeys":"Pause journeys");updateUI()}
function chime(){if(!sound||!audioContext)return;try{const t=audioContext.currentTime;[523.25,659.25].forEach((f,i)=>{const o=audioContext.createOscillator(),g=audioContext.createGain();o.type="sine";o.frequency.value=f;o.connect(g);g.connect(audioContext.destination);const s=t+i*.13;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.055,s+.035);g.gain.exponentialRampToValueAtTime(.001,s+.24);o.start(s);o.stop(s+.26)})}catch{}}
function notify(p){$("toast").textContent="🎉 "+p.name+" "+places[p.at].emoji;$("toast").hidden=false;toastUntil=performance.now()+3500;chime();if(gameReady)missionArrived(p)}
$("pause").onclick=togglePause;$("sound").onclick=async()=>{sound=!sound;$("sound").textContent=sound?"🔔":"🔇";$("sound").setAttribute("aria-label",sound?"Mute sound":"Turn sound on");if(sound){try{audioContext=audioContext||new (window.AudioContext||window.webkitAudioContext)();await audioContext.resume();chime()}catch{}}};
$("fit").onclick=$("all").onclick=fit;$("unfollow").onclick=()=>{if(gMode&&selected>=0){gFollowing=!gFollowing;updateUI()}else fit()};$("zoomIn").onclick=()=>{if(gMode){gFollowing=false;gMap.setZoom(Math.min(20,(gMap.getZoom()||13)+1));updateUI()}else zoom=Math.min(3,zoom*1.25)};$("zoomOut").onclick=()=>{if(gMode){gFollowing=false;gMap.setZoom(Math.max(2,(gMap.getZoom()||13)-1));updateUI()}else zoom=Math.max(1,zoom/1.25)};
let drag=null;map.addEventListener("pointerdown",e=>{if(gMode||e.target.closest("button"))return;drag={x:e.clientX,y:e.clientY,cx,cy};map.setPointerCapture(e.pointerId)});map.addEventListener("pointermove",e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5&&selected>=0){selected=-1;updateUI()}cx=drag.cx-dx/scale;cy=drag.cy-dy/scale});map.addEventListener("pointerup",()=>drag=null);map.addEventListener("pointercancel",()=>drag=null);
map.addEventListener("wheel",e=>{if(gMode)return;e.preventDefault();zoom=Math.max(1,Math.min(3,zoom*Math.exp(-e.deltaY*.001)))},{passive:false});
function resize(){const box=map.getBoundingClientRect();w=box.width;h=box.height;const d=Math.min(devicePixelRatio||1,2);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);if(gMap)gMap.resize()}
new ResizeObserver(resize).observe(map);resize();
function frame(t){const dt=Math.min((t-(last||t))/1000,.75);last=t;if(!paused)clock=(clock+dt*2)%1440;if(gMode){googleTick(dt,t);finishFrame(t);return}if(!paused){for(const p of people){if(p.santa||!p.enabled)continue;if(p.route.length){let budget=(p.toySpeed||45)*dt;while(p.route.length&&budget>=0){const n=p.route[p.next],dest=nodes[n],d=distance(p,dest);if(d<=budget){p.x=dest.x;p.y=dest.y;p.node=n;p.next++;budget-=d;if(p.next>=p.route.length){p.route=[];p.next=0;p.at=p.to;p.wait=70+p.i*16;notify(p);updateUI()}}else{p.x+=(dest.x-p.x)/d*budget;p.y+=(dest.y-p.y)/d*budget;break}}}else{p.wait-=dt;}}}
 if(selected>=0&&!people[selected].santa){let p=people[selected];cx+=(p.x-cx)*Math.min(1,dt*8);cy+=(p.y-cy)*Math.min(1,dt*8)}
 scale=Math.min(w/W,h/H)*zoom;cx=Math.max(Math.min(W/2,w/(2*scale)),Math.min(W-Math.min(W/2,w/(2*scale)),cx));cy=Math.max(Math.min(H/2,h/(2*scale)),Math.min(H-Math.min(H/2,h/(2*scale)),cy));ox=w/2-cx*scale;oy=h/2-cy*scale;
 ctx.fillStyle="#e9eadf";ctx.fillRect(0,0,w,h);ctx.drawImage(bg,ox,oy,W*scale,H*scale);
 if(selected>=0){let p=people[selected];if(p.route.length){ctx.beginPath();ctx.moveTo(ox+p.x*scale,oy+p.y*scale);for(let n of p.route.slice(p.next))ctx.lineTo(ox+nodes[n].x*scale,oy+nodes[n].y*scale);ctx.strokeStyle="#128782";ctx.lineWidth=5;ctx.lineCap="round";ctx.lineJoin="round";ctx.setLineDash([7,8]);ctx.stroke();ctx.setLineDash([])}}
 for(const p of people){p.pin.hidden=!!p.santa||!p.enabled;if(p.santa||!p.enabled)continue;let x=ox+p.x*scale,y=oy+p.y*scale; p.pin.style.left=x+"px";p.pin.style.top=y+"px";}
 // Offset overlapping faces so all remain tappable.
 for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++){let a=people[i],q=people[j];if(a.enabled&&q.enabled&&!a.santa&&!q.santa&&distance(a,q)*scale<36){q.pin.style.left=(ox+q.x*scale+29)+"px";q.pin.style.top=(oy+q.y*scale+27)+"px"}}
 finishFrame(t)}
function finishFrame(t){if(gameReady)gameFrame(t);const hr=Math.floor(clock/60),min=Math.floor(clock%60);$("time").textContent=(hr%12||12)+":"+String(min).padStart(2,"0")+(hr>=12?" PM":" AM");$("dayIcon").textContent=hr>=19||hr<6?"🌙":"☀️";if(t>toastUntil)$("toast").hidden=true;requestAnimationFrame(frame)}
people.forEach((p,i)=>{p.gRoute=[];p.wait=p.santa?Infinity:24+i*24;});
const emojiOptions=["👩","👨","👵","👴","👧","👦","🧑","👱","🧔","👩‍🦱","👨‍🦰","🧒","🐻","🐱","🐶","🎅"];
function applyFamily(saved){people.forEach((p,i)=>{let row=saved?.[i];if(row&&typeof row.name==="string")p.name=row.name.trim().slice(0,20)||p.name;if(emojiOptions.includes(row?.emoji))p.emoji=row.emoji;p.portrait=Number.isInteger(row?.portrait)&&portraitImages[row.portrait]?row.portrait:null;p.photo=validPhoto(row?.photo)?row.photo:null;faceContent(p.pin.querySelector(".face"),p);p.pin.querySelector(".pin-name").textContent=p.name;p.pin.setAttribute("aria-label","Follow "+p.name);p.card.querySelector("b").textContent=p.name;faceContent(p.card.querySelector(".avatar"),p);});updateUI();}
// Personal names and faces are session-only on the shared public hosting origin.
function openSettings(){
 const fields=$("nameFields");fields.replaceChildren();people.forEach(p=>{
  const row=document.createElement("div");row.className="name-field";const preview=document.createElement("span");preview.className="face-preview";faceContent(preview,p);const input=document.createElement("input");input.value=p.name;input.maxLength=20;input.setAttribute("aria-label",p.name+" name");
  const choices=document.createElement("div");choices.className="face-options";const sel=document.createElement("select");sel.setAttribute("aria-label",p.name+" face");emojiOptions.forEach(e=>{const o=document.createElement("option");o.value=e;o.textContent=e;sel.append(o)});portraitNames.forEach((name,i)=>{const o=document.createElement("option");o.value="portrait-"+i;o.textContent="Illustrated: "+name;sel.append(o)});sel.value=p.portrait!=null?"portrait-"+p.portrait:p.emoji;
  row.photo=p.photo;const model=()=>({emoji:sel.value.startsWith("portrait-")?p.emoji:sel.value,portrait:sel.value.startsWith("portrait-")?Number(sel.value.slice(9)):null,photo:row.photo});sel.onchange=()=>{row.photo=null;faceContent(preview,model())};
  const upload=document.createElement("label");upload.className="photo-label";upload.textContent="Choose photo";const file=document.createElement("input");file.type="file";file.accept="image/png,image/jpeg,image/webp";file.setAttribute("aria-label","Choose photo for "+p.name);upload.append(file);file.onchange=async()=>{if(!file.files.length)return;try{row.photo=await resizeFace(file.files[0]);faceContent(preview,model());$("photoStatus").textContent="Photo ready to save."}catch(e){$("photoStatus").textContent=e.message}finally{file.value=""}};
  const remove=document.createElement("button");remove.type="button";remove.className="remove-photo";remove.textContent="Remove photo";remove.onclick=()=>{row.photo=null;faceContent(preview,model())};choices.append(sel);row.append(preview,input,choices);row.dataset.person=String(p.i);row.getFamily=()=>({name:input.value,...model()});fields.append(row);
 });
 const placeFields=$("placeFields");placeFields.replaceChildren();places.forEach((p,i)=>{const btn=document.createElement("button");btn.type="button";btn.textContent=p.emoji+" "+p.name;btn.disabled=!gMode;btn.onclick=()=>{$("settingsDialog").close();startPlacement("place",i)};placeFields.append(btn)});
 const starts=$("startFields");starts.replaceChildren();people.filter(p=>!p.santa).forEach(p=>{const btn=document.createElement("button");btn.type="button";btn.dataset.person=String(p.i);btn.textContent=p.emoji+" "+p.name;btn.disabled=!gMode;btn.onclick=()=>{if(!p.enabled)return;$("settingsDialog").close();startPlacement("person",p.i)};starts.append(btn)});
 const size=$("familySize");size.value=String(familySize);const previewSize=()=>{const n=Number(size.value);for(const row of fields.children){const p=people[Number(row.dataset.person)];row.hidden=!p.santa&&familyRank(p)>=n}for(const btn of starts.children){const p=people[Number(btn.dataset.person)];btn.hidden=familyRank(p)>=n;btn.disabled=!gMode||!p.enabled}};size.onchange=previewSize;previewSize();
 $("settingsDialog").showModal()
}
$("settings").onclick=openSettings;$("closeSettings").onclick=()=>{$("settingsDialog").close()};$("settingsForm").onsubmit=e=>{e.preventDefault();const rows=[...$("nameFields").children].map(r=>r.getFamily());applyFamily(rows);changeFamilySize($("familySize").value);notifyText("Family changed for this session.");$("settingsDialog").close()};
$("showRoute").onclick=showGoogleJourney;$("cancelPlacement").onclick=cancelPlacement;
$("activateMaps").onclick=async()=>{await enableGoogle();if(gMode)$("settingsDialog").close()};
$("offlineMaps").onclick=()=>{googleFallback();$("settingsDialog").close()};
$("mapStyle").onclick=toggleFreeStyle;

const actions=[["❄️","Snowball","☃️"],["❤️","Heart","💖"],["👋","Wave","👋"],["🎉","Confetti","🎊"],["🚗","Beep","🎵"],["🎈","Balloon","🎈"]];
function playAction(icon,name,end){const p=people[selected];if(!p)return;if(p.santa&&!gMode){notifyText("🎅 Enable real map to play with Santa.");return}const rect=map.getBoundingClientRect(),pin=p.pin.getBoundingClientRect();const x=Math.max(25,Math.min(rect.width-25,pin.x+pin.width/2-rect.x)),y=Math.max(32,Math.min(rect.height-30,pin.y+pin.height/2-rect.y));const effect=document.createElement("div");effect.className="effect";effect.textContent=icon;effect.style.left="0px";effect.style.top="0px";$("effects").append(effect);const startX=rect.width*.5,startY=rect.height-25;effect.animate([{transform:"translate("+startX+"px,"+startY+"px) scale(.8)"},{transform:"translate("+x+"px,"+(y-75)+"px) scale(1.3)",offset:.72},{transform:"translate("+x+"px,"+y+"px) scale(1)"}],{duration:520,easing:"ease-out"}).onfinish=()=>{effect.remove();const splat=document.createElement("div");splat.className="effect splat";splat.textContent=end;splat.style.left=x+"px";splat.style.top=y+"px";$("effects").append(splat);setTimeout(()=>splat.remove(),850)};p.pin.querySelector(".face").animate([{transform:"rotate(-12deg)"},{transform:"rotate(12deg)"},{transform:"rotate(0deg)"}],{duration:600});$("toast").textContent=p.emoji+" "+p.name+(name==="Snowball"?" got a snowball!":name==="Wave"?" waves back!":" got a "+name.toLowerCase()+"!");$("toast").hidden=false;toastUntil=performance.now()+2500;chime()}
actions.forEach(([emoji,name,end])=>{const btn=document.createElement("button");btn.className="play-action";btn.textContent=emoji;btn.title=name;btn.setAttribute("aria-label",name);btn.onclick=()=>playAction(emoji,name,end);$("playActions").append(btn);if(["Snowball","Heart","Wave"].includes(name)){const quick=document.createElement("button");quick.textContent=emoji;quick.setAttribute("aria-label",name);quick.onclick=()=>playAction(emoji,name,end);$("quickPlay").append(quick)}});
initGame();updateUI();requestAnimationFrame(frame);enableGoogle();
