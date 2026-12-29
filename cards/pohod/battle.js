// Бои пробы: «Мост», «Погоня», «Подарки с неба», «Пороховая дорога», «Тонкий лёд», «Угон», «Осада храма». Экран всегда лежит на боку, на стоячем телефоне он повёрнут.
const Battle=(()=>{
const INK='#1a0e12',CREAM='#f6e7c1',YELLOW='#ffc62e',RED='#ef4a3a',GREEN='#7fd04a',G=27,PX=77;
const box=document.getElementById('battle'),cv=box.querySelector('canvas'),g=cv.getContext('2d'),say=box.querySelector('.say'),hud=box.querySelector('.hud'),fireBtn=box.querySelector('.fire'),toolBox=box.querySelector('.tools');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W=1600,H=800,S=1,D=1,turned=false,K=30,game=null,done=null,raf=0,last=0,shake=0,fx=[],texts=[],running=false,clock=0;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function size(){
  const w=innerWidth,h=innerHeight;turned=matchMedia('(pointer:coarse)').matches&&h>w*1.1;
  const a=turned?h:w,b=turned?w:h;box.style.width=a+'px';box.style.height=b+'px';box.style.transform=turned?`translateX(${w}px) rotate(90deg)`:'none';
  S=Math.min(b/800,a/1300);D=Math.min(devicePixelRatio||1,2);W=a/S;H=b/S;cv.width=a*D;cv.height=b*D;K=game?W/game.wide:30;
}
addEventListener('resize',()=>game&&size());
const pt=e=>{const x=turned?e.clientY:e.clientX,y=turned?innerWidth-e.clientX:e.clientY;return{x:x/S,y:y/S}};
const X=x=>x*K,Y=y=>H-y*K,toWorld=p=>({x:p.x/K,y:(H-p.y)/K});

// ---- Рисование ----
const im=n=>ART[n];
function pic(n,x,y,w,o={}){const m=im(n);if(!m||!m.width)return;const h=w*m.height/m.width;g.save();g.translate(x,y);if(o.r)g.rotate(o.r);if(o.flip)g.scale(-1,1);if(o.a!==undefined)g.globalAlpha=o.a;g.drawImage(m,-w/2,o.foot?-h:-h/2,w,h);g.restore()}
// Танк стоит на точке x,y (мир), a угол ствола.
const PIVOT={Ranger:[1,2.46],Bastion:[.8,2.55],Santa:[1,2.46],Hopper:[.67,2.62],Sheriff:[.95,2.4],Aurora:[.99,2.5],Volt:[.95,2.7],Corsair:[.95,2.45],Chef:[.8,2.55],Granny:[.67,2.62]};
const hero=()=>road.hero||'Ranger';
function tank(look,x,y,a,z=1,tilt=0,recoil=0,flip=1){
  const k=K/PX*z,p=PIVOT[look];g.save();g.translate(X(x),Y(y));g.rotate(-tilt);g.scale(flip,1);
  if(a!==null){g.save();g.translate(p[0]*PX*k,-p[1]*PX*k);g.rotate(-a);g.drawImage(im(look+'_barrel'),(-40-recoil*30)*k,-60*k,320*k,120*k);g.restore()}
  g.drawImage(im(look+'_body'),-320*k,-430*k,640*k,450*k);g.restore();
}
function backdrop(m,shift=0,low=0){
  const s=im(m+'_sky');g.drawImage(s,0,0,W,H);
  [.12,.28,.5].forEach((f,i)=>{const n=im(`${m}_${i}`),h=H*.72,w=h*n.width/n.height,y=H-h+low*(1+i*.15);let x=-((shift*K*f)%w);if(x>0)x-=w;for(;x<W;x+=w)g.drawImage(n,x,y,w+1,h)});
}
function text(s,x,y,sz,c=CREAM,al='center'){g.font=`${sz}px "Russo One",sans-serif`;g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=sz*.28;g.strokeStyle=INK;g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)}
function land(f,c1,c2,from=0,to=W/K){g.beginPath();g.moveTo(X(from),H+10);for(let x=from;x<=to+.3;x+=.3)g.lineTo(X(x),Y(f(x)));g.lineTo(X(to),H+10);g.closePath();const q=g.createLinearGradient(0,H*.6,0,H);q.addColorStop(0,c1);q.addColorStop(1,c2);g.fillStyle=q;g.fill();g.lineWidth=6;g.strokeStyle=INK;g.stroke()}
function boom(x,y,r,big){fx.push({k:'boom',x,y,r,t:0,life:.45});for(let i=0;i<(big?12:7);i++)fx.push({k:'bit',x,y,vx:rnd(-9,9),vy:rnd(3,14),s:rnd(.25,.7),t:0,life:rnd(.5,1),r:rnd(0,6),c:Math.random()<.5?'#6b3a24':'#3a2028'});for(let i=0;i<4;i++)fx.push({k:'smoke',x:x+rnd(-1,1),y:y+rnd(0,1),vx:rnd(-1,1),vy:rnd(1,3),s:rnd(1,2)*r*.5,t:0,life:rnd(.6,1.1)});if(!calm)shake=Math.max(shake,big?.5:.25)}
function note(s,x,y,c=YELLOW){texts.push({s,x,y,c,t:0})}
function drawFx(dt){
  for(const f of fx){f.t+=dt;const q=f.t/f.life;if(q>=1)continue;
    if(f.k==='boom')pic('burst',X(f.x),Y(f.y),K*f.r*2.3*(.5+.6*Math.sin(Math.min(1,q*1.6)*1.57)),{a:1-q*q,r:f.x});
    else{f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.k==='bit'){f.vy-=G*dt;g.save();g.translate(X(f.x),Y(f.y));g.rotate(f.r+f.t*7);g.fillStyle=f.c;g.strokeStyle=INK;g.lineWidth=3;const s=f.s*K;g.beginPath();g.rect(-s/2,-s/2,s,s*.8);g.fill();g.stroke();g.restore()}
      else pic('puff',X(f.x),Y(f.y),K*f.s*(1+q),{a:.75*(1-q)})}}
  fx=fx.filter(f=>f.t<f.life);
  for(const n of texts){n.t+=dt;g.globalAlpha=clamp(3*(1.3-n.t),0,1);text(n.s,X(n.x),Y(n.y+n.t*1.6),36*Math.min(1,n.t*8+.3),n.c);g.globalAlpha=1}
  texts=texts.filter(n=>n.t<1.3);
}
const shellPic=(s)=>pic('Shell',X(s.x),Y(s.y),K*1.5,{r:-Math.atan2(s.vy,s.vx)});

