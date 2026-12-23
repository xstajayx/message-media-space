/* Picture-led family missions. No real tracking or accounts. */
let gameReady=false, stars=0, nextRequestAt=0, gameLast=0, gameClock=0, requestCursor=0, viewKey='', celebrationTimer=null;
const MAX_MISSIONS=3, COINS_PER_ACTIVITY=5;
const transports=[
 {id:'walk',icon:'🚶',label:'Walk',seconds:120,cost:0,fare:0},
 {id:'bike',icon:'🚲',label:'Bicycle',seconds:82,cost:25,fare:0,shared:true},
 {id:'bus',icon:'🚌',label:'Bus pass',seconds:75,cost:35,fare:2,fee:'🎫'},
 {id:'scooter',icon:'🛴',label:'Scooter',seconds:95,cost:45,fare:0,shared:true},
 {id:'taxi',icon:'🚕',label:'Taxi access',seconds:52,cost:80,fare:5,fee:'🎫'},
 {id:'car',icon:'🚗',label:'Car',seconds:60,cost:120,fare:3,fee:'⛽',shared:true},
 {id:'bluecar',icon:'🚙',label:'Blue car',seconds:54,cost:180,fare:3,fee:'⛽',shared:true}
];
const upgrades=[...transports,{id:'puppy',icon:'🐶',label:'Puppy companion',cost:35},{id:'balloon',icon:'🎈',label:'Balloon accessory',cost:20}];
let coins=0,unlocked=new Set(),equipped=new Set(),shopOpen=false,preferredTransport='walk';
const transportFor=p=>transports.find(t=>t.id===p.transport)||transports[0];
const transportIcon=p=>transportFor(p).icon;
const travelSeconds=p=>p.travelDuration||transportFor(p).seconds;
function setTravelDuration(p,metres){p.travelDuration=Math.round(transportFor(p).seconds*Math.max(.65,Math.min(1.6,.65+metres/6000)));return p.travelDuration}
const hasUnlock=id=>id==='walk'||unlocked.has(id);
const saneNumber=n=>Number.isFinite(Number(n))?Math.min(1000000,Math.max(0,Math.floor(Number(n)))):0;
function loadProgress(){
 try{const s=JSON.parse(localStorage.getItem('little-family-trails-progress')||'null');if(s&&typeof s==='object'){stars=saneNumber(s.stars);coins=saneNumber(s.coins);unlocked=new Set(Array.isArray(s.unlocked)?s.unlocked.filter(id=>upgrades.some(u=>u.id===id)):[]);equipped=new Set(Array.isArray(s.equipped)?s.equipped.filter(id=>unlocked.has(id)&&!transports.some(t=>t.id===id)):[]);preferredTransport=transports.some(t=>t.id===s.preferredTransport)&&hasUnlock(s.preferredTransport)?s.preferredTransport:'walk'}
 else{stars=saneNumber(localStorage.getItem('little-family-trails-stars'));coins=stars*COINS_PER_ACTIVITY}}catch{}
}
function saveProgress(){try{localStorage.setItem('little-family-trails-progress',JSON.stringify({stars,coins,unlocked:[...unlocked],equipped:[...equipped],preferredTransport}));localStorage.setItem('little-family-trails-stars',String(stars))}catch{}}
const vehicleBusy=(id,p)=>transports.some(t=>t.id===id&&t.shared)&&people.some(q=>q!==p&&q.ride?.id===id);
function autoTransport(p){
 const preferred=transports.find(t=>t.id===preferredTransport)||transports[0];
 if(hasUnlock(preferred.id)&&!vehicleBusy(preferred.id,p)&&coins>=preferred.fare)return preferred;
 // Never silently spend on a different service. A free owned bicycle/scooter is fine.
 if(preferred.id!=='walk'){const alt=transports.filter(t=>t.shared&&!t.fare&&hasUnlock(t.id)&&!vehicleBusy(t.id,p)).sort((a,b)=>a.seconds-b.seconds)[0];if(alt)return alt}
 return transports[0]
}
function reserveTransport(p){
 if(p.ride)return transportFor(p);
 const t=autoTransport(p);p.transport=t.id;p.ride={id:t.id,fare:t.fare};coins-=t.fare;saveProgress();return t
}
function releaseTransport(p,refund=false){if(!p.ride)return;if(refund)coins+=p.ride.fare;p.ride=null;saveProgress();viewKey=''}
function buyUpgrade(id){
 const u=upgrades.find(x=>x.id===id);if(!u)return false;
 const vehicle=transports.some(t=>t.id===id);
 if(hasUnlock(id)){
  if(vehicle)preferredTransport=id;
  else if(equipped.has(id))equipped.delete(id);else equipped.add(id);
 }else{
  if(coins<u.cost)return false;coins-=u.cost;unlocked.add(id);
  if(vehicle)preferredTransport=id;else equipped.add(id);
 }
 saveProgress();viewKey='';updateUI();return true
}
function toggleShop(force){shopOpen=typeof force==='boolean'?force:!shopOpen;viewKey='';updateUI()}
function helpSomeone(){
 shopOpen=false;
 let ready=people.filter(p=>familyEnabled(p)&&p.mission?.rewardable&&!p.mission.finished&&p.mission.stage!=='travel');
 let p=ready.find(p=>p.i!==selected)||ready[0]||people.find(p=>familyEnabled(p)&&moving(p));
 if(!p&&activeCount()<MAX_MISSIONS){p=idleFamily()[0];if(p){requestFor(p,(p.at+1)%places.length);nextRequestAt=gameClock+18000}}
 if(p)choose(p.i);else{viewKey='';updateUI()}
}

