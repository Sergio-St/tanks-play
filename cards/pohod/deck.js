// Карты в походе: что дают остановки, чьи танки открываются, какие колоды у боссов.
// Всё, что касается наград, собрано здесь, чтобы схему можно было поменять в одном месте.
(function(root){
const D=root.CardData;
// Карты на выбор за остановку. У босса карта одна, самая сильная.
const LOOT={
  e0:['saw','dive','swap'],e1:['drain','net','totem'],e2:['mirror','echo','charge'],e3:['toll','hive','portal'],e4:['hole','counter','acid'],
  h0:['oil','ball','scan'],h1:['rink','rain','anvil'],h2:['dice','gift','saw'],h3:['geyser','hive','toll'],h4:['drain','dive','acid'],
  bill:['push','tracer','mound'],bridge:['bomb','drill','minigun'],boomer:['push','net','thorns'],fuse:['fire','grenade','charge'],chase:['fuel','battery','minigun'],kettle:['rail'],
  santa:['flak','totem','balloon'],fort:['snow','quake','mound'],ice:['hail','eject','fog'],frost:['meteor'],
  light:['magnet','tornado','echo'],robot:['repair','thief','air'],owl:['copter'],
  flood:['boom','pad','balloon'],siege:['flame','phoenix','air'],idol:['mirror'],
  pair:['portal','counter','thief'],erupt:['hole','phoenix','tornado'],mole:['swap']
};
// Чей танк достаётся вместе с победой.
const TANK_OF={bill:'Sheriff',boomer:'Bastion',fuse:'Bastion',ice:'Hopper',light:'Aurora',robot:'Volt',flood:'Corsair'};
// spec кладётся в TANKS, rule это правило боя. fort и vortex знает само ядро, ice, jam и burrow описаны ниже.
const BOSSES={
  kettle:{look:'Kettle',arena:'desert',rule:'fort',err:.125,ruleName:'Крепость',ruleText:'Чайника прикрывают две стены и вечная турель. Стены держат по два попадания, турель можно взорвать.',
    deck:['fire','rocket','bomb','push','battery','mine','repair'],up:0,spec:{name:'Железный Чайник',hp:32,fuel:5,sight:22,trait:'front',sign:'deckgun',foe:1}},
  frost:{look:'Frostbite',arena:'winter',rule:'ice',err:.13,ruleName:'Небо падает',ruleText:'Каждый третий раунд на вас летит глыба. Место отмечено заранее, уезжайте.',
    deck:['snow','freeze','wall','shield','mound','push','volley'],up:1,spec:{name:'Ледокол',hp:30,fuel:6,sight:22,trait:'wool',sign:'storm',foe:1}},
  owl:{look:'Owl',arena:'night',rule:'jam',err:.125,ruleName:'Глушилка',ruleText:'Каждый третий раунд Сова глушит прицел, и вы стреляете вслепую. Запоминайте, куда попали в прошлый раз.',
    deck:['copter','boom','tracer','magnet','balloon','bolt','flak'],up:1,spec:{name:'Ночная Сова',hp:42,fuel:8,sight:26,trait:'sail',sign:'trade',foe:1}},
  idol:{look:'Idol',arena:'jungle',rule:'vortex',err:.1,ruleName:'Магнит',ruleText:'Посреди поля висит магнит Идола и гнёт все снаряды. Кто подлетит вплотную, пропадёт.',
    deck:['magnet','mirror','hail','thorns','echo','counter','drill'],up:2,spec:{name:'Золотой Идол',hp:58,fuel:5,sight:22,trait:'front',sign:'lasso',foe:1}},
  mole:{look:'Mole',arena:'lava',rule:'burrow',err:.085,ruleName:'Норы',ruleText:'Каждый второй ход Крот ныряет под землю и вылезает в другом месте. А с третьего раунда поднимается лава.',
    deck:['drill','grenade','swap','pit','eject','meteor','fire'],up:2,spec:{name:'Магма-Крот',hp:85,fuel:6,sight:24,trait:'climb',sign:'rampart',foe:1}}
};
// Обычные остановки, где бой тоже идёт на картах, но с другой задачей. more: кто выезжает следом.
const DUELS={
  bill:{look:'Sheriff',arena:'desert',rule:'sleep',err:.13,ruleName:'Тихий ход',ruleText:'Билл спит, а над ним висит камень. Первый ход ставьте карты и стреляйте подальше от него: камень рухнет сам. Разбудите раньше, и Билл отъедет.',
    deck:['mine','flame','net','oil','geyser','volley','rocket'],spec:{name:'Лохматый Билл',hp:92,fuel:7.4,sight:22,trait:'wool',sign:'lasso',foe:1}},
  boomer:{look:'Bastion',arena:'desert',rule:'ram',err:.1,ruleName:'Таран',ruleText:'Бумер не стреляет. Он доезжает до вас и каждым ударом толкает к обрыву слева. Задержат его стена, мина, яма, заморозка и толчок.',
    deck:['wall','wall','wall','wall','wall','wall','wall'],hide:1,spec:{name:'Бумер',hp:175,fuel:13,sight:20,trait:'front',sign:'rampart',foe:1}},
  light:{look:'Aurora',arena:'moon',rule:'dark',err:.12,ruleName:'Темнота',ruleText:'Врага видно только в луче прожектора и во вспышках. Луч светит туда, куда вы целитесь. Леди Тишь переезжает каждый ход.',
    deck:['tracer','anvil','rain','bolt','shield','boom','tornado'],spec:{name:'Леди Тишь',hp:108,fuel:9,sight:24,trait:'sail',sign:'storm',foe:1}},
  flood:{look:'Corsair',arena:'jungle',rule:'flood',err:.12,ruleName:'Большая вода',ruleText:'Со второго раунда вода поднимается. Кто начал ход в воде, теряет прочность. Забирайтесь выше, а врагу ройте ямы.',
    ults:1,deck:['volley','pit','thief','drain','toll','rocket','thorns'],spec:{name:'Мама Крок',hp:96,fuel:7,sight:22,trait:'rage',sign:'deckgun',foe:1}},
  pair:{look:'Aurora',arena:'lava',rule:'pair',err:.12,ruleName:'Двое на двое',ruleText:'Сначала выезжает Искра, за ней Зола. Прочность между боями не чинится. Бумер таранит, робот чинит, если вы их встретили.',
    ults:1,deck:['oil','fire','flame','air','shield','volley','charge'],spec:{name:'Искра',hp:62,fuel:8,sight:24,trait:'wool',sign:'twin',foe:1},
    more:[{look:'Chef',name:'Зола',deck:['fire','bomb','pit','repair','geyser','acid','drill'],stars:[],spec:{name:'Зола',hp:56,fuel:7,sight:22,trait:'front',sign:'lasso',foe:1}}]}
};
// Кто нападает на дороге и кто сторожит клады. По одному на главу, бои короткие.
const gang=(look,arena,name,deck,hp,sign,trait,err)=>({look,arena,rule:'',err,ruleName:'Засада',ruleText:'Короткий бой без особых правил.',deck,ults:err<.12,spec:{name,hp,fuel:7,sight:22,trait,sign,foe:1}});
const BANDITS=[
  gang('Granny','desert','Банда Нитро',['gift','ball','hive','fire','push','rocket','net'],62,'twin','dynamo',.13),gang('Santa','winter','Снежные разбойники',['snow','freeze','rink','bomb','push','anvil','fog'],64,'storm','wool',.13),
  gang('Volt','night','Ночные мародёры',['dice','thief','echo','magnet','fog','battery','saw'],66,'trade','dynamo',.12),gang('Corsair','jungle','Речные пираты',['volley','thief','hail','toll','drain','push','mine'],68,'deckgun','rage',.115),
  gang('Chef','lava','Шайка Кабума',['oil','fire','flame','pit','shield','acid','air'],82,'lasso','front',.11)];
const foeOf=(f,ruleName,ruleText)=>({...f,ruleName,ruleText}),ZONES=['desert','winter','night','jungle','lava'];
const bandit=(ch,n=0)=>foeOf(root.Foes.ROSTER[ZONES[ch]][Math.abs(n)%3],'Засада','Победите врага и заберите добычу.');
ZONES.forEach((_,i)=>{BANDITS[i]=bandit(i,i)});
const guard=(b,name,up)=>({...b,deck:b.deck.slice(),up,ruleName:'Охрана клада',ruleText:'Сторож сильнее разбойников с дороги, зато клад весь ваш.',spec:{...b.spec,name,hp:b.spec.hp+26}});
const GUARDS={h0:guard(BANDITS[0],'Сторож прииска',1),h1:guard(BANDITS[1],'Хранитель льда',1),h2:guard(BANDITS[2],'Тень каньона',1),h3:guard(BANDITS[3],'Капитан без корабля',2),h4:guard(BANDITS[4],'Огненный повар',2)};
ZONES.forEach((z,i)=>{GUARDS['h'+i]=foeOf(root.Foes.ROSTER[z][3],'Охрана клада','Сторож сильнее разбойников с дороги, зато клад весь ваш.')});
// Боссы говорят по-своему.
const SAY={
  kettle:{start:'Пар есть, тормозов нет!',hit:'Чух-чух!',hurt:'Крышку сорвало!',win:'Остывай, малыш.',lose:'Выкипел...'},frost:{start:'Холодает.',hit:'Хрусть.',hurt:'Трещина...',win:'Оттаешь весной.',lose:'Таю!'},
  owl:{start:'Я тебя вижу. Ты меня нет.',hit:'Уху!',hurt:'Кто посмел?!',win:'Спи крепко.',lose:'Рассвело...'},idol:{start:'Золото притягивает.',hit:'Жертва принята.',hurt:'Кощунство!',win:'Поклонись.',lose:'Позолота слезла...'},
  mole:{start:'Земля моя!',hit:'Снизу постучали!',hurt:'Ай, мой нос!',win:'Закопаю красиво.',lose:'Завалило...'}};
for(const k in SAY)BOSSES[k].say=SAY[k];
for(const k in BOSSES)for(const q of['look','deck','up','err','spec','trick','trickName','trickText','still','fly'])BOSSES[k][q]=root.Foes.BOSSES[k][q];
Object.assign(BOSSES.mole,{ruleName:'Лава',ruleText:'С третьего раунда поднимается лава. Забирайтесь выше.'});
// ---- Бои с другими целями. rule говорит, чем бой кончается, kind задаёт силу: main обычный, elite опасный ----
const foe=(look,arena,rule,ruleName,ruleText,name,hp,deck,sign,trait,o={})=>({look,arena,rule,ruleName,ruleText,deck,err:.12,ults:0,...o,spec:{name,hp,fuel:7,sight:22,trait,sign,foe:1}});
const one=(look,name,hp,deck,sign,trait)=>({look,deck,stars:[],spec:{name,hp,fuel:7,sight:22,trait,sign,foe:1}});
const QUESTS={
  nitro:foe('Dillo','desert','gang','Трое подряд','Соперники выезжают по одному. Прочность между ними не чинится.','Броненосец Нитро',25,['push','ball','fire','rocket','gift','mine','net'],'twin','front',{more:[one('Scorpio','Скорпион Турбо',22,['rocket','oil','push','volley','mine','ball','eject'],'leap','climb'),one('Cactus','Кактус Выхлоп',26,['fire','oil','flame','bomb','shield','rocket','mine'],'rampart','wool')]}),
  noon:foe('Sheriff','desert','noon','Полдень','Точное попадание бьёт в полтора раза сильнее, а прочности у обоих меньше.','Одноглазый Джо',84,['tracer','rocket','shield','wall','charge','net','fog'],'lasso','wool'),
  salt:foe('Cactus','desert','post','Застава','Снесите обе турели, и бой выигран. Сам танк можно не добивать.','Комендант заставы',150,['wall','shield','mine','bomb','mound','repair','thorns'],'rampart','front',{post:2}),
  e0:foe('Scorpio','desert','heavy','Двойной выстрел','Он стреляет дважды за ход. Щит, стена и зеркало спасают от обоих снарядов.','Охотник за головами',98,['rocket','net','charge','shield','bomb','thorns','tracer'],'deckgun','front',{ults:1,up:1}),
  sled:foe('Penguin','winter','flee','Погоня','Каждый ход он отъезжает к краю. Уйдёт за край, и бой проигран. Стена и заморозка его держат.','Гонец Ледокола',74,['snow','fog','rink','mine','push','oil','ball'],'leap','climb',{run:6.4}),
  storm:foe('Snowman','winter','hold','Выстоять','Продержитесь семь раундов. Победить его почти невозможно.','Снеговик Буран',420,['snow','freeze','bomb','hail','push','volley','fog'],'storm','wool',{hold:7}),
  sumo:foe('Yeti','winter','sumo','Сумо','Каждое попадание толкает. Кто съехал с края, тот проиграл. Топлива мало у обоих.','Йети Бублик',120,['push','bomb','snow','wall','rink','volley','shield'],'rampart','front'),
  tick:foe('Santa','winter','tick','Бомбы в руку','Через раунд у вас в руке появляется бомба с часами. Потратьте на неё заряд, или она рванёт.','Эльф-подрывник',104,['gift','push','snow','rocket','hail','shield','thief'],'storm','wool'),
  e1:foe('Igloo','winter','heal','Тотемы лечат','Каждый ход тотемы чинят соперника. Сначала снесите их.','Снежный знахарь',112,['totem','repair','snow','acid','drain','bolt','rain'],'storm','wool',{up:2}),
  mirror:foe('Ranger','moon','mirror','Зеркало','У соперника ваш танк, ваши карты и ваши усиления.','Отражение',104,[],'twin','eye',{ults:1}),
  lend:foe('Ghost','night','lend','Чужая колода','Вы играете картами, которые сдал шулер. Ваша колода вернётся после боя.','Карточный шулер',136,['dice','thief','echo','gift','rocket','charge','counter'],'trade','dynamo',{lend:['mine','geyser','thorns','turret','push','oil','drill']}),
  tower:foe('Spider','moon','dark','Вышки во тьме','Снесите обе турели. Видно только в луче прицела и во вспышках.','Радистка Пряжа',120,['bolt','flak','fog','shield','magnet','rocket','mine'],'trade','dynamo',{post:2}),
  patrol:foe('Bat','night','gang','Двое подряд','Второй выезжает сразу за первым. Прочность между ними не чинится.','Дозорный Клык',54,['magnet','bolt','fog','boom','charge','shield','mine'],'trade','dynamo',{more:[one('Spider','Дозорная Нить',56,['tracer','anvil','boom','shield','tornado','rocket','net'],'storm','sail')]}),
  e2:foe('Pumpkin','moon','shield','Щит через раунд','В нечётный раунд он под щитом и теряет вдвое меньше, в чётный открыт и теряет больше.','Тыквенный рыцарь',120,['mirror','anvil','charge','rail','shield','eject','tracer'],'storm','sail',{ults:1,up:2}),
  quake:foe('Turtle','jungle','quake','Живая земля','Каждый раунд земля меняется в трёх местах. Пересчитывайте прицел.','Каменный страж',98,['mound','pit','quake','bomb','volley','thorns','drill'],'deckgun','rage'),
  song:foe('Flytrap','jungle','heal','Тотемы лечат','Каждый ход тотемы чинят жрицу. Сначала снесите их.','Жрица Идола',138,['totem','magnet','hail','repair','thorns','acid','shield'],'lasso','wool'),
  thief:foe('Crab','jungle','flee','Погоня','Каждый ход он отъезжает далеко. Уйдёт за край, и бой проигран.','Краб-воришка',104,['fog','mine','oil','push','eject','thief','ball'],'leap','climb',{run:6.6}),
  swarm:foe('Gorilla','jungle','hold','Выстоять','Продержитесь шесть раундов. Победить его почти невозможно.','Хозяин джунглей',420,['hive','volley','hail','pit','drain','bomb','thief'],'deckgun','rage',{hold:6,err:.15}),
  e3:foe('Corsair','jungle','heavy','Двойной выстрел','Он стреляет дважды за ход. Щит, стена и зеркало спасают от обоих снарядов.','Болотный корсар',112,['magnet','charge','boom','rocket','bolt','shield','acid'],'trade','dynamo',{ults:1,up:2}),
  ring:foe('Salamander','lava','edge','Огненное кольцо','Каждый раунд огонь подступает с обоих краёв. Кто начал ход в огне, горит.','Саламандра Кочегар',165,['fire','flame','push','oil','bomb','shield','rocket'],'lasso','front',{err:.09}),
  old:foe('BossMammoth','lava','gang','Реванш','Боссы выезжают один за другим. Прочность между ними не чинится.','Ледокол',68,['snow','freeze','bomb','shield','volley','push','hail'],'storm','wool',{more:[one('BossKettle','Железный Чайник',68,['fire','rocket','bomb','turret','battery','mine','repair'],'deckgun','front')]}),
  forge:foe('Hammer','lava','heavy','Двойной выстрел','Он стреляет дважды за ход. Щит, стена и зеркало спасают от обоих снарядов.','Кузнечный молот',112,['bomb','anvil','fire','charge','shield','quake','thorns'],'rampart','front',{up:2}),
  rigs:foe('Volcano','lava','post','Буровые','Снесите обе турели, и бой выигран. Лава поднимается с третьего раунда.','Мастер буровой',150,['drill','flak','wall','repair','rocket','geyser','shield'],'trade','front',{post:2,up:1}),
  e4:foe('Dragon','lava','shield','Щит через раунд','В нечётный раунд он под щитом, в чётный открыт и теряет больше.','Дракон',96,['flame','fire','charge','bomb','rail','drain','mirror'],'lasso','front',{ults:1,up:3})
};
// Облик зверя приносит и повадку. В погоне и сумо часть зверей с места не прыгает, там про прыжки не пишем.
for(const f of Object.values(QUESTS)){const all=[f,...(f.more||[])];for(const o of all){const k=root.Foes.KIND[o.look];if(!k)continue;if(k.say)o.say=k.say;if(k.still){o.still=1;o.spec.fuel=0}if(k.fly)o.fly=1;if(!(k.trick==='slide'&&f.rule==='flee')){o.trickName=k.trickName;o.trickText=k.trickText}}
  if(f.more&&f.trickName){f.trickText=all.map(o=>`${o.spec.name}: «${o.trickName}».`).join(' ')+' Что соперник сделает дальше, написано над ним.';f.trickName='у каждого своя'}}
// Поправка к показанной силе там, где повадка делает бой легче или труднее, чем видно по прочности.
BOSSES.owl.odd=.75;BOSSES.mole.odd=1.4;QUESTS.ring.odd=.82;QUESTS.forge.odd=.88;QUESTS.e4.odd=1.1;
QUESTS.sumo.place=['Льдина','Ровный лёд, а за краями вода.'];QUESTS.ring.place=['Двор кузни','Лава здесь не поднимается, зато огонь идёт с краёв.'];
const CH=['desert','winter','night','jungle','lava'];
const FIGHTS={...GUARDS,...BOSSES,...DUELS,...QUESTS};
// Встречи, которых нет на карте.
const EXTRA={law:foe('Sheriff','desert','','Погоня шерифа','Обычный бой. Победите, и штраф снимут.','Шериф',88,['net','lasso','rocket','wall','shield','mine','tracer'].filter(c=>c!=='lasso').concat('push'),'lasso','wool')};
for(const b of[...Object.values(FIGHTS),...BANDITS,...Object.values(EXTRA)])b.stars=b.deck.slice(0,b.up||0);
// ---- Перелом: что меняется, когда у соперника осталась половина прочности. Игрок знает об этом до боя ----
const help=['Подмога','Сторож ставит турель, она стреляет сама три раза.',(b,me,foe)=>b.add({k:'turret',by:1,x:Math.min(61,foe.x+4),shots:3})];
const TWIST={
  bill:['Лассо','Билл сердится и каждый ход подтягивает вас к себе.',null,b=>b.shove(0,b.face(0),4)],
  boomer:['Без брони','Бумер сбрасывает броню: ездит быстрее, зато лоб больше не защищён.',(b,me,foe)=>{foe.tank*=1.35;foe.trait='climb'}],
  kettle:['Котёл кипит','У Чайника больше зарядов каждый ход, но и бьёте вы его на четверть больнее.',(b,me,foe)=>{foe.acid=99},(b,me,foe)=>{foe.energy=Math.min(7,foe.energy+1)}],
  frost:['Буран','Глыбы падают через раунд, а не через два.'],
  light:['Свет зажёгся','Леди Тишь больше не прячется, но зарядов у неё вдвое больше.',null,(b,me,foe)=>{foe.energy=Math.min(7,foe.energy+2)}],
  owl:['Небо её','Сова присылает вертолёт, он висит над вами два хода. Его можно сбить.',(b,me)=>b.add({k:'copter',by:1,x:me.x+5,y:Math.min(22,b.ground(me.x)+10),shots:2})],
  flood:['Плотину прорвало','Вода разом поднимается вдвое выше.',b=>{b.lava=Math.max(b.lava,5.2)+1.6}],
  idol:['Магнит сорвался','Магнит летает по полю и каждый ход висит в новом месте.',null,(b,me,foe,rnd)=>{const h=b.items.find(i=>i.k==='hole'&&i.left>50);if(h){h.x=24+rnd()*16;h.y=Math.min(23,b.ground(h.x)+7+rnd()*5)}}],
  pair:['Огненное кольцо','По обе стороны от вас загорается земля, выезжать придётся осторожно.',(b,me)=>{for(const d of[-6,6])b.add({k:'fire',by:1,x:Math.max(1,Math.min(63,me.x+d)),left:5})}],
  mole:['Обвал','Крот ныряет каждый ход и подкапывает землю под вами.',null,(b,me)=>b.bulge(me.x,-1.2,3)],
  e0:help,e1:help,e3:help,
  h0:help,h1:help,h2:help,h3:help,h4:help
};
for(const k of['idol','h0','h1','h2','h3','h4'])delete TWIST[k];
TWIST.mole=['Обвал','Крот каждый ход подкапывает землю под вами.',TWIST.mole[2],TWIST.mole[3]];
// ---- Цели: первая звезда всегда за победу, две другие у каждого боя свои. L это счётчики боя ----
const half=['Сохранить половину прочности',(L,b)=>b.tanks[0].hp>=b.tanks[0].max/2],quick=n=>[`Победить не позже ${n}-го раунда`,(L,b)=>b.round+(b.before||0)<=n],sharp=n=>[`Попасть точно в танк ${n===2?'дважды':'трижды'}`,L=>L.sharp>=n],field=n=>[`Поставить ${n} карты на поле`,L=>L.field>=n];
const GOALS={
  bill:[['Уронить камень, пока Билл спит',L=>L.stone],field(3)],boomer:[['Пропустить не больше двух таранов',L=>L.ram<=2],quick(9)],kettle:[['Взорвать турель',L=>L.turret],quick(8)],
  frost:[['Не попасть под глыбу',L=>!L.meteor],quick(8)],light:[sharp(2),half],owl:[['Попасть, пока прицел заглушён',L=>L.blind],half],flood:[['Ни разу не намокнуть',L=>!L.lava],quick(8)],idol:[sharp(3),half],
  pair:[['Включить коронный приём',L=>L.ult],half],mole:[field(3),quick(10)],
  nitro:[half,quick(12)],noon:[['Не пропустить ни одного точного попадания',L=>!L.hurt],quick(5)],salt:[quick(6),half],e0:[half,quick(9)],
  sled:[quick(4),half],storm:[half,sharp(3)],sumo:[quick(6),['Сыграть «Толчок» или поставить стену',L=>L.push]],tick:[['Ни разу не взорваться',L=>!L.tick],quick(8)],e1:[['Снести оба тотема',L=>L.totem>1],quick(9)],
  mirror:[half,sharp(3)],lend:[field(3),half],tower:[quick(6),half],patrol:[half,quick(11)],e2:[['Снять 40 прочности одним ударом',L=>L.max>=40],quick(9)],
  quake:[sharp(3),quick(8)],song:[['Снести оба тотема',L=>L.totem>1],half],thief:[quick(4),half],swarm:[half,sharp(3)],e3:[half,quick(9)],
  ring:[['Ни разу не загореться',L=>!L.burn],quick(6)],old:[half,quick(12)],forge:[half,quick(8)],rigs:[quick(6),['Ни разу не попасть в лаву',L=>!L.lava]],e4:[half,quick(10)],
  h0:[field(3),quick(7)],h1:[['Победить без карт оружия',L=>!L.shot],half],h2:[sharp(3),quick(8)],h3:[['Снять 40 прочности одним ударом',L=>L.max>=40],half],h4:[['Сыграть карты трёх разных видов',L=>['shot','field','now','trap'].filter(k=>L[k]).length>2],quick(8)]
};
// Цели особых заданий считает battle.js, здесь только их текст для карточки остановки.
const PLAIN={bridge:['Уронить четыре грузовика','Уронить все шесть','Обойтись двумя снарядами'],chase:['Доехать до обрыва','Не больше одного столкновения','Трижды попасть в котёл'],santa:['Сберечь два дома','Сберечь все четыре','Сбить три подарка одним взрывом'],fuse:['Снести ворота','Взорвать все четыре бочки','Обойтись пятью снарядами'],
  ice:['Утопить обоих близнецов','Не больше шести выстрелов','Получить не больше одного попадания'],robot:['Довести робота','Довести без царапины','Успеть за 45 секунд'],siege:['Удержать храм','Сохранить 8 прочности ворот из 10','Подбить две машины одним выстрелом'],fort:['Засыпать форт','Собрать все четыре козырька','Обойтись двумя снарядами'],erupt:['Уйти от лавы','Поймать не больше одного камня','Собрать три самородка']};
const goals=id=>GOALS[id]?['Победить',GOALS[id][0][0],GOALS[id][1][0]]:PLAIN[id]||WANT;
// ---- Закон похода: в каждом повторном походе свой, действует во всех боях на картах ----
const both=(b,f)=>b.tanks.forEach(f);
const LAWS=[
  ['mines','Минные поля','Земля заминирована с самого начала: и у вас, и у соперника.',b=>{for(const[by,x]of[[1,15],[1,21],[0,43],[0,49]])b.add({k:'mine',by,x})}],
  ['rich','Щедрая земля','Оба получают на один заряд больше каждый ход.',null,(b,t)=>{t.energy=Math.min(7,t.energy+1)}],
  ['gale','Сезон бурь','Каждый раунд дует сильный ветер, даже в пещерах.',null,(b,t,rnd)=>{if(t.i===0)b.wind=(rnd()<.5?-1:1)*(7+rnd()*5)}],
  ['rink','Гололёд','Под обоими танками лёд: от попаданий отъезжают далеко.',b=>both(b,t=>b.add({k:'rink',by:1-t.i,x:t.x}))],
  ['meteor','Звездопад','Каждый третий раунд камни падают на обоих. Отъезжайте.',null,(b,t)=>{if(b.round%3===0)b.add({k:'meteor',by:t.i,x:b.tanks[1-t.i].x})}],
  ['steel','Толстая броня','У обоих на четверть больше прочности.',b=>both(b,t=>{t.max=Math.round(t.max*1.25);t.hp=Math.round(t.hp*1.25)})],
  ['rage','Горячие головы','Кураж у обоих с начала боя заполнен наполовину.',b=>both(b,t=>{t.heat=50})],
  ['early','Без разминки','Перелом наступает сразу, а не на половине прочности.'],
  ['short','Мутный воздух','Виден только короткий отрезок полёта, зато и соперник мажет чаще.',b=>both(b,t=>{t.sight*=.6;if(t.i)t.fog=2})]
];
const law=run=>run>1?LAWS[(run-2)%LAWS.length]:null,roman=n=>{let r='';for(const[v,k]of[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){r+=k;n-=v}return r};
const tally=()=>({shot:0,field:0,now:0,trap:0,sign:0,junk:0,sharp:0,max:0,ram:0,meteor:0,lava:0,blind:0,ult:0,turret:0,stone:0,hurt:0,push:0,tick:0,totem:0,burn:0});
function track(b,e){
  const L=b.L;if(!L)return;
  if(e.k==='card'&&e.side===0){L[D.CARDS[e.id].group]++;if(e.id==='push'||e.id==='wall')L.push++}
  if(e.k==='ult'&&e.side===0)L.ult++;
  if(e.k==='break'&&e.what==='turret'&&e.x>b.tanks[0].x)L.turret++;
  if(e.k==='break'&&e.what==='totem'&&e.x>b.tanks[0].x)L.totem++;
  if(e.k==='boom'&&e.kind==='meteor'&&b.asleep&&b.round<=2)L.stone=1;
  if(e.k==='dmg'){if(e.side===1){L.max=Math.max(L.max,e.d);if(e.sharp)L.sharp++;if(b.tanks[0].blind&&b.side===0)L.blind++}else{if(e.sharp)L.hurt++;if(e.kind==='gift')L.tick++;if(e.kind==='fire')L.burn++;if(e.kind==='meteor')L.meteor++;if(e.kind==='lava')L.lava++}}
}
const WORD={ice:'Берегитесь льда!',jam:'Глушилка!',burrow:'Крот под землёй!',flood:'Вода поднимается!',wake:'Билл проснулся!',ram:'Таран!',boar:'Бумер таранит!',fix:'Робот чинит!',flee:'Уезжает!',tick:'Бомба в руке!',quake:'Земля ходит!',edge:'Огонь ближе!',shut:'Щит поднят!',open:'Щит опущен, бейте!',heal:'Тотемы лечат!',last:'Последний раунд!',fell:'За борт!',gone:'Ушёл!'};
// Правила, которых нет в ядре: setup готовит поле, onEvent отвечает на события боя, mind ходит за соперника.
function setup(b,rule,allies={},risk=''){
  const[me,foe]=b.tanks;b.L=allies.L||=tally();b.twist=TWIST[allies.twist];b.law=LAWS.find(l=>l[0]===allies.law);if(b.law&&b.law[3])b.law[3](b);b.allies=allies;b.risk=risk;if(risk==='short')me.sight*=.5;if(risk==='rich')foe.energy+=2;
  if(allies.king)me.energy+=2;
  // Сила похода: уровень героя и карт у вас, глава у соперника. Прочность приезжает с прошлого боя.
  const up=(t,h,p)=>{t.max=Math.round(t.max*h);t.hp=t.max;t.pow*=p};up(me,allies.q||1,allies.q||1);up(foe,allies.fhp||1,allies.fpow||1);
  for(const a of allies.aids||[]){if(a.k==='weak'||a.k==='strong')up(foe,a.n,1);if(a.k==='gun')me.pow*=a.n;if(a.k==='start')me.energy+=2;if(a.k==='copter')b.add({k:'copter',by:1,x:me.x+5,y:Math.min(22,b.ground(me.x)+10),shots:3})}
  if(allies.post)for(const x of[43,51,59].slice(-allies.post))b.add({k:'turret',by:1,x,shots:99});
  if(rule==='heal')for(const x of[46,60])b.add({k:'totem',by:1,x});
  if(rule==='flee')foe.x=32;
  if(rule==='sumo'){const A=b.land,m=A.reduce((a,y)=>a+y,0)/A.length;for(let i=0;i<A.length;i++)A[i]=m+(A[i]-m)*.22;me.x=19;foe.x=45;for(const t of b.tanks){t.max=t.hp=Math.round(t.max*1.5);t.tank*=t.i?.7:.35}}
  if(rule==='noon'){me.max=Math.round(me.max*.7);me.hp=me.max}
  if(allies.rich)foe.energy=7;
  me.hp=Math.max(1,Math.round(me.max*(1-(allies.hurt||0))));
  if(rule==='sleep'){b.asleep=true;b.add({k:'meteor',by:0,x:foe.x,left:99})}
  if(rule==='ram'){b.bulge(-1,-9,2.4);me.x=24;foe.x=56}
}
const finish=(b,w)=>{if(b.over)return;b.over=true;b.winner=w;b.emit('over',{})};
// Правила новых целей. Возвращает слово, которое увидит игрок.
function questTurn(b,side,rnd){
  const[me,foe]=b.tanks,r=b.boss,A=b.allies;
  if(side===0)for(const a of A.aids||[]){
    if(a.k==='fix'&&b.round>1&&b.round%2===0&&me.hp<me.max){me.hp=Math.min(me.max,me.hp+a.n);b.emit('heal',{side:0});WORD.aid=a.word;return'aid'}
    if(a.k==='shell'&&b.round%3===0){b.emit('boom',{x:foe.x,y:b.feet(1)+1.5,r:2.8,kind:'bomb'});b.hurt(1,a.n,0,'near');WORD.aid=a.word;return'aid'}}
  if(r==='hold'&&side===0){if(b.round>A.hold){finish(b,0);return null}if(b.round===A.hold)return'last'}
  if(r==='tick'&&side===0&&b.round%2===0){const k=rnd()*me.hand.length|0,o=me.hand[k];if(!o.stolen)me.queue.unshift(o.id);me.hand[k]={id:'tick',stolen:true,ticks:2};return'tick'}
  if(r==='quake'&&side===0&&b.round>1){for(let i=0;i<3;i++){const x=6+rnd()*52;b.bulge(x,(rnd()<.5?-1:1)*(3+rnd()*3),3);b.emit('boom',{x,y:b.ground(x),r:2.2,kind:'mini'})}return'quake'}
  if(r==='edge')b.lava=-9;if(r==='edge'&&side===0&&b.round>1&&b.round<8){const x=(b.round-1)*5-2;for(const q of[x,64-x])b.add({k:'fire',by:1,x:q});return'edge'}
  if(side!==1)return null;
  if(r==='heavy')foe.twin=true;
  if(r==='shield'){if(b.round%2){foe.shield=1;return'shut'}foe.acid=1;return'open'}
  if(r==='heal'){const n=b.items.filter(i=>i.k==='totem'&&i.by===1).length;if(n){foe.energy=Math.max(3,foe.energy-n);foe.hp=Math.min(foe.max,foe.hp+7*n);b.emit('heal',{side:1});return'heal'}}
  if(r==='flee'&&!foe.ice){b.shove(1,1,A.run);if(foe.x>60.6){finish(b,1);return'gone'}return'flee'}
  return null;
}
function questEvent(b,e){
  if(b.over)return null;const r=b.boss;
  if(b.allies.post&&!b.items.some(i=>i.k==='turret'&&i.by===1&&i.shots>50))finish(b,0);
  if(r==='noon'&&e.k==='dmg'&&e.sharp)b.hurt(e.side,e.d*.5,1-e.side,'ram');
  if(r==='sumo'&&e.k==='dmg'){const t=b.tanks[e.side];b.shove(e.side,-b.face(e.side),2.6+e.d*.17);if(t.x<3.4||t.x>60.6){finish(b,1-e.side);return'fell'}}
  return null;
}
function onTurn(b,side,rnd){
  const[me,foe]=b.tanks,r=b.boss;
  if(b.law&&b.law[4])b.law[4](b,b.tanks[side],rnd);
  if(b.twist&&side===1&&!b.asleep){if(!b.hot&&(foe.hp<=foe.max/2||b.law&&b.law[0]==='early')){b.hot=true;WORD.hot=b.twist[0]+'!';b.emit('rule',{id:'hot'});if(b.twist[2])b.twist[2](b,me,foe,rnd)}if(b.hot&&b.twist[3])b.twist[3](b,me,foe,rnd);if(b.over)return null}
  const qw=questTurn(b,side,rnd);if(b.over||qw)return qw;
  if(b.risk==='gale'&&side===0)b.wind=(rnd()<.5?-1:1)*(8+rnd()*5);if(b.risk==='rich'&&side===1)foe.energy=Math.min(7,foe.energy+1);
  if(r==='flood'&&side===0&&b.round>1){b.lava=b.lava<0?5.2:b.lava+.75;return'flood'}
  if((r==='pair'||r==='burrow')&&side===0&&b.round>1){
    if(b.allies.boar&&b.round%(r==='pair'?2:4)===0){b.shove(1,b.face(0),5);b.hurt(1,11,0,'near');return'boar'}
    if(b.allies.robot&&b.round%2===1&&me.hp<me.max){me.hp=Math.min(me.max,me.hp+10);b.emit('heal',{side:0});return'fix'}}
  if(side!==1)return null;
  if(r==='sleep'&&b.asleep&&b.round>1){b.asleep=false;return'wake'}
  if(r==='ice'&&b.round%(b.hot?2:3)===0){b.add({k:'meteor',by:1,x:me.x,left:99});return'ice'}
  if(r==='jam'&&b.round%((b.allies.aids||[]).some(a=>a.k==='plan')?5:3)===0){me.fog=Math.max(me.fog,1);return'jam'}
  const hide=(lo,hi,far)=>{const x=foe.x;for(let i=0;i<30;i++){const n=lo+rnd()*(hi-lo);if(Math.abs(n-x)>far&&Math.abs(n-me.x)>12){foe.x=n;return x}}return null};
  if(r==='burrow'&&!b.foe&&(b.hot||b.round%2===0)&&!foe.lift){const x=hide(36,61,6);if(x!==null){b.bulge(x,-1.6,2.4);return'burrow'}}
  if(r==='dark'&&!b.hot&&!foe.lift&&!foe.ice)hide(37,60,5);
  return null;
}
function onEvent(b,e,rnd){
  track(b,e);const w=questEvent(b,e);if(w)return w;
  if(e.k==='turn')return onTurn(b,e.side,rnd);
  if(b.asleep&&(e.k==='dmg'&&e.side===1||e.k==='boom'&&Math.abs(e.x-b.tanks[1].x)<11)){b.asleep=false;return'wake'}
  return null;
}
// Условие по желанию: бой труднее, зато награда больше.
const RISK={gale:['Шквал','Каждый раунд дует очень сильный ветер.'],short:['Мутный прицел','Подсказка полёта вдвое короче.'],rich:['Щедрый враг','У соперника каждый ход на один заряд больше.']};
const RISK_OF={bill:'gale',boomer:'short',kettle:'rich',frost:'gale',light:'rich',owl:'gale',flood:'gale',idol:'short',pair:'short',mole:'rich'};
// Закончить ход без выстрела. Турели и вертолёт всё равно стреляют.
function pass(b){const s=b.side;b.hitNow=false;b.phase='fly';b.sentries=b.items.filter(i=>(i.k==='turret'||i.k==='copter')&&i.by===s)}
function mind(rule,brain){
  if(rule==='sleep')return{reset(){brain.reset()},next:b=>b.asleep?{do:'pass'}:brain.next(b)};
  // Гонец не разворачивается, борец держится середины.
  if(rule==='flee'||rule==='sumo')return{reset(){brain.reset()},next(b){for(let i=0;i<3;i++){const a=brain.next(b);if(a.do!=='drive')return a;if(rule==='sumo')return{...a,x:41}}return{do:'pass'}}};
  if(rule!=='ram')return brain;let went=0;
  return{reset(){went=0},next(b){
    const[me,foe]=b.tanks,F=b.face(1);if(!went++&&foe.fuel>0)return{do:'drive',x:me.x-F*8,long:1};
    const w=b.items.find(i=>i.k==='wall'&&(i.x-foe.x)*F>0&&Math.abs(i.x-foe.x)<3.4);
    if(w){w.hp-=2;if(w.hp<=0){b.items=b.items.filter(i=>i!==w);b.emit('break',{x:w.x,y:b.ground(w.x)+1,what:'wall'})}}
    else if(Math.abs(me.x-foe.x)<10.4&&!me.lift&&!foe.ice){if(b.L)b.L.ram++;b.emit('rule',{id:'ram'});b.emit('boom',{x:me.x-F*3,y:b.feet(0)+1.5,r:2.4,kind:'mini'});b.shove(0,F,6.5);b.hurt(0,9,1,'near');if(me.x<3.4&&!b.over){b.emit('rule',{id:'fall'});me.traps=[];b.hurt(0,999,1,'near')}}
    return{do:'pass'}}};
}
const WANT=['Победа','Осталось не меньше половины прочности','Не больше восьми раундов'];
const rate=(b,id)=>{const w=b.winner===0,g=GOALS[id]||[half,quick(8)],L=b.L||tally();return[w,...g.map(q=>w&&!!q[1](L,b))]};

// ---- Коллекция. save это прогресс похода ----
const PRIZE=new Set(Object.keys(BOSSES).map(k=>LOOT[k][0]));
const fresh=()=>({loot:{},deck:D.START.slice(),up:[],tank:'Ranger',seen:[],coins:200,lv:{},bought:[],skills:{},rank:0,skins:[],skin:'',extra:[],wins:0,cards:[],karma:0,events:{},ends:[],run:1,seed:0,chests:0,tokens:0,opened:0,crates:{},risk:{},tasks:[],turn:0,xp:{},claim:{},wear:{},hv:0,day:0,allGot:0,goals:{},cl:{},cp:{},dd:{},hab:{},full:{},cv:0,pv:0,mv:0,hurt:0,marks:{},told:{},byp:{},fail:{}});
// Награда за бой, который здесь можно сыграть, даётся за победу, а не за пропуск.
const earned=(save,s)=>!!save.done[s.id]&&(!s.play||save.stars[s.id]>0||!!save.loot[s.id]);
const owned=save=>[...new Set([...D.START,...(save.cards||[]),...Object.values(save.loot)])].filter(id=>D.CARDS[id]);
// ---- Уровни карт ---- cl уровень, cp копии, dd дела на этом уровне, hab повадки. Таблица LADDER лежит в cards.js.
const learned=lv=>D.LADDER.slice(0,lv).reduce((o,q)=>({star:o.star||!!q.star,alt:o.alt||!!q.alt,slots:q.two?2:o.slots,habits:[...o.habits,...(q.habits||[])]}),{star:false,alt:false,slots:1,habits:[]});
const STAR=3,cardLv=(save,c)=>save.cl[c]||1,known=(save,c)=>learned(cardLv(save,c));
// То же, что learned в cards/core.js: ядро боя грузится позже, а гаражу правило нужно сразу.

const strong=save=>[...owned(save),...Object.values(D.TANKS).filter(t=>!t.foe).map(t=>t.sign)].filter(c=>known(save,c).star);
// Чего не хватает до следующего уровня. ok: можно улучшать.
function rung(save,c){const l=cardLv(save,c),q=D.LADDER[l];if(!q)return null;const cp=save.cp[c]||0,dd=save.dd[c]||0;return{...q,lv:l+1,cp,dd,full:cp>=q.cards&&dd>=q.deeds,ok:cp>=q.cards&&dd>=q.deeds&&save.coins>=q.coins}}
function raise(save,c){const q=rung(save,c);if(!q||!q.ok)return false;save.coins-=q.coins;save.cp[c]-=q.cards;save.dd[c]=0;save.cl[c]=q.lv;return true}
const addCopies=(save,c,n)=>{save.cp[c]=(save.cp[c]||0)+n};
const maxStars=(save,stops)=>2+(skills(save,stops,save.tank).includes('smith')?1:0);
const tanks=(save,stops)=>['Ranger',...new Set((save.bought||[]).concat(stops.filter(s=>TANK_OF[s.id]&&earned(save,s)).map(s=>TANK_OF[s.id])))];
// На выбор новые карты. В повторном походе одно место занимает карта из колоды: за неё дают копии.
function offer(save,id){
  const have=new Set(owned(save)),L=LOOT[id];
  // Обычный бой новых карт не даёт, только копии одной из трёх карт колоды.
  if(!L){if(!QUESTS[id])return[];const d=save.deck.slice(),o=[];let k=save.seed||0;for(const c of id)k=k*31+c.charCodeAt(0)|0;while(o.length<3&&d.length)o.push(d.splice(Math.abs(k=k*48271+11|0)%d.length,1)[0]);return o}if(PRIZE.has(L[0]))return L.slice();
  let k=save.seed||0;for(const c of id)k=k*31+c.charCodeAt(0)|0;const next=q=>q.splice(Math.abs(k=k*48271+11|0)%q.length,1)[0];
  const n=(save.risk||{})[id]?4:3,list=L.filter(c=>!have.has(c)),rest=D.IDS.filter(c=>!have.has(c)&&!PRIZE.has(c)&&!list.includes(c)),deck=save.deck.slice();
  if((save.run||1)>1){list.length=Math.min(list.length,n-1);while(list.length<n-1&&rest.length)list.push(next(rest));list.push(next(deck))}
  while(list.length<n&&rest.length)list.push(next(rest));while(list.length<n&&deck.length)list.push(next(deck));return list;
}
// Чинит сохранение: лишние карты убирает, пустые места заполняет.
const bare=k=>k.replace('+','');
// ---- Герой ----
// Уровень растёт только за бои этим героем. На нём держится всё остальное: ряды навыков, предел деталей, награды.
const HERO={max:20,need:l=>60+30*l,win:40,star:10,boss:40,lose:15,rows:[1,4,8,12,16],cap:l=>Math.min(5,1+(l>>2)),picks:2,
  coins:150};
const rows=t=>[D.HEROES[t].own,...D.TIERS].slice(0,HERO.rows.length);
// {lv, have опыта на этом уровне, need до следующего}
function hero(save,t){let x=(save.xp||{})[t]||0,l=1;while(l<HERO.max&&x>=HERO.need(l)){x-=HERO.need(l);l++}return{lv:l,have:l<HERO.max?x:0,need:l<HERO.max?HERO.need(l):0}}
const xpFor=l=>{let n=0;for(let i=1;i<l;i++)n+=HERO.need(i);return n};
// Награда за уровень: монеты, звезда, ряд навыков или рамка мастера.
function prize(l,t){const i=HERO.rows.indexOf(l);if(l===HERO.max)return{k:'frame'};if(i>0&&rows(t)[i])return{k:'row',i};return l%2?{k:'star'}:{k:'coins',n:HERO.coins}}
const unclaimed=(save,t)=>Math.max(0,hero(save,t).lv-Math.max(1,(save.claim||{})[t]||1));
function claim(save,t){if(!unclaimed(save,t))return null;const l=Math.max(1,save.claim[t]||1)+1,p=prize(l,t);save.claim[t]=l;if(p.k==='coins')save.coins+=p.n;if(p.k==='star')save.tokens++;return{...p,l}}
const gainXp=(win,fresh,boss)=>win?HERO.win+fresh*HERO.star+(boss?HERO.boss:0):HERO.lose;
const rank=(save,stops)=>save.rank=Math.max(save.rank||0,stops.filter(s=>s.boss&&save.stars[s.id]>0).length);
// В бой идут три навыка: один свой и два из открытых общих рядов, по одному с ряда. В save.skills лежит их список, новые в конце.
function skills(save,stops,t){
  const l=hero(save,t).lv,[own,...rest]=rows(t).filter((_,i)=>l>=HERO.rows[i]),was=(save.skills[t]||[]).filter(Boolean),on=[];
  for(const k of was)if(on.length<HERO.picks&&rest.some(q=>q.includes(k)&&!on.some(x=>q.includes(x))))on.push(k);
  for(const q of rest)if(on.length<HERO.picks&&!on.some(x=>q.includes(x)))on.push(q[0]);
  return[was.find(k=>own.includes(k))||own[0],...on];
}
function pick(save,stops,t,k){
  const i=rows(t).findIndex(q=>q.includes(k));if(i<0||hero(save,t).lv<HERO.rows[i])return;const[own,...on]=skills(save,stops,t);if(on.includes(k))return;
  save.skills[t]=i?[own,...on.filter(x=>!rows(t)[i].includes(x)).slice(1-HERO.picks),k]:[k,...on];
}
function tidy(save,stops){
  const f=fresh();for(const k in f)if(save[k]===undefined||save[k]===null)save[k]=f[k];
  // Старые сохранения: навыки, открытые боссами, и купленные скины остаются.
  if(!save.hv){save.hv=1;rank(save,stops);const l=save.rank>=3?8:save.rank>=1?4:1;for(const t of tanks(save,stops)){save.xp[t]=Math.max(save.xp[t]||0,xpFor(l)+(t===save.tank?save.wins*20:0));if(save.skin)save.wear[t]=save.skin}}
  // Раньше у детали было десять уровней с шагом вдвое меньше.
  if(!save.pv){save.pv=1;for(const t in save.lv)for(const k in save.lv[t])save.lv[t][k]=Math.ceil(save.lv[t][k]/2)}
  // На карте стало больше остановок: всё, что лежит позади пройденных, считаем пройденным.
  if(!save.mv){save.mv=1;if(typeof ROADS!=='undefined'){const back=id=>{const p=ROADS.filter(r=>r[1]===id&&!r[2]).map(r=>r[0]);if(!p.length||p.some(x=>x==='home'||save.done[x]))return;save.done[p[0]]=1;back(p[0])};for(const id in{...save.done})back(id)}}
  // Раньше у карты была одна ступень усиления. Кто её открыл, получает сразу обе ветки.
  if(!save.cv){save.cv=1;for(const s of stops)if(save.loot[s.id]&&(save.stars[s.id]||0)>=3){save.full[s.id]=1;save.cl[save.loot[s.id]]=5}for(const c of save.extra||[])save.cl[c]=5;save.extra=[]}
  // Три звезды за бой приносят копии карты, которую вы там взяли.
  for(const s of stops)if(save.loot[s.id]&&(save.stars[s.id]||0)>=3&&!save.full[s.id]){save.full[s.id]=1;addCopies(save,save.loot[s.id],STAR)}
  const have=owned(save);save.deck=[...new Set(save.deck)].filter(c=>have.includes(c)).slice(0,7);
  for(const c of have)if(save.deck.length<7&&!save.deck.includes(c)&&D.START.includes(c))save.deck.push(c);
  rank(save,stops);if(!tanks(save,stops).includes(save.tank))save.tank='Ranger';
  const sign=D.TANKS[save.tank].sign;save.up=save.up.filter(c=>{const q=known(save,bare(c));return(save.deck.includes(bare(c))||bare(c)===sign)&&(c.endsWith('+')?q.alt:q.star)}).slice(0,maxStars(save,stops));
  for(const c in save.hab){const q=known(save,c),h=save.hab[c].filter(x=>q.habits.includes(x)).slice(0,q.slots);if(h.length)save.hab[c]=h;else delete save.hab[c]}return save;
}
// ---- Исход похода. Дороги друзей и помощь в пути копят дружбу, дороги трофеев и жадность её тратят ----
const bond=(save,stops)=>stops.filter(s=>s.bond&&save.done[s.id]).length+(save.karma||0);
const BOND={friends:8,band:3};
const ENDS={
  friends:{name:'Гараж друзей',text:'К новому гаражу съехались все, кому вы помогли в пути. Крота связали гирляндой, робот варит кофе, и гараж больше никогда не пустует.',gift:'Друзья скинулись на подарок: две звезды.'},
  band:{name:'Вольный отряд',text:'Вы вернули инструменты и нажили и друзей, и врагов. Отряд небольшой, зато свой, и завтра он снова выедет в дорогу.',gift:'Отряд делит добычу: 300 монет и звезда.'},
  king:{name:'Король дорог',text:'Все трофеи ваши, гараж ломится от добычи. Правда, праздновать приехал один перекати-поле. На дорогах про вас шепчутся и уступают путь.',gift:'Казна короля: 700 монет.'}
};
const ending=(save,stops)=>{const n=bond(save,stops);return n>=BOND.friends?'friends':n>=BOND.band?'band':'king'};
// Новый поход: дорога с начала, а гараж, карты и монеты остаются.
function again(save,stops){
  save.bought=tanks(save,stops).filter(t=>t!=='Ranger');save.cards=owned(save).filter(c=>!D.START.includes(c));
  Object.assign(save,{done:{},stars:{},goals:{},full:{},at:'home',loot:{},crates:{},risk:{},events:{},karma:0,marks:{},told:{},byp:{},fail:{},hurt:0,run:(save.run||1)+1,seed:save.seed+1});return save;
}
// ---- Монеты, улучшения, задания. Все цены и награды здесь ----
const COST={tank:{Hopper:600,Sheriff:900,Bastion:1200,Aurora:1500,Corsair:1800,Volt:2100},skin:{Santa:800,Chef:1200,Granny:1600},level:l=>[300,600,900,1200,1600][l]||0,levels:5};
const PAY={risk:80,trophy:150,first:100,quest:[60,80,100,120,140],star:40,boss:200,again:40,lose:15,rerun:60,rerunBoss:100,finale:500,crate:[80,140],chest:100,chestCards:4,winsPerChest:3};
const KINDS=[['armor','Броня',.01],['gun','Пушка',.008],['engine','Мотор',.042],['sight','Прицел',.072]];
const level=(save,t)=>({gun:0,armor:0,engine:0,sight:0,...(save.lv[t]||{})});
const power=lv=>Math.round(100*(1+.01*lv.armor)*(1+.008*lv.gun)*(1+.0048*lv.engine)*(1+.0024*lv.sight));
// ev: win, star, sharp точное попадание, dmg урон, field и trap сыгранные карты, crate ящик у дороги.
// ---- Сила в походе. Уровень героя и уровни карт колоды понемногу прибавляют прочность и урон, в PvP этого нет ----
const bonus=(save,t=save.tank)=>1+.012*(hero(save,t).lv-1)+.006*[...save.deck,D.TANKS[t].sign].reduce((a,c)=>a+cardLv(save,c)-1,0);
// Соперники по главам: hp прочность, pow урон, err промах. Кривая сложности вся здесь.
const CURVE={main:[[1,1,1],[1.1,1.06,.9],[1.2,1.12,.82],[1.3,1.18,.75],[1.42,1.24,.68]],boss:[[1.35,1,1],[1.95,1.1,.85],[1.75,1.16,.8],[1.7,1.24,.8],[1.7,1.34,.8]],elite:[[1.15,1.1,.8],[1.25,1.16,.75],[1.35,1.22,.7],[1.45,1.28,.64],[1.55,1.34,.6]],road:[[1.25,1.1,.95],[1.45,1.15,.85],[1.8,1.25,.75],[1.9,1.3,.7],[1.75,1.5,.65]]};
// Поправка отдельному бою: прочность и урон.
const TOUCH={mole:[.62,.8],owl:[1.35,1.1],frost:[.76,.9],patrol:[.92,.95],idol:[.88,.95],e2:[1.25,1],h2:[1.12,1],h3:[1.12,1.05],h4:[1.1,1]};
function tune(id,ch,kind){const q=FIGHTS[id],o=TOUCH[id]||[1,1],c=CURVE[kind||(BOSSES[id]?'boss':GUARDS[id]||/^e\d/.test(id)?'elite':'main')][ch];return{fhp:c[0]*o[0],fpow:c[1]*o[1],err:(q?q.err:.12)*c[2]}}
const might=(save,t=save.tank)=>Math.round(power(level(save,t))*bonus(save,t)**1.5);
const foeMight=(q,z)=>{const hp=q.hold||q.post?130:q.spec.hp+(q.rule?30:0)+(q.rule==='fort'?55:0)+(q.more||[]).reduce((a,o)=>a+(o.spec.hp+30)*.6,0);return Math.round((q.odd||1)*100*Math.sqrt(hp/122*z.fhp*(q.rule==='heavy'?1.25:1))*z.fpow*(.12/z.err)**.3)};
// ---- Дорога: прочность не чинится сама, всё чинится за монеты ----
// keep: какая доля потерь остаётся после победы, low: сильнее бой танк не изнашивает, lost: с чем возвращается после поражения.
const WAY={keep:.7,max:.65,low:.4,lost:.2,bypass:[150,220,300,380,460],bribe:[80,120,160,200,240],tow:[30,45,60,75,90],repair:[60,90,120,150,180],camp:.6,rest:3};
const wear=(save,b)=>{const t=b.tanks[0];save.hurt=b.winner===0?Math.min(WAY.low,Math.round(Math.max(0,1-t.hp/t.max)*WAY.keep*100)/100):WAY.lost};
// Объезд: второй в главе в полтора раза дороже, третьего нет.
const bypass=(save,ch)=>{const n=save.byp[ch]||0;return n>1?0:Math.round(WAY.bypass[ch]*(n?1.5:1)/10)*10};
// Поблажка: после второго поражения подряд от одного врага он слабеет на 8% за каждое, но не больше чем на 25%.
const ease=(save,id)=>Math.min(.25,.08*Math.max(0,(save.fail[id]||0)-1));
const fixCost=(save,ch)=>Math.ceil(save.hurt*WAY.repair[ch]/5)*5;
const TASKS=[
  {ev:'win',n:2,text:'Победите в двух боях',pay:120},{ev:'sharp',n:3,text:'Попадите точно в танк',pay:130},{ev:'star',n:4,text:'Заработайте новые звёзды',pay:200},
  {ev:'field',n:4,text:'Ставьте карты на поле',pay:110},{ev:'dmg',n:250,text:'Нанесите урон в боях на картах',pay:150},{ev:'crate',n:2,text:'Найдите ящики у дороги',pay:100},
  {ev:'trap',n:2,text:'Сыграйте ловушки',pay:120},{ev:'clean',n:1,text:'Победите, сохранив половину прочности',pay:140},{ev:'win',n:4,text:'Победите в четырёх боях',pay:220},{ev:'sharp',n:6,text:'Попадите точно в танк',pay:220}
];
// Три задания в день. Новые приходят на следующий день, за все три сразу есть отдельная награда.
const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
function fillTasks(save,day=today()){if(save.day===day&&save.tasks.length>=3)return;save.day=day;save.allGot=0;save.tasks=[];while(save.tasks.length<3){let i=save.turn++%TASKS.length;while(save.tasks.some(t=>TASKS[t.i].ev===TASKS[i].ev))i=save.turn++%TASKS.length;save.tasks.push({i,done:0})}}
function count(save,got){for(const t of save.tasks){const q=TASKS[t.i];if(got[q.ev])t.done=Math.min(q.n,t.done+got[q.ev])}}
// Монеты за бой: first первая победа здесь, fresh сколько новых звёзд.
const pay=(first,fresh,s,win)=>win?(first?root.Deck.first(s):PAY.again)+fresh*PAY.star:PAY.lose;
const foeStars=(q,run)=>q.deck.slice(0,Math.min(q.deck.length,(q.up||0)+(run||1)-1));
// Карты, которые отвечают на правило боя. Показываем после поражения: колода здесь важнее меткости.
const TIPS={kettle:['drill','push','quake','turret'],frost:['fuel','rain','balloon','anvil'],owl:['turret','hive','air','magnet'],idol:['rail','geyser','meteor','scan'],mole:['balloon','mound','magnet','hive'],
  nitro:['shield','repair','volley','turret'],noon:['shield','wall','tracer','fog'],salt:['bomb','quake','bolt','saw'],e0:['shield','wall','mirror','counter'],sled:['wall','freeze','oil','net'],storm:['shield','freeze','wall','repair'],sumo:['push','wall','bomb','rocket'],tick:['battery','totem','rocket','volley'],e1:['saw','bomb','bolt','quake'],
  mirror:['counter','scan','shield','phoenix'],tower:['bomb','bolt','quake','saw'],patrol:['repair','shield','turret','copter'],e2:['charge','battery','rail','bomb'],quake:['magnet','bolt','hive','meteor'],song:['saw','bomb','bolt','quake'],thief:['wall','freeze','pit','oil'],swarm:['shield','repair','freeze','flak'],e3:['shield','wall','mirror','fog'],
  ring:['rocket','rail','rain','charge'],old:['repair','shield','phoenix','copter'],forge:['shield','wall','mirror','flak'],rigs:['bomb','bolt','quake','saw'],e4:['charge','battery','rail','rain'],
  bill:['mine','geyser','oil','scan'],boomer:['wall','net','mine','freeze','push'],light:['magnet','hive','turret','air'],flood:['mound','pit','balloon','scan'],pair:['repair','shield','phoenix','copter']};
root.Deck={QUESTS,EXTRA,CH,BOND,bonus,tune,might,foeMight,CURVE,WAY,wear,fixCost,bypass,ease,first:s=>s.boss?PAY.first+PAY.boss:QUESTS[s.id]&&!s.elite?PAY.quest[s.ch]:Math.max(PAY.first,PAY.quest[s.ch]||0),copies:id=>LOOT[id]?STAR:2,STAR,cardLv,known,rung,raise,addCopies,maxStars,TWIST,goals,LAWS,law,roman,bare,rows,HERO,hero,prize,unclaimed,claim,gainXp,skills,pick,TIPS,foeStars,bond,ENDS,ending,again,BANDITS,bandit,GUARDS,RISK,RISK_OF,DUELS,FIGHTS,WORD,setup,onEvent,pass,mind,COST,PAY,KINDS,level,power,TASKS,fillTasks,count,pay,LOOT,TANK_OF,BOSSES,PRIZE,WANT,onTurn,rate,fresh,earned,owned,strong,tanks,offer,tidy};
})(typeof window==='undefined'?globalThis:window);
