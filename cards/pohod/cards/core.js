// Правила карточного боя. Без экрана: этот же файл гоняет sim.js в node.
(function(root){
const {CARDS,IDS,TANKS,HEROES,NUM,LADDER,HABITS,DEEDS,TIERS}=root.CardData;
const WORLD=64,N=512,Z=.85,VMAX=46,H=1/120,STEP=.32;
const R={hp:120,dmg:22,sharp:1.5,energy:3,gain:3,cap:7,hand:4,deck:7,stars:2,skills:3,parts:5,late:9};
// Как летит каждое оружие. v множитель скорости, fix постоянная скорость, g притяжение, wind снос.
const SHOT={
  shell:{},drill:{dmg:1.35},fire:{dmg:1.05},snow:{dmg:.72},hail:{},rocket:{dmg:1.55,blast:2.4,g:.45,v:1.25,wind:0},
  grenade:{dmg:1.5,blast:4.2,fuse:3},bomb:{dmg:1.65,blast:6,v:.82},volley:{dmg:.8,n:3},rail:{dmg:1.85,blast:1,g:0,fix:110,wind:0},
  air:{dmg:.2,blast:1.5},boom:{dmg:1.5,recall:20},magnet:{dmg:1.2},minigun:{dmg:.24,blast:.9,g:.25,fix:62,n:12,gap:.07},flame:{dmg:.33,blast:1.6,g:.3,fix:30,n:9,gap:.05,life:1.32},
  saw:{dmg:1.1},ball:{dmg:.75},anvil:{dmg:1.75},acid:{dmg:1.1},
  mini:{},sentry:{},meteor:{}
};
const hyp=(x,y)=>Math.sqrt(x*x+y*y),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),speedOf=p=>8+(VMAX-8)*p;
const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const BUILT=['wall','pad','turret','mine','fire','flak','tornado','oil','hive','geyser','totem','rink'];

// Что карта уровня lv уже умеет: ветки, повадки и сколько повадок сразу.
const learned=lv=>LADDER.slice(0,lv).reduce((o,q)=>({star:o.star||!!q.star,alt:o.alt||!!q.alt,slots:q.two?2:o.slots,habits:[...o.habits,...(q.habits||[])]}),{star:false,alt:false,slots:1,habits:[]});
// Убирает у стороны всё, до чего карты не доросли. cap: потолок уровня, например у лиги. Без cl всё открыто.
function trim(s,cap=99){
  if(!s.cl&&cap>=LADDER.length)return{stars:s.stars||[],hab:s.hab||{}};const level=k=>Math.min(cap,s.cl?s.cl[k]||1:LADDER.length),hab={};
  for(const k in s.hab||{}){const q=learned(level(k)),h=s.hab[k].filter(x=>q.habits.includes(x)).slice(0,q.slots);if(h.length)hab[k]=h}
  return{hab,stars:(s.stars||[]).filter(k=>learned(level(k.replace('+','')))[k.endsWith('+')?'alt':'star'])};
}
// Навыки на бой: свой навык героя и до R.skills всего, из каждого ряда не больше одного. Лишние отбрасываются с конца.
function squad(tank,list=[]){
  const rows=[(HEROES[tank]||{}).own||[],...TIERS],row=k=>rows.findIndex(q=>q.includes(k)),q=[...new Set(list)].filter(k=>row(k)>=0).sort((a,b)=>(row(a)>0)-(row(b)>0));
  return q.filter((k,i)=>q.findIndex(o=>row(o)===row(k))===i).slice(0,R.skills);
}
// side: {tank, deck: семь карт, stars: усиленные, lv: {gun,armor,engine,sight} уровни деталей 0..5,
// skills: ключи SKILLS, cl: {карта: уровень 1..7}, cap: потолок уровня, hab: {карта: [повадки]}}. Звезда 'rocket' включает первую ветку, 'rocket+' вторую (есть только у оружия).
class Battle{
  constructor(sides,arena,rnd,first=0,boss){
    this.rnd=rnd;this.arena=arena;this.boss=boss;this.G=arena==='moon'?15:27;this.wind=0;this.gust=0;this.items=[];this.shells=[];this.events=[];this.over=false;this.winner=-1;this.turn=0;this.round=1;this.lava=-9;this.uid=1;this.first=first;this.deeds=[{},{}];this.used=[new Set(),new Set()];this.turnCards=[[],[]];this.hpWas=[0,0];
    const L=this.land=new Float32Array(N+1),q=rnd()*6,peak=arena==='winter'?14:arena==='night'?6+rnd()*4:rnd()*7-1,w=arena==='winter'?6:4+rnd()*3,k=.22+rnd()*.2;
    for(let i=0;i<=N;i++){const x=i/N*WORLD;L[i]=8.5+1.4*Math.sin(x*k+q)+.7*Math.sin(x*.61+q*2)+peak*Math.exp(-(((x-32)/w)**2))}
    this.tanks=sides.map((s,i)=>{const spec=TANKS[s.tank],lv=Object.fromEntries(Object.entries(s.lv||{}).map(([k,v])=>[k,Math.min(v,R.parts)])),sk=new Set(squad(s.tank,s.skills)),own=trim(s,s.cap),has=(k,h)=>!!own.hab[k]&&own.hab[k].includes(h),mix=shuffle([...s.deck,spec.sign],rnd),hand=[...mix.filter(k=>has(k,'first')),...mix.filter(k=>!has(k,'first'))],hp=Math.round(spec.hp*(1+.01*(lv.armor||0))*10)/10+(boss&&i?30:0);
      return{i,look:s.tank,trait:spec.trait,sign:spec.sign,stars:new Set(own.stars),hab:own.hab,cap:sk.has('vault')?9:R.cap,skips:0,slow:0,jump:0,regen:0,spare:{},spikes:0,pow:1+.008*(lv.gun||0),tank:spec.fuel*(1+.042*(lv.engine||0)),sight:spec.sight*(1+.072*(lv.sight||0))*(sk.has('keen')?1.4:1),sk,ult:(HEROES[s.tank]||{}).ult,spy:sk.has('scout'),
        x:i?54:10,e:.8,p:.7,hp,max:hp,fuel:0,energy:R.energy-R.gain+(i===first?0:2)+(sk.has('stock')?2:0),hand:hand.slice(0,R.hand).map(id=>({id})),queue:hand.slice(R.hand),traps:[],frozen:false,fog:0,shot:null,flash:0,played:0,dealt:0,lift:0,air:0,streak:0,drove:0,boost:0,extra:0,shield:0,gust:0,heat:0,again:0,arrest:0,jail:0,broad:0,hunt:0,wet:0,acid:0,burn:0,drain:0,dive:0,auto:0,grudge:0,saved:0,gale:0}});
    if(arena==='night')this.gates();
    if(boss==='fort')for(const o of[{k:'wall',x:47,hp:2},{k:'wall',x:43,hp:2},{k:'turret',x:59,shots:99}])this.add({by:1,left:99,...o});
    if(boss==='vortex')this.add({k:'hole',by:1,x:32,y:Math.min(23,this.ground(32)+9),left:99});
    this.side=first;this.begin();
  }
  // У всех построек и снарядов одинаковый набор полей: так прогоны идут вдвое быстрее.
  add(o){this.items.push(Object.assign({id:this.uid++,k:'',by:0,left:99,x:undefined,y:undefined,hp:0,shots:0,twice:0,sign:0,ax:0,ay:0,bx:0,by2:0,gate:0,dead:0},o))}
  alt(i,id){return i>=0&&this.tanks[i].stars.has(id+'+')}
  star(i,id){return i>=0&&this.tanks[i].stars.has(id)}
  // Число карты с учётом ветки владельца.
  n(i,id,key){const q=NUM[id];if(!q)return undefined;if(i>=0){const w=this.tanks[i].stars,v=w.has(id)?q.star:w.has(id+'+')?q.alt:null;if(v&&v[key]!==undefined)return v[key]}return q[key]}
  // Дело карты сделано.
  deed(i,id){if(i>=0&&id){this.deeds[i][id]=(this.deeds[i][id]||0)+1;this.emit('deed',{side:i,id})}}
  habit(t,id,h){const q=t.hab[id];return!!q&&q.includes(h)}
  ground(x){const t=clamp(x/WORLD*N,0,N-.001),i=t|0;return this.land[i]+(this.land[i+1]-this.land[i])*(t-i)}
  tilt(x){return Math.atan2(this.ground(x+1.8*Z)-this.ground(x-1.8*Z),3.6*Z)}
  feet(i){const t=this.tanks[i];return this.ground(t.x)+t.lift}
  lean(i){return this.tanks[i].lift?0:this.tilt(this.tanks[i].x)}
  face(i){return this.tanks[i].x<this.tanks[1-i].x?1:-1}
  pivot(i){const t=this.tanks[i],r=this.lean(i),c=Math.cos(r),s=Math.sin(r),x=.9*this.face(i)*Z,h=2.5*Z;return{x:t.x+x*c-h*s,y:this.feet(i)+x*s+h*c}}
  center(i){return{x:this.tanks[i].x,y:this.feet(i)+1.4*Z}}
  cost(c,side){const s=side===undefined?null:this.tanks[side].sk,k=CARDS[c.id];return c.free||c.id==='leap'&&s&&s.has('spring')?0:Math.max(0,((side===undefined?undefined:this.n(side,c.id,'cost'))??k.cost)-(c.stolen&&c.id!=='tick'?1:0)-(s&&(k.group==='trap'&&s.has('sly')||c.id==='trade'&&s.has('circuit'))?1:0))}
  emit(k,o){this.events.push({k,...o})}
  // ---- Кураж ----
  // Копится до 100. shot: за один выстрел засчитывается только лучшее попадание.
  gain(i,key,n,shot){const t=this.tanks[i];if(key&&t.ult!==key||t.heat>=100||this.over)return;if(shot){const d=Math.max(0,n-this.shotHeat);this.shotHeat=Math.max(this.shotHeat,n);n=d}t.heat=Math.min(100,t.heat+n*(t.sk.has('temper')?1.33:1));if(t.heat>=100)this.emit('heat',{side:i})}
  ult(side){const t=this.tanks[side],f=this.tanks[1-side];if(this.phase!=='act'||side!==this.side||this.over||t.heat<100||!t.ult)return false;t.heat=t.sk.has('ember')?35:0;if(t.sk.has('bounty'))t.energy=Math.min(t.cap,t.energy+2);if(t.sk.has('mend')){t.hp=Math.min(t.max,t.hp+12);this.emit('heal',{side})}this.emit('ult',{side,id:t.ult,x:t.x,y:this.feet(side)+2});
    switch(t.ult){
      case'hunter':t.hunt=1;t.trace=true;break;
      case'ram':{const F=this.face(side);this.shove(f.i,F,12);this.emit('ram',{side,x:f.x,y:this.feet(f.i)+1.5});this.hurt(f.i,18,side,'ram');break}
      case'again':t.again=1;break;
      case'arrest':{f.arrest=1;const n=Math.min(2,Math.max(0,f.energy));f.energy-=n;t.energy=Math.min(t.cap,t.energy+n);break}
      case'stars':for(let i=0;i<7;i++)this.shells.push({...this.blank(side,'skybomb'),x:clamp(f.x+(i-3)*2.2+(this.rnd()-.5)*2-4,1,WORLD-1),y:34+i*2,vx:4,vy:-30,w:0,wait:.9+i*.13,dmg:11*t.pow,blast:3,age:1,back:1,free:1});this.phase='ult';break;
      case'broad':t.broad=1;break;
      case'surge':t.energy=Math.min(t.cap,t.energy+4);for(const c of t.hand)if(!c.stolen)t.queue.push(c.id);t.hand=t.hand.map(()=>({id:t.queue.shift()}));break;
    }return true}
  gates(){this.items=this.items.filter(i=>!i.gate);const a=9+this.rnd()*5,b=9+this.rnd()*5;this.add({k:'portal',gate:1,by:-1,left:99,ax:20+this.rnd()*5,ay:this.ground(22)+a,bx:39+this.rnd()*5,by2:this.ground(42)+b})}
  smooth(){const A=this.land;for(let i=1;i<=N;i++)A[i]=Math.min(A[i],A[i-1]+STEP);for(let i=N-1;i>=0;i--)A[i]=Math.min(A[i],A[i+1]+STEP)}
  bulge(x,h,w){const A=this.land;for(let i=0;i<=N;i++)A[i]=clamp(A[i]+h*Math.exp(-(((i/N*WORLD-x)/w)**2)),2.5,24);this.smooth()}
  begin(){
    const t=this.tanks[this.side];
    if(t.hp>=this.hpWas[this.side])for(const id of this.turnCards[this.side])if(DEEDS[id]==='safe')this.deed(this.side,id);this.turnCards[this.side]=[];
    if(this.side===this.first){if(this.turn){this.round++;if(this.arena==='night')this.gates()}
      if(this.arena==='desert')this.wind=(this.rnd()<.5?-1:1)*(4+this.rnd()*6);
      if(this.arena==='lava'&&this.round>=3)this.lava=this.lava<0?6:this.lava+.9}
    this.gust=t.gust;if(t.gale)t.gale--;else t.gust=0;this.gain(this.side,null,6);const tots=this.items.filter(i=>i.k==='totem'&&i.by===this.side).length,tot=tots*this.n(this.side,'totem','gain');let cure=tots*this.n(this.side,'totem','heal');if(t.regen){t.regen--;cure+=this.n(this.side,'repair','each')}if(tots)this.deed(this.side,'totem');if(cure&&t.hp<t.max){t.hp=Math.min(t.max,t.hp+cure);this.emit('heal',{side:this.side})}
    t.energy=clamp(t.energy+R.gain+tot+t.extra+(this.arena==='swamp'?1:0),0,t.cap);t.extra=0;t.ice=!!t.frozen;t.fuel=t.frozen?0:t.tank*(t.slow?.5:1);t.slow=0;t.jump=0;t.skips=t.sk.has('dealer')?2:1;t.frozen=t.frozen===2;t.jail=t.arrest;t.arrest=0;t.hunt=t.broad=t.drain=t.dive=t.auto=t.again=0;if(t.wet)t.wet--;if(t.acid)t.acid--;t.blind=t.fog>0;if(t.fog)t.fog--;
    t.shot=null;t.twin=false;t.trace=false;t.safe=false;t.shield=0;t.drove=0;t.boost=Math.max(0,t.boost-1);
    if(t.air&&--t.air===0)t.lift=0;
    if(this.boss==='sky'&&this.side===1&&this.round%2===0)this.add({k:'meteor',by:1,x:this.tanks[0].x,left:99});
    this.phase='start';
    const me=this.side,foe=1-me,near=(k,w)=>this.items.filter(i=>i.k===k&&Math.abs(i.x-t.x)<w);
    if(!t.lift){for(const o of near('oil',9))if(Math.abs(o.x-t.x)<this.n(o.by,'oil','r')){t.fuel*=.5;if(o.by===foe)this.deed(foe,'oil')}for(const o of near('rink',5))if(o.by===foe&&this.star(foe,'rink'))t.fuel*=.5}
    const hot=t.lift?[]:near('fire',3.4);if(hot.length&&t.trait!=='wool'){this.hurt(me,Math.max(...hot.map(i=>(i.hp?18:14)*(i.by>=0&&this.tanks[i.by].sk.has('lamb')?1.5:1))),foe,'fire');if(this.over)return}
    if(t.burn){t.burn=0;if(t.trait!=='wool'){this.hurt(me,9,foe,'fire');if(this.over)return}}
    if(!t.lift&&near('hive',this.n(foe,'hive','r')).some(i=>i.by===foe)){this.deed(foe,'hive');this.emit('bees',{side:me,x:t.x,y:this.feet(me)+2});this.hurt(me,this.n(foe,'hive','dmg'),foe,'bees');if(this.over)return}
    for(const c of t.hand)if(c.id==='tick'&&(c.ticks=(c.ticks??2)-1)<=0){c.id=t.queue.shift();c.stolen=c.free=false;this.emit('boom',{x:t.x,y:this.feet(me)+1.5,r:3,kind:'gift'});this.deed(foe,'gift');this.hurt(me,this.n(foe,'gift','dmg'),foe,'gift');if(this.over)return}
    for(const o of this.items.filter(i=>i.k==='geyser'&&i.by===me)){this.items.splice(this.items.indexOf(o),1);this.emit('geyser',{x:o.x,y:this.ground(o.x)});for(const q of this.tanks)if(!q.lift&&Math.abs(q.x-o.x)<4.5){const d=Math.sign(q.x-o.x)||1;this.shove(q.i,d,9);if(q.i===foe){this.deed(me,'geyser');if(this.alt(me,'geyser'))q.wet=2}this.hurt(q.i,this.n(me,'geyser','dmg'),1-q.i,'geyser');if(this.over)return}}
    if(this.feet(this.side)<this.lava){this.hurt(this.side,12,1-this.side,'lava');if(this.over)return}
    for(const m of this.items.filter(i=>i.k==='meteor'&&i.by===this.side)){this.items.splice(this.items.indexOf(m),1);this.shells.push({...this.blank(this.side,'meteor'),x:m.x-9,y:36,vx:9*1.2,vy:-(36-this.ground(m.x))*1.2,dmg:46*t.pow,blast:5.5,hops:9})}
    this.emit('turn',{side:this.side});
  }
  // ---- Куда можно поставить ----
  valid(side,id,p,prev){
    const w=CARDS[id].where,a=this.tanks[side],b=this.tanks[1-side];
    if(p.x<2.5||p.x>WORLD-2.5)return false;
    if(w==='air'||w==='two')return p.y>this.ground(p.x)+3&&p.y<21&&[0,1].every(i=>{const c=this.center(i);return hyp(c.x-p.x,c.y-p.y)>5})&&(!prev||hyp(prev.x-p.x,prev.y-p.y)>6);
    const da=Math.abs(p.x-a.x),db=Math.abs(p.x-b.x);
    if(w==='any')return true;
    if(w==='near')return da<16&&da>2&&db>6;
    if(w==='own')return da<db-3&&da>3;
    if(id==='mine')return db<da-3&&db>3.2;
    if(w==='foe')return db<da-3;
    return da>3.5&&db>3.5;
  }
  snap(side,id,p,prev){
    if(this.valid(side,id,p,prev))return{x:p.x,y:p.y};let best=null,bd=1e9;const air=/air|two/.test(CARDS[id].where);
    for(let x=2.6;x<WORLD-2.5;x+=.5)for(let y=air?6:0;y<(air?21:1);y+=.5){const q={x,y:air?y:0},d=Math.abs(x-p.x)+(air?Math.abs(y-p.y):0);if(d<bd&&this.valid(side,id,q,prev)){bd=d;best=q}}
    return best;
  }
  // ---- Карты ----
  // Почему карту сейчас нельзя сыграть: пусто, если можно.
  why(side,slot){const t=this.tanks[side],c=t.hand[slot];if(!c||!c.id||this.phase!=='act'||side!==this.side||this.over)return'turn';const s=CARDS[c.id];
    return t.jail?'jail':s.group==='shot'&&t.shot?'shot':s.group==='trap'&&t.traps.includes(c.id)?'trap':c.id==='echo'&&!(this.alt(side,'echo')?t:this.tanks[1-side]).lastCard?'echo':c.id==='balloon'&&t.lift?'air':c.id==='twin'&&t.twin||c.id==='dive'&&t.dive?'twice':this.cost(c,side)>t.energy?'energy':''}
  can(side,slot){return!this.why(side,slot)}
  lids(t){return t.sk.has('sly')?2:1}
  // Раз в ход карту можно бесплатно отложить в конец очереди и взять следующую.
  canSkip(side,slot){const t=this.tanks[side],c=t.hand[slot];return this.phase==='act'&&side===this.side&&!this.over&&t.skips>0&&!!c&&!!c.id&&!c.stolen&&t.queue.length>0}
  skip(side,slot){if(!this.canSkip(side,slot))return false;const t=this.tanks[side],id=t.hand[slot].id;t.skips--;t.queue.push(id);t.hand[slot]={id:t.queue.shift()};this.emit('skip',{side,slot,id});return true}
  // Чужая карта в руке временная: сыграли, и на её место пришла своя.
  give(t,slot,id,free,src){if(!t.hand[slot].stolen&&t.hand[slot].id)t.queue.unshift(t.hand[slot].id);t.hand[slot]={id,stolen:true,free,src}}
  play(side,slot,pts=[]){
    if(!this.can(side,slot))return false;const t=this.tanks[side],f=this.tanks[1-side],c=t.hand[slot],id=c.id,s=CARDS[id],up=t.stars.has(id),b2=t.stars.has(id+'+'),F=this.face(side),num=key=>this.n(side,id,key);
    if(s.where){const need=s.where==='two'?2:1;if(pts.length<need)return false;const out=[];for(let i=0;i<need;i++){const q=this.snap(side,id,pts[i],out[0]);if(!q)return false;out.push(q)}pts=out}
    const paid=this.cost(c,side);t.energy-=paid;t.played++;this.gain(side,'surge',paid*6);if(s.group==='field'||s.group==='trap')this.gain(side,'arrest',60);if(!c.stolen)t.queue.push(id);t.hand[slot]={id:t.queue.shift()};this.used[side].add(id);this.turnCards[side].push(id);if(c.src)this.deed(side,c.src);if(!c.stolen){if(t.queue.length>1&&this.habit(t,id,'quick')){t.queue.pop();t.queue.splice(1,0,id)}if(this.habit(t,id,'bold'))this.gain(side,null,10);if(paid>0&&this.habit(t,id,'spare')){const k=t.spare[id]=(t.spare[id]||0)+1;if(paid>=3||k%2===0)t.extra++}}
    if(f.traps.includes('counter')&&paid>=this.n(f.i,'counter','from')){f.traps.splice(f.traps.indexOf('counter'),1);if(f.stars.has('counter')&&s.group!=='sign')this.give(f,0,id,false);this.deed(f.i,'counter');this.emit('counter',{side:f.i,id});return true}
    if(f.traps.includes('toll')&&paid){f.traps.splice(f.traps.indexOf('toll'),1);f.extra+=paid+this.n(f.i,'toll','gain');if(this.alt(f.i,'toll'))t.jail=1;this.deed(f.i,'toll');this.emit('toll',{side:f.i,n:paid})}
    const echo=(id==='echo'&&b2?t:f).lastCard;if(!['echo','thief','dice','tick','scan'].includes(id))t.lastCard=id;
    const[p,q]=pts,add=o=>this.add({k:id,by:side,left:99,...o});let got;
    switch(id){
      case'portal':add({ax:p.x,ay:p.y,bx:q.x,by2:q.y,left:num('left')});break;
      case'hole':add({x:p.x,y:p.y,left:num('left')});break;
      case'tornado':case'pad':add({x:p.x,left:num('left')});break;
      case'wall':add({x:p.x,hp:num('hp')});break;
      case'turret':add({x:p.x,shots:num('shots')});break;
      case'flak':add({x:p.x,hp:num('hp')});break;
      case'copter':add({x:f.x-F*5,y:Math.min(22,this.ground(f.x)+10),shots:num('shots')});break;
      case'mine':for(const d of up?[-2.6,0,2.6]:[0])add({x:clamp(p.x+d,1,WORLD-1)});break;
      case'meteor':add({x:p.x});break;
      case'oil':add({x:p.x,left:8});break;
      case'hive':add({x:p.x,left:8});break;
      case'geyser':add({x:p.x});break;
      case'totem':add({x:p.x,left:num('left')});break;
      case'rink':add({x:p.x,left:8});break;
      case'rain':this.items=this.items.filter(i=>i.k!=='fire');t.burn=f.burn=0;f.wet=2;if(!up)t.wet=2;if(b2)f.slow=1;break;
      case'dice':{const pool=IDS.filter(k=>b2?CARDS[k].group==='shot':up?CARDS[k].cost===4:CARDS[k].cost>=3);got=pool[this.rnd()*pool.length|0];this.give(t,slot,got,true,id);break}
      case'gift':{const k=b2?f.hand.reduce((a,h,q)=>CARDS[h.id].cost>CARDS[f.hand[a].id].cost?q:a,0):this.rnd()*f.hand.length|0,o=f.hand[k];if(!o.stolen)f.queue.unshift(o.id);f.hand[k]={id:'tick',stolen:true,ticks:2};break}
      case'drain':t.drain=1;if(b2){t.hp=Math.min(t.max,t.hp+num('now'));this.emit('heal',{side})}if(up){const n=Math.min(2,Math.max(0,f.energy));f.energy-=n;t.energy=Math.min(t.cap,t.energy+n)}break;
      case'dive':t.dive=1;break;
      case'scan':{const was=this.items.length;this.items=this.items.filter(i=>!((b2?BUILT.includes(i.k)||i.k==='copter':i.k==='mine')&&i.by===f.i));if(f.traps.length||this.items.length<was)this.deed(side,id);if(f.traps.length){got=f.traps.pop();t.energy=Math.min(t.cap,t.energy+num('gain'));if(up&&t.traps.length<this.lids(t)&&!t.traps.includes(got))t.traps.push(got)}break}
      case'mound':this.bulge(p.x,num('h'),num('w'));if(b2&&Math.abs(p.x-f.x)<3.5)this.hurt(f.i,num('dmg'),side,'near');break;
      case'rampart':this.bulge(t.x+F*6,num('h'),2.6);if(b2)this.add({k:'wall',by:side,x:clamp(t.x+F*6,1,WORLD-1),hp:3});break;
      case'pit':this.bulge(p.x,-6,3.4);if(up)this.add({k:'fire',by:side,x:p.x,left:4});if(b2)this.add({k:'oil',by:side,x:p.x,left:8});break;
      case'charge':t.boost=up?2:1;t.boostBy=num('mul');break;
      case'tracer':t.trace=num('mul');if(up)t.spy=true;break;
      case'fuel':t.fuel=b2?(t.ice?0:t.fuel)+t.tank*.5:t.tank*(t.ice?1:2);t.ice=false;if(up)t.safe=true;break;
      case'battery':t.extra+=num('next');t.energy=Math.min(t.cap,t.energy+num('now'));break;
      case'freeze':f.frozen=f.wet||b2?2:true;if(f.wet)this.emit('combo',{x:f.x,y:this.feet(f.i)+7,name:'Ледышка!'});if(up)f.extra-=2;break;
      case'fog':f.fog=up?2:1;if(b2&&!f.gust)f.gust=F*7;break;
      case'shield':t.shield=up?2:1;if(b2){t.burn=t.acid=t.wet=0;if(t.ice){t.ice=false;t.fuel=t.tank}}break;
      case'repair':t.hp=Math.min(t.max,t.hp+t.max*num('part'));t.regen=num('turns');if(up)t.shield=1;this.emit('heal',{side});break;
      case'balloon':t.lift=9;t.air=3;break;
      case'storm':f.gust=F*13;f.gale=(t.sk.has('gale')?1:0)+num('more');if(b2)this.shove(f.i,F,num('len'));break;
      case'twin':t.twin=true;break;
      case'deckgun':{const x=clamp(t.x-F*4.2,2.5,WORLD-2.5);this.add({k:'turret',by:side,x,shots:num('shots')+(t.sk.has('gunners')?2:0),left:99,twice:num('twice'),sign:1});break}
      case'trade':this.exchange(side);if(up)f.frozen=true;break;
      case'leap':{const x0=t.x;t.x=p.x;this.emit('leap',{side,x0});this.gain(side,'again',20);t.jump=num('mul');this.trip(side);if(b2&&Math.abs(t.x-f.x)<12)this.hurt(f.i,num('dmg'),side,'ram');break}
      case'lasso':this.shove(1-side,F>0?-1:1,num('len')+(t.sk.has('rope')?6:0));if(b2){const n=Math.min(num('steal'),Math.max(0,f.energy));f.energy-=n;t.energy=Math.min(t.cap,t.energy+n)}break;
      case'push':{const x1=f.x;this.shove(1-side,F*Math.sign(num('len')),Math.abs(num('len')));if(Math.abs(f.x-x1)>=2)this.deed(side,'push');break}
      case'quake':{this.items=this.items.filter(i=>!BUILT.includes(i.k)||up&&i.by===side);let m=0;for(const y of this.land)m+=y;m/=N+1;for(let i=0;i<=N;i++)this.land[i]=m+(this.land[i]-m)*.35;if(b2)this.hurt(f.i,num('dmg'),side,'near');break}
      case'bolt':{const c=[...this.tanks.filter(o=>!(up&&o.i===side)).map(o=>({o,x:o.x,y:this.feet(o.i)+2.5})),...this.items.filter(i=>i.k==='wall'||i.k==='turret').map(i=>({i,x:i.x,y:this.ground(i.x)+(i.k==='wall'?7:1.8)}))].sort((a,z)=>z.y-a.y)[0];
        this.emit('bolt',{x:c.x,y:c.y});if(c.i){this.items=this.items.filter(i=>i!==c.i);this.emit('break',{x:c.x,y:c.y-1,what:c.i.k})}else{const w=this.tanks[c.o.i].wet;if(w)this.emit('combo',{x:c.x,y:c.y+5,name:'Гроза!'});this.hurt(c.o.i,w?num('wet'):num('dmg'),1-c.o.i,'bolt');if(c.o===f)this.deed(side,'bolt');if(b2&&c.o===f)f.energy=Math.max(0,f.energy-num('burn'))}break}
      case'thief':{const k=b2?f.hand.reduce((a,h,q)=>CARDS[h.id].cost>CARDS[f.hand[a].id].cost?q:a,0):this.rnd()*f.hand.length|0,g=f.hand[k];got=g.id;if(!g.stolen)f.queue.push(got);f.hand[k]={id:f.queue.shift()};this.give(t,slot,got,up,id);break}
      case'echo':got=echo;this.give(t,slot,got,up,id);break;
      default:if(s.group==='trap'){t.traps.push(id);if(t.traps.length>this.lids(t))this.emit('retrap',{side,id:t.traps.shift()})}else if(s.group==='shot')t.shot=id;
    }
    this.emit('card',{side,id,got,x:p&&p.x,y:p&&p.y,hidden:s.group==='trap'||id==='mine'});this.check();return true;
  }
  exchange(side){const[a,b]=this.tanks;[a.x,b.x]=[b.x,a.x];this.emit('swap',{side})}
  shove(i,d,len){const t=this.tanks[i];if(!t.lift&&this.items.some(o=>o.k==='rink'&&Math.abs(o.x-t.x)<this.n(o.by,'rink','r')))len*=1.6;const o=this.tanks[1-i],x0=t.x;for(let k=0;k<len*10;k++){const x=t.x+d*.1;if(x<2.5||x>WORLD-2.5||Math.abs(x-o.x)<9&&Math.abs(x-o.x)<Math.abs(t.x-o.x)||!t.lift&&this.items.some(w=>w.k==='wall'&&Math.abs(w.x-x)<2.6&&Math.abs(w.x-x)<Math.abs(w.x-t.x)))break;t.x=x;this.trip(i)}this.emit('shove',{side:i,x0})}
  // ---- Езда ----
  drive(side,d,dt){
    const t=this.tanks[side],f=this.tanks[1-side];if(this.phase!=='act'||side!==this.side||!d||t.fuel<=0||this.over)return false;
    const a=this.lean(side),climb=t.trait==='climb'?1:1+Math.max(0,Math.sin(a)*d)*1.1,go=Math.min(t.fuel/climb,7*dt),x=clamp(t.x+d*go*Math.cos(a),2.5,WORLD-2.5);
    if(Math.abs(x-f.x)<9&&Math.abs(x-f.x)<Math.abs(t.x-f.x))return false;
    if(!t.lift&&this.items.some(i=>i.k==='wall'&&Math.abs(i.x-x)<2.6&&Math.abs(i.x-x)<Math.abs(i.x-t.x)))return false;
    if(Math.abs(x-t.x)<1e-4)return false;t.fuel=Math.max(0,t.fuel-go*climb);t.drove+=go;t.x=x;this.gain(side,'again',go*4.4);this.trip(side);
    if(f.traps.includes('net')&&t.drove>1&&!t.lift&&!t.sk.has('paws')){f.traps.splice(f.traps.indexOf('net'),1);t.fuel=0;if(f.stars.has('net'))t.frozen=true;this.deed(f.i,'net');this.emit('net',{side,x:t.x,y:this.feet(side)});this.hurt(side,this.n(f.i,'net','dmg'),f.i,'net')}
    return true;
  }
  trip(i){const t=this.tanks[i];if(t.lift||t.safe||t.sk.has('paws'))return;for(const m of this.items)if(m.k==='mine'&&m.by!==i&&Math.abs(m.x-t.x)<1.5){m.dead=1;t.fuel=0;this.emit('boom',{x:m.x,y:this.ground(m.x),r:3,kind:'mine'});this.deed(1-i,'mine');this.hurt(i,NUM.mine.dmg*this.tanks[1-i].pow,1-i,'mine');if(this.alt(1-i,'mine'))t.frozen=true}
    this.items=this.items.filter(m=>!m.dead)}
  // ---- Выстрел ----
  blank(side,kind){return{x:0,y:0,vx:0,vy:0,g:1,w:1,back0:0,fuse:0,life:0,roll:0,rv:0,far:0,size:0,slow:0,sprung:0,spr:0,free:0,hot:0,spun:0,padded:0,via:'',src:'',back:0,dead:0,tick:0,e:undefined,p:0,by:side,kind,age:0,cool:0,hops:0,jumps:0,dig:0,wait:0,path:[],dmg:R.dmg,blast:3}}
  // Сила выстрела складывается из улучшения пушки, черты танка и карт этого хода.
  power(side){const t=this.tanks[side];return t.pow*(t.boost?t.boostBy||1.5:1)*(t.trace?+t.trace:1)*(t.jump||1)*(t.lift?this.n(side,'balloon','mul'):1)*(t.trait==='eye'?1+.12*Math.min(3,t.streak):1)*(t.trait==='rage'&&t.hp<t.max*(t.sk.has('berserk')?.6:.4)?1.2:1)*(t.trait==='dynamo'?1+Math.min(t.sk.has('turbo')?.35:.2,t.drove*(t.sk.has('turbo')?.05:.03)):1)*(t.hunt?1.5:1)*(t.grudge&&t.sk.has('grudge')?1.15:1)}
  shell(side,e,p,kind='shell'){const o=SHOT[kind],b=this.pivot(side),f=this.face(side),v=o.fix||speedOf(p)*(o.v||1),c=Math.cos(e)*f,s=Math.sin(e),k=this.blank(side,kind);
    k.x=b.x+c*2.2*Z;k.y=b.y+s*2.2*Z;k.vx=c*v;k.vy=s*v;k.dmg=R.dmg*(o.dmg||1);k.blast=o.blast||3;if(kind==='drill'&&this.alt(side,'drill'))k.blast=5;k.g=o.g??1;k.w=o.wind??1;if(o.recall)k.back0=-f*o.recall;if(o.fuse)k.fuse=o.fuse;if(o.life)k.life=o.life*(kind==='flame'&&this.star(side,'flame')?1.27:1);return k}
  salvo(side,e,p,kind,scale,wait){const o=SHOT[kind],up=this.star(side,kind),b2=this.alt(side,kind),line=kind==='volley'&&b2,n=kind==='volley'&&up?5:o.n||1;
    for(let i=0;i<n;i++){const j=line?0:o.gap?(this.rnd()-.5)*.035:n>1?(i-(n-1)/2)*.075:0,s=this.shell(side,e+j,p,kind);s.dmg*=scale*(kind==='minigun'&&b2?.6+i/(n-1):1);s.wait=wait+i*(line?.18:o.gap||0);if(s.wait){s.e=e+j;s.p=p}this.shells.push(s)}}
  fire(side){const t=this.tanks[side];if(this.phase!=='act'||side!==this.side||this.over)return false;
    const kind=t.shot||'shell',k=this.power(side);(t.twin?this.n(side,'twin','parts'):[1]).forEach((q,i)=>this.salvo(side,t.e,t.p,kind,k*q,i*.55));
    if(t.broad)for(let i=0;i<4;i++){const s=this.shell(side,t.e+(i-1.5)*.09,t.p,'shell');s.dmg*=.38*this.power(side);s.blast=2.4;s.wait=.15+i*.09;s.e=t.e+(i-1.5)*.09;s.p=t.p;this.shells.push(s)}
    this.hitNow=false;this.trick=false;this.shotHeat=0;this.phase='fly';this.sentries=this.items.filter(i=>(i.k==='turret'||i.k==='copter')&&i.by===side);this.sentries=this.sentries.flatMap(i=>i.k==='turret'&&(i.twice||this.star(side,'turret'))?[i,i]:[i]);this.emit('shot',{side,kind:t.shot});return true}
  // Один шаг полёта. Подсказка и бот зовут её с sim=true, тогда на поле ничего не меняется.
  fly(s,sim){
    const h=this.h||H,m=s.kind==='meteor',k=s.kind,under=k==='drill'&&s.y<this.ground(s.x)&&s.x>0&&s.x<WORLD;s.age+=h;s.cool-=h;
    if(s.roll&&k==='saw'){const a=this.tilt(s.x);s.roll+=h;s.x+=s.rv*Math.cos(a)*h;s.y=this.ground(s.x)+.8;s.vx=s.rv;s.vy=0;if(s.x<0||s.x>WORLD)return'gone';
      const c=this.center(1-s.by);if(hyp(c.x-s.x,c.y-s.y)<2.2*Z)return'tank';
      for(const i of this.items){if(i.x===undefined||i.by===s.by&&i.k!=='wall'||Math.abs(i.x-s.x)>1.4)continue;if(i.k==='wall'){if(!(i.by===s.by&&this.star(s.by,'wall')))return'wall'}else if(!sim&&['turret','mine','flak','hive','totem'].includes(i.k)){i.dead=1;this.emit('break',{x:i.x,y:s.y,what:i.k})}}
      return s.roll>(this.star(s.by,'saw')?3.2:1.6)?'ground':null}
    if(s.roll){// Ком катится по земле.
      const a=this.tilt(s.x);s.rv+=(-this.G*Math.sin(a)*1.1-Math.sign(s.rv)*2)*h;s.roll+=h;s.x+=s.rv*Math.cos(a)*h;s.far+=Math.abs(s.rv)*h;s.size=Math.min(1,s.far/(this.alt(s.by,'snow')?8:16));s.y=this.ground(s.x)+.8;s.vx=s.rv;s.vy=0;
      if(s.x<0||s.x>WORLD)return'gone';for(const t of this.tanks){if(s.by===t.i&&s.age<1.2)continue;const c=this.center(t.i);if(hyp(c.x-s.x,c.y-s.y)<(2+s.size)*Z)return'tank'}
      for(const i of this.items)if(i.k==='wall'&&Math.abs(i.x-s.x)<1.5&&!(i.by===s.by&&this.star(s.by,'wall')))return'wall';
      s.slow=Math.abs(s.rv)<1.5?(s.slow||0)+h:0;return s.roll>5||s.slow>.35?'ground':null}
    if(s.life&&s.age>s.life)return'gone';if(s.fuse&&s.age>s.fuse)return'ground';
    if(!m){
      if(under){const v=hyp(s.vx,s.vy)||1;s.vx*=26/v;s.vy*=26/v;s.vy+=8*h;s.dig+=26*h;if(this.star(s.by,'drill')){const c=this.center(1-s.by),d=hyp(c.x-s.x,c.y-s.y)||1;s.vx+=(c.x-s.x)/d*90*h;s.vy+=(c.y-s.y)/d*90*h}if(s.dig>18)return'ground'}
      else{s.vy-=this.G*(s.g??1)*h;s.vx+=((this.wind+this.gust)*(s.w??1)*(this.tanks[s.by].trait==='sail'?.25:1)+(s.back0||0))*h}
      if(k==='magnet'&&s.age>.3){const c=this.center(1-s.by),d=hyp(c.x-s.x,c.y-s.y),r=this.star(s.by,'magnet')?14:7;if(d<r){const f=55*h/(d||1);s.vx+=(c.x-s.x)*f;s.vy+=(c.y-s.y)*f}}
      for(const i of this.items){
        if(i.k==='hole'){if(i.by===s.by&&this.star(i.by,'hole'))continue;const dx=i.x-s.x,dy=i.y-s.y,d=hyp(dx,dy);if(d<1.1)return'gone';if(d<13){if(i.by===s.by&&!s.via)s.via='hole';const f=75*(1-d/13)*h/d;s.vx+=dx*f;s.vy+=dy*f}}
        else if(i.k==='tornado'){if(Math.abs(i.x-s.x)<2.4&&!under&&s.y<this.ground(i.x)+16&&!(i.by===s.by&&this.star(i.by,'tornado'))){s.vy+=130*h;s.vx*=1-1.2*h;if(i.by===s.by&&!s.spun){s.via='tornado';s.spun=1;s.dmg*=this.n(i.by,'tornado','mul')}}}
        else if(i.k==='copter'){if(i.by!==s.by&&hyp(i.x-s.x,i.y-s.y)<2)return'air'}
        else if(i.k==='flak'){if(!sim&&!(k==='boom'&&this.alt(s.by,'boom'))&&i.by!==s.by&&k!=='sentry'&&s.age>.25&&!under&&!s.back&&hyp(i.x-s.x,this.ground(i.x)+1.5-s.y)<8){if(--i.hp<=0)i.dead=1;this.tanks[i.by].extra+=this.n(i.by,'flak','back');this.deed(i.by,'flak');this.emit('flak',{x:i.x,y:this.ground(i.x)+1.5,x2:s.x,y2:s.y});return'gone'}}
        else if(i.k==='portal'&&s.cool<=0){for(const[ax,ay,bx,by]of[[i.ax,i.ay,i.bx,i.by2],[i.bx,i.by2,i.ax,i.ay]])if(hyp(ax-s.x,ay-s.y)<2.2){if(++s.jumps>5)return'gone';const v=hyp(s.vx,s.vy)||1;s.via=i.by===s.by?'portal':s.via;if(!sim)this.emit('jump',{x:ax,y:ay,x2:bx,y2:by});s.path.push(null);s.x=bx+s.vx/v*2.3;s.y=by+s.vy/v*2.3;s.cool=.1;if(s.jumps===1&&i.by===s.by&&!this.star(i.by,'portal'))s.dmg*=1.2;if(i.by===s.by&&this.star(i.by,'portal')&&!s.hot){s.hot=1;s.dmg*=1.5}break}}
      }
    }
    const oy=s.vy;s.x+=s.vx*h;s.y+=s.vy*h;
    if(k==='hail'&&oy<=this.G*h&&s.age>.15&&s.vy<=0)return'split';
    if(k==='anvil'&&!s.slow&&s.age>.15&&s.vy<=0){if(!sim&&this.alt(s.by,'anvil'))return'split';s.slow=1;s.vx=0;s.vy=-12;s.g=2.2;s.w=0}
    for(const t of this.tanks){if(m||s.by===t.i&&s.age<.6||k==='boom'&&s.by===t.i)continue;const c=this.center(t.i),d=hyp(c.x-s.x,c.y-s.y);
      if(!sim&&s.by!==t.i&&t.mirrorOn&&d<4*Z&&k!=='drill'&&!s.back&&!(k==='boom'&&this.alt(s.by,'boom'))){s.vx=-s.vx;s.vy=-s.vy;s.by=t.i;s.back=1;s.back0=0;s.age=0;s.life=0;s.dmg*=this.n(t.i,'mirror','part');this.deed(t.i,'mirror');this.emit('mirror',{x:s.x,y:s.y,side:t.i});return null}
      if(d<(under?2.6:1.75)*Z)return'tank'}
    const pierce=k==='rail'&&this.star(s.by,'rail');
    if(!m&&k!=='drill'&&!pierce&&!(k==='boom'&&this.alt(s.by,'boom')))for(const i of this.items)if(i.k==='wall'&&!(i.by===s.by&&this.star(s.by,'wall'))&&Math.abs(i.x-s.x)<1.1&&s.y<this.ground(i.x)+7)return'wall';
    if(s.x<-16||s.x>WORLD+16||s.y<-6||s.age>9)return'gone';
    if(s.x>=0&&s.x<=WORLD&&s.y<=this.ground(s.x)){
      if(m)return'ground';if(pierce)return null;
      if(s.vy<0&&!under&&k!=='rail'){const p=this.items.find(i=>i.k==='pad'&&Math.abs(i.x-s.x)<2.3);if(p&&s.hops<6){s.hops++;s.y=this.ground(s.x)+.3;s.vy=Math.abs(s.vy)+1;if(p.by===s.by)s.via='pad';if(!sim){if(!s.padded){s.padded=1;this.deed(p.by,'pad')}this.emit('hop',{x:p.x,y:s.y,id:p.id});if(p.by===s.by&&this.star(p.by,'pad')&&k!=='mini')return'fork'}return null}}
      if(k==='drill')return null;
      if(k==='saw'){s.roll=1e-4;s.rv=(s.vx<0?-1:1)*16;if(!sim)this.emit('hop',{x:s.x,y:s.y});return null}
      if(k==='ball'){const a=this.alt(s.by,'ball');if(s.sprung<(a?2:this.star(s.by,'ball')?6:4)){s.sprung++;s.dmg*=a?1.7:1.3;this.reflect(s,.75);if(!sim)this.emit('hop',{x:s.x,y:s.y});return null}return'ground'}
      if(s.spr){s.spr=0;this.reflect(s,.65);return null}
      if(k==='snow'){s.roll=1e-4;s.rv=clamp(s.vx*.75,-20,20);s.far=0;s.size=0;if(!sim)this.emit('hop',{x:s.x,y:s.y});return null}
      if(k==='grenade'&&!this.alt(s.by,'grenade')){this.reflect(s,.5);return null}
      if((this.arena==='jungle'&&k!=='rail'||k==='minigun'&&this.star(s.by,'minigun'))&&!s.sprung){s.sprung=1;this.reflect(s,.65);if(!sim)this.emit('hop',{x:s.x,y:s.y});return null}
      return'ground'}
    return null;
  }
  reflect(s,q){const a=this.tilt(s.x),nx=-Math.sin(a),ny=Math.cos(a),d=s.vx*nx+s.vy*ny;if(d<0){s.vx-=(1+q)*d*nx;s.vy-=(1+q)*d*ny}if(q<.6){s.vx*=.92}s.y=this.ground(s.x)+.25}
  // ---- Урон ----
  hurt(i,d,by,kind,sharp){
    if(this.round>R.late)d*=1.5;const t=this.tanks[i],f=this.tanks[by];if(t.acid&&kind!=='thorns')d*=1.25;if(kind==='near'&&t.trait==='wool')d*=.6;
    if(d<.8)return;if(kind!=='thorns'){if(t.shield===2){t.shield=1;this.emit('block',{side:i,x:t.x,y:this.feet(i)+4});return}if(t.shield)d*=.5}
    if(t.lift){t.lift=t.air=0;this.emit('pop',{x:t.x,y:this.ground(t.x)+12});if(this.star(i,'balloon'))return}
    let rise=0;if(t.hp-d<=0&&t.traps.includes('phoenix')){t.traps.splice(t.traps.indexOf('phoenix'),1);const left=this.n(i,'phoenix','hp');d=Math.max(0,t.hp-left);if(t.hp<15)t.hp=15;rise=this.n(i,'phoenix','dmg');this.deed(i,'phoenix');this.emit('phoenix',{side:i,x:t.x,y:this.feet(i)+2})}
    t.hp-=d;t.flash=.3;t.grudge=2;this.gain(i,'ram',d*1.1);if(by!==i){f.dealt+=d;this.gain(by,'broad',d);if(f.drain&&this.side===by&&f.hp>0){f.hp=Math.min(f.max,f.hp+d*NUM.drain.part);this.emit('heal',{side:by})}}
    if(t.sk.has('tough')&&!t.saved&&t.hp>0&&t.hp<t.max/3){t.saved=1;t.shield=2}
    this.emit('dmg',{side:i,x:t.x,y:this.feet(i)+4,d,kind,sharp});
    if(rise)this.hurt(1-i,rise,i,'thorns');
    if(kind!=='thorns'&&d>4&&t.traps.includes('thorns')){if(++t.spikes>=this.n(i,'thorns','times')){t.spikes=0;t.traps.splice(t.traps.indexOf('thorns'),1)}this.deed(i,'thorns');this.emit('thorns',{side:i,x:t.x,y:this.feet(i)+2});this.hurt(1-i,d*this.n(i,'thorns','part'),i,'thorns')}
    this.check()}
  check(){const[a,b]=this.tanks;if(!this.over&&(a.hp<=0||b.hp<=0)&&!this.shells.some(s=>!s.dead)){this.over=true;this.winner=a.hp>b.hp?0:1;for(const id of this.used[this.winner])if(DEEDS[id]==='win')this.deed(this.winner,id);this.emit('over',{})}}
  boom(s,why){
    if(why==='wall'&&!s.back){const w=this.items.find(i=>i.k==='wall'&&Math.abs(i.x-s.x)<1.6);if(w&&w.by===1-s.by)this.deed(w.by,'wall')}
    const m=s.kind==='meteor',k=s.kind,up=this.star(s.by,k),b2=this.alt(s.by,k);if(k==='grenade'&&b2)s.dmg*=.7;this.emit('boom',{x:s.x,y:s.y,r:s.blast,kind:k,by:s.by});
    const dmg=s.dmg*(k==='snow'?1+1.7*(s.size||0):1);
    for(const t of this.tanks){if(!m&&t.i===s.by)continue;const c=this.center(t.i),d=hyp(c.x-s.x,c.y-s.y),reach=s.blast+Z;
      if(d<reach){const sharp=!m&&d<1.9*Z;let q=dmg*(sharp?R.sharp:1-.75*d/reach);if(k==='rail'&&!sharp)q=0;if(k==='rocket'&&this.alt(s.by,k))q*=.85+.75*Math.min(1,s.age/1.5);const own=this.tanks[s.by],lob=s.age>2&&own.sk.has('soar')&&k!=='skybomb';if(lob)q*=1.2;
        if(sharp&&t.trait==='front'&&(t.sk.has('hide')||!s.back&&s.vx*this.face(t.i)<0&&s.vy>-Math.abs(s.vx)*1.2))q*=.7;
        if(sharp&&t.frozen&&k!=='sentry'&&k!=='skybomb'){q*=1.25;t.frozen=false;this.emit('combo',{x:t.x,y:this.feet(t.i)+7,name:'Лёд треснул!'})}
        if(q>2&&s.by!==t.i){if(m)this.deed(s.by,'meteor');if(s.src)this.deed(s.by,s.src)}
        if(q>2&&k!=='sentry'&&!s.free&&s.by!==t.i&&!s.back){if(!this.hitNow){this.deed(s.by,own.shot);this.deed(s.by,s.via);for(const id of this.turnCards[s.by])if(DEEDS[id]==='aim')this.deed(s.by,id)}this.hitNow=true;this.gain(s.by,'hunter',sharp?60:35,1);if(k!=='skybomb')this.gain(s.by,'stars',s.age*22,1);if(sharp&&!this.jewel&&own.sk.has('precise')){this.jewel=1;own.extra++}
          if(!this.trick&&(s.jumps||s.hops||s.age>2.7*Math.sqrt(27/this.G)&&k!=='skybomb'&&k!=='grenade'&&!s.roll)){this.trick=true;own.extra+=2;this.emit('trick',{side:s.by,x:t.x,y:this.feet(t.i)+8,name:s.jumps?'Через портал!':s.hops?'С отскока!':'Навесом!'})}}
        const slip=!t.lift&&q>5&&k!=='sentry'&&this.items.some(o=>o.k==='rink'&&Math.abs(o.x-t.x)<this.n(o.by,'rink','r'));this.hurt(t.i,q,s.by,sharp?k:'near',sharp);
        if(q>3){if((k==='snow'&&up)||(m&&b2))t.frozen=true;if(k==='boom'&&up){t.energy=Math.max(0,t.energy-2);this.tanks[s.by].extra+=2}if(k==='rocket'&&up)this.shove(t.i,Math.sign(s.vx)||1,6);
          if(k==='anvil'&&up)t.frozen=true;if(k==='acid'){t.acid=up?4:2;if(b2){t.shield=0;if(t.traps.length)t.traps.pop()}}if(k==='flame'&&b2)t.burn=1;if(k==='rail'&&b2&&sharp)own.extra+=2;
          if(k==='magnet'&&b2)this.shove(t.i,Math.sign(own.x-t.x)||1,8);else if(k==='bomb'&&b2)this.shove(t.i,Math.sign(t.x-s.x)||1,8);else if(slip&&this.phase!=='over'){this.shove(t.i,Math.sign(s.vx)||1,3.8);this.deed(1-t.i,'rink')}}}}
    if(!s.free&&k!=='snow')for(const o of this.items)if(o.k==='oil'&&Math.abs(o.x-s.x)<s.blast+this.n(o.by,'oil','r')-1.5&&why!=='air'){o.dead=1;if(s.by===o.by)this.deed(o.by,'oil');const L=this.n(o.by,'oil','fire');for(const q of this.alt(o.by,'oil')?[-7,-3.5,0,3.5,7]:[-3.5,0,3.5])this.items.push({...o,id:this.uid++,k:'fire',dead:0,x:clamp(o.x+q,1,WORLD-1),hp:1,left:L});this.emit('combo',{x:o.x,y:this.ground(o.x)+5,name:'Масло горит!'})}
    if(b2){if(k==='grenade')this.add({k:'mine',by:s.by,x:clamp(s.x,1,WORLD-1),left:99});if(k==='fire'&&why!=='wall')for(const q of[-4.5,4.5])this.add({k:'fire',by:s.by,x:clamp(s.x+q,1,WORLD-1),left:4});if(k==='saw')this.add({k:'fire',by:s.by,x:clamp(s.x,1,WORLD-1),left:4});if(k==='bomb')for(const o of this.items)if(BUILT.includes(o.k)&&o.k!=='fire'&&Math.abs(o.x-s.x)<12){o.dead=1;this.emit('break',{x:o.x,y:this.ground(o.x)+1,what:o.k})}}
    if((k==='fire'||k==='flame'&&!this.items.some(i=>i.k==='fire'&&Math.abs(i.x-s.x)<2.5))&&why!=='wall'&&why!=='air'||(m||k==='skybomb')&&up||k==='skybomb'&&this.star(s.by,'air'))this.add({k:'fire',by:s.by,x:s.x,left:k==='fire'?(up?8:4):k==='flame'?2:4});
    for(const i of this.items){if(i.x===undefined||['hole','meteor','pad','fire','tornado','oil','rink','geyser'].includes(i.k))continue;
      const gy=this.ground(i.x),d=i.k==='wall'?(why==='wall'||m?Math.abs(i.x-s.x):9):hyp(i.x-s.x,(i.y??gy+.8)-s.y);
      if(d<(i.k==='wall'?1.6:i.k==='copter'?2.6:s.blast*.8)+(m?2:0)){if(i.k==='wall'){i.hp-=m||k==='bomb'?2:k==='minigun'||k==='flame'?.2:1;if(i.hp>0)continue}i.dead=1;this.emit('break',{x:i.x,y:i.y??gy+1,what:i.k})}}
    this.items=this.items.filter(i=>!i.dead);
    const cr=k==='bomb'&&up||k==='drill'&&b2?7:s.blast*(k==='mini'||k==='skybomb'?.4:k==='flame'?.1:.62),A=this.land;
    if(why!=='wall'&&why!=='air')for(let i=0;i<=N;i++){const e=i/N*WORLD-s.x;if(Math.abs(e)<cr)A[i]=Math.max(2.5,Math.min(A[i],Math.max(s.y,A[i]-cr)-Math.sqrt(cr*cr-e*e)*.6))}
    this.smooth();
    if(k==='air')for(let i=0,n=b2?8:5;i<n;i++)this.shells.push({...this.blank(s.by,'skybomb'),x:s.x+(i-(n-1)/2)*2.1-4,y:33+i*1.5,vx:4,vy:-26,g:1,w:0,wait:.35+i*.1,dmg:s.dmg*3.4,blast:2.6,age:1});
    if(k==='grenade'&&up)for(const q of[-1,0,1])this.shells.push({...this.blank(s.by,'mini'),x:s.x,y:s.y+.6,vx:q*7,vy:12,dmg:s.dmg*.4,blast:2.2,back:s.back});
  }
  spring(s){// Ловушки срабатывают на чужой выстрел.
    const foe=this.tanks[1-s.by];if(foe.i===this.side||s.kind==='sentry'||s.free||s.wait>0)return;const c=this.center(foe.i),d=hyp(c.x-s.x,c.y-s.y),drop=k=>foe.traps.splice(foe.traps.indexOf(k),1);
    if(foe.traps.includes('swap')&&(s.vy<this.G*.12&&s.age>.35||s.age>1.3||d<14)){drop('swap');for(const q of this.shells){if(!q.wait||q.wait<=0||q.kind==='skybomb'){if(q.by!==foe.i)q.dmg*=this.n(foe.i,'swap','part');q.by=foe.i;q.age=Math.min(q.age,.3);q.back=1;q.back0=0}}if(this.star(foe.i,'swap'))this.tanks[1-foe.i].frozen=true;this.exchange(foe.i);this.deed(foe.i,'swap');this.emit('swapped',{side:foe.i});return}
    if(foe.traps.includes('mirror')&&!foe.mirrorOn&&s.kind!=='drill'&&!(s.kind==='boom'&&this.alt(s.by,'boom'))&&!s.back&&d<5*Z){foe.mirrorOn=true;drop('mirror')}
    if(foe.traps.includes('eject')&&!foe.mirrorOn&&!s.back&&d<(s.kind==='rail'?26:8.5)){drop('eject');const x0=foe.x,o=this.tanks[1-foe.i],w=s.vx>0?-1:1;for(const q of[w,-w]){const x=x0+q*9;if(x>3&&x<WORLD-3&&Math.abs(x-o.x)>7){foe.x=x;break}}foe.extra+=this.n(foe.i,'eject','gain');if(this.star(foe.i,'eject'))this.add({k:'mine',by:foe.i,x:x0,left:99});this.deed(foe.i,'eject');this.emit('leap',{side:foe.i,x0,trap:1})}
  }
  // Карта «Пике»: игрок сам жмёт FIRE в полёте.
  dive(side){const t=this.tanks[side];if(!t.dive||this.phase!=='fly'||this.side!==side)return false;let n=0;for(const s of this.shells)if(s.by===side&&!s.dead&&!s.free&&!(s.wait>0)&&!s.roll&&!s.back&&s.y>this.ground(s.x)&&!['sentry','skybomb','meteor'].includes(s.kind)){n++;s.vx=0;s.vy=-22;s.w=0;s.g=2;s.back0=0;s.dmg*=this.n(side,'dive','mul');s.blast*=this.n(side,'dive','wide')}if(!n)return false;t.dive=0;this.emit('dive',{side});return true}
  step(dt){
    for(const t of this.tanks)t.flash=Math.max(0,t.flash-dt);if(this.over)return;
    this.acc=(this.acc||0)+dt;
    while(this.acc>=H){this.acc-=H;const n=this.shells.length;
      for(let j=0;j<n;j++){const s=this.shells[j];if(s.dead)continue;
        if(s.wait>0){s.wait-=H;if(s.wait>0||s.e===undefined)continue;const q=this.shell(s.by,s.e,s.p,s.kind);Object.assign(s,{x:q.x,y:q.y,vx:q.vx,vy:q.vy});this.emit('puff',{side:s.by,kind:s.kind});continue}
        if(s.kind!=='meteor')this.spring(s);const T=this.tanks[s.by];if(T.auto&&T.dive&&this.phase==='fly'&&s.age>.25&&s.y>this.center(1-s.by).y+3&&Math.abs(s.x+s.vx*.02-this.center(1-s.by).x-T.auto)<Math.abs(s.vx)*H+.05)this.dive(s.by);const r=this.fly(s);if((s.tick=(s.tick||0)+1)%3===0)s.path.push([s.x,s.y]);
        if(r==='split'&&s.kind==='anvil'){s.dead=1;this.emit('split',{x:s.x,y:s.y});for(const q of[-3.6,0,3.6])this.shells.push({...s,dead:0,slow:1,x:s.x+q,vx:0,vy:-12,g:2.2,w:0,dmg:s.dmg*.6,path:[]})}
        else if(r==='split'){s.dead=1;this.emit('split',{x:s.x,y:s.y});const w=this.star(s.by,'hail')&&!s.back?3.5:2;for(let k=-w;k<=w;k++)this.shells.push({...s,dead:0,kind:'mini',vx:s.vx*(1+k*.13)+k*.5,vy:s.vy+2,dmg:s.dmg*.5,blast:2.2,spr:this.alt(s.by,'hail')?1:0,path:[]})}
        else if(r==='fork'){for(const k of[-1,1])this.shells.push({...s,vx:s.vx+k*2.5,dmg:s.dmg*.6,blast:2.4,kind:'mini',path:[]});s.dmg*=.6}
        else if(r){s.dead=1;if(!['mini','sentry','meteor','skybomb','flame','minigun'].includes(s.kind))this.last={side:s.by,path:s.path};if(r==='gone')s.life||this.emit('gone',{x:s.x,y:s.y});else this.boom(s,r)}}
      this.shells=this.shells.filter(s=>!s.dead);this.items=this.items.filter(i=>!i.dead);this.check();if(this.over)return;
      if(!this.shells.length){
        if(this.phase==='ult')this.phase='act';
        else if(this.phase==='start'){this.phase='act';this.emit('ready',{side:this.side})}
        else if(this.phase==='fly'){for(const t of this.tanks)t.mirrorOn=false;const q=this.sentries.shift();if(q&&this.items.includes(q))this.sentry(q);else if(!this.sentries.length){const t=this.tanks[this.side];t.streak=this.hitNow?t.streak+1:t.sk.has('cool')?t.streak:0;this.jewel=0;if(t.grudge)t.grudge=0;this.end();return}}
      }}
  }
  sentry(q){
    const T=this.center(1-this.side),r=(this.rnd()+this.rnd()-1),s={...this.blank(this.side,'sentry'),dmg:9*this.tanks[this.side].pow,blast:2.2,g:1,w:0};
    if(q.k==='copter'){q.x=T.x-this.face(this.side)*5;q.y=Math.min(22,T.y+9);const dx=T.x-q.x+r*3.5,dy=T.y-q.y,d=hyp(dx,dy);Object.assign(s,{x:q.x+dx/d*2.4,y:q.y+dy/d*2.4,vx:dx/d*40,vy:dy/d*40,g:0,dmg:s.dmg*1.15})}
    else{const x=q.x,y=this.ground(x)+1.7,dx=T.x-x,e=.95+this.rnd()*.15,c=Math.cos(e),k=Math.abs(dx)*Math.tan(e)-(T.y-y),v=k>0?Math.sqrt(this.G*dx*dx/(2*c*c*k)):30,o=1+r*.07;Object.assign(s,{x,y,vx:Math.sign(dx)*c*v*o,vy:Math.sin(e)*v*o})}
    s.src=q.k==='copter'?'copter':q.sign?'deckgun':'turret';this.shells.push(s);if(!this.sentries.includes(q))q.shots--;if(q.shots<=0){this.items=this.items.filter(i=>i!==q)}this.emit('sentry',{x:s.x,y:s.y});
  }
  end(){const T=this.tanks[this.side];
    if(T.again){T.again=0;T.shot=null;T.twin=false;T.hunt=T.broad=T.dive=T.auto=0;T.boost=Math.max(0,T.boost-1);T.fuel=T.tank;T.drove=0;this.phase='act';this.emit('again',{side:this.side});return}
    for(const i of this.items)if(!i.gate&&i.left<99)i.left--;this.items=this.items.filter(i=>i.left>0);const t=this.tanks[this.side];t.ice=false;t.blind=false;this.gust=0;this.turn++;this.hpWas[this.side]=this.tanks[this.side].hp;this.side=1-this.side;this.begin()}
  // Первые метры полёта для стрелки прицела.
  preview(side){const t=this.tanks[side],len=t.trace?400:t.blind?0:t.sight,s=this.shell(side,t.e,t.p,t.shot||'shell'),out=[];let way=0,nx=1.2;if(s.kind==='hail')s.kind='shell';
    for(let k=0;k<1100&&way<len;k++){const a=s.x,b=s.y,j=s.jumps,r=this.fly(s,true);if(r)break;if(s.jumps===j)way+=hyp(s.x-a,s.y-b);if(way>nx){nx+=1;out.push([s.x,s.y,t.trace?.2:way/len])}}return out}
}

// ---- Соперник ----
// ults: включает коронный приём, тогда next() может вернуть {do:'ult'}.
// wit: 1 думает, какую карту сыграть, 0 играет наугад. err это ошибка прицела.
class Brain{
  constructor(side,rnd,err=.05,wit=1,ults=false){Object.assign(this,{side,rnd,err,wit,ults,shots:0});this.reset()}
  reset(){this.moved=false;this.tries=0;this.blocked=undefined;this.memo={}}
  gauss(){return Math.sqrt(-2*Math.log(1-this.rnd()))*Math.cos(6.2832*this.rnd())}
  trace(b,e,p,kind){const s=b.shell(this.side,e,p,kind||'shell'),c=b.center(1-this.side),own=b.center(this.side);if(kind==='hail')s.kind='shell';
    for(let k=0;k<900;k++){const r=b.fly(s,true);if(r){if(r==='gone')return 99;const d=hyp(s.x-c.x,s.y-c.y);return kind!=='flame'&&hyp(s.x-own.x,s.y-own.y)<4?99:d}}return 99}
  solve(b,kind,fast){
    let best={d:999,e:.9,p:.8};b.h=1/50;const fix=SHOT[kind||'shell'].fix,dp=fix?1:fast?.055:.04,de=fix?.03:fast?.15:.1;
    for(let e=fix?-.2:.2;e<1.5;e+=de)for(let p=.2;p<=1;p+=dp){const d=this.trace(b,e,p,kind)+this.rnd()*.3;if(d<best.d)best={d,e,p}}
    b.h=0;if(!fast)for(let k=0;k<45;k++){const w=k<25?1:.35,e=best.e+(this.rnd()-.5)*(fix?.05:.1)*w,p=clamp(best.p+(this.rnd()-.5)*.06*w,0,1),d=this.trace(b,e,p,kind);if(d<best.d)best={d,e,p}}
    return best;
  }
  reach(b,kind){return this.memo[kind]??=this.solve(b,kind,true).d}
  place(b,id){
    const me=b.tanks[this.side],foe=b.tanks[1-this.side],f=b.face(this.side),r=this.rnd,g=x=>b.ground(x);
    if(!this.wit&&CARDS[id].where)return[0,1].map(()=>({x:r()*64,y:8+r()*13}));
    switch(id){
      case'meteor':return[{x:foe.x+(foe.frozen?0:(r()-.5)*4)}];
      case'mine':return[{x:foe.x+(r()<.5?-1:1)*(3.5+r()*2)}];
      case'pit':return[{x:foe.x}];case'oil':case'hive':return[{x:foe.x+(r()-.5)*2}];case'geyser':{const m=b.items.find(i=>i.k==='mine'&&i.by===this.side);return[{x:foe.x+(m?Math.sign(foe.x-m.x)*1.5:(r()-.5)*3)}]}
      case'totem':return[{x:me.x-f*(4+r()*2)}];case'rink':return[{x:foe.x}];
      case'mound':return[{x:b.items.some(i=>i.by!==this.side&&i.k==='turret')||r()<.5?me.x+f*6:foe.x}];
      case'turret':case'flak':return[{x:me.x-f*(3.5+r()*2)}];
      case'wall':return[{x:me.x+f*(4+r()*2)}];
      case'pad':return[{x:foe.x-f*(3.6+r()*2)}];
      case'tornado':return[{x:me.x+f*(5+r()*4)}];
      case'leap':return[{x:me.x+(r()<.5?-1:1)*(8+r()*7)}];
      case'hole':return[{x:me.x+f*(8+r()*3),y:g(me.x)+9+r()*3}];
      case'portal':{let best=null,bd=1e9;for(let k=0;k<4;k++){const c=[{x:me.x+f*(6+r()*6),y:g(me.x)+7+r()*5},{x:foe.x-f*(5+r()*5),y:g(foe.x)+6+r()*5}].map(q=>({x:q.x,y:Math.min(20.9,q.y)}));
        const q=b.snap(this.side,id,c[0]),w=q&&b.snap(this.side,id,c[1],q);if(!w)continue;b.add({k:'portal',by:-1,ax:q.x,ay:q.y,bx:w.x,by2:w.y});const d=this.solve(b,null,true).d;b.items.pop();if(d<bd){bd=d;best=[q,w]}}return best||[{x:20,y:18},{x:44,y:18}]}
    }return[];
  }
  value(b,id){
    const me=b.tanks[this.side],foe=b.tanks[1-this.side],mine=this.side,his=1-this.side,on=(k,by)=>b.items.filter(i=>i.k===k&&i.by===by).length,up=b.star(mine,id);
    if(CARDS[id].group==='trap'&&me.traps.length>=b.lids(me))return .2;
    const blocked=this.reach(b,'shell')>3.5,aimed=b.items.some(i=>i.k==='meteor'&&i.by===mine),danger=b.items.some(i=>i.k==='meteor'&&i.by===his&&Math.abs(i.x-me.x)<7),gap=Math.abs(me.x-foe.x),low=me.hp/me.max;
    const fits=(v,lim=2.4)=>this.reach(b,id)<lim?v:.2,path=d=>b.items.some(i=>['mine','meteor','fire'].includes(i.k)&&i.by===mine&&(i.x-foe.x)*d>0&&Math.abs(i.x-foe.x)<9);
    switch(id){
      case'thief':return 3.1;case'echo':{const o=b.alt(mine,'echo')?me:foe;return o.lastCard&&CARDS[o.lastCard].cost>1?3.3:.5}
      case'saw':return fits(3.6);case'ball':return fits(3.4);case'anvil':return fits(3.9);case'acid':return fits(3.7);
      case'oil':return me.shot&&['fire','bomb','flame'].includes(me.shot)?4.2:3.1;case'hive':return on('hive',mine)?.5:3.7;case'geyser':return on('mine',mine)?4.6:3.6;case'totem':return on('totem',mine)?1:b.round<6?3.6:2;
      case'rink':return on('rink',mine)?.3:2.6;case'rain':return me.hand.some(h=>h.id==='bolt'||h.id==='freeze')?3.8:b.items.some(i=>i.k==='fire'&&Math.abs(i.x-me.x)<4)?4.2:1.2;case'dice':return 3.5;case'gift':return 3.7;
      case'drain':return low<.85&&(me.shot||me.energy>3)&&!blocked?4.3:1.5;case'dive':return blocked?3.4:1.8;case'toll':return 3.4;case'scan':return foe.traps.length?5.5:b.alt(mine,'scan')&&b.items.some(i=>i.by===his&&['turret','copter','flak','hive','totem'].includes(i.k))?4.5:b.items.some(i=>i.k==='mine'&&i.by===his)?3.2:.2;case'net':return 3.2;case'tick':return me.hp<45?6:3.3;
      case'rocket':return fits(3.6);case'volley':return blocked?2:3.6;case'grenade':return fits(3.6);case'boom':return fits(3.8);case'magnet':return fits(3.7);case'hail':return blocked?3:4;
      case'bomb':return fits(4.1,3.2);case'rail':return fits(5,1.8);case'air':return fits(4.2,3);case'minigun':return fits(4,2);case'flame':return gap<(up?49:39)?fits(6,2.6):0;
      case'fire':return 3.5;case'snow':return fits(3.5);case'drill':return blocked||foe.traps.length||on('flak',his)?4.8:3.1;
      case'charge':return me.shot?4.5:me.energy>3?1.4:3.1;case'twin':return me.shot?5:me.energy>4?2:3.4;case'tracer':return blocked?1:2.6;case'battery':return me.energy>=6?3.2:2.6;
      case'fuel':if(b.alt(mine,'fuel')&&!me.ice)return 1.8;return me.ice&&danger?7:me.trait==='dynamo'?2.2:1.8;case'meteor':return 4.6;case'freeze':return aimed?7:foe.wet?4.4:me.shot&&['bomb','anvil','rail','rocket'].includes(me.shot)?4:b.arena==='lava'&&b.ground(foe.x)<b.lava+1?5:1.5;
      case'mine':return aimed?4:2.7;case'pit':return on('fire',mine)?3.8:3;case'mound':return on('turret',his)?3:1.7;case'rampart':return blocked?.5:2.9;
      case'turret':return on('turret',mine)<2?4.4:1;case'deckgun':return 4;case'copter':return on('copter',mine)?1:4.7;case'flak':return on('flak',mine)?1:3.9;
      case'wall':return on('wall',mine)?.5:3.1;case'tornado':return on('tornado',mine)?.3:up?4:2.5;case'hole':return on('hole',mine)?0:up?4:3;case'portal':return blocked?4.6:1.6;case'pad':return on('pad',mine)?.3:2.6;
      case'mirror':return 4.2;case'swap':return 4.3;case'counter':return 3.6;case'thorns':return low<.9?3.5:2.6;case'eject':return 4;case'phoenix':return low<.55?5:1.4;
      case'shield':return danger?5:3.4;case'fog':return 3.6;case'storm':return 3.7;case'repair':return low<.7?4.4:0;case'balloon':return danger||b.lava>5?6:blocked?4.4:2.4;
      case'push':return path(b.face(mine)*(b.alt(mine,'push')?-1:1))?5:me.ice?0:gap<30?2.2:1.5;case'lasso':return path(-b.face(mine))?6:me.hand.some(h=>h.id==='flame')&&gap<44?5:1.8;
      case'trade':return danger||b.items.some(i=>i.k==='fire'&&Math.abs(i.x-me.x)<4)?6.5:1;case'leap':return danger?6:b.items.some(i=>i.k==='fire'&&Math.abs(i.x-me.x)<4)?4:1.6;
      case'bolt':{const top=i=>b.feet(i)+2.5,w=Math.max(0,...b.items.filter(i=>i.k==='wall'||i.k==='turret').map(i=>b.ground(i.x)+(i.k==='wall'?7:1.8)));return top(his)>w&&(top(his)>top(mine)||up)?(foe.wet?8:6.5):0}
      case'quake':return(on('wall',his)+on('turret',his)*2+on('flak',his)*1.5-(up?0:on('wall',mine)+on('turret',mine)*2))*1.8+(blocked?4:0)}
    return 1;
  }
  // Следующее действие хода: карта, поездка или выстрел.
  next(b){
    const me=b.tanks[this.side];
    if(this.ults&&me.heat>=100&&this.wit){const foe=b.tanks[1-this.side],near=()=>this.reach(b,me.shot||'shell')<3;
      if({hunter:near,ram:()=>true,again:()=>true,arrest:()=>foe.energy>=3,stars:()=>true,broad:near,surge:()=>me.energy<=3}[me.ult]()){this.memo={};return{do:'ult'}}}
    // Огнемёт в руке: сначала подъехать, если до соперника чуть дальше его огня.
    if(this.wit&&!this.moved&&!me.shot&&me.fuel>0){const slot=me.hand.findIndex(h=>h.id==='flame'),gap=Math.abs(me.x-b.tanks[1-this.side].x)-(b.star(this.side,'flame')?48:38);
      if(slot>=0&&b.can(this.side,slot)&&gap>0&&gap<me.fuel){this.moved=true;this.memo={};return{do:'drive',x:me.x+b.face(this.side)*Math.min(gap+1.5,me.fuel)}}}
    // Против закрытой ловушки: первой идёт дешёвая карта (вдруг перехват), а дорогой снаряд лучше приберечь.
    const lid=b.tanks[1-this.side].traps.length,wary=h=>{if(!lid)return 0;const c=CARDS[h.id],p=b.cost(h,this.side);return(this.tries<2?1-p*.7:0)-(c.group==='shot'&&h.id!=='drill'?p*.7:h.id==='charge'||h.id==='twin'?2:0)};
    if(this.tries++<8){
      const c=me.hand.map((h,slot)=>({slot,id:h.id,v:!b.can(this.side,slot)?-1:this.wit?this.value(b,h.id)+this.rnd()*.8+(h.stolen?.5:0)+(b.cost(h,this.side)===0?2:0)+wary(h):this.rnd()*6})).filter(o=>o.v>=0).sort((a,z)=>z.v-a.v)[0];
      if(c&&c.v>=(me.energy>=6?1.6:3)){if(!['shield','charge','thief','echo','battery','twin'].includes(c.id))this.memo={};return{do:'play',slot:c.slot,id:c.id,pts:this.place(b,c.id)}}
    }
    // Нечего играть: отложить самую бесполезную карту и посмотреть, что придёт.
    if(this.ults&&this.wit&&me.skips>0&&me.energy>0){const c=me.hand.map((h,slot)=>({slot,v:b.canSkip(this.side,slot)?this.value(b,h.id):9})).sort((a,z)=>a.v-z.v)[0];if(c&&c.v<2){this.tries=Math.min(this.tries,6);return{do:'skip',slot:c.slot}}}
    if(!this.moved){this.moved=true;const bad=b.items.find(i=>(i.k==='meteor'&&i.by!==this.side&&Math.abs(i.x-me.x)<6.5)||i.k==='fire'&&Math.abs(i.x-me.x)<3.6);let x=me.x+(this.rnd()-.5)*8;
      if(bad){const w=bad.k==='fire'?4.2:7;x=me.x<bad.x&&bad.x-w>3||bad.x+w>61?bad.x-w:bad.x+w}
      else if(b.lava>0){let h=-1;for(let q=-8;q<=8;q++){const X=clamp(me.x+q,3,61),y=b.ground(X)-Math.abs(q)*.05;if(y>h){h=y;x=X}}}
      this.memo={};if(me.fuel>0)return{do:'drive',x}}
    const s=this.solve(b,me.shot),bait=this.wit&&!me.shot&&b.tanks[1-this.side].traps.length&&this.rnd()<.5;if(bait)s.p=clamp(s.p-.07,0,1);const er=this.err*(1+1.2/(1+this.shots++))*(me.blind?2.2:1)*(me.trace?.5:1),fix=SHOT[me.shot||'shell'].fix;this.reset();if(me.dive&&!fix){me.auto=this.gauss()*er*22||.01;if(s.d>3){s.e=.95;s.p=clamp(Math.sqrt(Math.abs(b.tanks[1-this.side].x-me.x)*b.G*1.35)/(VMAX),.35,1)}}
    return{do:'fire',e:clamp(s.e+this.gauss()*er*(fix?.45:.4),-.25,1.5),p:clamp(s.p+this.gauss()*er*.8,0,1)};
  }
}
root.CardWar={...root.CardData,learned,trim,squad,R,SHOT,WORLD,N,Z,VMAX,Battle,Brain,shuffle,clamp};
})(typeof window==='undefined'?globalThis:window);
