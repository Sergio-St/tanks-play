// Враги и боссы похода: кто они, как ведут себя в бою и как выглядят.
// Правило боя (rule) задаёт поход, повадка врага (trick) живёт здесь и работает вместе с любым правилом.
// Подключение: data, deck.js, atlas.js, foes.js. Ядро боя cards/core.js не меняется, повадки вешаются на готовый бой в setup().
(function(root){
const M=90,Z=.85,PAD=1.3; // точек рисунка на метр, масштаб танка в ядре, на сколько ядро само округляет цель
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),WORLD=64;
// ---- Общие приёмы ----
const word=(b,id)=>b.emit('rule',{id:'f_'+id});
// Удар по месту: метка видна игроку весь его ход, срабатывает в начале следующего хода врага.
const mark=(b,o)=>b.marks.push({r:4.5,dmg:18,shove:0,kind:'tnt',...o,x:clamp(o.x,2,WORLD-2)});
function land(b){for(const m of b.marks.splice(0)){if(b.over)return;const me=b.tanks[0],d=me.x-m.x;b.emit('boom',{x:m.x,y:b.ground(m.x),r:m.r*.8,kind:m.kind==='rock'?'meteor':'bomb'});
  if(m.fire)b.add({k:'fire',by:1,x:m.x,left:3});if(!me.lift&&Math.abs(d)<m.r){if(m.shove)b.shove(0,Math.sign(d)||-1,m.shove);b.hurt(0,m.dmg,1,'near')}}}
// Куда враг может встать: не ближе near к игроку и не ближе far к старому месту.
function spot(b,rnd,near=13,far=6,lo=34,hi=60){const me=b.tanks[0].x,x=b.tanks[1].x;for(let i=0;i<40;i++){const n=lo+rnd()*(hi-lo);if(Math.abs(n-me)>near&&Math.abs(n-x)>far)return n}return x}
const gap=b=>Math.abs(b.tanks[0].x-b.tanks[1].x),away=b=>b.face(1); // куда отлетает игрок от врага
const hot=k=>k==='fire'||k==='flame',shot=q=>!['fire','lava','thorns','bees'].includes(q.kind);
// Правила, где врагу нельзя уходить с места или прыгать за спину.
const bound=b=>['sumo','flee','edge','ram','hold','sleep'].includes(b.boss);
// Высота полёта: не выше, чем видно на экране.
const soar=(b,h)=>{const f=b.tanks[1];f.lift=Math.max(2,Math.min(h,21-b.top()-b.ground(f.x)))};
const step=(lo,hi)=>(b,brain,st)=>{ // сначала подъехать, потом действовать как обычно
  const foe=b.tanks[1],g=gap(b);if(!st.went&&foe.fuel>0&&(g>hi||g<lo)){st.went=1;return{do:'drive',x:foe.x+b.face(1)*(g>hi?Math.min(g-hi+1,foe.fuel):-3)}}return brain.next(b)};

// ---- Повадки ----
// text видит игрок до боя, note висит над врагом в бою: что он сделает дальше.
// init начало боя, turn начало хода врага, mine начало хода игрока, take меняет урон по врагу, hurt после урона по врагу, dealt после урона игроку в ход врага, boom после взрыва, next ход вместо бота.
const TRICK={
  sting:{name:'Яд',text:'Скорпион подползает и жалит. Два хода после укола любой урон по вам на четверть больше. Держите его подальше.',next:step(14,24),
    dealt(b,d,kind){if(kind!=='fire'&&!b.tanks[0].acid){b.tanks[0].acid=3;word(b,'sting')}}},
  grow:{name:'Растёт',text:'Кактус не ездит. Если за ход по нему не попали, он прибавляет 8 прочности, растёт и бьёт сильнее.',init(b,me,foe,st){st.size=0;st.hit=1},
    turn(b,me,foe,st){if(!st.hit){foe.hp=Math.min(foe.max,foe.hp+8);if(st.size<4){st.size++;foe.pow*=1.06}word(b,'grow');b.emit('heal',{side:1})}st.hit=0},hurt(b,q,st){if(q.d>3)st.hit=1},note:(b,st)=>st.hit?'':'Вырастет, если не попасть',box:(st,p)=>[p[0],p[1],p[2]*(1+st.size*.07)]},
  curl:{name:'Клубок',text:'Каждый второй ход броненосец сворачивается: урон по нему вдвое меньше, зато он не стреляет, а катится на таран. Остановит стена.',init(b,me,foe,st){st.curl=0},
    turn(b,me,foe,st){st.curl=b.round%2===0;st.went=0;if(st.curl){foe.fuel*=1.8;word(b,'curl')}},take:(b,q,st)=>st.curl?q.d*.5:q.d,
    next(b,brain,st){if(!st.curl)return step(10,18)(b,brain,st);const me=b.tanks[0],foe=b.tanks[1];if(!st.went++&&foe.fuel>0)return{do:'drive',x:me.x-b.face(1)*8,long:1};
      if(gap(b)<10.6&&!me.lift){word(b,'bump');b.emit('boom',{x:me.x-b.face(1)*2.5,y:b.feet(0)+1.4,r:2.2,kind:'mini'});b.shove(0,away(b),5);b.hurt(0,13,1,'near')}return{do:'pass'}},
    note:(b,st)=>st.curl?'Свернулся: урон вдвое меньше':'Потом покатится на вас',box:(st,p)=>st.curl?[-130,130,-280]:p},
  tnt:{name:'Динамит',text:'Через ход под вас летит связка динамита. Она взорвётся после вашего хода, поэтому отъезжайте от красного круга.',
    turn(b,me,foe,st){if(b.round%2===0){mark(b,{x:me.x,r:5,dmg:21,shove:4});if(foe.hp<foe.max/2)mark(b,{x:me.x+(b.rnd()<.5?-9:9),r:4,dmg:16,shove:3});word(b,'tnt')}},note:b=>b.round%2?'Готовит динамит':''},

  melt:{name:'По шару',text:'Каждая треть прочности это один шар. Потеряв шар, снеговик становится ниже, и попасть труднее. Огонь бьёт его в полтора раза сильнее.',init(b,me,foe,st){st.lost=0},
    take:(b,q)=>hot(q.kind)||q.src==='fire'||q.src==='flame'?q.d*1.5:q.d,hurt(b,q,st){const f=b.tanks[1],n=f.hp>f.max*2/3?0:f.hp>f.max/3?1:2;if(n>st.lost){st.lost=n;word(b,'melt')}},box:(st,p)=>[p[0],p[1],[-520,-360,-230][st.lost]]},
  slide:{name:'Скользит',text:'Пингвин ни секунды не стоит: каждый ход он в новом месте. Прошлый выстрел не повторить, прицел считайте заново.',
    turn(b,me,foe){if(!bound(b)&&b.round>1){const x0=foe.x;foe.x=spot(b,b.rnd,15,7,34,60);b.emit('leap',{side:1,x0})}},note:b=>bound(b)?'':'Сейчас уедет'},
  jump:{name:'Прыжок',text:'Каждый третий ход йети прыгает, иногда прямо вам за спину. Если приземлится близко, отбросит. Не забудьте развернуть прицел.',
    turn(b,me,foe){if(b.round%3!==2)return;const x0=foe.x,back=!bound(b)&&me.x>16&&b.rnd()<.6;foe.x=back?clamp(me.x-11-b.rnd()*4,4,60):clamp(me.x+b.face(0)*(11+b.rnd()*6),4,60);b.emit('leap',{side:1,x0});b.emit('boom',{x:foe.x,y:b.ground(foe.x),r:3.4,kind:'mini'});word(b,'jump');if(gap(b)<14&&!me.lift){b.shove(0,away(b),4);b.hurt(0,9,1,'near')}},note:b=>b.round%3===1?'Готовится к прыжку':''},
  dome:{name:'Купол',text:'Ледяной купол держит три попадания, какими бы сильными они ни были. Очередь разобьёт его быстрее, а огонь и бур пройдут насквозь.',init(b,me,foe,st){st.dome=3;st.bare=0},
    take(b,q,st){if(!st.dome||hot(q.src)||q.src==='drill'||!shot(q))return q.d;if(q.d>2){st.dome--;b.emit('block',{side:1,x:b.tanks[1].x,y:b.feet(1)+5});if(!st.dome){word(b,'dome');b.emit('break',{x:b.tanks[1].x,y:b.feet(1)+2,what:'wall'})}}return 0},
    turn(b,me,foe,st){if(!st.dome&&++st.bare>=4){st.dome=2;st.bare=0;word(b,'domeUp')}},note:(b,st)=>st.dome?`Купол: ${st.dome}`:`Без купола`,box:(st,p)=>st.dome?p:[-130,150,-300]},

  blood:{name:'Кровосос',text:'Мышь летает, мины и огонь на земле её не достают. Половину урона, который она нанесла, она забирает себе.',init(b){soar(b,5)},turn(b){soar(b,3+b.rnd()*6)},
    dealt(b,d){const f=b.tanks[1];if(f.hp>0&&f.hp<f.max){f.hp=Math.min(f.max,f.hp+d*.5);b.emit('heal',{side:1})}}},
  thread:{name:'На нити',text:'Паук то висит высоко на нити, то опускается на землю. Паутина каждый второй ход забирает половину вашего топлива.',init(b,me,foe,st){st.up=0},
    turn(b,me,foe,st){st.up=!st.up;if(st.up)soar(b,8+b.rnd()*5);else foe.lift=0;if(b.round%2===0&&!me.sk.has('paws')){me.slow=1;word(b,'web')}},note:(b,st)=>st.up?'Потом спустится':'Потом поднимется'},
  twins:{name:'Двойники',text:'Каждый ход вы видите трёх призраков, а настоящий один: фонарь горит только у него. Попадание в двойника его развеет.',init(b,me,foe,st){st.fake=[]},
    mine(b,me,foe,st,rnd){if(bound(b)){st.fake=[clamp(foe.x-9,me.x+12,60),clamp(foe.x+8,me.x+12,61)].filter(x=>Math.abs(x-foe.x)>5&&Math.abs(x-me.x)>11);return}const l=[];for(let i=0;i<60&&l.length<3;i++){const x=28+rnd()*33;if(Math.abs(x-me.x)>12&&l.every(q=>Math.abs(q-x)>7.5))l.push(x)}if(l.length){foe.x=l[0];st.fake=l.slice(1)}b.emit('ghosts',{})},
    boom(b,s,st){if(s.by===0){const n=st.fake.filter(x=>Math.abs(x-s.x)>3.6||s.y>b.ground(x)+6);if(n.length<st.fake.length){st.fake=n;word(b,'fake')}}},hurt(b,q,st){if(q.d>3)st.fake=[]}},
  seeds:{name:'Тыквята',text:'Через ход рядом с ней вырастает тыквёнок, который стреляет сам. Больше двух сразу не бывает, и каждого можно взорвать.',
    turn(b,me,foe){if(b.round%2===0&&b.items.filter(i=>i.sprout).length<2){const l=[5,-5,8,-8].map(d=>foe.x+d).filter(x=>x>3&&x<61&&Math.abs(x-me.x)>8&&!b.items.some(i=>i.sprout&&Math.abs(i.x-x)<2.5));if(l.length){b.add({k:'turret',by:1,x:l[0],shots:3,sprout:1});word(b,'seed')}}},note:b=>b.round%2?'Растит тыквёнка':''},

  vine:{name:'Лиана',text:'Мухоловка вросла в землю и каждый ход подтягивает вас на 4 метра. Подпустит вплотную и укусит на 20. Отъезжайте или держите стену.',
    turn(b,me,foe){if(b.round<2||me.lift)return;b.shove(0,-away(b),4);if(gap(b)<14){word(b,'bite');b.hurt(0,20,1,'near')}else word(b,'vine')},note:b=>gap(b)<20?'Скоро укусит':'Тянет к себе'},
  drum:{name:'Барабан',text:'Через ход горилла бьёт лапами по земле: ваши постройки рушатся, а вас отбрасывает. За ход до этого она стучит в грудь.',init(b,me,foe,st){st.drum=0},
    turn(b,me,foe,st){st.drum=b.round%2===1;if(b.round%2)return;const l=b.items.filter(i=>i.by===0&&['wall','turret','flak','totem','hive','pad','mine'].includes(i.k));for(const i of l)b.emit('break',{x:i.x,y:b.ground(i.x)+1,what:i.k});b.items=b.items.filter(i=>!l.includes(i));word(b,'drum');b.emit('boom',{x:foe.x+b.face(1)*3,y:b.ground(foe.x),r:3.5,kind:'mini'});if(!me.lift){b.shove(0,away(b),4);b.hurt(0,8+l.length*3,1,'near')}},note:(b,st)=>st.drum?'Сейчас ударит по земле':''},
  shellback:{name:'Панцирь',text:'Панцирь держит половину урона. Полный урон только в голову, но после удачного попадания черепаха прячет её на ход.',init(b,me,foe,st){st.hide=0},body:.55,
    weak:st=>st.hide?null:[170,316,-254,-146],turn(b,me,foe,st){if(st.hide)st.hide--},hurt(b,q,st){if(q.weak&&!st.hide){st.hide=2;word(b,'hide')}},note:(b,st)=>st.hide?'Голова спрятана':'Бейте в голову'},
  wreck:{name:'Бросит корабль',text:'На половине прочности краб бросает корабль: он остаётся стеной, а сам краб становится маленьким, быстрым и злым.',init(b,me,foe,st){st.bare=0},
    turn(b,me,foe,st){if(!st.bare&&foe.hp<=foe.max/2){st.bare=1;b.add({k:'wall',by:1,x:clamp(foe.x+b.face(1)*4.5,2,62),hp:2,hulk:1});foe.tank*=1.9;foe.fuel=foe.tank;foe.pow*=1.2;word(b,'wreck')}},box:(st,p)=>st.bare?[-130,300,-240]:p},

  trail:{name:'Горячий след',text:'Стойте на месте, и саламандра подожжёт землю под вами. Проезжайте хотя бы 3 метра каждый ход. Саму её огонь не берёт.',
    turn(b,me){if(b.round>1&&me.drove<3&&!me.lift){b.add({k:'fire',by:1,x:me.x,left:2});word(b,'trail')}},take:(b,q)=>hot(q.kind)?0:q.d,note:()=>'Не стойте на месте'},
  erupt:{name:'Извержение',text:'Через ход вулканчик выбрасывает три камня. Куда они упадут, видно заранее: встаньте между кругами.',
    turn(b,me,foe){if(b.round%2===0){const s=(b.rnd()-.5)*3;for(const d of[-9.5,0,9.5])mark(b,{x:me.x+d+s,r:3.7,dmg:18,kind:'rock',fire:foe.hp<foe.max/2});word(b,'erupt')}},note:b=>b.round%2?'Вот-вот извергнется':''},
  wave:{name:'Удар по земле',text:'Через ход Молот бьёт по земле, и волна бежит к вам. Её останавливает любая стена, глубокая яма или высокий холм на пути.',
    turn(b,me,foe){if(b.round%2)return;const lo=Math.min(me.x,foe.x),hi=Math.max(me.x,foe.x),top=Math.max(b.ground(lo),b.ground(hi)),low=Math.min(b.ground(lo),b.ground(hi));let stop=me.lift?me.x:0;const w=b.items.find(i=>i.k==='wall'&&i.x>lo&&i.x<hi);
      if(w)stop=w.x;else if(!stop)for(let x=hi-3;x>lo+3;x-=.5)if(b.ground(x)>top+5||b.ground(x)<low-3.6){stop=x;break}
      b.emit('wave',{x:foe.x,x2:stop||me.x});if(stop){word(b,'waveStop');if(w&&--w.hp<=0){b.items=b.items.filter(i=>i!==w);b.emit('break',{x:w.x,y:b.ground(w.x)+2,what:'wall'})}}else{word(b,'wave');b.shove(0,away(b),3);b.hurt(0,17,1,'near')}},note:b=>b.round%2?'Замахнулся: закройтесь стеной':''},
  breath:{name:'Вдох и выдох',text:'Каждый третий ход дракон дышит огнём на 24 урона. За ход до этого он вдыхает, и печь в животе открыта: попадите в неё, и он подавится.',init(b,me,foe,st){st.breath=0},
    weak:st=>st.breath?[-60,110,-220,-70]:null,turn(b,me,foe,st){if(st.breath){st.breath=0;word(b,'breath');b.emit('flames',{});if(!me.lift)b.hurt(0,24,1,'fire');for(const d of[-3.5,3.5])b.add({k:'fire',by:1,x:clamp(me.x+d,1,63),left:3})}else if(b.round%3===2){st.breath=1;word(b,'inhale')}},
    hurt(b,q,st){if(st.breath&&q.weak&&b.tanks[1].hp>0){st.breath=0;word(b,'choke')}},note:(b,st)=>st.breath?'Вдыхает! Бейте в живот':''},

  // Боссы
  steam:{name:'Пар копится',text:'Каждый ход стрелка манометра идёт вверх. На третий Чайник свистит, обжигает паром и отбрасывает вас. Попадите сверху в крышку, и пар выйдет.',init(b,me,foe,st){st.steam=0},
    weak:()=>[-150,130,-604,-505],turn(b,me,foe,st){if(++st.steam<3)return;st.steam=0;st.blow=1;word(b,'steam');b.emit('steam',{});b.shove(0,away(b),8);b.hurt(0,18,1,'near')},hurt(b,q,st){if(q.weak){if(st.steam)word(b,'vent');st.steam=0}},note:(b,st)=>`Пар: ${st.steam} из 3`},
  stomp:{name:'Топот',text:'Ледокол каждый ход шагает к вам. Подойдёт вплотную и поднимет на бивни. Попадание в ноги задержит его на ход, а больнее всего бить в синий реактор на лбу.',init(b,me,foe,st){st.trip=0},
    weak:()=>[264,368,-584,-480],turn(b,me,foe,st){if(st.trip){st.trip=0;return}if(b.asleep||foe.ice)return;st.walk=1;b.shove(1,b.face(1),b.hot?8:6);if(gap(b)<14){word(b,'tusk');b.emit('boom',{x:me.x,y:b.feet(0)+1.4,r:3,kind:'mini'});if(!me.lift){b.shove(0,away(b),7);b.hurt(0,22,1,'near')}const x0=foe.x;foe.x=clamp(me.x-away(b)*26,6,57);b.emit('leap',{side:1,x0})}},
    hurt(b,q,st){if(!st.trip&&q.y!==undefined&&q.y<b.feet(1)+2.4&&q.d>4&&shot(q)){st.trip=1;word(b,'trip')}},note:(b,st)=>st.trip?'Споткнулся: этот ход стоит':gap(b)<20?'Следующий шаг: бивни!':'Идёт на вас'},
  wings:{name:'В полёте',text:'Сова летает и каждый ход меняет высоту. Попадите в глаза или снимите 24 прочности за ход, и она упадёт: пропустит ход, а урон по ней вырастет.',init(b,me,foe,st){st.down=0;st.sum=0;soar(b,5)},
    weak:()=>[-90,170,-540,-420],mine(b,me,foe,st){st.sum=0},turn(b,me,foe,st){if(!st.down)soar(b,4+b.rnd()*6)},take:(b,q,st)=>st.down?q.d*1.25:q.d,
    hurt(b,q,st){if(st.down||!shot(q))return;st.sum+=q.d;if(q.weak||st.sum>=24){st.down=1;b.tanks[1].lift=0;word(b,'fall')}},next(b,brain,st){if(st.down){st.down=0;soar(b,4+b.rnd()*4);return{do:'pass'}}return brain.next(b)},note:(b,st)=>st.down?'Упала: урон больше':'Бейте в глаза'},
  heads:{name:'Три головы',text:'Идол стоит столбом из трёх голов. Верхняя держит магнит, средняя через ход отражает снаряд, нижняя прыгает. Каждая треть прочности сбивает одну голову вместе с её силой.',init(b,me,foe,st){st.lost=0;st.hop=0},
    turn(b,me,foe,st){if(st.lost===1&&b.round%2===0&&!foe.traps.includes('mirror')){foe.traps.push('mirror');word(b,'glass')}
      if(st.lost===2){const x0=foe.x;foe.x=spot(b,b.rnd,12,6,30,60);b.emit('leap',{side:1,x0});b.emit('boom',{x:foe.x,y:b.ground(foe.x),r:3,kind:'mini'});if(gap(b)<16&&!me.lift){b.shove(0,away(b),4);b.hurt(0,9,1,'near')}}},
    hurt(b,q,st){const f=b.tanks[1],n=f.hp>f.max*2/3?0:f.hp>f.max/3?1:2;if(n>st.lost){st.lost=n;word(b,'head'+n);b.items=b.items.filter(i=>!(i.k==='hole'&&i.left>50));if(n===2)f.traps=f.traps.filter(k=>k!=='mirror');b.emit('break',{x:f.x,y:b.feet(1)+[0,6,3.5][n],what:'wall'})}},
    note:(b,st)=>['Магнит гнёт снаряды',b.tanks[1].traps.includes('mirror')?'Зеркало готово!':'Зеркало остыло: бейте','Прыгает каждый ход'][st.lost],box:(st,p)=>[p[0],p[1],[-720,-510,-276][st.lost]]},
  dig:{name:'Под землёй',text:'Каждый второй ход Крот ныряет, и снаряды его не берут, только бур. Вылезет он там, где вы стояли: уезжайте от метки. Попадание в фонарь на каске ослепит его.',init(b,me,foe,st){st.under=0},
    weak:st=>st.under?null:[74,154,-520,-440],
    turn(b,me,foe,st){if(st.under){st.under=0;const x=st.to,d=me.x-x;foe.x=clamp(Math.abs(d)<10?me.x+(x>me.x||me.x<14?10:-10):x,4,60);if(Math.abs(foe.x-me.x)<9)foe.x=clamp(me.x+(me.x<32?10:-10),4,60);word(b,'emerge');b.emit('boom',{x,y:b.ground(x),r:4.5,kind:'bomb'});if(Math.abs(d)<5.5&&!me.lift){b.shove(0,Math.sign(d)||-1,3);b.hurt(0,25,1,'near')}st.dive=0}
      else if(b.round%2===0&&!foe.ice){st.under=1;st.from=foe.x;st.to=me.x;word(b,'dig');foe.x=clamp((foe.x+me.x)/2,me.x+(foe.x>me.x?9:-30),me.x+(foe.x>me.x?30:-9))}},
    take:(b,q,st)=>st.under&&q.src!=='drill'?0:q.d,hurt(b,q,st){if(q.weak){b.tanks[1].fog=1;word(b,'lamp')}},next:(b,brain,st)=>st.under?{do:'pass'}:brain.next(b),note:(b,st)=>st.under?'Вылезет на метке':b.round%2?'Сейчас нырнёт':''}
};
// Что крикнуть на весь экран. Коротко, до трёх слов.
const WORD={sting:'Яд!',grow:'Кактус подрос!',curl:'Свернулся!',bump:'Бум!',tnt:'Динамит!',melt:'Шар долой!',jump:'Прыжок!',dome:'Купол разбит!',domeUp:'Новый купол!',web:'Паутина!',fake:'Это двойник!',seed:'Тыквёнок!',vine:'Лиана!',bite:'Кусь!',drum:'Удар!',hide:'Спряталась!',wreck:'К чёрту корабль!',trail:'Земля горит!',erupt:'Камни летят!',wave:'Волна!',waveStop:'Волна не дошла!',breath:'Огонь!',inhale:'Вдыхает!',choke:'Подавился!',
  steam:'Свисток!',vent:'Пар вышел!',tusk:'На бивни!',trip:'Споткнулся!',fall:'Сова упала!',glass:'Зеркало!',head1:'Магнит сбит!',head2:'Зеркало разбито!',dig:'Под землёй!',emerge:'Вылез!',lamp:'Фонарь погас!'};
for(const k in WORD){WORD['f_'+k]=WORD[k];delete WORD[k]}

// ---- Кто есть кто ----
// px: видимый размер [слева, справа, верх], gun: где крепится ствол. still не ездит, fly летает.
const foe=(ch,look,name,trick,hp,err,px,gun,deck,o={})=>({ch,look,name,trick,err,px,gun,deck,still:o.still,fly:o.fly,elite:o.elite,boss:o.boss,arena:o.arena||ch,rule:o.rule||'',lean:o.lean??.6,z:o.z||(o.boss?1:o.elite?1.12:1.22),up:o.up||0,say:o.say,spec:{name,hp,fuel:o.still?0:o.fuel||7,sight:22,trait:o.trait||'climb',sign:o.sign||'leap',foe:1}});
const LIST=[
  foe('desert','Scorpio','Скорпион Жало','sting',92,.13,[-250,290,-370],[-112,-352],['acid','saw','net','pit','mine','volley','hive'],{sign:'lasso',fuel:10,say:{start:'Тссс... укол.',hit:'Приятного яда!',hurt:'Ай, хвост!',win:'Пустыня моя.',lose:'Хвост... отвалился.'}}),
  foe('desert','Cactus','Колючий Педро','grow',58,.12,[-150,110,-460],[90,-190],['thorns','volley','oil','fire','geyser','shield','grenade'],{still:1,sign:'rampart',lean:.2,say:{start:'Обнимемся?',hit:'Иголочка!',hurt:'Мой цветок!',win:'Не поливайте меня.',lose:'Завял...'}}),
  foe('desert','Dillo','Броненосец Гвоздь','curl',68,.13,[-190,280,-265],[20,-232],['ball','push','rocket','bomb','mine','charge','wall'],{sign:'twin',fuel:11,trait:'front',say:{start:'Качусь!',hit:'Страйк!',hurt:'По панцирю стучат?',win:'Кегли сбиты.',lose:'Развернулся...'}}),
  foe('desert','Cart','Сторож прииска','tnt',84,.12,[-215,215,-485],[20,-270],['mine','bomb','grenade','pit','rocket','repair','drill'],{elite:1,up:1,sign:'deckgun',lean:.8,say:{start:'Золото моё. Даже мёртвому.',hit:'Кости не врут!',hurt:'Ребро потерял!',win:'Копай себе яму.',lose:'Рассыпался...'}}),
  foe('winter','Snowman','Снеговик Ведро','melt',100,.125,[-150,150,-520],[30,-262],['snow','freeze','volley','mound','bomb','rink','fog'],{sign:'storm',lean:.2,say:{start:'Морковку не трогать!',hit:'Снежок в глаз!',hurt:'Ведро слетело!',win:'Весны не будет.',lose:'Лужа...'}}),
  foe('winter','Penguin','Пингвин Торпеда','slide',76,.12,[-200,190,-320],[50,-160],['rocket','ball','rink','volley','net','hail','push'],{sign:'leap',fuel:9,say:{start:'Полный вперёд!',hit:'В яблочко!',hurt:'Кря! То есть ой!',win:'Лёд за мной.',lose:'Тону...'}}),
  foe('winter','Yeti','Йети Бум','jump',106,.13,[-170,170,-440],[110,-262],['snow','anvil','push','bomb','mound','freeze','quake'],{sign:'lasso',lean:.2,say:{start:'РРРЫ!',hit:'БУМ!',hurt:'Больно мизинец!',win:'Йети чемпион.',lose:'Йети устал...'}}),
  foe('winter','Igloo','Хранитель льда','dome',68,.12,[-230,190,-300],[30,-130],['snow','rail','freeze','flak','bomb','wall','meteor'],{elite:1,still:1,up:1,sign:'rampart',lean:.2,say:{start:'Стучаться надо.',hit:'Сквозняк!',hurt:'Кто разбил окно?',win:'Дверь закройте.',lose:'Крыша поехала...'}}),
  foe('night','Bat','Мышь Клык','blood',70,.125,[-90,100,-250],[20,-34],['boom','thief','drain','magnet','fog','hail','volley'],{fly:1,sign:'trade',lean:0,say:{start:'Какая группа крови?',hit:'Вкусненько!',hurt:'Уши!',win:'Первая положительная.',lose:'Рассвет...'}}),
  foe('night','Spider','Паучиха Пряжа','thread',76,.12,[-170,140,-240],[-50,-226],['net','acid','oil','hive','air','grenade','fog'],{fly:1,sign:'lasso',lean:0,say:{start:'Заходи, не бойся.',hit:'Прилипло!',hurt:'Лапку оторвали!',win:'Замотаю и съем.',lose:'Нить... оборвалась.'}}),
  foe('night','Ghost','Призрак Кондуктор','twins',98,.12,[-110,120,-400],[110,-170],['echo','thief','portal','magnet','fog','dice','rocket'],{sign:'trade',lean:.1,say:{start:'Ваш билетик?',hit:'Проезд оплачен!',hurt:'Сквозь меня!',win:'Конечная.',lose:'Растворяюсь...'}}),
  foe('night','Pumpkin','Тень каньона','seeds',112,.115,[-215,215,-420],[-10,-372],['fire','hail','grenade','repair','tornado','bomb','flame'],{elite:1,up:1,sign:'deckgun',lean:.6,say:{start:'Сладость или гадость?',hit:'Конфетку!',hurt:'Семечки!',win:'Суп отменяется.',lose:'Каша...'}}),
  foe('jungle','Flytrap','Мухоловка Жужа','vine',88,.12,[-100,200,-440],[40,-298],['acid','pit','hive','oil','net','thorns','grenade'],{still:1,sign:'lasso',lean:.2,say:{start:'Обед приехал!',hit:'Ням!',hurt:'Листик!',win:'Добавки!',lose:'Подавилась...'}}),
  foe('jungle','Gorilla','Горилла Там-Там','drum',98,.12,[-185,200,-450],[10,-220],['bomb','anvil','push','minigun','ball','charge','quake'],{sign:'leap',fuel:9,lean:.3,say:{start:'ТАМ-ТАМ-ТАМ!',hit:'В ритм!',hurt:'Сбился ритм!',win:'Соло удалось.',lose:'Тишина...'}}),
  foe('jungle','Turtle','Черепаха Храмовница','shellback',66,.115,[-215,310,-250],[34,-250],['repair','flak','shield','mound','hail','rain','totem'],{sign:'rampart',fuel:4,say:{start:'Не... спеши...',hit:'Попа...ла...',hurt:'Быстро! Ой!',win:'Успела.',lose:'Опоздала...'}}),
  foe('jungle','Crab','Капитан без корабля','wreck',112,.115,[-280,300,-330],[40,-206],['volley','toll','drain','rocket','geyser','thief','mine'],{elite:1,up:2,sign:'deckgun',fuel:6,say:{start:'На абордаж, боком!',hit:'Клешнёй его!',hurt:'Трюм течёт!',win:'Корабль мой!',lose:'Рак... на горе...'}}),
  foe('lava','Salamander','Саламандра Спичка','trail',84,.115,[-260,290,-180],[40,-136],['fire','flame','oil','saw','fuel','charge','volley'],{sign:'twin',trait:'wool',fuel:11,say:{start:'Жарковато?',hit:'Чирк!',hurt:'Шипит!',win:'Уголёк.',lose:'Погасла...'}}),
  foe('lava','Volcano','Вулканчик Пых','erupt',120,.11,[-210,215,-370],[0,-330],['grenade','meteor','fire','bomb','anvil','geyser','pit'],{sign:'rampart',trait:'wool',fuel:4,say:{start:'Пых... пых...',hit:'Бабах!',hurt:'Кратер чешется!',win:'Извергся красиво.',lose:'Остыл...'}}),
  foe('lava','Hammer','Кузнец Молот','wave',106,.11,[-170,230,-440],[90,-250],['rail','anvil','wall','turret','shield','magnet','charge'],{sign:'deckgun',trait:'front',lean:.2,say:{start:'Перекую.',hit:'Звонко!',hurt:'Вмятина!',win:'Ковка окончена.',lose:'Заржавел...'}}),
  foe('lava','Dragon','Дракон Печка','breath',104,.105,[-190,340,-490],[160,-400],['flame','rocket','air','meteor','fire','counter','acid'],{elite:1,up:2,sign:'storm',trait:'wool',lean:.3,say:{start:'Кто разбудил печь?',hit:'С корочкой!',hurt:'Чешую поцарапал!',win:'Кушать подано.',lose:'Дрова кончились...'}}),
  // Боссы
  foe('desert','BossKettle','Железный Чайник','steam',54,.125,[-270,270,-600],[210,-230],['fire','rocket','bomb','push','battery','mine','repair'],{boss:'kettle',rule:'fort',still:0,fuel:4,sign:'deckgun',trait:'sail',lean:.3}),
  foe('winter','BossMammoth','Ледокол','stomp',104,.13,[-380,420,-600],[400,-425],['snow','freeze','wall','shield','mound','push','volley'],{boss:'frost',rule:'ice',up:1,fuel:3,sign:'storm',trait:'wool',lean:.2}),
  foe('night','BossOwl','Ночная Сова','wings',100,.125,[-170,190,-600],[60,-150],['boom','tracer','magnet','bolt','flak','copter','hail'],{boss:'owl',rule:'jam',up:1,fly:1,sign:'trade',trait:'sail',lean:0}),
  foe('jungle','BossIdol','Золотой Идол','heads',118,.1,[-190,190,-720],[110,-90],['magnet','hail','thorns','echo','counter','drill','grenade'],{boss:'idol',rule:'vortex',up:2,still:1,sign:'lasso',trait:'climb',lean:.1}),
  foe('lava','BossMole','Магма-Крот','dig',80,.085,[-240,400,-520],[190,-262],['drill','grenade','swap','pit','eject','meteor','fire'],{boss:'mole',rule:'burrow',up:2,fuel:4,sign:'rampart',trait:'climb',lean:.2})
];
// Чем стреляет обычный выстрел: [снаряд на вид, сколько за выстрел, пауза между ними]. Урон делится поровну, поэтому сила боя прежняя.
const ARMS={Scorpio:['venom'],Cactus:['needle',5,.08],Dillo:['shot',3,0],Cart:['dynamite'],Snowman:['snow'],Penguin:['harpoon'],Yeti:['ice'],Igloo:['bullet',4,.1],Bat:['sound'],Spider:['web'],Ghost:['ticket'],Pumpkin:['corn',3,.12],Flytrap:['seed'],Gorilla:['bullet',4,.09],Turtle:['harpoon'],Crab:['ball'],Salamander:['fire'],Volcano:['lava'],Hammer:['nut'],Dragon:['fire'],BossKettle:['water'],BossMammoth:['icicle',5,.08],BossOwl:['missile',2,.22],BossIdol:['disc'],BossMole:['drill']};
const KIND=Object.fromEntries(LIST.map(f=>[f.look,f]));
for(const f of LIST){const t=TRICK[f.trick];f.stars=f.deck.slice(0,f.up);f.trickName=t.name;f.trickText=t.text}
const ROSTER={};for(const f of LIST)if(!f.boss)(ROSTER[f.ch]||=[]).push(f);
const BOSSES=Object.fromEntries(LIST.filter(f=>f.boss).map(f=>[f.boss,f]));

// ---- Бой ----
// Вызывается сразу после создания боя, когда у врага уже стоит look. Знакомых здесь нет, бой идёт как раньше.
function setup(b){
  const me=b.tanks[0],foe=b.tanks[1],d=KIND[foe.look];b.marks=[];if(!d)return;const t=TRICK[d.trick],st=b.st={};b.foe=d;b.beast=t;let at=null,hit=null;
  const F=()=>b.face(1),box=()=>t.box?t.box(st,d.px):d.px;
  // Прямоугольник, по которому считаются попадания, в метрах. Ядро добавит к нему свои полтора метра.
  const zone=()=>{const p=box(),k=d.z/M,l=p[0]*k+PAD,r=p[1]*k-PAD,y1=-p[2]*k-PAD,m=(p[0]+p[1])/2*k,f=F(),a=l<r?[l,r]:[m,m];return{x0:foe.x+(f>0?a[0]:-a[1]),x1:foe.x+(f>0?a[1]:-a[0]),y0:b.feet(1)+Math.min(1.19,Math.max(.6,y1)),y1:b.feet(1)+Math.max(1.19,y1)}};
  b.zone=zone;b.top=()=>st.under?1.4:-box()[2]*d.z/M;
  const own=Object.fromEntries(['center','pivot','lean','fly','boom','hurt','power','spring','salvo'].map(k=>[k,b[k].bind(b)]));
  b.lean=i=>own.lean(i)*(i?d.lean:1);
  b.center=i=>{if(!i)return own.center(0);if(st.under)return{x:foe.x,y:b.ground(foe.x)-2.4};const z=zone();return at?{x:clamp(at.x,z.x0,z.x1),y:clamp(at.y,z.y0,z.y1)}:{x:(z.x0+z.x1)/2,y:(z.y0+z.y1)/2}};
  b.pivot=i=>{if(!i)return own.pivot(0);const r=b.lean(1),c=Math.cos(r),s=Math.sin(r),x=d.gun[0]*d.z/M*F(),h=(st.lost&&d.look==='Snowman'?-d.gun[1]-[0,150,190][st.lost]:-d.gun[1])*d.z/M;return{x:foe.x+x*c-h*s,y:b.feet(1)+x*s+h*c}};
  b.fly=(s,sim)=>{const was=at;at=s;const r=own.fly(s,sim);at=was;return r};
  // Уязвимое место: туда полуторный урон, в остальное тело обычный, без прибавки за точность.
  const weakRect=()=>{const w=t.weak&&t.weak(st);if(!w)return null;const k=d.z/M,a=b.lean(1),c=Math.cos(a),q=Math.sin(a),x=(w[0]+w[1])/2*k*F(),y=-(w[2]+w[3])/2*k,X=foe.x+x*c-y*q,Y=b.feet(1)+x*q+y*c,h=(w[1]-w[0])/2*k,v=(w[3]-w[2])/2*k;return{x0:X-h,x1:X+h,y0:Y-v,y1:Y+v}};b.weakRect=weakRect;
  b.boom=(s,why)=>{const w=weakRect(),was=at,h0=hit;at=s;hit={src:s.kind,y:s.y,by:s.by,weak:!!w&&s.by===0&&Math.hypot(clamp(s.x,w.x0,w.x1)-s.x,clamp(s.y,w.y0,w.y1)-s.y)<1.05};own.boom(s,why);at=was;hit=h0;if(t.boom)t.boom(b,s,st)};
  b.spring=s=>{const was=at;at=s;own.spring(s);at=was};
  b.hurt=(i,dmg,by,kind,sharp)=>{
    if(i!==1||b.over){const hp=me.hp;own.hurt(i,dmg,by,kind,sharp);if(!i&&t.dealt&&by===1&&b.side===1&&hp-me.hp>1)t.dealt(b,hp-me.hp,kind,st);return}const q={d:dmg,kind,sharp,...(hit||{})};
    if(t.weak&&sharp){if(!q.weak){q.d=dmg/1.5*(t.body||1);q.sharp=false}}else{q.weak=false;if(t.body&&kind==='near')q.d*=t.body}
    if(t.take)q.d=t.take(b,q,st);if(q.d<.8)return;
    const up=foe.lift,n=b.events.length,hp=foe.hp;foe.lift=0;own.hurt(1,q.d,by,q.sharp?kind:kind==='near'||!sharp?kind:'hit',q.sharp);foe.lift=up;
    for(let j=n;j<b.events.length;j++){const e=b.events[j];if(e.side===1&&(e.k==='dmg'||e.k==='block'))e.y=b.feet(1)+b.top()+1.2}
    q.d=hp-foe.hp;if(t.hurt&&q.d>0)t.hurt(b,q,st)};
  // Обычный выстрел идёт из своего оружия: пулемёт бьёт очередью, двустволка дробью. Карты оружия летят как всегда.
  b.salvo=(side,e,p,kind,scale,wait)=>{if(side!==1||kind!=='shell')return own.salvo(side,e,p,kind,scale,wait);const[skin,n=1,gap=0]=ARMS[d.look];
    for(let i=0;i<n;i++){const j=n>1?gap?(b.rnd()-.5)*.02:(i-(n-1)/2)*.03:0,s=b.shell(1,e+j,p,kind);s.dmg*=scale/n;s.skin=skin;s.wait=wait+i*gap;if(n>1)s.blast=2.6;if(s.wait){s.e=e+j;s.p=p}b.shells.push(s)}};
  // Полёт у врага свой, прибавка к силе от карты «Шар» ему не положена.
  b.power=i=>{if(!i)return own.power(0);const L=foe.lift;foe.lift=0;const p=own.power(1);foe.lift=L;return p};
  if(d.still)foe.tank=foe.fuel=0;if(t.init)t.init(b,me,foe,st);
}
// Зовётся на каждое событие боя, после Deck.onEvent.
function onEvent(b,e,rnd=b.rnd){
  const t=b.beast;if(!t||e.k!=='turn'||b.over||b.asleep)return;const[me,foe]=b.tanks,st=b.st;
  if(e.side===1){st.went=0;st.walk=0;land(b);if(!b.over&&t.turn)t.turn(b,me,foe,st)}else{st.blow=0;if(t.mine)t.mine(b,me,foe,st,rnd)}}
// Бот врага. Оборачивает обычного бота, сверху его ещё может обернуть правило боя.
const mind=brain=>({reset(){brain.reset()},next:b=>b.beast&&b.beast.next?b.beast.next(b,brain,b.st):brain.next(b)});
const note=b=>b.beast&&b.beast.note&&!b.over&&!b.asleep?b.beast.note(b,b.st):'';

// ---- Рисунок ----
const A=typeof FOE_ATLAS==='undefined'?{}:FOE_ATLAS,IMG={},wait={};
const load=look=>wait[look]||=new Promise(ok=>{const i=new Image();i.onload=()=>{IMG[look]=i;ok()};i.onerror=()=>{delete wait[look];ok()};i.src='art/foe_'+look+'.webp'});
const has=look=>!!A[look],sin=Math.sin;
// Как двигается каждая часть. o: {t время, e угол ствола, v едет ли (0..1), st состояние}. at ставит часть на место, piv ось поворота, r угол, if показывать ли.
const swing=(piv,a,w,ph=0)=>({piv,r:o=>sin(o.t*w+ph)*a}),leg=(piv,ph=0)=>({piv,r:o=>o.v?sin(o.t*13+ph)*.13:0});
const spin=(...at)=>({at,piv:[0,0],r:o=>o.x*1.4});
const MOVE={
  Scorpio:{tail:swing([-120,-90],.04,2),gun:{shift:o=>[sin(o.t*2)*10,0]},legB:leg([0,-80]),legF:leg([0,-80],2),claw:swing([120,-76],.09,3)},
  Cactus:{armB:swing([-40,-190],.05,1.7),body:{scale:o=>1+(o.st.size||0)*.07}},
  Dillo:{ball:{if:o=>o.st.curl,piv:[0,-140],r:o=>o.x*.62},tail:{if:o=>!o.st.curl,...swing([-150,-90],.12,3)},legs:{if:o=>!o.st.curl,...leg([0,-60])},head:{if:o=>!o.st.curl,...swing([110,-130],.05,2)},body:{if:o=>!o.st.curl},gun:{if:o=>!o.st.curl}},
  Cart:{wheelB:spin([-100,-50],[100,-50])},
  Snowman:{b1:{if:o=>!o.st.lost},b2:{if:o=>(o.st.lost||0)<2,shift:o=>[0,o.st.lost?100:0]},gun:{shift:o=>[0,[0,100,170][o.st.lost||0]]},b3:{shift:o=>[0,[0,100,290][o.st.lost||0]],...swing([0,-300],.03,2)}},
  Penguin:{body:swing([0,-80],.04,3),gun:{}},Yeti:{armB:swing([-90,-290],.08,2.4),body:{}},
  Igloo:{body:{if:o=>!(o.st.dome??3)},crack:{if:o=>(o.st.dome??3)>0&&(o.st.dome??3)<3},dome:{if:o=>(o.st.dome??3)>0}},
  Bat:{wingB:swing([30,-110],.5,11),wingF:swing([-20,-110],-.5,11)},
  Spider:{legB:swing([0,-120],.04,4),legF:swing([0,-120],-.04,4)},
  Ghost:{body:swing([0,-300],.03,1.6),lamp:{if:o=>!o.fake,...swing([-60,-230],.07,2.2)}},
  Pumpkin:{wheelB:spin([-90,-62],[90,-62])},
  Flytrap:{jawT:{piv:[-50,-300],r:o=>-.09-.08*sin(o.t*2.6)},jawB:{piv:[-50,-280],r:o=>.05+.05*sin(o.t*2.6)}},
  Gorilla:{armB:{piv:[70,-270],r:o=>o.st.drum?-.5+sin(o.t*16)*.35:sin(o.t*2)*.04},body:{}},
  Turtle:{legB:leg([0,-80]),legF:leg([0,-80],2.4),head:{shift:o=>[o.st.hide?-130:sin(o.t*1.5)*5,o.st.hide?46:0]}},
  Crab:{ship:{if:o=>!o.st.bare,...swing([0,-100],.015,2)},legB:leg([0,-80]),legF:leg([0,-80],2),claw:swing([110,-90],.12,3)},
  Salamander:{tail:swing([-140,-70],.08,3),legB:leg([0,-60]),legF:leg([0,-60],3)},
  Volcano:{legs:leg([0,-60])},Hammer:{armB:swing([-60,-280],.05,2)},
  Dragon:{wingB:swing([-40,-280],.12,2.6),wingF:swing([-20,-270],-.1,2.6),tail:swing([-120,-90],.05,2),belly:{glow:o=>o.st.breath?.55+.45*sin(o.t*10):0},jaw:{piv:[160,-360],r:o=>o.st.breath?.32:.04+.03*sin(o.t*2)},gun:null},
  BossKettle:{wheelB:spin([-150,-150]),wheelS:spin([190,-82]),needle:{at:[[-160,-300]],piv:[0,0],r:o=>-1.9+Math.min(3,o.st.steam||0)*1.25+sin(o.t*22)*.05*(o.st.steam||0)},lid:{piv:[-150,-508],shift:o=>[0,-Math.abs(sin(o.t*(5+(o.st.steam||0)*6)))*(3+(o.st.steam||0)*7)]},gun:{piv:[210,-230],r:o=>-(o.e-.7)*.35}},
  BossMammoth:{legB:{at:[[-230,0],[130,0]],piv:[0,-250],r:o=>o.v?sin(o.t*9)*.14:0},legF:{at:[[-300,0],[200,0]],piv:[0,-250],r:o=>o.v?-sin(o.t*9)*.14:0},tail:swing([-370,-380],.14,2),head:swing([190,-420],.025,1.8)},
  BossOwl:{wingB:{piv:[40,-320],r:o=>o.st.down?.9:-sin(o.t*5.5)*.32},wingF:{piv:[-60,-320],r:o=>o.st.down?-.9:sin(o.t*5.5)*.32},eyes:{if:o=>!o.st.down&&sin(o.t*.9)<.985}},
  BossIdol:{h3:{if:o=>!o.st.lost,...swing([0,-510],.012,1.4)},magnet:{if:o=>!o.st.lost,...swing([0,-790],.16,2.2)},h2:{if:o=>(o.st.lost||0)<2}},
  BossMole:{clawB:swing([-120,-190],.07,2),clawF:swing([130,-150],.07,2,1.5)}
};
// Рисует врага. Точка (0,0) стоит на земле, нос смотрит вправо, масштаб 1 это 90 точек на метр.
function draw(g,look,o={}){
  const a=A[look],m=IMG[look];if(!a||!m){if(a&&typeof Image!=='undefined')load(look);return false}o={t:0,e:.5,v:0,x:0,st:{},...o};const d=KIND[look],mv=MOVE[look]||{},z=d?d.z:1;g.save();if(z!==1)g.scale(z,z);
  const breathe=1+sin(o.t*2.3)*.012;g.scale(1/breathe,breathe);if(look==='Cactus'){const k=1+(o.st.size||0)*.07;g.scale(k,k)}
  for(const[n,u,v,w,h,x,y]of a.p){let q=mv[n];if(q===null)continue;if(q&&q.if&&!q.if(o))continue;q=q||{};if(n==='gun'&&!q.r)q={...q,piv:d.gun,r:()=>-o.e};
    for(const at of q.at||[[0,0]]){g.save();g.translate(at[0],at[1]);if(q.shift)g.translate(...q.shift(o));if(q.r){g.translate(...q.piv);g.rotate(q.r(o));if(n==='gun'&&o.kick)g.translate(-20*o.kick,0);g.translate(-q.piv[0],-q.piv[1])}g.drawImage(m,u,v,w,h,x/a.k,y/a.k,w/a.k,h/a.k);
      if(q.glow){const k=q.glow(o);if(k>0){g.globalCompositeOperation='lighter';g.globalAlpha=k*.7;g.drawImage(m,u,v,w,h,x/a.k,y/a.k,w/a.k,h/a.k)}}g.restore()}}
  g.restore();return true}
const HALO={desert:'rgba(255,246,214,.55)',winter:'rgba(225,245,255,.45)',night:'rgba(214,200,255,.6)',jungle:'rgba(255,250,214,.5)',lava:'rgba(255,205,130,.5)'};
// Вся картинка врага в бою: сам зверь, двойники, нить паука, холмик Крота. v: {g,sx,sy,k точек экрана на точку рисунка,time,x,feet,lean,moving}
function inBattle(b,v){
  const{g,sx,sy,k,time}=v,foe=b.tanks[1],look=foe.look,st=b.st||{},dead=b.over&&b.winner!==1,f=b.face(1);if(!has(look))return false;
  if(b.fired!==b.kicked){b.kicked=b.fired;b.kickAt=time}const kick=b.kickAt===undefined?0:Math.max(0,1-(time-b.kickAt)*6);
  const one=(x,y,o)=>{g.save();g.translate(sx(x),sy(y));g.rotate(-(o.lean||0));g.scale((b.tanks[0].x>x?1:-1)*k,k);if(foe.flash&&!o.fake)g.filter='brightness(1.7)';if(dead)g.filter='brightness(.35)';if(o.a)g.globalAlpha=o.a;draw(g,look,{t:time+(o.ph||0),e:foe.e,v:v.moving?1:0,x:-x*f,st,kick,...o});g.restore()};
  if(st.under){const x=v.x;for(const[q,s]of[[x,1],[x+(foe.x>st.to?3.4:-3.4),.6],[x+(foe.x>st.to?6:-6),.35]]){g.save();g.translate(sx(q),sy(b.ground(q))+6+sin(time*14+q)*3);g.scale(k*s,k*s);const a=A.Mound,m=IMG.Mound;if(m){const[,u,w,W,H,X,Y]=a.p[0];g.drawImage(m,u,w,W,H,X/a.k,Y/a.k,W/a.k,H/a.k)}g.restore()}return true}
  // Мягкий свет за спиной, чтобы зверь не сливался с фоном своей карты.
  const halo=(x,y)=>{const h=b.top()*90*k,r=h*.95,X=sx(x),Y=sy(y)-h*.5,c=g.createRadialGradient(X,Y,0,X,Y,r);c.addColorStop(0,HALO[b.arena]||'rgba(255,240,200,.5)');c.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=c;g.fillRect(X-r,Y-r,r*2,r*2)};
  if(!dead)halo(v.x,v.feet);
  if(look==='Spider'&&v.feet>b.ground(v.x)+.5){g.lineCap='round';for(const[w,c]of[[9,'#1a0d12'],[4,'#e8e4ff']]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(sx(v.x)+30*k*f*-1,-60);g.lineTo(sx(v.x)+30*k*f*-1,sy(v.feet)-200*k);g.stroke()}}
  if(look==='Ghost'){(st.fake||[]).forEach((x,i)=>halo(x,b.ground(x))||one(x,b.ground(x)+.5+sin(time*2+i*2)*.25,{fake:1,a:.8,ph:i*2+1}));one(foe.x,b.ground(foe.x)+.5+sin(time*2)*.25,{a:.8});return true}
  const y=v.feet+(b.foe&&b.foe.fly&&v.feet>b.ground(v.x)+.5?sin(time*2.6)*.25:0);one(v.x,y,{lean:v.lean*(b.foe?b.foe.lean:1)*(v.feet>b.ground(v.x)+.5?0:1)});return true}
// Метки ударов: красный круг на земле и то, что туда прилетит.
function marks(b,v){const{g,sx,sy,K,time}=v,l=(b.marks||[]).slice();if(b.st&&b.st.under)l.push({x:b.st.to,r:5.5,kind:'mole'});
  for(const m of l){const X=sx(m.x),Y=sy(b.ground(m.x)),r=m.r*K,u=.5+.5*sin(time*7);g.save();g.globalAlpha=.16+.12*u;g.fillStyle='#ef4a3a';g.fillRect(X-r,Y-420,r*2,440);g.globalAlpha=1;g.lineWidth=8;g.strokeStyle='#ef4a3a';g.setLineDash([22,13]);g.lineDashOffset=time*50;g.beginPath();g.ellipse(X,Y,r,r*.24,0,0,7);g.stroke();g.setLineDash([]);
    g.strokeStyle='#1a0d12';g.lineWidth=6;g.lineJoin='round';if(m.kind==='tnt'){g.translate(X,Y-24);g.rotate(sin(time*9)*.08);for(let i=-1;i<2;i++){g.fillStyle='#d7322c';g.beginPath();g.roundRect(i*17-9,-26,18,50,4);g.stroke();g.fill()}g.fillStyle='#f6e6bd';g.fillRect(-28,-10,56,11);g.beginPath();g.moveTo(0,-26);g.quadraticCurveTo(6,-44,20,-42);g.stroke();g.fillStyle=u>.5?'#ffe27a':'#ff8a2c';g.beginPath();g.arc(22,-43,8+u*4,0,7);g.fill()}
    else{const y=Y-150-u*16;g.fillStyle='#ffc62e';g.beginPath();g.moveTo(X-26,y);g.lineTo(X+26,y);g.lineTo(X,y+36);g.closePath();g.stroke();g.fill()}g.restore()}}
// Рамка на уязвимом месте, пока ход игрока.
function target(b,v){const w=b.weakRect&&!b.over&&b.weakRect();if(!w)return;const{g,sx,sy,K,time}=v,x=sx((w.x0+w.x1)/2+(v.dx||0)),y=sy((w.y0+w.y1)/2),q=5*Math.sin(time*5)+14,X=(w.x1-w.x0)*K/2+q,Y=(w.y1-w.y0)*K/2+q,l=Math.min(X,Y)*.6;
  g.save();g.lineCap='round';g.lineJoin='round';for(const[z,c]of[[14,'#1a0d12'],[7,'#ffc62e']]){g.lineWidth=z;g.strokeStyle=c;g.beginPath();for(const a of[-1,1])for(const b of[-1,1]){g.moveTo(x+a*X,y+b*(Y-l));g.lineTo(x+a*X,y+b*Y);g.lineTo(x+a*(X-l),y+b*Y)}g.stroke()}g.restore()}
// Постройки зверей: тыквёнок вместо турели, корабль краба, торчащий носом вверх, вместо стены. g уже стоит на земле под постройкой, k точек экрана на точку рисунка.
function prop(g,i,b,time,k){
  if(i.hulk&&IMG.Crab){const a=A.Crab,[,u,v,w,h,x,y]=a.p.find(q=>q[0]==='ship');g.save();g.scale(k*1.15,k*1.15);g.rotate(-1.35);g.translate(260,120);g.drawImage(IMG.Crab,u,v,w,h,x/a.k,y/a.k,w/a.k,h/a.k);g.restore();return true}
  const a=A.Sprout,m=IMG.Sprout;if(!i.sprout||!m)return false;const[,u,v,w,h,x,y]=a.p[0],f=b.tanks[0].x>i.x?1:-1,z=k*(1+sin(time*4)*.03);g.save();g.scale(f*z,z);g.drawImage(m,u,v,w,h,x/a.k,y/a.k,w/a.k,h/a.k);g.restore();return true}
// Неподвижная картинка: портрет на карте, трофей, холст под размер. h: высота в точках.
function still(g,look,x,y,h,o={}){const d=KIND[look],k=h/(-d.px[2]*1.12);g.save();g.translate(x,y);g.scale((o.flip?-1:1)*k,k);const r=draw(g,look,o);g.restore();return r}

// Снаряд врага. Рисуется вместо обычного, если у него есть skin.
const poly=(g,p,c,w=5)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.lineWidth=w;g.lineJoin='round';g.strokeStyle='#1a0d12';g.stroke();g.fillStyle=c;g.fill()};
const orb=(g,x,y,r,c,w=5)=>{g.beginPath();g.arc(x,y,r,0,7);g.lineWidth=w;g.strokeStyle='#1a0d12';g.stroke();g.fillStyle=c;g.fill()};
const flame=(g,c1,c2)=>{poly(g,[[-52,0],[-24,-10],[-30,-20],[0,-18],[0,18],[-30,20],[-24,10]],c1);poly(g,[[-28,0],[-6,-9],[-6,9]],c2,1)};
const AMMO={
  venom(g){poly(g,[[-34,0],[-8,-13],[-8,13]],'#8fe03a');orb(g,2,0,15,'#8fe03a');orb(g,6,-5,4,'#efffc8',1)},needle(g){poly(g,[[-20,-4],[22,0],[-20,4]],'#f2ead2',4)},shot(g){orb(g,0,0,9,'#8d929c',4)},bullet(g){poly(g,[[-14,-5],[6,-5],[16,0],[6,5],[-14,5]],'#ffc733',4)},
  dynamite(g,t){g.rotate(t*11);for(const y of[-13,0,13])poly(g,[[-24,y-6],[24,y-6],[24,y+6],[-24,y+6]],'#d7322c',4);poly(g,[[-5,-20],[5,-20],[5,20],[-5,20]],'#f6e6bd',3);orb(g,32,0,7,'#ffe27a',3)},
  snow(g){orb(g,0,0,18,'#fff');orb(g,-5,5,4,'#cfe3f5',1)},harpoon(g){poly(g,[[-38,-3],[14,-3],[14,3],[-38,3]],'#e8d6a8',4);poly(g,[[10,-12],[36,0],[10,12]],'#c8ced8',4);poly(g,[[-38,0],[-50,-9],[-36,-6],[-36,6],[-50,9]],'#c43a30',3)},
  ice(g,t){g.rotate(t*6);poly(g,[[-20,-10],[-4,-22],[18,-14],[22,8],[4,22],[-18,14]],'#9fe0ff');poly(g,[[-4,-20],[4,2],[-14,10]],'#e6f9ff',1)},icicle(g){poly(g,[[-20,-8],[24,0],[-20,8]],'#bfeaff',4)},
  sound(g){g.lineCap='round';for(let i=0;i<3;i++)for(const[w,c]of[[11,'#1a0d12'],[5,'#d9b8ff']]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.arc(-34+i*4,0,18+i*14,-.65,.65);g.stroke()}},
  web(g,t){g.rotate(t*5);orb(g,0,0,18,'#f4f0ff');g.strokeStyle='#a99cd0';g.lineWidth=2.5;for(let i=0;i<4;i++){g.rotate(.785);g.beginPath();g.moveTo(-17,0);g.lineTo(17,0);g.stroke()}},
  ticket(g,t){g.rotate(sin(t*14)*.5);poly(g,[[-22,-12],[22,-12],[22,12],[-22,12]],'#f6e6bd');g.fillStyle='#c43a30';g.fillRect(-14,-4,20,3);g.fillRect(-14,3,14,3);orb(g,14,0,4,'#4d4388',1)},
  corn(g){poly(g,[[-10,-7],[4,-9],[13,0],[4,9],[-10,7]],'#ffd23a',4)},seed(g){poly(g,[[-22,0],[-4,-13],[20,0],[-4,13]],'#8a5a1c');poly(g,[[-22,0],[-40,-10],[-34,0],[-40,10]],'#6fc24a',4)},
  ball(g){orb(g,0,0,18,'#3f444f');orb(g,-6,-6,4,'#aab0bc',1)},fire(g,t){flame(g,'#ff8a2c','#ffe27a');orb(g,6,0,17,'#ff6a2a');orb(g,8,0,9+sin(t*30)*2,'#ffe27a',1)},
  lava(g,t){flame(g,'#ff8a2c','#ffe27a');g.rotate(t*7);poly(g,[[-17,-9],[-2,-20],[18,-10],[18,10],[0,20],[-18,10]],'#5a2c2c');poly(g,[[-10,-4],[2,-10],[8,6],[-4,10]],'#ff8a2c',1)},
  nut(g,t){g.rotate(t*10);poly(g,[0,1,2,3,4,5].map(i=>[Math.cos(i*1.047)*21,sin(i*1.047)*21]),'#ff9a4a');orb(g,0,0,8,'#3a2028',4)},water(g,t){poly(g,[[-40,0],[-10,-14],[-10,14]],'#8fdcff');orb(g,2,0,17,'#8fdcff');orb(g,7,-5,5,'#fff',1);orb(g,-26+sin(t*20)*4,-14,6,'#e8f6ff',3)},
  missile(g){flame(g,'#ff8a2c','#ffe27a');poly(g,[[-14,-9],[14,-9],[14,9],[-14,9]],'#d9dde4',4);poly(g,[[14,-9],[30,0],[14,9]],'#d7322c',4);poly(g,[[-14,-9],[-22,-18],[-4,-9]],'#5a4c9c',4);poly(g,[[-14,9],[-22,18],[-4,9]],'#5a4c9c',4)},
  disc(g,t){g.scale(1,.35+.65*Math.abs(sin(t*8)));orb(g,0,0,21,'#ffc733');orb(g,0,0,12,'#e8931f',3)},drill(g,t){poly(g,[[-22,-15],[30,0],[-22,15]],'#c8ced8');g.strokeStyle='#5a606a';g.lineWidth=4;for(let i=0;i<3;i++){const x=-18+(i*15+t*70)%45,h=15*(30-x)/52;g.beginPath();g.moveTo(x,-h);g.lineTo(x+5,h);g.stroke()}}
};
function bullet(g,s,x,y,time){const f=AMMO[s.skin];if(!f)return false;g.save();g.translate(x,y);g.rotate(Math.atan2(-s.vy,s.vx));f(g,time+s.x*.01);g.restore();return true}
// Заметные места приёмов: пыль, пар, пламя. h это {b, dust, tone, sfx} из боя. Возвращает силу тряски экрана.
function show(e,h){
  const{b,dust,tone,sfx}=h;if(!b.foe)return 0;if((e.k==='shot'||e.k==='puff')&&e.side===1)b.fired=(b.fired||0)+1;const foe=b.tanks[1],me=b.tanks[0],f=b.face(1);
  if(e.k==='wave'){for(let i=1;i<9;i++){const x=e.x+(e.x2-e.x)*i/8;dust(x,b.ground(x)+.5,7,['#c9a27a','#7a5148','#ffb52e'],10)}sfx('destroy',.7,.8);return .5}
  if(e.k==='flames'){const p=b.pivot(1);for(let i=0;i<10;i++){const u=i/9;dust(p.x+(me.x-p.x)*u,p.y+(b.feet(0)+1.5-p.y)*u,7,['#ffd84a','#ff8a2a','#ef4a3a'],7)}sfx('destroy',.7,1.3);return .5}
  if(e.k==='steam'){for(let i=0;i<7;i++)dust(foe.x+f*(2+i*2.4),b.feet(1)+3+Math.random()*2,8,['#fff','#e8eef2','#c8d4da'],9);tone(1500,2100,.7,.16,'square');return .5}
  if(e.k==='ghosts'){dust(foe.x,b.ground(foe.x)+2.5,8,['#cfe9ff','#b9a6ff'],6);for(const x of b.st.fake)dust(x,b.ground(x)+2.5,8,['#cfe9ff','#b9a6ff'],6);tone(900,300,.4,.08,'sine')}
  if(e.k==='rule'&&(e.id==='f_dig'||e.id==='f_emerge')){dust(foe.x,b.ground(foe.x)+1,26,['#7a5148','#c9a27a','#3a2430'],12);sfx('destroy',.5,.7);return .4}
  if(e.k==='rule'&&e.id==='f_fall'){dust(foe.x,b.ground(foe.x)+1,24,['#cfc4e8','#8a7ab8'],11);sfx('destroy',.6);return .5}
  return 0}

root.Foes={LIST,KIND,ROSTER,BOSSES,TRICK,WORD,setup,onEvent,mind,note,load,has,draw,still,inBattle,marks,target,prop,bullet,show,ready:look=>Promise.all([load(look),load('Mound'),load('Sprout')])};
})(typeof window==='undefined'?globalThis:window);
