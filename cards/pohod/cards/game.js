{
const {R,CARDS,IDS,GROUPS,TANKS,TRAITS,PLAYABLE,PRESETS,ARENAS,RIVALS,HEROES,ULTS,SKILLS,TIERS,LEVELS,HABITS,LADDER,DEED,DEEDS,learned,squad,WORLD,N,Z,VMAX,Battle,Brain,shuffle,clamp}=CardWar;
const INK='#1a0e12',CREAM='#f6e7c1',YELLOW='#ffc62e',BLUE='#4fc0ea',RED='#ef4a3a',PINK='#ff8b76',PX=77;
const AIM={min:100,max:400,slow:60,fast:400,slowGain:.35,speedMs:80,liftMs:60,liftUnits:12,tap:16},LOW=-.17,HIGH=1.536;
// То же самое, но когда карту сыграл соперник.
const FOE={saw:'Пила катится по земле и в гору. Её остановит стена.',ball:'Его мячик прискачет к вам.',anvil:'Его снаряд рухнет сверху камнем.',acid:'После попадания вам больнее от всего.',
  oil:'Вы в масле. Уезжайте, оно вспыхнет от взрыва.',hive:'Пчёлы жалят рядом с ульем. Уезжайте или взорвите его.',geyser:'Ударит после вашего хода. Уезжайте!',totem:'Приносит ему заряды. Взорвите.',rink:'На льду вас отбросит от попадания.',
  scan:'Снял вашу ловушку и мины.',rain:'Огонь погас. Мокрых сильнее бьёт молния.',gift:'У вас в руке бомба с часами. Сыграйте её, чтобы выбросить.',drain:'Половина урона этого хода вылечит его.',dive:'Он может обрушить снаряд прямо в полёте.',tick:'Он выбросил вашу бомбу.',
  rocket:'Его выстрел полетит быстро и прямо.',volley:'Он выстрелит тремя снарядами сразу.',drill:'Его выстрел пройдёт сквозь землю и стены.',grenade:'Его граната будет скакать и взорвётся.',fire:'Его выстрел подожжёт землю. Не стойте в огне.',snow:'Его ком покатится по земле. Стена остановит.',boom:'Его выстрел развернётся и ударит сзади.',magnet:'Его снаряд сам довернёт к вам.',minigun:'Он выпустит очередь из 12 пуль.',hail:'Его выстрел рассыплется на пять снарядов.',bomb:'Его взрыв будет вдвое шире.',rail:'Он ударит прямым лучом.',air:'После его выстрела упадут пять бомб.',flame:'Он жжёт всё на 14 метров.',
  pad:'Снаряды от него отскакивают, и ваши тоже.',wall:'Держит три попадания. Бур проходит насквозь.',mound:'Он поднял холм.',portal:'Вы тоже можете стрелять через эти кольца.',pit:'Земля провалилась. Из ямы можно выехать.',flak:'Собьёт ваш первый снаряд. Обманите её или бейте буром.',hole:'Гнёт и ваши снаряды.',tornado:'Подбрасывает вверх и ваши снаряды.',turret:'Выстрелит в вас ещё три раза. Взорвите её.',copter:'Будет бить сверху три хода. Собьёте, перестанет.',meteor:'Рухнет в отмеченное место после вашего хода. Уезжайте!',
  charge:'Его выстрел будет в полтора раза сильнее.',tracer:'Он видит весь полёт своего снаряда.',fuel:'Он проедет вдвое дальше.',battery:'В следующем ходу у него будет на 3 заряда больше.',freeze:'В этом ходу вы не сможете ехать.',quake:'Холмы сгладились, всё с земли снесено.',push:'Он отбросил вас на 8 метров.',fog:'В этом ходу подсказки прицела не будет.',shield:'Весь урон по нему вдвое меньше до его хода.',balloon:'Он в небе на два хода. Попадание собьёт его.',bolt:'Молния бьёт в самую высокую точку.',repair:'Он вернул пятую часть прочности.',
  twin:'Он выстрелит дважды.',rampart:'Он закрылся высоким валом.',leap:'Он перелетел на новое место.',lasso:'Он подтянул вас на 9 метров.',storm:'В этом ходу сильный ветер дует вам в лицо.',deckgun:'Пушечка выстрелит в вас три раза.',trade:'Вы поменялись местами.'};
const BACK={portal:'#5b35b0',pad:'#2b8a8f',wall:'#b56a2b',meteor:'#a92f2f',swap:'#2f7d4f',thief:'#7a2f86',energy:'#256b9e',snow:'#3b7fc4',hook:'#a8702c',balloon:'#d0607a',counter:'#4a3aa0',pit:'#7a4a2a',tornado:'#3f7f86',charge:'#c2452a',battery:'#2f7d4f',push:'#a8542c',fog:'#5b6680',bolt:'#3a3f9a',thorns:'#93305a',eject:'#2f6fa8',phoenix:'#8a2430',trade:'#6a4ab0',saw:'#a8502c',ball:'#2f8a5a',anvil:'#3f5f9a',acid:'#5a2f7a',oil:'#a8702c',hive:'#3f7f4a',geyser:'#2b6f9a',totem:'#8a3a3a',rink:'#2f6fa8',rain:'#3a4f8a',dice:'#a83a6a',gift:'#2f7a6a',drain:'#4a1f3a',toll:'#7a5a1f',net:'#4a5a6a',dive:'#b0482c',scan:'#4f7a3a'};
const cv=document.getElementById('c'),g=cv.getContext('2d'),coarse=matchMedia('(pointer:coarse)').matches;

// ---- Картинки и звук ----
const img={},load=n=>{img[n]=new Image();img[n].onload=()=>landKey='';img[n].src='cards/img/'+n+'.webp'};
for(const n of['fire_btn','burst','puff','mine','turret_base','turret_gun','hole','ice','mirror','w_Shell','w_Drill','w_Cluster','w_Shard','w_Rocket','w_Volley','w_Grenade','w_Napalm','w_Boomerang','w_Minigun','w_Bomb','w_Sniper','w_Airstrike','w_Flamethrower','w_SkyBomb','flak_base','flak_gun','copter','copter_rotor','fire0','card_quake','card_ricochet','card_fire','hill','moon','wind','card_magnet','card_copy','card_shield','card_repair','card_twin','card_jumpjets','turret','sight','fuel'])load(n);
for(const c of Object.values(CARDS))if(/^Icon/.test(c.icon))load(c.icon);
for(const t in TANKS)for(const n of[t+'_body',t+'_barrel','Face_'+t])load(n);
for(const a in ARENAS)for(const p of['bg_','soil_','cover_'])load(p+a);
const art={};
function rays(c){const k=document.createElement('canvas');k.width=k.height=256;const q=k.getContext('2d');q.fillStyle=c;q.fillRect(0,0,256,256);q.fillStyle='rgba(255,255,255,.13)';for(let i=0;i<12;i++){q.beginPath();q.moveTo(128,128);q.arc(128,128,220,i*.5236,i*.5236+.26);q.fill()}q.lineJoin=q.lineCap='round';return[k,q]}
function ink(q,path,fill,w=12){q.beginPath();path(q);q.lineWidth=w;q.strokeStyle=INK;q.stroke();q.fillStyle=fill;q.fill()}
const poly=(...p)=>q=>{q.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)q.lineTo(p[i],p[i+1]);q.closePath()};
const DRAW={
  portal(q){for(const[x,y,c]of[[82,150,'#ff9b2e'],[176,102,'#35c7ff']]){ink(q,k=>k.ellipse(x,y,40,66,0,0,7),c);ink(q,k=>k.ellipse(x,y,22,46,0,0,7),'#20103a',6)}},
  pad(q){ink(q,poly(46,160,210,160,196,216,60,216),'#5b4a6b');for(const x of[82,128,174]){q.lineWidth=10;q.strokeStyle=CREAM;q.beginPath();q.moveTo(x-14,206);q.lineTo(x+14,192);q.lineTo(x-14,178);q.stroke()}ink(q,k=>k.roundRect(34,136,188,28,14),YELLOW);ink(q,poly(128,28,176,82,146,82,146,118,110,118,110,82,80,82),'#fff')},
  wall(q){for(let r=0;r<4;r++)for(let c=0;c<3;c++)ink(q,k=>k.roundRect(58+c*50-(r%2?20:0),52+r*42,48,40,6),r%2?'#d8955a':'#c17a43',9)},
  meteor(q){ink(q,poly(236,14,150,60,210,30,120,110,180,140,240,60),'#ff8a2a');ink(q,poly(222,40,140,96,176,128),'#ffd84a',5);ink(q,k=>k.arc(108,150,62,0,7),'#7a5148');for(const[x,y,r]of[[86,132,14],[124,170,18],[130,122,9]])ink(q,k=>k.arc(x,y,r,0,7),'#553630',5)},
  swap(q){ink(q,poly(40,96,150,96,150,60,220,112,150,164,150,130,40,130),YELLOW);ink(q,poly(216,176,106,176,106,142,36,192,106,240,106,208,216,208),'#4fc0ea')},
  thief(q){q.save();q.translate(150,120);q.rotate(.2);ink(q,k=>k.roundRect(-44,-64,88,128,12),CREAM);q.fillStyle=RED;q.font='80px "Russo One"';q.textAlign='center';q.textBaseline='middle';q.fillText('?',0,6);q.restore();ink(q,k=>{k.moveTo(20,256);k.lineTo(34,176);k.quadraticCurveTo(60,130,96,140);k.lineTo(128,150);k.quadraticCurveTo(140,164,120,172);k.lineTo(132,186);k.quadraticCurveTo(134,204,112,206);k.lineTo(100,256);k.closePath()},'#3c2a4d')},
  snow(q){ink(q,poly(0,256,0,120,256,216,256,256),'#cfe6fb');ink(q,k=>k.arc(120,104,66,0,7),'#fff');q.lineWidth=9;q.strokeStyle='#9cc4ea';q.beginPath();q.arc(120,104,44,.4,2.4);q.stroke();q.lineWidth=11;q.strokeStyle=INK;for(const y of[40,70]){q.beginPath();q.moveTo(20,y);q.lineTo(46,y+8);q.stroke()}},
  hook(q){q.lineWidth=30;q.strokeStyle=INK;const l=k=>{k.beginPath();k.moveTo(20,226);k.quadraticCurveTo(90,200,120,140);k.moveTo(214,96);k.ellipse(156,96,58,46,-.4,0,7)};l(q);q.stroke();l(q);q.lineWidth=15;q.strokeStyle='#e3b05a';q.stroke()},
  balloon(q){ink(q,k=>{k.arc(128,96,72,2.6,.54);k.lineTo(146,180);k.lineTo(110,180);k.closePath()},'#ef4a3a');ink(q,k=>{k.moveTo(128,24);k.bezierCurveTo(92,60,96,140,116,180);k.lineTo(140,180);k.bezierCurveTo(160,140,164,60,128,24)},CREAM,6);ink(q,k=>k.roundRect(100,196,56,38,8),'#b56a2b')},
  counter(q){q.save();q.translate(128,128);q.rotate(-.15);ink(q,k=>k.roundRect(-52,-76,104,152,14),CREAM);q.fillStyle='#4fc0ea';q.fillRect(-36,-58,72,76);q.restore();q.lineCap='round';for(const[w,c]of[[46,INK],[26,RED]]){q.lineWidth=w;q.strokeStyle=c;q.beginPath();q.moveTo(48,52);q.lineTo(208,204);q.moveTo(208,52);q.lineTo(48,204);q.stroke()}},
  pit(q){ink(q,k=>{k.moveTo(-10,90);k.lineTo(66,90);k.quadraticCurveTo(80,200,128,202);k.quadraticCurveTo(176,200,190,90);k.lineTo(266,90);k.lineTo(266,266);k.lineTo(-10,266);k.closePath()},'#8a5a34');ink(q,poly(128,176,88,120,112,120,112,40,144,40,144,120,168,120),YELLOW)},
  tornado(q){for(const[y,w]of[[50,92],[88,74],[124,54],[158,36],[190,20]])ink(q,k=>k.ellipse(128+Math.sin(y*.05)*14,y,w,19,0,0,7),'#cfe9ec',10)},
  charge(q){ink(q,k=>{k.moveTo(128,20);k.quadraticCurveTo(214,110,186,186);k.quadraticCurveTo(168,238,128,238);k.quadraticCurveTo(88,238,70,186);k.quadraticCurveTo(58,130,96,96);k.quadraticCurveTo(100,124,116,128);k.quadraticCurveTo(108,70,128,20)},'#ff8a2a');ink(q,poly(128,112,176,164,146,164,146,214,110,214,110,164,80,164),YELLOW,9)},
  battery(q){ink(q,k=>k.roundRect(106,30,44,26,6),'#8b8b95');ink(q,k=>k.roundRect(70,52,116,176,18),'#3a4a42');for(const y of[178,134,90])ink(q,k=>k.roundRect(88,y,80,32,6),'#7ed957',6)},
  push(q){ink(q,poly(24,100,120,100,120,56,216,128,120,200,120,156,24,156),YELLOW);q.lineWidth=16;q.strokeStyle=INK;q.beginPath();q.moveTo(232,56);q.lineTo(232,200);q.stroke()},
  fog(q){for(const[x,y,r]of[[90,140,46],[166,140,50],[128,104,52]])ink(q,k=>k.arc(x,y,r,0,7),'#dfe5ee');q.fillStyle='#dfe5ee';q.beginPath();q.arc(128,136,48,0,7);q.fill();q.fillStyle=INK;for(const x of[104,152]){q.beginPath();q.arc(x,132,9,0,7);q.fill()}},
  bolt(q){ink(q,k=>{for(const[x,y,r]of[[80,72,36],[128,56,44],[180,72,38]]){k.moveTo(x+r,y);k.arc(x,y,r,0,7)}},'#8fa2c8');ink(q,poly(140,96,84,176,122,176,104,240,180,150,140,150,164,96),YELLOW)},
  thorns(q){const p=[];for(let i=0;i<16;i++){const a=i*Math.PI/8,r=i%2?56:104;p.push(128+Math.cos(a)*r,128+Math.sin(a)*r)}ink(q,poly(...p),'#c9ccd6');ink(q,k=>k.arc(128,128,40,0,7),RED)},
  eject(q){ink(q,k=>k.roundRect(40,196,176,28,10),'#5b4a6b');q.lineWidth=12;q.strokeStyle=CREAM;q.beginPath();q.moveTo(90,194);q.lineTo(120,176);q.lineTo(90,158);q.lineTo(120,140);q.stroke();ink(q,poly(150,24,216,92,176,92,176,166,124,166,124,92,84,92),YELLOW)},
  phoenix(q){ink(q,k=>{k.moveTo(128,60);k.quadraticCurveTo(170,20,236,40);k.quadraticCurveTo(220,130,160,150);k.lineTo(176,226);k.lineTo(128,190);k.lineTo(80,226);k.lineTo(96,150);k.quadraticCurveTo(36,130,20,40);k.quadraticCurveTo(86,20,128,60)},'#ff8a2a');ink(q,k=>k.arc(128,104,30,0,7),YELLOW)},
  trade(q){ink(q,k=>k.arc(72,128,40,0,7),BLUE);ink(q,k=>k.arc(184,128,40,0,7),RED);q.lineWidth=26;q.strokeStyle=INK;const a=k=>{k.beginPath();k.arc(128,120,84,3.7,5.7);k.moveTo(128+84*Math.cos(.55),136+84*Math.sin(.55));k.arc(128,136,84,.55,2.55)};a(q);q.stroke();q.lineWidth=12;q.strokeStyle=YELLOW;a(q);q.stroke()},
  saw(q){const p=[];for(let i=0;i<28;i++){const a=i*Math.PI/14,d=i%2?84:108;p.push(128+Math.cos(a+(i%2?.1:0))*d,118+Math.sin(a+(i%2?.1:0))*d)}ink(q,poly(...p),'#cfd4dc');ink(q,k=>k.arc(128,118,30,0,7),RED);ink(q,poly(-10,206,266,206,266,270,-10,270),'#8a5a34')},
  ball(q){q.setLineDash([16,14]);q.lineWidth=9;q.strokeStyle=CREAM;q.beginPath();q.moveTo(14,220);q.quadraticCurveTo(50,60,86,220);q.quadraticCurveTo(110,120,140,190);q.stroke();q.setLineDash([]);ink(q,k=>k.arc(166,110,66,0,7),'#ef4a3a');ink(q,k=>{k.moveTo(108,78);k.quadraticCurveTo(170,120,224,78);k.lineTo(232,112);k.quadraticCurveTo(170,156,100,112);k.closePath()},YELLOW,8)},
  anvil(q){ink(q,poly(22,82,234,82,234,116,166,138,160,176,196,206,196,232,60,232,60,206,96,176,90,138,22,104),'#6a7280');q.lineWidth=10;q.strokeStyle=CREAM;for(const x of[70,128,186]){q.beginPath();q.moveTo(x,16);q.lineTo(x,60);q.stroke()}},
  acid(q){ink(q,k=>{k.moveTo(102,40);k.lineTo(154,40);k.lineTo(154,100);k.lineTo(214,206);k.quadraticCurveTo(218,232,190,232);k.lineTo(66,232);k.quadraticCurveTo(38,232,42,206);k.lineTo(102,100);k.closePath()},'#e8f4ee');q.fillStyle='#8fe03a';q.beginPath();q.moveTo(80,150);q.lineTo(176,150);q.lineTo(206,214);q.lineTo(50,214);q.fill();for(const[x,y,r]of[[108,184,13],[150,172,9],[138,124,8]])ink(q,k=>k.arc(x,y,r,0,7),'#d6ff8a',6);ink(q,k=>k.roundRect(92,20,72,24,8),'#a8703a')},
  oil(q){ink(q,k=>{k.moveTo(128,24);k.quadraticCurveTo(190,108,182,148);k.arc(128,148,54,0,Math.PI);k.quadraticCurveTo(66,108,128,24)},'#2a2430');q.lineWidth=9;q.strokeStyle='#8a7fb0';q.beginPath();q.arc(128,148,34,1.8,3);q.stroke();ink(q,k=>k.ellipse(128,222,104,20,0,0,7),'#2a2430')},
  hive(q){for(const[y,w]of[[70,48],[108,72],[148,80],[188,62]])ink(q,k=>k.roundRect(128-w,y-20,w*2,40,20),'#f0b030');ink(q,k=>k.arc(128,150,20,0,7),INK);for(const[x,y]of[[36,60],[214,48],[222,200]]){ink(q,k=>k.ellipse(x,y-12,12,16,0,0,7),'#fff',5);ink(q,k=>k.ellipse(x,y,18,13,0,0,7),YELLOW,6)}},
  geyser(q){ink(q,k=>{k.moveTo(100,216);k.quadraticCurveTo(116,120,60,60);k.quadraticCurveTo(96,40,112,70);k.quadraticCurveTo(128,10,146,70);k.quadraticCurveTo(164,40,198,60);k.quadraticCurveTo(140,120,156,216);k.closePath()},'#8fdcff');ink(q,poly(20,266,86,196,170,196,236,266),'#8a5a34');for(const[x,y]of[[40,110],[216,110],[206,150]])ink(q,k=>k.arc(x,y,11,0,7),'#fff',6)},
  totem(q){for(const[y,c]of[[196,'#c1493a'],[136,'#e3a23a'],[76,'#4f9ac0']]){ink(q,k=>k.roundRect(72,y-28,112,58,12),c);q.fillStyle=INK;for(const x of[102,154]){q.beginPath();q.arc(x,y-4,9,0,7);q.fill()}q.fillRect(106,y+10,44,8)}ink(q,poly(72,56,20,30,72,86),'#e3a23a');ink(q,poly(184,56,236,30,184,86),'#e3a23a')},
  rink(q){ink(q,k=>k.ellipse(128,196,116,40,0,0,7),'#bfe8ff');ink(q,k=>{k.moveTo(88,30);k.lineTo(140,30);k.lineTo(144,90);k.quadraticCurveTo(190,100,196,138);k.lineTo(88,138);k.closePath()},CREAM);q.lineWidth=12;q.strokeStyle=INK;q.beginPath();q.moveTo(104,138);q.lineTo(104,162);q.moveTo(176,138);q.lineTo(176,162);q.moveTo(78,166);q.lineTo(204,166);q.stroke()},
  rain(q){ink(q,k=>{for(const[x,y,z]of[[80,96,44],[134,74,54],[190,98,42]]){k.moveTo(x+z,y);k.arc(x,y,z,0,7)}},'#c3d2ea');for(const[x,y]of[[62,170],[110,196],[158,170],[204,196]])ink(q,k=>{k.moveTo(x,y-26);k.quadraticCurveTo(x+22,y+8,x,y+24);k.quadraticCurveTo(x-22,y+8,x,y-26)},'#4fc0ea',8)},
  dice(q){for(const[x,y,a,c]of[[92,108,-.25,CREAM],[166,158,.3,'#ef6a5a']]){q.save();q.translate(x,y);q.rotate(a);ink(q,k=>k.roundRect(-54,-54,108,108,20),c);q.fillStyle=INK;for(const[u,v]of[[-26,-26],[26,26],[0,0],[-26,26],[26,-26]]){q.beginPath();q.arc(u,v,10,0,7);q.fill()}q.restore()}},
  gift(q){ink(q,k=>k.roundRect(46,104,164,128,12),'#ef4a3a');ink(q,k=>k.roundRect(34,78,188,42,10),'#ff7a5a');ink(q,poly(112,78,144,78,144,232,112,232),YELLOW,8);ink(q,k=>{k.ellipse(96,56,34,20,.4,0,7);k.moveTo(194,56);k.ellipse(160,56,34,20,-.4,0,7)},YELLOW);ink(q,k=>k.arc(180,184,38,0,7),CREAM);q.lineWidth=9;q.strokeStyle=INK;q.beginPath();q.moveTo(180,160);q.lineTo(180,184);q.lineTo(196,194);q.stroke()},
  drain(q){ink(q,k=>{k.moveTo(128,226);k.bezierCurveTo(20,150,30,60,92,60);k.quadraticCurveTo(120,60,128,92);k.quadraticCurveTo(136,60,164,60);k.bezierCurveTo(226,60,236,150,128,226)},'#e0324a');ink(q,poly(84,112,112,112,98,164),'#fff',8);ink(q,poly(144,112,172,112,158,164),'#fff',8)},
  toll(q){ink(q,k=>k.roundRect(40,150,40,90,6),'#8b8b95');q.save();q.translate(60,140);q.rotate(-.35);ink(q,k=>k.roundRect(-10,-18,190,36,8),CREAM);q.fillStyle=RED;for(const x of[20,80,140])q.fillRect(x,-12,30,24);q.restore();ink(q,k=>k.arc(172,186,44,0,7),YELLOW);ink(q,poly(180,152,154,192,170,192,164,222,192,180,176,180),CREAM,6)},
  net(q){ink(q,k=>k.ellipse(128,190,104,34,0,0,7),'#7a818c');const t=[];for(let i=0;i<8;i++){const x=34+i*27;t.push(poly(x,176,x+13,112-Math.sin(i*.45)*30,x+26,176))}for(const p of t)ink(q,p,'#dfe3ea',8);ink(q,k=>k.ellipse(128,200,34,12,0,0,7),RED,8)},
  scan(q){ink(q,k=>k.ellipse(120,206,96,24,0,0,7),'#8a5a34');ink(q,k=>k.ellipse(120,190,62,20,0,0,7),'#cfd4dc');q.lineWidth=26;q.strokeStyle=INK;q.beginPath();q.moveTo(120,186);q.lineTo(208,36);q.stroke();q.lineWidth=11;q.strokeStyle='#e3b05a';q.stroke();ink(q,k=>k.roundRect(140,84,62,42,8),RED);q.lineWidth=9;q.strokeStyle=YELLOW;for(const a of[34,54]){q.beginPath();q.arc(52,128,a,3.5,5.4);q.stroke()}},
  dive(q){q.setLineDash([16,14]);q.lineWidth=10;q.strokeStyle=CREAM;q.beginPath();q.moveTo(16,190);q.quadraticCurveTo(50,50,138,46);q.stroke();q.setLineDash([]);ink(q,poly(128,40,178,40,178,140,214,140,153,226,92,140,128,140),YELLOW)},
  energy(q){ink(q,poly(150,20,64,142,116,142,96,236,196,106,140,106),YELLOW,16)}
};
for(const k in DRAW){const[c,q]=rays(BACK[k]);DRAW[k](q);art[k]=c}
const clear={},bareIcon=n=>{if(!clear[n]){const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.lineJoin=q.lineCap='round';DRAW[n](q);clear[n]=c}return clear[n]};
// Значки без фона кладём на такие же лучи.
const onRays={card_quake:'#8a4a2a',card_ricochet:'#2b8f55',card_fire:'#7c1f2c',hill:'#3a62b8',moon:'#33306e',wind:'#c4622d',card_magnet:'#7a3aa8',card_copy:'#2b7a8f',card_shield:'#2f5f9a',card_repair:'#2f8a4a',card_twin:'#a8542c',card_jumpjets:'#2f8a7a',turret:'#5a4a8a',sight:'#2a5a4a',fuel:'#8a6a2a'};
for(const k in onRays)img[k].onload=()=>{const[c,q]=rays(onRays[k]);const z=img[k];q.drawImage(z,34,34,188,188);art[k]=c};
for(const q of Foes.LIST){img['Face_'+q.look]=new Image();img['Face_'+q.look].src='art/Face_'+q.look+'.webp'}
const icon=n=>art[n]||img[n];
let ac=null,mute=false;const wav={};
function sound(){if(ac){ac.resume?.();return}try{ac=new(window.AudioContext||webkitAudioContext)();for(const n of['explode','explodemini','shot','shot_heavy','destroy'])fetch('cards/img/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>wav[n]=b).catch(()=>{})}catch{}}
function sfx(n,v=.5,rate=1){if(!ac||mute||!wav[n])return;const s=ac.createBufferSource(),q=ac.createGain();s.buffer=wav[n];s.playbackRate.value=rate;q.gain.value=v;s.connect(q).connect(ac.destination);s.start()}
function tone(a,b,t=.15,v=.12,type='triangle'){if(!ac||mute)return;const o=ac.createOscillator(),q=ac.createGain(),n=ac.currentTime;o.type=type;o.frequency.setValueAtTime(a,n);o.frequency.exponentialRampToValueAtTime(b,n+t);q.gain.setValueAtTime(v,n);q.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(q).connect(ac.destination);o.start();o.stop(n+t)}

// ---- Экран ----
let W=1920,H=1080,S=1,turned=false,D=1,E=40;
function size(){
  const w=innerWidth,h=innerHeight;D=Math.min(devicePixelRatio||1,2);
  turned=matchMedia('(pointer:coarse)').matches&&h>w*1.1;
  const a=turned?h:w,b=turned?w:h;const inner=a-SAFE.left-SAFE.right;S=inner/1920;if(b/S<860)S=b/860;W=inner/S;E=40+Math.ceil(Math.max(SAFE.left,SAFE.right)/S);H=b/S;cv.width=w*D;cv.height=h*D;landKey='';
}
const setView=(dx=0,dy=0)=>{turned?g.setTransform(0,S*D,-S*D,0,innerWidth*D,0):g.setTransform(S*D,0,0,S*D,0,0);g.translate(dx+SAFE.left/S,dy)};
const toUi=e=>turned?{x:(e.clientY-SAFE.left)/S,y:(innerWidth-e.clientX)/S}:{x:(e.clientX-SAFE.left)/S,y:e.clientY/S};
const BASE=150,K=()=>W/WORLD,sx=x=>x*K(),sy=y=>H-BASE-y*K()*.95,wx=X=>X/K(),wy=Y=>(H-BASE-Y)/(K()*.95);
let landKey='';const landCv=document.createElement('canvas');
addEventListener('resize',size);

// ---- Состояние ----
let quest=null,state='off',tab='shot',stars=[],me='Ranger',disp=[{},{}],clock=0,time=0,rival=0,places=[],strikes=[],arena=null,deck=[],info='portal',b=null,brain=null,first=0,score=[0,0],level=0,skills={},bubble=[null,null];
let sel=-1,ghost=null,prev=null,fx=[],bits=[],pops=[],call=null,shake=0,slow=0,plan=null,wait=0,trails=[null,null],spin=0,landAnim=null,hint=0,hab={},cl={},ladder=false,moves=[];
const bare=k=>k.replace('+','');
try{const d=null;if(d&&TANKS[d.me]&&Array.isArray(d.deck)){me=d.me;deck=[...new Set(d.deck)].filter(k=>IDS.includes(k)).slice(0,R.deck);stars=(d.stars||[]).filter(k=>deck.includes(bare(k))||bare(k)===TANKS[me].sign).slice(0,R.stars+1);level=clamp(d.level|0,0,LEVELS.length-1);skills=d.skills||{};hab=d.hab||{};cl=d.cl||{}}}catch{}
const maxStars=()=>R.stars+(mySkills().includes('smith')?1:0),myHab=()=>Object.fromEntries(Object.entries(hab).map(([k,v])=>[k,[].concat(v)]));
const tiers=t=>[HEROES[t].own,...TIERS],mySkills=()=>squad(me,[...(skills[me]||[]),...tiers(me).map(q=>q[0])]);
// Случайный набор соперника: свой навык и по одному из двух рядов.
const anySkills=t=>squad(t,[HEROES[t].own,...shuffle(TIERS,Math.random)].filter(q=>q.length).map(q=>q[Math.random()*q.length|0]));
// Навык того же ряда меняется на месте. Навык нового ряда вытесняет тот, что выбран раньше.
const pickSkill=k=>{const m=mySkills(),row=tiers(me).find(q=>q.includes(k)),i=m.findIndex(o=>row.includes(o));if(m[i]===k)return;if(i>=0)m[i]=k;else{m.splice(1,1);m.push(k)}skills[me]=m};
if(deck.length<R.deck){deck=['portal','meteor','mirror','turret','hail','drill','rocket'];stars=['hail','portal']}
const habOf=k=>[].concat(hab[k]||[]);
const lvOf=k=>clamp(cl[k]||LADDER.length,1,LADDER.length);
const save=()=>{};
const go=s=>{state=s;clock=0};
function home(next){if(next)rival=(rival+1)%RIVALS.length;const last=arena;places=shuffle(Object.keys(ARENAS).filter(a=>a!==last),Math.random).slice(0,3);strikes=[];arena=null;go('home')}
function strike(i){if(strikes.length)return;strikes.push(i);clock=0;tone(500,120,.2);}
function fight(){save();score=[0,0];first=0;const rv=RIVALS[rival];const lv=LEVELS[level];b=new Battle([{tank:me,deck,stars,lv:quest.lv,skills:quest.skills||[],cl:quest.cl||{},hab:quest.hab||{}},{tank:rv.key,deck:rv.deck,stars:rv.stars}],arena,Math.random,first,quest.rule);b.tanks[1].look=rv.look;bubble=[null,null];say(1,'start');disp=[{},{}];brain=Deck.mind(quest.rule,Foes.mind(new Brain(1,Math.random,quest.err,1,rv.ults)));Deck.setup(b,quest.rule,quest.allies,quest.risk);Foes.setup(b);sel=-1;ghost=prev=null;fx=[];bits=[];pops=[];moves=[];call=null;plan=null;wait=1;trails=[null,null];landKey='';hint=0;ptr.clear();go('fight')}
const say=(i,k)=>{const h=HEROES[b.tanks[i].look];if(h&&!(bubble[i]&&bubble[i].t<1.6))bubble[i]={s:h.say[k],t:0}};
const mine=()=>state==='fight'&&b.side===0&&b.phase==='act'&&!b.over;

// ---- Ввод ----
const ptr=new Map(),keys=new Set();let hover={x:-1,y:-1};
const inside=(r,p)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;
const CW=172,CH=196,HN=R.hand,TW=HN*(CW+10)+388;
const L={
  left:()=>({x:20,y:H-128,w:140,h:112}),right:()=>({x:172,y:H-128,w:140,h:112}),fire:()=>({x:W-346,y:H-180,w:330,h:165}),
  tray:()=>({x:W/2-TW/2-24,y:H-CH-74,w:TW+36,h:CH+90}),hand:i=>({x:W/2-TW/2+i*(CW+10),y:H-CH-10-(sel===i?26:0),w:CW,h:CH}),
  queue:i=>{const x=W/2-TW/2+HN*(CW+10)+22,w=i?78:104;return{x:i?x+114+(i-1)*84:x,y:H-26-w,w,h:w}},skip:()=>({x:W/2-TW/2+HN*(CW+10)+16,y:H-CH-10,w:366,h:62}),levels:()=>({x:W-262,y:H-311,w:228,h:46}),rung:i=>{const w=(W-84)/7-12;return{x:48+i*(w+12),y:H*.4,w,h:H*.42}},habit:i=>({x:W-24-(4-i)*182,y:H-318+104,w:174,h:50}),
  face:i=>({x:W/2-RIVALS.length*166/2+i*166,y:118,w:158,h:122}),
  place:i=>({x:W/2-(3*500+60)/2+i*530,y:H-394,w:500,h:300}),
  tank:i=>{const w=Math.min(262,(W-50)/PLAYABLE.length-10);return{x:W/2-(PLAYABLE.length*(w+10)-10)/2+i*(w+10),y:104,w,h:H-370}},
  ult:()=>({x:24,y:H-318,w:132,h:132}),level:i=>({x:W-24-(LEVELS.length-i)*176,y:20,w:168,h:58}),skill:(t,i,n)=>{const w=(W-520)/n-14;return{x:496+i*(w+14),y:296+t*((H-286)/5),w,h:(H-286)/5-36}},
  tab:i=>({x:24+i*232,y:88,w:222,h:60}),
  card:i=>{const n=shown().length,c=Math.ceil(n/2),k=Math.max(7,c),w=Math.min(240,(W-48)/k-10),h=Math.min(300,(H-506)/2);return{x:W/2-(k*(w+10)-10)/2+(i%k)*(w+10),y:160+(i/k|0)*(h+10),w,h}},
  slot:i=>({x:24+i*168+(i?16:0),y:H-138,w:160,h:124}),
  preset:i=>({x:W-24-(PRESETS.length+1-i)*172,y:16,w:164,h:58}),go:()=>state==='hero'?{x:40,y:H-118,w:420,h:94}:{x:W-330,y:H-128,w:306,h:104},back:()=>({x:24,y:16,w:150,h:58}),mute:()=>({x:W/2+230,y:14,w:64,h:52}),
  quit:()=>({x:24,y:126,w:132,h:58}),
  end:i=>({x:W/2-690+i*465,y:H-150,w:445,h:100})
};
const shown=()=>IDS.filter(k=>CARDS[k].group===tab);
const zone=p=>state!=='fight'?'ui':inside(L.left(),p)||inside(L.right(),p)?'drive':inside(L.fire(),p)?'fire':inside(L.ult(),p)?'ult':sel>=0&&inside(L.skip(),p)?'skip':inside(L.tray(),p)&&![0,1,2,3].some(i=>inside(L.hand(i),p))?'tray':[0,1,2,3].some(i=>inside(L.hand(i),p))?'card':'field';
function toField(p,e){const id=b.tanks[0].hand[sel].id,air=/air|two/.test(CARDS[id].where);return b.snap(0,id,{x:wx(p.x),y:wy(p.y-(air&&e&&e.pointerType!=='mouse'?90:0))},prev)}
const where=()=>sel>=0?CARDS[b.tanks[0].hand[sel].id].where:null;
function choose(i){sel=i;ghost=prev=null;tone(500,760,.08,.07)}
function drop(){sel=-1;ghost=prev=null}
function put(pt){const id=b.tanks[0].hand[sel].id;if(!pt||!b.can(0,sel))return;if(CARDS[id].where==='two'&&!prev){prev=pt;ghost=null;tone(300,600,.15);return}
  const s=sel,pts=prev?[prev,pt]:[pt];drop();b.play(0,s,pts)}
cv.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button)return;e.preventDefault();cv.focus({preventScroll:true});sound();const p=toUi(e);
  if(state==='tank'){PLAYABLE.forEach((t,i)=>{if(inside(L.tank(i),p)){me=t;stars=stars.filter(k=>deck.includes(bare(k))||bare(k)===TANKS[me].sign);save();tone(400,600,.09)}});if(inside(L.go(),p)){save();go('hero')}return}
  if(state==='hero'){if(inside(L.back(),p))return go('tank');tiers(me).forEach((q,t)=>q.forEach((k,i)=>{if(inside(L.skill(t,i,q.length),p)){pickSkill(k);save();tone(500,900,.1)}}));if(inside(L.go(),p))home();return}
  if(state==='home'){if(inside(L.back(),p)&&!strikes.length)return go('hero');LEVELS.forEach((q,i)=>{if(inside(L.level(i),p)){level=i;save();tone(400,520,.08)}});RIVALS.forEach((r,i)=>{if(!strikes.length&&inside(L.face(i),p)){rival=i;score=[0,0];tone(400,520,.08)}});places.forEach((a,i)=>inside(L.place(i),p)&&strike(i));return}
  if(state==='deck'){
    if(ladder){const i=LADDER.findIndex((_,i)=>inside(L.rung(i),p));if(i>=0){cl[info]=i+1;const q=learned(i+1);if(!q.alt)stars=stars.map(k=>k===info+'+'?info:k);if(!q.star)stars=stars.filter(k=>bare(k)!==info);{const h=habOf(info).filter(k=>q.habits.includes(k)).slice(0,q.slots);if(h.length)hab[info]=h;else delete hab[info]}save();tone(400+i*90,700+i*120,.12)}else{ladder=false;tone(400,300,.08)}return}
    if(inside(L.levels(),p)){ladder=true;tone(400,700,.1);return}
    if(inside(L.back(),p))return home();
    Object.keys(GROUPS).forEach((k,i)=>{if(inside(L.tab(i),p)){tab=k;tone(400,500,.06)}});
    shown().forEach((id,i)=>{if(inside(L.card(i),p)){info=id;const k=deck.indexOf(id);if(k>=0){deck.splice(k,1);stars=stars.filter(s=>bare(s)!==id)}else if(deck.length<R.deck)deck.push(id);else{shake=.2;return}tone(k>=0?500:400,k>=0?300:700,.09)}});
    for(let i=0;i<=R.deck;i++)if(inside(L.slot(i),p)){const id=i?deck[i-1]:TANKS[me].sign;if(!id)break;info=id;if(!learned(lvOf(id)).star)tone(200,140,.12);else{const k=stars.findIndex(s=>bare(s)===id);if(k<0){stars.push(id);if(stars.length>maxStars())stars.shift()}else if(learned(lvOf(id)).alt&&stars[k]===id)stars[k]=id+'+';else stars.splice(k,1);tone(700,1200,.12)}}
    if(deck.includes(info)||info===TANKS[me].sign)Object.keys(HABITS).forEach((k,i)=>{if(inside(L.habit(i),p)){if(!learned(lvOf(info)).habits.includes(k)){tone(200,140,.12);return}let h=habOf(info);h=h.includes(k)?h.filter(x=>x!==k):[...h,k].slice(-learned(lvOf(info)).slots);if(h.length)hab[info]=h;else delete hab[info];save();tone(500,800,.1)}});
    PRESETS.forEach((q,i)=>{if(inside(L.preset(i),p)){deck=q[1].slice();stars=deck.slice(0,R.stars);tone(400,700,.1)}});if(inside(L.preset(PRESETS.length),p)){deck=shuffle(IDS,Math.random).slice(0,R.deck);stars=deck.slice(0,R.stars);tone(400,700,.1)}
    if(inside(L.go(),p)&&deck.length===R.deck)fight();return}
  if(state==='end'){if(clock>.8){if(inside(L.end(0),p))fight();else if(inside(L.end(1),p))go('deck');else if(inside(L.end(2),p)){score=[0,0];home(true)}}return}
  if(state!=='fight')return;
  if(inside(L.quit(),p)){go('off');quest.done(null);return}
  if(inside(L.mute(),p)){mute=!mute;return}
  try{cv.setPointerCapture(e.pointerId)}catch{}
  const z=zone(p),q={zone:z,x:p.x,y:p.y,x0:p.x,y0:p.y,slid:false,log:[]};
  if(z==='ult'){if(b.ult(0))drop();return}if(z==='tray')return;
  if(z==='skip'){const s=sel;if(b.skip(0,s))drop();else tone(200,140,.12);return}
  if(z==='fire'&&b.phase==='fly'&&b.side===0&&b.dive(0))return;
  if(z==='card'){q.slot=[0,1,2,3].find(i=>inside(L.hand(i),p));q.was=sel===q.slot;if(!q.was)choose(q.slot)}
  else if(z==='field'){if(!mine())return;if(where()&&b.can(0,sel)){q.zone='put';ghost=toField(p,e)}else{if([...ptr.values()].some(o=>o.zone==='aim'))return;q.zone='aim';if(sel>=0)drop();q.log=[{t:e.timeStamp,x:p.x,y:p.y,...pose()}]}}
  ptr.set(e.pointerId,q);
});
const pose=()=>({e:b.tanks[0].e,p:b.tanks[0].p}),busy=()=>[...ptr.values()].some(q=>q.zone==='aim'||q.slid&&q.zone==='fire');
cv.addEventListener('pointermove',e=>{
  const p=toUi(e);hover=p;const q=ptr.get(e.pointerId);
  if(!q){if(e.pointerType==='mouse'&&state==='fight'&&mine()&&where()&&zone(p)==='field')ghost=toField(p,e);return}
  if(q.zone==='drive'){q.x=p.x;return}
  if(q.zone==='card'){q.x=p.x;q.y=p.y;if(p.y<H-CH-84&&mine()&&sel===q.slot&&b.can(0,sel)){q.out=true;if(where())ghost=toField(p,e)}else{q.out=false;if(!prev)ghost=null}return}
  if(q.zone==='put'){if(sel>=0)ghost=toField(p,e);return}
  if(!mine())return;
  if(q.zone==='fire'&&!q.slid){if(Math.hypot(p.x-q.x0,p.y-q.y0)<AIM.tap||busy())return;q.slid=true;q.x=p.x;q.y=p.y;q.log=[{t:e.timeStamp,x:p.x,y:p.y,...pose()}];return}
  const dx=(p.x-q.x)*b.face(0),dy=q.y-p.y,t=e.timeStamp;q.x=p.x;q.y=p.y;
  const old=q.log.find(s=>t-s.t<=AIM.speedMs)||q.log[q.log.length-1];let way=0,pr=old;for(const s of q.log)if(s.t>old.t){way+=Math.hypot(s.x-pr.x,s.y-pr.y);pr=s}way+=Math.hypot(p.x-pr.x,p.y-pr.y);
  const v=way/Math.max(t-old.t,8)*1000,k=clamp((v-AIM.slow)/(AIM.fast-AIM.slow),0,1),gain=AIM.slowGain+(1-AIM.slowGain)*k*k*(3-2*k),T=b.tanks[0],l=AIM.min+T.p*300;
  const x=Math.cos(T.e)*l+dx*gain,y=Math.sin(T.e)*l+dy*gain;let a=Math.atan2(y,x);if(a<-Math.PI/2)a+=2*Math.PI;T.e=clamp(a,LOW,HIGH);T.p=clamp((Math.hypot(x,y)-AIM.min)/300,0,1);
  q.log.push({t,x:p.x,y:p.y,...pose()});while(q.log.length>2&&t-q.log[1].t>200)q.log.shift();
});
function up(e){const q=ptr.get(e.pointerId);if(!q)return;ptr.delete(e.pointerId);const ok=e.type==='pointerup';
  if(q.zone==='card'){if(!ok||sel!==q.slot)return;if(q.x>L.skip().x&&q.x<L.skip().x+L.skip().w&&q.y>L.skip().y&&b.skip(0,sel)){drop();return}if(q.out){if(where()){const s=ghost;ghost=null;put(s)}else{const s=sel;drop();b.play(0,s)}}
    else if(q.was){if(!where()&&b.can(0,sel)){const s=sel;drop();b.play(0,s)}else drop()}return}
  if(q.zone==='put'){const s=ghost;ghost=null;if(ok&&sel>=0)put(s);return}
  if(q.zone==='fire'&&!q.slid){if(ok)shoot();return}
  if(q.zone==='drive'||e.pointerType==='mouse'||!q.log.length||!mine())return;let was=null;for(const s of q.log)if(e.timeStamp-s.t>=AIM.liftMs)was=s;
  if(was&&Math.hypot(q.x-was.x,q.y-was.y)<AIM.liftUnits){b.tanks[0].e=was.e;b.tanks[0].p=was.p}}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>{e.preventDefault();drop()});