const activitySets=[
 {steps:[['🛏️','Sleep'],['🍽️','Eat'],['🚿','Shower']],extras:[['🧸','Teddy'],['🪥','Toothbrush'],['🧦','Socks']]},
 {steps:[['✏️','Pencil'],['📓','Notebook'],['🎒','School bag']],extras:[['🧩','Puzzle'],['🖍️','Crayon'],['📏','Ruler']]},
 {steps:[['🛝','Slide'],['🦆','Duck'],['🪁','Kite']],extras:[['🌷','Flower'],['🦋','Butterfly'],['🐿️','Squirrel']]},
 {steps:[['🥛','Milk'],['🍞','Bread'],['🥫','Beans']],extras:[['🍎','Apple'],['🧀','Cheese'],['🥕','Carrot'],['🥚','Eggs']]},
 {steps:[['🫖','Tea'],['🍪','Biscuit'],['🧶','Knitting']],extras:[['🧸','Teddy'],['🌷','Flower'],['📖','Book']]},
 {steps:[['☕','Drink'],['🥐','Croissant'],['🍰','Cake']],extras:[['🥪','Sandwich'],['🧃','Juice'],['🍎','Apple']]},
 {steps:[['⚽','Football'],['👟','Boots'],['🥅','Goal']],extras:[['🏆','Trophy'],['🧤','Gloves'],['🥤','Water']]},
 {steps:[['💻','Computer'],['📋','Clipboard'],['📁','Folder']],extras:[['📞','Telephone'],['🖊️','Pen'],['📦','Parcel']]},
 {steps:[['📕','Red book'],['📘','Blue book'],['📗','Green book']],extras:[['📙','Orange book'],['🔖','Bookmark'],['📖','Open book']]},
 {steps:[['🩺','Stethoscope'],['🩹','Plaster'],['🧸','Teddy']],extras:[['🛏️','Bed'],['🧼','Soap'],['💧','Water']]}
];
const familyEnabled=p=>!!p&&!p.santa&&p.enabled!==false;
const hasRequest=p=>familyEnabled(p)&&(!!p.mission?.rewardable||!!p.deferredRequest?.rewardable);
const activeCount=()=>people.filter(hasRequest).length;
const idleFamily=()=>people.filter(p=>familyEnabled(p)&&!p.mission&&!moving(p));
function seedRequest(){const p=people.find(p=>familyEnabled(p)&&p.i===2)||idleFamily()[0];if(p)requestFor(p,p.at===3?0:3)}