// ---- Общая наводка стрелкой ----
class Aim{
  spd(){return 10+36*this.p}
  pivot(){return{x:this.pos.x+1,y:this.pos.y+2.46}}
  down(p){this.drag={...p,a:this.a,p:this.p}}
  move(p){const d=this.drag;if(!d)return;const l=100+d.p*300,x=Math.cos(d.a)*l+(p.x-d.x)*.55,y=Math.sin(d.a)*l-(p.y-d.y)*.55;this.a=clamp(Math.atan2(y,Math.max(x,1)),-.9,1.45);this.p=clamp((Math.hypot(x,y)-100)/300,0,1)}
  up(){this.drag=null}
  muzzle(o={}){const b=this.pivot(),v=this.spd(),s={x:b.x+Math.cos(this.a)*2.2,y:b.y+Math.sin(this.a)*2.2,vx:Math.cos(this.a)*v,vy:Math.sin(this.a)*v,...o};this.recoil=1;fx.push({k:'smoke',x:s.x,y:s.y,vx:1,vy:1,s:1.6,t:0,life:.5});this.trail=[];return s}
  dots(){const b=this.pivot(),v=this.spd(),c=`hsl(${110-110*this.p} 85% 55%)`;for(let i=1,n=Math.round(13*(1+.06*(road.sight||0)));i<=n;i++){const t=.09+i*.062,x=b.x+Math.cos(this.a)*v*t,y=b.y+Math.sin(this.a)*v*t-G*t*t/2;g.beginPath();g.arc(X(x),Y(y),Math.max(3,8-i*.3),0,7);g.fillStyle=c;g.strokeStyle=INK;g.lineWidth=4;g.globalAlpha=1-i/(n+5);g.stroke();g.fill();g.globalAlpha=1}}
  drawTrail(){if(this.trail&&!this.shells.length){g.fillStyle='rgba(255,246,220,.45)';this.trail.forEach((p,i)=>{if(i%3===0){g.beginPath();g.arc(X(p[0]),Y(p[1]),4,0,7);g.fill()}})}}
  // Полёт снарядов мелкими шагами: hit(s) возвращает true, если снаряд во что-то попал.
  fly(dt,hit){for(const s of this.shells)for(let i=0;i<4&&!s.dead;i++){const h=dt/4;s.x+=s.vx*h;s.y+=s.vy*h;s.vy-=G*h;if(i===0&&!s.foe&&this.trail)this.trail.push([s.x,s.y]);if(s.x<-6||s.x>this.wide+8||s.y<-6)s.dead=1;else if(hit(s))s.dead=1}this.shells=this.shells.filter(s=>!s.dead)}
}
// ---- Мост ----
class Bridge extends Aim{
  constructor(){super();
    Object.assign(this,{wide:64,fire:true,deck:14,L:17,span:8,a:.62,p:.5,reload:0,recoil:0,shots:5,used:0,shells:[],trail:null,t:0,over:0,lead:3.5});
    this.sup=[{x:25,ok:1},{x:33,ok:1},{x:41,ok:1}];this.spans=[0,1,2,3].map(i=>({i,ok:1,y:0,v:0,r:0}));
    this.trucks=[...Array(6)].map((_,i)=>({x:53+i*5.1,y:this.deck,st:'go',r:0,vy:0,wait:0}));
    this.pos={x:6,y:20.2};
  }
  help(){return['Мост','Обрушьте мост так, чтобы упало хотя бы 4 грузовика из 6.','Ведите пальцем, чтобы целиться, и жмите «Огонь». Бейте туда, где мост лежит на опоре: одна опора держит два пролёта.']}
  status(){const f=this.fell();return`<b>${f} / 6</b> упало<i></i><b>${this.shots}</b> ${this.shots===1?'снаряд':this.shots>1&&this.shots<5?'снаряда':'снарядов'}`}
  fell(){return this.trucks.filter(t=>t.st==='fall'||t.st==='dead').length}
  shoot(){if(this.reload>0||!this.shots||this.over)return;const b=this.pivot(),v=this.spd();this.shells.push({x:b.x+Math.cos(this.a)*2.2,y:b.y+Math.sin(this.a)*2.2,vx:Math.cos(this.a)*v,vy:Math.sin(this.a)*v});this.trail=[];this.shots--;this.used++;this.reload=.8;this.recoil=1;fx.push({k:'smoke',x:b.x+2.4*Math.cos(this.a),y:b.y+2.4*Math.sin(this.a),vx:1,vy:1,s:1.6,t:0,life:.5})}
  drop(i,why){const s=this.spans[i];if(!s||!s.ok)return;s.ok=0;s.v=0;for(const t of this.trucks)if((t.st==='go'||t.st==='stop'||t.st==='back')&&this.spanAt(t.x)===i){t.st='fall';t.vy=0;t.w=rnd(-1.6,1.6)}}
  spanAt(x){const i=Math.floor((x-this.L)/this.span);return i>=0&&i<4?i:-1}
  hit(x,y){
    boom(x,y,2.6,true);
    for(const[i,s]of this.sup.entries())if(s.ok&&Math.abs(x-s.x)<2.6&&y<this.deck+4){s.ok=0;this.drop(i);this.drop(i+1);note('Опора!',x,y+3)}
    if(y>this.deck-1){const i=this.spanAt(x);if(i>=0)this.drop(i);for(const t of this.trucks)if(t.st!=='fall'&&t.st!=='dead'&&t.st!=='gone'&&Math.abs(t.x-x)<3){t.st='fall';t.vy=6;t.w=3}}
  }
  ground(x){return x<11?20.2:x<17?this.deck:x>49?this.deck:2.2}
  step(dt){
    this.t+=dt;this.reload=Math.max(0,this.reload-dt);this.recoil=Math.max(0,this.recoil-dt*4);
    for(const s of this.shells)for(let i=0;i<4&&!s.dead;i++){const h=dt/4;s.x+=s.vx*h;s.y+=s.vy*h;s.vy-=G*h;if(i===0)this.trail.push([s.x,s.y]);
      const sp=this.spanAt(s.x),deck=sp>=0&&this.spans[sp].ok&&Math.abs(s.y-this.deck)<.7,sup=this.sup.some(q=>q.ok&&Math.abs(s.x-q.x)<1&&s.y<this.deck),tr=this.trucks.some(t=>t.st!=='gone'&&t.st!=='dead'&&Math.abs(t.x-s.x)<2&&Math.abs(t.y+1.2-s.y)<1.4);
      if(deck||sup||tr||s.y<=this.ground(s.x)){s.dead=1;this.hit(s.x,s.y)}else if(s.x>80||s.x<-5)s.dead=1}
    this.shells=this.shells.filter(s=>!s.dead);
    for(const s of this.spans)if(!s.ok&&s.y>-20){s.v-=G*dt;s.y+=s.v*dt;s.r+=(s.i%2?1:-1)*dt*.5}
    if(this.t>this.lead)for(const t of this.trucks){
      if(t.st==='go'){const nx=t.x-3.3*dt,i=this.spanAt(nx-2.2);if(i>=0&&!this.spans[i].ok&&this.spanAt(t.x)!==i&&nx-2.2>this.L){t.st='stop';t.wait=2.2}
        else if(this.trucks.some(o=>o!==t&&(o.st==='stop')&&o.x<t.x&&t.x-o.x<4.9)){t.st='stop';t.wait=2.2}
        else{t.x=nx;if(t.x<12.5){t.st='gone';note('Прорвался',14,this.deck+5,RED)}}}
      else if(t.st==='stop'){t.wait-=dt;if(t.wait<0)t.st='back'}
      else if(t.st==='back'){t.x+=3*dt;if(t.x>51)t.st='gone'}
      else if(t.st==='fall'){t.vy-=G*dt;t.y+=t.vy*dt;t.r+=t.w*dt;if(t.y<1.4){t.st='dead';boom(t.x,1.6,2.2);note(this.fell()+' из 6',t.x,5)}}}
    const busy=this.trucks.some(t=>['go','stop','back','fall'].includes(t.st));
    if(!this.over&&!this.shells.length&&(!busy||!this.shots&&!this.trucks.some(t=>t.st==='fall')&&this.fell()<4))this.over=.001;
    if(this.over){this.over+=dt;if(this.over>1.1)return this.result()}
  }
  result(){const f=this.fell();return{win:f>=4,stars:[f>=4,f===6,f>=4&&this.used<=2],want:['Упало 4 грузовика','Упали все шесть','Хватило двух снарядов'],text:f>=4?`На дне ущелья ${f} из 6.`:`Упало только ${f}. Дождитесь, пока на мост заедет больше машин.`}}
  draw(){
    backdrop('desert',4,-H*.1);
    // дальняя стенка ущелья и река
    g.fillStyle='#8a3520';g.fillRect(X(15),Y(11),X(36),H);g.fillStyle='rgba(26,14,18,.25)';for(let i=0;i<6;i++)g.fillRect(X(15),Y(9.5-i*1.5),X(36),6);
    g.fillStyle='#2f9fc0';g.fillRect(X(15),Y(2.2),X(36),H);g.fillStyle='#8fdcec';for(let i=0;i<9;i++)g.fillRect(X(18+i*3.6+Math.sin(clock+i)*.6),Y(1.7-(i%3)*.5),K*1.6,4);
    for(const s of this.sup){g.strokeStyle=INK;const x=X(s.x),top=Y(this.deck),bot=Y(1.6),w=K*.95;
      if(!s.ok){g.fillStyle='#7a4a28';g.lineWidth=5;g.beginPath();g.moveTo(x-w,bot);g.lineTo(x-w*.7,Y(4));g.lineTo(x,Y(3));g.lineTo(x+w*.6,Y(4.6));g.lineTo(x+w,bot);g.closePath();g.fill();g.stroke();continue}
      for(const[c,q]of[[INK,16],['#a8683a',8]]){g.strokeStyle=c;g.lineWidth=q;g.beginPath();g.moveTo(x-w,bot);g.lineTo(x-w*.7,top);g.moveTo(x+w,bot);g.lineTo(x+w*.7,top);for(let i=0;i<4;i++){const y1=bot+(top-bot)*i/4,y2=bot+(top-bot)*(i+1)/4;g.moveTo(x-w*.9,y1);g.lineTo(x+w*.8,y2);g.moveTo(x-w*.8,y2);g.lineTo(x+w*.8,y2)}g.stroke()}}
    for(const s of this.spans)if(s.y>-20){g.save();g.translate(X(this.L+s.i*8+4),Y(this.deck+s.y));g.rotate(s.r);g.fillStyle='#b9763f';g.strokeStyle=INK;g.lineWidth=5;const w=K*8;g.fillRect(-w/2,0,w,K*.7);g.strokeRect(-w/2,0,w,K*.7);for(let i=1;i<8;i++){g.beginPath();g.moveTo(-w/2+w*i/8,0);g.lineTo(-w/2+w*i/8,K*.7);g.stroke()}g.restore()}
    for(const s of this.sup)if(s.ok&&!this.over){g.lineWidth=5;g.strokeStyle=INK;g.fillStyle=RED;g.beginPath();g.arc(X(s.x),Y(this.deck-.35),K*(.6+.08*Math.sin(clock*5)),0,7);g.fill();g.stroke();g.fillStyle=CREAM;g.beginPath();g.arc(X(s.x),Y(this.deck-.35),K*.25,0,7);g.fill()}
    for(const t of this.trucks)if(t.st!=='gone')pic(t.st==='dead'?'truck_wreck':'truck',X(t.x),Y(t.y+1.25)+(t.st==='go'?Math.sin(clock*14+t.x)*1.5:0),K*4.3,{flip:true,r:t.r});
    const side=(pts,hole)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.closePath();const q=g.createLinearGradient(0,Y(20),0,H);q.addColorStop(0,'#c9562b');q.addColorStop(1,'#5a1f1c');g.fillStyle=q;g.fill();g.strokeStyle=INK;g.lineWidth=6;g.stroke()};
    side([[49,-1],[49.6,6],[48.8,10],[49,14],[70,14],[70,-1]]);
    side([[-1,-1],[-1,20.2],[10.5,20.2],[11.6,18],[13.4,18],[13.4,14],[17,14],[16.6,9],[17.4,4],[17,-1]]);
    g.fillStyle=INK;g.beginPath();g.moveTo(X(9.4),Y(14));g.lineTo(X(9.4),Y(16));g.arc(X(11.4),Y(16),K*2,Math.PI,0);g.lineTo(X(13.4),Y(14));g.fill();
    pic('desert_p0',X(2),Y(20),K*2.4,{foot:true});pic('desert_p4',X(56),Y(13.8),K*2.6,{foot:true});
    tank(hero(),this.pos.x,this.pos.y,this.a,1,0,this.recoil);
    if(this.trail&&!this.shells.length){g.fillStyle='rgba(255,246,220,.45)';this.trail.forEach((p,i)=>{if(i%3===0){g.beginPath();g.arc(X(p[0]),Y(p[1]),4,0,7);g.fill()}})}
    if(!this.over){const b=this.pivot(),v=this.spd(),c=`hsl(${110-110*this.p} 85% 55%)`;for(let i=1,n=Math.round(13*(1+.06*(road.sight||0)));i<=n;i++){const t=.09+i*.062,x=b.x+Math.cos(this.a)*v*t,y=b.y+Math.sin(this.a)*v*t-G*t*t/2;g.beginPath();g.arc(X(x),Y(y),Math.max(3,8-i*.3),0,7);g.fillStyle=c;g.strokeStyle=INK;g.lineWidth=4;g.globalAlpha=1-i/(n+5);g.stroke();g.fill();g.globalAlpha=1}}
    this.shells.forEach(shellPic);
    if(this.t<this.lead)text('Колонна подходит…',W/2,H*.3,46,YELLOW);
  }
}

