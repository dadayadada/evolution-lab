let locks:TraitLock[]=[];
const lockCount=()=>db.crystal&&!db.births.length?2:1;
const traitName={hp:'Здоровье',atk:'Атака',k:'Метаболизм'};
function eggSigil(){
 return `<svg class="egg" viewBox="0 0 108 112" fill="none" aria-hidden="true">
 <defs><radialGradient id="opal" cx=".34" cy=".24" r=".75"><stop stop-color="#f8e4ad"/><stop offset=".32" stop-color="#6ec5bd"/><stop offset=".78" stop-color="#225165"/><stop offset="1" stop-color="#122039"/></radialGradient></defs>
 <g stroke="#efcf91"><ellipse cx="54" cy="95" rx="45" ry="9"/><ellipse cx="54" cy="95" rx="37" ry="5"/>
 <path fill="url(#opal)" stroke-width="2" d="M54 10C37 10 21 46 21 65a33 33 0 0 0 66 0C87 46 71 10 54 10Z"/>
 <path d="M25 46Q54 68 83 46M28 38Q54 58 80 38M21 65Q54 90 87 65M21 71Q54 98 87 71M54 23V8M37 18l-8-8M71 18l8-8"/>
 <path fill="#173041" d="m54 40 12 20-12 21-12-21Z"/><path fill="#ffde90" d="m54 49 5 11-5 10-5-10Z"/></g></svg>`;
}
function lab(hatched=false){
 const [a,b]=pair.map(byId),can=remaining()>0;
 const priorScroll=modal.open?(modal.querySelector('.brood')?.scrollTop||0):0;
 const source=(p:Beast,i:number)=>`<div class="source" data-parent="${i}"><label>${zoneId()===2?(i?'Б · Стихия этого боя':'А · После затмения'):(i?'Б · Скрытый ген':'А · Активная стихия')}</label>${p?`<div class="elder" draggable="${!training()}" data-return-id="${p.id}" ${training()?'':'title="Перетащи в верхний ряд, чтобы вернуть в стаю"'}><div class="orb" style="--shine:${colors[p.gene]}">${portrait(p)}</div><div><h3>${nameOf(p)}</h3><small>Поколение ${p.gen+1} · КПД ${efficiency(p).toFixed(1)}</small>${p.fault?`<small class="mutationTag">${faultLabel(p)}</small>`:''}</div></div>
 ${btn('gene:'+i+':0',gene(p.baseGene??p.gene),!alleles[i]?'on':'')}${btn('gene:'+i+':1','◇ '+gene(p.hidden),alleles[i]?'on':'')}
 <div class="traitList">${traits.map((t,j)=>btn('lock:'+i+':'+j,traitName[t]+' <b>'+p[t]+'</b>',locks.some(l=>l.trait===t&&l.side===i)?'on':'')).join('')}</div>`:`<div class="hollow">${icon('plus')}</div><p>${i?'Второй родитель':'Первый родитель'}</p>`}</div>`;
 const preview=()=>{
   if(!a||!b)return eggSigil()+'<h3>Драконье яйцо</h3><small>Нажми на карточку или перетащи её на место А или Б</small>';
   const randomTraits=traits.length-locks.length;
   const kids=Array.from({length:1<<randomTraits},(_,m)=>{
     let bit=0;
     return localize(childOf(a,b,db.pool.length+1,alleles,locks,()=>bit<randomTraits?((m>>bit++)&1):1),zoneId());
   });
   // В прогнозе перечисляем все независимые варианты без мутации.
   const range=(f:(p:Beast)=>number)=>{
     const values=kids.map(f),lo=Math.min(...values),hi=Math.max(...values);
     return lo===hi?String(lo):lo+'–'+hi;
   };
   const kid=kids[0];
   return `<h3>${nameOf(kid)} · ${gene(kid.gene)} ${zoneId()===2?' · после '+gene(kid.baseGene,true):'◇ '+gene(kid.hidden,true)}</h3>
   <div class="previewPair"><div class="orb" style="--shine:${colors[kid.gene]}">${portrait(kid)}</div><div><b>Вес ${range(p=>p.w)}</b><br>Сила ${range(p=>p.power)}<br>КПД ${range(p=>Number(efficiency(p).toFixed(1)))}<br><small>До штрафа за мутацию</small></div></div>
   <small>Голова от А, рога от Б. Крылья от того, кто передаст метаболизм.</small>`;
 };
 const last=byId(db.births.at(-1));
 const instruction=zoneId()===2&&(!a||!b)?'Сначала выбери А для будущих боёв, затем Б для боя при затмении.':!a?'1 · Выбери родителя А. Он передаст голову и активную стихию.':
   !b?'2 · Выбери родителя Б. Он передаст рога и скрытый ген.':
   '3 · Выбери стихии и закрепи '+(lockCount()===2?'две характеристики':'одну характеристику')+'. Для остальных игра выбирает родителя независимо с шансом 50%.';
 pop(`<div class="sanctum"><label>Селекция · осталось ${remaining()} из ${slots()} ${lockCount()===2?'　◆ Кристалл активен':''}</label><h2>Ковен</h2>${zoneId()?'<p class="zoneTip">'+locationsData[zoneId()].rule+' Прогноз учитывает условие.</p>':''}
 ${last&&!a&&!b?`<div class="log newborn ${hatched?'hatched':''}" style="--shine:${colors[last.gene]}"><div class="inherit">${portrait(byId(last.parents[0]))} + ${portrait(byId(last.parents[1]))} ${icon('arrow')} <div class="orb">${portrait(last)}</div></div><div><label>Новый дракон · поколение ${last.gen+1}</label><h3>${last.parents.map(id=>nameOf(byId(id))).join(' × ')} → ${nameOf(last)}　${gene(last.gene)} ${zoneId()===2?' · после '+gene(last.baseGene,true):'◇ '+gene(last.hidden,true)}</h3>
 <p>Вес ${last.w} · сила ${last.power} · КПД ${efficiency(last).toFixed(1)}</p><p>${faultDetails(last)}</p>${ancestry(last)}</div>${btn('close','К отряду','teal')}</div>`:''}
 ${can?`<p>${instruction} Каждый дракон даёт до двух потомков.</p>
 <div class="brood"><div class="cards own" style="--n:${Math.min(7,db.pool.length)}">${db.pool.map(p=>card(p,'breed')).join('')}</div></div>
 <div class="sources">${source(a,0)}<div class="source result"><label>Потомок · прогноз</label>${preview()}</div>${source(b,1)}</div>
 <div class="risk">${a&&b?`<b>${related(a,b)?'Близкое родство':'Нет близкого родства'} · риск мутации ${Math.round(100*risk(a,b))}%</b>　${[...new Set([a.fault,b.fault].filter(Boolean))].map(i=>i===1?'Тяжёлые кости (+2 веса)':'Слабость (−20% силы)').join(' или ')||'Тяжёлые кости (+2 веса) или Слабость (−20% силы)'}. `:'Ген со знаком ◇ скрыт у родителя. У потомка он может стать активным.'}</div>
 <div class="buttons">${btn('swap','Поменять А и Б','',!a||!b)}${a&&b?'<span>Закреплено '+locks.length+' / '+lockCount()+'</span>':''}${btn('birth','Вывести потомка','primary',!a||!b||locks.length!==lockCount())}</div>`:'<p>Попытки на этот бой закончились. После победы они восстановятся.</p>'}
 <details><summary>Признаки, мутации и родство</summary>${geneRules()}</details>
 ${btn('close','К отряду →','wide')}</div>`);
 const brood=modal.querySelector('.brood');
 if(brood){
   brood.scrollTop=priorScroll;
   brood.querySelectorAll<HTMLButtonElement>('.breed:enabled').forEach(card=>card.draggable=true);
 }
}
function geneRules(){
 return `<p>Сила = HP + 2 × атака. Вес = сила / (10 × метаболизм k), округлённый до целого, минимум 1. КПД на карте равен силе, делённой на итоговый вес.</p>
 <p>Родитель А передаёт форму головы и активную стихию, Б — рога и скрытую стихию. Узор показывает скрытый ген. Его можно активировать в следующем поколении. Форма крыльев наследуется вместе с k.</p>
 <p>Риск мутации 10%. У родителей с общим предком в первом поколении и у пары родитель–потомок риск 60%. Каждая мутация родителей прибавляет 25 процентных пунктов (предел 80%). При срабатывании передаётся один из их дефектов. Если оба здоровы, выпадет один из двух с равной вероятностью.</p>
 <p>Тяжёлые кости дают +2 к весу. Слабость снижает силу на 20% с округлением, вес сохраняется. На повторную попытку после поражения возвращаются драконы, с которыми ты начал этот этап.</p>`;
}
function toggleLock(side:number,trait:Trait){
 const prior=locks.find(l=>l.trait===trait);
 locks=locks.filter(l=>l!==prior);
 if(prior?.side!==side){
   if(locks.length===lockCount())locks.shift();
   locks.push({side,trait});
 }
 lab();
}
function birth(){
 if(!pair[0]||!pair[1]||remaining()<=0||locks.length!==lockCount())return;
 const [a,b]=pair.map(byId);
 // Повторяемый пример обучения, все значения получаются обычным наследованием.
 const kid=childOf(a,b,db.pool.length+1,alleles,locks,training()?()=>.2:Math.random);
 localize(kid,zoneId());a.uses--;b.uses--;db.pool.push(kid);db.births.push(kid.id);
 chime(1);clearPair();render();lab(true);
}

