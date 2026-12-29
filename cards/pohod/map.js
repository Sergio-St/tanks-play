// Карта пути: один длинный мир, танк едет по дороге, места меняются после победы.
{
const INK='#1a0e12',CREAM='#f6e7c1',YELLOW='#ffc62e',RED='#ef4a3a',GREEN='#7fd04a',KEY='tanks-pohod-1';
const $=s=>document.querySelector(s),cv=$('#map'),g=cv.getContext('2d'),card=$('#card'),list=$('#list'),toast=$('#toast');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=q=>q<.5?2*q*q:1-2*(1-q)*(1-q);
let W=0,H=0,S=1,D=1,cam=0,vel=0,lift=0,goalCam=null,now=0,last=0,pick=null,seen={},intro=0;
const blank=()=>({done:{},stars:{},at:'home',met:false,...Deck.fresh()});let save=blank();
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.done){save={...save,...s};if(s.coins===undefined)save.bought=[...new Set([...(s.seen||[]),s.tank||'Ranger'])].filter(t=>t!=='Ranger')}}catch{}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}};

// ---- Дороги ----
const seed=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)};
const roads=ROADS.map(([from,to,need],n)=>{
  // Изгиб: две средние точки, дорога выходит ровно и плавно меняет высоту. Короткий путь идёт посередине между развилкой.
  const a=at(from),b=at(to),dx=b.x-a.x,dy=b.y-a.y,w=(seed(n+3)-.5)*46,p=[a,{x:a.x+dx*.33,y:a.y+dy*(need?.35:.2)+w},{x:a.x+dx*.67,y:a.y+dy*(need?.65:.8)-w},b],pts=[];
  for(let i=0;i<p.length-1;i++){const p0=p[i-1]||p[i],p1=p[i],p2=p[i+1],p3=p[i+2]||p2;for(let k=0;k<24;k++){const t=k/24,f=c=>.5*(2*p1[c]+(p2[c]-p0[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t*t+(3*p1[c]-p0[c]-3*p2[c]+p3[c])*t*t*t);pts.push({x:f('x'),y:f('y')})}}
  pts.push({x:b.x,y:b.y});let s=0;pts.forEach((q,i)=>{if(i)s+=Math.hypot(q.x-pts[i-1].x,q.y-pts[i-1].y);q.s=s});
  return{from,to,need,pts,len:s,box:[Math.min(...pts.map(q=>q.x)),Math.max(...pts.map(q=>q.x))]};
});
const isDone=id=>id==='home'||!!save.done[id];
// Развилка: победа на одной дороге закрывает вторую до конца похода.
const isShut=id=>{const v=byId[id]?.vs;return!!v&&isDone(v)&&!isDone(id)};
// Дорога, которую открывает решение в пути.
const live=r=>!r.need||save.marks[r.need]===1;
const isOpen=id=>id==='finish'?isDone('mole'):!isShut(id)&&roads.some(r=>r.to===id&&isDone(r.from)&&live(r));
const nearRoad=(x,y,d)=>roads.some(r=>x>r.box[0]-d&&x<r.box[1]+d&&r.pts.some(p=>Math.hypot(p.x-x,(p.y-y)*1.3)<d));
// Что ждёт на дороге. Сначала отклик прошлых решений, потом новая встреча, иначе решает seed похода. Засад и откликов на карте не видно.
const evOf=(r,i=roads.indexOf(r))=>{const k=r.from+r.to;if(r.from==='home'||r.to==='finish'||byId[r.to].side||isDone(r.to)||save.events[k])return null;
  const e=Story.echo(save,k);if(e)return'e:'+Story.ECHO.indexOf(e);const q=Story.story(save,k);if(q)return's:'+q;if(r.need||byId[r.from].camp)return null;const h=seed(i*7.3+save.seed*41+3);return h<.7?EVENTS[Math.floor(h/.7*EVENTS.length)]:null};
const mid=(r,f)=>{const s=r.len*f;let i=1;while(r.pts[i].s<s)i++;return r.pts[i]};
const crates=CRATES.map(([a,b,f,o])=>{const r=roads.find(r=>r.from===a&&r.to===b),p=mid(r,f);return{r,id:a+b,x:p.x,y:p.y+o}});
const crateOn=c=>isDone(c.r.from)&&!isShut(c.r.to)&&!save.crates[c.id];
function route(a,b){ // кратчайший путь по открытым дорогам
  const q=[[a,[]]],was=new Set([a]);while(q.length){const[n,p]=q.shift();if(n===b)return p;for(const r of roads){const m=r.from===n?r.to:r.to===n?r.from:null;if(!m||was.has(m)||!isDone(r.from)||!live(r))continue;was.add(m);q.push([m,[...p,{r,back:r.to===n}]])}}return null}

// ---- Танк ----
const start=at(save.at)||PLACES.home;
const me={x:start.x,y:start.y,face:1,path:[],s:0,tilt:0,go:null,trail:[]};
function drive(id,then){const p=route(save.at,id);if(!p||!p.length){then&&then();return}me.path=p;me.s=0;me.goal=id;me.go=then;goalCam='tank'}
function moveTank(dt){
  if(!me.path.length)return;const{r,back}=me.path[0];me.s+=dt*(calm?2400:470);if(!back&&me.s>r.len*.5){const e=evOf(r);if(e){save.events[r.from+r.to]=e;store();meet(e,r)}}const s=back?r.len-me.s:me.s;
  if(me.s>=r.len){me.path.shift();me.s=0;save.at=back?r.from:r.to;const e=at(save.at);me.x=e.x;me.y=e.y;if(!me.path.length){me.tilt=0;me.face=1;store();goalCam=null;const f=me.go;me.go=null;f&&f()}return}
  let i=1;while(r.pts[i].s<s)i++;const a=r.pts[i-1],b=r.pts[i],q=(s-a.s)/(b.s-a.s||1);me.x=a.x+(b.x-a.x)*q;me.y=a.y+(b.y-a.y)*q;const dx=(b.x-a.x)*(back?-1:1),dy=(b.y-a.y)*(back?-1:1);me.face=dx<-.1?-1:1;me.tilt+=(clamp(Math.atan2(dy,Math.abs(dx))*.55,-.4,.4)-me.tilt)*Math.min(1,dt*10);
  if(!me.trail.length||Math.hypot(me.trail[0].x-me.x,me.trail[0].y-me.y)>7)me.trail.unshift({x:me.x,y:me.y,face:me.face,tilt:me.tilt});me.trail.length=Math.min(me.trail.length,60);
  if(Math.random()<.5)puff(me.x-me.face*46,me.y,rnd(14,26),-me.face*30);
}
const rnd=(a,b)=>a+Math.random()*(b-a);
let puffs=[];const puff=(x,y,r,vx=0,vy=-18,a=.7)=>{if(puffs.length<90)puffs.push({x,y,r,vx,vy,a,t:0,life:rnd(.6,1.1)})};
let sparks=[];

// ---- Что стоит вокруг ----
const props=[];
CHAPTERS.forEach((c,i)=>{const end=CHAPTERS[i+1]?.x||END,set={desert:[0,2,2,6,0,3,5],winter:[0,1,6,2,5,3,0,1],night:[0,2,6,3,0,2],jungle:[0,1,4,6,0,1,3,2],lava:[0,4,3,2,0,6,1]}[c.id],size={0:.42,1:.42,3:.34,6:.4};
  for(let k=0;k<(end-c.x)/42;k++){const x=c.x+30+seed(i*900+k)*(end-c.x-60),y=500+seed(i*900+k+400)*470,n=set[Math.floor(seed(i*900+k+700)*set.length)];
    if(nearRoad(x,y,64)||STOPS.some(s=>Math.abs(s.x-x)<(y>s.y+40?85:135)&&y>s.y-190&&y<s.y+(n<2?190:85))||props.some(p=>Math.hypot(p.x-x,(p.y-y)*1.6)<62))continue;props.push({x,y,n:`${c.id}_p${n}`,z:(size[n]||.4)*(.72+y/2200),k})}});

// ---- Рисование ----
const im=n=>ART[n];
function pic(n,x,y,w,o={}){const m=im(n);if(!m)return;const h=w*m.height/m.width;g.save();g.translate(x,y);if(o.r)g.rotate(o.r);if(o.flip)g.scale(-1,1);if(o.a!==undefined)g.globalAlpha*=o.a;g.drawImage(m,-w/2,o.mid?-h/2:-h,w,h);g.restore()}
const PIV={Ranger:[1,2.46],Bastion:[.8,2.55],Santa:[1,2.46],Sheriff:[.95,2.4],Hopper:[.67,2.62],Aurora:[.99,2.5],Volt:[.95,2.7],Corsair:[.95,2.45],Chef:[.8,2.55],Granny:[.67,2.62]};
// Звери рисуются своим кодом, остальные танки собираются из двух картинок.
const TALL={Bat:78,Penguin:88,Igloo:92,Salamander:74,Turtle:88,Dillo:86,Crab:100,Spider:84,BossMammoth:128,BossKettle:128,BossOwl:128,BossIdol:140,BossMole:120,Dragon:124};
function tank(n,x,y,z=1,face=1,tilt=0,a=.35){const k=.2*z,p=PIV[n];shade(x,y,48*z);if(Foes.has(n)){Foes.still(g,n,x,y-(Foes.KIND[n].fly?26*z+Math.sin(now*2.4+x)*5:0),(TALL[n]||106)*z,{flip:face<0,t:now+x,e:.4});return}g.save();g.translate(x,y);g.scale(face,1);g.rotate(tilt);g.save();g.translate(p[0]*77*k,-p[1]*77*k);g.rotate(-a);g.drawImage(im(n+'_barrel'),-40*k,-60*k,320*k,120*k);g.restore();g.drawImage(im(n+'_body'),-320*k,-430*k,640*k,450*k);g.restore()}
function shade(x,y,r){g.fillStyle='rgba(26,14,18,.25)';g.beginPath();g.ellipse(x,y,r,r*.2,0,0,7);g.fill()}
function txt(s,x,y,z,c=CREAM){g.font=`${z}px "Russo One",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=z*.3;g.strokeStyle=INK;g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)}
function poly(p,f,w=4){g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fillStyle=f;g.fill();if(w){g.lineWidth=w;g.strokeStyle=INK;g.lineJoin='round';g.stroke()}}
function flag(x,y,q){if(q<=0)return;const h=74*Math.min(1,q*1.6);g.lineWidth=7;g.strokeStyle=INK;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-h);g.stroke();if(q>.5){const w=46*Math.min(1,(q-.5)*2),v=Math.sin(now*4+x)*4;poly([[x,y-h],[x+w*.5,y-h+3+v],[x+w,y-h+v*.4],[x+w,y-h+26+v*.4],[x+w*.5,y-h+30+v],[x,y-h+27]],YELLOW)}}
function house(x,y,c,lit,z=1){g.save();g.translate(x,y);g.scale(z,z);poly([[-30,0],[-30,-36],[30,-36],[30,0]],c);poly([[-40,-32],[0,-72],[40,-32],[22,-26],[10,-32],[-8,-25],[-22,-31]],'#f4f8ff');for(const d of[-14,14]){g.fillStyle=lit?'#ffd766':'#2b2038';g.fillRect(x*0+d-7,-25,14,14);g.lineWidth=3;g.strokeRect(d-7,-25,14,14)}if(lit){g.globalAlpha=.25+.08*Math.sin(now*3+x);g.fillStyle='#ffd766';g.beginPath();g.arc(0,-20,46,0,7);g.fill();g.globalAlpha=1}g.restore()}
function zzz(x,y){for(let i=0;i<3;i++){const q=(now*.45+i/3)%1;g.globalAlpha=1-q;txt('z',x+q*34+Math.sin(q*9)*5,y-q*56,16+q*14,'#fff');g.globalAlpha=1}}
const smoke=(x,y,r,p=.12)=>{if(Math.random()<p)puff(x,y,r,rnd(-8,8),-34,.6)};
// Место каждой остановки. q растёт от 0 до 1 после победы.
const SCENE={
  bill(x,y,q){poly([[x-70,y-62],[x-58,y-120],[x-20,y-140],[x+20,y-128],[x+44,y-92],[x+30,y-62]],'#b4532c');poly([[x-58,y-120],[x-20,y-140],[x+20,y-128],[x-6,y-116]],'#e08a50',0);if(q<1){g.globalAlpha=1-q;tank('Sheriff',x+66+q*160,y-58,.95,q?1:-1,0,-.3);g.globalAlpha=1;if(!q)zzz(x+52,y-128)}pic('desert_p5',x-74,y-40,46)},
  bridge(x,y,q){ // мост над ущельем позади остановки
    const t=y-128,l=x-150,r=x+150;poly([[l+34,t-4],[r-34,t-4],[r-66,y-52],[l+66,y-52]],'#5a1f1c');g.fillStyle='#2f9fc0';g.fillRect(l+72,y-66,r-l-144,12);
    const fall=q*q;for(let i=0;i<4;i++){const bx=l+28+i*61,dy=q&&i>0&&i<3?fall*66:0,ro=q&&i>0&&i<3?(i-1.5)*q*.9:0;g.save();g.translate(bx+30,t+dy);g.rotate(ro);poly([[-31,-6],[31,-6],[31,6],[-31,6]],'#b9763f',4);g.restore();if(i&&!q){g.lineWidth=9;g.strokeStyle=INK;g.beginPath();g.moveTo(bx,t+6);g.lineTo(bx-7,y-54);g.moveTo(bx,t+6);g.lineTo(bx+7,y-54);g.stroke();g.lineWidth=4;g.strokeStyle='#b9763f';g.stroke()}}
    if(!q)for(let i=0;i<3;i++){const c=(now*.09+i*.13)%1.25,tx=r+40-c*(r-l+80);if(c<1)pic('truck',tx,t-5+Math.sin(now*14+i)*1,52,{flip:true})}
    else{pic('truck_wreck',x-32,y-50,46,{r:.3});pic('truck_wreck',x+30,y-52,46,{r:-.25,flip:true});smoke(x,y-76,16,.08)}
    poly([[l-10,t-4],[l+36,t-4],[l+62,y-52],[l-10,y-52]],'#c9562b');poly([[r+10,t-4],[r-36,t-4],[r-62,y-52],[r+10,y-52]],'#c9562b')},
  boomer(x,y,q){if(!q)tank('Bastion',x+Math.max(0,Math.sin(now*1.3))*26,y-62,1.05,-1,Math.sin(now*22)*.012);poly([[x-120,y-46],[x-108,y-70],[x-84,y-74],[x-70,y-46]],'#b4532c');g.lineWidth=4;g.strokeStyle='rgba(26,14,18,.45)';for(let i=0;i<4;i++){g.beginPath();g.moveTo(x-54+i*32,y-50);g.lineTo(x-40+i*32,y-46);g.stroke()}},
  fuse(x,y,q){const w=(a,b)=>{poly([[x+a,y-56],[x+a,y-128],[x+a+14,y-128],[x+a+14,y-116],[x+a+28,y-116],[x+a+28,y-128],[x+b,y-128],[x+b,y-56]],'#8a4a3a')};w(-96,-42);w(42,96);
    if(q<1){g.save();g.translate(x,y-56-q*70);g.rotate(q*1.2);g.globalAlpha=1-q;poly([[-42,0],[-42,-58],[42,-58],[42,0]],'#7a4a28');g.lineWidth=4;g.beginPath();g.moveTo(-42,-40);g.lineTo(42,-40);g.moveTo(-42,-18);g.lineTo(42,-18);g.stroke();g.restore()}
    if(!q)for(let i=0;i<4;i++){pic('desert_p5',x-128-i*34,y-44+i*5,34);if(Math.floor(now*3)%4===3-i)pic('burst',x-128-i*34,y-74+i*5,18,{mid:true})}else{pic('desert_p6',x-20,y-48,50);smoke(x+10,y-70,14,.06)}},
  chase(x,y,q){if(q)pic('desert_p4',x-60,y-44,56);else{pic('desert_p5',x-58,y-46,56);pic('mine',x+4,y-46,44);pic('crate_repair',x+62,y-48+Math.sin(now*3)*3,38)}},
  santa(x,y,q){const l=q>0;house(x-104,y-50,'#b4503c',l);house(x-22,y-64,'#3f7f8f',l,.9);house(x+62,y-50,'#8a5aa0',l);house(x+140,y-70,'#c08a3a',l,.8);if(q<1){const a=now*.55,sx=x+20+Math.cos(a)*170+q*600,sy=y-235+Math.sin(a*2)*18-q*260,f=Math.sin(a)>0&&!q?-1:1;const o=shade;tank('Santa',sx,sy,.95,f,Math.sin(now*2)*.08);if(!q)for(let i=0;i<2;i++){const d=(now*.28+i*.5)%1,bx=x-60+i*130+Math.sin(now+i)*8,by=y-240+d*120;g.globalAlpha=Math.min(1,(1-d)*4,d*5);pic('chute',bx,by,32);g.fillStyle=RED;g.lineWidth=3;g.fillRect(bx-9,by-3,18,16);g.strokeRect(bx-9,by-3,18,16);g.fillStyle=YELLOW;g.fillRect(bx-2,by-3,4,16);g.globalAlpha=1}}},
  fort(x,y,q){poly([[x-150,y-48],[x-70,y-210],[x-20,y-250],[x+36,y-190],[x+130,y-48]],'#5b7fc8');poly([[x-96,y-158],[x-70,y-210],[x-20,y-250],[x+36,y-190],[x+18,y-176],[x-6,y-196],[x-36,y-170],[x-62,y-186]],'#f4f8ff');
    poly([[x-10,y-46],[x-10,y-98],[x+4,y-98],[x+4,y-88],[x+20,y-88],[x+20,y-98],[x+50,y-98],[x+50,y-88],[x+66,y-88],[x+66,y-98],[x+82,y-98],[x+82,y-46]],'#6b5a6a');pic('turret_base',x+36,y-96,30);pic('turret_gun',x+34,y-110,36,{flip:true,mid:true});
    if(q){g.save();g.globalAlpha=Math.min(1,q*2);const s=(1-q)*-90;poly([[x-60,y-40],[x-40,y-78+s],[x+6,y-112+s],[x+54,y-106+s],[x+96,y-72+s],[x+116,y-40]],'#eef4ff');g.restore();smoke(x+48,y-112,10,.07)}else smoke(x+62,y-104,10,.05)},
  ice(x,y,q){const b=Math.sin(now*1.4)*3;g.fillStyle='#4a86cf';g.beginPath();g.ellipse(x,y-74,150,38,0,0,7);g.fill();g.lineWidth=4;g.strokeStyle=INK;g.stroke();const f=(a,w,d)=>poly([[x+a-w,y-72+d],[x+a-w*.6,y-88+d],[x+a+w*.7,y-90+d],[x+a+w,y-74+d],[x+a+w*.5,y-62+d],[x+a-w*.7,y-60+d]],'#dff0ff');f(-70,58,b);f(72+q*20,54*(1-q*.35),-b);
    if(q<1)tank('Hopper',x-70,y-72+b+q*46,.75,1,q*.5);tank('Hopper',x+72+q*20,y-74-b,.75,-1,Math.sin(now*1.4)*.04)},
  light(x,y,q){poly([[x-14,y-46],[x-6,y-130],[x+18,y-130],[x+26,y-46]],'#4a3a6a');const a=q?-.1:Math.sin(now*.6)*.5-.15;g.save();g.translate(x+6,y-140);g.rotate(a);g.globalAlpha=.32;g.fillStyle='#ffe9a0';g.beginPath();g.moveTo(8,-8);g.lineTo(360,-58);g.lineTo(360,58);g.lineTo(8,8);g.fill();g.globalAlpha=1;poly([[-16,-14],[14,-18],[14,18],[-16,14]],'#c9b26a');g.restore();if(!q){const v=clamp(1-Math.abs(a-.18)*5,.12,1);g.globalAlpha=v;tank('Aurora',x+165,y-80,.85,-1);g.globalAlpha=1}},
  robot(x,y,q){pic('night_p5',x-90,y-44,60);pic('truck_wreck',x+92,y-42,84);pic('night_p6',x+36,y-40,48);if(!q){pic('robot',x-14,y-48+Math.sin(now*2)*2,58);txt('!',x-14,y-124+Math.sin(now*5)*4,30,YELLOW);tank('Volt',x+130,y-92,.8,-1)}},
  flood(x,y,q){pic('jungle_p3',x-84,y-52,44);pic('jungle_p3',x+18,y-62,52);pic('jungle_p2',x+92,y-50,60);const h=y-58-(q?-14:Math.sin(now*.7)*12+16)*(1-q);if(q<1){g.globalAlpha=.85*(1-q);poly([[x-150,h],[x-75,h-5+Math.sin(now*2)*4],[x,h+3],[x+75,h-4+Math.cos(now*2)*4],[x+150,h],[x+136,y-42],[x-136,y-42]],'#3fb3c9');g.globalAlpha=1;tank('Corsair',x-26+Math.sin(now*.7)*14,h+8,.8,1,Math.sin(now*1.6)*.06)}},
  siege(x,y,q){for(let i=0;i<4;i++)poly([[x-90+i*18,y-52-i*32],[x-74+i*18,y-84-i*32],[x+74-i*18,y-84-i*32],[x+90-i*18,y-52-i*32]],i%2?'#d8c98a':'#c4b06c');poly([[x-16,y-52],[x-16,y-86],[x+16,y-86],[x+16,y-52]],q?'#ffd766':INK);if(!q)for(let i=0;i<3;i++){const c=(now*.16+i/3)%1;g.globalAlpha=Math.min(1,(1-c)*5,c*5);pic('truck',x+190-c*150,y-42,44,{flip:true});g.globalAlpha=1}else flag(x,y-176,q)},
  pair(x,y,q){g.globalAlpha=1-q;tank('Aurora',x-44,y-50,.8,-1);tank('Aurora',x+54,y-66,.8,-1);g.globalAlpha=1;pic('lava_p2',x+118,y-48,34)},
  erupt(x,y,q){poly([[x-130,y-48],[x-40,y-196],[x+36,y-196],[x+130,y-48]],'#5a2434');const c=q?'#6b3a3a':'#ff8a2a';poly([[x-40,y-196],[x+36,y-196],[x+18,y-150],[x+26,y-96],[x+4,y-60],[x-6,y-110],[x-22,y-152]],c);if(!q){smoke(x,y-206,22,.3);for(let i=0;i<3;i++){const t=(now*.6+i/3)%1;pic('fire'+i,x+(i-1)*150*t,y-200-Math.sin(t*3.14)*110+t*150,26,{mid:true,a:1-t})}}}
};
const BOSS={kettle:'BossKettle',frost:'BossMammoth',owl:'BossOwl',idol:'BossIdol',mole:'BossMole'},bossW=id=>{const m=im(BOSS[id]);return m?Math.min(215,185*m.width/m.height):180};
function bossScene(s,q){const c=CHAPTERS[s.ch],x=s.x,y=s.y-50;if(q<1){const b=Math.sin(now*5)*1.5;g.globalAlpha=1-q;shade(x,y,120);pic(BOSS[s.id],x+q*60,y+b+q*20,bossW(s.id),{flip:true,r:q*.12});g.globalAlpha=1;smoke(x-52,y-120,20,.22);pic(c.prize,x+44,y-150+Math.sin(now*2)*5,c.id==='lava'?46:54)}
  else{pic('truck_wreck',x+16,y,110,{flip:true});smoke(x+20,y-50,18,.06)}}
function stopMark(s){
  const o=isOpen(s.id),d=isDone(s.id),y=s.y,on=pick===s,r=s.boss?34:27,b=o&&!d&&!calm?Math.sin(now*4)*4:0;
  if(o&&!d){const q=(now*.8)%1;g.globalAlpha=(1-q)*.7;g.lineWidth=6;g.strokeStyle=YELLOW;g.beginPath();g.ellipse(s.x,y,r+q*34,(r+q*34)*.62,0,0,7);g.stroke();g.globalAlpha=1}
  g.fillStyle='rgba(26,14,18,.3)';g.beginPath();g.ellipse(s.x,y+8,r+4,(r+4)*.6,0,0,7);g.fill();
  g.beginPath();g.ellipse(s.x,y,r,r*.62,0,0,7);g.fillStyle=d?GREEN:o?YELLOW:'#8a7d78';g.fill();g.lineWidth=on?9:6;g.strokeStyle=on?'#fff':INK;g.stroke();if(on){g.lineWidth=3;g.strokeStyle=INK;g.beginPath();g.ellipse(s.x,y,r+6,r*.62+6,0,0,7);g.stroke()}
  if(isShut(s.id))txt('×',s.x,y,34,'#ef8a7a');else if(d)pic('ui_check',s.x,y-1,30,{mid:true});else if(!o)pic('ui_lock',s.x,y-2,25,{mid:true});else if(s.play)poly([[s.x-7,y-10],[s.x+12,y],[s.x-7,y+10]],INK,0);
  if(o&&!d)poly([[s.x-15,y-44+b],[s.x+15,y-44+b],[s.x,y-26+b]],YELLOW,5);
}
function label(s){const o=isOpen(s.id),d=isDone(s.id);txt(s.name,s.x,s.y+40,19,d?'#d8f5bf':o?CREAM:'#c9bdb4');if(isShut(s.id))txt('дорога закрыта',s.x,s.y+61,15,'#ef8a7a');
  if(d&&s.play){const n=save.stars[s.id]||0;for(let i=0;i<3;i++)pic('ui_star',s.x+(i-1)*24,s.y+63,24,{mid:true,a:i<n?1:.3})}}
function road(r){
  if(!live(r))return;const o=isDone(r.from)&&!isShut(r.to),[a,b]=r.box;if(b<cam-80||a>cam+W/S+80)return;const f=seen[r.from+r.to]??(o?1:0),t=o?(seen[r.from+r.to]=Math.min(1,f+dtNow*.9)):0,line=n=>{g.beginPath();for(let i=0;i<n;i++)i?g.lineTo(r.pts[i].x,r.pts[i].y):g.moveTo(r.pts[i].x,r.pts[i].y)};
  g.lineCap='round';g.lineJoin='round';line(r.pts.length);g.lineWidth=40;g.strokeStyle='rgba(26,14,18,.35)';g.stroke();g.lineWidth=30;g.strokeStyle='rgba(60,38,44,.55)';g.stroke();
  if(t>0){line(Math.max(2,Math.round(r.pts.length*t)));g.lineWidth=40;g.strokeStyle=INK;g.stroke();g.lineWidth=31;g.strokeStyle='#e9d3a1';g.stroke();g.setLineDash([16,18]);g.lineWidth=4;g.strokeStyle='rgba(110,70,50,.6)';g.stroke();g.setLineDash([])}
}
let dtNow=0;
const mix=(cx)=>{let i=CHAPTERS.length-1;while(i&&cx<CHAPTERS[i].x-200)i--;const n=CHAPTERS[i],q=i?clamp((cx-(n.x-200))/400,0,1):1;return{a:i&&q<1?CHAPTERS[i-1].id:n.id,b:n.id,q,i}};
function backdrop(){
  const vw=W/S,cx=cam+vw/2,m=mix(cx),hz=(horizon())*S; // линия горизонта на экране
  const one=(id,al)=>{g.globalAlpha=al;const s=im(id+'_sky');const sh=Math.max(hz+20,W*s.height/s.width),sw=sh*s.width/s.height;g.drawImage(s,-(sw-W)*.62,0,sw,sh);
    [.1,.22,.42].forEach((f,i)=>{const n=im(`${id}_${i}`),h=Math.min(hz*.95,620*S),w=h*n.width/n.height,y=hz+(70+i*28)*S-h+h*.28*(2-i)*.16;let x=-((cam*S*f)%w);if(x>0)x-=w;for(;x<W;x+=w)g.drawImage(n,x,y,w+1,h)})};
  g.setTransform(D,0,0,D,0,0);one(m.a,1);if(m.q<1||m.a!==m.b)one(m.b,m.q);g.globalAlpha=1;return m;
}
const top0=()=>H/S-1000-lift; // куда на экране попадает y=0 мира
const horizon=()=>top0()+470;
const WX=x=>x-cam;
function ground(){
  const vw=W/S,q=g.createLinearGradient(cam,0,cam+vw,0),c=x=>{let i=CHAPTERS.length-1;while(i&&x<CHAPTERS[i].x)i--;const n=CHAPTERS[i],nx=CHAPTERS[i+1];const h=(a,b,t)=>`rgb(${[1,3,5].map(k=>Math.round(parseInt(a.slice(k,k+2),16)*(1-t)+parseInt(b.slice(k,k+2),16)*t))})`;
    if(x-n.x<170&&i)return h(CHAPTERS[i-1].ground,n.ground,.5+(x-n.x)/340);if(nx&&nx.x-x<170)return h(n.ground,nx.ground,.5-(nx.x-x)/340);return n.ground};
  for(let i=0;i<=16;i++)q.addColorStop(i/16,c(cam+vw*i/16));
  const f=(x,o)=>o+Math.sin(x*.0063+o)*16+Math.sin(x*.0151+o*2)*7,low=1000+lift+400;
  const band=(o,fill,ink)=>{g.beginPath();g.moveTo(cam-10,low);for(let x=cam-10;x<=cam+vw+22;x+=22)g.lineTo(x,f(x,o));g.lineTo(cam+vw+22,low);g.closePath();g.fillStyle=fill;g.fill();if(ink){g.lineWidth=6;g.strokeStyle=INK;g.stroke()}};
  band(478,q,true);band(590,'rgba(255,255,255,.07)');band(700,'rgba(26,14,18,.07)');band(815,'rgba(26,14,18,.08)');band(925,'rgba(26,14,18,.1)');
}
const boxAt=(x,w)=>x>cam-w&&x<cam+W/S+w;
const open={};
function clouds(){ // тучи на закрытых главах, после победы над боссом расходятся
  CHAPTERS.forEach((c,i)=>{if(!i)return;const o=isDone(CHAPTERS[i-1].boss),q=open[i]=clamp((open[i]??(o?1:0))+(o?dtNow*.55:0),0,1);if(q>=1)return;const end=CHAPTERS[i+1]?.x||END;
    for(let k=0;k<26;k++){const col=k%4,far=col===0?0:1,x=(far?c.x+60+seed(i*70+k)*(end-c.x-80):c.x-20+seed(i*70+k)*90),y=470+(k*83%520),r=(far?80:120)+seed(i+k)*60,d=q*q*900*(k%2?1:-1);if(!boxAt(x+d,260))continue;g.globalAlpha=(far?.34:.93)*(1-q);const w=Math.sin(now*.5+k)*12;pic('puff',x+d+w,y,r*2.1,{mid:true})}g.globalAlpha=1})}
function air(m){const vw=W/S,id=m.b;for(let i=0;i<26;i++){const s=seed(i+5);if(id==='winter'||id==='desert'&&i<7||id==='lava'&&i<18||id==='night'&&i<12||id==='jungle'&&i<9){
    const up=id==='lava'?-1:1,sp=id==='desert'?170:40+s*50,x=((s*2600+now*(id==='desert'?sp:18+s*20)-cam*.9)%(vw+80)+vw+80)%(vw+80)-40+cam,span=1000,y0=id==='desert'?560+s*380:((s*7919+now*sp*up)%span+span)%span-top0()*.4;
    if(id==='desert'){if(i<2)pic('tumbleweed',x,y0-Math.abs(Math.sin(now*3+i*2))*34,30,{r:now*6,mid:true});else{g.fillStyle='rgba(255,240,200,.35)';g.fillRect(x,y0,30,3)}}
    else{g.fillStyle={winter:'#fff',lava:'#ffb03a',night:'#ffe9a0',jungle:'#e6ff9a'}[id];g.globalAlpha=id==='night'||id==='jungle'?.3+.6*Math.abs(Math.sin(now*2+i)):.85;g.beginPath();g.arc(x+Math.sin(now+i)*14,y0,2+s*3,0,7);g.fill();g.globalAlpha=1}}}
  if(id==='winter'||m.a==='winter'){const x=CHAPTERS[1].x+((now*46)%2600);pic('winter_drifter',x,130+Math.sin(now*.6)*30-Math.min(0,top0())*.2,230,{a:.85,flip:false})}
  const px=(now*90)%(END+900)-300;if(!intro)pic('plane',px,250+Math.sin(now)*12,74)}
let party=null;
function draw(dt){
  dtNow=dt;const m=backdrop(),oy=top0();g.setTransform(S*D,0,0,S*D,-cam*S*D,oy*S*D);
  ground();
  // клин неба не виден: дальше всё в мировых координатах
  roads.forEach(road);
  const it=[];props.forEach(p=>boxAt(p.x,160)&&it.push([p.y,()=>pic(p.n,p.x,p.y,(im(p.n)?.width||100)*p.z,{r:/p[01246]$/.test(p.n)&&!p.n.endsWith('p1')?0:0})]));
  STOPS.forEach(s=>{if(!boxAt(s.x,330))return;const q=isDone(s.id)?(party&&party.s===s?clamp((party.t-.5)/1.3,0,1):1):0;it.push([s.y-52,()=>{if(s.boss)bossScene(s,q);else if(s.camp)camp(s,q);else if(s.side&&!s.elite)cave(s,q);else if(SCENE[s.id])SCENE[s.id](s.x,s.y,q);else quest(s,q);if(q)flag(s.x-(s.boss?96:62),s.y-20,q)}]);it.push([s.y-30,()=>stopMark(s)])});
  const hx=PLACES.home,fx=PLACES.finish;
  for(const[p,ok]of[[hx,false],[fx,isDone('mole')]])if(boxAt(p.x,260))it.push([p.y-50,()=>garage(p,ok)]);
  const ally=save.done.boomer&&!(party&&party.s.id==='boomer')||party&&party.s.id==='boomer'&&party.t>1.8;
  if(ally){const p=me.trail[24]||{x:me.x-120,y:me.y-14,face:1,tilt:0};if(boxAt(p.x,120))it.push([p.y-1,()=>tank('Bastion',p.x,p.y,.85,p.face,p.tilt)])}
  if(save.done.robot&&boxAt(me.x-200,120)){const p=me.trail[42]||{x:me.x-205,y:me.y+8};it.push([p.y,()=>{shade(p.x,p.y,18);pic('robot',p.x,p.y+Math.abs(Math.sin(now*4))*-4,38)}])}
  for(const r of roads){const e=live(r)&&isDone(r.from)&&!isShut(r.to)&&evOf(r);if(!e||e==='ambush'||e.startsWith('e:'))continue;const p=mid(r,.62);if(boxAt(p.x,90))it.push([p.y-24,()=>sign(e,p.x,p.y-24)])}
  for(const c of crates)if(crateOn(c)&&boxAt(c.x,80))it.push([c.y,()=>{shade(c.x,c.y,26);pic('g_supply',c.x,c.y-Math.max(0,Math.sin(now*3+c.x))*5,54)}]);
  it.push([me.y,()=>tank(Hangar.look(),me.x,me.y+(me.path.length?Math.sin(now*24)*1.2:0),1.05,me.face,me.tilt)]);
  if(intro){const k=introAt();if(k)it.push([k.y,()=>{tank('BossKettle',k.x,k.y+Math.sin(now*20)*2,1.35,1,k.r||0);pic('radio',k.x-150,k.y-6+Math.sin(now*9)*8,50,{r:Math.sin(now*9)*.2});g.lineWidth=4;g.strokeStyle=INK;g.beginPath();g.moveTo(k.x-100,k.y-26);g.lineTo(k.x-128,k.y-26);g.stroke();smoke(k.x-60,k.y-140,26,.5)}])}
  it.sort((a,b)=>a[0]-b[0]).forEach(i=>i[1]());
  for(const p of puffs){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const q=p.t/p.life;if(q<1&&boxAt(p.x,60)){pic('puff',p.x,p.y,p.r*2*(.7+q*.7),{mid:true,a:p.a*(1-q)})}}puffs=puffs.filter(p=>p.t<p.life);
  clouds();STOPS.forEach(s=>boxAt(s.x,160)&&label(s));
  for(const p of sparks){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=520*dt;pic('ui_star',p.x,p.y,p.r,{mid:true,r:p.t*5,a:clamp(2-p.t*1.6,0,1)})}sparks=sparks.filter(p=>p.t<1.25);
  air(m);if(party)celebrate(dt);
}
function garage(p,ok){const x=p.x,y=p.y-46;poly([[x-104,y],[x-104,y-92],[x+104,y-92],[x+104,y]],ok?'#c9562b':'#7a4a3c');poly([[x-120,y-88],[x-84,y-136],[x+84,y-136],[x+120,y-88]],ok?'#ffc62e':'#5a3a34');
  poly([[x-66,y],[x-66,y-66],[x+66,y-66],[x+66,y]],ok?'#ffe9b0':'#2a1a20');txt(p===PLACES.home?'Гараж':'Новый гараж',x,y-108,22);
  if(ok)CHAPTERS.forEach((c,i)=>pic(c.prize,x-52+i*26,y-(i%2?34:4),28));else if(p===PLACES.home){g.lineWidth=4;g.setLineDash([7,7]);g.strokeStyle='rgba(246,231,193,.55)';for(const a of[-42,0,42])g.strokeRect(x+a-14,y-34,28,28);g.setLineDash([])}}
const faceImg={},faces=n=>{const m=faceImg[n]||=Object.assign(new Image(),{src:`art/Face_${n}.webp`});return m.complete&&m.naturalWidth?m:null};
// Привал: палатка и костёр. После ночёвки костёр гаснет.
function camp(s,q){const x=s.x,y=s.y-48;poly([[x-96,y],[x-44,y-84],[x+12,y]],'#3f8f8a');poly([[x-44,y-84],[x-58,y],[x-26,y]],INK,0);g.lineWidth=5;g.strokeStyle=INK;g.beginPath();g.moveTo(x-44,y-84);g.lineTo(x-44,y-98);g.stroke();
  for(const r of[-.35,.35]){g.save();g.translate(x+58,y-6);g.rotate(r);g.fillStyle='#7a4a28';g.lineWidth=4;g.fillRect(-24,-5,48,10);g.strokeRect(-24,-5,48,10);g.restore()}
  if(q<1){g.globalAlpha=(.22+.06*Math.sin(now*7))*(1-q);g.fillStyle='#ffb52e';g.beginPath();g.arc(x+58,y-26,64,0,7);g.fill();g.globalAlpha=1;pic('fire'+(Math.floor(now*8)%3),x+58,y-4,44);smoke(x+58,y-52,10,.05)}else smoke(x+58,y-14,8,.03)}
// Бой с особой целью: что стоит рядом, зависит от правила.
function quest(s,q){const x=s.x,y=s.y-50,f=Deck.FIGHTS[s.id],a=1-q,out=q*170,t=(n,dx,dy=0,z=.9,fl=-1)=>{g.globalAlpha=a;tank(n,x+dx+out,y+dy,z,q?1:fl);g.globalAlpha=1};
  if(s.elite){poly([[x-84,y],[x-74,y-104],[x-64,y]],'#5a3a34');const v=Math.sin(now*3+x)*3;poly([[x-73,y-102],[x-32,y-96+v],[x-44,y-82+v],[x-32,y-68+v],[x-73,y-60]],RED);txt('!',x-57,y-82+v*.5,20,'#fff')}
  if(f.post)for(const dx of[-70,-8,54].slice(0,f.post)){if(q)pic('truck_wreck',x+dx,y,34);else{pic('turret_base',x+dx,y,40);pic('turret_gun',x+dx-5,y-26,48,{flip:true,mid:true,r:Math.sin(now+dx)*.12})}}
  if(f.rule==='sumo'){const d=Math.sin(now*1.4)*3;g.fillStyle='#4a86cf';g.beginPath();g.ellipse(x,y-18,160,36,0,0,7);g.fill();g.lineWidth=4;g.strokeStyle=INK;g.stroke();poly([[x-104,y-20+d],[x-74,y-36+d],[x+84,y-38+d],[x+112,y-20+d],[x+70,y-6+d],[x-80,y-4+d]],'#dff0ff')}
  if(f.rule==='mirror'){g.fillStyle='rgba(170,200,255,.5)';g.beginPath();g.ellipse(x,y-14,140,30,0,0,7);g.fill();g.lineWidth=4;g.strokeStyle=INK;g.stroke();g.globalAlpha=a*(.55+.25*Math.sin(now*2));tank(Hangar.look(),x+40,y-20,.95,-1);g.globalAlpha=1;return}
  if(f.rule==='heal')for(const dx of[-84,96]){const w=q?.35:1;poly([[x+dx-13,y],[x+dx-13,y-62*w],[x+dx+13,y-62*w],[x+dx+13,y]],'#8a5a3a');if(!q){poly([[x+dx-20,y-62],[x+dx,y-82],[x+dx+20,y-62]],YELLOW);g.fillStyle=INK;for(const e of[-6,6]){g.beginPath();g.arc(x+dx+e,y-44,3.4,0,7);g.fill()}g.globalAlpha=.5+.4*Math.sin(now*3+dx);txt('+',x+dx,y-96-((now*22+dx)%24),24,GREEN);g.globalAlpha=1}}
  if(f.rule==='edge'&&!q)for(const dx of[-120,-88,96,128])pic('fire'+(Math.floor(now*8+dx)%3+3)%3,x+dx,y+2,42);
  if(f.rule==='quake'){g.lineWidth=5;g.strokeStyle='rgba(26,14,18,.6)';for(let i=0;i<3;i++){const o=x-90+i*70,h=q?0:Math.sin(now*6+i*2)*3;g.beginPath();g.moveTo(o,y+h);g.lineTo(o+18,y-12+h);g.lineTo(o+32,y+4+h);g.lineTo(o+50,y-8+h);g.stroke()}}
  if(f.rule==='tick'&&!q)for(let i=0;i<2;i++){const bx=x-96+i*46;g.fillStyle=i?'#7a3aa8':RED;g.lineWidth=4;g.strokeStyle=INK;g.fillRect(bx,y-30,32,30);g.strokeRect(bx,y-30,32,30);g.fillStyle=YELLOW;g.fillRect(bx+13,y-30,6,30);txt(String(3-Math.floor(now+i)%3),bx+16,y-48,20,'#fff')}
  if(f.rule==='flee'){const r=q?0:(now*46)%110;for(let i=0;i<3;i++){g.globalAlpha=.4;g.fillStyle=CREAM;g.fillRect(x-120+r-i*24,y-14-i*12,34,4);g.globalAlpha=1}t(f.look,r-20,0,.9,1);return}
  if(f.rule==='hold')for(let i=0;i<3;i++){const u=i*46-104;poly([[x+u,y],[x+u+7,y-40],[x+u+34,y-40],[x+u+41,y]],'#8a6a4a')}
  const all=[f,...(f.more||[])];if(all.length>1)all.forEach((o,i)=>t(o.look,-62+i*(all.length>2?72:124),(i%2)*-14,all.length>2?.7:.85));else t(f.look,s.elite?46:f.post?96:20,0,s.elite||f.hold?1.2:.95)}
// Пещера с кладом и сторожем у входа.
function cave(s,q){const x=s.x,y=s.y-46,c=CHAPTERS[s.ch];poly([[x-120,y],[x-96,y-78],[x-44,y-128],[x+22,y-118],[x+74,y-70],[x+96,y]],c.deep);poly([[x-96,y-78],[x-44,y-128],[x+22,y-118],[x-18,y-104],[x-60,y-74]],c.ground,0);
  poly([[x-46,y],[x-42,y-52],[x-10,y-72],[x+24,y-54],[x+30,y]],INK,0);pic(q?'g_supply_open':'g_supply',x-8,y,58);if(!q){g.globalAlpha=.4+.3*Math.sin(now*3);pic('ui_star',x-8,y-62,22,{mid:true});g.globalAlpha=1}if(q<1){g.globalAlpha=1-q;tank(s.face,x+92+q*140,y+8,.85,q?1:-1);g.globalAlpha=1}}
// Знаки событий на дороге.
function sign(e,x,y){const b=Math.sin(now*2.4+x)*3;shade(x,y,20);
  if(e.startsWith('s:')){const f=Story.STORIES[e.slice(2)].face;poly([[x-9,y-26],[x+9,y-26],[x,y-8]],CREAM,5);g.fillStyle=CREAM;g.lineWidth=6;g.strokeStyle=INK;g.beginPath();g.arc(x,y-58+b,38,0,7);g.stroke();g.fill();const m=faces(f);if(m)g.drawImage(m,x-30,y-86+b,60,60*m.height/m.width);txt('!',x+34,y-86+b,30,YELLOW)}
  else if(e==='toll'){poly([[x-5,y],[x-5,y-50],[x+5,y-50],[x+5,y]],'#8a5a3a');for(let i=0;i<4;i++)poly([[x+i*18,y-46],[x+18+i*18,y-46],[x+18+i*18,y-34],[x+i*18,y-34]],i%2?'#fff':RED,3)}
  else if(e==='shop'){poly([[x-34,y],[x-34,y-36],[x+34,y-36],[x+34,y]],'#8a5a3a');poly([[x-42,y-36],[x-30,y-62],[x+30,y-62],[x+42,y-36]],'#3f8fc4');pic('ui_coin',x,y-74+b,30,{mid:true})}
  else if(e==='dig'){g.lineCap='round';for(const[w,c]of[[15,INK],[8,RED]]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x-16,y-16);g.lineTo(x+16,y+2);g.moveTo(x+16,y-16);g.lineTo(x-16,y+2);g.stroke()}}
  else{const m=faces('NpcRaccoon');poly([[x-9,y-26],[x+9,y-26],[x,y-8]],RED,5);g.fillStyle=RED;g.lineWidth=6;g.strokeStyle=INK;g.beginPath();g.arc(x,y-58+b,38,0,7);g.stroke();g.fill();if(m)g.drawImage(m,x-30,y-86+b,60,60*m.height/m.width);txt('?',x+34,y-86+b,30,YELLOW)}}

// ---- События дороги ----
const coins=n=>{save.coins=Math.max(0,save.coins+n);store();Hangar.badge()};
const hurt=n=>{save.hurt=clamp(save.hurt+n,0,Deck.WAY.max);store();hull()},pct=n=>Math.round(n*100);
// Под вариантом сразу видно цену и то, что его запомнят.
const price=o=>[o.coins<0?`Стоит ${-o.coins} монет.`:o.coins>0?`+${o.coins} монет.`:'',o.hurt?`Танк потеряет ${pct(o.hurt)}% прочности.`:'',o.mark?`<b>Это запомнят.</b>`:''].filter(Boolean).join(' ');
function tale(k,then){const q=Story.STORIES[k];return Hangar.ask({title:q.title,face:'Face_'+q.face,text:q.text,list:q.list.map(o=>[o.t,()=>{save.marks[k]=o.mark||0;save.karma+=o.karma||0;if(o.coins)coins(o.coins);if(o.hurt)hurt(o.hurt);if(o.coins>0)sparkle();store();hull();tell(o.say+(o.mark?' Решение записано в дневник.':''));then&&then()},o.coins<0&&save.coins<-o.coins||o.hurt&&save.hurt+o.hurt>Deck.WAY.max,price(o)])})}
function answer(e){const m=Story.mark(e),q=Story.STORIES[e.key];save.told[m]=1;const done=()=>{store();hull()};
  if(e.pay)return Hangar.ask({title:e.title,face:'Face_'+q.face,text:e.text,because:q.bad,list:[['Принять бой',()=>Hangar.duel({q:Deck.EXTRA[e.fight],title:Deck.EXTRA[e.fight].spec.name},x=>{if(x&&x.win){Hangar.settle({id:'road'},x);tell('Шериф снял шляпу и порвал жалобу.')}else{coins(-e.pay);tell(`Шериф забрал штраф, ${e.pay} монет.`)}done();last=performance.now()},{ch:0,kind:'road'})],[`Заплатить ${e.pay} монет`,()=>{coins(-e.pay);done();tell('Штраф уплачен, шериф отдаёт честь.')},save.coins<e.pay]]});
  const d=e.do||{};return Hangar.ask({title:e.title,face:'Face_'+q.face,text:e.text,because:e.v>0?q.good:q.bad,list:[['Дальше',()=>{if(d.hurt<0)save.hurt=0;else if(d.hurt)hurt(d.hurt);if(d.coins)coins(d.coins);if(e.v>0)sparkle();done()}]]})}
function meet(e,r){
  const ch=byId[r.to].ch,key=roads.indexOf(r),b=Deck.bandit(ch,key),hit=n=>`${Hangar.money(n)}`,say=t=>()=>tell(t);shut();
  if(e.startsWith('s:'))return tale(e.slice(2));if(e.startsWith('e:'))return answer(Story.ECHO[+e.slice(2)]);
  if(e==='ambush'){
    if(save.marks.gang===1&&!save.told.gang){save.told.gang=1;coins(60);return Hangar.ask({title:'Старый должник',face:'Face_NpcRaccoon',because:Story.STORIES.gang.good,text:'Из засады выезжает тот самый главарь. Он узнаёт вас, велит своим опустить пушки и возвращает долг: 60 монет.',list:[['Поехать дальше',()=>{sparkle();store()}]]})}
    const mad=save.marks.gang===-1&&!save.told.gang;if(mad)save.told.gang=1;
    const pay=Deck.WAY.bribe[ch]*(mad?2:1),win=120+ch*30,aids=mad?[{k:'strong',n:1.15,who:'Главарь, которого вы сдали',what:'озлобил банду, она прочнее'}]:[],go=()=>Hangar.duel({q:b,title:b.spec.name},x=>{const more=()=>{if(x&&x.win&&save.marks.gang===undefined)tale('gang')};if(x&&x.win){coins(win);Hangar.settle({id:'road'},x);tell(`Банда разбита. Добыча: ${win} монет.`)}else{const n=Math.min(save.coins,50+ch*20);coins(-n);tell(n?`Разбойники забрали ${n} монет, но дорогу освободили.`:'Брать у вас нечего, разбойники уехали.');if(x)Hangar.settle({id:'road'},x)}hull();last=performance.now();more()},{ch,kind:'road',aids});
    return Hangar.ask({title:'Засада!',face:'Face_'+b.look,because:mad?Story.STORIES.gang.bad:'',text:`Путь закрыт: впереди ${b.spec.name}. За победу вы заберёте их добычу, ${win} монет. Проиграете, и часть монет заберут у вас.${save.hurt>.05?` Прочность танка сейчас ${pct(1-save.hurt)}%.`:''}`,list:[['Принять бой',go,,`Сила соперника ${Deck.foeMight(b,Deck.tune('',ch,'road'))}, ваша ${Deck.might(save)}.`],[`Откупиться за ${hit(pay)}`,()=>{coins(-pay);tell('Разбойники пересчитывают монеты и пропускают вас.')},save.coins<pay]]})}
  {const have=new Set(Deck.owned(save)),l=CardData.IDS.filter(c=>!have.has(c)&&!Deck.PRIZE.has(c)),c=l[Math.floor(seed(key*3+save.seed)*l.length)],p=220,q=320,m=Deck.fixCost(save,ch);return Hangar.ask({title:'Торговец',face:'Face_Volt',text:`Лавка на колёсах. ${c?'Сегодня есть одна карта и одна звезда: она даёт три копии любой карты.':'Карты закончились, осталась звезда: она даёт три копии любой карты.'}`,cards:c&&[c],list:[...(c?[[`Купить карту за ${hit(p)}`,()=>{save.cards.push(c);coins(-p);tell(`Карта «${CardData.CARDS[c].name}» теперь в гараже.`)},save.coins<p]]:[]),[`Купить звезду за ${hit(q)}`,()=>{save.tokens++;coins(-q);tell('Откройте в гараже колоду, нажмите на любую карту и получите её копии.')},save.coins<q],...(m?[[`Починить танк за ${hit(Math.ceil(m*.6))}`,()=>{coins(-Math.ceil(m*.6));save.hurt=0;store();hull();tell('Танк как новый.')},save.coins<Math.ceil(m*.6)]]:[]),['Ехать дальше',say('Торговец машет шляпой.')]]})}
}
// Привал: одно дело за ночь. Кузя, если ему помогли, чинит сверх этого.
function rest(s){
  const kuz=save.marks.kuzya===1,boss=byId[CHAPTERS[s.ch].boss],fix=Math.min(save.hurt,Deck.WAY.camp),end=t=>()=>{save.done[s.id]=1;store();hull();tell(t);const o=roads.find(r=>r.from===s.id&&r.need&&live(r));if(o)setTimeout(()=>tell(Story.PATHS[o.need]),2600);if(o)save.told[o.need]=1;store();goalCam=clampCam(s.x+500-W/S/2)};
  if(kuz)save.hurt=0;
  return Hangar.ask({title:s.name,face:kuz?'Face_Hopper':'Face_Ranger',because:kuz?Story.STORIES.kuzya.good:'',text:kuz?'Кузя уже ждал вас у костра и починил танк бесплатно. До утра успеете ещё одно дело.':`${s.text} Прочность танка ${pct(1-save.hurt)}%.`,list:[
    ...(kuz?[]:[['Починить танк',()=>{save.hurt=Math.max(0,Math.round((save.hurt-Deck.WAY.camp)*100)/100);end(`Прочность танка ${pct(1-save.hurt)}%.`)()},fix<.01,fix<.01?'Танк и так цел.':`Вернёт ${pct(fix)}% прочности.`]]),
    ['Потренироваться',()=>{const n=60+s.ch*30;save.xp[save.tank]=(save.xp[save.tank]||0)+n;end(`Плюс ${n} опыта герою.`)()},false,`Герой получит ${60+s.ch*30} опыта.`],
    ['Подготовиться к боссу',()=>{save.marks['prep'+s.ch]=1;end(`Бой «${boss.name}» вы начнёте с двумя лишними зарядами.`)()},false,`Бой «${boss.name}» начнёте с двумя лишними зарядами.`]]}).then(()=>Hangar.badge())}
const sparkle=()=>{for(let i=0;i<12;i++)sparks.push({x:me.x,y:me.y-60,vx:rnd(-220,220),vy:rnd(-480,-200),r:rnd(16,30),t:0})},boomAt=()=>{for(let i=0;i<12;i++)puff(me.x+rnd(20,90),me.y-rnd(0,50),rnd(20,40),rnd(-50,50),-40)};
function hoard(s){const n=260+s.ch*40;return Hangar.ask({title:'Клад ваш!',face:'g_supply_open',text:'Сундук открыт. Что вы с ним сделаете?',list:[[`Забрать ${Hangar.money(n)}`,()=>{coins(n);sparkle()}],['Взять звезду: три копии любой карты',()=>{save.tokens++}],['Раздать тем, кого ограбили',()=>{save.karma+=2;coins(60)},,'60 монет благодарности и ещё двое друзей к финалу.']]})}
// Спутники: кто присоединился на выбранных дорогах и чем это помогает в бою.
const friends=()=>({boar:!!save.done.boomer,robot:!!save.done.robot});
const aids=id=>[...Story.aids(save,id),...(CHAPTERS.some((c,i)=>c.boss===id&&save.marks['prep'+i]===1)?[{k:'start',who:'Ночь на привале',what:'даёт два лишних заряда в начале'}]:[])];
function allies(id){if(id==='pair')return friends();if(id!=='mole')return{};const n=Deck.bond(save,STOPS);return{...(n>=Deck.BOND.friends?{boar:true,robot:true}:n>=Deck.BOND.band?friends():{}),king:n<Deck.BOND.band}}
function finale(){
  const id=Deck.ending(save,STOPS),e=Deck.ENDS[id],n=save.ends.length;if(!save.ends.includes(id)){save.ends.push(id);if(id==='friends')save.tokens+=2;if(id==='band'){save.coins+=300;save.tokens++}if(id==='king')save.coins+=700;store()}else if(n&&save.paid!==save.run){save.coins+=Deck.PAY.finale;save.tokens+=2;save.paid=save.run;store()}
  const fresh=save.ends.length>n;Hangar.badge();
  Hangar.ask({title:e.name,face:{friends:'Face_Ranger',band:'Face_Bastion',king:'Face_BossKettle'}[id],text:`${e.text}${[[true,'Приехали'],[false,'Не приехали']].map(([v,t])=>{const l=Story.diary(save).filter(d=>d.good===v&&d.key!=='shard');return l.length?`<br><br><b>${t}:</b><span class="crowd${v?'':' off'}">${l.map(d=>`<img src="art/Face_${d.face}.webp" alt="${d.who}" title="${d.who}">`).join('')}</span>`:''}).join('')}<br><br>${fresh?e.gift:`Этот финал вы уже видели. Награда за повторный поход: ${Deck.PAY.finale} монет и две звезды.`}<br><br>Открыто финалов: ${save.ends.length} из 3. ${(l=>`Дальше поход ${Deck.roman(save.run+1)}. Его закон: «${l[1]}». ${l[2]}`)(Deck.law(save.run+1))} Гараж, герои и карты остаются.`,list:[['Новый поход',()=>{Deck.again(save,STOPS);restart()}],['Остаться здесь',()=>{}]]});
}
function restart(){Hangar.reset();store();for(const k in seen)delete seen[k];for(const k in open)delete open[k];Object.assign(me,{x:PLACES.home.x,y:PLACES.home.y,path:[],trail:[],s:0,go:null});list.hidden=true;shut();renderPrizes();hull();begin()}
let introPath=null;
function introAt(){const p=(introPath=introPath||roads.filter(r=>['home>bill','bill>bridge','bridge>boomer','boomer>nitro'].includes(r.from+'>'+r.to)));let s=intro*430+90;for(const r of p){if(s<r.len){let i=1;while(r.pts[i].s<s)i++;const a=r.pts[i-1],b=r.pts[i];return{x:b.x,y:b.y,r:clamp(Math.atan2(b.y-a.y,b.x-a.x)*.5,-.3,.3)}}s-=r.len}return null}
function celebrate(dt){const p=party,s=p.s;const was=p.t;p.t+=dt;if(was<.5&&p.t>=.5){for(let i=0;i<14;i++)sparks.push({x:s.x,y:s.y-60,vx:rnd(-240,240),vy:rnd(-520,-200),r:rnd(18,34),t:0});for(let i=0;i<10;i++)puff(s.x+rnd(-70,70),s.y-60+rnd(-30,20),rnd(24,44),rnd(-40,40),-40)}
  if(p.t>2.3){party=null;const k=p.coins;Hangar.reward(s,()=>s.side&&!s.elite?hoard(s).then(()=>onward(s)):onward(s),k)}}
function onward(s){{const nx=roads.filter(r=>r.from===s.id&&live(r)).map(r=>byId[r.to]).filter(n=>n&&!n.side&&!isShut(n.id));const loot=roads.find(r=>r.from===s.id&&byId[r.to]?.side);renderPrizes(s.boss?s.ch:-1);if(s.side){tell(s.elite?'Опасный соперник побеждён. Возвращайтесь на дорогу.':'Клад ваш. Возвращайтесь на дорогу.');return}if(!nx.length){drive('finish',finale);return}
    const x=nx.reduce((a,n)=>a+n.x,0)/nx.length;goalCam=clampCam((s.x+x)/2-W/S/2);if(!isDone(nx[0].id))tell(nx.length>1?`Развилка: «${nx[0].name}» или «${nx[1].name}». Проехать можно только по одной дороге.`:s.boss?`Открыта глава «${CHAPTERS[nx[0].ch].name}».`:`Дальше: «${nx[0].name}».${loot?byId[loot.to].elite?' Рядом опасный соперник с хорошей наградой.':' Рядом охраняют клад!':''}`)}}
const clampCam=x=>clamp(x,-20,Math.max(0,END-W/S+20));
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!$('#battle').hidden||!list.hidden||Hangar.busy)return;step(dt)}
function step(dt){
  now+=dt;moveTank(dt);
  if(intro){intro+=dt;const k=introAt();if(k)cam+=(clampCam(k.x-W/S*.55)-cam)*Math.min(1,dt*3);if(!k||intro>4.6){intro=0;save.met=true;store();goalCam=clampCam(me.x-W/S*.3);setTimeout(()=>select(byId.bill,true),900)}}
  else{const g0=goalCam==='tank'?clampCam(me.x-(W/S-side())*.5):goalCam;if(g0!==null){cam+=(g0-cam)*Math.min(1,dt*(calm?30:4));if(goalCam!=='tank'&&Math.abs(g0-cam)<1)goalCam=null}else if(!drag){cam=clampCam(cam+vel*dt);vel*=Math.pow(.03,dt)}}
  const l=card.hidden||wide()?0:Math.max(0,(card.offsetHeight-70)/S);lift+=(l-lift)*Math.min(1,dt*(calm?30:8));draw(dt);
}
const wide=()=>innerWidth>innerHeight||innerWidth>=760,side=()=>wide()&&!card.hidden?card.offsetWidth/S:0;
function size(){W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,2);cv.width=W*D;cv.height=H*D;const c=cam+W/S/2;S=H>W?Math.max(W/680,.55):Math.max(H/900,.42);cam=clampCam(c-W/S/2);document.body.classList.toggle('wide',wide())}

// ---- Карточка остановки ----
function select(s,stay){
  pick=s;const o=isOpen(s.id),d=isDone(s.id),need=roads.filter(r=>r.to===s.id).map(r=>byId[r.from]).filter(Boolean);
  const f=Deck.FIGHTS[s.id],z=f&&Deck.tune(s.id,s.ch),mine=Deck.might(save),his=f&&(f.rule==='mirror'?mine:Deck.foeMight(f,z)),way=Deck.bypass(save,s.ch),mode=s.camp?'отдых':s.boss?'босс':s.elite?'опасный соперник':s.duel?'бой на картах':'особое задание',b=isShut(s.id)?`<span class="lock">Вы выбрали дорогу «${byId[s.vs].name}». Сюда можно попасть в новом походе.</span>`:`${!d&&!o?`<span class="lock">Откроется после ${need.map(n=>`«${n.name}»`).join(' или ')}</span>`:''}${!d&&o&&!s.boss&&!s.side&&!s.camp&&way?`<button data-a="skip"${save.coins<way?' disabled':''}>Объехать за ${way}</button>`:''}${s.camp?!d&&o?'<button class="go" data-a="rest">Остановиться</button>':'':`<button class="${o||d?'go':''}" data-a="play">${d?'Сыграть ещё раз':o?'Играть':'Попробовать'}</button>`}`;
  card.innerHTML=`<button class="x" data-a="shut" aria-label="Закрыть">×</button><header><img src="art/Face_${s.face}.webp" alt=""><div><h2>${s.name}</h2><em>${s.who}, ${mode}</em></div></header>
  <div class="mid"><p class="aim">${s.goal}</p>${f&&!d?`<div class="odds ${his>mine*1.25?'hard':his>mine*1.05?'mid':'easy'}"><span>Ваша сила <b>${mine}</b></span><span>Соперник <b>${his}</b></span><em>${his>mine*1.25?'Очень опасно: прокачайте героя, карты или смените колоду':his>mine*1.05?'Соперник сильнее, важна подходящая колода':'Силы равны, всё решит бой'}</em></div>`:''}<p>${s.text}</p>${s.id==='siege'?`<p class="then"><b>С вами:</b> ${[save.done.boomer&&'Бумер таранит первые машины',save.done.fuse&&'порох даёт вторую постройку'].filter(Boolean).join(', ')||'никого. Помощь ждёт в пустыне: победите Бумера или Дядю Фитиля'}.</p>`:''}
  ${aids(s.id).length?`<ul class="aids">${aids(s.id).map(a=>`<li class="${['strong','copter'].includes(a.k)?'bad':''}"><b>${a.who}</b> ${a.what}.</li>`).join('')}</ul>`:''}<ul class="goals"${s.camp?' hidden':''}>${s.camp?'':Deck.goals(s.id).map((g,i)=>`<li class="${(save.goals[s.id]?save.goals[s.id][i]:i<(save.stars[s.id]||0))?'':'no'}">${g}</li>`).join('')}</ul>${s.camp?'':loot(s,d)}${fork(s,d)}${!d&&o&&!s.boss&&!s.side&&!s.camp?`<p class="then">${Deck.bypass(save,s.ch)?`Можно объехать, но тогда не будет ни наград, ни опыта. Объездов в этой главе осталось ${2-(save.byp[s.ch]||0)}.`:'Оба объезда этой главы уже потрачены.'}</p>`:''}${s.id==='mole'&&!d?`<p class="then"><b>Исход похода.</b> Дружба: ${Deck.bond(save,STOPS)}. ${{friends:'На последний бой придут Бумер и робот, вдвоём.',band:'Помогут те спутники, кого вы встретили в пути.',king:'Помощи не будет, зато добыча даёт два лишних заряда на старте.'}[Deck.ending(save,STOPS)]}</p>`:''}${risky(s)}</div>
  <div class="foot"><div class="row">${b}</div></div>`;
  card.hidden=false;toast.hidden=true;vel=0;
  if((o||d)&&save.at!==s.id&&!me.path.length)drive(s.id,()=>{goalCam=clampCam(s.x-(W/S-side())/2);if(card.hidden)select(s)});else goalCam=clampCam(s.x-(W/S-side())/2);
}
// Чем одна дорога отличается от другой.
const fork=(s,d)=>!s.vs||d||isShut(s.id)?'':`<div class="fork" style="--k:${s.bond?GREEN:YELLOW}"><span><b>${s.bond?'Дорога друзей':'Дорога трофеев'}</b>${s.bond?'Дружба +1, спутники помогут позже и приедут на финал.':`Ещё ${Deck.PAY.trophy} монет за победу, но друзей здесь не найти.`} Дорога «${byId[s.vs].name}» закроется до конца похода.</span></div>`;
const risky=s=>{const k=Deck.RISK_OF[s.id];if(!k)return'';const[n,t]=Deck.RISK[k];return`<label class="risk"><input type="checkbox"><span><b>Рискнуть: ${n}.</b> ${t} За победу ещё ${Deck.PAY.risk} монет${s.boss||save.loot[s.id]?'':' и выбор из четырёх карт'}.</span></label>`};
function loot(s,d){
  const got=save.loot[s.id],list=Deck.offer(save,s.id),t=Deck.TANK_OF[s.id],n=t&&!Deck.tanks(save,STOPS).includes(t),b=(p,x)=>`<div><img src="art/${p}.webp" alt="">${x}</div>`;
  if(Hangar.pending(s))return`<div class="row"><button class="go" data-a="loot">Забрать карту</button></div>`;
  if(isShut(s.id))return'';const k=d?Deck.PAY.again:Deck.first(s)+(save.run>1?s.boss?Deck.PAY.rerunBoss:Deck.PAY.rerun:0);
  return`<div class="win">${b('ui_coin','+'+k)}${n?`<div><img src="art/Face_${t}.webp" alt="">герой</div>`:''}${s.elite&&!d?b('ui_star','звезда'):''}${got?Hangar.tile(got,{tag:'span'}):list.map(c=>Hangar.tile(c,{tag:'span',plus:Deck.owned(save).includes(c)?Deck.copies(s.id):0})).join('')}</div>${got?`<p class="then">Эта карта уже ваша. Звёзд за бой: ${save.stars[s.id]||0} из 3.</p>`:list.length>1?`<p class="then">${Deck.QUESTS[s.id]&&!s.elite?'После победы выберете, какой карте достанутся копии.':'После победы выберете одну из карт.'}</p>`:list.length?'<p class="then">Карта босса достанется вам целиком.</p>':''}`}
function shut(){card.hidden=true;pick=null}
function win(s,n,k=0){shut();save.done[s.id]=1;if(n)save.stars[s.id]=Math.max(save.stars[s.id]||0,n);if(n&&s.elite)save.tokens++;for(const a of aids(s.id))if(Story.STORIES[a.key])save.told[a.key]=1;store();hull();
  const go=()=>{party={s,t:0,coins:k};goalCam=clampCam(s.x-W/S/2)};if(me.path.length||save.at!==s.id){me.path=[];save.at=s.id;me.x=s.x;me.y=s.y;store()}go()}
card.addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a,s=pick;if(!a)return;if(a==='shut')return shut();
  if(a==='skip'){coins(-Deck.bypass(save,s.ch));save.byp[s.ch]=(save.byp[s.ch]||0)+1;win(s,0);tell('Объехали стороной. Наград и опыта за это нет.')}if(a==='rest'){shut();const go=()=>rest(s);save.at===s.id?go():drive(s.id,go);return}if(a==='loot'){shut();Hangar.reward(s)}if(a==='play'){const rk=card.querySelector('.risk input')?.checked?Deck.RISK_OF[s.id]:'';(s.boss||s.duel?Hangar.duel:Battle.open)(s.id,r=>{let k=0;if(r&&r.win&&(isDone(s.id)||isOpen(s.id))){const g=save.goals[s.id]||[];save.goals[s.id]=r.stars=r.stars.map((x,i)=>!!(x||g[i]))}if(r&&(isDone(s.id)||isOpen(s.id))){k=Hangar.settle(s,r,{first:!isDone(s.id)&&isOpen(s.id),risk:rk&&r.win,was:save.stars[s.id]||0});if(rk&&r.win)save.risk[s.id]=1;if(!r.win)tell(`За попытку ${k} монет и немного опыта герою.`)}hull();if(r&&r.win){const n=r.stars.filter(Boolean).length;if(isDone(s.id)){save.stars[s.id]=Math.max(save.stars[s.id]||0,n);store();shut();Hangar.reward(s,null,k)}else if(isOpen(s.id))win(s,n,k);else{shut();tell('Победа! До этой остановки на карте ещё надо доехать.')}}last=performance.now()},{...save.done,hero:Hangar.look(),sight:Deck.level(save,save.tank).sight,risk:rk,allies:allies(s.id),aids:aids(s.id),ch:s.ch})}});
let tt=0;function tell(s){toast.textContent=s;toast.hidden=false;clearTimeout(tt);tt=setTimeout(()=>toast.hidden=true,5200)}

// ---- Прочность в пути и дневник решений ----
const chapter=()=>byId[save.at]?.ch||0;
function hull(){const h=1-save.hurt,c=Deck.fixCost(save,chapter()),n=Story.diary(save).length;$('#hull').innerHTML=`<img src="art/ui_wrench.webp" alt=""><span><i class="${h<.5?'low':''}" style="width:${pct(h)}%"></i><b>${pct(h)}%</b></span>${c?`<em>${Hangar.money(c)}</em>`:''}`;$('#hull').setAttribute('aria-label',`Прочность танка ${pct(h)}%${c?`, починить за ${c} монет`:''}`);$('#diary b').textContent=n;$('#diary').hidden=!n}
// Не хватает монет на всё: чиним на сколько есть.
function repair(){const c=Deck.fixCost(save,chapter());if(!c)return tell('Танк цел. Прочность теряется в боях и сама не возвращается.');if(!save.coins)return tell('Монет на ремонт нет. Выиграйте бой или остановитесь на привале.');const k=Math.min(1,save.coins/c);save.hurt=Math.round(save.hurt*(1-k)*100)/100;coins(-Math.min(save.coins,c));hull();if(pick)select(pick,true);tell(k<1?`Монет хватило не на всё. Прочность ${pct(1-save.hurt)}%.`:'Танк починен полностью.')}
$('#hull').addEventListener('click',repair);
$('#diary').addEventListener('click',()=>{shut();Hangar.ask({title:'Дневник пути',text:'Что вы решили и чем это обернулось.',html:`<div class="diary">${Story.diary(save).map(d=>`<div class="${d.good?'good':'bad'}"><img src="art/Face_${d.face}.webp" alt=""><p><b>${d.did}</b>${d.then||'Ещё отзовётся.'}</p></div>`).join('')}</div>`,list:[['Закрыть',()=>{}]]})});

// ---- Верх: части гаража и список ----
function renderPrizes(pop=-1){const lw=Deck.law(save.run);$('#law').hidden=!lw;if(lw)$('#law').innerHTML=`<b>Поход ${Deck.roman(save.run)}: ${lw[1]}</b>${lw[2]}`;$('#prizes').innerHTML=CHAPTERS.map((c,i)=>`<button data-ch="${i}" class="${isDone(c.boss)?'got':''}${pop===i?' pop':''}" aria-label="${c.name}: ${c.prizeName}${isDone(c.boss)?', возвращено':''}"><img src="art/${c.prize}.webp" alt=""><span>${c.short}</span></button>`).join('')}
$('#prizes').addEventListener('click',e=>{const b=e.target.closest('[data-ch]');if(!b)return;const c=CHAPTERS[b.dataset.ch];shut();vel=0;goalCam=clampCam(c.x+(b.dataset.ch==='0'?0:120))});
$('#all').addEventListener('click',()=>{
  $('#rows').innerHTML=CHAPTERS.map((c,i)=>`<h3 style="--c:${c.ground}">${c.name}</h3>`+STOPS.filter(s=>s.ch===i).map(s=>`<button data-id="${s.id}"><img src="art/Face_${s.face}.webp" alt=""><span><b>${s.name}</b>${s.goal}</span><em class="${isDone(s.id)?'new':isShut(s.id)?'':'play'}">${isDone(s.id)?'пройдено':isShut(s.id)?'закрыто':'играть'}</em></button>`).join('')).join('');list.hidden=false;list.scrollTop=0});
list.addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b){list.hidden=true;select(byId[b.dataset.id])}else if(e.target.closest('[data-a=shut]'))list.hidden=true;
  else if(e.target.closest('[data-a=reset]')){save=blank();restart()}});

// ---- Палец ----
let drag=null;
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,x0:e.clientX,cam,t:e.timeStamp,far:false};vel=0;goalCam=null;try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{if(!drag)return;if(Math.abs(e.clientX-drag.x0)>8)drag.far=true;const dt=Math.max(4,e.timeStamp-drag.t)/1000,dx=e.clientX-drag.x;if(drag.far&&!intro){cam=clampCam(cam-dx/S);vel=vel*.6+(-dx/S/dt)*.4;goalCam=null}drag.x=e.clientX;drag.t=e.timeStamp});
cv.addEventListener('pointerup',e=>{const d=drag;drag=null;if(!d)return;if(d.far){if(e.timeStamp-d.t>90)vel=0;vel=clamp(vel,-3500,3500);return}
  if(intro){intro=99;return}const x=e.clientX/S+cam,y=e.clientY/S-top0();const box=crates.find(c=>crateOn(c)&&Math.hypot(c.x-x,c.y-24-y)<46);if(box){const[lo,hi]=Deck.PAY.crate,n=Math.round(rnd(lo,hi)/10)*10;save.crates[box.id]=1;Deck.count(save,{crate:1});coins(n);for(let i=0;i<10;i++)sparks.push({x:box.x,y:box.y-30,vx:rnd(-200,200),vy:rnd(-440,-180),r:rnd(16,28),t:0});tell(`В ящике ${n} монет.`);return}
  let b=null,m=1e9;for(const s of STOPS){const q=Math.min(Math.hypot(s.x-x,s.y-y),Math.hypot(s.x-x,s.y-95-y)*.9);if(q<m){m=q;b=s}}if(m<92)select(b);else shut()});
cv.addEventListener('pointercancel',()=>drag=null);
cv.addEventListener('wheel',e=>{e.preventDefault();goalCam=null;cam=clampCam(cam+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)/S)},{passive:false});
cv.addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k)return;e.preventDefault();const i=pick?STOPS.indexOf(pick):STOPS.findIndex(s=>s.id===save.at);select(STOPS[clamp(i+k,0,STOPS.length-1)])});
addEventListener('resize',size);
function begin(){size();cam=clampCam(me.x-W/S*.35);if(save.met||calm){goalCam=null;if(!Object.keys(save.done).length)select(byId.bill)}else{intro=.001;tell('Пять боссов растащили ваш гараж по частям. Догоните их и верните всё.')}}
Hangar.init(()=>save,store);renderPrizes();hull();
loadArt().then(()=>{$('#wait').hidden=true;begin();requestAnimationFrame(t=>{last=t;frame(t)})});
window.PohodMap={tale,answer,rest,hull,repair,aids,evOf,roads,crates,meet,finale,drive,me,step,select,win,byId,get save(){return save},setCam(x){cam=clampCam(x);goalCam=null},skipIntro(){intro=0;save.met=true}};
}