cv.addEventListener('wheel',e=>{e.preventDefault();if(mine())b.tanks[0].p=clamp(b.tanks[0].p-Math.sign(e.deltaY)*.01,0,1)},{passive:false});
addEventListener('keydown',e=>{if(state!=='fight')return;if(/^(Arrow|Space)/.test(e.code))e.preventDefault();if(!e.repeat&&state==='fight'){sound();if(e.code==='Space'){if(!(b.phase==='fly'&&b.side===0&&b.dive(0)))shoot()}if(e.code==='KeyR'&&b.ult(0))drop();if(e.code==='Escape')drop();if(e.code==='KeyC'&&sel>=0&&b.skip(0,sel))drop();
  const n=/^Digit([1-4])$/.exec(e.code);if(n){const i=n[1]-1;if(sel===i&&!where()&&b.can(0,i)){drop();b.play(0,i)}else choose(i)}}keys.add(e.code)});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();ptr.clear()});
function shoot(){if(!mine())return;drop();trails[0]=null;if(b.fire(0))hint++}
function driving(){let d=0;for(const q of ptr.values())if(q.zone==='drive')d=q.x<166?-1:1;if(keys.has('KeyA')||keys.has('ArrowLeft'))d--;if(keys.has('KeyD')||keys.has('ArrowRight'))d++;return Math.sign(d)}

