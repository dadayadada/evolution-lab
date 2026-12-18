const $=(id:string)=>document.getElementById(id);
const modal=$('modal') as HTMLDialogElement;
const key='amberPass-v1';
const fmt=(n:number)=>String(Number((n/100).toFixed(2))).replace('.',',');
const signed=(n:number)=>(n>0?'+':'')+n;
const btn=(k:string,label:string,cl='',disabled=false)=>`<button data-k="${k}" class="${cl}" ${disabled?'disabled':''}>${label}</button>`;
function fresh(){
 return {pool:founders(),chosen:[] as number[],guess:[] as number[],births:[] as string[],phase:'prep',deployed:false,limit:10,seen:false}
}
let db=fresh(),notice:number;
try{const old=JSON.parse(localStorage.getItem(key));if(old?.pool?.length)db=old}catch{}
let pair:number[]=[],alleles=[false,false],sortBy='id';
const byId=(i:number)=>db.pool.find(p=>p.id===i);
const team=()=>db.chosen.map(byId);
const guess=()=>enemy.filter(p=>db.guess.includes(p.id));
const nameOf=(p:Beast)=>species[p.kind];
function save(){if(training())return;try{localStorage.setItem(key,JSON.stringify(db))}catch{toast('Браузер не сохранил прогресс')}}
function toast(s:string){$('toast').innerText=s;clearTimeout(notice);notice=window.setTimeout(()=>$('toast').innerText='',3200)}
function pop(html:string){
 hideTip();
 $('modal').innerHTML=btn('close',icon('cross'),'close')+html;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
const stats=(p:Beast)=>`<div class="stats"><span title="Вес · расход снабжения">${icon('bag')}${p.w}</span><b title="Базовая сила">${icon('blade')}${p.power}</b></div>`;
function card(p:Beast,mode:string){
 const picked=mode==='foe'?db.guess:mode==='pick'?db.chosen:pair;
 const idx=picked.indexOf(p.id),on=idx>=0;
 const over=!on&&mode!=='breed'&&mass(mode==='foe'?guess():team())+p.w>LIMIT;
 const dead=mode==='breed'&&!p.uses;
 const tag=on?(mode==='breed'?['А','Б'][idx]:icon('check')):over?'×':mode==='foe'?'?':icon('plus');
 return btn(mode+':'+p.id,`<span class="inlay"></span><span class="mark">${tag}</span><div class="portrait">${portrait(p)}</div>${stats(p)}<strong>${nameOf(p)}</strong>
 ${gene(p.gene)}
 ${mode==='foe'?'<small>КПД '+(p.power/p.w).toFixed(1)+'</small>':`<small>Скрыт ${gene(p.hidden,true)} · ${mode==='breed'?'попыток '+p.uses:'КПД '+(p.power/p.w).toFixed(1)}</small>`}`,'card '+(on?'selected ':'')+(over?'dim ':'')+mode,dead).replace('class="card','aria-label="'+nameOf(p)+', '+elements[p.gene]+', вес '+p.w+', сила '+p.power+'" data-kind="'+p.kind+'" style="--tone:'+colors[p.gene]+'" aria-pressed="'+on+'" class="card');
}
let focusGene=0;
function ring(){
 return `<div class="elementWheel">
 <div class="cycle" role="group" aria-label="Стихии по часовой стрелке. Огонь бьёт кислоту, кислота — камень, камень — воду, вода — огонь">
 <svg viewBox="0 0 160 160" aria-hidden="true">${colors.map((c,i)=>`<g transform="rotate(${i*90} 80 80)" fill="${c}"><path d="M101 22Q129 32 137 57" fill="none" stroke="${c}" stroke-width="3"/><path d="M129 52l9 8 3-13Z"/></g>`).join('')}</svg>
 ${elements.map((e,i)=>`<button type="button" class="el${i}" data-element="${i}" style="--tint:${colors[i]}" aria-label="${e}" aria-pressed="${i===focusGene}">${gene(i,true)}<span>${e}</span></button>`).join('')}
 ${icon('blade')}</div>
 <div class="matchup">${matchup(focusGene)}</div></div>`;
}
function matchup(g:number){
 const strong=(g+1)%4,weak=(g+3)%4;
 return '<label>Круг стихий</label><b>'+gene(g)+'</b><span>Бьёт '+gene(strong,true)+['огонь','кислоту','камень','воду'][strong]+' <i>+5%</i></span><span>Слабее '+gene(weak,true)+['огня','кислоты','камня','воды'][weak]+' <i>−5%</i></span>';
}
function changeElement(e:Event){
 const button=(e.target as Element).closest<HTMLElement>('[data-element]');
 if(!button)return;
 const root=button.closest('.elementWheel');
 const g=Number(button.dataset.element);
 focusGene=g;
 root.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 root.querySelector('.matchup').innerHTML=matchup(g);
}
for(const type of ['pointerover','focusin','click'])document.addEventListener(type,changeElement);
function navbar(){
 const prep=db.phase==='prep';
 $('head').innerHTML=`<div class="wrap"><div class="brand">${icon('bell')}Последний звон</div><nav>
 ${prep&&!training()?btn('learn',icon('book')+'Обучение','learn'):''}
 ${prep?btn('lab',icon('dna')+'Ковен'):''}
 ${btn('help',icon('book')+'Правила')}${btn('reset',icon('reset')+'Заново')}</nav></div>`;
}
const meter=(n:number,cap:number)=>`<div class="meter" aria-label="Снабжение ${n} из ${cap}">${Array.from({length:cap},(_,i)=>'<i class="'+(i<n?'full':'')+'"></i>').join('')}</div>`;
function prep(){
 const list=[...db.pool].sort((a,b)=>sortBy==='ratio'?b.power/b.w-a.power/a.w:sortBy==='power'?b.power-a.power:sortBy==='weight'?a.w-b.w:a.id-b.id);
 const m=mass(team());
 return `<section class="banner">${scene()}<div><label>Глава I　 ◆　 Оборона моста</label><h1>Янтарный перевал</h1>
 <p>Предугадай выбор врага и собери отряд для защиты моста.</p></div><aside class="key">${ring()}</aside></section>
 <div class="heading"><h2>${icon("eye")} Резерв врага</h2><span>Отметь прогноз. Враг выбирает максимум силы без учёта стихий.</span>
 <span class="forecastTokens">${tokens(guess())}</span>${db.guess.length?btn('clear:0','Снять прогноз','clear'):''}<b>${icon('bag')}${mass(guess())}/10　${icon('blade')}${strength(guess())}</b></div>
 <div class="cards">${enemy.map(p=>card(p,'foe')).join('')}</div>

 <aside class="squadHint">${icon('grid')}<b>КПД = сила / вес</b><span>Начни с бойца с высоким КПД. Сравни лучшие составы с ним и без него при весе до 10.</span></aside>
 <div class="heading"><h2>${icon("shield")} Твой отряд</h2><span>Учитывай стихии противника.</span>${team().length?btn("clear:1","Снять выбор","clear"):""}
 <select id="sort" aria-label="Сортировка">${['По порядку','По силе','По весу','По КПД'].map((s,i)=>'<option value="'+['id','power','weight','ratio'][i]+'" '+(['id','power','weight','ratio'][i]===sortBy?'selected':'')+'>'+s+'</option>').join('')}</select>
 ${btn('lab',icon('dna')+'Ковен · '+(2-db.births.length)+'/2','teal')}</div>
 <div class="cards own" style="--n:${list.length}">${list.map(p=>card(p,'pick')).join('')}</div>
 <div class="dock"><div><small>Снабжение</small><b>${icon('bag')} ${m} / 10</b></div>${meter(m,10)}
 <div><small>Базовая сила</small><b>${icon('blade')} ${strength(team())}</b></div>
 <p>${!db.births.length?'Выведи потомка в ковене.':team().map(nameOf).join(' + ')||'Добавь бойцов из нижнего ряда.'}</p>
 ${btn('fight','Начать бой '+icon('arrow'),'primary',!team().length)}</div>`;
}
function lab(){
 const [a,b]=pair.map(byId),slot=db.births.length;
 const relatedPair=a&&b&&related(a,b);
 const kid=a&&b&&slot<2?childOf(a,b,slot,alleles[0],alleles[1],0,false):null;
 const source=(p:Beast,i:number)=>`<div class="source"><label>${i?'Б · Скрытый ген потомка':'А · Активный ген потомка'}</label>${p?`<h3>${nameOf(p)} · k ${p.k}</h3>
 ${btn('gene:'+i+':0',gene(p.gene),!alleles[i]?'on':'')}${btn('gene:'+i+':1','◇ '+gene(p.hidden),alleles[i]?'on':'')}
 <small>HP ${p.hp} · атака ${p.atk} · поколение ${p.gen+1}</small>`:'<p>Выбери родителя</p>'}</div>`;
 pop(`<label>Селекция · ${2-slot} из 2 попыток</label><h2>Ковен</h2>
 <p>Выбери двух родителей и по одной копии гена от каждого. Первый задаёт стихию бойца, второй — скрытый ген для следующего поколения. Родители остаются, у каждого два скрещивания.</p>
 ${ring()}
 ${slot<2?`<div class="cards own" style="--n:${db.pool.length}">${db.pool.map(p=>card(p,'breed')).join('')}</div>
 <div class="sources">${source(a,0)}${source(b,1)}<div class="source result"><label>Потомок · прогноз</label>
 ${kid?`<h3>${nameOf(kid)} · ${gene(kid.gene)} ◇ ${gene(kid.hidden,true)}</h3>
 ${stats(kid)}<small>k ${kid.k} · вес ${[...new Set([weight(kid.power-1,kid.k),weight(kid.power+1,relatedPair?Math.max(.85,kid.k-.15):kid.k)])].join("–")} · сила ${kid.power-1}–${kid.power+1}</small>`:'<p>Здесь появится прогноз</p>'}</div></div>
 <p class="risk">${relatedPair?'Близкое родство. С вероятностью 50% метаболизм снизится на 0,15 и вес может вырасти.':'Родства нет. Мутация HP равновероятно даёт −1, 0 или +1. Стихии сохраняются.'}</p>
 <div class="buttons">${btn('swap','Поменять А и Б','',!b)}${btn('birth','Вывести потомка','primary',!kid)}</div>`:'<p>Обе попытки использованы. Выбери состав для боя.</p>'}
 ${db.births.map(s=>'<p class="log">'+s+'</p>').join('')}
 <details><summary>Как подобрать пару для этого уровня</summary><p>Сначала реши, оставишь ли мост. Для выбранного лимита найди сильнейшую комбинацию врага и посмотри, какая стихия её побеждает. Подбери одного бойца с этой стихией и выведи ему напарника на остаток веса. Например, к бойцу весом 6 подходит потомок весом до 4. Скрытый ген родителя А можно сделать активным.</p></details>
 <details><summary>Как считаются сила и вес</summary><p>HP и атака — средние родителей с округлением вверх. Сила = HP + 2 × атака. Метаболизм k усредняется до сотых, диапазон 0,85–1,25. Вес = сила / (10 × k) с округлением до целого, минимум 1. Более высокий k помогает уместить бойца в отряд. КПД = сила / вес.</p></details>
 ${btn('close','К отряду →','wide')}`);
}
function birth(){
 if(pair.length!==2||db.births.length>=2)return;
 const [a,b]=pair.map(byId),mutation=Math.floor(Math.random()*3)-1,defect=related(a,b)&&Math.random()<.5;
 const kid=childOf(a,b,db.births.length,alleles[0],alleles[1],mutation,defect);
 a.uses--;b.uses--;db.pool.push(kid);
 db.births.push(nameOf(a)+' × '+nameOf(b)+' → <b>'+nameOf(kid)+'</b> '+gene(kid.gene)+' ◇ '+gene(kid.hidden,true)+' · вес '+kid.w+' · сила '+kid.power+' · мутация HP '+signed(mutation)+(defect?' · дефект метаболизма':''));
 pair=[];alleles=[false,false];render();lab();modal.querySelectorAll('.log').item(db.births.length-1)?.scrollIntoView({block:'nearest'});
}
function help(){
 pop(`<label>Полевое руководство</label><h2>Как удержать перевал</h2>
 <h3>1 · Предскажи состав врага</h3><p>У обеих армий 10 единиц снабжения. Мешок — вес, меч — базовая сила. Враг берёт каждую карту максимум один раз. Он максимизирует базовую силу без учёта стихий. Верхний ряд — твой необязательный прогноз. После старта Беллман покажет выбор по шагам. Для каждого бойца сравни силу без него с суммой его силы и лучшего состава на оставшийся вес.</p>
 <h3>2 · Выведи контротряд</h3>${ring()}<p>Стрелка идёт от сильной стихии к слабой. За каждого противника со слабой стихией боец получает +5% силы, с сильной — теряет 5%. Предел ±40%. Эффект работает для обеих сторон. Один огненный боец против двух кислотных получает +10%, а каждый кислотный теряет 5%.</p>
 <p>Основателям не хватает силы. В ковене выбери родителей, проверь вес потомка и реши, какой ген проявится сразу. Доступно два рождения. Родственная пара рискует потерять эффективность.</p>
 <h3>3 · Реши судьбу моста</h3><p>Отправь бойцов из нижнего ряда. После первой стычки можно оставить мост или разрушить его. Во втором случае лимит врага падает до 9 и Беллман заново выбирает всю армию. Меньшая базовая сила может обернуться более опасной стихией.</p>
 <p>Оценка подбора сравнивает разность сил с лучшей возможной из твоей популяции при том же мосте. S — максимум, A — отставание не больше 10% базовой силы врага, B — больше. Даже S не гарантирует победу, если популяция слаба.</p>
 <p>Первая стычка раскрывает состав без потерь. Финал решает сумма сил с учётом стихий. При равенстве ты удерживаешь мост. После боя можно изучить оба решения и попробовать другой состав.</p>${btn('close','Понятно','primary')}`);
}
function battle(){
 const us=team(),them=bellman(enemy,db.limit).team,done=db.phase==='end',pause=db.phase==='pause';
 return `${battlefield(us,them)}
 ${pause?`<section class="choice"><h2>Разрушить мост?</h2><p>После разведки потерь нет. Если разрушить мост, снабжение врага упадёт с 10 до 9. Беллман заново выберет бойцов из всего резерва. Изменятся и стихийные бонусы.</p>${ring()}
 <div class="buttons">${btn('resolve:10','Сохранить мост · 10','teal')}${btn('resolve:9','Разрушить мост · 9','primary')}</div>
 <div class="reserves">
 <div class="reserveHead"><b>Резерв врага</b> Отметь бойцов для расчёта после диверсии <output id="estimate" aria-live="polite">Вес 0 / 9 · Сила 0</output></div>
 ${enemy.map(p=>`<button data-k="estimate:${p.id}" aria-pressed="false">${portrait(p)}<div><b>${nameOf(p)}</b>${gene(p.gene)}<small>Вес ${p.w} · Сила ${p.power}</small></div></button>`).join('')}
 </div></section>`:done?analysisPanel(us,them):`<div class="choice transport"><label>${db.phase==='scout'?'Разведка · без потерь':'Решающий бой · вклад в силу отряда'}</label><h2 id="caption">Отряды сходятся на мосту</h2><div class="track"><div id="clock"></div></div><div class="buttons">${btn('stop','Ⅱ Пауза')}${btn('rate','×'+rate)}${btn('skip','Пропустить '+icon('arrow'))}</div></div>`}`;
}
function analysisPanel(us:Beast[],them:Beast[]){
 const first=bellman(enemy,10).team,alt=bellman(enemy,db.limit===10?9:10).team;
 const other=clash(us,alt),ref=reference(db.pool,them),diff=ref.margin-(force(us,them)-force(them,us));
 const rank=diff===0?'S':diff<=strength(them)*10?'A':'B';
 const correct=first.length===guess().length&&first.every(p=>db.guess.includes(p.id));
 return `<section class="review"><div class="heading"><h2>Разбор боя</h2><span>Подбор состава · ${rank}　${diff?"Отставание по запасу силы "+fmt(diff):"Лучший в этой популяции"}</span></div>
 <div class="three"><article><label>Прогноз · ${!db.guess.length?'не задан':correct?'точно':'расхождение'}</label>
 <h3>${first.map(nameOf).join(' + ')} · ${strength(first)}</h3>
 <p>При лимите 10 Волк и Орёл дают 109. Пропустив сильнейшего, враг набирает 113.</p>
 ${guess().length?'Твой прогноз · '+guess().map(nameOf).join(' + ')+' ('+strength(guess())+')':''}</article>
 <article><label>${db.limit===9?'Без диверсии':'При диверсии'}</label><h3>${alt.map(nameOf).join(' + ')} · ${strength(alt)}</h3><p>${fmt(other.ours)} против ${fmt(other.theirs)} · ${other.win?'победа':'поражение'}</p>При весе 9 Волк и Змея дают 104. Вода меняет выгодную стихию с огня на камень.</article>
 <article><label>Лучший запас силы · лимит врага ${db.limit}</label><h3>${ref.best.map(nameOf).join(' + ')}</h3>
 <p>${fmt(force(ref.best,them))} против ${fmt(force(them,ref.best))} · запас ${fmt(ref.margin)}</p>
 ${ref.wins?'Победных составов из текущей популяции · '+ref.wins+' из '+ref.total:'Эта популяция не побеждает при выбранном лимите. Измени решение у моста или выведи другого бойца.'}</article></div>
 <div class="buttons">${btn('reset','Новая попытка')}${btn('retry','Изменить состав →','primary')}</div></section>`;
}
// Заставка открывается только при загрузке страницы. До выбора игрока
// не запускаем анимацию и не перезаписываем сохранение.
function welcome(){
 const resume=db.phase!=='prep'||db.births.length||db.chosen.length||db.guess.length;
 document.body.classList.add('welcome');
 $('game').innerHTML=`<section class="prologue" aria-labelledby="welcomeTitle">
 <div class="sigil">${icon('bell')}</div>
 <h1 id="welcomeTitle">Последний звон</h1>
 <div class="mission">Янтарный перевал</div>
 <div class="brief">
 <p>${icon('eye')}<span><b>Изучи резерв врага.</b> Ты видишь всех кандидатов. Отметь тех, кто, по твоему прогнозу, выйдет в бой. Обе стороны могут взять сколько угодно бойцов при общем весе до <b>${LIMIT}</b>.</span></p>
 <p>${icon('grid')}<span><b>Предугадай выбор Беллмана.</b> Враг ищет максимум базовой силы без учёта генов и стихий. Для каждого лимита веса он решает, взять бойца или пропустить. Например, Волк весит 6 и даёт 65 силы. Враг сравнит <b>65 + лучший результат на вес 4</b> с лучшим результатом без Волка на вес 10. Для следующего шага он сохранит большее значение.</span></p>
 <p>${icon('blade')}<span><b>Подбери стихии против его отряда.</b> Огонь → Кислота → Камень → Вода → Огонь. Каждый боец получает <b>+5%</b> силы за каждого врага, чью стихию он бьёт, и <b>−5%</b> за каждого, кому уступает. Против двух кислотных бойцов огненный получит +10%.</span></p>
 <p>${icon('dna')}<span><b>Не хватает силы?</b> В Ковене скрести двух бойцов. Выбери у первого родителя ген нужной стихии, а у второго — запасной ген. Добавь потомка в отряд. Для победы хватит равенства сил после всех бонусов.</span></p>
 </div>
 <div class="startActions">${btn('enter', (resume?'Продолжить':'К отряду')+icon('arrow'),'primary')}${btn('learn',icon('book')+'Пошаговое обучение','learn')}</div>
 </section>`;
}
function render(){
 arenaObserver?.disconnect();
 document.body.classList.remove('welcome');
 hideTip();cancelAnimationFrame(sceneFrame);
 const gathering=!db.deployed&&(db.phase==='scout'||db.phase==='reform');
 navbar();$('game').innerHTML=db.phase==='prep'?prep():gathering?formationScreen():battle();save();
 if(gathering)return startFormation();
 if($('sort'))$('sort').onchange=()=>{sortBy=($('sort') as HTMLSelectElement).value;render()};
 if(db.phase!=='prep')playScene();
}
function advance(){
 if(db.phase==='scout')db.phase='pause';
 else if(['reform','final'].includes(db.phase))db.phase='end';
 else return;
 render();if(training())guide();
}
function reset(){db=fresh();pair=[];alleles=[false,false];sortBy='id';modal.close();render()}
function gameClick(e:MouseEvent){
 hideTip();
 const button=(e.target as Element).closest<HTMLButtonElement>('button[data-k]');
 if(!button||button.disabled)return;
 e.preventDefault();
 const [k,arg,arg2]=button.dataset.k.split(':'),i=Number(arg),j=Number(arg2);
 if(k==='estimate'&&db.phase==='pause'){
   button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
   const selected=enemy.filter(p=>document.querySelector('[data-k="estimate:'+p.id+'"][aria-pressed="true"]'));
   const w=mass(selected);
   $('estimate').textContent='Вес '+w+' / 9 · Сила '+strength(selected)+(w>9?' · Перевес на '+(w-9):'');
   $('estimate').classList.toggle('over',w>9);
   return;
 }
 if(k==='enter'){window.scrollTo(0,0);return render()}
 if(k==='close')return modal.close();
 if(k==='reset')return pop('<h2>Начать заново?</h2><p>Потомки и состав этой попытки будут сброшены.</p>'+btn('close','Отмена')+btn('confirm','Начать заново','primary'));
 if(k==='confirm')return reset();
 if(k==='help')return help();
 if($('muster')&&['deploy','prevDraft','nextDraft','rate','stop'].includes(k))return controlDraft(k);
 if(k==='stop'){stopped=!stopped;button.innerText=stopped?'▶ Продолжить':'Ⅱ Пауза';return}
 if(k==='rate'){rate=rate===1?2:1;button.innerText='×'+rate;return}
 if(k==='clear'){if(i)db.chosen=[];else db.guess=[];return render()}
 if(k==='skip')return advance();
 if(k==='resolve'&&db.phase==='pause'){window.scrollTo(0,0);db.limit=i;db.deployed=false;db.phase=i===9?'reform':'final';return render()}
 if(k==='retry'&&db.phase==='end'){db.phase='prep';db.limit=10;render();window.scrollTo(0,0);return}
 if(db.phase!=='prep')return;
 if(k==='lab')return lab();
 if(k==='breed'){
   if(pair.includes(i)){pair=pair.filter(x=>x!==i);alleles=[false,false]}
   else {if(pair.length===2)pair.pop();alleles[pair.length]=false;pair.push(i)}
   lab();selectFeedback('breed:'+i);return;
 }
 if(k==='gene'){alleles[i]=!!j;return lab()}
 if(k==='swap'){pair.reverse();alleles.reverse();return lab()}
 if(k==='birth')return birth();
 const source=k==='foe'?button.querySelector('.animal').getBoundingClientRect():null;
 if(k==='pick'||k==='foe'){
  const group=k==='pick'?db.chosen:db.guess,idx=group.indexOf(i);
  if(idx>=0)group.splice(idx,1);
  else if(mass(k==='pick'?team():guess())+(k==='pick'?byId(i):enemy.find(p=>p.id===i)).w<=LIMIT)group.push(i);
  else return toast('Превышен лимит снабжения. Сними одну из выбранных карт.');
 }
 if(k==='fight'&&team().length){window.scrollTo(0,0);db.deployed=false;db.phase='scout'}
 render();
 if(source)predictFlight(i,source);
 if(k==='pick'||k==='foe')selectFeedback(k+':'+i);
}
document.addEventListener('click',tutorialClick);
welcome();
