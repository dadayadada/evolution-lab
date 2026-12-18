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
     <p>Преимущество против · ${gene((p.gene+1)%4)}</p>
     <p>Уязвимость · ${gene((p.gene+3)%4)}</p>
     ${mode==='foe'?'<small>Клик — отметить прогноз</small>':'<p>Скрытый ген · '+gene(p.hidden)+'</p><small>HP '+p.hp+' · атака '+p.atk+' · метаболизм '+p.k+'</small>'}
     ${el.classList.contains('dim')?'<p>Не помещается в остаток снабжения</p>':''}`;
   (el.closest('dialog')||document.body).append(tip);
   const r=el.getBoundingClientRect();
   tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,r.x+(r.width-tip.offsetWidth)/2))+'px';
   tip.style.top=(r.y>tip.offsetHeight+12?r.y-tip.offsetHeight-9:r.bottom+9)+'px';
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