// ---- Время ----
const pop=(x,y,s,c,z=44)=>pops.push({x,y,s,c,z,t:0});
const dust=(x,y,n,c,v=9)=>{for(let i=0;i<n;i++){const a=Math.random()*6.28,q=v*(.3+Math.random());bits.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q+v*.4,t:0,l:.5+Math.random()*.6,c:Array.isArray(c)?c[i%c.length]:c,r:4+Math.random()*9})}};
const announce=(id,side,s)=>{call={id,side,s,t:0}};
function events(){
  for(const e of b.events.splice(0)){const y=e.y??0,r=e.k==='rule'?e.id:Deck.onEvent(b,e,Math.random);quest.seen&&quest.seen(e);Foes.onEvent(b,e);shake=Math.max(shake,Foes.show(e,{b,dust,tone,sfx}));if(Foes.WORD[r])pop(Math.min(56.5,b.tanks[1].x),b.feet(1)+b.top()+1.5,Foes.WORD[r],YELLOW,62);
    if(Deck.WORD[r])fx.push({k:'word',s:Deck.WORD[r],t:0,l:1.4});if(r==='burrow'||r==='flood')landKey='';
    if(r==='burrow'||r==='boar')dust(b.tanks[1].x,b.ground(b.tanks[1].x)+1,22,['#7a5148','#c9a27a'],10);
    if(e.k==='turn'){if(e.side===0)drop();if(b.tanks[e.side].jail)pop(b.tanks[e.side].x,b.feet(e.side)+8,'Под арестом!',PINK,48);plan=null;wait=.7;brain.reset();fx.push({k:'turn',side:e.side,t:0,l:1.1})}
    else if(e.k==='shot'){sfx(e.kind?'shot_heavy':'shot',.6);const p=b.pivot(e.side);fx.push({k:'puff',x:p.x+b.face(e.side)*2,y:p.y+1,t:0,l:.4})}
    else if(e.k==='heat'){if(e.side===0){fx.push({k:'word',s:'Кураж!',t:0,l:1});tone(300,1200,.35,.14)}}
    else if(e.k==='ult'){bubble[e.side]=null;say(e.side,'ult');fx.push({k:'ult',side:e.side,s:ULTS[e.id].name,look:b.tanks[e.side].look,t:0,l:1.1});shake=.4;tone(160,1300,.6,.18);if(e.side){wait=1.3;plan=null}if(e.id==='surge')sel=-1}
    else if(e.k==='ram'){fx.push({k:'boom',x:e.x,y,r:4,t:0,l:.5});dust(e.x,y,24,['#ffb52e','#fff'],14);shake=.6;sfx('destroy',.7)}
    else if(e.k==='again'){plan=null;wait=.5;fx.push({k:'word',s:'Ещё ход!',t:0,l:1});tone(400,1000,.25,.12)}
    else if(e.k==='skip'){if(!e.side){moves.push({id:e.id,from:e.slot,t:0});tone(500,300,.14,.1)}}
    else if(e.k==='retrap'){if(!e.side)pop(b.tanks[0].x,b.feet(0)+8,`Снята «${CARDS[e.id].name}»`,PINK,40)}
    else if(e.k==='combo'){pop(e.x,y,e.name,'#8ff0ff',60);tone(600,1500,.3,.13,'sine')}
    else if(e.k==='trick'){pop(e.x,y,e.name+' +2 заряда',e.side?PINK:'#a6ff7a',54);tone(700,1400,.25,.12,'sine')}
    else if(e.k==='dive'){tone(1400,200,.35,.14);pop(b.tanks[1-e.side].x,20,'Пике!',YELLOW,54)}
    else if(e.k==='toll'){pop(b.tanks[e.side].x,b.feet(e.side)+7,`Пошлина: +${e.n}`,YELLOW,50);tone(500,1000,.2,.12)}
    else if(e.k==='net'){dust(e.x,y,10,['#cfd4dc'],7);pop(e.x,y+7,'Капкан!',PINK,54);sfx('explodemini',.5)}
    else if(e.k==='bees'){for(let q=0;q<14;q++)bits.push({x:e.x+(Math.random()-.5)*5,y:y+Math.random()*4,vx:(Math.random()-.5)*12,vy:9+Math.random()*5,t:0,l:.9,c:'#ffd23a',r:7});tone(210,260,.5,.1,'sawtooth')}
    else if(e.k==='geyser'){fx.push({k:'geyser',x:e.x,y,t:0,l:.9});dust(e.x,y+3,30,['#8fdcff','#fff'],16);shake=.4;sfx('destroy',.5,1.3)}
    else if(e.k==='sentry')sfx('shot',.35,1.5);
    else if(e.k==='boom'){const m=e.kind==='meteor';fx.push({k:'boom',x:e.x,y,r:e.r,t:0,l:m?.7:.45});dust(e.x,y,m?40:e.kind==='mini'?7:16,['#ffb52e','#f0542c','#6b4a40'],m?20:11);shake=Math.max(shake,m?.7:e.kind==='mini'?.15:.28);sfx(m?'destroy':e.kind==='mini'||e.kind==='sentry'?'explodemini':'explode',m?.9:.5);landKey=''}
    else if(e.k==='dmg'){const s=Math.round(e.d);if(b.tanks[e.side].hp>0){if(e.sharp&&Math.random()<.5)say(1-e.side,'hit');else if(e.d>18&&Math.random()<.5)say(e.side,'hurt')}pop(e.x,y,e.sharp?`Точно! ${s}`:e.kind==='mine'?`Мина! ${s}`:e.kind==='lava'?`${quest.rule==='flood'?'Вода':'Лава'} ${s}`:e.kind==='fire'&&!e.sharp?`Огонь ${s}`:e.kind==='bolt'?`Молния! ${s}`:e.kind==='thorns'?`Отдача ${s}`:e.kind==='bees'?`Пчёлы ${s}`:e.kind==='gift'?`Подарок! ${s}`:e.kind==='ram'?`Таран! ${s}`:e.kind==='geyser'?`Гейзер ${s}`:String(s),e.side?YELLOW:PINK,e.sharp?58:44)}
    else if(e.k==='jump'){for(const[x,q]of[[e.x,e.y],[e.x2,e.y2]])fx.push({k:'ring',x,y:q,c:'#7fe0ff',t:0,l:.4});tone(280,900,.18,.1,'sine')}
    else if(e.k==='hop'){fx.push({k:'ring',x:e.x,y,c:YELLOW,t:0,l:.3});tone(220,620,.14,.12)}
    else if(e.k==='mirror'){fx.push({k:'ring',x:e.x,y,c:'#dff6ff',t:0,l:.5});pop(e.x,y+3,'Зеркало!',BLUE,64);slow=.5;tone(1200,1800,.3,.1,'sine')}
    else if(e.k==='swapped')fx.push({k:'word',s:'Подмена!',t:0,l:1.2});
    else if(e.k==='swap'){disp=[{},{}];for(const t of b.tanks){fx.push({k:'ring',x:t.x,y:b.ground(t.x)+2,c:YELLOW,t:0,l:.7,big:1});dust(t.x,b.ground(t.x)+2,18,['#ffe28a','#fff'],10)}slow=.9;tone(200,1200,.4,.14)}
    else if(e.k==='puff'){sfx(e.kind==='minigun'||e.kind==='flame'?'shot':'shot_heavy',.2,1.8)}
    else if(e.k==='flak'){fx.push({k:'beam',x:e.x,y,x2:e.x2,y2:e.y2,c:YELLOW,t:0,l:.35},{k:'boom',x:e.x2,y:e.y2,r:1.6,t:0,l:.35});pop(e.x2,e.y2,'Сбит!',BLUE,48);sfx('explodemini',.5)}
    else if(e.k==='bolt'){fx.push({k:'bolt',x:e.x,y,t:0,l:.5});shake=.4;sfx('destroy',.6,1.5)}
    else if(e.k==='pop'){fx.push({k:'ring',x:e.x,y,c:RED,t:0,l:.4});pop(e.x,y,'Шар лопнул!',PINK,48);tone(900,90,.2,.15,'square')}
    else if(e.k==='block')pop(e.x,y,'Щит!',BLUE,54);
    else if(e.k==='heal'){const t=b.tanks[e.side];pop(t.x,b.feet(e.side)+4,'+ прочность','#7ed957',44);tone(400,900,.3,.1,'sine')}
    else if(e.k==='phoenix'){fx.push({k:'word',s:'Феникс!',t:0,l:1.3},{k:'ring',x:e.x,y,c:'#ff8a2a',t:0,l:.8,big:1});dust(e.x,y,30,['#ff8a2a','#ffd84a'],14);slow=.8;tone(200,1400,.6,.14)}
    else if(e.k==='thorns')fx.push({k:'ring',x:e.x,y,c:RED,t:0,l:.5,big:1});
    else if(e.k==='counter'){fx.push({k:'word',s:'Перехват!',t:0,l:1.3});announce(e.id,1-e.side,e.side?'Соперник перехватил вашу карту.':'Вы перехватили его карту, она не сработала.');tone(900,150,.35,.14,'square')}
    else if(e.k==='leap'){disp[e.side].hop=1;dust(e.x0,b.ground(e.x0),12,['#e8d2ac','#fff'],8);tone(200,800,.25,.12);if(e.trap)fx.push({k:'word',s:'Катапульта!',t:0,l:1})}
    else if(e.k==='shove')tone(500,160,.25,.12);
    else if(e.k==='split'){fx.push({k:'boom',x:e.x,y,r:1.2,t:0,l:.25});tone(800,300,.12,.1)}
    else if(e.k==='gone'){if(e.y>0&&e.x>0&&e.x<WORLD){fx.push({k:'ring',x:e.x,y,c:'#b06cff',t:0,l:.5});tone(400,60,.4,.12,'sine')}}
    else if(e.k==='break'){dust(e.x,y,14,['#c17a43','#8b8b95','#d8955a']);sfx('explodemini',.4)}
    else if(e.k==='card'){tone(420,840,.12,.1);const stay=['wall','turret','pad','mine','flak','tornado','mound','pit','oil','hive','geyser','totem','rink'].includes(e.id);
      if(stay&&!(e.side&&e.id==='mine'))dust(e.x,b.ground(e.x),10,['#c9a27a','#e8d2ac'],6);
      if(e.side)announce(e.hidden?null:e.id,1,e.hidden?(e.id==='mine'?'Где-то рядом с вами мина':'Ловушка: ждёт вашей ошибки'):e.id==='thief'?`Украл у вас карту «${CARDS[e.got].name}»`:e.id==='dice'?'Выпала дорогая карта, сыграет её бесплатно':e.id==='echo'?`Повторит вашу карту «${CARDS[e.got].name}»`:FOE[e.id]);
      else if(e.got&&e.id==='scan')announce(e.got,0,`Сняли ловушку «${CARDS[e.got].name}»`);
      else if(e.got){announce(e.got,0,e.id==='thief'?`Вы украли карту «${CARDS[e.got].name}»`:e.id==='dice'?`Выпала карта «${CARDS[e.got].name}», она бесплатна`:`Эхо вернуло «${CARDS[e.got].name}»`);sel=-1}
      if(['quake','mound','pit','rampart'].includes(e.id)){shake=e.id==='quake'?.8:.35;landKey='';sfx('destroy',.5,.7)}
      if(e.id==='freeze')tone(1600,700,.35,.1,'sine')}
    else if(e.k==='over'){wait=1.6;slow=1;const t=b.tanks[1-b.winner];dust(t.x,b.ground(t.x)+1.5,50,['#ffb52e','#f0542c','#444'],18);fx.push({k:'boom',x:t.x,y:b.ground(t.x)+1.5,r:6,t:0,l:.8});sfx('destroy',1);shake=.8;score[b.winner]++;bubble=[null,null];say(b.winner,'win');say(1-b.winner,'lose')}
  }
}
function bot(dt){
  if(call&&call.side&&call.t<1.25)return;wait-=dt;if(wait>0)return;const t=b.tanks[1];
  if(!plan)plan=brain.next(b);
  if(plan.do==='ult'){b.ult(1);plan=null;wait=1.3}
  else if(plan.do==='pass'){Deck.pass(b);plan=null}
  else if(plan.do==='play'){b.play(1,plan.slot,plan.pts);plan=null;wait=.25}
  else if(plan.do==='skip'){b.skip(1,plan.slot);plan=null;wait=.15}
  else if(plan.do==='drive'){plan.left=(plan.left??2)-dt;if(plan.left<0||Math.abs(plan.x-t.x)<.3||!b.drive(1,Math.sign(plan.x-t.x),dt)){plan=null;wait=.15}}
  else{plan.t=(plan.t||0)+dt;const k=Math.min(1,dt*7);t.e+=(plan.e-t.e)*k;t.p+=(plan.p-t.p)*k;if(plan.t>.75){t.e=plan.e;t.p=plan.p;plan=null;trails[1]=null;b.fire(1)}}
}
function step(real){
  let dt=real;time+=real;if(slow>0){slow-=real;dt*=.28}
  clock+=real;shake=Math.max(0,shake-real);if(call&&(call.t+=real)>(call.side?2.1:1.5))call=null;
  for(const q of bubble)if(q)q.t+=real;for(const q of moves)q.t+=real;moves=moves.filter(q=>q.t<.45);
  if(b&&state==='fight')watch();
  for(const f of fx)f.t+=dt;fx=fx.filter(f=>f.t<f.l);for(const p of pops)p.t+=real;pops=pops.filter(p=>p.t<1.2);for(const q of bits){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy-=24*dt}bits=bits.filter(q=>q.t<q.l);
  if(b)b.tanks.forEach((t,i)=>{const d=disp[i];if(d.x===undefined){d.x=t.x;d.l=t.lift}const k=Math.min(1,dt*(Math.abs(t.x-d.x)>1?7:30));d.x+=(t.x-d.x)*k;d.l+=(t.lift-d.l)*Math.min(1,dt*6);if(d.hop>0)d.hop=Math.max(0,d.hop-dt*2)});
  if(state==='home'&&strikes.length){if(strikes.length===1&&clock>.8){const o=[0,1,2].filter(i=>i!==strikes[0]);strikes.push(o[Math.random()*2|0]);clock=0;tone(500,120,.2)}else if(strikes.length===2&&clock>1.1){arena=places[[0,1,2].find(i=>!strikes.includes(i))];go('deck')}}
  if(state!=='fight')return;
  if(b.over){b.step(dt);events();wait-=real;if(wait<0){
      if(b.winner===0&&quest.more&&quest.more.length){const h=b.tanks[0].hp,k=b.round+(b.before||0);use(quest.more.shift());fight();b.tanks[0].hp=h;b.before=k;fx.push({k:'word',s:'Выезжает '+RIVALS[rival].name+'!',t:0,l:1.6})}
      else{go('off');quest.done(b)}}return}
  if(mine()){let da=0,dp=0;if(keys.has('KeyW')||keys.has('ArrowUp'))da++;if(keys.has('KeyS')||keys.has('ArrowDown'))da--;if(keys.has('KeyE'))dp++;if(keys.has('KeyQ'))dp--;const t=b.tanks[0];if(da)t.e=clamp(t.e+da*.6*dt,LOW,HIGH);if(dp)t.p=clamp(t.p+dp*.4*dt,0,1);b.drive(0,driving(),dt)}
  else if(b.phase==='act')bot(dt);
  if(b.phase!=='act')b.step(dt);
  if(b.last){trails[b.last.side]=b.last.path;b.last=null}
  events();
}

