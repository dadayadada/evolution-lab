const clamp01=(n:number)=>Math.min(1,Math.max(0,n));
const curve=(n:number)=>{n=clamp01(n);return n*n*(3-2*n)};
const blend=(a:number,b:number,t:number)=>a+(b-a)*t;
function battlefield(us:Beast[],them:Beast[]){
 const done=db.phase==='end',result=clash(us,them);
 const scout=db.phase==='scout'||db.phase==='pause';
 const title=done?(result.win?'Перевал удержан':'Оборона прорвана'):db.phase==='pause'?'Судьба моста':db.phase==='reform'?'Враг меняет строй':'Бой на перевале';
 return `<div class="theatre"><div class="battleTop"><div><label>Твой отряд · вес ${mass(us)}/10</label>
 <strong id="sum0">${done?fmt(result.ours):scout?strength(us):0}</strong></div>
 <div><label>Янтарный перевал · ${done?'Итог':scout?'Разведка':'Сила с учётом стихий'}</label><h1>${title}</h1></div>
 <div><label>Враг · вес ${mass(them)}/${db.limit}</label><strong id="sum1">${done?fmt(result.theirs):scout?strength(them):0}</strong></div></div>
 <div class="arena battlefield ${db.phase}"><div id="ground" aria-hidden="true"></div>
 ${[us,them].map((group,side)=>group.map((p,j)=>`<div class="callSign side${side}" id="actor${side}-${j}">
 ${portrait(p)}<div><b>${nameOf(p)}</b><small>${gene(p.gene,true)} ${p.power}${done?' → '+fmt(p.power*(100+bonus(p,side?us:them))):' силы'}</small></div></div>`).join('')).join('')}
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
 const frozen=done||waiting||quiet(),won=clash(groups[0],groups[1]).win;
 const fighters=groups.flatMap((group,side)=>group.map((p,j)=>({
    side,p,j,s:side?-1:1,tag:$('actor'+side+'-'+j),

    order:2*j+side
 })));
 const blows=fighters.slice().sort((a,b)=>a.order-b.order);
 const first=breaking?2.45:1.88;
 const interval=scouting ? 0.66:.96;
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
   const rows=Math.max(...groups.map(g=>g.length));
   const size=Math.min(116,(height-102)/rows-16,width*.115);
   field.parentElement.style.setProperty('--diameter',size+'px');
   return fighters.map(f=>{
     const count=groups[f.side].length;
     const offset=f.j-(count-1)/2;
     const x=width*(.5-f.s*(.19+offset*.055));
     const y=height*.5+26+offset*Math.min(size+30,(height-102)/count);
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
     const travel=lunge*(1-size*.82/Math.hypot(dx,dy));
     const px=x+dx*travel-f.s*(wind*16+recoil*22);
     const py=y+dy*travel-Math.sin(lunge*Math.PI)*34;
     const loss=(f.side===0?!won:won)?(done?1:scouting||frozen?0:leave):0;
     f.tag.style.transform='translate3d('+px+'px,'+py+'px,0) translate(-50%,-50%) rotate('+(f.s*(lunge*9-wind*8-recoil*12-loss*15))+'deg) scale('+(1+lunge*.12-recoil*.08-loss*.18)+')';
     f.tag.style.zIndex=lunge>0?'2':'1';
     f.tag.style.opacity=String(1-loss*.54);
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
     if(breaking&&!next)caption.textContent='Диверсия · новый лимит врага 9';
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
 draw(0);if(!waiting&&!done)sceneFrame=requestAnimationFrame(frame);
}
