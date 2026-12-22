const clamp01=(n:number)=>Math.min(1,Math.max(0,n));
const curve=(n:number)=>{n=clamp01(n);return n*n*(3-2*n)};
const blend=(a:number,b:number,t:number)=>a+(b-a)*t;
function battlefield(us:Beast[],them:Beast[]){
 const done=db.phase==='end',result=clash(us,them);
 const scout=db.phase==='scout'||db.phase==='pause';
 const title=done?(result.win?(training()?'Перевал удержан':'Победа'):'Оборона прорвана'):db.phase==='pause'?'Судьба моста':db.phase==='reform'?'Враг меняет строй':db.level===2?'Охота на драконов':'Битва за перевал';
 return `<div class="theatre"><div class="battleTop"><div><label>Твой отряд · вес ${mass(us)}/${LIMIT}</label>
 <strong id="sum0">${done?fmt(result.ours):scout?strength(us):0}</strong></div>
 <div><label>${stageName()} · ${done?'Итог':scout?'Разведка':'Сила с учётом стихий'}</label><h1>${title}</h1></div>
 <div><label>${factions[zoneId()].name} · вес ${mass(them)}/${db.limit}</label><strong id="sum1">${done?fmt(result.theirs):scout?strength(them):0}</strong></div></div>
 <div class="arena battlefield ${db.phase} ${Math.max(us.length,them.length)>6?'legion':''}"><div id="ground" aria-hidden="true"></div>
 ${[us,them].map((group,side)=>group.map((p,j)=>`<div class="callSign side${side} ${group.length>=4?'tight':''}" id="actor${side}-${j}">
 ${portrait(p)}<div><b>${nameOf(p)}</b><small>${gene(p.gene,true)} ${p.power}${done?' → '+fmt(p.power*(100+bonus(p,side?us:them))):group.length>=4?'':' силы'}</small></div></div>`).join('')).join('')}
 </div></div>`;
}
let arenaObserver:ResizeObserver;
function playScene(entranceMs=0){
 const field=$('ground');
 const sparks=document.createElement('div');
 sparks.className='strike';
 field.append(sparks);
 const groups=[team(),bellman(enemy,db.limit).team];
 const scouting=db.phase==='scout',breaking=db.phase==='reform',done=db.phase==='end',waiting=db.phase==='pause';
 const frozen=done||waiting||quiet()||db.quick,won=clash(groups[0],groups[1]).win;
 const fighters=groups.flatMap((group,side)=>group.map((p,j)=>({
    side,p,j,s:side?-1:1,tag:$('actor'+side+'-'+j),

    order:2*j+side
 })));
 const blows=fighters.slice().sort((a,b)=>a.order-b.order);
 const first=breaking?2.45:1.88;
 // Сохраняем видимый момент удара, сокращаем паузу в больших отрядах.
 const interval=Math.max(.56,(scouting ? .66:.96)*Math.min(1,8/blows.length));
 const last=first+(blows.length-1)*interval;
 const duration=last+(scouting?1.18:1.76);
 const events=blows.map((a,i)=>({
    a,b:fighters.filter(b=>b.side!==a.side)[a.j%groups[1-a.side].length],
    at:first+i*interval,
    points:a.p.power*(100+bonus(a.p,groups[1-a.side]))
 }));
 const caption=$('caption'),clock=$('clock');
 let elapsed=0,previous=performance.now(),next=0;
 const sums=[0,0];
 stopped=false;
 // Портреты двигаются только через transform. Размеры поля читаем при изменении окна.
 function layout(){
   const width=field.clientWidth,height=field.clientHeight;
   // На каждой стороне от одного до трёх рядов. Неполные ряды центрируем.
   const band=width*.43, top=76, available=height-top-14;
   return fighters.map(f=>{
     const count=groups[f.side].length;
     const rows=count===1?1:count<=6?2:3;
     const cols=Math.ceil(count/rows);
     const row=Math.floor(f.j/cols);
     const inRow=Math.min(cols,count-row*cols);
     const column=f.j%cols-(inRow-1)/2;
     const pitch=Math.min(band/cols,Math.max(145,band*.33));
     const compact=count>=4;
     const diameter=Math.min(116,(available/rows)-(compact?42:25),pitch-15,width*.115);
     const size=Math.max(42,diameter);
     f.tag.style.setProperty('--diameter',size+'px');
     f.tag.style.setProperty('--name-width',Math.floor(pitch-5)+'px');
     const x=width*(.5-f.s*(count<=2 ? .19:.246))-f.s*column*pitch;
     const y=top+available/2-(compact?14:7)+(row-(rows-1)/2)*Math.min(available/rows,size+(compact?55:33));
     return {f,x,y,size,own:events.find(e=>e.a===f),incoming:events.filter(e=>e.b===f)};
   });
 }
 let poses=layout();
 function draw(t:number){
   const leave=curve((t-last-.21)/.85);
   let flash=false;
   for(const {f,x,y,size,own,incoming} of poses){
     const dt=t-own.at;
     const target=poses.find(v=>v.f===own.b);
     const lunge=frozen?0:curve((dt+.32)/.32)*(1-curve(dt/.31));
     const wind=frozen?0:curve((dt+.49)/.17)*(1-curve((dt+.32)/.16));
     let recoil=0;
     if(!frozen)for(const e of incoming){
       const age=t-e.at;
       if(age<0||age>.32)continue;
       recoil=Math.sin(Math.PI*curve(age/.32));
       flash=true;
       sparks.style.color=colors[e.a.p.gene];
       sparks.style.opacity=String(1-age/.32);
       sparks.style.transform='translate('+x+'px,'+y+'px) rotate('+(-f.s*42)+'deg) scale('+(.5+age*3)+')';
     }
     const dx=target.x-x,dy=target.y-y;
     const travel=lunge*(1-(size+target.size)*.41/Math.hypot(dx,dy));
     const px=x+dx*travel-f.s*(wind*16+recoil*22);
     const py=y+dy*travel-Math.sin(lunge*Math.PI)*34;
     const loss=(f.side===0?!won:won)?(done?1:scouting||frozen?0:leave):0;
     f.tag.style.transform='translate3d('+px+'px,'+py+'px,0) translate(-50%,-50%) rotate('+(f.s*(lunge*9-wind*8-recoil*12-loss*15))+'deg) scale('+(1+lunge*.12-recoil*.08-loss*.18)+')';
     f.tag.style.zIndex=lunge>0?'2':'1';
     f.tag.style.opacity=String(1-loss*.30);
   }
   if(!flash)sparks.style.opacity='0';
 }
 arenaObserver?.disconnect();
 const observer=arenaObserver=new ResizeObserver(()=>{
   if(!field.isConnected)return;
   poses=layout();draw(elapsed);
 });
 observer.observe(field);
 function frame(ms:number){
   if(!field.isConnected){observer.disconnect();return;}
   const delta=Math.max(0,Math.min(110,ms-previous));previous=ms;
   if(!waiting&&!done&&!stopped&&!modal.open&&!document.hidden){
     if(entranceMs>0){
       entranceMs-=delta;
       sceneFrame=requestAnimationFrame(frame);
       return;
     }
     elapsed+=delta*.001*rate;
     clock.style.width=clamp01(elapsed/duration)*100+'%';
     if(breaking&&!next)caption.textContent='Диверсия · новый лимит врага '+brokenLimit();
     while(next<events.length&&elapsed>=events[next].at){
       const e=events[next++],side=e.a.side;
       sums[side]+=e.points;
       if(!scouting)$('sum'+side).textContent=fmt(sums[side]);
       caption.textContent=(side?'Враг':'Союзник')+' · '+nameOf(e.a.p)+' атакует · '+(scouting?elements[e.a.p.gene]:'+'+fmt(e.points)+' к силе отряда');
     }
     if(elapsed>=duration){observer.disconnect();return advance();}
     if(!quiet())draw(elapsed);
   }
   sceneFrame=requestAnimationFrame(frame);
 }
 draw(0);if(!waiting&&!done&&!db.quick)sceneFrame=requestAnimationFrame(frame);
}