// ---- Рисунок ----
function box(x,y,w,h,f,s=INK,lw=6,r=20){g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(lw){g.lineWidth=lw;g.strokeStyle=s;g.stroke()}}
const font=z=>g.font=`${z}px "Russo One",Impact,sans-serif`;
function text(s,x,y,z,al='left',f=CREAM,edge=true,max=0){font(z);if(max){const w=g.measureText(s).width;if(w>max){z*=max/w;font(z)}}g.textAlign=al;g.textBaseline='middle';if(edge){g.lineJoin='round';g.lineWidth=z*.24;g.strokeStyle=INK;g.strokeText(s,x,y)}g.fillStyle=f;g.fillText(s,x,y)}
function wrap(s,x,y,w,z,al='center',f=CREAM,edge=false){font(z);const out=[];let line='';for(const q of s.split(' ')){if(line&&g.measureText(line+q).width>w){out.push(line.trim());line=''}line+=q+' '}out.push(line.trim());out.forEach((l,i)=>text(l,x,y+i*z*1.24,z,al,f,edge));return out.length*z*1.24}
function pic(n,x,y,s,h){const i=typeof n==='string'?icon(n):n;if(!i||!i.width)return;const k=s/Math.max(i.width,i.height);g.drawImage(i,x-i.width*k/2,y-i.height*k/2,i.width*k,i.height*k)}
function thumb(n,x,y,w,h,r=12){const i=icon(n);g.save();g.beginPath();g.roundRect(x,y,w,h,r);g.clip();if(i&&i.width){const s=Math.max(w,h);g.drawImage(i,x+(w-s)/2,y+(h-s)/2,s,s)}g.restore()}
function gem(x,y,n,r=26,dim,poor){g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.95,y-r*.3);g.lineTo(x+r*.6,y+r*.9);g.lineTo(x-r*.6,y+r*.9);g.lineTo(x-r*.95,y-r*.3);g.closePath();g.lineJoin='round';g.lineWidth=7;g.strokeStyle=INK;g.stroke();g.fillStyle=poor?RED:dim?'#6d6470':YELLOW;g.fill();if(n!=null)text(String(n),x,y+3,r*1.15,'center',INK,false)}
// Цена в жёлтом уголке карты.
function corner(x,y,n,s,dim,poor){g.beginPath();g.roundRect(x,y,s,s,[s*.28,0,s*.42,0]);g.fillStyle=poor?RED:dim?'#6d6470':YELLOW;g.fill();g.lineWidth=4;g.strokeStyle=INK;g.stroke();text(String(n),x+s*.47,y+s*.52,s*.68,'center',poor?'#fff':INK,false)}
const KIND=c=>({trap:'#93408a',shot:'#b9561b',field:'#2b6f9f',now:'#3a7d43',sign:'#a67408',junk:'#6d6470'})[c.group];
const starAt=(x,y,r)=>{g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.lineJoin='round';g.lineWidth=7;g.strokeStyle=INK;g.stroke();g.fillStyle='#ff9ee6';g.fill()};
function card(id,r,o={}){const c=CARDS[id];g.save();if(o.dim)g.globalAlpha*=.45;box(r.x,r.y,r.w,r.h,'#2c1820',o.edge||CREAM,o.edge?9:6,18);const ih=r.h-50;thumb(c.icon,r.x+6,r.y+6,r.w-12,ih-6,13);if(o.shade){g.fillStyle='rgba(26,14,18,.62)';g.beginPath();g.roundRect(r.x+4,r.y+4,r.w-8,ih-4,13);g.fill()}g.save();g.beginPath();g.roundRect(r.x+3,r.y+3,r.w-6,r.h-6,15);g.clip();g.fillStyle=KIND(c);g.fillRect(r.x,r.y+ih,r.w,60);g.fillStyle=INK;g.fillRect(r.x,r.y+ih,r.w,4);g.restore();
  text(c.name,r.x+r.w/2,r.y+ih+26,30,'center','#fff',false,r.w-20);
  const cost=o.cost??c.cost;corner(r.x+3,r.y+3,cost,48,o.dim,o.poor);if(o.lv){font(24);box(r.x+r.w-46,r.y+ih-32,43,34,INK,INK,0,8);text(String(o.lv),r.x+r.w-24,r.y+ih-14,24,'center',CREAM,false)}if(o.star)starAt(r.x+r.w-26,r.y+27,20);g.restore()}