// ---- Погоня ----
class Chase{
  constructor(){
    Object.assign(this,{wide:46,t:0,x:0,v:10,gap:12.5,goal:430,shells:[],coal:[],reload:0,recoil:0,a:0,crash:0,boiler:0,open:0,nextOpen:5,nextCoal:15,out:0,lost:0,px:17,jump:0});
    this.things=[];let x=34,k=0;while(x<this.goal-18){const r=Math.random();this.things.push({x,k:k%6===4?'fuel':r<.62?'wall':'mine'});k++;x+=rnd(14,19)-Math.min(4,x/110)}
  }
  help(){return['Погоня','Доезжайте до обрыва раньше, чем вас догонит Чайник.','Нажмите на цель, танк выстрелит сам. Завалы, мины и угли сбивайте, зелёные ящики берегите. Котёл светится: бейте в него.']}
  status(){return`<span class="bar"><u style="width:${clamp(this.x/this.goal,0,1)*100}%"></u></span><i></i>до Чайника <b>${Math.max(0,Math.round(this.gap))} м</b>`}
  ground(x){return 6+Math.sin(x*.11)*.8+Math.sin(x*.043)*.9}
  tilt(x){return Math.atan2(this.ground(x+1.8)-this.ground(x-1.8),3.6)}
  sx(x){return x-this.x+this.px}
  boilerAt(){const x=this.x-this.gap-6.8;return{x,y:this.ground(x)+6.4}}
  down(p){
    if(this.reload>0||this.out||this.lost)return;const w=toWorld(p);let best=null,d=3.6;
    const c=[...this.things.filter(t=>!t.dead).map(t=>({o:t,x:t.x,y:this.ground(t.x)+1.3,v:0})),...this.coal.map(t=>({o:t,x:t.x,y:t.y,vx:t.vx,vy:t.vy}))];
    if(this.open>0){const b=this.boilerAt();c.push({o:'boiler',x:b.x,y:b.y})}
    for(const q of c){const e=Math.hypot(this.sx(q.x)-w.x,q.y-w.y);if(e<d){d=e;best=q}}
    const from={x:this.x+1,y:this.ground(this.x)+2.6},aim=best?{x:best.x,y:best.y}:{x:w.x+this.x-this.px,y:w.y};
    let T=Math.max(.08,Math.hypot(aim.x-from.x,aim.y-from.y)/52);
    if(best&&best.vx!==undefined){aim.x+=best.vx*T;aim.y+=best.vy*T-G*.35*T*T/2}
    if(best&&best.o==='boiler')aim.x+=this.v*T;
    this.a=Math.atan2(aim.y-from.y+G*T*T/2,aim.x-from.x);
    this.shells.push({x:from.x,y:from.y,vx:(aim.x-from.x)/T,vy:(aim.y-from.y)/T+G*T/2,T,o:best&&best.o,aim});this.reload=.42;this.recoil=1;
  }
  move(){}up(){}
  bump(s){this.crash++;this.gap-=2.5;this.v=5;if(!calm)shake=.5;note(s,this.px,this.ground(this.x)+6,RED)}
  land(s){boom(s.aim.x-this.x+this.px,s.aim.y,2);
    if(s.o==='boiler'){if(this.open>0){this.open=0;this.boiler++;this.gap+=3.2;note('Котёл! Чайник отстал',10,14)}}
    for(const t of this.things)if(!t.dead&&(t===s.o||Math.abs(t.x-s.aim.x)<1.8&&s.aim.y<this.ground(t.x)+3.4)){t.dead=1;if(t.k==='fuel')note('Это было топливо',this.sx(t.x),12,RED)}
    for(const c of this.coal)if(c===s.o||Math.hypot(c.x-s.aim.x,c.y-s.aim.y)<2.2)c.dead=1}
  step(dt){
    this.t+=dt;this.reload=Math.max(0,this.reload-dt);this.recoil=Math.max(0,this.recoil-dt*4);
    if(this.out){this.out+=dt;this.x+=Math.max(0,11-this.out*3)*dt;return this.out>2.4?this.result(true):null}
    if(this.lost){this.lost+=dt;return this.lost>1.2?this.result(false):null}
    this.v+=(10-this.v)*Math.min(1,dt*1.8);this.x+=this.v*dt;this.gap=Math.min(15,this.gap-(.12+this.t*.004)*dt);
    this.nextOpen-=dt;this.open=Math.max(0,this.open-dt);if(this.nextOpen<0){this.open=2.4;this.nextOpen=7}
    this.nextCoal-=dt;if(this.nextCoal<0&&this.x<this.goal-40){this.nextCoal=rnd(3.6,5);const b=this.boilerAt(),T=2.1,tx=this.x+10*T;this.coal.push({x:b.x+4,y:b.y+1,vx:(tx-b.x-4)/T,vy:(this.ground(tx)+1-b.y-1)/T+G*.35*T/2})}
    for(const c of this.coal){c.x+=c.vx*dt;c.y+=c.vy*dt;c.vy-=G*.35*dt;if(!c.dead&&c.y<this.ground(c.x)+1.2){c.dead=1;boom(this.sx(c.x),c.y,2.2);if(Math.abs(c.x-this.x)<3)this.bump('Уголь!')}}
    this.coal=this.coal.filter(c=>!c.dead);
    for(const s of this.shells){s.T-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy-=G*dt;if(s.T<=0){s.dead=1;this.land(s)}}this.shells=this.shells.filter(s=>!s.dead);
    for(const t of this.things)if(!t.dead&&t.x<this.x+2.6){t.dead=1;if(t.k==='fuel'){this.gap=Math.min(15,this.gap+2.6);note('+ топливо',this.px+2,13,GREEN)}else{boom(this.px+2.6,this.ground(t.x)+1,2);this.bump(t.k==='mine'?'Мина!':'Завал!')}}
    if(this.gap<=1.2){this.lost=.01;boom(this.px,this.ground(this.x)+2,4,true)}
    else if(this.x>=this.goal)this.out=.01;
  }
  result(w){return{win:w,stars:[w,w&&this.crash<=1,w&&this.boiler>=3],want:['Доехали до обрыва','Не больше одного столкновения','Три попадания в котёл'],text:w?`Чайник остался на краю. Столкновений: ${this.crash}, попаданий в котёл: ${this.boiler}.`:`Чайник догнал вас за ${Math.max(1,Math.round(this.goal-this.x))} м до обрыва.`}}
  draw(){
    backdrop('desert',this.x,-H*.08);const f=x=>this.ground(x+this.x-this.px),edge=this.sx(this.goal+2);
    if(edge<this.wide+2){g.fillStyle='#4a1a1c';g.fillRect(X(edge-1),Y(3.6),X(11),H);land(f,'#cf5f2f','#5a1f1c',-1,edge);land(f,'#cf5f2f','#5a1f1c',edge+9,this.wide+12)}else land(f,'#cf5f2f','#5a1f1c',-1,this.wide+1);
    for(let i=Math.floor((this.x-this.px)/9);i<(this.x+34)/9;i++){const x=i*9+4,n=['desert_p2','desert_p0','desert_p6','desert_p2','desert_p3'][(i%5+5)%5];if(x<this.goal-2||x>this.goal+14)pic(n,X(this.sx(x)),Y(this.ground(x)-.1),K*(n==='desert_p0'?2.6:1.9),{foot:true})}
    for(const t of this.things)if(!t.dead){const x=X(this.sx(t.x)),y=Y(this.ground(t.x)-.15);if(x<-99||x>W+150)continue;
      if(t.k==='wall'){pic('desert_p5',x,y,K*3.4,{foot:true})}else if(t.k==='mine')pic('mine',x,y,K*2.6,{foot:true});else pic('crate_repair',x,y+Math.sin(clock*5)*4-6,K*2.4,{foot:true})}
    if(edge<this.wide+8){pic('desert_p4',X(edge-4),Y(this.ground(this.goal-2)),K*2.6,{foot:true})}
    let kx=this.x-this.gap;if(this.out)kx=Math.min(this.goal-1.5,this.goal-this.gap+this.out*6);const bx=kx-6;
    g.save();g.translate(X(this.sx(bx)),Y(this.ground(bx)));g.rotate(-this.tilt(bx)*.6);const m=im('BossKettle'),h=K*11,w=h*m.width/m.height;g.drawImage(m,-w/2,-h+Math.sin(clock*18)*3,w,h);
    if(this.open>0){g.strokeStyle=YELLOW;g.lineWidth=8;g.setLineDash([22,14]);g.lineDashOffset=-clock*60;g.beginPath();g.arc(-K*2.94,-K*6.93,K*2.1,0,7);g.stroke();g.setLineDash([])}g.restore();
    if(Math.random()<.35)fx.push({k:'smoke',x:this.sx(bx)-1,y:this.ground(bx)+9.2,vx:-6,vy:3,s:2,t:0,life:.8});
    let y=this.ground(this.x),r=this.tilt(this.x);if(this.out){const q=clamp((this.x-this.goal)/11,0,1);y+=Math.sin(q*Math.PI)*4.5;r=q<1?.25-q*.5:r}
    if(this.v>7&&!this.out&&Math.random()<.4)fx.push({k:'smoke',x:this.px-3,y:y+.4,vx:-7,vy:1.2,s:.9,t:0,life:.45});
    if(!this.lost)tank(hero(),this.sx(this.x),y+Math.abs(Math.sin(clock*13))*.08,this.a,1,r,this.recoil);
    for(const c of this.coal){pic('fire0',X(this.sx(c.x)),Y(c.y),K*2.4,{r:clock*6});g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.arc(X(this.sx(c.x)),Y(c.y),K*1.5,0,7);g.stroke()}
    for(const s of this.shells)shellPic({...s,x:this.sx(s.x)});
    if(this.open>0)text('Котёл открыт, бейте!',W/2,H*.2,40,YELLOW);
    if(this.out)text('Прыжок!',W/2,H*.28,64,YELLOW);
  }
}

// ---- Подарки с неба ----
class Gifts{
  constructor(){Object.assign(this,{wide:44,t:0,long:45,houses:[5,12.7,31.3,39].map(x=>({x,hp:2})),bombs:[],shells:[],a:1.57,recoil:0,reload:0,sx:-4,dir:1,next:1,stun:0,best:0,end:0,sent:0})}
  help(){return['Подарки с неба','Продержитесь 45 секунд, чтобы уцелели хотя бы два дома.','Нажмите туда, где должен взорваться снаряд. Одним взрывом можно сбить несколько подарков. Ящики с крестом чинят дома, их не трогайте.']}
  status(){return`<b>${Math.max(0,Math.ceil(this.long-this.t))}</b> с до рассвета<i></i>домов <b>${this.alive()} / 4</b>`}
  alive(){return this.houses.filter(h=>h.hp>0).length}
  top(){return H/K}
  down(p){if(this.reload>0||this.end)return;const w=toWorld(p),f={x:22,y:9.2};w.y=Math.max(w.y,6);const d=Math.hypot(w.x-f.x,w.y-f.y),T=Math.max(.06,d/48);this.a=Math.atan2(w.y-f.y,w.x-f.x);this.shells.push({x:f.x,y:f.y,vx:(w.x-f.x)/T,vy:(w.y-f.y)/T,T,w});this.reload=.3;this.recoil=1}
  move(){}up(){}
  step(dt){
    this.t+=dt;this.reload=Math.max(0,this.reload-dt);this.recoil=Math.max(0,this.recoil-dt*4);
    if(this.end){this.end+=dt;return this.end>1.4?this.result():null}
    const q=this.t/this.long,y=this.top()-4.6;this.stun=Math.max(0,this.stun-dt);
    if(!this.stun){this.sx+=this.dir*(7+4*q)*dt;if(this.sx>47)this.dir=-1;if(this.sx<-3)this.dir=1;
      this.next-=dt;if(this.next<0&&this.sx>2&&this.sx<42&&this.t<this.long-2){this.next=rnd(.85,1.25)*(1.15-.6*q);this.sent++;const heal=this.sent%9===6,quick=!heal&&q>.35&&Math.random()<.3;const trio=!heal&&!quick&&q>.2&&Math.random()<.3,ph=rnd(0,6);for(const o of trio?[-2.4,0,2.4]:[0])this.bombs.push({x:this.sx+o,y:y-1.5-Math.abs(o)*.3,heal,quick,vy:-(quick?6.5:2.7+1.6*q),ph})}}
    for(const b of this.bombs){b.y+=b.vy*dt;if(!b.quick)b.x+=Math.sin(this.t*1.7+b.ph)*.9*dt;b.x=clamp(b.x,1.5,42.5);
      if(b.y<6.4){b.dead=1;const h=this.houses.filter(h=>Math.abs(h.x-b.x)<4.2).sort((a,c)=>Math.abs(a.x-b.x)-Math.abs(c.x-b.x))[0];
        if(b.heal){const s=this.houses.filter(h=>h.hp<2).sort((a,c)=>Math.abs(a.x-b.x)-Math.abs(c.x-b.x))[0];if(s){s.hp++;note('Дом починен',s.x,12,GREEN)}else note('Все дома целы',b.x,9,GREEN)}
        else{boom(b.x,5.6,2.6,true);if(h&&h.hp>0){h.hp--;if(!h.hp)note('Дом разрушен',h.x,12,RED)}}}}
    for(const s of this.shells){s.T-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.T<=0){s.dead=1;boom(s.w.x,s.w.y,3);let n=0;
      for(const b of this.bombs)if(!b.dead&&Math.hypot(b.x-s.w.x,b.y+.3-s.w.y)<3.7){b.dead=1;if(b.heal)note('Это была помощь',b.x,b.y,RED);else{n++;boom(b.x,b.y,1.6)}}
      if(n>1)note('×'+n,s.w.x,s.w.y+2);this.best=Math.max(this.best,n);
      if(Math.hypot(this.sx-s.w.x,y+.5-s.w.y)<4&&!this.stun){this.stun=2.2;note('Хо… ой!',clamp(this.sx,5,39),y-3)}}}
    this.shells=this.shells.filter(s=>!s.dead);this.bombs=this.bombs.filter(b=>!b.dead);
    if(this.alive()<2||this.t>=this.long){this.end=.01;if(this.alive()>1)this.bombs=[]}
  }
  result(){const n=this.alive();return{win:n>1,stars:[n>1,n===4,n>1&&this.best>=3],want:['Уцелели два дома','Стоят все четыре дома','Три подарка одним взрывом'],text:n>1?`Рассвет. Домов уцелело: ${n} из 4.`:'Деревню не спасли. Сбивайте сначала то, что падает быстрее.'}}
  house(h,i){const x=X(h.x),y=Y(5.3),u=K,c=['#b4503c','#3f7f8f','#8a5aa0','#c08a3a'][i];g.lineWidth=5;g.strokeStyle=INK;g.lineJoin='round';
    if(h.hp<=0){g.fillStyle='#4a3040';g.beginPath();g.moveTo(x-u*2.4,y);g.lineTo(x-u*2.2,y-u*1.6);g.lineTo(x-u*1.2,y-u*.9);g.lineTo(x-u*.2,y-u*1.9);g.lineTo(x+u,y-u*.8);g.lineTo(x+u*2.3,y-u*1.3);g.lineTo(x+u*2.4,y);g.closePath();g.fill();g.stroke();pic('fire'+(Math.floor(clock*8)%3),x+u*.4,y-u*1.3,u*1.6);return}
    g.fillStyle='#6b4a3a';g.fillRect(x+u*1.1,y-u*5.6,u*.8,u*2);g.strokeRect(x+u*1.1,y-u*5.6,u*.8,u*2);
    g.fillStyle=c;g.fillRect(x-u*2.2,y-u*2.9,u*4.4,u*2.9);g.strokeRect(x-u*2.2,y-u*2.9,u*4.4,u*2.9);
    g.fillStyle='#f4f8ff';g.beginPath();g.moveTo(x-u*2.8,y-u*2.7);g.quadraticCurveTo(x-u*1.2,y-u*3.6,x,y-u*5.3);g.quadraticCurveTo(x+u*1.2,y-u*3.6,x+u*2.8,y-u*2.7);g.quadraticCurveTo(x+u*2.2,y-u*2.2,x+u*1.5,y-u*2.7);g.quadraticCurveTo(x+u*.7,y-u*2.1,x,y-u*2.7);g.quadraticCurveTo(x-u*.8,y-u*2.1,x-u*1.5,y-u*2.7);g.quadraticCurveTo(x-u*2.3,y-u*2.2,x-u*2.8,y-u*2.7);g.fill();g.stroke();
    const lit=h.hp===2;for(const d of[-1.2,1.2]){g.fillStyle=lit?'#ffd766':'#2b2038';g.fillRect(x+d*u-u*.5,y-u*1.9,u,u);g.strokeRect(x+d*u-u*.5,y-u*1.9,u,u)}
    g.fillStyle='#3a2028';g.fillRect(x-u*.4,y-u*1.5,u*.8,u*1.5);g.strokeRect(x-u*.4,y-u*1.5,u*.8,u*1.5);
    if(!lit){g.fillStyle=INK;g.beginPath();g.moveTo(x-u*1.4,y-u*3.8);g.lineTo(x-u*.6,y-u*4.4);g.lineTo(x-u*.5,y-u*3.3);g.lineTo(x-u*1.1,y-u*3);g.fill();if(Math.random()<.12)fx.push({k:'smoke',x:h.x-1,y:9.6,vx:.4,vy:2,s:.9,t:0,life:1})}}
  draw(){
    backdrop('winter',3,-H*.02);if(this.t>this.long-6||this.end){g.fillStyle=`rgba(255,190,120,${clamp((this.t-this.long+6)/6,0,1)*.3})`;g.fillRect(0,0,W,H)}
    land(x=>5.4+Math.max(0,1.4-Math.abs(x-22)*.35),'#dce9ff','#86a7e2',-1,this.wide+1);
    pic('winter_p0',X(17.4),Y(5.4),K*3,{foot:true});pic('winter_p1',X(26.8),Y(5.4),K*2.4,{foot:true});
    this.houses.forEach((h,i)=>this.house(h,i));
    tank(hero(),22,6.6,null,.95);g.save();g.translate(X(22.9),Y(9));g.rotate(-this.a);const k=K/PX*.95;g.globalCompositeOperation='source-over';g.drawImage(im(hero()+'_barrel'),(-40-this.recoil*30)*k,-60*k,320*k,120*k);g.restore();
    const y=this.top()-4.6+Math.sin(clock*2)*.4;tank('Santa',this.sx,y-2.2,null,1.05,this.stun?Math.sin(clock*20)*.2:Math.sin(clock*2.4)*.06,0,this.dir);
    for(let i=0;i<3;i++)pic('burst',X(this.sx-this.dir*(3.2+i*.9)),Y(y-1.4),K*(1.1-i*.25),{a:.8-i*.2,r:clock*9+i});
    for(const b of this.bombs){const x=X(b.x),yy=Y(b.y),r=b.quick?0:Math.sin(this.t*1.7+b.ph)*.2;g.save();g.translate(x,yy);g.rotate(r);const u=K*1.05;
      if(!b.quick)g.drawImage(im('chute'),-u*1.5,-u*3.9,u*3,u*3.2);
      if(b.heal)g.drawImage(im('crate_repair'),-u,-u,u*2,u*2);else{g.fillStyle=b.quick?'#7a3aa8':RED;g.strokeStyle=INK;g.lineWidth=5;g.fillRect(-u*.85,-u*.75,u*1.7,u*1.6);g.strokeRect(-u*.85,-u*.75,u*1.7,u*1.6);g.fillStyle=YELLOW;g.fillRect(-u*.2,-u*.75,u*.4,u*1.6);g.fillRect(-u*.85,-u*.1,u*1.7,u*.34);g.beginPath();g.ellipse(-u*.4,-u*.95,u*.42,u*.24,.4,0,7);g.ellipse(u*.4,-u*.95,u*.42,u*.24,-.4,0,7);g.fill();g.stroke();pic('fire'+(Math.floor(clock*10)%3),0,-u*1.35,u*.8)}g.restore()}
    for(const s of this.shells){shellPic(s);g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=4;const x=X(s.w.x),y=Y(s.w.y);g.beginPath();g.moveTo(x-14,y);g.lineTo(x+14,y);g.moveTo(x,y-14);g.lineTo(x,y+14);g.stroke()}
    if(this.end&&this.alive()>1)text('Рассвет!',W/2,H*.35,64,YELLOW);
  }
}