// Быстрый бой. Суммы начисляются одновременно, пауза и пропуск доступны.
function rush(){
 const field=$('ground').parentElement,scout=db.phase==='scout';
 const duration=scout?1050:1550,clock=$('clock');
 let elapsed=0,prev=performance.now(),impact=false;
 field.classList.add('rush');
 $('caption').textContent=scout?'Разведка · противник собрал отряд':db.phase==='reform'?'Мост разрушен · новый состав':'Стаи идут в атаку';
 const result=clash(team(),bellman(enemy,db.limit).team);
 function tick(now:number){
   if(!field.isConnected)return;
   if(!modal.open&&!stopped&&!document.hidden)elapsed+=Math.min(now-prev,100)*rate;
   prev=now;
   const t=Math.min(1,elapsed/duration);
   clock.style.width=t*100+'%';
   if(!quiet())field.style.setProperty('--shift',String(scout?-(1-curve(t*3))*60:Math.sin(Math.PI*curve(t*1.35))*field.clientWidth*.17)+'px');
   if(t>.36&&!impact&&!scout){
     impact=true;field.classList.add('collision');chime(1);
     $('caption').textContent='Столкновение · сила с учётом стихий';
   }
   if(!scout){
     const x=curve((t-.28)*2);
     $('sum0').textContent=fmt(Math.round(result.ours*x));$('sum1').textContent=fmt(Math.round(result.theirs*x));
   }
   if(t>=1)return advance();
   sceneFrame=requestAnimationFrame(tick);
 }
 sceneFrame=requestAnimationFrame(tick);
}