function back(x,y,w,h){box(x,y,w,h,'#5a2740',CREAM,5,10);box(x+7,y+7,w-14,h-14,null,'#c0688c',3,6);text('?',x+w/2,y+h/2+2,Math.min(w,h)*.62,'center',CREAM,false)}
function button(r,s,f,z=40){box(r.x,r.y,r.w,r.h,f,INK,8);g.save();g.beginPath();g.roundRect(r.x+4,r.y+4,r.w-8,r.h-8,16);g.clip();g.fillStyle='rgba(60,20,10,.22)';g.fillRect(r.x,r.y+r.h-12,r.w,12);g.restore();text(s,r.x+r.w/2,r.y+r.h/2,z,'center',INK,false,r.w-24)}
function backdrop(a,dark){const i=img['bg_'+a];g.fillStyle='#241019';g.fillRect(-E,-40,W+2*E,H+80);if(i&&i.width){const k=Math.max((W+2*E)/i.width,(H+60)/i.height);g.drawImage(i,(W-i.width*k)/2,H+30-i.height*k,i.width*k,i.height*k)}if(dark){g.fillStyle=`rgba(26,14,18,${dark})`;g.fillRect(-E,-40,W+2*E,H+80)}}

function ground(){
  const key=W+'|'+H+'|'+D*S+'|'+b.arena;if(landKey!==key){landKey=key;const q=Math.min(1,S*D),c=landCv.getContext('2d'),a=b.arena;landCv.width=Math.ceil((W+2*E)*q);landCv.height=Math.ceil(H*q);c.setTransform(q,0,0,q,E*q,0);
    c.beginPath();c.moveTo(-E,H+40);c.lineTo(-E,sy(b.land[0]));for(let i=0;i<=N;i+=2)c.lineTo(sx(i/N*WORLD),sy(b.land[i]));c.lineTo(W+E,sy(b.land[N]));c.lineTo(W+E,H+40);c.closePath();
    const s=img['soil_'+a];c.fillStyle='#2b151c';if(s&&s.width)c.fillStyle=c.createPattern(s,'repeat');c.fill();
    const v=img['cover_'+a];if(v&&v.width){const top=a==='winter'?26:16,k=a==='winter'?.8:.9;for(let x=-E;x<W+E;x+=4){const u=((x+E)/k)%(v.width-5);c.drawImage(v,u,0,4/k+1,v.height,x,sy(b.ground(wx(x)))-top,5,v.height*k)}}}
  g.drawImage(landCv,-E,0,W+2*E,H)}