function keg(x,y,r,rot=0){g.save();g.translate(X(x),Y(y));g.rotate(rot);const u=K*r;g.fillStyle='#d8402f';g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.ellipse(0,0,u,u,0,0,7);g.fill();g.stroke();g.lineWidth=4;g.beginPath();g.moveTo(-u*.95,-u*.35);g.lineTo(u*.95,-u*.35);g.moveTo(-u*.95,u*.35);g.lineTo(u*.95,u*.35);g.stroke();g.fillStyle=YELLOW;g.beginPath();g.moveTo(u*.15,-u*.55);g.lineTo(-u*.35,u*.1);g.lineTo(0,u*.1);g.lineTo(-u*.15,u*.55);g.lineTo(u*.35,-u*.1);g.lineTo(0,-u*.1);g.closePath();g.fill();g.restore()}

// ---- Пороховая дорога ----
class Powder extends Aim{
  constructor(){super();Object.assign(this,{wide:62,fire:true,a:.75,p:.35,reload:0,recoil:0,shots:8,used:0,shells:[],trail:null,t:0,over:0,won:0,gone:0,pos:{x:5.5,y:20}});
    this.st=[20.5,27,33.5,40].map((x,i)=>({x,y:this.ground(x),st:'up',i}));this.kegs=this.st.map(s=>({s,x:s.x,y:s.y+5.6,v:0,r:0,st:'up'}));this.gate=0}
  help(){return['Пороховая дорога','Скатите к воротам три бочки и взорвите их разом.','Попали в столб под бочкой: она упадёт и покатится к воротам. Попали в саму бочку: она взорвётся зря. Когда у ворот лежат три, стреляйте в них.']}
  piled(){return this.kegs.filter(k=>k.st==='pile').length}
  status(){return`у ворот <b>${this.piled()} / 3</b><i></i>снарядов <b>${this.shots}</b>`}
  ground(x){const p=[[-2,20],[9.5,20],[11.5,16],[16,15.6],[46,8.6],[70,8.5]];for(let i=1;i<p.length;i++)if(x<=p[i][0]){const q=(x-p[i-1][0])/(p[i][0]-p[i-1][0]);return p[i-1][1]+(p[i][1]-p[i-1][1])*q}return 8.5}
  shoot(){if(this.reload>0||!this.shots||this.over)return;this.shells.push(this.muzzle());this.shots--;this.used++;this.reload=.8}
  blow(k){k.st='gone';boom(k.x,k.y,3,true)}
  hit(x,y){boom(x,y,2);
    if(this.kegs.some(k=>k.st==='pile'&&Math.hypot(k.x-x,k.y-y)<3)){const p=this.kegs.filter(k=>k.st==='pile'),n=p.length;p.forEach(k=>this.blow(k));if(n>=3){this.won=n;this.gate=.01;boom(54,12,6,true);note('Ворота снесло!',52,19)}else note('Мало пороха',50,15,RED)}
    for(const k of this.kegs)if(k.st==='up'&&Math.hypot(k.x-x,k.y-y)<1.9){this.blow(k);k.s.st='down';note('Впустую',k.x,k.y+3,RED)}else if(k.st==='roll'&&Math.hypot(k.x-x,k.y-y)<2.2)this.blow(k);
    for(const s of this.st)if(s.st==='up'&&Math.abs(s.x-x)<2.2&&y<s.y+4.3){s.st='down';const k=this.kegs[s.i];if(k.st==='up'){k.st='roll';k.v=2;note('Покатилась!',s.x,s.y+8)}}}
  step(dt){this.t+=dt;this.reload=Math.max(0,this.reload-dt);this.recoil=Math.max(0,this.recoil-dt*4);if(this.gate)this.gate+=dt;
    this.fly(dt,s=>{const k=this.kegs.find(k=>k.st!=='gone'&&Math.hypot(k.x-s.x,k.y-s.y)<1.35),l=this.st.find(q=>q.st==='up'&&Math.abs(q.x-s.x)<.75&&s.y<q.y+4.6),d=!this.gate&&s.x>53&&s.x<58&&s.y<17;if(k||l||d||s.y<=this.ground(s.x)){this.hit(s.x,Math.max(s.y,this.ground(s.x)));return true}});
    for(const k of this.kegs)if(k.st==='roll'){const sl=(this.ground(k.x-.5)-this.ground(k.x+.5));k.v=Math.min(13,k.v+sl*16*dt);k.x+=k.v*dt;k.r+=k.v*dt/1.1;const base=this.ground(k.x)+1.1;k.fall=(k.fall||0)-G*dt;k.y=Math.max(base,k.y+k.fall*dt);if(k.y===base)k.fall=0;const n=this.piled(),stop=51.3-n%3*2.15+(n===3?2.15:0);if(k.x>=stop){k.x=stop;k.st='pile';if(n===3)k.y=base+1.9}}
    const left=this.kegs.filter(k=>k.st==='up'||k.st==='roll').length+this.piled(),idle=!this.shells.length&&!this.kegs.some(k=>k.st==='roll');
    if(!this.over&&(this.gate>1.2||idle&&!this.gate&&(left<3||!this.shots&&this.reload<=0)))this.over=.01;if(this.over){this.over+=dt;if(this.over>1)return this.result()}}
  result(){const w=this.won>0;return{win:w,stars:[w,this.won===4,w&&this.used<=5],want:['Ворота снесены','Рванули все четыре бочки','Хватило пяти снарядов'],text:w?`Разом рванули ${this.won} бочки. Крепость открыта.`:'Пороха на ворота не хватило. Цельтесь ниже, в столб, а не в бочку.'}}
  draw(){backdrop('desert',9,-H*.06);
    for(const s of this.st){const x=X(s.x),y=Y(s.y),u=K;if(s.st==='up')for(const[c,w]of[[INK,18],['#a8683a',9]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x-u*.7,y+9);g.lineTo(x-u*.4,y-u*4.4);g.moveTo(x+u*.7,y+9);g.lineTo(x+u*.4,y-u*4.4);g.moveTo(x-u*1.2,y-u*4.45);g.lineTo(x+u*1.2,y-u*4.45);g.moveTo(x-u*.6,y-u*1.5);g.lineTo(x+u*.5,y-u*3);g.stroke()}else{g.fillStyle='#7a4a28';g.strokeStyle=INK;g.lineWidth=5;g.fillRect(x-u*1.6,y-u*.5,u*3.2,u*.5);g.strokeRect(x-u*1.6,y-u*.5,u*3.2,u*.5)}}
    const wall=(a,b)=>{g.fillStyle='#8a4a3a';g.strokeStyle=INK;g.lineWidth=6;g.fillRect(X(a),Y(17),X(b-a),K*10);g.strokeRect(X(a),Y(17),X(b-a),K*10);for(let q=a;q<b;q+=2){g.fillRect(X(q),Y(18.2),K*1.2,K*1.3);g.strokeRect(X(q),Y(18.2),K*1.2,K*1.3)}};wall(57.6,66);
    const q=clamp(this.gate,0,1);g.save();g.translate(X(54.6+q*4),Y(8.4+Math.sin(q*3.1)*5));g.rotate(q*1.5);g.globalAlpha=1-q*.8;g.fillStyle='#7a4a28';g.lineWidth=6;g.strokeStyle=INK;g.fillRect(-K*1.4,-K*8,K*2.8,K*8);g.strokeRect(-K*1.4,-K*8,K*2.8,K*8);for(let i=1;i<4;i++){g.fillStyle='#5b6070';g.fillRect(-K*1.4,-K*2*i-4,K*2.8,14);g.strokeRect(-K*1.4,-K*2*i-4,K*2.8,14)}g.restore();
    tank('Bastion',61,17.2,null,.9,0,0,-1);land(x=>this.ground(x),'#cf5f2f','#5a1f1c',-1,this.wide+1);pic('desert_p0',X(2),Y(19.9),K*2.4,{foot:true});
    this.kegs.forEach(k=>k.st!=='gone'&&keg(k.x,k.y,1.1,k.r));tank(hero(),this.pos.x,this.pos.y,this.a,1,0,this.recoil);this.drawTrail();if(!this.over&&!this.gate)this.dots();this.shells.forEach(shellPic);
    if(this.piled()>=3&&!this.gate)text('Теперь по бочкам у ворот!',W/2,H*.24,42,YELLOW)}
}