const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function setTask(p,to,stage='request',rewardable=true){
 const set=activitySets[to];p.mission={to,stage,rewardable,step:0,steps:set.steps,choices:[],token:Date.now()+Math.random()};
 makeChoices(p.mission);viewKey='';return p.mission;
}
function makeChoices(m){const set=activitySets[m.to],target=m.steps[m.step];m.choices=shuffle([target,...shuffle([...set.steps.filter(x=>x!==target),...set.extras]).slice(0,3)])}
function requestFor(p,to){if(!familyEnabled(p)||p.mission||p.deferredRequest||moving(p)||p.at===to||activeCount()>=MAX_MISSIONS)return false;setTask(p,to);updateUI();return true}
function cancelMission(p){p.mission=null;p.deferredRequest=null;p.cooldown=gameClock+10000;releaseTransport(p,true);viewKey='';updateUI()}
function recoverMissions(){for(const p of people){if(p.mission?.stage==='travel'){releaseTransport(p,true);p.mission.stage='transport';p.mission.token=Date.now()+Math.random()}}viewKey='';}
function initGame(){
 loadProgress();$('shopToggle').onclick=()=>toggleShop();$('helpNext').onclick=helpSomeone;
 people.forEach(p=>{p.mission=null;p.deferredRequest=null;p.ride=null;p.visit=0;p.rewardedVisit=-1;p.cooldown=0;p.transport='walk';p.ride=null;p.travelDuration=0;const arrow=document.createElement('button');arrow.className='edge-hint';arrow.hidden=true;arrow.style.cssText=theme(p);arrow.innerHTML='<span class="edge-face"></span><span class="edge-arrow">➤</span><span class="edge-goal"></span>';arrow.onclick=()=>choose(p.i);$('edgeHints').append(arrow);p.edgeHint=arrow;});
 gameReady=true;seedRequest();nextRequestAt=14000;
 $('resetGame').onclick=()=>{for(const p of people){p.mission=null;p.deferredRequest=null;p.ride=null;p.visit=0;p.rewardedVisit=-1;p.route=[];p.gRoute=[];p.gFull=[];p.gPending=false;p.gRequest=(p.gRequest||0)+1;p.cooldown=0}stars=0;coins=0;preferredTransport='walk';unlocked.clear();equipped.clear();shopOpen=false;saveProgress();gameClock=0;nextRequestAt=14000;requestCursor=0;seedRequest();$('settingsDialog').close();fit();drawGoogleLines();updateUI()};
}

