// Original locally rendered illustrated faces. No image provider, downloads or fees.
const portraitNames=['Sunny','Alex','Rosie','Sam','Willow','River','Poppy','Robin','Grandma','Grandpa','Santa'];
const portraitImages=portraitNames.map((name,i)=>{
 const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d');
 const skin=['#f5c399','#b97b55','#e3a775','#754b39','#f4cfaa','#c68f64'][i%6],hair=['#73482f','#24282c','#ae5942','#302c29','#c38a40','#4a3628','#815e48','#3c3635','#d8d9d7','#bfc2c3','#fff'][i],bg=['#cce9dd','#d9e7f5','#f4d8e8','#f8e4b9','#e6dcfa'][i%5];
 const ellipse=(a,b,rx,ry,fill)=>{x.fillStyle=fill;x.beginPath();x.ellipse(a,b,rx,ry,0,0,Math.PI*2);x.fill()};
 x.fillStyle=bg;x.fillRect(0,0,160,160);
 ellipse(80,160,59,40,i===10?'#bc293a':['#307d8b','#945ab0','#d77e42','#347d66'][i%4]);
 ellipse(80,75,53,60,hair);
 ellipse(80,83,42,46,skin);ellipse(37,83,8,12,skin);ellipse(123,83,8,12,skin);
 if(i!==10){ellipse(80,36,43,25,hair);ellipse(49,49,16,24,hair);if(i%2===0)ellipse(111,52,15,27,hair);}
 if(i===10){ellipse(80,102,48,37,'#fff');x.fillStyle='#bd293b';x.beginPath();x.moveTo(26,48);x.lineTo(83,4);x.lineTo(138,50);x.closePath();x.fill();ellipse(80,50,53,12,'#fff');ellipse(87,7,12,12,'#fff')}
 ellipse(65,79,4,5,'#263238');ellipse(95,79,4,5,'#263238');ellipse(53,93,8,4,'#db8b8260');ellipse(107,93,8,4,'#db8b8260');
 if(i===8||i===9){x.strokeStyle='#435362';x.lineWidth=3;for(const a of [65,95]){x.beginPath();x.ellipse(a,79,12,10,0,0,Math.PI*2);x.stroke()}x.beginPath();x.moveTo(77,78);x.lineTo(83,78);x.stroke()}
 x.strokeStyle='#864e45';x.lineWidth=3;x.lineCap='round';x.beginPath();x.arc(80,96,12,.15,Math.PI-.15);x.stroke();
 return c.toDataURL('image/png');
});
function validPhoto(v){return typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<170000}
function faceContent(el,p){
 el.replaceChildren();const src=validPhoto(p.photo)?p.photo:portraitImages[p.portrait];
 if(src){const img=document.createElement('img');img.src=src;img.alt='';img.draggable=false;el.append(img);}else el.textContent=p.emoji;
}
async function resizeFace(file){
 if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Choose a JPG, PNG or WebP under 8 MB.');
 const bitmap=await createImageBitmap(file);try{const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d'),s=Math.min(bitmap.width,bitmap.height);x.drawImage(bitmap,(bitmap.width-s)/2,(bitmap.height-s)/2,s,s,0,0,160,160);return c.toDataURL('image/jpeg',.85)}finally{bitmap.close()}
}