// ---- Тонкий лёд ----
class Ice extends Aim{
  constructor(){super();Object.assign(this,{wide:60,fire:true,a:.75,p:.55,reload:0,recoil:0,shots:99,used:0,hitMe:0,shells:[],trail:null,t:0,over:0,top:8,x0:5,turn:'me',fuel:7,dir:0,wait:0,who:0,round:0,err:.17});
    this.ice=Array(25).fill(3);this.pos={x:12,y:8};this.foes=[{x:39,y:8,a:2.4,look:'Hopper'},{x:49,y:8,a:2.4,look:'Hopper'}];this.me=this.pos}
  help(){return['Тонкий лёд','Утопите обоих близнецов. Ломайте лёд под ними, а сами держитесь на целом.','Прочности нет ни у кого: важно только, на чём вы стоите. Перед выстрелом отъезжайте кнопками ◀ ▶ с треснувшего льда. Двое ходят по очереди.']}
  status(){return this.over?'':this.turn==='me'?`<b>Ваш ход</b><i></i>топливо <span class="bar"><u style="width:${this.fuel/7*100}%"></u></span>`:'Ход соперника'}
  tools(){return this.turn==='me'&&!this.shells.length?[['left','◀',1],['right','▶',1]]:[]}
  hold(id,on){this.dir=on?id==='left'?-1:1:0}
  tile(x){return Math.floor((x-this.x0)/2)}
  hp(x){return this.ice[this.tile(x)]||0}
  shoot(){if(this.turn!=='me'||this.shells.length||this.over||this.me.sink)return;this.shells.push(this.muzzle());this.used++;this.turn='fly';this.dir=0}
  hit(s){const x=s.x;boom(x,this.top,2.8,true);this.ice=this.ice.map((h,i)=>{const d=Math.abs(this.x0+i*2+1-x);return Math.max(0,h-(d<1.7?2:d<3.6?1:0))});
    for(const t of[this.me,...this.foes])if(!t.sink&&Math.abs(t.x-x)<3.4){const k=Math.sign(t.x-x||1)*(3.6-Math.abs(t.x-x))*.8;t.to=clamp(t.x+k,this.x0+.5,this.x0+49.5);if(t===this.me&&s.foe)this.hitMe++}}
  step(dt){this.t+=dt;this.recoil=Math.max(0,this.recoil-dt*4);
    this.fly(dt,s=>{const b=this.foes.find(f=>!f.sink&&Math.hypot(f.x-s.x,f.y+1.4-s.y)<1.6),m=s.foe&&!this.me.sink&&Math.hypot(this.me.x-s.x,this.me.y+1.4-s.y)<1.6;if(!s.foe&&b||m||s.y<=this.top&&this.hp(s.x)>0){this.hit(s);return true}if(s.y<this.top-1){fx.push({k:'smoke',x:s.x,y:7,vx:0,vy:4,s:2,t:0,life:.6});return true}});
    for(const t of[this.me,...this.foes]){if(t.to!==undefined){const d=t.to-t.x;t.x+=clamp(d,-9*dt,9*dt);if(Math.abs(d)<.1)t.to=undefined}
      if(!t.sink&&this.hp(t.x)<=0){t.sink=.01;note(t===this.me?'Вы провалились':'Буль!',t.x,13,t===this.me?RED:YELLOW)}if(t.sink){t.sink+=dt;t.y=this.top-t.sink*3.2}}
    if(this.over){this.over+=dt;return this.over>1.5?this.result():null}
    if(this.me.sink||this.foes.every(f=>f.sink)){this.over=.01;return}
    if(this.turn==='me'){if(this.dir&&this.fuel>0){const nx=this.me.x+this.dir*5*dt;if(this.hp(nx+this.dir*.3)>0){this.me.x=nx;this.fuel=Math.max(0,this.fuel-5*dt)}}}
    else if(this.turn==='fly'){if(!this.shells.length&&this.me.to===undefined&&this.foes.every(f=>f.to===undefined)){this.turn='foe';this.wait=.7;this.who=(this.who+1)%2;if(this.foes[this.who].sink)this.who=1-this.who;const f=this.foes[this.who];if(!f.sink)f.to=this.flee(f)}}
    else if(this.turn==='foe'){const f=this.foes[this.who];if(f.sink){this.turn='me';this.fuel=7;return}if(f.to!==undefined)return;this.wait-=dt;if(this.wait<0){this.aimFoe(f);this.turn='back'}}
    else if(!this.shells.length&&this.me.to===undefined){this.turn='me';this.fuel=7;this.round++}}
  // Соперник ищет рядом лёд покрепче, до которого можно доехать.
  flee(f){let best=f.x,v=-9;for(const s of[-1,1])for(let d=0;d<=5;d+=1){const x=f.x+s*d;if(this.hp(x)<=0)break;if(this.foes.some(o=>o!==f&&!o.sink&&Math.abs(o.x-x)<4)||Math.abs(this.me.x-x)<9)continue;const q=this.hp(x)*2+(this.hp(x-2)+this.hp(x+2))*.7-d*.15+Math.random()*.8;if(q>v){v=q;best=x}}return best}
  aimFoe(f){const bx=f.x-1,by=f.y+2.46,a=.7+Math.random()*.3,dx=bx-this.me.x-2.2*Math.cos(a),dy=this.top-by-2.2*Math.sin(a),v=Math.sqrt(G*dx*dx/(2*Math.cos(a)**2*Math.max(.5,dx*Math.tan(a)-dy))),e=()=>(Math.random()+Math.random()-1)*this.err,v2=v*(1+e()),a2=a+e()*.5;f.a=Math.PI-a2;this.shells.push({x:bx-Math.cos(a2)*2.2,y:by+Math.sin(a2)*2.2,vx:-Math.cos(a2)*v2,vy:Math.sin(a2)*v2,foe:1});fx.push({k:'smoke',x:bx-2,y:by+1.5,vx:-1,vy:1,s:1.6,t:0,life:.5})}
  result(){const w=!this.me.sink;return{win:w,stars:[w,w&&this.used<=6,w&&this.hitMe<2],want:['Оба близнеца в воде','Не больше шести выстрелов','Вас задели не больше раза'],text:w?`Близнецы уплыли. Выстрелов: ${this.used}.`:'Лёд под вами кончился. После каждого взрыва отъезжайте на целую льдину.'}}
  draw(){backdrop('winter',12,-H*.02);const w=Y(this.top-1.1);
    for(const f of this.foes)if(f.sink)tank(f.look,f.x,f.y,f.a===undefined?null:Math.PI-f.a,.95,Math.min(.5,f.sink*.4),0,-1);if(this.me.sink)tank(hero(),this.me.x,this.me.y,this.a,.95,-Math.min(.5,this.me.sink*.4));
    g.fillStyle='rgba(58,120,200,.88)';g.fillRect(0,w,W,H);g.fillStyle='rgba(190,225,255,.7)';for(let i=0;i<14;i++)g.fillRect(X((i*4.7+Math.sin(clock*.8+i)*.8)%62),w+20+(i%4)*34,K*2,5);
    this.ice.forEach((h,i)=>{if(!h)return;const x=X(this.x0+i*2),y=Y(this.top)+Math.sin(clock*1.5+i*.4)*2,u=K*2;g.fillStyle=['','#8fc0ee','#bfe0fb','#eef7ff'][h];g.strokeStyle=INK;g.lineWidth=4;g.beginPath();g.moveTo(x+1,y);g.lineTo(x+u-1,y);g.lineTo(x+u*.86,y+K*(.7+h*.45));g.lineTo(x+u*.2,y+K*(.6+h*.45));g.closePath();g.fill();g.stroke();if(h<3){g.lineWidth=3;g.strokeStyle='#2a4f86';g.beginPath();g.moveTo(x+u*.3,y);g.lineTo(x+u*.45,y+K*.5);g.lineTo(x+u*.35,y+K);if(h<2){g.moveTo(x+u*.7,y);g.lineTo(x+u*.6,y+K*.6);g.moveTo(x+u*.45,y+K*.5);g.lineTo(x+u*.75,y+K*.8)}g.stroke()}});
    for(const f of this.foes)if(!f.sink)tank(f.look,f.x,f.y,Math.PI-f.a,.95,0,0,-1);if(!this.me.sink)tank(hero(),this.me.x,this.me.y,this.a,.95,0,this.recoil);
    this.drawTrail();if(this.turn==='me'&&!this.over)this.dots();this.shells.forEach(shellPic)}
}

// ---- Угон ----
class Heist extends Aim{
  constructor(){super();Object.assign(this,{wide:62,fire:true,a:.6,p:.4,reload:0,recoil:0,shots:99,used:0,shells:[],trail:null,t:0,over:0,limit:90,pos:{x:4.2,y:18},kind:'dirt',bot:{x:10.5,hp:3,flash:0,vy:0},guns:[{x:47,hp:2,cd:2}],bolts:[]});
    this.h=[];for(let i=0;i<=248;i++){const x=i/4;let y=9+Math.sin(x*.35)*.35;if(x<7)y=18;else if(x<9)y=18-(x-7)*4.5;if(x>17&&x<22)y=4.6;if(x>28&&x<30.6)y=14;if(x>37&&x<42.5)y=4.2;if(x>43.5&&x<51)y=9+1.6*Math.min(1,Math.min(x-43.5,51-x)/2);this.h.push(y)}this.bot.y=this.at(10.5)}
  help(){return['Угон','Проведите робота через свалку к выходу за 90 секунд.','Робот едет сам. Землёй засыпайте ямы, снарядом сносите стены и пушку. Взрыв рядом с роботом его ранит, а земля нет.']}
  status(){return`робот ${'<b>♥</b>'.repeat(this.bot.hp)}<i></i><b>${Math.max(0,Math.ceil(this.limit-this.t))}</b> с`}
  tools(){return[['dirt','Земля',0,this.kind==='dirt'],['blast','Снаряд',0,this.kind==='blast']]}
  tool(id){this.kind=id}
  at(x){const q=clamp(x*4,0,247.99),i=q|0;return this.h[i]+(this.h[i+1]-this.h[i])*(q-i)}
  shoot(){if(this.reload>0||this.over)return;this.shells.push(this.muzzle({dirt:this.kind==='dirt'}));this.used++;this.reload=.75}
  hit(s){const{x,y}=s;if(s.dirt){for(let i=0;i<8;i++)fx.push({k:'bit',x,y,vx:rnd(-6,6),vy:rnd(2,8),s:rnd(.3,.7),t:0,life:.6,r:0,c:'#7a5a86'});this.h=this.h.map((h,i)=>{const d=Math.abs(i/4-x);return i>=36&&d<3.5?Math.max(h,Math.min(9.1,h+3.2*Math.min(1,1.7*Math.cos(d/3.5*1.57)))):h})}
    else{boom(x,y,2.8,true);this.h=this.h.map((h,i)=>{const d=Math.abs(i/4-x);return i>=36&&d<2.6?Math.max(Math.min(h,8),Math.min(h,y-Math.sqrt(6.76-d*d)*(h-y>1.5||y>11.5?1.5:.55))):h});for(const t of this.guns)if(t.hp>0&&Math.abs(t.x-x)<3.2){t.hp=0;note('Пушка разбита',t.x,16)}if(Math.hypot(this.bot.x-x,this.bot.y+1-y)<3.2)this.hurt()}}
  hurt(){this.bot.hp--;this.bot.flash=.4;note('Ай!',this.bot.x,this.bot.y+5,RED)}
  step(dt){this.t+=dt;this.reload=Math.max(0,this.reload-dt);this.recoil=Math.max(0,this.recoil-dt*4);const b=this.bot;b.flash=Math.max(0,b.flash-dt);
    this.fly(dt,s=>{const t=this.guns.find(t=>t.hp>0&&Math.hypot(t.x-s.x,this.at(t.x)+1.2-s.y)<1.6);if(t||s.y<=this.at(s.x)){this.hit(s);return true}});
    if(this.over){this.over+=dt;return this.over>1.1?this.result():null}
    const up=this.at(b.x+.9)-b.y;b.stuck=up>1.7;if(this.t>4&&!b.stuck&&b.y-this.at(b.x)<.4)b.x+=1.75*dt;const gy=this.at(b.x);if(b.y>gy+.05){b.vy-=G*dt;b.y=Math.max(gy,b.y+b.vy*dt)}else{b.vy=0;b.y+=Math.min(gy-b.y,9*dt)}
    for(const t of this.guns)if(t.hp>0&&Math.abs(t.x-b.x)<15&&t.x>b.x&&b.y>7.2){t.cd-=dt;if(t.cd<0){t.cd=3;this.bolts.push({x:t.x-1.5,y:this.at(t.x)+1.6})}}
    for(const q of this.bolts){const dx=b.x-q.x,dy=b.y+1.2-q.y,d=Math.hypot(dx,dy);q.x+=dx/d*11*dt;q.y+=dy/d*11*dt;if(d<1){q.dead=1;boom(q.x,q.y,1.4);this.hurt()}else if(q.y<this.at(q.x)){q.dead=1;boom(q.x,q.y,1)}}this.bolts=this.bolts.filter(q=>!q.dead);
    if(b.hp<=0||this.t>this.limit||b.x>57)this.over=.01}
  result(){const w=this.bot.x>57;return{win:w,stars:[w,w&&this.bot.hp===3,w&&this.t<45],want:['Робот на свободе','Ни царапины','Быстрее 45 секунд'],text:w?`Робот уехал со свалки за ${Math.round(this.t)} с.`:this.bot.hp<=0?'Робот сломался. Берегите его от взрывов и сбейте пушку заранее.':'Время вышло. Засыпайте яму заранее, пока робот едет.'}}
  draw(){backdrop('night',7,-H*.04);pic('night_p1',X(33.5),Y(9),K*7,{foot:true,a:.8});pic('night_p5',X(53),Y(8.8),K*3,{foot:true});
    for(const t of this.guns){const x=X(t.x),y=Y(this.at(t.x));if(t.hp>0){pic('turret_base',x,y+4,K*2.4,{foot:true});pic('turret_gun',x-K*.2,y-K*1.7,K*2.9,{flip:true,r:-.1})}}
    const b=this.bot;if(b.flash)g.filter='brightness(1.8)';pic('robot',X(b.x),Y(b.y)+(b.stuck?0:Math.abs(Math.sin(clock*8))*-5),K*2.5,{foot:true});g.filter='none';if(b.stuck)text('!',X(b.x),Y(b.y+4.4)+Math.sin(clock*7)*6,48,YELLOW);
    land(x=>this.at(x),'#6b5490','#1e1433',-1,this.wide+1);pic('night_p4',X(59),Y(this.at(59)),K*2.6,{foot:true});text('Выход',X(58.8),Y(14),30);
    this.bolts.forEach(q=>{g.fillStyle='#ff7ad0';g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.arc(X(q.x),Y(q.y),K*.45,0,7);g.fill();g.stroke()});
    tank(hero(),this.pos.x,this.pos.y,this.a,.95,0,this.recoil);this.drawTrail();if(!this.over)this.dots();for(const s of this.shells)if(s.dirt){g.fillStyle='#8a6a9a';g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.arc(X(s.x),Y(s.y),K*.7,0,7);g.fill();g.stroke()}else shellPic(s)}
}