// Нулевой id означает свободное место. Это позволяет сначала заполнить Б.
function chooseParent(id:number,slot?:number){
 if(!byId(id)?.uses||remaining()<=0)return;
 const from=pair.indexOf(id);
 if(slot===undefined&&from>=0){
   pair[from]=0;
   alleles[from]=false;
 }else{
   const to=slot??(pair[0]?1:0);
   if(from===to)return;
   const inherited=from>=0&&alleles[from];
   if(from>=0){
     pair[from]=pair[to]||0;
     alleles[from]=alleles[to];
   }
   pair[to]=id;
   alleles[to]=inherited;
 }
 locks=[];
 lab();
 selectFeedback('breed:'+id);
}

let draggedParent:HTMLElement|null=null;
function finishParentDrag(){
 draggedParent?.classList.remove('moving');
 draggedParent=null;
 modal.classList.remove('draggingParent');
 modal.querySelectorAll('.canDrop,.returnTarget').forEach(el=>el.classList.remove('canDrop','dropHere','returnTarget'));
}
document.addEventListener('dragstart',e=>{
 const card=(e.target as Element).closest<HTMLElement>('.sanctum :is(.breed,.elder)[draggable="true"]');
 if(!card)return;
 if(training()&&card!==spotTarget){e.preventDefault();return}
 hideTip();
 draggedParent=card;
 e.dataTransfer.effectAllowed='move';
 const returning=card.dataset.returnId;
 e.dataTransfer.setData('text/plain',returning||card.dataset.k);
 modal.classList.add('draggingParent');
 card.classList.add('moving');
 if(returning){
   modal.querySelector('.brood')?.classList.add('canDrop');
   modal.querySelector(`[data-k="breed:${returning}"]`)?.classList.add('returnTarget');
   return;
 }
 modal.querySelectorAll<HTMLElement>('[data-parent]').forEach(el=>{
   if(!training()||Number(el.dataset.parent)===(pair[0]?1:0))el.classList.add('canDrop');
 });
});
document.addEventListener('dragover',e=>{
 if(!draggedParent)return;
 const slot=(e.target as Element).closest('.canDrop');
 modal.querySelectorAll('.canDrop').forEach(el=>el.classList.toggle('dropHere',el===slot));
 if(slot){e.preventDefault();e.dataTransfer.dropEffect='move'}
});
document.addEventListener('drop',e=>{
 if(!draggedParent)return;
 e.preventDefault();
 const slot=(e.target as Element).closest<HTMLElement>('.canDrop');
 const card=draggedParent;
 finishParentDrag();
 if(!slot||!card.isConnected||!modal.open)return;
 if(card.dataset.returnId){
   const id=Number(card.dataset.returnId);
   if(!slot.matches('.brood')||!pair.includes(id))return;
   chooseParent(id);
   const target=modal.querySelector<HTMLElement>(`[data-k="breed:${id}"]`);
   target?.scrollIntoView({block:'nearest'});
   if(!quiet())target?.animate([{boxShadow:'inset 0 0 0 3px #ffe4a0,0 0 14px #fbc66f'}, {boxShadow:'none'}],520);
   return;
 }
 if(training())card.click();
 else chooseParent(Number(card.dataset.k.split(':')[1]),Number(slot.dataset.parent));
});
document.addEventListener('dragend',finishParentDrag);
