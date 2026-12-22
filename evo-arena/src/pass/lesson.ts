// Тренировка использует обычные экраны и расчёты игры, но собственную
// партию в памяти. Снимки перед шагами позволяют отмотать даже рождение.
type LessonStep = {chapter:string,focus:string,title:string,text:string,action?:string};
const steps:LessonStep[]=[];
function lesson(chapter:string, rows:string[][]){
 for(const [focus,title,text,action] of rows) steps.push({chapter,focus,title,text,action});
}
lesson('Разведка',[
 ['foe:11','Кого выберет враг?','Тренировка идёт отдельно от партии. Враг максимизирует силу (меч) при весе до 10 (мешок). Попробуй начать с самого сильного. Нажми на Медведя в верхнем ряду.'],
 ['foe:14','Осталось 4 места','Медведь весит 6 и даёт 65 силы. Рысь весит 4 и даёт 44. Добавь её к прогнозу.'],
 ['clear:0','109 силы. Можно лучше?','Лимит заполнен, но это ещё не максимум. Сними прогноз, чтобы проверить вариант без Медведя.'],
 ['.squadHint','Сколько силы даёт единица веса?','КПД помогает наметить состав. У Барсука он самый высокий — 39 силы при весе 3. Проверим, выгодно ли его брать.','next'],
 ['foe:15','Начни с Барсука','Выбери Барсука с КПД 13. Останется 7 единиц веса.'],
 ['foe:12','Добавь Лиса','Из тех, кто помещается, у Лиса самый высокий КПД. Он даёт 58 силы за 5 единиц веса.'],
 ['foe:16','Используй остаток','Олень весит 2 и даёт 13 силы. Добавь его к прогнозу.'],
 ['clear:0','110 силы. А без Барсука?','Даже самый высокий КПД не гарантирует максимум. Сними прогноз и проверь, что поместится без Барсука.'],
 ['foe:12','Отметь свой прогноз','Верхний ряд — предположение о выборе врага. Твои отметки не меняют его решение. Выбери Лиса.'],
 ['foe:13','Заполни остальные 5 мест','Добавь Вепря. Враг выберет эту пару по базовой силе. Стихии он не учитывает.'],
 ['.key','Преимущество стихий','У обоих врагов природа. Иди по часовой стрелке. Огонь бьёт природу, природа — землю, земля — воду, вода — огонь. Каждый наш огненный боец получит +10% за двух соперников. Каждый враг потеряет по 5% за каждого огненного бойца.','next']
]);
lesson('Селекция',[
 ['.heading [data-k="lab"]','Нужен огненный напарник','У Искры вес 6 и сила 56. Уголёк весит 4, но вместе они дают лишь 91 силы. Открой Ковен и выведи более сильного напарника весом до 4.','lab'],
 ['breed:6','Родитель А задаёт стихию','Нажми на Росу или перетащи её на место А. Она лёгкая, а её скрытый ген огня можно сделать активным. Потомок получит её форму головы.'],
 ['breed:1','Родитель Б передаёт скрытый ген','Нажми на Искру или перетащи её на место Б. Её рога достанутся потомку. Оба родителя останутся в стае.'],
 ['gene:0:1','Активируй скрытый огонь','Сейчас потомку досталась бы вода Росы. Нажми «◇ Огонь» у родителя А. Только активная стихия влияет на этот бой.'],
 ['gene:1:1','Сохрани ген для будущей линии','Выбери «◇ Природа» у Искры. Потомок сможет передать этот ген в следующем поколении.'],
 ['lock:1:0','Закрепи здоровье Искры','Выбери здоровье 26 у родителя Б. Остальные характеристики независимо наследуются с вероятностью 50% от каждого. В тренировке исход заранее задан.'],
 ['.source.result','Проверь прогноз','Если потомок получит атаку 7 и метаболизм 1,02 от Росы, то сила составит 26 + 2 × 7 = 40, а вес 4. Вместе с Искрой получится ровно 10.','next'],
 ['birth','Выведи Зарю','Нажми «Вывести потомка». Рождение стоит одну из двух попыток этого этапа. У близких родственников выше риск мутаций — тяжёлых костей (+2 веса) или слабости (−20% силы).'],
 ['.newborn','Результат скрещивания','Заря получила голову Росы, рога Искры и активный огонь. Сравни её силу и вес с прогнозом.','next'],
 ['.wide[data-k="close"]','Пора собрать отряд','Заря уже в стае. Вернись к отряду.','close'],
 ['pick:1','Выбери Искру','У Искры огонь, вес 6 и сила 56. Добавь её в отряд.'],
 ['pick:7','Добавь Зарю','Осталось 4 места. Выбери Зарю, чтобы оба дракона получили преимущество против природы.'],
 ['fight','Проверь прогноз в бою','Сравни прогноз с шестью шагами Беллмана. Посмотри, кто вытеснит Медведя. Нажми «На арену» или дождись конца расчёта.']
]);
lesson('Диверсия',[
 ['.arena','Сверь прогноз','Враг действительно выставил Лиса и Вепря. Их общий вес 10, сила 113. Первая стычка раскрыла состав без потерь.','next'],
 ['.reserves','Что изменит диверсия?','Если разрушить мост, врагу останется 9 мест. Лис и Вепрь вместе не поместятся. Беллман пересоберёт всю армию. Какая пара сильнее при новом лимите?','quiz'],
 ['.choice .buttons','Решение за тобой','Медведь и Барсук дают 104 силы, но оба водяные. Вода сильнее твоего огня. Против воды выгодна земля. Сохрани мост или проверь, чем обернётся диверсия.','resolve'],
 ['.review .three article:nth-child(2)','Сравни оба исхода','','finish']
]);
function snapshot(){
 return {db:structuredClone(db),pair:pair.slice(),locks:structuredClone(locks),alleles:alleles.slice(),sortBy,rate,scroll:window.scrollY,
  panel:modal.open?'lab':''};
}
type LessonState = ReturnType<typeof snapshot>;
let original:LessonState|null=null;
let stepIndex=0;
let checkpoints:LessonState[]=[];
let spotTarget:HTMLElement|null=null;
const training=()=>original!==null;
function clearGuide(){
 $('coach')?.remove();$('focusBox')?.remove();hideTip();spotTarget=null;
}
function startLesson(){
 if(training()||(db.phase!=='prep'&&!document.body.classList.contains('welcome')))return;
 original=snapshot();
 db=fresh(true);setStage();locks=[];pair=[];alleles=[false,false];rate=1;sortBy='id';
 document.body.classList.add('learning');
 stepIndex=0;checkpoints=[];
 window.scrollTo(0,0);render();guide();
}
function loadLessonState(s:LessonState){
 clearGuide();modal.close();
 db=structuredClone(s.db);setStage();locks=structuredClone(s.locks);pair=s.pair.slice();alleles=s.alleles.slice();sortBy=s.sortBy;rate=s.rate;
 render();
 if(s.panel==='lab')lab();
 window.scrollTo(0,s.scroll);
}
function exitLesson(){
 if(!original)return;
 const state=original;
 original=null;checkpoints=[];
 document.body.classList.remove('learning');
 loadLessonState(state);
 document.querySelector<HTMLElement>('[data-k="learn"]')?.focus({preventScroll:true});
}
function backTo(index:number){
 stepIndex=index;
 loadLessonState(checkpoints[index]);checkpoints.length=index+1;guide();
}
function nextLesson(){
 clearGuide();stepIndex++;guide();
}
function locateCoach(){
 const box=$('focusBox'),coach=$('coach');
 if(!box||!coach||!spotTarget)return;
 const r=spotTarget.getBoundingClientRect();
 Object.assign(box.style,{left:r.left-5+'px',top:r.top-5+'px',width:r.width+10+'px',height:r.height+10+'px'});
 const w=coach.offsetWidth,h=coach.offsetHeight;
 let left=r.left+(r.width-w)/2,top=r.bottom+16;
 if(top+h>innerHeight-8){
   if(r.top>=h+22)top=r.top-h-16;
   else if(r.left>w+26||r.right+w+26<innerWidth){
     left=r.left>w+26?r.left-w-16:r.right+16;top=r.top+(r.height-h)/2;
   }else top=r.top>innerHeight-r.bottom?10:innerHeight-h-10;
 }
 coach.style.left=Math.max(9,Math.min(innerWidth-w-9,left))+'px';
 coach.style.top=Math.max(8,Math.min(innerHeight-h-8,top))+'px';
}
function guide(){
 if(!training())return;
 clearGuide();
 const step=steps[stepIndex],root=modal.open?modal:document.body;
 if(['scout','final','reform'].includes(db.phase)){
   $('game').insertAdjacentHTML('beforeend',btn('quitLesson','Выйти из обучения','lessonExit'));
   return;
 }
 const target=root.querySelector<HTMLElement>(step.focus.startsWith('.')?step.focus:'[data-k="'+step.focus+'"]');
 if(!target){exitLesson();toast('Не удалось открыть шаг. Партия восстановлена.');return}
 checkpoints[stepIndex]=snapshot();
 const end=step.action==='finish';
 const body=end?(db.limit===9?'Вода победила огонь, хотя сила врага упала со 113 до 104. С целым мостом у врага осталась бы природа, и ты бы выиграл.':'Огонь победил природу. Если бы мост рухнул, враг взял бы двух водяных бойцов и выиграл. Диверсия полезна, когда твой отряд готов к новому составу.'):step.text;
 const controls=step.action==='quiz'?'<div class="answers">'+btn('answerA','Лис + Рысь')+btn('answerB','Медведь + Барсук')+'</div>':end?btn('replayBridge','Другой исход')+btn('quitLesson','К своей партии','primary'):step.action==='next'?btn('nextLesson','Далее →','primary'):'';
 root.insertAdjacentHTML('beforeend',`<div id="focusBox"></div><aside id="coach" aria-label="Обучение" aria-live="polite">
 <div class="guideTop"><label>${step.chapter} · ${stepIndex+1} / ${steps.length}</label>${btn('quitLesson','Выйти','leave')}</div>
 <div class="guideBar"><i style="width:${100*(stepIndex+1)/steps.length}%"></i></div>
 <h3>${step.title}</h3><p>${body}</p><div id="guideHint" role="status"></div>
 <div class="guideButtons">${stepIndex&&!end?btn('guideBack','← Назад','back'):''}${controls||'<small>'+(step.action==='resolve'?'Выбери действие':'Нажми на выделенный элемент')+'</small>'}</div></aside>`);
 spotTarget=target;
 const r=target.getBoundingClientRect();
 if(r.top<15||r.bottom>innerHeight-20||modal.open){
   target.scrollIntoView({block:'center',behavior:'instant'});
 }
 const focus=target.matches('button')?target:$('coach').querySelector<HTMLElement>('.primary,.answers button')||target.querySelector('button');
 focus?.focus({preventScroll:true});
 locateCoach();
 requestAnimationFrame(locateCoach);
}
function hint(text:string){
 if(!$('guideHint'))return;
 $('guideHint').innerText=text;locateCoach();
}
// Пропускаем только действие текущего шага. Обработчики самой игры
// остаются общими для обучения и обычного прохождения.
function tutorialClick(e:MouseEvent){
 const element=e.target as Element;
 const button=element.closest<HTMLButtonElement>('button[data-k]');
 const action=button?.dataset.k;
 if(element.closest('[data-element]'))return;
 if(action==='learn'&&!training()){startLesson();return}
 if(!training())return gameClick(e);
 if(action==='music')return gameClick(e);
 if(action==='quitLesson')return exitLesson();
 if(action==='guideBack')return backTo(stepIndex-1);
 if(action==='replayBridge'){
   const previous=db.limit;
   backTo(steps.findIndex(s=>s.action==='resolve'));
   hint('Попробуй теперь '+(previous===9?'сохранить мост.':'разрушить мост.'));
   return;
 }
 if(action==='nextLesson')return nextLesson();
 if(action==='answerA')return hint('Лис и Рысь дают 58 + 44 = 102. Проверь сумму 65 + 39 при том же весе.');
 if(action==='answerB')return nextLesson();
 if(['scout','reform','final'].includes(db.phase)){
   if(['stop','rate','skip','prevDraft','nextDraft','deploy'].includes(action))gameClick(e);
   return;
 }
 const step=steps[stepIndex];
 if(step.action==='resolve'?['resolve:9','resolve:10'].includes(action):button===spotTarget&&action===(step.action||step.focus)){
   gameClick(e);
   return nextLesson();
 }
 e.preventDefault();
 if(!element.closest('#coach'))hint('Выполни действие в золотой рамке или выйди из тренировки.');
}
window.addEventListener('resize',locateCoach);
document.addEventListener('scroll',locateCoach,true);
document.addEventListener('keydown',e=>{
 if(!training())return;
 if(e.key==='Escape'){e.preventDefault();exitLesson();return}
 if(e.key!=='Tab'||!spotTarget)return;
 const list=[...document.querySelectorAll<HTMLElement>('button:not(:disabled),input')].filter(el=>
   el.closest('#coach')||el===spotTarget||
   (steps[stepIndex].action==='resolve'&&el.dataset.k?.startsWith('resolve:')));
 e.preventDefault();
 const i=list.indexOf(document.activeElement as HTMLElement);
 list[(i+(e.shiftKey?-1:1)+list.length)%list.length]?.focus({preventScroll:true});
});