// ---- Осада храма ----
const BUILD={wall:['Стена','держит машины на месте'],mine:['Две мины','взрываются под машиной'],turret:['Турель','стреляет сама']};
class Siege{
  constructor(road={}){Object.assign(this,{road,wide:52,a:.2,recoil:0,reload:0,shells:[],cars:[],built:[],gate:10,wave:0,state:'build',left:1+(road.fuse?1:0),t:0,over:0,best:0,queue:[],next:0,pick:'turret',boar:road.boomer?{x:14,st:'wait'}:null})}
  help(){return['Осада храма','Удержите ворота три волны.','Перед волной выберите постройку и нажмите на дорогу, где её поставить. Потом нажимайте на машины, танк стреляет сам. Берите упреждение: снаряд летит по дуге.'+(this.road.boomer?' Бумер таранит первые машины каждой волны.':'')+(this.road.fuse?' Порох из крепости даёт вторую постройку перед каждой волной.':'')]}
  status(){return`ворота <b>${Math.max(0,this.gate)}</b><i></i>волна <b>${Math.min(3,this.wave+1)} / 3</b>`}
  tools(){return this.state==='build'&&!this.over?Object.entries(BUILD).map(([k,v])=>[k,v[0],0,this.pick===k]):[]}
  tool(id){this.pick=id}
  ground(x){return x<8?15:x<13?15-(x-8)*1.6:7+Math.sin(x*.3)*.5}
  down(p){const w=toWorld(p);if(this.over)return;
    if(this.state==='build'){const x=clamp(w.x,18,44);if(this.built.some(b=>b.hp>0&&Math.abs(b.x-x)<3)){note('Тут занято',x,12,RED);return}
      if(this.pick==='mine')this.built.push({k:'mine',x:x-1.6,hp:1},{k:'mine',x:x+1.6,hp:1});else this.built.push({k:this.pick,x,hp:this.pick==='wall'?6:4,cd:1});boom(x,this.ground(x),1.2);if(--this.left<=0)this.go();return}
    if(this.reload>0)return;const f={x:6,y:17.4},T=Math.max(.12,Math.hypot(w.x-f.x,w.y-f.y)/38),vx=(w.x-f.x)/T,vy=(w.y-f.y)/T+G*T/2;this.a=Math.atan2(vy,vx);this.shells.push({x:f.x,y:f.y,vx,vy});this.reload=.85;this.recoil=1}
  move(){}up(){}
  go(){this.state='wave';this.next=1;this.queue=['tttttt','tfttfttfttft','tfthtfttfhtftfthtf'][this.wave].split('').map(k=>({t:'truck',f:'fast',h:'heavy'})[k]);if(this.boar){this.boar.st='wait';this.boar.n=0}this.gap=[1.4,1.05,.95][this.wave]}
  harm(c,d){c.hp-=d;c.flash=.15;if(c.hp<=0&&!c.dead){c.dead=1;boom(c.x,this.ground(c.x)+1,2.2);return 1}return 0}
  hit(x,y){boom(x,y,2.5);let n=0;for(const c of this.cars)if(!c.dead&&Math.hypot(c.x-x,this.ground(c.x)+1.2-y)<2.6)n+=this.harm(c,1);if(n>1)note('×'+n,x,y+3);this.best=Math.max(this.best,n)}
  step(dt){this.t+=dt;this.reload=Math.max(0,this.reload-dt);this.recoil=Math.max(0,this.recoil-dt*4);
    for(const s of this.shells)for(let i=0;i<4&&!s.dead;i++){const h=dt/4;s.x+=s.vx*h;s.y+=s.vy*h;s.vy-=G*h;if(s.y<=this.ground(s.x)||this.cars.some(c=>!c.dead&&Math.hypot(c.x-s.x,this.ground(c.x)+1.2-s.y)<1.4)){s.dead=1;this.hit(s.x,s.y)}}this.shells=this.shells.filter(s=>!s.dead);
    if(this.over){this.over+=dt;return this.over>1.3?this.result():null}
    if(this.state==='build')return;
    this.next-=dt;if(this.queue.length&&this.next<0){const k=this.queue.shift();this.cars.push({k,x:55,hp:k==='heavy'?4:k==='fast'?1:2,v:k==='heavy'?2.4:k==='fast'?6.4:4.2,cd:0});this.next=this.gap*rnd(.8,1.2)}
    for(const c of this.cars){c.flash=Math.max(0,(c.flash||0)-dt);if(c.dead)continue;const w=this.built.find(b=>b.hp>0&&b.k!=='mine'&&c.x-b.x>0&&c.x-b.x<2.6),m=this.built.find(b=>b.k==='mine'&&b.hp>0&&Math.abs(c.x-b.x)<1);
      if(m){m.hp=0;boom(m.x,this.ground(m.x)+.5,3,true);for(const o of this.cars)if(!o.dead&&Math.abs(o.x-m.x)<3.2)this.harm(o,3);continue}
      if(w){c.cd-=dt;if(c.cd<0){c.cd=1;w.hp-=c.k==='heavy'?2:1;fx.push({k:'smoke',x:w.x+1,y:this.ground(w.x)+1.5,vx:0,vy:2,s:1,t:0,life:.4});if(w.hp<=0)boom(w.x,this.ground(w.x)+1,2)}continue}
      if(this.cars.some(o=>o!==c&&!o.dead&&o.x<c.x&&c.x-o.x<2.4&&o.v<c.v&&o.cd>0))continue;c.x-=c.v*dt;
      if(c.x<14){c.dead=1;c.in=1;this.gate-=c.k==='heavy'?4:1;boom(13,8.5,2.6,true);note('Ворота!',14,13,RED)}}
    for(const b of this.built)if(b.k==='turret'&&b.hp>0){b.cd-=dt;const c=this.cars.filter(c=>!c.dead&&c.x>b.x&&c.x-b.x<12).sort((a,q)=>a.x-q.x)[0];if(c&&b.cd<0){b.cd=2.4;b.fl=.15;fx.push({k:'boom',x:c.x,y:this.ground(c.x)+1.3,r:.8,t:0,life:.25});this.harm(c,1)}b.fl=Math.max(0,(b.fl||0)-dt)}
    const o=this.boar;if(o){if(o.st==='wait'){const c=this.cars.find(c=>!c.dead&&c.x-o.x<9&&c.x>o.x);if(c)o.st='run'}else if(o.st==='run'){o.x+=13*dt;const c=this.cars.find(c=>!c.dead&&Math.abs(c.x-o.x)<2.4);if(c){this.harm(c,4);note('Бумер!',c.x,13);if((o.n=(o.n||0)+1)%3===0)o.st='home'}else if(o.x>28)o.st='home'}else if(o.x>14)o.x-=6*dt;else o.st==='home'&&(o.st='rest')}
    this.cars=this.cars.filter(c=>!c.dead);
    if(this.gate<=0)this.over=.01;else if(!this.queue.length&&!this.cars.length){if(++this.wave>=3)this.over=.01;else{this.state='build';this.left=1+(this.road.fuse?1:0);note('Волна отбита',W/K/2,16,GREEN)}}}
  result(){const w=this.gate>0;return{win:w,stars:[w,this.gate>=8,w&&this.best>=2],want:['Храм выстоял','Ворота почти целы: 8 из 10','Две машины одним выстрелом'],text:w?`Три волны отбиты, у ворот осталось ${this.gate} из 10.`:`Ворота пали на волне ${this.wave+1}. Поставьте стену там, куда удобно стрелять.`}}
  draw(){backdrop('jungle',5,-H*.05);for(let i=0;i<5;i++){g.fillStyle=i%2?'#d8c98a':'#c4b06c';g.strokeStyle=INK;g.lineWidth=6;g.fillRect(-9,Y(15-i*2),X(8.4+i*1.15)+9,H);g.strokeRect(-9,Y(15-i*2),X(8.4+i*1.15)+9,H)}
    land(x=>x<13?6.6:this.ground(x),'#5fae5a','#1d4a35',-1,this.wide+1);const q=clamp(this.gate/10,0,1);g.fillStyle=q>.5?'#8a5a34':q>.2?'#6b3f28':'#4a2a20';g.lineWidth=6;g.fillRect(X(11.2),Y(12.4),K*2,K*5.6);g.strokeRect(X(11.2),Y(12.4),K*2,K*5.6);g.fillStyle=INK;g.fillRect(X(10.4),Y(14),K*3.6,16);g.fillStyle=GREEN;g.fillRect(X(10.4)+3,Y(14)+3,(K*3.6-6)*q,10);
    pic('jungle_p1',X(47),Y(6.8),K*5,{foot:true});pic('jungle_p2',X(1.6),Y(15),K*2.6,{foot:true});
    for(const b of this.built)if(b.hp>0){const x=X(b.x),y=Y(this.ground(b.x)-.1);if(b.k==='mine')pic('mine',x,y,K*2,{foot:true});else if(b.k==='turret'){pic('turret_base',x,y,K*2.4,{foot:true});pic('turret_gun',x+(b.fl?-6:0),y-K*1.8,K*2.9)}else for(let i=0;i<3;i++){g.fillStyle=['#a89468','#bba878','#cdbb8b'][i];g.strokeStyle=INK;g.lineWidth=5;if(b.hp>i*2){g.fillRect(x-K,y-K*1.3*(i+1),K*2,K*1.3);g.strokeRect(x-K,y-K*1.3*(i+1),K*2,K*1.3)}}}
    for(const c of this.cars){if(c.k==='truck')pic('truck',X(c.x),Y(this.ground(c.x)-.15)+Math.sin(clock*13+c.x)*1.5,K*3.7,{flip:true,foot:true});else tank(c.k==='fast'?'Hopper':'Bastion',c.x,this.ground(c.x),.1,c.k==='fast'?.6:1,0,0,-1);if(c.hp>1&&c.k==='heavy'){g.fillStyle=INK;g.fillRect(X(c.x-1.6),Y(this.ground(c.x)+5.6),K*3.2,12);g.fillStyle=RED;g.fillRect(X(c.x-1.6)+2,Y(this.ground(c.x)+5.6)+2,(K*3.2-4)*c.hp/4,8)}}
    if(this.boar)tank('Bastion',this.boar.x+2,this.ground(this.boar.x+2),.1,.8,0,0,this.boar.st==='home'?-1:1);
    tank(hero(),5,15,this.a,1,0,this.recoil);this.shells.forEach(shellPic);
    if(this.state==='build'&&!this.over){text(this.left>1?`Поставьте ${this.left} постройки`:'Поставьте постройку',W/2,H*.2,44,YELLOW);text(BUILD[this.pick][0]+' '+BUILD[this.pick][1],W/2,H*.2+48,28);for(const x of[20,26,32,38,44]){const y=Y(this.ground(x)+2.6)+Math.sin(clock*4+x)*6;g.fillStyle=YELLOW;g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.moveTo(X(x)-16,y);g.lineTo(X(x)+16,y);g.lineTo(X(x),y+22);g.closePath();g.stroke();g.fill()}}}
}

