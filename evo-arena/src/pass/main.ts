const $=(id:string)=>document.getElementById(id);
const modal=$('modal') as HTMLDialogElement;
const key='dragonPass-v3';
const fmt=(n:number)=>String(Number((n/100).toFixed(2))).replace('.',',');
const btn=(k:string,label:string,cl='',disabled=false)=>`<button data-k="${k}" class="${cl}" ${disabled?'disabled':''}>${label}</button>`;
let db=fresh(),notice:number,hasSave=false;
try{
 const old=JSON.parse(localStorage.getItem(key));
 if(old?.pool?.length&&old.checkpoint&&old.variants?.length===3&&limits[old.level]){
  db=old;hasSave=true;
 }
}catch{}
setStage();
let pair:number[]=[],alleles=[false,false],sortBy='id';
const byId=(i:number)=>db.pool.find(p=>p.id===i);
const team=()=>db.chosen.map(byId);
const guess=()=>enemy.filter(p=>db.guess.includes(p.id));
const nameOf=(p:Beast)=>p.faction!==undefined?factions[p.faction].units[p.rank]:(db.names||dragonNames)[p.id-1];
function save(){if(training())return;try{localStorage.setItem(key,JSON.stringify(db))}catch{toast('Браузер не сохранил прогресс')}}
function toast(s:string){$('toast').innerText=s;clearTimeout(notice);notice=window.setTimeout(()=>$('toast').innerText='',3200)}
function pop(html:string){
 hideTip();
 $('modal').innerHTML=btn('close',icon('cross'),'close')+html;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
const stats=(p:Beast)=>`<div class="stats"><span title="Вес · расход снабжения">${icon('bag')}${p.w}</span><b title="Базовая сила">${icon('blade')}${p.power}</b></div>`;
const efficiency=(p:Beast)=>p.power/p.w;
function card(p:Beast,mode:string){
 const picked=mode==='foe'?db.guess:mode==='pick'?db.chosen:pair;
 const idx=picked.indexOf(p.id),on=idx>=0;
 const over=!on&&mode!=='breed'&&(picked.length>=maxCount||mass(mode==='foe'?guess():team())+p.w>LIMIT);
 const dead=mode==='breed'&&!p.uses;
 const tag=on?(mode==='breed'?['А','Б'][idx]:icon('check')):over?'×':mode==='foe'?'?':icon('plus');
 return btn(mode+':'+p.id,`<span class="inlay"></span><span class="mark">${tag}</span><div class="portrait">${portrait(p)}</div>${stats(p)}<strong>${nameOf(p)}</strong>
 ${zoneId()===2?'<small>'+gene(p.baseGene??p.gene,true)+' → '+gene(p.gene)+'</small>':gene(p.gene)}${zoneId()===1&&p.baseW<p.w?'<small class="bad">Ветер · '+p.baseW+' → '+p.w+'</small>':''}${p.fault?'<small class="bad">'+faultLabel(p)+'</small>':''}
 <small>${mode==='foe'||zoneId()===2?'':'◇ '+gene(p.hidden,true)+' · '}КПД ${efficiency(p).toFixed(1)}</small>
 ${mode==='breed'?'<small>Попыток · '+p.uses+'</small>':''}`,'card '+(on?'selected ':'')+(over?'dim ':'')+mode,dead).replace('class="card','aria-label="'+nameOf(p)+', '+elements[p.gene]+', вес '+p.w+', сила '+p.power+(p.fault?', '+faultLabel(p):'')+'" data-kind="'+p.kind+'" style="--tone:'+colors[p.gene]+'" aria-pressed="'+on+'" class="card');
}
let focusGene=0;
function ring(){
 return `<div class="elementWheel">
 <div class="cycle" role="group" aria-label="Стихии по часовой стрелке. Огонь бьёт природу, природа — землю, земля — воду, вода — огонь">
 <svg viewBox="0 0 160 160" aria-hidden="true">${colors.map((c,i)=>`<g transform="rotate(${i*90} 80 80)" fill="${c}"><path d="M101 22Q129 32 137 57" fill="none" stroke="${c}" stroke-width="3"/><path d="M129 52l9 8 3-13Z"/></g>`).join('')}</svg>
 ${elements.map((e,i)=>`<button type="button" class="el${i}" data-element="${i}" style="--tint:${colors[i]}" aria-label="${e}" aria-pressed="${i===focusGene}">${gene(i,true)}<span>${e}</span></button>`).join('')}
 ${icon('blade')}</div>
 <div class="matchup">${matchup(focusGene)}</div></div>`;
}
function matchup(g:number){
 const strong=(g+1)%4,weak=(g+3)%4;
 return '<label>Круг стихий</label><b>'+gene(g)+'</b><span>Бьёт '+gene(strong,true)+['огонь','природу','землю','воду'][strong]+' <i>+5%</i></span><span>Слабее '+gene(weak,true)+['огня','природы','земли','воды'][weak]+' <i>−5%</i></span>';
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
 $('head').innerHTML=`<div class="wrap"><div class="brand">${icon('bell')}Последний звон</div>
 <div class="progress">${training()?'Обучение':journey()+hearts()}</div><nav>
 ${prep&&!training()?btn('learn','Обучение','learn'):''}
 ${!training()?btn('map','Карта'):''}
 ${prep?btn('family:1','Питомник'):''}
 ${btn('help',icon('book')+'Правила')}${btn('reset',icon('reset')+'Заново')}${mixer()}</nav></div>`;
}
const meter=(n:number,cap:number)=>`<div class="meter" aria-label="Снабжение ${n} из ${cap}">${Array.from({length:cap},(_,i)=>'<i class="'+(i<n?'full':'')+'"></i>').join('')}</div>`;
function prep(){
 const list=[...db.pool].sort((a,b)=>sortBy==='ratio'?b.power/b.w-a.power/a.w:sortBy==='power'?b.power-a.power:sortBy==='weight'?a.w-b.w:a.id-b.id);
 const m=mass(team());
 return `<section class="banner">${scene()}<span class="dust" aria-hidden="true"></span><div><label>Бой ${db.level+1} из 3　 ◆　 ${locationsData[zoneId()].tag} · вес ${LIMIT} → ${brokenLimit()}</label><h1>${stageName()}</h1>
 <p>${locationsData[zoneId()].rule}</p></div><aside class="key">${ring()}</aside></section>
 <div class="heading"><h2>${icon("eye")} ${factions[zoneId()].name}</h2><span>Резерв врага · отметь прогноз</span>
 <span class="forecastTokens">${tokens(guess())}</span>${db.guess.length?btn('clear:0','Снять прогноз','clear'):''}<b>${icon('bag')}${mass(guess())}/${LIMIT}　${icon('blade')}${strength(guess())}</b></div>
 <div class="cards foeRow" style="--n:${enemy.length<=8?enemy.length:Math.ceil(enemy.length/2)}">${enemy.map(p=>card(p,'foe')).join('')}</div>

 <aside class="squadHint">${icon('grid')}<b>КПД = сила / вес</b><span>Запиши составы врага в черновик, чтобы сравнить их позже.</span>${btn('tree',icon('grid')+'Дерево решений','teal')}${btn('notes',icon('book')+'Черновик'+(db.notes.length?' · '+db.notes.length:''))}</aside>
 <div class="heading"><h2>${icon("shield")} Твой отряд</h2><span>${db.level===2?'Места · '+team().length+'/3':'В стае · '+db.pool.length}</span>${team().length?btn("clear:1","Снять выбор","clear"):""}
 <select id="sort" aria-label="Сортировка">${['По порядку','По силе','По весу','По КПД'].map((s,i)=>'<option value="'+['id','power','weight','ratio'][i]+'" '+(['id','power','weight','ratio'][i]===sortBy?'selected':'')+'>'+s+'</option>').join('')}</select>
 ${btn('lab',icon('dna')+'Ковен · '+remaining()+'/'+slots(),'teal')}</div>
 <div class="cards own" style="--n:${Math.min(list.length,8)}">${list.map(p=>card(p,'pick')).join('')}</div>
 <div class="dock"><div><small>Снабжение</small><b>${icon('bag')} ${m} / ${LIMIT}</b></div>${meter(m,LIMIT)}
 <div><small>Базовая сила</small><b>${icon('blade')} ${strength(team())}</b></div>
 <div class="lineup">${team().length?team().map(p=>`<button data-k="pick:${p.id}" class="seal" title="Снять · ${nameOf(p)}" aria-label="Снять ${nameOf(p)}" style="--tone:${colors[p.gene]}">${portrait(p)}</button>`).join(''):'<span>Выбери драконов для боя</span>'}</div>
 ${!training()?btn('detail','По шагам','',!team().length):''}${btn('fight','Начать бой '+icon('arrow'),'primary',!team().length)}</div>`;
}
function help(){
 pop(`<label>Справочник</label><h2>Три перевала</h2>
 <p>Три сердца на три боя. Между победами стая сохраняется. После поражения вернись к началу этапа за одно сердце. Полный перезапуск собирает новый набор соперников.</p>
 <h3>Как думает противник</h3><p>Мешок показывает вес, меч — базовую силу. При лимите ${LIMIT} противник ищет отряд с наибольшей суммой силы. В финале доступно только три места, каждого берут один раз. Гены и стихии враг не учитывает.</p>
 <p>Для каждого кандидата и каждого лимита веса Беллман сравнивает два варианта. Пропустить бойца и сохранить предыдущий максимум или взять его и прибавить лучший результат на остаток веса из уже рассмотренных бойцов. На старте все максимумы равны нулю. В финале для варианта с бойцом остаётся ещё и на одно место меньше. При равной силе выигрывает более лёгкий отряд, затем меньший по числу бойцов, затем более ранний в резерве.</p>
 <p>Нажимай на карты врага для прогноза. Сохраняй варианты в черновике. Прогноз не влияет на расчёт. В дереве выбери первого бойца и сравни ветки «Взять» и «Пропустить». Чтобы перенести выбранный состав в резерв, нажми «Отметить прогноз». Кнопка «По шагам» запускает бой с подробным разбором.</p>
 <h3>Условия на карте</h3><p>${locationsData.slice(1).map(l=>l.tag+' · '+l.rule).join('<br>')}</p><h3>Стихии и бой</h3>${ring()}<p>Стрелка идёт от сильной стихии к слабой. Боец получает +5% за каждого уязвимого врага и −5% за каждого, к кому уязвим сам. Предел ±40%. Эффект работает для обеих сторон. Ничья в твою пользу.</p>
 <p>Разведка проходит без потерь. Разрушение моста заставит врага пересобрать отряд при лимите ${brokenLimit()}. Более слабый отряд может получить выгодные стихии. Твой отряд останется тем же.</p>
 <h3>Селекция</h3><p>Две попытки на бой. Остаток не переносится. У каждого дракона два скрещивания на весь забег. Родители остаются. Выбери стихии и закрепи одну характеристику, остальные независимо выбираются у одного из родителей с вероятностью 50%.</p>${geneRules()}
 <h3>Оценка</h3><p>S — лучший запас силы среди составов твоей стаи при выбранном мосте. A — отставание до 10% базовой силы врага, B — больше. Даже S не гарантирует победу.</p>${btn('close','К игре','primary')}`);
}
function battle(){
 const us=team(),them=bellman(enemy,db.limit).team,done=db.phase==='end',pause=db.phase==='pause';
 return `${battlefield(us,them)}
 ${pause?`<section class="choice"><h2>Разрушить мост?</h2><p>После разведки потерь нет. Если разрушить мост, снабжение врага упадёт с ${LIMIT} до ${brokenLimit()}. Беллман заново выберет бойцов из всего резерва. Изменятся и стихийные бонусы.</p>${ring()}
 <div class="buttons">${!training()?btn('tree','Дерево решений'):''}${btn('resolve:'+LIMIT,'Сохранить мост · '+LIMIT,'teal')}${btn('resolve:'+brokenLimit(),'Разрушить мост · '+brokenLimit(),'primary')}</div>
 <div class="reserves">
 <div class="reserveHead"><b>Резерв врага</b> Отметь бойцов для расчёта после диверсии <output id="estimate" aria-live="polite">Вес 0 / ${brokenLimit()} · Сила 0</output></div>
 ${enemy.map(p=>`<button data-k="estimate:${p.id}" aria-pressed="false">${portrait(p)}<div><b>${nameOf(p)}</b>${gene(p.gene)}<small>Вес ${p.w} · Сила ${p.power}</small></div></button>`).join('')}
 </div></section>`:done?analysisPanel(us,them):`<div class="choice transport"><label>${db.phase==='scout'?'Разведка · без потерь':'Решающий бой · вклад в силу отряда'}</label><h2 id="caption">Отряды сходятся на мосту</h2><div class="track"><div id="clock"></div></div><div class="buttons">${btn('stop','Ⅱ Пауза')}${btn('rate','×'+rate)}${btn('skip','Пропустить '+icon('arrow'))}</div></div>`}`;
}
function analysisPanel(us:Beast[],them:Beast[]){
 const first=bellman(enemy,LIMIT).team,alt=bellman(enemy,db.limit===LIMIT?brokenLimit():LIMIT).team;
 const other=clash(us,alt),ref=reference(db.pool,them),diff=ref.margin-(force(us,them)-force(them,us));
 const rank=diff===0?'S':diff<=strength(them)*10?'A':'B';
 const correct=first.length===guess().length&&first.every(p=>db.guess.includes(p.id));
 const win=clash(us,them).win,final=win&&db.level===2;
 const outcome=final?'Все три перевала пройдены':win?'Перевал удержан':db.lives?'Потеряно одно сердце':'Забег окончен';
 const action=win&&!final?btn('reward',db.level?'Выбрать награду →':'Выбрать путь →','primary'):!win&&db.lives?btn('retry','Повторить бой →','primary'):btn('confirm','Новый забег →','primary');
 return `<section class="review">
 ${training()?'':`<div class="outcome"><div><label>${outcome}　${hearts()}</label><h2>${win?db.scores.join('　·　'):db.lives?'Стая и попытки вернутся к началу боя':'Пройдено перевалов · '+db.level+' / 3'}</h2></div>${action}</div>`}
 <div class="heading"><h2>Разбор боя</h2><span>Подбор состава · ${rank}　${diff?"Отставание по запасу силы "+fmt(diff):"Лучший в этой стае"}</span></div>
 <div class="three"><article><label>Прогноз · ${!db.guess.length?'не задан':correct?'точно':'расхождение'}</label>
 <h3>${first.map(nameOf).join(' + ')} · ${strength(first)}</h3>
 <p>При лимите ${LIMIT} это максимум базовой силы. Вес отряда ${mass(first)}.</p>
 ${guess().length?'Твой прогноз · '+guess().map(nameOf).join(' + ')+' ('+strength(guess())+')':''}</article>
 <article><label>${db.limit===brokenLimit()?'Без диверсии':'При диверсии'}</label><h3>${alt.map(nameOf).join(' + ')} · ${strength(alt)}</h3><p>${fmt(other.ours)} против ${fmt(other.theirs)} · ${other.win?'победа':'поражение'}</p>
 ${other.win!==win?'Решение у моста изменило исход боя.':'Оба варианта моста дали бы тот же исход.'}</article>
 <article><label>Лучший запас силы · лимит врага ${db.limit}</label><h3>${ref.best.map(nameOf).join(' + ')}</h3>
 <p>${fmt(force(ref.best,them))} против ${fmt(force(them,ref.best))} · запас ${fmt(ref.margin)}</p>
 ${ref.margin<0?'Эта стая не побеждает при выбранном лимите. Попробуй другую пару или измени решение у моста.':''}</article></div></section>`;
}
function welcome(){
 document.body.classList.add('welcome');
 const finished=!db.lives||(db.level===2&&db.phase==='end'&&wonBattle());
 $('game').innerHTML=`<section class="prologue" aria-labelledby="welcomeTitle">
 <div class="sigil">${icon('bell')}　Три перевала</div>
 <h1 id="welcomeTitle">Последний звон</h1>
 <div class="mission">Драконы перевала</div>
 <div class="brief">
 <p>${icon('eye')}<span><b>Собери стаю.</b> Три сражения, три жизни. На каждом перевале ты видишь весь резерв врага. На карте заранее видны оба пути и финальный противник.</span></p>
 <p>${icon('grid')}<span><b>Предугадай выбор Беллмана.</b> Враг ищет максимум силы без учёта стихий. Он сравнивает лучший состав без бойца с его силой плюс лучшим составом на оставшийся вес. Так при лимите 10 к бойцу весом 6 он подберёт лучших на 4.</span></p>
 <p>${icon('blade')}<span><b>Используй стихии.</b> Огонь → Природа → Земля → Вода → Огонь. За каждого врага слабой стихии дракон получает +5% силы, за каждого сильного теряет 5%.</span></p>
 <p>${icon('dna')}<span><b>Выводи драконов в Ковене.</b> Потомки остаются до конца забега. После разведки реши, разрушать ли мост. Меньший лимит заставит врага пересобрать отряд.</span></p>
 </div>
 <div class="startActions">${btn('enter',(hasSave?finished?'Итоги забега':'Продолжить · '+(db.level+1)+'/3':'Начать забег')+icon('arrow'),'primary')}${btn('learn',icon('book')+'Пошаговое обучение','learn')}</div>
 ${hasSave?btn('reset','Начать заново','plain'):''}
 </section>${mixer()}<div class="herald" aria-hidden="true">${portrait(founders()[0])}</div>`;
}
function render(){
 arenaObserver?.disconnect();
 document.body.classList.remove('welcome');
 hideTip();cancelAnimationFrame(sceneFrame);
 document.body.dataset.phase=db.phase;document.body.dataset.level=String(db.level);document.body.dataset.zone=String(zoneId());
 const gathering=!db.deployed&&(db.phase==='scout'||db.phase==='reform');
 navbar();
 if(db.phase==='route'){
   $('game').innerHTML='<div class="prizes"><h1>Развилка</h1>'+btn('map','Выбрать путь','primary')+'</div>';
   save();return mapView();
 }
 $('game').innerHTML=db.phase==='prep'?prep():db.phase==='reward'?prizeView():gathering?formationScreen():battle();save();
 if(gathering)return startFormation();
 if($('sort'))$('sort').onchange=()=>{sortBy=($('sort') as HTMLSelectElement).value;render()};
 if(!['prep','reward'].includes(db.phase)){
   playScene();
   if(db.quick&&['scout','reform','final'].includes(db.phase))rush();
 }
}
function advance(){
 let finale=false;
 if(db.phase==='scout')db.phase='pause';
 else if(['reform','final'].includes(db.phase)){
   db.phase='end';
   if(!training()){
     const foes=bellman(enemy,db.limit).team,us=team(),out=clash(us,foes);
     if(!out.win)db.lives--;
     else {
       const diff=reference(db.pool,foes).margin-(out.ours-out.theirs);
       db.scores[db.level]=diff===0?'S':diff<=strength(foes)*10?'A':'B';
     }
     finale=out.win&&db.level===2;
     if(!finale)chime(out.win?2:0);
   }
 }
 else return;
 render();if(training())guide();else if(finale)openEpilogue();
}
function reset(){db=fresh();sortBy='id';prepareStage();openPrologue()}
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
   $('estimate').textContent='Вес '+w+' / '+brokenLimit()+' · Сила '+strength(selected)+(selected.length>maxCount?' · Максимум три':w>brokenLimit()?' · Перевес на '+(w-brokenLimit()):'');
   $('estimate').classList.toggle('over',w>brokenLimit()||selected.length>maxCount);
   return;
 }
 if(k==='music')return setMusic();
 if(treeAction(k,i))return;
 if(k==='map')return mapView();
 if(k==='see')return mapView(i);
 if(k==='route'&&db.phase==='route'&&(i===1||i===2)){
   db.fork=i;db.phase='reward';modal.close();render();return;
 }
 if(k==='family')return lineage(i);
 if(k==='reward'&&db.phase==='end'&&wonBattle()&&db.level<2){
   db.phase=db.level?'reward':'route';window.scrollTo(0,0);return render();
 }
 if(k==='prize')return takePrize(i);
 if(k==='enter'){window.scrollTo(0,0);render();if(!hasSave)openPrologue();return}
 if(k==='close')return modal.close();
 if(k==='reset')return pop('<h2>Начать заново?</h2><p>Весь текущий забег и выведенные драконы будут сброшены.</p>'+btn('close','Отмена')+btn('confirm','Начать заново','primary'));
 if(k==='confirm')return reset();
 if(k==='help')return help();
 if($('muster')&&['deploy','prevDraft','nextDraft','rate','stop'].includes(k))return controlDraft(k);
 if(k==='stop'){stopped=!stopped;button.innerText=stopped?'▶ Продолжить':'Ⅱ Пауза';return}
 if(k==='rate'){rate=rate===1?2:1;button.innerText='×'+rate;return}
 if(k==='clear'){if(i)db.chosen=[];else db.guess=[];return render()}
 if(k==='skip')return advance();
 if(k==='resolve'&&db.phase==='pause'){window.scrollTo(0,0);db.limit=i;db.deployed=db.quick;db.phase=i===brokenLimit()?'reform':'final';return render()}
 if(k==='retry')return retryBattle();
 if(db.phase!=='prep')return;
 if(k==='notes')return notebook();
 if(k==='jot'){db.notes.push(guess().map(p=>p.id));save();return notebook()}
 if(k==='forget'){db.notes.splice(i,1);save();return notebook()}
 if(k==='restore'){db.guess=db.notes[i].slice();modal.close();return render()}
 if(k==='lab')return lab();
 if(k==='lock')return toggleLock(i,traits[j]);
 if(k==='breed')return chooseParent(i);
 if(k==='gene'){alleles[i]=!!j;return lab()}
 if(k==='swap'){pair.reverse();alleles.reverse();locks=[];return lab()}
 if(k==='birth')return birth();
 const source=k==='foe'?button.querySelector('.animal').getBoundingClientRect():null;
 if(k==='pick'||k==='foe'){
  const group=k==='pick'?db.chosen:db.guess,idx=group.indexOf(i);
  if(idx>=0)group.splice(idx,1);
  else if(group.length>=maxCount)return toast('Во Вратах великанов только три места.');
  else if(mass(k==='pick'?team():guess())+(k==='pick'?byId(i):enemy.find(p=>p.id===i)).w<=LIMIT)group.push(i);
  else return toast('Превышен лимит снабжения. Сними одну из выбранных карт.');
 }
 if((k==='fight'||k==='detail')&&team().length){window.scrollTo(0,0);db.quick=k==='fight'&&!training();db.deployed=db.quick;db.phase='scout'}
 render();
 if(source)predictFlight(i,source);
 if(k==='pick'||k==='foe')selectFeedback(k+':'+i);
}
document.addEventListener('click',tutorialClick);
welcome();
