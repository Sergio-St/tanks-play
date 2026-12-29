// Гараж как в игре: мастерская с танком, танки, прокачка, карты, скины и задания. Здесь же награды, события дороги и бои на картах.
const Hangar=(()=>{
const {CARDS,GROUPS,TANKS,TRAITS,PLAYABLE,IDS,HEROES,ULTS,SKILLS}=CardData,$=s=>document.querySelector(s);
const room=$('#garage'),gift=$('#gift'),duel=$('#duel'),panel=$('#duel .say'),body=$('#garage .body'),sheet=$('#garage .sheet'),spots=Object.fromEntries([...document.querySelectorAll('#garage .spot')].map(e=>[e.dataset.spot,e])),cv=$('#garage canvas'),ORDER=Object.keys(CARDS),ROWS=Math.ceil(ORDER.length/8),bare=Deck.bare;
let g=cv.getContext('2d');let S=null,store=()=>{},tab='',sub='info',filter='all',who='Ranger',swap=null,pickCard=null,after=null,fightNow=null,news=new Set(),tried='';
const KIND={shot:'var(--shot)',field:'var(--field)',now:'var(--now)',trap:'var(--trap)',sign:'var(--sign)',junk:'var(--cell)'};
const SKINS={Santa:['Дед Мороз','В этом году плохо вели себя все. Абсолютно все.'],Chef:['Шеф','Потерял последнюю звезду. Больше терять не намерен.'],Granny:['Бабуля','Вяжет, печёт, преодолевает звуковой барьер.']};
// Картинки всех карт лежат одним листом, восемь в ряд.
const face=id=>{const i=ORDER.indexOf(id);return`background-position:${(i%8)/7*100}% ${(i/8|0)/(ROWS-1)*100}%;background-size:800% ${ROWS}00%`};
const tile=(id,o={})=>`<${o.tag||'button'} class="tile ${o.cls||''}" data-card="${id}" style="--k:${KIND[CARDS[id].group]}" aria-label="${CARDS[id].name}"><i style="${face(id)}"></i><b>${CARDS[id].cost}</b>${o.lv?`<u${o.can?' class="can"':''}>${o.lv}</u>`:''}${o.plus?`<u class="can">+${o.plus}</u>`:''}${o.star?`<em>★${o.star==='+'?'<s>2</s>':''}</em>`:''}<span${CARDS[id].name.length>12?' class="xl"':CARDS[id].name.length>9?' class="long"':''}>${CARDS[id].name}</span></${o.tag||'button'}>`;
const owned=()=>Deck.owned(S()),tanks=()=>Deck.tanks(S(),STOPS),tidy=()=>Deck.tidy(S(),STOPS);
const names=f=>STOPS.filter(f).map(s=>`«${s.name}»`);
const pending=s=>Deck.earned(S(),s)&&!S().loot[s.id]&&Deck.offer(S(),s.id).length>0;
const money=n=>`<span class="money">${n}<img src="art/ui_coin.webp" alt="монет"></span>`;
const ready=()=>S().tasks.filter(t=>!t.got&&t.done>=Deck.TASKS[t.i].n).length,chests=()=>Math.floor(S().wins/Deck.PAY.winsPerChest)-S().opened;
const look=(t=S().tank)=>S().wear?.[t]||t;

// ---- Мастерская ----
const kits={},kit=n=>{if(!kits[n]){kits[n]=new Image();kits[n].src=`art/kit_${n}.webp`}return kits[n].complete&&kits[n].naturalWidth?kits[n]:null};
const PIV={Ranger:[1,2.46],Bastion:[.8,2.55],Santa:[1,2.46],Sheriff:[.95,2.4],Hopper:[.67,2.62],Aurora:[.99,2.5],Volt:[.95,2.7],Corsair:[.95,2.45],Chef:[.8,2.55],Granny:[.67,2.62]};
const tier=l=>l>3?3:l>1?2:l?1:0,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,rnd=(a,b)=>a+Math.random()*(b-a);
let gained=null,raf=0,T=0,tLast=0,hop=0,stars=[];
function put(n,x,y,o={}){const m=ART[n];if(!m)return;const k=(o.k||1)/.8,w=m.width*k,h=m.height*k;g.save();g.translate(x,y);if(o.r)g.rotate(o.r);if(o.a!==undefined)g.globalAlpha=o.a;if(o.flip)g.scale(-1,1);g.drawImage(m,-w*(o.px??.5),-h*(o.py??.5),w,h);g.restore()}
// Живой герой: всё выше борта покачивается и дышит, шарф, флаг и крыло ткани колышутся, глаза моргают, ствол смотрит на палец или мышь.
// DECK: высота борта на рисунке 480×338. CLOTH: правый край ткани и размах. EYES: x, y, радиусы и цвет века.
const DECK={Ranger:158,Bastion:186,Hopper:182,Sheriff:182,Aurora:172,Corsair:192,Volt:182,Santa:186,Chef:192,Granny:188},CLOTH={Ranger:[165,30],Aurora:[185,30],Corsair:[132,16]};
const EYES={Ranger:[[228,100,11,9,'#fbe6c4']],Bastion:[[258,109,6,6,'#9c4a2c']],Sheriff:[[233,140,7,7,'#efe0bb']],Aurora:[[231,134,12,9,'#fbeedd'],[263,133,8,8,'#fbeedd']],Corsair:[[193,106,12,12,'#4f9c3a']],Volt:[[200,97,16,15,'#7c8bd0'],[231,96,12,12,'#7c8bd0']],Santa:[[201,106,17,14,'#f0b184'],[234,106,12,11,'#f0b184']],Chef:[[203,106,13,12,'#f0b184'],[229,105,10,10,'#f0b184']],Granny:[[208,112,16,15,'#f0b184'],[240,111,13,13,'#f0b184']]};
const skin=document.createElement('canvas'),sg=skin.getContext('2d');skin.width=480;skin.height=338;let eyeT=2,aim=0,aimTo=0;
function alive(n){
  const m=ART[n+'_body'],d=DECK[n],[xr,amp]=CLOTH[n]||[0,0];sg.clearRect(0,0,480,338);sg.drawImage(m,0,d,480,338-d,0,d,480,338-d);if(xr<480)sg.drawImage(m,xr,0,480-xr,d,xr,0,480-xr,d);
  for(let x=0;x<xr;x+=5){const w=Math.min(5,xr-x),y=amp*(1-x/xr)*Math.sin(T*3.1+x*.045);sg.drawImage(m,x,0,w,d,x,y,w,d-y)}
  if(T>eyeT&&T<eyeT+.14)for(const[x,y,a,b,c]of EYES[n]||[]){sg.beginPath();sg.ellipse(x,y,a,b,0,0,7);sg.fillStyle=c;sg.fill();sg.beginPath();sg.ellipse(x,y,a,b*.5,0,.2,2.95);sg.lineWidth=3;sg.strokeStyle='#1c1014';sg.stroke()}else if(T>eyeT+.14)eyeT=T+(Math.random()<.25?.12:rnd(1.6,4.6));
  const K=640/480,lean=Math.sin(T*1.5)*7+aim*12+Math.sin(hop*9)*hop*14,br=.022*Math.sin(T*2.3)+hop*.08;g.drawImage(skin,0,d,480,338-d,-320,-430+d*K,640,(338-d)*K*450/450.67);
  for(let y=0;y<d;y+=4){const t=(d-y)/d,w=Math.min(5,d-y);g.drawImage(skin,0,y,480,w,-320+lean*t**1.5,-430+(d-(d-y)*(1+br))*K,640,w*(1+br)*K+.4)}
}
function bigTank(n,lv,x,y,z){
  const m=kit(n),p=PIV[n],px=p[0]*77,py=-p[1]*77,A=tier(lv.armor),E=tier(lv.engine),U=tier(lv.gun),V=tier(lv.sight),part=(r,i)=>m&&i&&g.drawImage(m,(i-1)*480,r*338,480,338,-320,-430,640,450);
  g.save();g.translate(x,y-hop*46);g.scale(z,z*(1+.006*Math.sin(T*3)));part(1,E);g.save();g.translate(px,py);g.rotate(-.22-aim*.16-.03*Math.sin(T*1.2));g.drawImage(ART[n+'_barrel'],-40,-60,320,120);if(m&&U)g.drawImage(m,(U-1)*480,676,240,90,-40,-60,320,120);g.restore();
  alive(n);part(0,A);if(m&&V)g.drawImage(m,(V-1)*480,766,120,128,px-80,py-150,160,170);g.restore()}

// Комната собирается из предметов под любой экран: в широком окне они стоят в ряд, в высоком друг над другом. Обрезать ничего не надо.
// Все размеры в метрах картинки: пол встречает стену на высоте 728, танк стоит на 772.
const FLOOR=728,cardsPic=new Image();cardsPic.src='art/cards.webp';let cam=null;
function plan(w,h,top){
  const shelf=(beam,over,k)=>{const t=Math.min(200,beam-over-top/k-12,w/k/5.4/1.55);return t<70?0:t};
  if(w/h>.9){const k=Math.min(w/1200,h/880),e=Math.max(0,w/k-1200)*.3,L=-516-e,R=246+e,up=Math.max(0,h/k-880),beam=125-up*.4,F=880;
    return{k,w:w/k,h:h/k,F,beam,tag:874,shelf:shelf(beam,F-h/k,k),win:[L,229-up*.18,1],board:[R,262-up*.18,1],poster:[62+e*.3,284-up*.18],tires:[411+e,690],radio:[492+e,707],chest:[-448-e,846],robot:[262+e*.6,862,.72],fan:[372+e*.6,592-up*.05],lamp:[0,beam+51],bulbs:[-16,590+e],crane:[-330-e,130+e*.5],hero:[-330,392]}}
  const k=Math.min(w/760,h/1150),W=w/k,H=h/k,F=1090,e=Math.max(0,W-760)*.4,over=F-H,tall=H>1290,beam=over+top/k+14+(tall?116+Math.min(80,(H-1340)*.25):0),gap=Math.max(0,H-1420),y=beam+80+gap*.35;
  return{k,w:W,h:H,F,beam,tag:882,shelf:tall?shelf(beam,over,k):0,win:[-366-e,y,.74],board:[84+e,y+4,.85],poster:[196+e,y+232],tires:[176+e,898],radio:[260+e,915],chest:[-250-e,1066],robot:[30,1074,.68],fan:[-268-e,y+334],lamp:[0,beam+50],bulbs:[-360-e,370+e],crane:[-210-e,110],hero:[150,330]};
}
const WALL=300,U=1200/1080;
function walls(p,x0,x1,y0,y1){
  const m=ART.g_wall,s=(a,b,y,h,flip)=>{for(let i=Math.floor(x0/WALL);i*WALL<x1;i++){g.save();g.translate(i*WALL,y);if(flip){g.translate(0,h);g.scale(1,-1)}g.drawImage(m,0,a,270,b-a,-.5,-.5,WALL+1,h+1);g.restore()}};
  for(let y=p.beam,i=0;y>y0;y-=120,i++)s(3,111,y-120,120,i%2);
  s(112,160,p.beam,53);const low=FLOOR-(655-206)*U;if(low>p.beam+53)s(163,205,p.beam+53,low-p.beam-53);s(206,655,low,FLOOR-low);
  const d=(748-690)*U;s(655,690,FLOOR,Math.max(p.F-d,FLOOR+20)-FLOOR);s(690,748,p.F-d,d);if(y1>p.F){g.fillStyle='#1c0e12';g.fillRect(x0,p.F,x1-x0,y1-p.F)}
}
const pic=(n,x,y,z=1)=>{const m=ART[n];if(m)g.drawImage(m,x,y,m.width*U*z,m.height*U*z)};
const img=n=>{const m=ART[n]||kits[n];if(m)return m.complete&&m.naturalWidth?m:null;kits[n]=new Image();kits[n].src=`art/${n}.webp`;return null};
const ink=(w,c='#1c0e12')=>{g.lineWidth=w;g.strokeStyle=c;g.lineJoin=g.lineCap='round'},box=(x,y,w,h,c,r=4)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill();ink(5);g.stroke()};
function chain(x0,y0,x1,y1){const n=Math.max(1,Math.round(Math.hypot(x1-x0,y1-y0)/13));for(let i=0;i<n;i++){const t=(i+.5)/n;g.save();g.translate(x0+(x1-x0)*t,y0+(y1-y0)*t);g.rotate(Math.atan2(y1-y0,x1-x0));g.beginPath();g.ellipse(0,0,9,i%2?2:5,0,0,7);ink(6);g.stroke();ink(2.4,'#a9adba');g.stroke();g.restore()}}
function fan(s,x,y){
  box(x-84,y+48,168,15,'#b9793c');for(const d of[-56,56]){g.beginPath();g.moveTo(x+d-9,y+63);g.lineTo(x+d+9,y+63);g.lineTo(x+d,y+82);g.closePath();g.fillStyle='#8a5529';g.fill();ink(4);g.stroke()}
  const w=cardsPic.naturalWidth/8,h=cardsPic.naturalHeight/ROWS;if(!w)return;s.deck.slice(0,3).forEach((c,i)=>{const n=ORDER.indexOf(c);g.save();g.translate(x+(i-1)*48,y-4);g.rotate((i-1)*.07);g.beginPath();g.roundRect(-37,-50,74,100,11);g.fillStyle='#fff0c9';ink(5);g.stroke();g.fill();g.drawImage(cardsPic,n%8*w,(n/8|0)*h,w,h,-32,-45,64,70);g.fillStyle=getComputedStyle(document.documentElement).getPropertyValue(KIND[CARDS[c].group].slice(4,-1))||'#2b6ea3';g.fillRect(-32,25,64,20);g.restore()});
}
// На балке стоят побеждённые боссы. Кого ещё не победили, виден тенью.
const BOSS={kettle:'BossKettle',frost:'BossMammoth',owl:'BossOwl',idol:'BossIdol',mole:'BossMole'},beat=(s,b)=>s.run>1||!!s.done[b];
const shade=n=>{const k=n+'?';if(!kits[k]){const m=img(n);if(!m)return null;const c=document.createElement('canvas'),q=c.getContext('2d');c.width=m.width;c.height=m.height;q.drawImage(m,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#2a1518';q.fillRect(0,0,c.width,c.height);c.complete=true;c.naturalWidth=c.width;kits[k]=c}return kits[k]};
const trophyX=(p,i)=>(i-2)*Math.min(p.w/5,p.shelf*1.9);
function trophies(p,s){if(!p.shelf)return;CHAPTERS.forEach((c,i)=>{const ok=beat(s,c.boss),m=ok?img(BOSS[c.boss]):shade(BOSS[c.boss]);if(!m)return;const h=p.shelf*(m.height/450),w=h*m.width/m.height,x=trophyX(p,i),y=p.beam+3;g.drawImage(m,x-w/2,y-h,w,h);if(!ok){g.font=`${p.shelf*.5}px "Russo One"`;g.textAlign='center';g.fillStyle='#a07a62';g.fillText('?',x,y-h*.3)}else{const q=ART.ui_star,z=p.shelf*.3;g.drawImage(q,x-z/2,y-z*.35,z,z)}})}
// Всё неподвижное рисуется один раз на отдельный лист, каждый кадр двигаются только живые вещи.
const still=document.createElement('canvas'),stg=still.getContext('2d');let stillKey='';
function backdrop(p,s,W0,H0,D){
  const next=CHAPTERS.find(c=>!s.done[c.boss]),f=next&&img('Face_'+BOSS[next.boss]),k=cam.k,key=[cv.width,cv.height,k.toFixed(4),cam.x.toFixed(1),cam.y.toFixed(1),s.deck.slice(0,3),next?.id,!!f,cardsPic.naturalWidth,s.run>1,CHAPTERS.map(c=>beat(s,c.boss)+''+!!(beat(s,c.boss)?img(BOSS[c.boss]):shade(BOSS[c.boss])))].join();
  if(key!==stillKey){stillKey=key;if(still.width!==cv.width||still.height!==cv.height){still.width=cv.width;still.height=cv.height}const old=g;g=stg;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,still.width,still.height);g.setTransform(k*D,0,0,k*D,cam.x*D,cam.y*D);
    walls(p,-cam.x/k,(W0-cam.x)/k,-cam.y/k,(H0-cam.y)/k);trophies(p,s);
    {const[x,y,z]=p.win;g.clearRect(x+22*z,y+20*z,464*z,328*z);pic('g_window',x,y,z)}
    {const[x,y,z]=p.board,w=344*z;for(const d of[.12,.88])chain(x+w*d,p.beam+50,x+w*d,y+8);pic('g_board',x,y,z)}
    pic('g_poster',...p.poster);if(f){g.save();g.translate(p.poster[0]+87,p.poster[1]+102);g.rotate(-.05);g.fillStyle='#8f2f2a';g.fillRect(-58,-51,116,102);g.drawImage(f,64,20,102,90,-58,-51,116,102);ink(5);g.strokeRect(-58,-51,116,102);g.restore()}
    fan(s,...p.fan);pic('g_tires',...p.tires);pic('g_ramp',-369,758);g=old}
  g.setTransform(1,0,0,1,0,0);g.drawImage(still,0,0);g.setTransform(k*D,0,0,k*D,cam.x*D,cam.y*D);
}
// За окном своя погода у каждой земли.
const hash=i=>{const v=Math.sin(i*127.1+3.7)*43758.5;return v-Math.floor(v)},dot=(x,y,r,c,a=1)=>{g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.globalAlpha=1};
function outside(ch,x,y,z){
  g.save();g.beginPath();g.rect(x+14*z,y+12*z,480*z,344*z);g.clip();g.translate(x+18*z,y+14*z);g.scale(z,z);const W=476,H=342,sway=Math.sin(T*.12)*9;g.drawImage(ART['g_view_'+ch]||ART.g_view_desert,-12+sway,-8,W+24,H+16);
  if(ch==='desert'){for(let i=0;i<9;i++){const q=(hash(i)+T*(.16+.1*hash(i+9)))%1;g.globalAlpha=.4*Math.sin(q*Math.PI);g.fillStyle='#ffdca0';g.fillRect(q*(W+80)-60,215+hash(i+5)*110,46+30*hash(i+2),3)}g.globalAlpha=1;const q=(T*.085+.55)%1.25,m=ART.tumbleweed;if(q<1){g.save();g.translate(q*(W+120)-60,292-Math.abs(Math.sin(q*26))*34);g.rotate(q*24);g.drawImage(m,-30,-30,60,60);g.restore()}}
  else if(ch==='winter')for(let i=0;i<34;i++){const q=(hash(i)+T*(.07+.07*hash(i+40)))%1;dot((hash(i+7)*W+Math.sin(T+i)*14+q*40)%W,q*H,2+3*hash(i+3),'#fff',.9)}
  else if(ch==='night'){for(let i=0;i<16;i++)dot(hash(i)*W,hash(i+20)*150,1.5+2*hash(i+8),'#fff6cf',.3+.7*Math.abs(Math.sin(T*(.8+hash(i+4))+i)));const q=(T%6.5)/.8;if(q<1){ink(4,`rgba(255,246,207,${1-q})`);g.beginPath();g.moveTo(90+q*260,20+q*90);g.lineTo(40+q*260,3+q*90);g.stroke()}}
  else if(ch==='jungle')for(let i=0;i<14;i++)dot(hash(i)*W+Math.sin(T*.7+i*2)*36,90+hash(i+6)*220+Math.cos(T*.9+i)*22,4,'#e6ff7a',Math.max(0,Math.sin(T*1.6+i*1.7)));
  else for(let i=0;i<24;i++){const q=(hash(i)+T*(.1+.12*hash(i+30)))%1;dot(hash(i+7)*W+Math.sin(T*2+i)*12,H-q*H,2+3*hash(i+3),i%3?'#ff9a3c':'#ffe07a',1-q)}
  {const q=((T+14)%24)/6;if(q<1){const m=ART.plane;g.drawImage(m,q*(W+200)-120,46+Math.sin(q*9)*8,96,52)}}g.restore();
}
function crane(p){
  const[a,b]=p.crane,w=T*.24,x=(a+b)/2-Math.cos(w)*(b-a)/2,y=p.beam+53,r=-Math.sin(w)*.05+Math.sin(T*1.9)*.035,l=58+14*Math.sin(T*.37);
  box(x-34,y-6,68,17,'#d9a22b');for(const d of[-20,20]){dot(x+d,y-4,9,'#1c0e12');dot(x+d,y-4,5,'#a9adba')}
  g.save();g.translate(x,y+10);g.rotate(r);chain(0,0,0,l);const m=ART.crate_repair,h=88,v=h*m.width/m.height;ink(4);g.beginPath();g.moveTo(0,l);g.lineTo(-v*.42,l+20);g.moveTo(0,l);g.lineTo(v*.42,l+20);g.stroke();dot(0,l,7,'#1c0e12');dot(0,l,3.5,'#d9a22b');g.drawImage(m,-v/2,l+14,v,h);g.restore();
}
function garland(p,lit){
  const[a,b]=p.bulbs,y=p.beam+48,n=Math.max(5,Math.round((b-a)/95)),at=t=>[a+(b-a)*t,y+Math.sin(t*Math.PI)*42+Math.sin(T*1.1+t*5)*2.5];g.beginPath();g.moveTo(...at(0));for(let t=.04;t<1.01;t+=.04)g.lineTo(...at(Math.min(1,t)));ink(5);g.stroke();for(const x of[a,b]){dot(x,y,7,'#1c0e12');dot(x,y,3.5,'#a9adba')}
  const C=['#ff6a5a','#ffd766','#6cc8ff','#8fe07a','#ffa06a'];for(let i=0;i<n;i++){const[x,v]=at((i+.5)/n),on=i<lit||lit>4,f=on?.75+.25*Math.sin(T*2.4+i*1.9):0;g.save();g.translate(x,v-2);g.rotate(Math.sin(T*1.7+i)*.09);if(on){dot(0,27,46,C[i%5],.13*f);dot(0,27,27,C[i%5],.25*f)}put('g_bulb',0,0,{py:0});if(on)dot(0,27,14,C[i%5],.8*f);g.restore()}
}
function scene(dt){
  T+=dt;hop=Math.max(0,hop-dt*2.4);aim+=(aimTo-aim)*Math.min(1,dt*5);const s=S(),W0=cv.clientWidth,H0=cv.clientHeight,D=Math.min(devicePixelRatio||1,2),W=Math.round(W0*D),H=Math.round(H0*D);if(!W)return;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;cam=null}
  const p=plan(W0,H0,innerWidth>innerHeight||innerWidth>=760?60:52),got=b=>beat(s,b),ch=CHAPTERS[(typeof byId!=='undefined'&&byId[s.at]?.ch)||0].id;
  // Открыт герой: камера отъезжает так, чтобы танк остался виден рядом с панелью.
  const to={k:p.k,x:W0/2,y:H0-p.F*p.k};if(tab==='hero'){const q=sheet.getBoundingClientRect(),r=$('#garage .roster').getBoundingClientRect(),c=cv.getBoundingClientRect(),side=q.left>c.left+40,w=side?q.left-c.left:W0,b=r.top-c.top,t=side?0:48;to.k=Math.min(p.k,w/720,(b-t)/(side?560:510));to.x=w*(side?.5:.62);to.y=b-836*to.k}
  if(!cam||!dt)cam=to;else for(const k in to)cam[k]=Math.abs(to[k]-cam[k])<(k==='k'?.0004:.2)?to[k]:cam[k]+(to[k]-cam[k])*Math.min(1,dt*9);
  const k=cam.k;g.setTransform(k*D,0,0,k*D,cam.x*D,cam.y*D);outside(ch,...p.win);backdrop(p,s,W0,H0,D);
  // Мастерская оживает по мере того, как возвращаются украденные вещи: с каждым боссом горит больше ламп.
  garland(p,2+CHAPTERS.filter(c=>got(c.boss)).length);crane(p);
  const[rx,ry]=p.radio;if(got('kettle')){put('g_radio',rx,ry+Math.abs(Math.sin(T*5))*-7,{py:1,r:Math.sin(T*5)*.03});for(let i=0;i<3;i++){const q=(T*.35+i/3)%1;put('g_note',rx-22+Math.sin(q*7+i)*40,ry-104-q*190,{a:1-q,r:Math.sin(q*6)*.3})}}
  for(let i=0;i<3;i++){const q=(T*.3+i/3)%1;g.globalAlpha=.42*(1-q)*Math.min(1,q*6);const z=26+q*66;g.drawImage(ART.puff,-318-q*66-z/2,704-q*76-z/2,z,z);g.globalAlpha=1}
  {const e=1-hop*.35;g.save();g.translate(0,768);g.scale(e,1);g.globalAlpha=.35;g.fillStyle='#1c0e12';g.beginPath();g.ellipse(0,0,290,15,0,0,7);g.fill();g.restore()}
  bigTank(tried||look(who),Deck.level(s,who),0,772,.98);
  if(got('frost')){g.save();g.translate(...p.lamp);g.rotate(Math.sin(T*1.1)*.05);put('g_light',0,120,{py:0,a:.5+.04*Math.sin(T*9)});put('g_lamp',0,0,{py:0});g.restore()}
  for(let i=0;i<16;i++){const q=(hash(i)+T*(.02+.02*hash(i+3)))%1;dot((hash(i+11)-.5)*p.w*.9+Math.sin(T*.5+i)*30,FLOOR+60-q*560,2+2*hash(i+5),'#ffe9b0',.5*Math.sin(q*Math.PI))}
  if(got('owl')){const[rx,y,z]=p.robot,x=rx+Math.sin(T*.5)*60,f=Math.cos(T*.5)<0;put('g_robot_wheel',x,y-32*z,{k:z,r:T*3*(f?-1:1)});put('g_robot',x,y-44*z+Math.sin(T*4)*3,{k:z,py:1,flip:f})}
  const c=chests(),[cx,cy]=p.chest,jig=T%5<.45;if(c>0)for(let i=0;i<8;i++){g.save();g.translate(cx,cy-120);g.rotate(T*.4+i*Math.PI/4);g.globalAlpha=.16;g.fillStyle='#ffd766';g.beginPath();g.moveTo(0,0);g.lineTo(-26,-190);g.lineTo(26,-190);g.fill();g.restore()}
  put('g_supply',cx,cy+(c>0?-Math.abs(Math.sin(T*4))*16:0),{py:1,r:c>0?Math.sin(T*12)*.03:jig?Math.sin(T*42)*.018:0});if(c>0)for(let i=0;i<5;i++){const q=(T*.6+i/5)%1,z=34*Math.sin(q*Math.PI);g.drawImage(ART.ui_star,cx-110+hash(i)*220-z/2,cy-110-q*130-z/2,z,z)}
  for(const p of stars){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=900*dt;const m=ART.ui_star;g.save();g.translate(p.x,p.y);g.rotate(p.t*6);g.globalAlpha=Math.max(0,1-p.t);g.drawImage(m,-24,-24,48,48);g.restore()}stars=stars.filter(p=>p.t<1);
  // Кнопки лежат поверх предметов.
  const spot=(n,x,y,w,h)=>{const e=spots[n],v=[x*k+cam.x,y*k+cam.y,w*k,h*k].map(Math.round),q=v+'';if(e.q!==q){e.q=q;e.style.cssText=`left:${v[0]}px;top:${v[1]}px;width:${v[2]}px;height:${v[3]}px`}},b=p.board[2]*U,w=p.win[2]*U,tw=trophyX(p,4)*2+p.shelf*1.5;
  spot('hero',-300,360,600,p.tag-360);spot('map',p.win[0],p.win[1],458*w,334*w);spot('parts',p.board[0],p.board[1],310*b,238*b);spot('tasks',p.poster[0],p.poster[1],176,218);spot('deck',p.fan[0]-92,p.fan[1]-60,184,146);spot('chest',cx-130,cy-225,260,225);spot('shelf',-tw/2,p.beam-p.shelf,p.shelf?tw:0,p.shelf);
  const say=$('#garage .bubble');if(!say.hidden){say.style.left=Math.max(8,Math.min(W0-say.offsetWidth-8,p.hero[0]*k+cam.x))+'px';say.style.top=Math.max(50,p.hero[1]*k+cam.y-say.offsetHeight)+'px'}
}
function loop(t){if(room.hidden){raf=0;return}raf=requestAnimationFrame(loop);const dt=Math.min(.05,(t-tLast)/1000||0);tLast=t;scene(calm?0:dt)}
const cheer=()=>{hop=1;for(let i=0;i<14;i++)stars.push({x:rnd(-200,200),y:560+rnd(-80,60),vx:rnd(-320,320),vy:rnd(-640,-260),t:0})};

// ---- Экраны ----
const tankPic=t=>`<span class="tk"><img src="cards/img/${t}_barrel.webp" alt=""><img src="cards/img/${t}_body.webp" alt=""></span>`;
const btn=(a,v,t,cls='',off)=>`<button class="btn ${cls}" data-a="${a}" data-v="${v}"${off?' disabled':''}>${t}</button>`;
const orb=id=>`<i class="orb" style="${face(id)}"></i>`;
// Круглый значок у умений, прямоугольник только у карт, чтобы их не путать.
const ORB={eye:'tracer',front:'shield',climb:'mound',wool:'fire',sail:'balloon',rage:'charge',dynamo:'fuel',hunter:'rail',ram:'push',again:'fuel',arrest:'net',stars:'meteor',broad:'volley',surge:'battery',
  cool:'freeze',keen:'tracer',hide:'shield',grudge:'charge',paws:'mine',spring:'leap',rope:'lasso',lamb:'flame',gale:'storm',soar:'balloon',berserk:'charge',gunners:'deckgun',turbo:'fuel',circuit:'trade',ember:'fire',bounty:'battery',mend:'repair',dealer:'dice',vault:'totem',smith:'anvil',stock:'battery',temper:'fire',scout:'scan',precise:'rail',tough:'repair',sly:'counter'};
const orbOf=k=>orb(ORB[k]&&CARDS[ORB[k]]?ORB[k]:'battery');
const count=(n,a,b,c)=>`${n} ${n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c}`;
const have=t=>tanks().includes(t);
// Карта игрока: уровень в уголке, зелёный уголок зовёт улучшить.
const mineTile=(s,c,cls='',o={})=>tile(c,{star:starOf(s,c),lv:Deck.cardLv(s,c),can:Deck.rung(s,c)?.ok,cls,...o});
const signs=()=>tanks().map(t=>TANKS[t].sign),canRaise=s=>[...owned(),...signs()].filter(c=>Deck.rung(s,c)?.ok).length;
// Во сколько раз деталь на этом уровне усиливает танк. Числа одни на весь гараж, в Deck.KINDS.
const up=(k,l)=>1+Deck.KINDS.find(q=>q[0]===k)[2]*l;
const upFor=(s,t)=>have(t)&&Deck.KINDS.some(([k])=>{const l=Deck.level(s,t)[k];return l<Deck.HERO.cap(Deck.hero(s,t).lv)&&s.coins>=Deck.COST.level(l)});
const PRIZE={coins:p=>[`<img src="art/ui_coin.webp" alt="">`,p.n],star:()=>[`<img src="art/ui_star.webp" alt="">`,'звезда'],row:()=>[`<img src="art/ui_plus.webp" alt="">`,'навык'],frame:()=>[`<img src="art/ui_missions.webp" alt="">`,'мастер']};

const SHEET={
  info(s,t){const q=TANKS[t],h=HEROES[t],lv=Deck.level(s,t),u=ULTS[h.ult],n=(v,m)=>Math.max(8,Math.round((v/m-.3)/.7*100)),
    num=(name,v,m,unit)=>`<div>${name}<b>${v.toLocaleString('ru',{maximumFractionDigits:1})}${unit}</b><u class="fill"><i style="width:${Math.min(100,n(v,m))}%"></i></u></div>`;
    return`<div class="nums">${num('Прочность',Math.round(q.hp*up('armor',lv.armor)),146,'')}${num('Запас хода',q.fuel*up('engine',lv.engine),16.9,' м')}${num('Прицел',q.sight*up('sight',lv.sight),41.6,' м')}</div>
    <div class="pros"><p class="y">Силён: ${q.good}</p><p class="n">Слаб: ${q.bad}</p></div>
    <h3 class="sec">Чем играет</h3>
    <div class="abil">${orbOf(q.trait)}<p><small>Работает всегда</small><b>${TRAITS[q.trait].name}</b>${TRAITS[q.trait].text}</p></div>
    <div class="abil">${orbOf(h.ult)}<p><small>Коронный приём. ${u.likes}</small><b>${u.name}</b>${u.text}</p></div>
    <div class="abil">${tile(q.sign)}<p><small>Своя карта, восьмая в колоде</small><b>${CARDS[q.sign].name}</b>${CARDS[q.sign].text}</p></div>${have(t)?`<h3 class="sec">Выбранные навыки<small>меняются на вкладке «Уровни»</small></h3><div class="has">${Deck.skills(s,STOPS,t).filter(Boolean).map(k=>`<span>${orbOf(k)}${SKILLS[k].name}</span>`).join('')}</div>`:''}`},
  path(s,t){const x=Deck.hero(s,t),on=Deck.skills(s,STOPS,t),got=Math.max(1,s.claim[t]||1),mine=have(t);
    return`<h3 class="sec">Награды за уровни<small>${x.need?`ещё ${x.need-x.have} опыта до ${x.lv+1} уровня`:'все уровни пройдены'}</small></h3>
    <div class="track">${Array.from({length:Deck.HERO.max-1},(_,i)=>{const l=i+2,[pic,txt]=PRIZE[Deck.prize(l,t).k](Deck.prize(l,t)),past=l<=got,take=mine&&!past&&l<=x.lv;return`<${take?'button data-a="claim1"':'div'} class="${past?'past':take?'take':l===x.lv+1?'now':''}"><span>${l} ур.</span>${pic}<span>${take?'Забрать':txt}</span></${take?'button':'div'}>`}).join('')}</div>
    <p class="lead">Опыт идёт за каждый бой этим героем: ${Deck.HERO.win} за победу, ещё по ${Deck.HERO.star} за новую звезду и ${Deck.HERO.boss} за босса.</p>
    ${mine?`<h3 class="sec">Навыки в бою<small>один свой и два общих</small></h3><div class="has slots">${[0,1,2].map(i=>on[i]?`<span>${orbOf(on[i])}${SKILLS[on[i]].name}</span>`:`<span class="none">с ${Deck.HERO.rows[i]} уровня</span>`).join('')}</div>`:''}
    ${Deck.rows(t).map((q,i)=>{const open=mine&&x.lv>=Deck.HERO.rows[i];return`<h3 class="sec">${i?`Общие навыки, ряд ${i}`:'Свой навык'}<small>${open?i?'не больше одного с ряда':'выберите один':x.lv<Deck.HERO.rows[i]?`с ${Deck.HERO.rows[i]} уровня`:''}</small></h3><div class="pick${open?'':' shut'}">${q.map(k=>`<button data-a="skill" data-v="${k}" class="${open&&on.includes(k)?'on':''}"${open?'':' disabled'}>${orbOf(k)}<b>${SKILLS[k].name}</b>${SKILLS[k].text}</button>`).join('')}</div>`}).join('')}`},
  parts(s,t){const lv=Deck.level(s,t),x=Deck.hero(s,t),cap=Deck.HERO.cap(x.lv),mine=have(t),q=TANKS[t],f=(v,d=1)=>v.toLocaleString('ru',{maximumFractionDigits:d});
    const val={armor:l=>f(q.hp*up('armor',l))+' прочности',gun:l=>'+'+f(100*(up('gun',l)-1))+'% к урону',engine:l=>f(q.fuel*up('engine',l))+' м хода',sight:l=>f(q.sight*up('sight',l))+' м прицела'};
    return`<p class="lead">Детали покупают за монеты. Сейчас их можно поднять до ${cap} уровня, каждые четыре уровня героя открывают следующий.</p>`+Deck.KINDS.map(([k,n])=>{const l=lv[k],full=l>=Deck.COST.levels,stop=l>=cap,p=Deck.COST.level(l);
    return`<div class="part"><img src="art/ui_${k}.webp" alt=""><div><b>${n} ${l}</b><br><span>${val[k](l)}${full?'':` <i>→ ${val[k](l+1).split(' ')[0]}</i>`}</span><div class="pips">${Array.from({length:Deck.COST.levels},(_,i)=>`<i class="${i<l?'f':i>=cap?'z':''}"></i>`).join('')}</div></div>${full?'<span>предел</span>':!mine?'':stop?`<span>с ${l*4} ур.<br>героя</span>`:btn('lv',k,money(p),'up',s.coins<p)}</div>`}).join('')},
  look(s,t){const w=s.wear[t]||'',cell=(k,n,txt)=>{const own=!k||s.skins.includes(k),p=Deck.COST.skin[k];return`<div data-try="${k||t}" class="${(tried||w||t)===(k||t)?'on':''}">${tankPic(k||t)}<span><b>${n}</b><br>${txt}</span>${w===k?'<span class="worn">Надет</span>':own?btn('skin',k,'Надеть','',!have(t)):btn('skinbuy',k,money(p),'up',s.coins<p)}</div>`};
    return`<p class="lead">Облик меняет только вид. Нажмите, чтобы примерить, у каждого героя он свой.</p><div class="looks">${cell('','Свой вид',TANKS[t].name)}${Object.entries(SKINS).map(([k,[n,x]])=>cell(k,n,x)).join('')}</div>`}
};
const plate=(s,t)=>{const x=Deck.hero(s,t),q=TANKS[t];return`<b>${x.lv}</b><span><strong>${HEROES[t].name}</strong><small>танк ${q.name}, ${q.who}</small><u class="fill"><i style="width:${x.need?x.have/x.need*100:100}%"></i></u></span>`};
function hero(s){
  const t=who,mine=have(t),p=Deck.COST.tank[t];
$('#garage .hero .plate').innerHTML=plate(s,t);
  $('#garage .roster').innerHTML=PLAYABLE.map(k=>{const m=have(k),n=m?Deck.unclaimed(s,k):0;return`<button data-tank="${k}" class="${k===t?'on ':''}${k===s.tank?'cur ':''}${m?'':'no'}" aria-label="${HEROES[k].name}"><img src="art/Face_${k}.webp" alt=""><span>${m?`${Deck.hero(s,k).lv} ур.`:`<img src="art/ui_lock.webp" alt="закрыт">`}</span>${n?`<i class="dot">${n}</i>`:''}</button>`}).join('');
  const dot={path:mine&&Deck.unclaimed(s,t)>0,parts:upFor(s,t)};
  $('#garage .sub').innerHTML=[['info','О герое'],['path','Уровни'],['parts','Детали'],['look','Облик']].map(([k,n])=>`<button data-sub="${k}" class="${k===sub?'on':''}">${n}${dot[k]?'<i class="dot"></i>':''}</button>`).join('')+'<button class="hide" data-a="hide" aria-label="Спрятать">×</button>';
  body.innerHTML=SHEET[sub](s,t);
  $('#garage .deal').innerHTML=mine?'':`<p>Можно получить бесплатно за победу: ${names(k=>Deck.TANK_OF[k.id]===t).join(' или ')}.</p>${btn('tank',t,money(p),'up',s.coins<p)}`;
}
const starOf=(s,c)=>s.up.includes(c+'+')?'+':s.up.includes(c);
function deck(s){
  const own=owned(),sign=TANKS[s.tank].sign,all=[...s.deck,sign],avg=s.deck.length?s.deck.reduce((a,c)=>a+CARDS[c].cost,0)/s.deck.length:0,wide=innerWidth>innerHeight||innerWidth>=760,
    list=IDS.filter(c=>filter==='all'||CARDS[c].group===filter),got=list.filter(c=>own.includes(c)).sort((a,b)=>s.deck.includes(b)-s.deck.includes(a)||CARDS[a].cost-CARDS[b].cost),not=list.filter(c=>!own.includes(c)),
    t=c=>own.includes(c)?mineTile(s,c,`${s.deck.includes(c)?'in':''}${news.has(c)?' new':''}`):tile(c,{cls:'no'}),hand=s.deck.slice(0,4),rest=[...s.deck.slice(4),sign];
  const v=$('#garage .deckv');v.classList.toggle('swap',!!swap);
  v.innerHTML=`<div><h3 class="sec">${swap?`Какую карту заменить на «${CARDS[swap].name}»?`:'Ваша колода'}<small>${swap?'':`${s.deck.length} из 7 и карта героя`}</small></h3>
    <div class="eight">${s.deck.map(c=>mineTile(s,c)).join('')}${'<span class="tile none">+</span>'.repeat(7-s.deck.length)}${mineTile(s,sign,'own')}</div>
    ${swap?btn('noswap','','Отмена','quiet'):`<div class="facts"><span>Средняя цена <b>${avg.toLocaleString('ru',{maximumFractionDigits:1})}</b></span>${Object.entries(GROUPS).map(([k,n])=>`<span><i style="--k:${KIND[k]}"></i>${n} <b>${s.deck.filter(c=>CARDS[c].group===k).length}</b></span>`).join('')}</div>
    <details class="how"${wide||s.wins<2?' open':''}><summary>Как карты приходят в бою</summary><div class="belt"><span class="t">в руке</span><span></span><span class="t">ждут в очереди</span>${hand.map(c=>tile(c,{tag:'span'})).join('')}<s>◂</s>${rest.map(c=>tile(c,{tag:'span',cls:'q'})).join('')}</div>
    <p><b>Очередь.</b> В руке всегда четыре карты. Сыграли одну, и на её место встаёт первая из очереди, а сыгранная уходит в конец. Порядок в начале боя случайный.</p><p><b>Отложить.</b> Не нравится карта? Раз в ход её можно бесплатно отправить в конец очереди и взять следующую.</p><p><b>Заряды.</b> Каждый ход приходит 3 заряда, копится не больше 7. Цена карты стоит в жёлтом уголке: если зарядов меньше, карту пока не сыграть.</p></details>`}</div>
    <div><h3 class="sec">Все карты<small>собрано ${IDS.filter(c=>own.includes(c)).length} из ${IDS.length}</small></h3><div class="chips">${[['all','Все'],...Object.entries(GROUPS)].map(([k,n])=>`<button data-filter="${k}" class="${k===filter?'on':''}">${n}</button>`).join('')}</div>
    <div class="cards">${got.map(t).join('')}</div>${not.length?`<h3 class="sec">Ещё не найдены<small>нажмите, чтобы узнать, где искать</small></h3><div class="cards">${not.map(t).join('')}</div>`:''}</div>`;
}
function tasks(s){
  const w=Deck.PAY.winsPerChest,c=chests(),all=s.tasks.every(t=>t.got);
  $('#garage .tasksv').innerHTML=`<div class="two"><div><h3 class="sec">Задания на сегодня<small>завтра придут новые</small></h3>${s.tasks.map((t,i)=>{const q=Deck.TASKS[t.i],ok=t.done>=q.n;return`<div class="job${ok&&!t.got?' ok':''}"><img src="art/ui_missions.webp" alt=""><div><b>${q.text}</b><u class="fill ok"><i style="width:${t.done/q.n*100}%"></i></u></div>${t.got?'<em>Готово</em>':ok?btn('claim',i,money('+'+q.pay),'up'):`<em>${Math.floor(t.done)} из ${q.n}</em>`}</div>`}).join('')}
    <div class="job${all&&!s.allGot?' ok':''}"><img src="art/ui_star.webp" alt=""><div><b>Все три задания</b><span>Звезда: ${Deck.STAR} копии любой карты</span></div>${s.allGot?'<em>Готово</em>':all?btn('allgot','','Забрать','up'):`<em>${s.tasks.filter(t=>t.got).length} из 3</em>`}</div></div>
    <div><h3 class="sec">Сундук за победы</h3><div class="job${c>0?' ok':''}"><img src="art/g_supply.webp" alt=""><div><b>${c>0?'Можно открывать':`Каждые ${w} победы`}</b><span>${Deck.PAY.chest} монет и ${Deck.PAY.chestCards} копии карты на выбор</span><u class="fill ok"><i style="width:${c>0?100:s.wins%w/w*100}%"></i></u></div>${c>0?btn('chest','','Открыть','up'):`<em>${s.wins%w} из ${w}</em>`}</div>
    <h3 class="sec">Украдено из гаража<small>вещи возвращают победы над боссами</small></h3><div class="back">${CHAPTERS.map(q=>{const on=s.run>1||s.done[q.boss];return`<div class="${on?'':'no'}"><img src="art/${q.prize}.webp" alt=""><b>${q.prizeName}</b>${on?'на месте':q.name}</div>`}).join('')}</div>
    <h3 class="sec">Финалы похода<small>открыто ${s.ends.length} из 3</small></h3><div class="back">${Object.entries(Deck.ENDS).map(([k,e])=>{const on=s.ends.includes(k);return`<div class="${on?'':'no'}"><img src="art/${on?{friends:'Face_Ranger',band:'Face_Bastion',king:'Face_BossKettle'}[k]:'ui_lock'}.webp" alt=""><b>${on?e.name:'Не открыт'}</b>${on?'':'зависит от выбора дорог'}</div>`}).join('')}</div></div></div>`;
}
function render(){
  const s=S(),n=ready(),c=Math.max(0,chests());if(sub!=='look')tried='';
  const dot={hero:PLAYABLE.reduce((a,t)=>a+(have(t)?Deck.unclaimed(s,t):0),0)||(upFor(s,s.tank)?'':0),deck:news.size+canRaise(s),tasks:n+c};
  $('#garage .tabs').innerHTML=[['hero','Герой'],['deck','Колода'],['tasks','Задания']].map(([k,t])=>`<button data-tab="${k}" class="${k===tab?'on':''}">${t}${dot[k]!==0?`<i class="dot">${dot[k]}</i>`:''}</button>`).join('');
  $('#garage .purse').innerHTML=`<span title="Звезда даёт копии любой карты"><img src="art/ui_star.webp" alt="звёзд">${s.tokens}</span><span><img src="art/ui_coin.webp" alt="монет">${s.coins}</span>`;
  room.classList.toggle('open',!!tab);$('#garage .hero').hidden=tab!=='hero';$('#garage .deckv').hidden=tab!=='deck';$('#garage .tasksv').hidden=tab!=='tasks';$('#garage .veil').hidden=tab!=='deck'&&tab!=='tasks';
  // Подписи у предметов: что откроется и что там ждёт.
  const w=Deck.PAY.winsPerChest,note=(n,t,d,ok)=>{spots[n].innerHTML=`<span class="${ok?'ok':''}">${t}${d?`<i class="dot">${d===true?'':d}</i>`:''}</span>`};
  spots.hero.innerHTML=`<span class="plate">${plate(s,who)}${dot.hero?`<i class="dot">${dot.hero}</i>`:''}</span>`;note('parts','Детали',upFor(s,who));note('tasks','Задания',n);note('deck','Колода',dot.deck);note('chest',c>0?'Открыть!':`Сундук: ${s.wins%w} из ${w}`,0,c>0);
  if(tab)({hero,deck,tasks})[tab](s);info();
}
// Окно карты: что делает, как усилена, что с ней можно сделать.
function info(){
  const box=$('#garage .modal'),c=pickCard&&CARDS[pickCard];box.hidden=!c;if(!c)return;const s=S(),id=pickCard,sign=c.group==='sign',mine=sign?signs().includes(id):owned().includes(id),inn=sign?TANKS[s.tank].sign===id:s.deck.includes(id),up=s.up.find(k=>bare(k)===id);
  const lv=Deck.cardLv(s,id),q=Deck.rung(s,id),k=Deck.known(s,id),hab=s.hab[id]||[],max=Deck.maxStars(s,STOPS),L=CardData.LADDER,at=f=>L.findIndex(f)+1;
  const opens=q&&(q.star?`Первая ветка: ${c.star}`:q.alt?`Вторая ветка: ${c.alt}`:q.two?'Карта носит две повадки сразу.':`${q.habits.length>1?'Повадки на выбор':'Повадка'}: ${q.habits.map(x=>`«${CardData.HABITS[x].name}»`).join(' или ')}.`);
  const need=(n,of,t)=>`<div><span>${t}<b>${Math.min(n,of)} из ${of}</b></span><u class="fill ok"><i style="width:${Math.min(100,n/of*100)}%"></i></u></div>`;
  const grow=!mine?'':`<div class="rungs">${L.map((_,i)=>`<i class="${i<lv?'f':''}">${i+1}</i>`).join('')}</div>${q?`<div class="grow"><p><b>${q.lv} уровень откроет</b>${opens}</p>${need(q.cp,q.cards,'Копии карты')}${q.deeds?need(q.dd,q.deeds,`Дело карты. ${CardData.DEED[CardData.DEEDS[id]]}`):''}<div class="row">${s.tokens&&q.cp<q.cards?`<button data-a="token">+${Deck.STAR} копии за звезду</button>`:''}<button class="btn up" data-a="raise"${q.ok?'':' disabled'}>${q.full||q.cp>=q.cards&&!q.deeds?'Улучшить':'Улучшение'} ${money(q.coins)}</button></div></div>`:'<p class="note">Карта достигла последнего уровня.</p>'}`;
  const branch=(v,t,open,l)=>{const on=up===id+v;return mine&&open&&inn?`<button data-a="${on?'unstar':'star'}" data-v="${v}" class="${on?'on':''}"${!up&&s.up.length>=max?' disabled':''}><b>★ ${on?'Включено':v?'Вторая ветка':'Первая ветка'}</b>${t}</button>`:`<div class="${open&&mine?'':'dimmed'}"><b>★ ${v?'Вторая ветка':'Первая ветка'}${open&&mine?'':`, с ${l} уровня`}</b>${t}</div>`};
  const why=!mine?sign?'Эта карта приходит вместе с героем.':`<b>Где найти:</b> ${names(x=>Deck.LOOT[x.id].includes(id)).join(', ')||'на выбор после побед и у торговцев на дороге'}.`:!inn&&k.star?'Ветка и повадка работают, когда карта лежит в колоде.':k.star&&!up&&s.up.length>=max?`<b>В бою усилено не больше ${max} карт.</b> Сейчас это ${s.up.map(x=>`«${CARDS[bare(x)].name}»`).join(' и ')}.`:'';
  box.innerHTML=`<div style="--k:${KIND[c.group]}"><button class="x" data-a="noinfo" aria-label="Закрыть">×</button><div class="big">${mine?mineTile(s,id,'',{tag:'div'}):tile(id,{tag:'div',cls:'no'})}<div><h2>${c.name}</h2><span class="kind">${sign?'Карта героя':GROUPS[c.group]}, ${count(c.cost,'заряд','заряда','зарядов')}</span><p>${c.text}</p></div></div>${grow}
  <div class="star">${branch('',c.star,k.star,at(x=>x.star))}${branch('+',c.alt,k.alt,at(x=>x.alt))}</div>
  <h3 class="sec">Повадки<small>${mine&&k.slots>1?'можно две сразу':mine&&k.slots?'можно одну':''}</small></h3><div class="habits">${Object.entries(CardData.HABITS).map(([x,y])=>{const open=mine&&k.habits.includes(x);return`<button data-a="habit" data-v="${x}" class="${hab.includes(x)?'on':''}"${open?'':' disabled'}><b>${y.name}${open?'':`, с ${at(r=>r.habits?.includes(x))} уровня`}</b>${y.text}</button>`}).join('')}</div>
  ${why?`<p class="note">${why}</p>`:''}${sign||!mine?'':`<div class="row foot">${inn?'<button data-a="out">Убрать из колоды</button>':`<button class="go" data-a="in">${s.deck.length>=7?'Заменить карту':'В колоду'}</button>`}</div>`}</div>`;
}
function openRoom(then,where){tidy();Deck.fillTasks(S());who=S().tank;pickCard=swap=null;tried='';tab=where==='cards'?'deck':where||'';cam=null;room.hidden=false;body.scrollTop=0;after=then||null;render();badge();talk();tLast=performance.now();if(!raf)raf=requestAnimationFrame(loop);scene(0)}
function shutRoom(){if(S().deck.length<7){tab='deck';render();tell(`Добавьте в колоду ещё ${count(7-S().deck.length,'карту','карты','карт')}.`);return}room.hidden=true;news.clear();badge();store();const f=after;after=null;f&&f()}
let tt=0;const tell=t=>{const e=$('#garage .tell');e.innerHTML=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2600)};
let bt=0;const talk=()=>{const e=$('#garage .bubble');e.textContent=HEROES[who].say.start;e.hidden=false;clearTimeout(bt);bt=setTimeout(()=>e.hidden=true,2600)};
// Сундук: копии одной из трёх карт на выбор, одна всегда из колоды.
function openChest(){
  if(chests()<1)return;const s=S(),pool=[...owned(),TANKS[s.tank].sign].sort(()=>Math.random()-.5),d=s.deck[Math.random()*s.deck.length|0],three=[d,...pool.filter(c=>c!==d)].slice(0,3);let sel=null;
  const draw=still=>{gift.innerHTML=`<div class="in${still?' calm':''}"><div class="who"><img src="art/g_supply_open.webp" alt=""><h2>Сундук за победы</h2></div><p>Внутри ${money(Deck.PAY.chest)} и ${Deck.PAY.chestCards} копии одной карты. Выберите, какой.</p><div class="three">${three.map(c=>tile(c,{plus:Deck.PAY.chestCards,cls:c===sel?'on':''})).join('')}</div><div class="txt">${sel?`<p>${copyLine(s,sel)}</p>`:''}</div><div class="row"><button class="go" data-a="ok"${sel?'':' disabled'}>Забрать</button></div></div>`;gift.hidden=false};
  gift.onclick=e=>{const c=e.target.closest('[data-card]');if(c){sel=c.dataset.card;return draw(true)}if(e.target.closest('[data-a=ok]')&&sel){s.opened++;s.coins+=Deck.PAY.chest;Deck.addCopies(s,sel,Deck.PAY.chestCards);gift.hidden=true;gift.onclick=null;store();render();badge()}};draw();
}
const copyLine=(s,c)=>{const q=Deck.rung(s,c);return`<b>${CARDS[c].name}, ${Deck.cardLv(s,c)} уровень.</b> ${CARDS[c].text} ${q?`Копий ${q.cp} из ${q.cards} до следующего уровня.`:'Уровень последний.'}`};
const DO={
  shut:shutRoom,noinfo(){pickCard=null},hide(){tab='';pickCard=swap=null},chest:openChest,go(s,v){tab=v},noswap(){swap=null},
  tank(s,v){const n=Deck.COST.tank[v];if(s.coins<n)return;s.coins-=n;s.bought.push(v);s.tank=who=v;s.seen.push(v);cheer();tell(`${HEROES[v].name} и танк ${TANKS[v].name} теперь с вами!`)},
  lv(s,v){const l=Deck.level(s,who),n=Deck.COST.level(l[v]);if(!have(who)||s.coins<n||l[v]>=Deck.HERO.cap(Deck.hero(s,who).lv))return;s.coins-=n;l[v]++;s.lv[who]=l;cheer()},
  claim1(s){const p=Deck.claim(s,who);if(!p)return;cheer();tell(`${p.l} уровень: ${p.k==='coins'?`+${p.n} монет`:p.k==='star'?'звезда, это копии любой карты':p.k==='row'?'открыт новый навык, выберите его ниже':'звание мастера'}!`)},
  skin(s,v){s.wear[who]=v;tried='';hop=.7},skinbuy(s,v){const n=Deck.COST.skin[v];if(s.coins<n)return;s.coins-=n;s.skins.push(v);if(have(who))s.wear[who]=v;tried='';cheer()},
  claim(s,v){const t=s.tasks[v];if(!t||t.got||t.done<Deck.TASKS[t.i].n)return;s.coins+=Deck.TASKS[t.i].pay;t.got=1},allgot(s){if(s.allGot||!s.tasks.every(t=>t.got))return;s.allGot=1;s.tokens++;tell(`Звезда ваша. Она даёт ${Deck.STAR} копии любой карты.`)},
  in(s){if(s.deck.includes(pickCard))return;if(s.deck.length<7)s.deck.push(pickCard);else swap=pickCard;pickCard=null;if(swap)$('#garage .deckv').scrollTop=0},out(s){s.deck=s.deck.filter(k=>k!==pickCard);s.up=s.up.filter(k=>bare(k)!==pickCard);pickCard=null},
  skill(s,v){if(have(who))Deck.pick(s,STOPS,who,v)},
  star(s,v){s.up=s.up.filter(k=>bare(k)!==pickCard);if(s.up.length<Deck.maxStars(s,STOPS))s.up.push(pickCard+(v||''))},unstar(s){s.up=s.up.filter(k=>bare(k)!==pickCard)},token(s){if(!s.tokens)return;s.tokens--;Deck.addCopies(s,pickCard,Deck.STAR)},
  raise(s){if(!Deck.raise(s,pickCard))return;const q=CardData.LADDER[Deck.cardLv(s,pickCard)-1];if(q.star&&s.up.length<Deck.maxStars(s,STOPS)&&(s.deck.includes(pickCard)||CARDS[pickCard].group==='sign'))s.up.push(pickCard);tell(`${CARDS[pickCard].name}: ${Deck.cardLv(s,pickCard)} уровень!`)},
  habit(s,v){const k=Deck.known(s,pickCard);if(!k.habits.includes(v))return;let q=s.hab[pickCard]||[];q=q.includes(v)?q.filter(x=>x!==v):[...q,v].slice(-k.slots);if(q.length)s.hab[pickCard]=q;else delete s.hab[pickCard]}
};
const scrolls=()=>['.body','.deckv','.tasksv','.track','.deckv>div:last-child','.deckv>div:first-child','.chips'].map(q=>[q,$('#garage '+q)?.scrollTop,$('#garage '+q)?.scrollLeft]);
room.addEventListener('click',e=>{
  const q=k=>e.target.closest(`[data-${k}]`),a=q('a'),s=S();let keep=scrolls();
  if(a){DO[a.dataset.a]?.(s,a.dataset.v);if(room.hidden)return}
  else if(e.target.classList.contains('modal'))pickCard=null;
  else if(q('spot')){const k=q('spot').dataset.spot;hop=k==='hero'?.6:hop;if(k==='map')return shutRoom();if(k==='shelf'){const n=CHAPTERS.filter(c=>beat(s,c.boss)).length,q=CHAPTERS.find(c=>!beat(s,c.boss));return tell(`Трофеи боссов: ${n} из ${CHAPTERS.length}.${q?` Следующий ждёт в главе «${q.name}».`:' Полка собрана!'}`)}if(k==='chest'){if(chests()>0)return openChest();tab='tasks'}else{tab=k==='deck'||k==='tasks'?k:'hero';sub=k==='parts'?'parts':'info'}keep=[]}
  else if(q('tab')){const k=q('tab').dataset.tab;tab=k===tab?'':k;pickCard=swap=null;keep=[]}
  else if(q('sub')){sub=q('sub').dataset.sub;tried='';keep=keep.slice(1,3);body.scrollTop=0}
  else if(q('filter'))filter=q('filter').dataset.filter;
  else if(q('card')){const c=q('card').dataset.card;if(q('card').closest('.modal'))return;news.delete(c);if(swap){const i=s.deck.indexOf(c);if(i<0||!q('card').closest('.eight'))return;s.up=s.up.filter(k=>bare(k)!==c);s.deck[i]=swap;tell(`«${CARDS[swap].name}» в колоде вместо «${CARDS[c].name}».`);swap=null}else pickCard=c}
  else if(q('tank')){const t=q('tank').dataset.tank;if(t!==who){who=t;tried='';hop=.7;if(have(t))s.tank=t;talk()}}
  else if(q('try')){const k=q('try').dataset.try;if(k!==tried)hop=.5;tried=k}
  else if((e.target===cv||e.target.classList.contains('veil')||e.target.classList.contains('hero'))&&tab){tab='';pickCard=swap=null}
  else return;
  tidy();store();render();for(const[k,y,x]of keep){const n=$('#garage '+k);if(n){n.scrollTop=y||0;n.scrollLeft=x||0}}const now=$('.track .take,.track .now');if(q('sub')&&now)now.parentNode.scrollLeft=now.offsetLeft-90;badge();
});
room.addEventListener('pointermove',e=>{aimTo=Math.max(-1,Math.min(1,(innerHeight*.62-e.clientY)/innerHeight*2.2))},{passive:true});room.addEventListener('pointerdown',e=>{aimTo=Math.max(-1,Math.min(1,(innerHeight*.62-e.clientY)/innerHeight*2.2))},{passive:true});
addEventListener('keydown',e=>{if(e.key!=='Escape'||room.hidden||!gift.hidden)return;if(pickCard)pickCard=null;else if(tab){tab='';swap=null}else return;render()});
const badge=()=>{const s=S(),n=s?STOPS.filter(pending).length+news.size+canRaise(s)+ready()+Math.max(0,chests())+tanks().reduce((a,t)=>a+Deck.unclaimed(s,t),0):0,b=$('#mine b');b.hidden=!n;b.textContent=n;const c=$('#mine span');if(c&&s)c.innerHTML=money(s.coins)};

// ---- Монеты и задания за бой ----
// r: итог боя, o: {first первая победа здесь, risk, was сколько звёзд было}
function settle(s,r,o={}){
  const v=S(),n=r.win?r.stars.filter(Boolean).length:0,fresh=Math.max(0,n-(o.was||0));let k=Deck.pay(o.first,fresh,s,r.win);
  if(r.win){v.wins++;if(o.risk)k+=Deck.PAY.risk;if(o.first&&s.vs&&!s.bond)k+=Deck.PAY.trophy}if(o.first&&v.run>1)k+=s.boss?Deck.PAY.rerunBoss:Deck.PAY.rerun;v.coins+=k;
  for(const c in r.got?.deeds||{})if(owned().includes(c)||signs().includes(c))v.dd[c]=(v.dd[c]||0)+r.got.deeds[c];
  const t=v.tank,l=Deck.hero(v,t).lv,x=Deck.gainXp(r.win,fresh,s.boss);v.xp[t]=(v.xp[t]||0)+x;gained={t,x,up:Deck.hero(v,t).lv>l};
  Deck.count(v,{win:r.win?1:0,star:fresh,clean:r.win&&r.half?1:0,...(r.got||{})});store();badge();return k}

// ---- Окно с вопросом: события дороги, клады, финал ----
function ask({title,face:f,text,list,cards,because,html}){return new Promise(ok=>{
  gift.innerHTML=`<div class="in">${f?`<div class="who"><img src="art/${f}.webp" alt=""><h2>${title}</h2></div>`:`<h2>${title}</h2>`}${because?`<p class="because"><b>Почему так.</b> ${because}</p>`:''}<p>${text}</p>${html||''}${cards?`<div class="three">${cards.map(c=>tile(c,{tag:'span'})).join('')}</div><p><b>${CARDS[cards[0]].name}.</b> ${CARDS[cards[0]].text}</p>`:''}<div class="col">${list.map(([t,,no,hint],i)=>`<button class="${i?'':'go'}" data-i="${i}"${no?' disabled':''}>${t}${hint?`<small>${hint}</small>`:''}</button>`).join('')}</div></div>`;gift.hidden=false;
  gift.onclick=e=>{const b=e.target.closest('[data-i]');if(!b||b.disabled)return;gift.hidden=true;gift.onclick=null;const f=list[b.dataset.i][1];ok(f&&f());store();badge()}})}

// ---- Карта за победу ----
function gain(coins){const q=gained,x=q&&Deck.hero(S(),q.t);return`<div class="gain"><div>${money('+'+coins)}</div>${q?`<div><img class="f" src="art/Face_${q.t}.webp" alt=""><span><b>${HEROES[q.t].name}: ${q.up?`новый уровень, ${x.lv}!`:`${x.lv} уровень`}</b><br>+${q.x} опыта<u class="fill"><i style="width:${x.need?x.have/x.need*100:100}%"></i></u></span></div>`:''}</div>`}
function reward(s,then,coins=0){
  const list=pending(s)?Deck.offer(S(),s.id):[],tank=Deck.TANK_OF[s.id],nt=tank&&Deck.earned(S(),s)&&!S().seen.includes(tank);
  if(!list.length&&!nt&&!coins){then&&then();return}
  const own=owned(),three=(S().stars[s.id]||0)>=3,done=()=>{gift.hidden=true;gift.onclick=null;tidy();store();badge();then&&then()};
  if(nt){S().seen.push(tank);store()}
  let sel=list.length===1?list[0]:null;
  const draw=still=>{gift.innerHTML=`<div class="in${still?' calm':''}">${coins?gain(coins):''}${nt?`<h2>Новый герой: ${HEROES[tank].name}</h2><div class="won">${tankPic(tank)}<p><b>${TRAITS[TANKS[tank].trait].name}.</b> ${TRAITS[TANKS[tank].trait].text}</p></div>`:''}
    ${s.elite?'<p class="because"><b>Плюс звезда</b> за опасного соперника. Она даёт три копии любой карты.</p>':''}${list.length?`<h2>${list.length===1?own.includes(list[0])?'Копии карты босса':'Карта босса':list.every(c=>own.includes(c))?'Какой карте копии?':'Выберите карту'}</h2><div class="three${list.length>3?' four':''}">${list.map(c=>tile(c,{plus:own.includes(c)?Deck.copies(s.id):0,cls:c===sel?'on':''})).join('')}</div>
    <div class="txt">${sel?`<p>${own.includes(sel)?copyLine(S(),sel):`<b>Новая карта: ${CARDS[sel].name}.</b> ${CARDS[sel].text}`}</p><p class="lead">${three?`За три звезды ещё ${Deck.STAR} копии этой карты.`:s.play?`Возьмёте в этом бою все три звезды, и придут ещё ${Deck.STAR} копии.`:''}</p>`:'<p>Нажмите на карту, чтобы прочитать. Взять можно одну.</p>'}</div>`:''}
    <div class="row"><button class="go" data-a="ok"${list.length&&!sel?' disabled':''}>${list.length?'Беру':'Отлично'}</button></div></div>`;gift.hidden=false};
  gift.onclick=e=>{const c=e.target.closest('[data-card]');if(c){sel=c.dataset.card;return draw(true)}if(e.target.closest('[data-a=ok]')&&(sel||!list.length)){if(sel){S().loot[s.id]=sel;if(own.includes(sel))Deck.addCopies(S(),sel,Deck.copies(s.id));else news.add(sel)}done()}};
  draw();
}

// ---- Бой на картах ----
let engine=null;const turn=$('#duel .turn');
function load(){return engine||=['core','game'].reduce((p,n)=>p.then(()=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=`cards/${n}.js`;e.onload=ok;e.onerror=no;document.body.append(e)})),Promise.resolve()).catch(e=>{engine=null;throw e})}
function size(){const w=innerWidth,h=innerHeight,t=matchMedia('(pointer:coarse)').matches&&h>w*1.1,b=$('#duel .turn');b.style.width=(t?h:w)+'px';b.style.height=(t?w:h)+'px';b.style.transform=t?`translateX(${w}px) rotate(90deg)`:'none'}
addEventListener('resize',size);
const row=ids=>`<div class="mini">${ids.map(c=>tile(c,{tag:'span'})).join('')}</div>`;
// id: остановка или {q соперник, title}. way: {risk, allies}
function openDuel(id,cb,way={}){
  const own=typeof id==='object',q=own?id.q:Deck.FIGHTS[id],rk=way.risk?Deck.RISK[way.risk]:null;fightNow={id:own?'':id,q,cb,way,result:null,got:{dmg:0,sharp:0,field:0,trap:0,deeds:{}},title:own?id.title:byId[id].name,out:own};tidy();duel.hidden=false;size();
  const s=S(),t=s.tank,foe=q.spec.name,ch=way.ch??byId[id]?.ch??0,z=Deck.tune(own?'':id,ch,way.kind),aid=way.aids||[],fix=Deck.fixCost(s,ch),lent=q.lend,tw=!own&&Deck.TWIST[id],lw=Deck.law(s.run);turn.style.background=`#1a0e12 url(cards/img/cover_${q.arena}.webp) center/cover`;
  panel.innerHTML=`<div class="vs"><div><img src="art/Face_${look()}.webp" alt=""><span>${HEROES[t].name}<small>${Deck.hero(s,t).lv} уровень, сила ${Deck.might(s)}</small></span></div><i>VS</i><div><img src="art/Face_${q.look}.webp" alt=""><span>${foe}<small>${fightNow.title===foe?'':fightNow.title+', '}сила ${q.rule==='mirror'?Deck.might(s):Deck.foeMight(q,z)}</small></span></div></div>
  <div class="two2"><div>${s.hurt>.01?`<p class="hullrow${s.hurt>.4?' low':''}">Прочность танка <b>${Math.round(100-s.hurt*100)}%</b></p>`:''}${aid.length?`<ul class="aids">${aid.map(a=>`<li class="${['strong','copter'].includes(a.k)?'bad':''}"><b>${a.who}</b> ${a.what}.</li>`).join('')}</ul>`:''}${!own&&Deck.ease(s,id)?`<p class="because"><b>Соперник устал.</b> После поражений он слабее на ${Math.round(Deck.ease(s,id)*100)}%.</p>`:''}<h3>${q.ruleName}</h3><p>${q.ruleText}</p>${q.trickName?`<h3>Повадка: ${q.trickName}</h3><p>${q.trickText}</p>`:''}${tw?`<h3>Перелом: ${tw[0]}</h3><p>Когда у соперника останется половина прочности. ${tw[1]}</p>`:''}${lw?`<h3>Закон похода: ${lw[1]}</h3><p>${lw[2]}</p>`:''}${rk?`<h3 style="color:#ffb0a3">Риск: ${rk[0]}</h3><p>${rk[1]}</p>`:''}</div><div>${q.hide||q.rule==='mirror'?'':`<h3>Чем играет соперник</h3>${row(q.deck.slice(0,4))}`}<h3 style="margin-top:9px">${lent?'Вам сдали':'Ваша колода'}</h3><div class="mini eightup">${[...(lent||s.deck),TANKS[t].sign].map(c=>tile(c,{tag:'span',star:lent?'':starOf(s,c)})).join('')}</div><h3 style="margin-top:9px">Место: ${q.place?q.place[0]:CardData.ARENAS[q.arena].name}</h3><p>${q.place?q.place[1]:CardData.ARENAS[q.arena].text}</p></div></div>
  <div class="row">${own?'':'<button data-a="quit">На карту</button>'}${lent?'':'<button data-a="deck">Сменить колоду</button>'}${fix&&s.coins>=fix?`<button data-a="fix">Починить за ${fix}</button>`:''}<button class="go" data-a="fight">В бой</button></div>`;panel.hidden=false;load().catch(()=>{});
}
function fight(){
  const f=fightNow,q=f.q,s=S(),b=$('#duel [data-a=fight]'),foe=o=>({say:o.say,ults:o.ults,look:o.look,name:o.spec.name,spec:o.spec,deck:o.deck,stars:Deck.foeStars(o,s.run)});if(b){b.disabled=true;b.textContent='Загружаю'}
  Promise.all([load(),...[q,...(q.more||[])].filter(o=>Foes.has(o.look)).map(o=>Foes.ready(o.look))]).then(()=>{if(!fightNow)return;panel.hidden=true;turn.style.background='';const ch=f.way.ch??byId[f.id]?.ch??0,z=Deck.tune(f.id,ch,f.way.kind),aids=f.way.aids||[],mir=q.rule==='mirror',me=foe(mir?{...q,look:look(),deck:s.deck,spec:{...TANKS[s.tank],hp:q.spec.hp,name:'Отражение',foe:1}}:q),more=aids.some(a=>a.k==='less')?[]:(q.more||[]).map(foe);if(mir)me.stars=s.up;const camp={q:Deck.bonus(s),fhp:z.fhp*(1-Deck.ease(s,f.id)),fpow:z.fpow*(1-Deck.ease(s,f.id)),hurt:s.hurt,post:q.post,hold:q.hold,run:q.run,rich:q.rich,aids};
  CardFight.start({tank:s.tank,skin:look(s.tank),lv:Deck.level(s,s.tank),skills:Deck.skills(s,STOPS,s.tank).filter(Boolean),deck:q.lend||s.deck,stars:q.lend?[]:s.up,cl:s.cl,hab:s.hab,foe:me,more,arena:q.arena,rule:q.rule,err:z.err,allies:{...camp,...f.way.allies,twist:f.id,law:Deck.law(s.run)?.[0]},risk:f.way.risk||'',
    seen(e){if(e.k==='deed'&&e.side===0)f.got.deeds[e.id]=(f.got.deeds[e.id]||0)+1;if(e.k==='dmg'&&e.side===1){f.got.dmg+=e.d;if(e.sharp)f.got.sharp++}else if(e.k==='card'&&e.side===0){const c=CARDS[e.id].group;if(c==='field'||c==='trap')f.got[c]++}},done:over})}).catch(()=>{panel.innerHTML='<h2>Бой не загрузился</h2><p>Проверьте связь и попробуйте ещё раз.</p><div class="row"><button class="go" data-a="fight">Ещё раз</button><button data-a="quit">На карту</button></div>';panel.hidden=false});
}
// Что ответить этому сопернику: свои карты сразу, остальные со словом, где взять.
function tips(id){const l=Deck.TIPS[id];if(!l)return'';const have=owned(),d=S().deck;return`<p><b>Правило этого боя ломают:</b></p><div class="mini">${l.slice().sort((a,b)=>have.includes(b)-have.includes(a)).slice(0,4).map(c=>`<div>${tile(c,{tag:'span',cls:have.includes(c)?'':'no'})}<small>${d.includes(c)?'в колоде':have.includes(c)?'в гараже':'ещё нет'}</small></div>`).join('')}</div>`}
function over(b){
  if(!b)return close(fightNow.result);const f0=fightNow.id,r=Deck.rate(b,f0),w=r[0],t=b.tanks[0],f=fightNow,was=f.result,s=S(),ch=f.way.ch??byId[f0]?.ch??0,tow=w?0:Math.min(s.coins,Deck.WAY.tow[ch]);Deck.wear(s,b);s.coins-=tow;if(f0){if(w)delete s.fail[f0];else s.fail[f0]=(s.fail[f0]||0)+1}const soft=f0?Deck.ease(s,f0):0;store();const rule=f.q.rule;f.result={win:w||!!was?.win,stars:was?.win?was.stars.map((x,i)=>x||r[i]):r,half:w&&t.hp>=t.max/2||!!was?.half,got:f.got,lost:!w&&!was?.win};
  const again=f.out?'':`<button${w?'':' class="go"'} data-a="fight">Ещё раз</button>`;
  const say=HEROES[S().tank].say;
  panel.innerHTML=`<div class="end ${w?'y':''}"><img src="art/Face_${look()}.webp" alt=""><div><h2>${w?'Победа!':'Не вышло'}</h2><p>«${w?say.win:say.lose}»</p></div></div><div class="wrap"><p>${w?`Осталось ${Math.ceil(t.hp)} прочности из ${Math.ceil(t.max)}, раундов ${b.round+(b.before||0)}.`:rule==='flee'&&b.tanks[1].x>60?'Он ушёл за край. Держите его стеной, ямой или заморозкой.':rule==='sumo'&&t.x<4&&t.hp>0?'Вас столкнули за край. Возвращайтесь к середине каждый ход.':`У соперника осталось ${Math.ceil(b.tanks[1].hp)} прочности. ${f.out?'':'Попробуйте другую колоду или героя.'}`}</p><p class="because">${w?s.hurt>.01?`<b>Танк побит.</b> Дальше вы поедете с ${Math.round(100-s.hurt*100)}% прочности.`:'<b>Танк цел.</b> Дальше едете с полной прочностью.':`<b>Танк отбуксировали и подлатали до ${Math.round(100-s.hurt*100)}%.</b> ${tow?`Это стоило ${tow} монет.`:'Монет у вас нет, помогли даром.'}${soft?` В следующей попытке соперник слабее на ${Math.round(soft*100)}%.`:''}`}</p>${w||f.out?'':tips(f.id)}${f.out||!w?'':`<ul class="trio">${Deck.goals(f.id).map((n,i)=>`<li class="${r[i]?'got':''}">${n}</li>`).join('')}</ul>`}</div><div class="row">${w||f.out?`${again}<button class="go" data-a="map">${f.out?'Дальше':'Забрать награду'}</button>`:`<button data-a="map">На карту</button><button data-a="deck">Сменить колоду</button>${again}`}</div>`;panel.hidden=false;
}
function close(r){duel.hidden=true;const f=fightNow.cb;fightNow=null;if(window.CardFight)CardFight.off();f(r)}
panel.addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a==='fight')fight();else if(a==='fix'){const s=S(),f=fightNow,n=Deck.fixCost(s,f.way.ch??byId[f.id]?.ch??0);if(s.coins>=n){s.coins-=n;s.hurt=0;store();badge()}openDuel(f.out?{q:f.q,title:f.title}:f.id,f.cb,f.way);window.PohodMap&&PohodMap.hull()}else if(a==='deck')openRoom(null,'cards');else if(a==='map')close(fightNow.result);else if(a==='quit')close(null)});
new ResizeObserver(()=>{if(!room.hidden)scene(0)}).observe(cv);
$('#mine').addEventListener('click',()=>openRoom());
return{init(get,put){S=get;store=put;tidy();Deck.fillTasks(S());badge()},open:openRoom,reward,pending,duel:openDuel,ask,settle,badge,tile,money,scene,look,reset(){news.clear();Deck.fillTasks(S());badge()},get busy(){return!room.hidden||!gift.hidden||!duel.hidden}};
})();