// ---- Лавина ----
class Avalanche extends Aim{
  constructor(){super();Object.assign(this,{wide:62,fire:true,a:.9,p:.6,reload:0,recoil:0,shots:5,used:0,shells:[],trail:null,t:0,over:0,roll:null,best:0,buried:0,pos:{x:6,y:7}});
    this.caps=[[56.5,1],[50.5,1],[44.5,1],[39,1]].map(([x])=>({x,on:1}));this.fences=[{x:53.4,on:1},{x:41.8,on:1}]}
  help(){return['Лавина','Засыпьте форт: лавина должна собрать хотя бы три козырька.','Лавина катится сверху и забирает снег по пути. Забор останавливает маленькую лавину, большая его ломает. Подумайте, что сбить первым.']}
  status(){return`лучшая лавина <b>${this.best} / 4</b><i></i>снарядов <b>${this.shots}</b>`}
  slope(x){return x<35?7:x>60?23.5:7+(x-35)*.66}
  ground(x){return x>=35?this.slope(x):x>25&&x<34?13:7}
  shoot(){if(this.reload>0||!this.shots||this.over||this.roll)return;this.shells.push(this.muzzle());this.shots--;this.used++;this.reload=.8}
  hit(x,y){boom(x,y,2);if(x>24&&x<34.6)return note('Стены держат',29,16,RED);
    for(const f of this.fences)if(f.on&&Math.abs(f.x-x)<1.7){f.on=0;note('Забор!',f.x,this.slope(f.x)+4);return}
    const c=this.caps.filter(c=>c.on&&Math.abs(c.x-x)<2.3).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];if(c&&!this.roll){c.on=0;this.roll={x:c.x,n:1,v:3};note('Пошла!',c.x,this.slope(c.x)+5)}}
  step(dt){this.t+=dt;this.reload=Math.max(0,this.reload-dt);this.recoil=Math.max(0,this.recoil-dt*4);
    this.fly(dt,s=>{const f=this.fences.some(f=>f.on&&Math.abs(f.x-s.x)<.5&&s.y<this.slope(f.x)+2.6),c=this.caps.some(c=>c.on&&Math.abs(c.x-s.x)<1.6&&s.y<this.slope(c.x)+2.2);if(f||c||s.y<=this.ground(s.x)){this.hit(s.x,Math.max(s.y,this.ground(s.x)));return true}});
    const r=this.roll;if(r){r.v=Math.min(15,r.v+9*dt);const x0=r.x;r.x-=r.v*dt;if(!calm)shake=Math.max(shake,.05*r.n);
      for(const c of this.caps)if(c.on&&c.x<x0&&c.x>=r.x){c.on=0;r.n++;note('×'+r.n,c.x,this.slope(c.x)+5)}
      for(const f of this.fences)if(f.on&&f.x<x0&&f.x>=r.x){if(r.n>=3){f.on=0;boom(f.x,this.slope(f.x)+1,2)}else{note('Застряла в заборе',f.x,this.slope(f.x)+5,RED);this.best=Math.max(this.best,0);this.roll=null;break}}
      for(let i=0;i<3;i++)if(Math.random()<.6)fx.push({k:'smoke',x:r.x+rnd(0,4),y:this.slope(r.x)+rnd(.5,2+r.n*.6),vx:-r.v*.5,vy:rnd(1,4),s:rnd(1.2,2+r.n*.5),t:0,life:.8});
      if(this.roll&&r.x<34){this.best=Math.max(this.best,r.n);this.buried=Math.max(this.buried,r.n);boom(33,12,3+r.n,true);note(r.n>2?'Форт засыпан!':'Маловато снега',30,19,r.n>2?YELLOW:RED);this.roll=null}}
    if(!this.over&&!this.roll&&!this.shells.length&&(this.buried>=3||!this.shots||this.caps.filter(c=>c.on).length<3)&&this.reload<=0)this.over=.01;if(this.over){this.over+=dt;if(this.over>1.2)return this.result()}}
  result(){const w=this.buried>=3;return{win:w,stars:[w,this.buried===4,w&&this.used<=2],want:['Форт засыпан','Лавина собрала все четыре козырька','Хватило двух снарядов'],text:w?`Лавина собрала ${this.buried} из 4 и накрыла форт по трубу.`:'Лавине не хватило снега. Верхний забор держит самый первый козырёк, начните с него.'}}
  draw(){backdrop('winter',5,-H*.05);land(x=>x<35?7:this.slope(x),'#c9dbfa','#5f82c4',-1,this.wide+1);
    g.strokeStyle='#f4f8ff';g.lineWidth=K*.7;g.lineCap='round';g.beginPath();for(let x=36;x<63;x+=1)x===36?g.moveTo(X(x),Y(this.slope(x)+.1)):g.lineTo(X(x),Y(this.slope(x)+.1));g.stroke();
    for(const x of[36.6,47.5,59.5])pic('winter_p0',X(x),Y(this.slope(x)-.3),K*2.2,{foot:true});
    const q=this.buried>=3?clamp(this.over*1.5,0,1):0;g.fillStyle='#6b5a6a';g.strokeStyle=INK;g.lineWidth=6;g.beginPath();g.moveTo(X(25),Y(6.8));g.lineTo(X(25),Y(14));for(let i=0;i<4;i++){const x=25+i*2.4;g.lineTo(X(x),Y(14));g.lineTo(X(x+1.2),Y(14));g.lineTo(X(x+1.2),Y(13));g.lineTo(X(x+2.4),Y(13))}g.lineTo(X(34.6),Y(6.8));g.closePath();g.fill();g.stroke();
    g.fillStyle='#4a3a4a';g.fillRect(X(28.4),Y(10.4),K*2.8,K*3.6);g.strokeRect(X(28.4),Y(10.4),K*2.8,K*3.6);pic('turret_base',X(27),Y(13),K*2,{foot:true});pic('turret_gun',X(26.6),Y(14.6),K*2.5,{flip:true});g.fillStyle='#4a3a4a';g.fillRect(X(32),Y(17),K*1.3,K*4);g.strokeRect(X(32),Y(17),K*1.3,K*4);
    if(q){g.fillStyle='#eef4ff';g.beginPath();g.moveTo(X(22),Y(6.8));g.quadraticCurveTo(X(25),Y(7+8*q),X(29),Y(7+7.4*q));g.quadraticCurveTo(X(33),Y(7+10*q),X(37),Y(8+3*q));g.lineTo(X(37),Y(6.8));g.closePath();g.fill();g.stroke()}
    for(const f of this.fences)if(f.on){const x=X(f.x),y=Y(this.slope(f.x)),h=K*2.6;g.fillStyle='#a8683a';for(const d of[-.7,0,.7]){g.fillRect(x+d*K-7,y-h,14,h+8);g.strokeRect(x+d*K-7,y-h,14,h+8)}g.fillRect(x-K*1.2,y-h*.7,K*2.4,12);g.strokeRect(x-K*1.2,y-h*.7,K*2.4,12)}
    for(const c of this.caps)if(c.on){const x=X(c.x),y=Y(this.slope(c.x)),w=K*2;g.fillStyle='#fff';g.beginPath();g.moveTo(x-w,y+4);g.quadraticCurveTo(x-w*1.3,y-w*.9,x-w*.2,y-w*1.05);g.quadraticCurveTo(x+w*.9,y-w*1.2,x+w*1.1,y-w*.1);g.closePath();g.fill();g.stroke();if(!this.over&&!this.roll){g.fillStyle=RED;g.beginPath();g.arc(x,y-w*.5,7+2*Math.sin(clock*5),0,7);g.fill()}}
    if(this.roll){const r=this.roll;for(let i=0;i<4+r.n;i++){const x=r.x+(i%4)*1.1,y=this.slope(Math.max(35,x))+.8+(i%3)*r.n*.4;g.fillStyle=i%2?'#fff':'#dfeaff';g.lineWidth=5;g.beginPath();g.arc(X(x),Y(y),K*(.8+r.n*.25),0,7);g.fill();g.stroke()}}
    tank(hero(),this.pos.x,this.pos.y,this.a,1,0,this.recoil);this.drawTrail();if(!this.over)this.dots();this.shells.forEach(shellPic)}
}

