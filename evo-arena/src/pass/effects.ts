// Время принадлежит текущему экрану. При пропуске, паузе или открытии
// справочника ход сцены синхронизирован с Web Animations.
let sceneFrame=0,stopped=false,rate=1;
const quiet=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function selectFeedback(key:string){
 const b=document.querySelector<HTMLElement>('[data-k="'+key+'"]');
 if(!b)return;
 if(b.matches('[aria-pressed=true]')){
   b.classList.add('justPicked');
   if(!quiet())b.animate([{transform:'scale(.96)'},{transform:'translateY(-7px) scale(1.035)'},{transform:'translateY(-3px)'}],240);
 }
 if(b.matches(':focus-visible') || keyboardMode)b.focus({preventScroll:true});
}
let keyboardMode=false;
document.addEventListener('keydown',()=>keyboardMode=true);
document.addEventListener('pointerdown',()=>keyboardMode=false);

let tipTimer:number;
function hideTip(){
 clearTimeout(tipTimer);
 $('cardTip')?.remove();
}
function inspectCard(el:HTMLElement){
 if(training())return;
 hideTip();
 tipTimer=window.setTimeout(()=>{
   if(!el.isConnected||(!el.matches(':hover')&&!el.matches(':focus-visible')))return;
   const [mode,id]=el.dataset.k.split(':');
   const p=mode==='foe'?enemy.find(b=>b.id===+id):byId(+id);
   if(!p)return;
   const tip=document.createElement('div');
   tip.id='cardTip';
   tip.innerHTML=`<strong>${nameOf(p)}</strong> · ${gene(p.gene)}
     <p>${icon('bag')} Вес ${p.w}　${icon('blade')} Сила ${p.power}</p>
     ${mode==='foe'?'':`<p class="faultInfo">${faultDetails(p)}</p>`}
     <p>В бою за каждого соперника</p>
     <div>${gene((p.gene+1)%4)} +5% силы　${gene((p.gene+3)%4)} −5% силы</div>
     ${mode==='foe'?'<small>Клик — отметить прогноз</small>':'<p>Скрытый ген · '+gene(p.hidden)+'</p><small>HP '+p.hp+' · атака '+p.atk+' · метаболизм '+p.k+'</small><p>Осталось скрещиваний · '+p.uses+'</p>'}
     ${el.classList.contains('dim')?'<p>Не помещается в остаток снабжения</p>':''}`;
   (el.closest('dialog')||document.body).append(tip);
   const r=el.getBoundingClientRect();
   tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,r.x+(r.width-tip.offsetWidth)/2))+'px';
   const top=r.y>tip.offsetHeight+12?r.y-tip.offsetHeight-9:r.bottom+9;
   tip.style.top=Math.max(6,Math.min(innerHeight-tip.offsetHeight-6,top))+'px';
 },420);
}
document.addEventListener('pointerover',e=>{
 const card=(e.target as Element).closest<HTMLElement>('.card');
 if(card&&!card.contains(e.relatedTarget as Node))inspectCard(card);
});
document.addEventListener('pointerout',e=>{
 const card=(e.target as Element).closest('.card');
 if(card&&!card.contains(e.relatedTarget as Node))hideTip();
});
document.addEventListener('focusin',e=>{
 const el=(e.target as Element).closest<HTMLElement>('.card');
 if(el&&keyboardMode)inspectCard(el);
});
document.addEventListener('focusout',hideTip);
document.addEventListener('scroll',hideTip,true);
window.addEventListener('resize',hideTip);

// Вступление перекрывает уже подготовленный экран отряда.
// Пока оно идёт, карточки и меню не принимают клики и нажатия клавиш.
function openPrologue(){
 const scene=document.createElement('section');
 scene.className='opening';
 scene.setAttribute('aria-label','Вступление');
 scene.innerHTML=`<div class="openingView"></div>
 <div class="openingCaption"><div>Первый из трёх перевалов</div><h1>Янтарный перевал</h1>
 <p>Дружина перекрыла мост. Проведи стаю через ущелье.</p></div>
 `;
 showCinema(scene,quiet()?1800:4200);
}
function openEpilogue(){
 const scene=document.createElement('section');
 scene.className='opening epilogue';
 scene.setAttribute('aria-label','Финал забега');
 scene.innerHTML=`<div class="haven"></div>
 <div class="towerZoom" aria-hidden="true">
   <div class="bellTower"></div><div class="gateLeft"></div><div class="gateRight"></div>
 </div>
 <div class="dawnGlow"></div>
 <div class="openingCaption"><div>Все три перевала пройдены</div><h1>Последний звон</h1>
 <p>Три перевала позади. Стая наконец обрела новый дом.</p></div>`;
 showCinema(scene,6200,playLastBell());
}
function showCinema(scene:HTMLElement,duration:number,onFinish?:()=>void){
 scene.insertAdjacentHTML('beforeend',`<button type="button" class="openingSkip">Пропустить ${icon('arrow')}</button>`);
 const skip=scene.querySelector('button');
 const finish=()=>{
   clearTimeout(timer);
   onFinish?.();
   document.removeEventListener('keydown',onKey,true);
   scene.remove();
   $('game').inert=$('head').inert=false;
   document.body.classList.remove('inOpening');
 };
 function onKey(e:KeyboardEvent){
   if(['Escape',' ','Enter'].includes(e.key)&&!e.repeat){
     e.preventDefault();e.stopPropagation();finish();
   }
 }
 const timer=window.setTimeout(finish,duration);
 skip.addEventListener('click',finish);
 document.addEventListener('keydown',onKey,true);
 document.body.classList.add('inOpening');
 $('game').inert=$('head').inert=true;
 document.body.append(scene);
 skip.focus({preventScroll:true});
}