function tank(i){
  const t=b.tanks[i],look=i?t.look:quest.skin||t.look,k=K()*.95/PX*Z*1.06,f=b.face(i),d=disp[i],X0=t.x,L0=t.lift,dead=b.over&&b.winner!==i;t.x=d.x??t.x;t.lift=(d.l??t.lift)+Math.sin((d.hop||0)*3.14)*7;const p=b.pivot(i),gy=b.feet(i),lean=t.lift>.3?0:b.tilt(t.x),tx=t.x,lift=t.lift;t.x=X0;t.lift=L0;
  const bob=b.phase==='act'&&b.side===i?Math.sin(time*9)*1.2:0;
  const whole=!img[look+'_body'],beast=i&&b.foe&&Foes.has(look),tall=beast?b.top()*K()*.95:0;if(!dead&&!whole){g.save();g.translate(sx(p.x),sy(p.y)+bob);g.scale(f,1);g.rotate(-t.e);const n=img[look+'_barrel'];if(n.width)g.drawImage(n,-40*k,-60*k,320*k,120*k);g.restore()}
  g.save();if(d.l>.5&&!beast){const w=Math.sin(time*2)*5,cx=sx(tx),cy=sy(gy)-250+w;g.globalAlpha=Math.min(1,d.l/5);for(const[a,c]of[[-46,'#ef4a3a'],[46,'#ffc62e'],[0,'#4fc0ea']]){g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.moveTo(cx+a,cy+44);g.lineTo(cx,sy(gy)-60);g.stroke();g.beginPath();g.ellipse(cx+a,cy-(a?0:34),40,50,0,0,7);g.fillStyle=c;g.fill();g.lineWidth=6;g.stroke()}g.globalAlpha=1}
  if(beast)Foes.inBattle(b,{g,sx,sy,k:K()*.95/90,time,x:tx,feet:gy+(b.st.under?0:Math.max(0,bob)*.03),lean:b.tilt(tx),moving:Math.abs(tx-(d.was??tx))>.004});d.was=tx;g.translate(sx(tx),sy(gy)+bob);g.rotate(-lean);g.scale(f*k,k);if(t.flash)g.filter='brightness(1.8)';if(dead)g.filter='brightness(.35)';if(whole){const m=!beast&&ART[look],w=600;m&&g.drawImage(m,-w/2,24-w*m.height/m.width,w,w*m.height/m.width)}else{const m=img[look+'_body'];if(m.width)g.drawImage(m,-320,-430)}g.restore();
  if(beast&&b.st.under)return;const X=sx(tx),Y=beast?sy(gy)-tall/2:sy(gy+1.6*Z),big=Math.max(92,tall/2+26);
  if(t.shield){g.beginPath();g.arc(X,Y,big,0,7);g.fillStyle='rgba(79,192,234,.2)';g.fill();g.lineWidth=t.shield>1?9:5;g.strokeStyle=BLUE;g.stroke()}
  if(t.fog||t.blind){g.globalAlpha=.7;for(let q=0;q<4;q++)g.drawImage(img.puff,X-120+q*48+Math.sin(time+q)*10,Y-96+q%2*36,110,110);g.globalAlpha=1}
  if(t.frozen||t.ice&&b.side===i&&b.phase!=='fly'){const n=img.ice;g.globalAlpha=.72;g.drawImage(n,X-88,Y-52,176,103);g.globalAlpha=1}
  if(t.again){g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=6;for(let q=0;q<3;q++){g.beginPath();g.moveTo(X-f*(90+q*8),Y-20+q*22);g.lineTo(X-f*(140+Math.sin(time*20+q)*16),Y-20+q*22);g.stroke()}}
  if(t.mirrorOn){const n=img.mirror;g.save();g.translate(X,Y);g.scale(f,1);g.drawImage(n,-150,-125,228,250);g.restore()}
  t.traps.forEach((id,j)=>{const x=X+(j-(t.traps.length-1)/2)*62,y=Math.max(210,(beast?Y-tall/2-104:Y-150))-Math.sin(time*2.5+j)*5;if(i)back(x-24,y-32,48,64);else{thumb(CARDS[id].icon,x-25,y-25,50,50,10);box(x-25,y-25,50,50,null,'#f0a6e0',4,10)}});
}
function rings(x,y,c,a=1,s=1){g.save();g.globalAlpha=a;g.translate(sx(x),sy(y));const r=2.2*K()*.95*s,q=1+.05*Math.sin(time*6);g.beginPath();g.ellipse(0,0,r*q,r*q,0,0,7);g.fillStyle='rgba(24,10,46,.75)';g.fill();g.lineWidth=16;g.strokeStyle=INK;g.stroke();g.lineWidth=9;g.strokeStyle=c;g.stroke();g.lineWidth=4;g.lineCap='round';for(let i=0;i<5;i++){g.beginPath();g.arc(0,0,r*(.3+.12*i),time*(3-i*.3)+i*1.3,time*(3-i*.3)+i*1.3+2);g.globalAlpha=a*(.75-i*.1);g.stroke()}g.restore()}
const thumbless=(n,x,y,s)=>{const c=bareIcon(n);if(c)g.drawImage(c,x,y,s,s)};
function item(i,a=1){
  const k=K()*.95;
  if(i.k==='portal'){if(i.ax!==undefined)rings(i.ax,i.ay,'#ff9b2e',a);if(i.bx!==undefined)rings(i.bx,i.by2,'#35c7ff',a);
    if(i.bx!==undefined){g.save();g.globalAlpha=.3*a;g.setLineDash([6,16]);g.lineDashOffset=-time*40;g.lineWidth=4;g.strokeStyle='#fff';g.beginPath();g.moveTo(sx(i.ax),sy(i.ay));g.lineTo(sx(i.bx),sy(i.by2));g.stroke();g.restore()}return}
  if(i.k==='hole'){const X=sx(i.x),Y=sy(i.y);g.save();g.globalAlpha=a;for(let q=0;q<3;q++){const u=(time*.35+q/3)%1;g.globalAlpha=a*.35*u;g.lineWidth=4;g.strokeStyle='#c99bff';g.beginPath();g.arc(X,Y,k*(13-11*u)*.62,0,7);g.stroke()}g.globalAlpha=a;g.translate(X,Y);g.rotate(time*2.4);const s=k*5;g.drawImage(img.hole,-s/2,-s/2,s,s);g.restore();return}
  const X=sx(i.x),Y=sy(b.ground(i.x));g.save();g.globalAlpha=a;g.translate(X,Y);
  if(i.k==='meteor'){const u=.5+.5*Math.sin(time*7),c=i.by?RED:YELLOW;g.globalAlpha=a*(.2+.15*u);g.fillStyle=c;g.fillRect(-5.5*k,-H,11*k,H+20);g.globalAlpha=a;g.lineWidth=7;g.strokeStyle=c;g.setLineDash([22,14]);g.lineDashOffset=time*50;g.beginPath();g.ellipse(0,0,5.5*k,1.2*k,0,0,7);g.stroke();g.setLineDash([]);g.restore();thumb('meteor',X-34,150+u*8,68,68);box(X-34,150+u*8,68,68,null,c,6,12);return}
  if((i.sprout||i.hulk)&&Foes.prop(g,i,b,time,k/90)){g.restore();return}
  g.rotate(-b.tilt(i.x)*(i.k==='wall'?.3:1));
  if(i.k==='wall'){const h=7*k,w=2*k,n=7;for(let r=0;r<n;r++){const y=-(r+1)*h/n,o=r%2?0:w/2;for(const[x0,x1]of r%2?[[-w/2,w/2]]:[[-w/2,0],[0,w/2]]){g.beginPath();g.roundRect(x0,y,x1-x0,h/n,5);g.fillStyle=i.hp<2?(r%2?'#a8683a':'#8c5330'):(r%2?'#d8955a':'#c17a43');g.fill();g.lineWidth=5;g.strokeStyle=INK;g.stroke()}}g.beginPath();g.rect(-w/2-4,0,w+8,16);g.fillStyle='#6b4a3a';g.fill();if(i.hp<2){g.lineWidth=5;g.beginPath();g.moveTo(-w*.3,-h);g.lineTo(w*.1,-h*.7);g.lineTo(-w*.2,-h*.45);g.lineTo(w*.3,-h*.2);g.stroke()}}
  else if(i.k==='pad'){const w=2.3*k;g.lineWidth=6;g.strokeStyle=INK;for(const x of[-w*.6,0,w*.6]){g.beginPath();g.moveTo(x-9,0);g.lineTo(x+9,-8);g.lineTo(x-9,-15);g.stroke()}box(-w,-30,2*w,16,YELLOW,INK,6,8)}
  else if(i.k==='fire'){for(let q=0;q<5;q++){const h=(46+16*Math.sin(time*13+q*2+i.x))*(q%2?.8:1);g.drawImage(img.fire0,(q-2)*36-24,-h,48,h+6)}}
  else if(i.k==='oil'||i.k==='rink'){const w=(b.n(i.by,i.k,'r')||4)*k;g.rotate(b.tilt(i.x));g.beginPath();for(let q=-10;q<=10;q++){const x=i.x+q/10*w/K();g.lineTo(sx(x)-X,sy(b.ground(clamp(x,0,WORLD)))-Y-7)}g.lineCap='round';g.lineWidth=24;g.strokeStyle=INK;g.stroke();g.lineWidth=15;g.strokeStyle=i.k==='oil'?'#3b3050':'#bfeaff';g.stroke();g.lineWidth=5;g.setLineDash([26,46]);g.strokeStyle=i.k==='oil'?'#9a7fd0':'#fff';g.stroke();g.setLineDash([])}
  else if(i.k==='hive'){thumbless('hive',-52,-104,104);for(let q=0;q<5;q++){const a=time*(3+q*.4)+q*1.7;g.beginPath();g.ellipse(Math.cos(a)*(56+q*7),-56+Math.sin(a*1.3)*38,8,6,0,0,7);g.fillStyle=YELLOW;g.fill();g.lineWidth=3;g.strokeStyle=INK;g.stroke()}box(-18,-122,36,9,i.by?RED:BLUE,INK,3,4)}
  else if(i.k==='totem'){thumbless('totem',-56,-112,112);box(-18,-128,36,9,i.by?RED:BLUE,INK,3,4)}
  else if(i.k==='geyser'){const u=.5+.5*Math.sin(time*9);g.beginPath();g.ellipse(0,-4,4.5*k,14,0,0,7);g.lineWidth=6;g.strokeStyle=i.by?RED:YELLOW;g.setLineDash([20,14]);g.lineDashOffset=time*50;g.stroke();g.setLineDash([]);for(let q=0;q<5;q++){const v=(time*1.3+q*.2)%1;g.globalAlpha=a*(1-v);g.beginPath();g.arc(Math.sin(q*9)*22,-v*70*(.6+u*.4),9+q,0,7);g.fillStyle='#bfeaff';g.fill()}}
  else if(i.k==='flak'){const f=b.tanks[1-Math.max(0,i.by)].x>i.x?1:-1;g.scale(f,1);g.drawImage(img.flak_base,-46,-44,92,58);g.save();g.translate(0,-48);g.rotate(-.8+Math.sin(time*2)*.15);g.drawImage(img.flak_gun,-40,-46,112,80);g.restore();box(-20,-124,40,10,i.by?RED:BLUE,INK,3,4)}
  else if(i.k==='tornado'){g.rotate(b.tilt(i.x));for(let q=0;q<9;q++){const y=-q*k*1.8,w=k*(.5+q*.28);g.globalAlpha=a*.75;g.beginPath();g.ellipse(Math.sin(time*6+q*.7)*12,y,w,12,0,0,7);g.fillStyle='rgba(214,238,242,.45)';g.fill();g.lineWidth=5;g.strokeStyle=q%2?'#fff':'#9fc6cf';g.beginPath();g.ellipse(Math.sin(time*6+q*.7)*12,y,w,12,0,time*9+q,time*9+q+4);g.stroke()}}
  else if(i.k==='copter'){g.rotate(b.tilt(i.x));g.translate(0,-(sy(b.ground(i.x))-sy(i.y??b.ground(i.x)+9)));g.translate(0,Math.sin(time*4)*6);const f=b.tanks[1-Math.max(0,i.by)].x>i.x?1:-1;g.scale(f,1);g.drawImage(img.copter,-85,-40,170,80);g.save();g.translate(8,-36);g.scale(Math.cos(time*40),1);g.drawImage(img.copter_rotor,-90,-12,180,24);g.restore();for(let q=0;q<(i.shots||3);q++){g.beginPath();g.arc(-24+q*16,-72,6,0,7);g.fillStyle=i.by?RED:BLUE;g.fill();g.lineWidth=3;g.strokeStyle=INK;g.stroke()}}
  else if(i.k==='turret'){const f=b.tanks[1-Math.max(0,i.by)].x>i.x?1:-1;g.scale(f,1);g.drawImage(img.turret_base,-38,-52,76,53);g.save();g.translate(0,-52);g.rotate(-.7);g.drawImage(img.turret_gun,-32,-30,112,60);g.restore();for(let q=0;q<Math.min(4,i.shots||3);q++){g.beginPath();g.arc(-16+q*16,-112,6,0,7);g.fillStyle=i.by?RED:BLUE;g.fill();g.lineWidth=3;g.strokeStyle=INK;g.stroke()}}
  else if(i.k==='mine')g.drawImage(img.mine,-44,-40,88,50);
  g.restore();
}
const thumbless2=(n,x,y,s,a)=>{const c=bareIcon(n);if(!c)return;g.save();g.translate(x,y);g.rotate(a);if(n==='saw'){g.beginPath();g.arc(0,0,s*.43,0,7);g.clip();g.drawImage(c,-s/2,-s*.46,s,s)}else g.drawImage(c,-s/2,-s/2,s,s);g.restore()};
function shells(){for(const s of b.shells){if(s.dead||s.wait>0)continue;const X=sx(s.x),Y=sy(s.y),m=s.kind==='meteor';
  if(m){g.save();g.translate(X,Y);g.rotate(Math.atan2(-s.vy,s.vx));for(let q=6;q>0;q--){g.globalAlpha=.8-q*.11;g.beginPath();g.arc(-q*34,Math.sin(time*30+q)*6,62-q*7,0,7);g.fillStyle=q%2?'#ff8a2a':'#ffd84a';g.fill()}g.globalAlpha=1;g.rotate(time*4);g.beginPath();g.arc(0,0,64,0,7);g.fillStyle='#7a5148';g.fill();g.lineWidth=8;g.strokeStyle=INK;g.stroke();g.fillStyle='#553630';for(const[x,y,r]of[[-20,-16,15],[22,14,18],[14,-30,9]]){g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.restore();continue}
  if(s.kind==='snow'&&s.roll){const r=14+s.size*46;g.save();g.translate(X,Y-r*.6);g.rotate(s.far*(s.rv>0?1:-1)*.5);g.beginPath();g.arc(0,0,r,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=6;g.strokeStyle=INK;g.stroke();g.lineWidth=5;g.strokeStyle='#9cc4ea';g.beginPath();g.arc(0,0,r*.6,0,2);g.stroke();g.restore();continue}
  if(s.kind==='flame'){const u=s.age/(s.life||.5);g.globalAlpha=Math.max(0,1-u*.7);const r=16+u*50;g.drawImage(img.fire0,X-r/2,Y-r*.6,r,r*1.2);g.globalAlpha=1;continue}
  if(s.kind==='saw'&&s.roll){thumbless2('saw',X,Y-14,96,time*22);if(Math.random()<.4)dust(s.x,s.y-.6,1,['#ffd84a','#fff'],8);continue}
  if(s.kind==='rail'){g.lineCap='round';const q=s.path.find(Boolean);if(q)for(const[w,c]of[[20,'rgba(79,192,234,.5)'],[8,'#fff']]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(sx(q[0]),sy(q[1]));g.lineTo(X,Y);g.stroke()}}
  for(let j=Math.max(0,s.path.length-14);j<s.path.length;j++){const p=s.path[j];if(!p)continue;const u=1-(s.path.length-j)/14;g.globalAlpha=u*.6;g.beginPath();g.arc(sx(p[0]),sy(p[1]),4+u*7,0,7);g.fillStyle=s.by?'#ff8b76':'#ffe9a8';g.fill()}g.globalAlpha=1;
  if(Y<6){g.fillStyle=s.by?PINK:YELLOW;g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.moveTo(X,86);g.lineTo(X-15,112);g.lineTo(X+15,112);g.closePath();g.stroke();g.fill();continue}
  if(['ball','anvil','acid','saw'].includes(s.kind)){thumbless2(s.kind,X,Y,s.kind==='anvil'?96:78,s.kind==='anvil'?0:time*9);continue}
  if(s.free){g.save();g.translate(X,Y);g.rotate(time*8);starAt(0,0,30);g.fillStyle=YELLOW;g.fill();g.restore();continue}
  if(s.skin&&Foes.bullet(g,s,X,Y,time))continue;
  const n=img[{drill:'w_Drill',hail:'w_Cluster',mini:'w_Shard',rocket:'w_Rocket',volley:'w_Volley',grenade:'w_Grenade',fire:'w_Napalm',boom:'w_Boomerang',minigun:'w_Minigun',bomb:'w_Bomb',rail:'w_Sniper',air:'w_Airstrike',skybomb:'w_SkyBomb'}[s.kind]||'w_Shell'],z={mini:70,sentry:58,minigun:48,bomb:116,grenade:96,boom:104}[s.kind]||88;g.save();g.translate(X,Y);g.rotate(s.kind==='boom'||s.kind==='grenade'?time*14:Math.atan2(-s.vy,s.vx));if(n.width)g.drawImage(n,-z/2,-z*5/12,z,z*5/6);g.restore()}}
const mix=(a,c,t)=>a.map((v,i)=>Math.round(v+(c[i]-v)*t)),heat=p=>`rgb(${p<.5?mix([88,205,84],[255,198,46],p*2):mix([255,198,46],[235,48,48],p*2-1)})`;
let lastPower=null;
function arrow(){
  const t=b.tanks[0],p=b.pivot(0),x=sx(p.x),y=sy(p.y),f=b.face(0),live=busy(),c=heat(t.p),l=AIM.min+t.p*300;
  for(const[X,Y,u]of b.preview(0)){const px=sx(X),py=sy(Y);if(Math.hypot(px-x,py-y)<l+14)continue;g.globalAlpha=1-u*.75;g.beginPath();g.arc(px,py,8-u*3,0,7);g.fillStyle=INK;g.fill();g.beginPath();g.arc(px,py,5.6-u*2.4,0,7);g.fillStyle=c;g.fill()}
  g.globalAlpha=live?1:.75;g.save();g.translate(x,y);g.scale(f,1);g.rotate(-t.e);const s=66;g.lineCap='round';g.strokeStyle='rgba(26,14,18,.4)';g.lineWidth=14;g.beginPath();g.moveTo(s,0);g.lineTo(AIM.max,0);g.stroke();
  g.beginPath();g.moveTo(s,-6);g.lineTo(l-30,-11);g.lineTo(l-30,-27);g.lineTo(l+8,0);g.lineTo(l-30,27);g.lineTo(l-30,11);g.lineTo(s,6);g.closePath();g.lineJoin='round';g.lineWidth=10;g.strokeStyle=INK;g.stroke();g.fillStyle=c;g.fill();g.restore();g.globalAlpha=1;
}
function field(){
  const j=shake>0?shake*26:0;setView(Math.sin(time*83)*j,Math.cos(time*71)*j);backdrop(b.arena);
  for(const tr of trails)if(tr&&mine()){g.fillStyle=tr===trails[0]?'rgba(255,246,220,.75)':'rgba(255,139,118,.5)';for(let i=0;i<tr.length;i+=3)if(tr[i]){g.beginPath();g.arc(sx(tr[i][0]),sy(tr[i][1]),4,0,7);g.fill()}}
  for(const i of b.items)if(i.k==='meteor')item(i);
  for(const i of b.items)if(!['meteor','portal','hole'].includes(i.k)&&!(i.k==='mine'&&i.by===1&&!b.over))item(i);
  tank(1);tank(0);ground();
  Foes.marks(b,{g,sx,sy,K:K(),time});if(mine()&&!b.asleep)Foes.target(b,{g,sx,sy,K:K(),time,dx:(disp[1].x??b.tanks[1].x)-b.tanks[1].x});
  // Бур под землёй и маркировка поверх грунта.
  if(b.lava>0){const Y=sy(b.lava);g.globalAlpha=.88;const q=g.createLinearGradient(0,Y,0,Y+220);const c=quest.rule==='flood'?['#c8f4f6','#35a9c6','#123f63']:['#ffb52e','#f4602a','#8c1f1a'];q.addColorStop(0,c[0]);q.addColorStop(.12,c[1]);q.addColorStop(1,c[2]);g.fillStyle=q;g.beginPath();g.moveTo(-E,H+40);for(let x=-E;x<=W+E;x+=20)g.lineTo(x,Y+Math.sin(x*.02+time*2)*6);g.lineTo(W+E,H+40);g.fill();g.globalAlpha=1}
  for(const i of b.items)if(i.k==='portal'||i.k==='hole')item(i);
  shells();
  const wind=b.wind+b.gust;if(wind){const n=Math.round(Math.abs(wind)*2.2);g.strokeStyle='rgba(255,240,205,.5)';g.lineWidth=4;g.lineCap='round';for(let i=0;i<n;i++){const w=W+300,u=((i*397+time*wind*75)%w+w)%w-150,y=90+(i*173)%(H*.5);g.beginPath();g.moveTo(u,y);g.lineTo(u+wind*9,y);g.stroke()}}
  for(const q of bits){g.globalAlpha=1-q.t/q.l;g.beginPath();g.arc(sx(q.x),sy(q.y),q.r,0,7);g.fillStyle=q.c;g.fill()}g.globalAlpha=1;
  for(const f of fx){const u=f.t/f.l;
    if(f.k==='boom'){g.globalAlpha=1-u*u;const s=f.r*K()*(1.3+u*1.5);g.save();g.translate(sx(f.x),sy(f.y));g.rotate(f.x);g.drawImage(img.burst,-s/2,-s/2,s,s);g.restore();g.beginPath();g.arc(sx(f.x),sy(f.y),f.r*K()*(.4+u*.9),0,7);g.lineWidth=10*(1-u);g.strokeStyle='#fff3c9';g.stroke()}
    else if(f.k==='ring'){g.globalAlpha=1-u;g.beginPath();g.arc(sx(f.x),sy(f.y),(f.big?70:36)+u*(f.big?150:70),0,7);g.lineWidth=12*(1-u)+2;g.strokeStyle=f.c;g.stroke()}
    else if(f.k==='beam'){g.globalAlpha=1-u;g.lineWidth=10;g.lineCap='round';g.strokeStyle=f.c;g.beginPath();g.moveTo(sx(f.x),sy(f.y));g.lineTo(sx(f.x2),sy(f.y2));g.stroke()}
    else if(f.k==='bolt'){g.globalAlpha=1-u;for(const[w,c]of[[34,'rgba(255,240,150,.6)'],[12,'#fff']]){g.lineWidth=w;g.strokeStyle=c;g.lineJoin='round';g.beginPath();g.moveTo(sx(f.x)+60,-20);for(let q=1;q<6;q++)g.lineTo(sx(f.x)+(q%2?-34:38)*(1-q/7),sy(f.y)*q/6);g.lineTo(sx(f.x),sy(f.y));g.stroke()}g.globalAlpha=.4*(1-u);g.fillStyle='#fff';g.fillRect(-E,-40,W+2*E,H+80)}
    else if(f.k==='geyser'){const X=sx(f.x),Y=sy(f.y),h=420*Math.sin(Math.min(1,u*1.6)*1.57)*(1-u*u);g.globalAlpha=.9*(1-u*u);g.fillStyle='#8fdcff';g.strokeStyle=INK;g.lineWidth=7;g.beginPath();g.moveTo(X-50,Y);g.quadraticCurveTo(X-16,Y-h*.6,X-64,Y-h);g.quadraticCurveTo(X,Y-h-60,X+64,Y-h);g.quadraticCurveTo(X+16,Y-h*.6,X+50,Y);g.closePath();g.fill();g.stroke()}
    else if(f.k==='puff'){g.globalAlpha=.8*(1-u);const s=70+u*70;g.drawImage(img.puff,sx(f.x)-s/2,sy(f.y)-s/2-u*30,s,s)}}
  g.globalAlpha=1;if(quest.rule==='dark'&&!b.over)night();if(b.asleep){const t=b.tanks[1];for(let i=0;i<3;i++){const u=(time*.45+i/3)%1;g.globalAlpha=1-u;text('z',sx(t.x)+30+u*50,sy(b.feet(1))-130-u*80,30+u*24,'center','#fff');g.globalAlpha=1}}if(mine())arrow();
}
const shade=document.createElement('canvas');
function night(){
  const q=4,w=Math.ceil((W+2*E)/q),h=Math.ceil(H/q),c=shade.getContext('2d');shade.width=w;shade.height=h;c.fillStyle='rgba(9,6,22,.95)';c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-out';c.translate(E/q,0);
  const hole=(x,y,r,a=1)=>{const k=c.createRadialGradient(x/q,y/q,0,x/q,y/q,r/q);k.addColorStop(0,`rgba(0,0,0,${a})`);k.addColorStop(.6,`rgba(0,0,0,${a*.8})`);k.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=k;c.fillRect((x-r)/q,(y-r)/q,2*r/q,2*r/q)};
  const p=b.pivot(0),x=sx(p.x),y=sy(p.y),e=b.tanks[0].e,f=b.face(0);hole(x,y,190);
  if(b.side===0&&b.phase==='act'){c.save();c.translate(x/q,y/q);c.scale(f,1);c.rotate(-e);for(const[a,o]of[[.13,.5],[.09,.7],[.05,.8]]){c.fillStyle=`rgba(0,0,0,${o})`;c.beginPath();c.moveTo(0,0);c.lineTo(2200/q,-2200/q*a);c.lineTo(2200/q,2200/q*a);c.fill()}c.restore()}
  for(const s of b.shells)if(!s.dead)hole(sx(s.x),sy(s.y),190);for(const s of fx)if(s.k==='boom')hole(sx(s.x),sy(s.y),420,1-s.t/s.l);for(const i of b.items)if(i.k==='fire')hole(sx(i.x),sy(b.ground(i.x))-30,220);
  if(b.side===1&&b.phase==='fly'){const o=b.pivot(1);hole(sx(o.x),sy(o.y),210)}
  g.drawImage(shade,-E,0,W+2*E,H);
}
function placing(){
  const id=b.tanks[0].hand[sel].id,w=CARDS[id].where;if(!w)return;const air=/air|two/.test(w);
  if(!air){g.lineWidth=13;g.strokeStyle=YELLOW;g.lineCap='butt';g.globalAlpha=.65+.3*Math.sin(time*6);let on=false;g.beginPath();for(let x=2.5;x<WORLD-2.4;x+=.4){const v=b.valid(0,id,{x,y:0});if(v){const X=sx(x),Y=sy(b.ground(x));on?g.lineTo(X,Y):g.moveTo(X,Y)}on=v}g.stroke();g.globalAlpha=1}
  if(prev)item({k:'portal',ax:prev.x,ay:prev.y,...(ghost?{bx:ghost.x,by2:ghost.y}:{})},.9);
  if(ghost){const o={k:id,by:0,hp:3,shots:3,...ghost};if(air){const X=sx(ghost.x),Y=sy(ghost.y);g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=3;g.setLineDash([10,12]);g.beginPath();g.moveTo(X,Y);g.lineTo(X,sy(b.ground(ghost.x)));g.stroke();g.setLineDash([])}
    if(id==='portal'){if(!prev)item({k:id,ax:ghost.x,ay:ghost.y},.85)}else item(o,.8)}
}
function bar(i){
  const t=b.tanks[i],w=Math.min(560,W*.31),x=i?W-24-w:24,q=Math.max(0,t.hp)/t.max,f=(w-12)*q;
  box(x+(i?0:96),16,w-96,46,INK,CREAM,5,14);const bw=w-108,v=bw*q;if(v>10){g.beginPath();g.roundRect(i?x+w-102-v:x+102,22,v,34,9);g.fillStyle=i?RED:BLUE;g.fill()}
  text(String(Math.ceil(Math.max(0,t.hp))),x+(i?0:96)+(w-96)/2,40,32,'center');pic('Face_'+t.look,i?W-72:72,54,118);
  if(i&&LEVELS[level].ults){box(W-24-w,66,w-96,14,INK,INK,3,6);g.fillStyle=t.heat>=100?YELLOW:'#ff8a3a';g.fillRect(W-22-w,68,(w-100)*t.heat/100,10)}
  if(i){for(let q=0;q<t.hand.length;q++)if(b.tanks[0].spy){thumb(CARDS[t.hand[q].id].icon,W-204-q*62,88,56,56,8);box(W-204-q*62,88,56,56,null,PINK,4,8)}else back(W-190-q*46,88,40,54);gem(W-(b.tanks[0].spy?440:370),116,Math.max(0,t.energy),24)}
  [[t.wet,'rain'],[t.acid,'acid'],[t.burn,'IconFlamethrower'],[t.frozen,'IconCryo'],[t.drain,'drain']].filter(q=>q[0]).forEach(([,n],q)=>{const X=i?W-(b.tanks[0].spy?520:450)-q*56:116+q*56,Y=i?90:74;thumb(n,X,Y,48,48,8);box(X,Y,48,48,null,INK,4,8)});
  for(let q=0;q<score[i];q++){g.beginPath();g.arc(i?W-24-20-q*34:44+q*34,132,11,0,7);g.fillStyle=YELLOW;g.fill();g.lineWidth=5;g.strokeStyle=INK;g.stroke()}
}
// Следит за рукой и очередью: сыгранная карта летит в конец очереди, первая из очереди летит в руку.
let seen=null;
function watch(){const t=b.tanks[0],h=t.hand.map(c=>c.id),q=t.queue.slice();if(seen&&seen.b===b)h.forEach((id,i)=>{if(id===seen.h[i])return;const was=seen.h[i];if(q.includes(was)&&!moves.some(m=>m.id===was))moves.push({id:was,from:i,to:q.indexOf(was),t:0});if(seen.q[0]===id)moves.push({id,in:i,t:0})});seen={b,h,q}}
const REASON={shot:'Оружие выбрано',trap:'Уже лежит',echo:'Нечего повторять',air:'Уже в небе',twice:'Уже действует',jail:'Арест'};
const WHY={shot:'В этом ходу оружие уже выбрано. Выстрел один, поэтому и оружие одно.',trap:'Такая ловушка уже лежит.',echo:'Повторять пока нечего: нет сыгранной карты.',air:'Ваш танк уже в небе.',twice:'Эта карта уже действует в этом ходу.',jail:'Вы под арестом: в этом ходу без карт.'};
function tray(t,my){
  const r=L.tray(),x0=L.hand(0).x,gain=R.gain+(b.arena==='swamp'?1:0)+t.extra+b.items.filter(i=>i.k==='totem'&&!i.by).length*b.n(0,'totem','gain');box(r.x,r.y,r.w,r.h+30,'rgba(26,14,18,.86)','#6d4a44',5,26);
  // Заряды: полные жёлтые, полоски показывают, сколько придёт в следующий ход.
  const E=b.side?Math.max(0,t.energy):t.energy,y=H-CH-46,w=HN*(CW+10)-92,n=t.cap;gem(x0+26,y+2,E,30);text('Заряды',x0+66,y-14,20,'left','#c9a8bd',false);
  for(let q=0;q<n;q++){const u=x0+66+q*(w+20)/n,k=(w+20)/n-7;box(u,y,k,20,q<E?YELLOW:'#3a2028',INK,4,7);if(q>=E&&q<E+gain){g.save();g.beginPath();g.roundRect(u+3,y+3,k-6,14,5);g.clip();g.globalAlpha=my?.35:.75;g.lineWidth=5;g.strokeStyle=YELLOW;for(let z=-20;z<k+20;z+=13){g.beginPath();g.moveTo(u+z,y+22);g.lineTo(u+z+18,y-4);g.stroke()}g.restore()}}
  text(`+${gain} за ход`,x0+w+82,y-14,20,'right',YELLOW,false);
  t.hand.forEach((c,i)=>{const r=L.hand(i),why=my?b.why(0,i):'',lack=b.cost(c,0)-t.energy,mv=moves.find(m=>m.in===i);if(mv){const a=L.queue(0),u=mv.t/.45,k=u*u*(3-2*u);r.x=a.x+(r.x-a.x)*k;r.y=a.y+(r.y-a.y)*k}
    card(c.id,r,{cost:b.cost(c,0),shade:why,poor:why==='energy',edge:sel===i?YELLOW:c.stolen?'#f0a6e0':null,star:t.stars.has(c.id)||t.stars.has(c.id+'+')});
    if(why&&why!=='turn'){const y=r.y+r.h*.47,two=why!=='energy';box(r.x+8,y-(two?32:21),r.w-16,two?64:42,why==='energy'?'#8c2a24':'#4a3a44',INK,4,10);if(why==='energy'){text(`не хватает ${lack}`,r.x+r.w/2,y+1,25,'center',CREAM,false,r.w-28)}else wrap(REASON[why],r.x+r.w/2,y-(REASON[why].includes(' ')?14:0),r.w-50,25)}
    if(c.stolen)text('чужая',r.x+r.w/2,r.y+r.h-62,20,'center','#f0a6e0')});
  // Очередь: видно все карты и порядок, в котором они придут.
  const s=L.skip(),can=my&&sel>=0&&b.canSkip(0,sel);
  if(can)button({x:s.x+2,y:s.y,w:s.w-4,h:56},'Отложить в конец',YELLOW,30);else{text('Очередь',s.x+6,s.y+16,28,'left',CREAM,false);text(my&&t.skips?'Нажмите карту, чтобы отложить':my?'Откладывать: в новом ходу':'Сыгранная карта встаёт в конец',s.x+6,s.y+46,21,'left','#c9a8bd',false,s.w-10)}
  t.queue.slice(0,4).forEach((id,i)=>{const r=L.queue(i);if(moves.some(m=>m.id===id&&m.to!==undefined))return;thumb(CARDS[id].icon,r.x,r.y,r.w,r.h,12);box(r.x,r.y,r.w,r.h,null,i?'#a8937a':CREAM,i?4:6,12);corner(r.x+2,r.y+2,CARDS[id].cost,i?28:34);if(!i){box(r.x+8,r.y+r.h-26,r.w-16,24,INK,CREAM,3,8);text('следующая',r.x+r.w/2,r.y+r.h-13,17,'center',CREAM,false,r.w-24)}});
  for(const m of moves)if(m.from!==undefined){const a=L.hand(m.from),z=L.queue(Math.min(3,m.to??3)),u=m.t/.45,k=u*u*(3-2*u),w=a.w+(z.w-a.w)*k;thumb(CARDS[m.id].icon,a.x+(z.x-a.x)*k,a.y+(z.y-a.y)*k-Math.sin(u*3.14)*90,w,w,12);box(a.x+(z.x-a.x)*k,a.y+(z.y-a.y)*k-Math.sin(u*3.14)*90,w,w,null,YELLOW,5,12)}
}
function hud(){
  setView();bar(0);bar(1);const t=b.tanks[0],my=mine();
  text(`Раунд ${b.round}`,W/2,34,34,'center',b.round>R.late?PINK:CREAM);const wd=b.wind+b.gust;text(wd?`Ветер ${wd<0?'←':'→'} ${Math.abs(wd).toFixed(0)}`:b.round>R.late?'Урон в 1,5 раза выше':ARENAS[b.arena].name,W/2,74,28,'center',YELLOW);
  button(L.quit(),'Карта',CREAM,28);const m=L.mute();g.globalAlpha=.8;text(mute?'Звук выкл':'Звук',m.x+34,m.y+20,24,'center');g.globalAlpha=1;
  const d=my?driving():0;g.globalAlpha=my&&t.fuel>0?1:.45;for(const[r,s]of[[L.left(),-1],[L.right(),1]]){box(r.x,r.y,r.w,r.h,d===s?YELLOW:INK,CREAM,6);const x=r.x+r.w/2,y=r.y+r.h/2;g.beginPath();g.moveTo(x+s*26,y);g.lineTo(x-s*18,y-28);g.lineTo(x-s*18,y+28);g.closePath();g.fillStyle=d===s?INK:CREAM;g.fill()}
  box(20,H-160,292,20,INK,CREAM,4,8);if(t.fuel>.1){g.fillStyle='#7ed957';g.fillRect(25,H-155,282*Math.min(1,t.fuel/t.tank),10)}g.globalAlpha=1;if(my&&t.ice)text('Вы заморожены',166,H-150,28,'center','#aee9ff');
  
  {const u=L.ult(),q=t.heat/100,x=u.x+66,y=u.y+66,full=q>=1,z=full&&my?1+.05*Math.sin(time*8):1;g.save();g.translate(x,y);g.scale(z,z);g.beginPath();g.arc(0,0,58,0,7);g.fillStyle=full?'#a8402a':INK;g.fill();g.save();g.beginPath();g.arc(0,0,54,0,7);g.clip();g.globalAlpha=full?1:.55;pic('Face_'+t.look,0,0,116);g.restore();g.lineWidth=16;g.strokeStyle=INK;g.beginPath();g.arc(0,0,60,0,7);g.stroke();g.lineWidth=10;g.strokeStyle=full?YELLOW:'#ff8a3a';g.beginPath();g.arc(0,0,60,-1.57,-1.57+6.283*q);g.stroke();g.restore();if(full&&my){text(ULTS[t.ult].name,x+78,y-14,34,'left',YELLOW);text('Нажмите',x+78,y+22,26,'left')}}
  const f=L.fire();g.globalAlpha=my||b.phase==='fly'&&b.side===0&&t.dive?1:.4;if(img.fire_btn.width)g.drawImage(img.fire_btn,f.x,f.y,f.w,f.h);g.globalAlpha=1;
  [[t.shot,t.shot],[t.twin,'twin'],[t.boost,'charge'],[t.trace,'tracer']].filter(q=>q[0]).forEach(([,k],q)=>{const x=f.x+f.w-74-q*78,y=f.y-74;thumb(CARDS[k].icon,x,y,68,68);box(x,y,68,68,null,KIND(CARDS[k]),5,12)});if(t.blind&&my)text('Туман: прицел вслепую',f.x+f.w-4,f.y-100,28,'right','#dfe5ee');
  tray(t,my);
  if(sel>=0){const c=t.hand[sel],s=CARDS[c.id],why=b.why(0,sel),ok=!why,tip=!my?'Дождитесь своего хода':why==='energy'?`Нужно ещё ${b.cost(c,0)-t.energy}. Каждый ход приходит ${b.arena==='swamp'?4:3}, лишнее копится до ${t.cap}`:why?WHY[why]:s.where==='two'?(prev?'Теперь нажмите, где выход':'Нажмите на поле, где вход'):s.where==='air'?'Нажмите в небе, куда поставить':s.where?'Нажмите на жёлтую землю':s.group==='trap'&&t.traps.length>=b.lids(t)?`Заменит ловушку «${CARDS[t.traps[0]].name}». Нажмите ещё раз`:'Нажмите на карту ещё раз, чтобы сыграть';
    const w=Math.min(1240,W-60),up=(t.stars.has(c.id)||t.stars.has(c.id+'+'))&&s.star,q=up?44:0;box(W/2-w/2,136,w,122+q,'rgba(26,14,18,.9)',YELLOW,5);text(s.text,W/2,172,31,'center',CREAM,false,w-40);if(up)text('★ '+(t.stars.has(c.id+'+')?s.alt:s.star),W/2,218,31,'center','#ffb8ec',false,w-40);text(tip,W/2,222+q,33,'center',ok&&my?YELLOW:PINK,false,w-40)}
  else if(b.phase==='fly'&&b.side===0&&t.dive)text('Жмите FIRE, чтобы снаряд рухнул!',W/2,150,44,'center',YELLOW);
  else if(my&&hint<3&&!call){const s=hint===2?'Сыгранная карта уходит в конец очереди, её место занимает следующая':hint?'Стена, турель, портал: нажмите карту, потом место на поле':'Ведите пальцем по полю, это прицел. Сыграйте карты и жмите FIRE';text(coarse||hint?s:'Зажмите мышь и ведите, это прицел. Сыграйте карты, потом пробел',W/2,130,34,'center',CREAM,true,W-840)}
  if(call){const u=Math.min(1,call.t*5),x=W/2,y=H*.36,o=Math.min(1,((call.side?2.1:1.5)-call.t)*4);g.save();g.globalAlpha=o;g.translate(x,y);g.scale(.6+.4*u,.6+.4*u);const w=900;box(-w/2,-105,w,210,'rgba(26,14,18,.92)',call.side?RED:BLUE,7);
    if(call.id)thumb(CARDS[call.id].icon,-w/2+20,-85,170,170);else back(-w/2+40,-85,130,170);text(call.side?(call.id?`${RIVALS[rival].name}: ${CARDS[call.id].name}`:'Тайная карта соперника'):CARDS[call.id].name,-w/2+215,-60,42,'left',call.side?PINK:YELLOW,false,w-240);wrap(call.s,-w/2+215,-8,w-245,32,'left');g.restore()}
  for(const q of pops){const u=q.t/1.2;g.globalAlpha=Math.min(1,2.4-u*2.4);const s=1+.5*Math.max(0,1-q.t*7);text(q.s,clamp(sx(q.x),150,W-150),Math.max(150,sy(q.y))-u*80,q.z*s,'center',q.c);g.globalAlpha=1}
  {const s=b.foe&&!(bubble[1]&&bubble[1].t<2.3)&&Foes.note(b);if(s){font(27);const w=g.measureText(s).width+34,t=b.tanks[1],x=clamp(sx(disp[1].x??t.x),w/2+14,W-w/2-14),y=Math.max(178,sy(b.feet(1))-b.top()*K()*.95-40);box(x-w/2,y-23,w,46,'rgba(26,14,18,.88)','#ff8b76',4,14);text(s,x,y+1,27,'center',CREAM,false)}}
  bubble.forEach((q,i)=>{if(!q||q.t>2.3)return;const a=Math.min(1,q.t*7,(2.3-q.t)*4),t=b.tanks[i];font(30);const w=g.measureText(q.s).width+44,x=clamp(sx(disp[i].x??t.x),w/2+20,W-w/2-20),y=Math.max(232,sy(b.feet(i))-(i&&b.foe?b.top()*K()*.95+64:178));g.globalAlpha=a;const X=sx(disp[i].x??t.x);g.beginPath();g.moveTo(X-14,y+20);g.lineTo(X,y+58);g.lineTo(X+16,y+20);g.closePath();g.fillStyle=CREAM;g.lineWidth=6;g.strokeStyle=INK;g.stroke();box(x-w/2,y-32,w,64,CREAM,INK,6,24);g.beginPath();g.moveTo(X-12,y+24);g.lineTo(X,y+54);g.lineTo(X+14,y+24);g.fill();text(q.s,x,y+2,30,'center',INK,false);g.globalAlpha=1});
  for(const q of fx)if(q.k==='ult'){const u=q.t/q.l,o=Math.min(1,u*7,(1-u)*5),y=H*.3,d=q.side?1:-1,X=W/2+d*(1-Math.min(1,u*6))*W;g.globalAlpha=o;g.fillStyle=q.side?'#8c2a24':'#1f5a8c';g.beginPath();g.moveTo(-E,y-90);g.lineTo(W+E,y-130);g.lineTo(W+E,y+90);g.lineTo(-E,y+130);g.closePath();g.fill();g.lineWidth=10;g.strokeStyle=INK;g.stroke();pic('Face_'+q.look,X+d*420,y,300);text(q.s,X-d*60,y,110,'center',YELLOW);g.globalAlpha=1}
  for(const q of fx){if(q.k==='word'){const u=q.t/q.l;g.globalAlpha=1-u*u;text(q.s,W/2,H*.4,120+60*Math.max(0,1-u*6),'center',YELLOW);g.globalAlpha=1}
    if(q.k==='turn'&&!call&&!fx.some(z=>z.k==='ult')){const u=q.t/q.l;g.globalAlpha=Math.min(1,3-3*u);text(q.side?`Ход: ${RIVALS[rival].name}`:'Ваш ход',W/2,H*.33,86,'center',q.side?PINK:YELLOW);g.globalAlpha=1}}
}
function homeScreen(){
  const r=RIVALS[rival];backdrop(places[strikes.length===2?[0,1,2].find(i=>!strikes.includes(i)):0],.62);
  button(L.back(),'Назад',CREAM,30);text('С кем дерёмся?',W/2,50,50,'center',YELLOW);LEVELS.forEach((q,i)=>button(L.level(i),q.name,i===level?YELLOW:'#a8937a',28));text(LEVELS[level].text,W-26,95,23,'right');
  RIVALS.forEach((q,i)=>{const c=L.face(i);if(i===rival)box(c.x-4,c.y-4,c.w+8,c.h+8,'rgba(255,198,46,.25)',YELLOW,6);g.globalAlpha=i===rival?1:.6;pic('Face_'+q.look,c.x+c.w/2,c.y+c.h/2,146);g.globalAlpha=1});
  const y=278,cw=112;text(`${HEROES[r.look].name} ${r.style}`,W/2,y,38,'center',CREAM,true,W-80);
  text('В его колоде',W/2-4*(cw+10)-24,y+92,30,'right');[TANKS[r.look].sign,...r.deck].forEach((id,i)=>{const x=W/2-4*(cw+10)+i*(cw+10);if(i<4){thumb(CARDS[id].icon,x,y+34,cw,cw);box(x,y+34,cw,cw,null,CREAM,5,12)}else back(x,y+34,cw,cw)});
  const p0=L.place(0),s=strikes.length;text(s===0?'Вычеркните место, где не хотите драться':s===1?`${r.name} вычёркивает второе`:'Дерёмся здесь!',W/2,p0.y-36,42,'center',YELLOW);
  places.forEach((a,i)=>{const c=L.place(i),out=strikes.includes(i),q=ARENAS[a],n=img['bg_'+a];g.save();if(out)g.globalAlpha=.45;g.beginPath();g.roundRect(c.x,c.y,c.w,c.h,22);g.save();g.clip();if(n.width)g.drawImage(n,0,60,1600,840,c.x,c.y,c.w,c.w*840/1600+44);g.fillStyle='rgba(26,14,18,.82)';g.fillRect(c.x,c.y+c.h-122,c.w,122);g.restore();
    text(q.name,c.x+c.w/2,c.y+c.h-94,38,'center',YELLOW,false,c.w-30);wrap(q.text,c.x+c.w/2,c.y+c.h-55,c.w-30,27);thumb(q.icon,c.x+14,c.y+14,76,76);box(c.x+14,c.y+14,76,76,null,INK,5,12);
    box(c.x,c.y,c.w,c.h,null,s===2&&!out?YELLOW:CREAM,s===2&&!out?11:6,22);g.restore();
    if(out){const mineX=strikes[0]===i;g.lineWidth=20;g.lineCap='round';g.strokeStyle=mineX?BLUE:RED;g.beginPath();g.moveTo(c.x+60,c.y+40);g.lineTo(c.x+c.w-60,c.y+c.h-40);g.moveTo(c.x+c.w-60,c.y+40);g.lineTo(c.x+60,c.y+c.h-40);g.stroke()}});
}
function tankScreen(){
  backdrop('desert',.6);text('Выберите героя и танк',W/2,52,54,'center',YELLOW);
  PLAYABLE.forEach((t,i)=>{const c=L.tank(i),q=TANKS[t],on=t===me,n=img[t+'_body'],m=img[t+'_barrel'];box(c.x,c.y,c.w,c.h,on?'#5a2f2a':'#2c1820',on?YELLOW:CREAM,on?9:5,20);
    const k=c.w*1.22/640,y=c.y+c.h*.5;g.save();g.beginPath();g.rect(c.x+4,c.y+4,c.w-8,c.h-8);g.clip();if(n.width){g.save();g.translate(c.x+c.w/2+40*k,y-190*k);g.rotate(-.35);g.drawImage(m,0,-60*k,320*k,120*k);g.restore();g.drawImage(n,c.x+c.w/2-320*k,y-430*k,640*k,450*k)}g.restore();
    text(q.name,c.x+c.w/2,c.y+c.h*.5+42,36,'center',on?YELLOW:CREAM,false,c.w-24);
    [['Прочность',q.hp,134,RED],['Ход',q.fuel,12.5,'#7ed957'],['Прицел',q.sight,26,BLUE]].forEach(([s,v,mx,f],j)=>{const y=c.y+c.h*.5+86+j*52;text(s,c.x+18,y,25,'left',CREAM,false);const u=Math.max(.12,(v/mx-.35)/.65);box(c.x+18,y+15,c.w-36,14,INK,INK,2,6);g.fillStyle=f;g.fillRect(c.x+20,y+17,(c.w-40)*u,10)})});
  const q=TANKS[me],h=HEROES[me],a=TRAITS[q.trait],y=H-244;box(24,y,W-370,220,'rgba(26,14,18,.92)',CREAM,5);
  text(`${h.name}, ${q.who}`,48,y+34,34,'left',YELLOW,false);text(h.mood,48,y+76,29,'left',CREAM,false,W-420);
  text('Силён: '+q.good,48,y+116,29,'left','#a6ff7a',false,W-420);text('Слаб: '+q.bad,48,y+152,29,'left',PINK,false,W-420);text(`${a.name}: ${a.text}`,48,y+190,29,'left',CREAM,false,W-420);button(L.go(),'Дальше',YELLOW,48);
}
function heroScreen(){
  const h=HEROES[me],q=TANKS[me],u=ULTS[h.ult],s=CARDS[q.sign],m=mySkills();backdrop('desert',.78);button(L.back(),'Назад',CREAM,30);text(`${h.name} и ${q.name}`,W/2,50,50,'center',YELLOW);
  pic('Face_'+me,244,220,330);font(28);wrap('«'+h.say.start+'»',244,H*.5-30,420,28);
  let y=H-400;thumb(s.icon,40,y,100,100);box(40,y,100,100,null,YELLOW,5,12);text('Своя карта',160,y+24,26,'left',CREAM,false);text(s.name,160,y+62,34,'left',YELLOW,false,300);wrap(s.text,40,y+134,430,26,'left');
  box(496,96,W-520,160,'rgba(26,14,18,.92)',YELLOW,6);text(`Коронный приём: ${u.name}`,522,134,36,'left',YELLOW,false);text(u.text,522,180,30,'left',CREAM,false,W-570);text(u.likes,522,222,30,'left','#ffb06a',false,W-570);
  tiers(me).forEach((row,t)=>{const c=L.skill(t,0,row.length);text(['Навык героя','С чего начинаете','Чем берёте','Коронный приём','Колода'][t],c.x,c.y-16,24,'left','#ffb8ec',false);row.forEach((k,i)=>{const r=L.skill(t,i,row.length),on=m.includes(k);box(r.x,r.y,r.w,r.h,on?'#5a2f2a':'#2c1820',on?YELLOW:'#8a7a68',on?8:4,16);text(SKILLS[k].name,r.x+20,r.y+25,30,'left',on?YELLOW:CREAM,false,r.w-40);text(SKILLS[k].text,r.x+20,r.y+r.h-22,24,'left',CREAM,false,r.w-36)})});
  {const c=L.skill(1,0,1);text('Свой навык всегда с вами. Ещё два возьмите из любых рядов ниже.',W-24,c.y-16,24,'right',YELLOW,false)}
  button(L.go(),'Дальше',YELLOW,48);
}
function deckScreen(){
  const a=ARENAS[arena];backdrop(arena,.76);button(L.back(),'Назад',CREAM,30);const full=deck.length===R.deck;
  text(`Колода ${deck.length} из ${R.deck}`,196,46,38,'left',full?YELLOW:CREAM);PRESETS.forEach((q,i)=>button(L.preset(i),q[0],'#d9b98a',28));button(L.preset(PRESETS.length),'Случайно','#d9b98a',28);
  Object.entries(GROUPS).forEach(([k,s],i)=>{const r=L.tab(i),on=tab===k,n=deck.filter(d=>CARDS[d].group===k).length;box(r.x,r.y,r.w,r.h,on?KIND({group:k}):INK,CREAM,on?6:4,14);text(n?`${s}: ${n}`:s,r.x+r.w/2,r.y+31,30,'center',CREAM,on)});
  {const d=[TANKS[RIVALS[rival].look].sign,...RIVALS[rival].deck].slice(0,4);d.forEach((k,i)=>{const x=W-24-(4-i)*66;thumb(CARDS[k].icon,x,87,60,60,10);box(x,87,60,60,null,RED,4,10)});text(`${a.name}. У соперника:`,W-300,118,28,'right',CREAM,true,W-1290)}
  const j=shake?Math.sin(shake*70)*8:0;
  shown().forEach((id,i)=>{const c=L.card(i),on=deck.includes(id);c.x+=j;const st=stars.find(s=>bare(s)===id);card(id,c,{edge:on?YELLOW:null,star:st,lv:lvOf(id)});if(on&&!st){g.beginPath();g.arc(c.x+c.w-26,c.y+26,20,0,7);g.fillStyle='#5cc94f';g.fill();g.lineWidth=5;g.strokeStyle=INK;g.stroke();g.lineWidth=6;g.strokeStyle='#fff';g.beginPath();g.moveTo(c.x+c.w-36,c.y+26);g.lineTo(c.x+c.w-28,c.y+34);g.lineTo(c.x+c.w-16,c.y+18);g.stroke()}
    if(id===info)box(c.x-7,c.y-7,c.w+14,c.h+14,null,'#fff',3,24)});
  const y=H-318,c=CARDS[info],now=stars.find(s=>bare(s)===info);box(24,y,W-48,164,'rgba(26,14,18,.92)',CREAM,5);text(c.name,48,y+34,36,'left',YELLOW,false);font(36);const nx=48+g.measureText(c.name).width+28;text(c.text,nx,y+35,30,'left',CREAM,false,W-300-nx);
  if(c.star){[[c.star,info],[c.alt,info+'+']].forEach(([s,k],i)=>{if(!s)return;const on=now===k;starAt(64,y+80+i*46,on?19:14);text(s,94,y+82+i*46,28,'left',on?'#ffb8ec':'#c9a8bd',false,W-94-(i?780:W*.45+60))})}
  if(deck.includes(info)||info===TANKS[me].sign){Object.keys(HABITS).forEach((k,i)=>{const r=L.habit(i),on=habOf(info).includes(k),open=learned(lvOf(info)).habits.includes(k);g.globalAlpha=open?1:.4;box(r.x,r.y,r.w,r.h,on?YELLOW:'#2c1820',on?INK:'#8a7a68',4,12);text(HABITS[k].name,r.x+r.w/2,r.y+26,24,'center',on?INK:CREAM,false,r.w-16);g.globalAlpha=1});text(hab[info]?HABITS[habOf(info).at(-1)].text:learned(lvOf(info)).slots>1?'Повадки карты, выберите две:':'Повадка карты, выберите одну:',W-40,y+82,23,'right',hab[info]?YELLOW:'#c9a8bd',false,W*.45)}
  button(L.levels(),`Уровень ${lvOf(info)} из 7`,'#ffb8ec',25);
  for(let i=0;i<=R.deck;i++){const r=L.slot(i),id=i?deck[i-1]:TANKS[me].sign;if(!id){g.setLineDash([12,10]);box(r.x,r.y,r.w,r.h,'rgba(26,14,18,.6)','#8a7a68',4,14);g.setLineDash([]);continue}
    const st=stars.find(s=>bare(s)===id);thumb(CARDS[id].icon,r.x,r.y,r.w,r.h,14);box(r.x,r.y,r.w,r.h,null,st?'#ff9ee6':i?CREAM:YELLOW,st?8:5,14);corner(r.x+3,r.y+3,CARDS[id].cost,40);if(st){starAt(r.x+r.w-26,r.y+26,20);if(CARDS[id].alt)text(st===id?'1':'2',r.x+r.w-26,r.y+28,20,'center',INK,false)}else if(stars.length<maxStars()){g.globalAlpha=.45;starAt(r.x+r.w-26,r.y+26,15);g.globalAlpha=1}}
  {const x=L.slot(R.deck).x+L.slot(R.deck).w+18;wrap(stars.length<maxStars()?`Звёзд ${stars.length} из ${maxStars()}. Нажмите на карту внизу`:'Нажмите ещё раз, чтобы сменить ветку',x,H-108,W-346-x,24,'left','#ffb8ec')}
  g.globalAlpha=full?1:.4;button(L.go(),'В бой',YELLOW,50);g.globalAlpha=1;if(ladder)ladderScreen();
}
// Уровни карты: что открывает каждый и какое дело надо сделать.
function ladderScreen(){
  const c=CARDS[info],now=lvOf(info);g.fillStyle='rgba(26,14,18,.95)';g.fillRect(-E,-40,W+2*E,H+80);card(info,{x:48,y:40,w:200,h:236});
  text(`${c.name}, уровень ${now}`,280,66,46,'left',YELLOW);wrap(c.text,280,118,W-330,30,'left');
  text('Дело карты: '+DEED[DEEDS[info]],280,204,30,'left','#ffb06a',false,W-330);text('Копии приходят из сундуков, дело делается в бою. В пробе нажмите любой уровень, чтобы сыграть с ним.',280,250,25,'left','#c9a8bd',false,W-330);
  LADDER.forEach((q,i)=>{const r=L.rung(i),on=i<now,cur=i===now-1;box(r.x,r.y,r.w,r.h,on?'#4a2630':'#22131a',cur?YELLOW:on?CREAM:'#6d5a58',cur?8:4,16);g.beginPath();g.arc(r.x+r.w/2,r.y,32,0,7);g.fillStyle=on?YELLOW:'#6d6470';g.fill();g.lineWidth=6;g.strokeStyle=INK;g.stroke();text(String(i+1),r.x+r.w/2,r.y+2,34,'center',INK,false);
    text(q.name,r.x+r.w/2,r.y+60,27,'center',on?YELLOW:CREAM,false,r.w-20);const s=q.star?c.star:q.alt?c.alt:q.habits&&q.habits.length===1?HABITS[q.habits[0]].text:q.text;let y=r.y+98;y+=wrap(s,r.x+r.w/2,y,r.w-24,23,'center',CREAM);
    if(i){text(`копий: ${q.cards}`,r.x+r.w/2,r.y+r.h-54,23,'center','#c9a8bd',false);if(q.deeds)text(`дело, раз: ${q.deeds}`,r.x+r.w/2,r.y+r.h-24,23,'center','#ffb06a',false)}});
  text('Нажмите в пустое место, чтобы закрыть',W/2,H-60,30,'center');
}
function endScreen(){
  g.fillStyle=`rgba(26,14,18,${Math.min(.78,clock*2)})`;g.fillRect(-E,0,W+2*E,H);const w=b.winner===0,r=RIVALS[rival];
  text(w?'Победа!':'Поражение',W/2,H*.16,120,'center',w?YELLOW:PINK);text(`${score[0]} : ${score[1]}`,W/2,H*.16+110,64,'center');
  pic('Face_'+me,W/2-210,H*.16+110,150);pic('Face_'+r.look,W/2+210,H*.16+110,150);
  const y=H*.16+240;text(`Раундов ${b.round}. Карт сыграли вы ${b.tanks[0].played}, соперник ${b.tanks[1].played}`,W/2,y,36,'center');
  text(`Вся колода соперника`,W/2,y+66,32,'center',PINK);[TANKS[r.look].sign,...r.deck].forEach((id,i)=>{const x=W/2-4*130+i*130;thumb(CARDS[id].icon,x+5,y+96,120,120);box(x+5,y+96,120,120,null,CREAM,5,12);text(CARDS[id].name,x+65,y+238,22,'center',CREAM,true,126)});
  ['Реванш','Сменить колоду','Другой соперник'].forEach((s,i)=>button(L.end(i),s,i?CREAM:YELLOW,44));
}
function draw(){setView();g.globalAlpha=1;if(state==='tank')tankScreen();else if(state==='hero')heroScreen();else if(state==='home')homeScreen();else if(state==='deck')deckScreen();else{field();if(state==='fight'){if(sel>=0&&mine())placing();hud()}}}
size();
let last=0;function loop(t){const dt=Math.min(.04,(t-last)/1000);last=t;if(state==='off')return;step(dt);draw();requestAnimationFrame(loop)}
// Для проверок: состояние и покадровый ход.
function use(f){f.key='foe:'+f.look;TANKS[f.key]=f.spec;HEROES[f.key]=f.ults&&HEROES[f.look];if(f.say)HEROES[f.look]={...HEROES[f.look],say:f.say};const i=RIVALS.findIndex(r=>r.look===f.look);if(i<0)RIVALS.push(f);else RIVALS[i]=f;rival=i<0?RIVALS.length-1:i}
window.CardFight={
  // o: {tank, skin, lv, skills, deck, stars, foe:{look,name,spec,deck,stars}, more, arena, rule, err, allies, seen(событие), done(бой или null)}
  start(o){quest=o;use(o.foe);me=o.tank;deck=o.deck.slice(0,R.deck);stars=o.stars.slice(0,R.stars);arena=o.arena;size();fight();last=performance.now();requestAnimationFrame(loop)},
  icon,step,draw,off(){go('off')},
  get b(){return b},get state(){return state},L,sx,sy,get view(){return{S,W,H,turned}}};
window.game={get b(){return b},get state(){return state},get places(){return places},L,sx,sy,get view(){return{S,W,H,turned}}};
}