// ---- Извержение ----
class Eruption{
  constructor(){Object.assign(this,{wide:46,t:0,x:0,px:18,goal:290,lava:-24,shells:[],rocks:[],reload:0,recoil:0,a:.3,slow:0,hits:0,gold:0,next:4,out:0,lost:0});
    this.walls=[82,168,248].map(x=>({x,left:3,crack:rnd(2,7),full:3}));this.gems=[40,120,205].map(x=>({x,on:1}))}
  help(){return['Извержение','Пробейте три стены и уйдите от лавы.','Нажмите на цель, танк выстрелит сам. У стены бейте в светящуюся трещину, она каждый раз в новом месте. Камни сбивайте в воздухе, жёлтые самородки берите по пути выстрелом.']}
  status(){return`<span class="bar"><u style="width:${clamp(this.x/this.goal,0,1)*100}%"></u></span><i></i>лава в <b>${Math.max(0,Math.round(this.x-this.lava))} м</b>`}
  ground(x){return 6.5+Math.sin(x*.09)*.9+Math.sin(x*.037)*.8}
  tilt(x){return Math.atan2(this.ground(x+1.8)-this.ground(x-1.8),3.6)}
  sx(x){return x-this.x+this.px}
  down(p){if(this.reload>0||this.out||this.lost)return;const w=toWorld(p),f={x:this.x+1,y:this.ground(this.x)+2.6};let b=null,d=3.4;
    const c=[...this.rocks.map(o=>({o,x:o.x,y:o.y,vy:o.vy})),...this.gems.filter(o=>o.on).map(o=>({o,x:o.x,y:this.ground(o.x)+5.5})),...this.walls.filter(o=>o.left).map(o=>({o,x:o.x-1,y:this.ground(o.x)+o.crack}))];
    for(const q of c){const e=Math.hypot(this.sx(q.x)-w.x,q.y-w.y);if(e<(this.walls.includes(q.o)?1.9:d)){d=e;b=q}}
    const m=b?{x:b.x,y:b.y}:{x:w.x+this.x-this.px,y:w.y},T=Math.max(.08,Math.hypot(m.x-f.x,m.y-f.y)/56);if(b&&b.vy)m.y+=b.vy*T;
    this.a=Math.atan2(m.y-f.y+G*T*T/2,m.x-f.x);this.shells.push({x:f.x,y:f.y,vx:(m.x-f.x)/T,vy:(m.y-f.y)/T+G*T/2,T,o:b&&b.o,m});this.reload=.42;this.recoil=1}
  move(){}up(){}
  land(s){boom(this.sx(s.m.x),s.m.y,1.8);const o=s.o;if(this.walls.includes(o)&&o.left){o.left--;const k=o.crack;while(Math.abs(o.crack-k)<1.6)o.crack=rnd(1.6,7.4);if(!o.left){boom(this.sx(o.x),this.ground(o.x)+4,5,true);note('Проход открыт!',this.sx(o.x),16)}}
    for(const r of this.rocks)if(r===o||Math.hypot(r.x-s.m.x,r.y-s.m.y)<2.4)r.dead=1;for(const q of this.gems)if(q.on&&q===o){q.on=0;this.gold++;note('Самородок!',this.sx(q.x),15)}}
  step(dt){this.t+=dt;this.reload=Math.max(0,this.reload-dt);this.recoil=Math.max(0,this.recoil-dt*4);this.slow=Math.max(0,this.slow-dt);
    if(this.out){this.out+=dt;this.x+=8*dt;return this.out>1.5?this.result(true):null}if(this.lost){this.lost+=dt;return this.lost>1.3?this.result(false):null}
    const w=this.walls.find(w=>w.left),stop=w?w.x-13:1e9,v=this.slow?3:9.5;this.x=this.x<stop?Math.min(stop,this.x+v*dt):this.x;this.lava+=(5.6+this.t*.012)*dt;
    this.next-=dt;if(this.next<0){this.next=rnd(2.2,3.2);const T=2.2,ahead=this.x>=stop-.5?0:v*T;this.rocks.push({x:this.x+ahead+rnd(-1,1.6),y:this.ground(this.x+ahead)+2+24,vy:-24/T,r:rnd(0,6)})}
    for(const r of this.rocks){r.y+=r.vy*dt;r.r+=3*dt;if(!r.dead&&r.y<this.ground(r.x)+1.4){r.dead=1;boom(this.sx(r.x),r.y,2.4);if(Math.abs(r.x-this.x)<2.7){this.hits++;this.slow=1.7;note('Камень!',this.px,14,RED);this.lava+=1.5}}}this.rocks=this.rocks.filter(r=>!r.dead);
    for(const s of this.shells){s.T-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy-=G*dt;if(s.T<=0){s.dead=1;this.land(s)}}this.shells=this.shells.filter(s=>!s.dead);
    if(this.x-this.lava<2.5){this.lost=.01;boom(this.px,this.ground(this.x)+2,4,true)}else if(this.x>=this.goal)this.out=.01}
  result(w){return{win:w,stars:[w,w&&this.hits<=1,w&&this.gold===3],want:['Ушли от лавы','Поймали не больше одного камня','Собрали три самородка'],text:w?`Кузница позади. Камней поймали: ${this.hits}, самородков: ${this.gold}.`:'Лава догнала. У стены бейте только в трещину, лишний выстрел тратит время.'}}
  draw(){backdrop('lava',this.x*.6,-H*.06);const f=x=>this.ground(x+this.x-this.px);land(f,'#5a2c3e','#1d0d18',-1,this.wide+1);
    for(let i=Math.floor((this.x-this.px)/10);i<(this.x+34)/10;i++){const x=i*10+5;if(!this.walls.some(w=>Math.abs(w.x-x)<4))pic(['lava_p2','lava_p0','lava_p3','lava_p1'][(i%4+4)%4],X(this.sx(x)),Y(this.ground(x)-.1),K*2,{foot:true})}
    for(const w of this.walls){const x=X(this.sx(w.x)),y=Y(this.ground(w.x)-.3);if(x<-200||x>W+200)continue;g.strokeStyle=INK;g.lineWidth=6;if(!w.left){g.fillStyle='#4a2a34';for(const[a,b,c]of[[-1.4,1.2,1.1],[.4,.9,.8],[1.6,1.4,.7]]){g.beginPath();g.arc(x+a*K,y-b*K*.4,c*K,0,7);g.fill();g.stroke()}continue}
      for(let r=0;r<6;r++)for(let c=0;c<2;c++){g.fillStyle=(r+c)%2?'#7a4a3c':'#8f5a45';const o=r%2?-.5:0;g.fillRect(x+(c-1+o*.4)*K*1.5,y-(r+1)*K*1.5,K*1.5,K*1.5);g.strokeRect(x+(c-1+o*.4)*K*1.5,y-(r+1)*K*1.5,K*1.5,K*1.5)}
      const cx=X(this.sx(w.x-1)),cy=Y(this.ground(w.x)+w.crack);if(this.x>w.x-26){g.strokeStyle='#ffb52e';g.lineWidth=9;g.beginPath();g.moveTo(cx-K*.8,cy-K*.7);g.lineTo(cx,cy-K*.1);g.lineTo(cx-K*.3,cy+K*.3);g.lineTo(cx+K*.7,cy+K*.9);g.stroke();g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.arc(cx,cy,K*(1.5+.15*Math.sin(clock*7)),0,7);g.stroke()}}
    for(const q of this.gems)if(q.on)pic('ui_coin',X(this.sx(q.x)),Y(this.ground(q.x)+5.5)+Math.sin(clock*3)*6,K*2.2);
    for(const r of this.rocks){const x=X(this.sx(r.x));g.fillStyle='rgba(255,90,40,.35)';g.beginPath();g.ellipse(x,Y(this.ground(r.x)+.1),K*2,K*.5,0,0,7);g.fill();pic('fire'+(Math.floor(clock*9)%3),x,Y(r.y)-K*1.4,K*2.2);g.save();g.translate(x,Y(r.y));g.rotate(r.r);g.fillStyle='#6b4038';g.strokeStyle=INK;g.lineWidth=6;g.beginPath();for(let i=0;i<7;i++){const a=i*.9,z=K*(i%2?1.1:1.4);g.lineTo(Math.cos(a)*z,Math.sin(a)*z)}g.closePath();g.fill();g.stroke();g.restore()}
    if(!this.lost)tank(hero(),this.px,this.ground(this.x)+(this.out?0:Math.abs(Math.sin(clock*13))*.06),this.a,1,this.tilt(this.x),this.recoil);this.shells.forEach(s=>shellPic({...s,x:this.sx(s.x)}));
    const lx=this.sx(this.lava);if(lx>-4){const q=g.createLinearGradient(0,Y(13),0,H);q.addColorStop(0,'#ffd84a');q.addColorStop(.25,'#ff7a2a');q.addColorStop(1,'#a3241a');g.fillStyle=q;g.strokeStyle=INK;g.lineWidth=6;g.beginPath();g.moveTo(-20,H+20);g.lineTo(-20,Y(13));for(let i=0;i<=8;i++){const u=i/8;g.lineTo(X((lx+4)*u-4),Y(13-u*u*6+Math.sin(clock*4+i*1.3)*.5))}g.lineTo(X(lx),H+20);g.closePath();g.fill();g.stroke();if(Math.random()<.4)fx.push({k:'smoke',x:lx,y:9,vx:2,vy:4,s:1.6,t:0,life:.7})}
    if(this.x-this.lava<9&&!this.out)text('Лава рядом!',W/2,H*.2,44,YELLOW);if(this.out)text('Ушли!',W/2,H*.28,64,YELLOW)}
}

const GAMES={fort:Avalanche,erupt:Eruption,bridge:Bridge,chase:Chase,santa:Gifts,fuse:Powder,ice:Ice,robot:Heist,siege:Siege};
let hudText='',toolText='',road={};
function frame(now){
  raf=requestAnimationFrame(frame);const dt=Math.min(.04,(now-last)/1000||0);last=now;tick(dt);
}
function tick(dt){
  clock+=dt;let r=null;if(running)r=game.step(dt);
  shake=Math.max(0,shake-dt);g.setTransform(S*D,0,0,S*D,0,0);if(shake)g.translate(Math.sin(clock*90)*shake*22,Math.cos(clock*70)*shake*16);
  game.draw();drawFx(dt);const h=game.status();if(h!==hudText)hud.innerHTML=hudText=h;
  const q=running&&game.tools?game.tools():[],h2=q.map(t=>`<button data-t="${t[0]}" class="${t[3]?'on':''}${t[2]?' hold':''}">${t[1]}</button>`).join('');if(h2!==toolText)toolBox.innerHTML=toolText=h2;
  if(game.fire)fireBtn.disabled=!running||game.reload>0||!game.shots||game.turn!==undefined&&game.turn!=='me';
  if(r){running=false;toolBox.innerHTML=toolText='';finish(r)}
}
const stars=(r)=>r.want.map((w,i)=>`<li class="${r.stars[i]?'got':''}">${w}</li>`).join('');
let result=null;
function finish(r){
  result=r;fireBtn.hidden=true;
  say.innerHTML=`<h2>${r.win?'Победа':'Не вышло'}</h2><p>${r.text}</p><ul class="stars">${stars(r)}</ul><div class="row">${r.win?'<button class="go" data-a="map">На карту</button><button data-a="again">Ещё раз</button>':'<button class="go" data-a="again">Ещё раз</button><button data-a="quit">На карту</button>'}</div>`;say.hidden=false;
}
function load(id){
  game=new GAMES[id](road);game.id=id;fx=[];texts=[];shake=0;running=false;result=null;hudText='';size();
  const h=game.help();say.innerHTML=`<h2>${h[0]}</h2><p><b>${h[1]}</b></p><p>${h[2]}</p><div class="row"><button class="go" data-a="start">Начать</button><button data-a="quit">На карту</button></div>`;say.hidden=false;fireBtn.hidden=true;
}
function open(id,cb,way={}){done=cb;road=way;box.hidden=false;load(id);last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}
function close(win){toolBox.innerHTML=toolText='';cancelAnimationFrame(raf);box.hidden=true;const r=win?result:null;game=null;done&&done(r)}
box.addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
  if(a==='start'){say.hidden=true;running=true;fireBtn.hidden=!game.fire;cv.focus({preventScroll:true})}
  else if(a==='again')load(game.id);else if(a==='map')close(true);else close(false)});
cv.addEventListener('pointerdown',e=>{if(!running)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch{}game.down(pt(e))});
cv.addEventListener('pointermove',e=>{if(running&&e.buttons)game.move(pt(e))});
for(const k of['pointerup','pointercancel'])cv.addEventListener(k,()=>game&&game.up());
fireBtn.addEventListener('pointerdown',e=>{e.preventDefault();if(running)game.shoot()});
toolBox.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-t]');if(!b||!running)return;e.preventDefault();if(game.tool)game.tool(b.dataset.t);if(game.hold)game.hold(b.dataset.t,true)});
for(const k of['pointerup','pointercancel'])addEventListener(k,e=>{if(game&&game.hold&&e.target!==fireBtn)game.hold('',false)});
fireBtn.addEventListener('keydown',e=>{if(e.key==='Enter')game.shoot()});
addEventListener('keydown',e=>{if(box.hidden)return;if(e.key==='Escape')return close(false);if(!running)return;
  const t=game.tools?game.tools():[],mv={a:'left',d:'right','ф':'left','в':'right'}[e.key.toLowerCase()];if(game.hold&&mv)return game.hold(mv,true);if(game.tool&&t[+e.key-1])return game.tool(t[+e.key-1][0]);if(!game.fire)return;
  const d={ArrowUp:[.02,0],ArrowDown:[-.02,0],ArrowRight:[0,.012],ArrowLeft:[0,-.012]}[e.key];
  if(d){e.preventDefault();game.a=clamp(game.a+d[0],-.9,1.45);game.p=clamp(game.p+d[1],0,1)}else if(e.key===' '){e.preventDefault();game.shoot()}});
addEventListener('keyup',()=>game&&game.hold&&game.hold('',false));
return{open,GAMES,get game(){return game},tick,stop(){cancelAnimationFrame(raf)}};
})();
