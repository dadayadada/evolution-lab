// Снимок решения после добавления каждой карты в резерв.
// Используем ту же таблицу и те же правила равенства, что в самом бою.
function formationSteps(pool:Beast[],limit:number){
 const {grid,layers,cap}=bellman(pool,limit);
 const unpack=(cell:Cell)=>cell.ids.map(j=>pool[j]);
 return pool.map((candidate,j)=>{
   const remaining=limit-candidate.w;
   const prior=grid[j][limit],best=grid[j+1][limit];
   const rest=remaining>=0?layers[j][cap-1][remaining]:null;
   return {candidate,remaining,prior:unpack(prior),rest:rest?unpack(rest):[],
     withValue:rest?candidate.power+rest.value:null,withoutValue:prior.value,
     row:grid[j+1],best:unpack(best),take:best.take};
 });
}
const formationNames=(t:Beast[])=>t.map(nameOf).join(' + ')||'Пустой отряд';
function tokens(t:Beast[]){
 return t.map(p=>`<span class="seal" data-id="${p.id}" title="${nameOf(p)} · вес ${p.w} · сила ${p.power}">${portrait(p)}</span>`).join('');
}
function flyPortrait(p:Beast,from:DOMRect,to:DOMRect,host:HTMLElement,delay=0,ms=520){
 if(quiet()||!from.width||!to.width)return;
 const token=document.createElement('span');
 token.className='seal flight';
 token.innerHTML=portrait(p);
 token.setAttribute('aria-hidden','true');
 const x=to.left+to.width/2-from.left-from.width/2;
 const y=to.top+to.height/2-from.top-from.height/2;
 Object.assign(token.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.width+'px'});
 host.append(token);
 const a=token.animate([
   {transform:'translateY(0) scale(1)',opacity:.95},
   {offset:.44,transform:`translate(${x*.42}px,${y*.42-35}px) scale(1.18) rotate(-7deg)`,opacity:1},
   {transform:`translate(${x}px,${y}px) scale(${to.width/from.width})`,opacity:1}
 ],{duration:ms,delay,easing:'cubic-bezier(.27,.1,.23,1)',fill:'both'});
 a.onfinish=()=>token.remove();
 return a;
}
function predictFlight(id:number,source:DOMRect){
 const dest=document.querySelector<HTMLElement>('.forecastTokens [data-id="'+id+'"]');
 const p=enemy.find(p=>p.id===id);
 if(!dest||!p||quiet())return;
 const origin=new DOMRect(source.x+source.width/2-29,source.y+source.height/2-29,58,58);
 flyPortrait(p,origin,dest.getBoundingClientRect(),$('game'),0,380);
 dest.animate([{opacity:0},{opacity:1}],{duration:120,delay:345,fill:'backwards'});
}
function formationScreen(){
 const bridge=db.limit===brokenLimit(),forecast=bridge?bellman(enemy,LIMIT).team:guess();
 return `<section class="muster" id="muster">
 <div class="musterHead"><div><label>${bridge?'Диверсия · снабжение '+LIMIT+' → '+db.limit:'Разведка · лимит веса '+LIMIT}</label><h1>${bridge?'Враг меняет строй':'Сбор вражеского отряда'}</h1></div>
 <div class="prediction"><span>${tokens(forecast)}</span><div><label>${bridge?'До диверсии':'Твой прогноз'}</label>
 <b>${forecast.length?formationNames(forecast)+' · '+strength(forecast):'Без прогноза'}</b></div></div></div>
 <div class="bench ${enemy.length>7?'longBench':''}" style="--bench-count:${Math.ceil(enemy.length/2)}">${enemy.map((p,j)=>`<div id="bench${j}" class="reserveToken"><span class="seal">${portrait(p)}</span><strong>${nameOf(p)}</strong>${stats(p)}</div>`).join('')}</div>
 <div class="staging">
 <div class="compare" aria-live="polite" id="comparison"></div>
 <div class="linebox"><label id="lineLabel">Лучший состав сейчас</label>
 <div id="ranks"></div><div id="totals"></div></div></div>
 <div class="controlStrip">${btn('prevDraft','← Назад')}${btn('stop','Ⅱ Пауза')}${btn('nextDraft','Шаг →')}${btn('rate','×'+rate)}
 ${btn('deploy','На арену '+icon('arrow'),'primary')}</div>
 <div class="track"><div id="draftTime"></div></div></section>`;
}
let controlDraft:(action:string)=>void;
function startFormation(){
 const host=$('muster'),limit=db.limit;
 const rows=formationSteps(enemy,limit);
 const prev=host.querySelector<HTMLButtonElement>('[data-k="prevDraft"]');
 const next=host.querySelector<HTMLButtonElement>('[data-k="nextDraft"]');
 const stop=host.querySelector<HTMLButtonElement>('[data-k="stop"]');
 const speedButton=host.querySelector<HTMLButtonElement>('[data-k="rate"]');
 let index=0,elapsed=0,settled=false,previous=performance.now(),paused=false;
 let running:Animation[]=[];
 let manualStep=false;
 const pace=Math.min(1,8/rows.length);
 const duration=(quiet()?3300:2650)*pace,decision=quiet()?0:850*pace;
 const animate=(a:Animation|undefined)=>{if(a){a.playbackRate=rate;running.push(a)}};
 const final=rows[rows.length-1].best;
 function drawTeam(t:Beast[],moving=false){
   const line=$('ranks');
   line.classList.toggle('ranksMany',t.length>=4);
   line.style.setProperty('--columns',String(t.length>5?Math.ceil(t.length/2):t.length));
   const old=new Map<number,DOMRect>();
   line.querySelectorAll<HTMLElement>('.rank').forEach(el=>old.set(Number(el.dataset.id),el.querySelector('.seal').getBoundingClientRect()));
   line.innerHTML=t.map(p=>`<div class="rank" data-id="${p.id}">${tokens([p])}<b>${nameOf(p)}</b>${gene(p.gene)}</div>`).join('')||'<span class="vacant">Пока никто не выбран</span>';
   $('totals').innerHTML=`<span>${icon('bag')} Вес <b>${mass(t)} / ${limit}</b></span><span>${icon('blade')} Сила <b>${strength(t)}</b></span>`;
   if(!moving||quiet())return;
   const seat=(p:Beast)=>$('bench'+enemy.indexOf(p)).querySelector('.seal').getBoundingClientRect();
   for(const [id,r] of old){
     const p=enemy.find(q=>q.id===id);
     if(!t.includes(p))animate(flyPortrait(p,r,seat(p),host,0,350));
   }
   t.forEach((p,j)=>{
      const el=line.children[j] as HTMLElement;
      const to=el.querySelector('.seal').getBoundingClientRect();
      const from=old.get(p.id)||seat(p);
      if(old.has(p.id)&&Math.hypot(to.x-from.x,to.y-from.y)<2)return;
      const delay=j*85*Math.min(1,4/t.length);
      animate(flyPortrait(p,from,to,host,delay));
      animate(el.animate([{opacity:0,transform:'scale(.82)'},{opacity:1,transform:'scale(1.08)'},{opacity:1,transform:'none'}],{duration:270,delay:delay+470,fill:'backwards'}));
   });
 }
 function showStep(){
   running.forEach(a=>a.cancel());running=[];host.querySelectorAll('.flight').forEach(el=>el.remove());
   const summary=index===rows.length;
   const r=rows[Math.min(index,rows.length-1)],p=r.candidate;
   prev.disabled=index===0;next.disabled=summary;
   $('lineLabel').textContent=summary?'На арену выходят':'Лучший состав сейчас';
   enemy.forEach((q,i)=>$('bench'+i).className='reserveToken '+(i===index?'examining':i>index?'pending':(summary?final:r.prior).includes(q)?'enlisted':'passed'));
   if(summary){
     const initial=limit===brokenLimit()?bellman(enemy,LIMIT).team:guess();
     const correct=initial.length===final.length&&final.every(q=>initial.includes(q));
     $('comparison').innerHTML=`<label>Расчёт завершён</label><h2>${limit===brokenLimit()?'Новый состав':!initial.length?'Выбор Беллмана':correct?'Прогноз совпал':'Состав отличается'}</h2>
      <p>${formationNames(final)} дают ${strength(final)} силы при весе ${mass(final)}. ${limit===brokenLimit()?'Сравни стихии врага с прежним составом.':'Теперь вступают в силу преимущества стихий.'}</p>`;
     drawTeam(final);return;
   }
   drawTeam(r.prior);
   const detail=r.withValue===null?'Не помещается':p.power+' + '+strength(r.rest)+' = '+r.withValue;
   $('comparison').innerHTML=`<label>Шаг ${index+1} из ${rows.length} · Метод Беллмана</label><h2>${nameOf(p)} · вес ${p.w}</h2>
    <div class="branch"><div><small>Без этой карты</small><span>${formationNames(r.prior)}</span></div><b>${r.withoutValue}</b></div>
    <div class="branch"><div><small>${r.remaining>=0?'С картой · остаток веса '+r.remaining:'С картой · перевес на '+(-r.remaining)}</small><span>${formationNames([p,...r.rest])}</span></div><b>${detail}</b></div>
    <p id="verdict">Сравниваем два варианта…</p>`;
 }
 function settle(){
   settled=true;
   if(index===rows.length)return;
   const r=rows[index];
   $('comparison').querySelectorAll('.branch')[r.take?1:0].classList.add('winner');
   const tie=r.withValue===r.withoutValue;
   $('verdict').textContent=r.withValue===null?'Пропускаем · превышен лимит веса':
     tie?(r.take?'Берём':'Пропускаем')+' · при равной силе учитываем вес, число карт и порядок в резерве':
     r.take?'Берём в отряд · сила +'+(r.withValue-r.withoutValue):'Пропускаем · прежний состав сильнее на '+(r.withoutValue-r.withValue);
   enemy.forEach((p,i)=>{if(i<=index)$('bench'+i).className='reserveToken '+(r.best.includes(p)?'enlisted':'passed')});
   drawTeam(r.best,true);
 }
 function step(i:number,manual=false){
   index=i;elapsed=manual?decision:0;settled=false;manualStep=manual;
   showStep();if(manual||quiet())settle();
   if(manual){paused=true;stop.textContent='▶ Продолжить'}
   $('draftTime').style.width=((index+elapsed/duration)/(rows.length+1)*100)+'%';
 }
 function deploy(){
   controlDraft=()=>{};
   const positions=final.map(p=>(host.querySelector('.rank[data-id="'+p.id+'"] .seal')||$('bench'+enemy.indexOf(p)).querySelector('.seal')).getBoundingClientRect());
   cancelAnimationFrame(sceneFrame);
   db.deployed=true;save();
   $('game').innerHTML=battle();
   window.scrollTo(0,0);
   playScene(quiet()?0:620);
   if(training())guide();
   if(!quiet())final.forEach((p,j)=>{
     const tag=$('actor1-'+j);
     flyPortrait(p,positions[j],tag.querySelector('.animal').getBoundingClientRect(),$('game'),j*100/Math.max(1,final.length-1),470);
   });
 }
 controlDraft=action=>{
   if(action==='deploy')return deploy();
   if(action==='stop'){manualStep=false;paused=!paused;stop.textContent=paused?'▶ Продолжить':'Ⅱ Пауза'}
   if(action==='rate'){rate=rate===1?2:1;speedButton.textContent='×'+rate}
   if(action==='prevDraft'&&index>0)step(index-1,true);
   if(action==='nextDraft'&&index<rows.length)step(index+1,true);
 };
 function frame(ms:number){
   if(!host.isConnected)return;
   const dt=Math.max(0,Math.min(120,ms-previous));previous=ms;
   const hold=paused||modal.open||document.hidden;
   const freeze=modal.open||document.hidden||(paused&&!manualStep);
   for(const a of host.getAnimations({subtree:true})){
     if(a.playbackRate!==rate)a.updatePlaybackRate(rate);
     if(freeze&&a.playState==='running')a.pause();
     if(!freeze&&a.playState==='paused')a.play();
   }
   if(!hold){
     elapsed+=dt*rate;
     if(!settled&&elapsed>=decision)settle();
     if(elapsed>=duration){
       if(index===rows.length)return deploy();
       step(index+1);
     }
     $('draftTime').style.width=((index+elapsed/duration)/(rows.length+1)*100)+'%';
   }
   sceneFrame=requestAnimationFrame(frame);
 }
 step(0);sceneFrame=requestAnimationFrame(frame);
}