function iconButton(icon,label,cls,fn){const b=document.createElement('button');b.type='button';b.textContent=icon;b.className=cls;b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b}
function reward(p,complete){
 if(complete){stars++;coins+=COINS_PER_ACTIVITY;saveProgress()}
 chime();const old=$('celebration');if(old)old.remove();clearTimeout(celebrationTimer);
 const el=document.createElement('div');el.id='celebration';el.setAttribute('role','status');el.setAttribute('aria-label',complete?'Congratulations! Five coins and a star!':'Great job! Journey started!');el.textContent=complete?'🎉 🪙 +5 ⭐':'🎉 👍';map.append(el);
 celebrationTimer=setTimeout(()=>el.remove(),1600);
}
function dispatchTrip(to){
 const p=people[selected];if(!familyEnabled(p)||moving(p)||gLoading||(!p.gAtName&&p.at===to))return;
 let m=p.mission;if(m&&m.stage!=='request')return;
 if(m?.rewardable&&m.to===to){m.stage='transport';m.routeFailed=false}
 else{if(m?.rewardable)p.deferredRequest=m;m=setTask(p,to,'transport',false)}
 viewKey='';startTransport(p);
}
function restoreRequest(p){p.mission=p.deferredRequest||null;p.deferredRequest=null;if(p.mission){p.mission.stage='request';p.mission.routeFailed=false;}else p.cooldown=gameClock+10000;viewKey='';}
function backToDestinations(p){const m=p.mission;if(!m)return;if(m.rewardable){m.stage='request';m.routeFailed=false}else restoreRequest(p);viewKey='';updateUI()}
function leaveActivity(p){if(p.mission?.stage!=='activity')return;p.mission=null;p.deferredRequest=null;p.cooldown=gameClock+24000;viewKey='';updateUI()}
async function startTransport(p){
 const m=p?.mission;if(!m||m.stage!=='transport'||moving(p)||gLoading)return;
 const t=reserveTransport(p);p.to=m.to;m.departedFrom=p.at;m.departedCustom=!!p.gAtName;p.travelElapsed=0;p.travelDuration=0;m.routeFailed=false;m.stage='travel';const token=m.token;updateUI();if(paused)togglePause();
 let ok=false;try{ok=await trip(p,m.to)}catch{}
 if(!p.mission||p.mission.token!==token)return;
 if(ok===false){releaseTransport(p,true);if(m.rewardable)m.stage='request';else restoreRequest(p);viewKey='';updateUI();return}
 if(ok===true&&m.stage==='travel'&&t.fare)notifyText(t.icon+' −'+t.fare+' 🪙');
}
function missionArrived(p){
 const m=p.mission;if(!m||m.stage!=='travel'||m.to!==p.at)return;
 releaseTransport(p);
 if(m.departedFrom===p.at&&!m.departedCustom){restoreRequest(p);updateUI();return}
 p.visit=(p.visit||0)+1;
 if(!m.rewardable){restoreRequest(p);updateUI();return}
 m.stage='activity';m.arrivalVisit=p.visit;m.step=0;m.finished=false;makeChoices(m);viewKey='';updateUI()
}
function gentleHint(target){if(!target)return;target.classList.remove('nudge');requestAnimationFrame(()=>target.classList.add('nudge'))}
function pickItem(p,choice){
 const m=p.mission;if(!m||m.stage!=='activity'||!m.rewardable||m.finished||m.arrivalVisit!==p.visit||p.rewardedVisit===p.visit)return;
 if(choice!==m.steps[m.step]){gentleHint($('activityPrompt').querySelector('.activity-current'));return}
 chime();
 if(m.step===m.steps.length-1){
  m.finished=true;p.rewardedVisit=p.visit;reward(p,true);viewKey='';updateUI();
  setTimeout(()=>{if(p.mission!==m)return;p.mission=null;p.cooldown=gameClock+24000;nextRequestAt=Math.max(nextRequestAt,gameClock+6000);viewKey='';updateUI()},1100);
 }else{m.step++;makeChoices(m);viewKey='';updateUI()}

}
function renderGame(){
 $('shopToggle').textContent=shopOpen?'✕ 🪙 '+coins:'🪙 '+coins;$('shopToggle').setAttribute('aria-label',shopOpen?'Close coin shop':'Open coin shop, '+coins+' coins');$('shopToggle').setAttribute('aria-pressed',shopOpen);$('helpNext').classList.toggle('has-request',people.some(p=>familyEnabled(p)&&p.mission?.rewardable&&p.mission.stage!=='travel'&&!p.mission.finished));
 $('rewardCount').textContent='⭐ '+stars;$('rewardCount').setAttribute('aria-label',stars+' stars earned');
 for(const p of people){
  const m=p.mission;const goal=m?.stage==='activity'?(m.finished?'✅':m.steps[m.step][0]):m?.stage==='travel'?transportIcon(p):m?.stage==='transport'?'🚦':m?places[m.to].emoji:'';
  const bubble=p.pin.querySelector('.request-bubble');bubble.hidden=!goal;bubble.textContent=goal;
  let charm=p.pin.querySelector('.pet-charm');if(!charm){charm=document.createElement('span');charm.className='pet-charm';p.pin.append(charm)}charm.textContent=(equipped.has('puppy')?'🐶':'')+(equipped.has('balloon')?'🎈':'');charm.hidden=p.santa||!charm.textContent;
  p.pin.classList.toggle('needs-help',!!m?.rewardable&&m.stage!=='travel');p.card.classList.toggle('needs-help',!!m?.rewardable&&m.stage!=='travel');
  let badge=p.card.querySelector('.person-goal');if(!badge){badge=document.createElement('span');badge.className='person-goal';p.card.append(badge)}badge.hidden=!goal;badge.textContent=goal;
  p.card.setAttribute('aria-label',p.name+(m?' '+(m.stage==='activity'?'needs '+m.steps[m.step][1]:m.stage==='travel'?'travelling to ':'wants to go to ')+ (m.stage==='activity'?'':places[m.to].name):''));
 }
 const p=people[selected],m=p?.mission;const activity=m?.stage==='activity',transport=m?.stage==='transport',travelling=m?.stage==='travel';
 const key=[selected,m?.token,m?.stage,m?.rewardable,m?.step,m?.finished,m?.routeFailed,p?.transport,p?.gApprox,shopOpen,coins,preferredTransport,people.map(q=>q.ride?.id||'').join(','),[...unlocked].join(','),[...equipped].join(','),p?.at,p?.gAtName,activeCount(),gLoading,gMode].join('|');
 if(viewKey===key)return;viewKey=key;
 const info=$('selectedInfo');info.hidden=!!activity||shopOpen;info.replaceChildren();
 const face=document.createElement('span');face.className='choose-icon';if(p)faceContent(face,p);else face.textContent='👆';info.append(face);
 const goal=document.createElement('span');goal.className='selected-goal';goal.textContent=!p?'👥':p.santa?'🎅 ❄️':m?(activity?places[m.to].emoji+'  '+m.steps[m.step][0]:m.stage==='travel'?transportIcon(p)+'  '+places[m.to].emoji+(p.gApprox?'  🧩':''):m.stage==='transport'?'🚦  '+places[m.to].emoji:'➜  '+places[m.to].emoji):places[p.at].emoji;
 goal.setAttribute('aria-label',p? p.name+(m?' '+(activity?'needs '+m.steps[m.step][1]:'wants '+places[m.to].name):' at '+places[p.at].name):'Choose a family member');info.append(goal);
 if(transport&&!shopOpen){const back=iconButton('✕','Choose another destination','local-activity',()=>backToDestinations(p));info.append(back)}
 const dest=$('destinations');dest.hidden=shopOpen||!!activity||!!transport||!!travelling||!!p?.santa;[...dest.children].forEach((b,i)=>{b.disabled=!familyEnabled(p)||gLoading||moving(p)||m?.stage==='travel'||(p.at===i&&!p.gAtName);b.classList.toggle('glow',!!m&&m.stage==='request'&&m.to===i);b.setAttribute('aria-label',places[i].name+(m?.stage==='request'&&m.to===i?' — requested':''))});
 const a=$('activity'),prompt=$('activityPrompt');a.hidden=!activity||shopOpen;prompt.hidden=!activity||shopOpen;a.replaceChildren();prompt.replaceChildren();
 if(activity&&!shopOpen){
  const context=document.createElement('div');context.className='activity-context';
  const portrait=document.createElement('span');portrait.className='prompt-face';faceContent(portrait,p);
  const place=document.createElement('span');place.textContent=places[m.to].emoji;context.append(portrait,place);
  const progress=document.createElement('div');progress.className='activity-checklist';progress.setAttribute('aria-label',m.finished?'All items completed':(m.step+1)+' of '+m.steps.length+' — find '+m.steps[m.step][1]);
  m.steps.forEach((s,i)=>{
   const item=document.createElement('div');item.className='checklist-item';const done=m.finished||i<m.step;const current=!m.finished&&i===m.step;
   item.classList.toggle('done',done);item.classList.toggle('activity-current',current);
   item.setAttribute('aria-label',s[1]+(done?' collected':current?' — find this one':' — next'));
   const picture=document.createElement('span');picture.className='checklist-picture';picture.textContent=s[0];
   const tick=document.createElement('span');tick.className='checklist-tick';tick.textContent=done?'✓':'';
   item.append(picture,tick);progress.append(item)
  });
  const exit=iconButton('✕','Leave activity and choose another destination','activity-exit',()=>leaveActivity(p));prompt.append(context,progress,exit);
  const choices=document.createElement('div');choices.className='activity-choices';m.choices.forEach(c=>{const b=iconButton(c[0],c[1],'item-choice',()=>pickItem(p,c));b.disabled=!!m.finished;choices.append(b)});
  a.append(choices);
 }
 const tp=$('transportPanel');tp.hidden=true;tp.replaceChildren();
 const jp=$('journeyPanel');jp.hidden=!travelling||shopOpen;jp.replaceChildren();
 if(travelling&&!shopOpen){const road=document.createElement('div');road.className='journey-road';road.innerHTML='<div class="journey-fill"></div><span class="journey-vehicle"></span>';road.querySelector('.journey-vehicle').textContent=transportIcon(p);const finish=document.createElement('span');finish.className='journey-finish';finish.textContent=places[m.to].emoji;jp.append(road,finish);updateJourneyMeter(p)}
 const sp=$('shopPanel');sp.hidden=!shopOpen;sp.replaceChildren();
 if(shopOpen){
  const grid=document.createElement('div');grid.className='shop-grid';
  for(const u of upgrades){
   const owned=hasUnlock(u.id),vehicle=transports.some(t=>t.id===u.id),active=owned&&(vehicle?preferredTransport===u.id:equipped.has(u.id)),busy=vehicleBusy(u.id);
   const b=iconButton(u.icon,u.label+(owned?(active?' — selected':' — select'):' — '+u.cost+' coins')+(u.fare?' · '+u.fare+' coins per trip':'')+(busy?' · in use':''),'upgrade-choice',()=>buyUpgrade(u.id));
   const mark=document.createElement('span');mark.className='upgrade-price';mark.textContent=owned?(busy?'⏳':active?'✅':'✓'):'🪙 '+u.cost;
   if(u.fare){const fee=document.createElement('small');fee.className='trip-fee';fee.textContent=u.fee+u.fare;mark.append(fee)}
   b.append(mark);b.disabled=!owned&&coins<u.cost;b.classList.toggle('owned',owned);b.classList.toggle('preferred',active);grid.append(b)
  }
  sp.append(grid)
 }
 $('playPanel').hidden=!p||activity||transport||shopOpen;
}
function updateJourneyMeter(p){
 const jp=$('journeyPanel');if(jp.hidden||!p)return;
 const progress=Math.min(98,Math.max(0,(p.travelElapsed||0)/travelSeconds(p)*100));
 jp.style.setProperty('--journey-progress',progress+'%');
 jp.setAttribute('aria-label',transportFor(p).label+(p.gApprox?' pretend shortcut':'')+' journey to '+places[p.mission?.to??p.to].name+', '+Math.round(progress)+' percent complete')
}
function gameFrame(t){
 const dt=Math.min(750,t-(gameLast||t));gameLast=t;if(!paused&&!gLoading){gameClock+=dt;for(const p of people){if(p.mission?.stage==='travel'&&moving(p)&&!p.gPending)p.travelElapsed=(p.travelElapsed||0)+dt/1000}}if(!gLoading&&!placement)for(const p of people){if(familyEnabled(p)&&p.mission?.stage==='transport'&&!moving(p))startTransport(p)}if(people[selected]?.mission?.stage==='travel'&&!shopOpen)updateJourneyMeter(people[selected]);
 if(!paused&&!gLoading&&!placement&&!shopOpen&&!$('settingsDialog').open&&gameClock>=nextRequestAt&&activeCount()<MAX_MISSIONS){
  const order=people.filter(familyEnabled).map(p=>p.i);let p;
  for(let n=0;n<order.length;n++){const q=people[order[requestCursor++%order.length]];if(!q.mission&&!moving(q)&&q.cooldown<=gameClock){p=q;break}}
  if(p){const preferred=[[7,0,3,8],[6,7,0,3],[3,4,5,0],[8,5,2,9],[1,2,8,0],[6,1,2,0]][p.i]||[0,2,3,5,8];let to=preferred[Math.floor(Math.random()*preferred.length)];const candidates=preferred.filter(i=>i!==p.at&&(gMode&&p.geo?geoDist(p.geo,geoPlaces[i])>850:distance(p,nodes[places[i].node])>180));if(candidates.length)to=candidates[Math.floor(Math.random()*candidates.length)];if(to===p.at)to=(to+1)%places.length;requestFor(p,to);nextRequestAt=gameClock+30000}else nextRequestAt=gameClock+3000;
 }
 if(gameLast&&Math.floor(t/100)!==Math.floor((t-dt)/100))updateEdges();
}
function updateEdges(){
 const mw=map.clientWidth,mh=map.clientHeight;let occupied=[];
 for(const p of people){const arrow=p.edgeHint,m=p.mission;
  if(!familyEnabled(p)||!m?.rewardable||m.stage==='travel'||placement||p.pin.hidden){arrow.hidden=true;continue}
  const x=parseFloat(p.pin.style.left),y=parseFloat(p.pin.style.top);if(!Number.isFinite(x)||!Number.isFinite(y)||(x>=35&&x<=mw-55&&y>=75&&y<=mh-15)){arrow.hidden=true;continue}
  const dx=x-mw/2,dy=y-mh/2;let ax=Math.max(35,Math.min(mw-66,x)),ay=Math.max(82,Math.min(mh-58,y));for(const pos of occupied)if(Math.hypot(ax-pos[0],ay-pos[1])<60)ay=ay+64>mh-58?ay-64:ay+64;ay=Math.max(75,Math.min(mh-45,ay));occupied.push([ax,ay]);
  arrow.hidden=false;arrow.style.left=ax+'px';arrow.style.top=ay+'px';arrow.querySelector('.edge-arrow').style.transform='rotate('+Math.atan2(dy,dx)+'rad)';faceContent(arrow.querySelector('.edge-face'),p);arrow.querySelector('.edge-goal').textContent=m.stage==='activity'?(m.finished?'✅':m.steps[m.step][0]):places[m.to].emoji;arrow.setAttribute('aria-label','Find '+p.name);
 }
}
