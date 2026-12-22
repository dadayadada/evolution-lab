// Первый кандидат выбран игроком, остальные рассматриваются с конца резерва.
type Problem={order:number[],w:number,c:number};
type DecisionBook=Record<string,number[]>;
function initialProblem(pool:Beast[],first:number,w:number,count:number):Problem{
 return {order:[first,...pool.map((_,i)=>i).filter(i=>i!==first).reverse()],w,c:Math.min(count,pool.length)};
}
const memoId=(s:Problem)=>[s.order.join('.'),s.w,s.c].join('/');
function descend(s:Problem,take:number,pool:Beast[]){
 return {order:s.order.slice(1),w:s.w-take*pool[s.order[0]].w,c:Math.min(s.c-take,s.order.length-1)};
}
function known(s:Problem,pool:Beast[],book:DecisionBook):number[]|null{
 if(!s.c||s.w<=0)return [];
 const fit=s.order.filter(i=>pool[i].w<=s.w);
 if(fit.length<=s.c&&mass(fit.map(i=>pool[i]))<=s.w)return fit.sort((a,b)=>a-b);
 return book[memoId(s)]??null;
}
function branchResult(s:Problem,take:number,pool:Beast[],book:DecisionBook){
 const child=descend(s,take,pool);
 const rest=known(child,pool,book);
 if(!rest)return null;
 // Равенство решаем по исходному порядку в резерве, независимо от корня.
 const ids=take?[...rest,s.order[0]].sort((a,b)=>a-b):rest;
 const team=ids.map(i=>pool[i]);
 return {ids,weight:mass(team),value:child.w<0?-1:strength(team),take:!!take};
}
function memorize(s:Problem,pool:Beast[],book:DecisionBook){
 const yes=branchResult(s,1,pool,book),no=branchResult(s,0,pool,book);
 if(yes&&no)book[memoId(s)]=(better(yes,no)?yes:no).ids;
}
let trail:Problem[]=[];
function treeStart(w:number,first=0){
 db.treeBook??={};
 db.firstEnemy=first;
 trail=[initialProblem(enemy,first,w,maxCount)];
 treeView();
}
function treeView(){
 const s=trail.at(-1),p=enemy[s.order[0]],book=db.treeBook;
 const memo=known(s,enemy,book)?.map(i=>enemy[i]);
 const branch=(take:number)=>{
   const child=descend(s,take,enemy),result=branchResult(s,take,enemy,book),ok=child.w>=0;
   const t=result?.ids.map(i=>enemy[i]);
   return `<article class="twig ${take?'take':''}">
    <label>${take?'Взять':'Пропустить'} · ${nameOf(p)}</label>
    <h3>${ok?'Остаток веса '+child.w+(db.level===2?' · мест '+child.c:''):'Не хватает веса'}</h3>
    <div>${!ok?'Боец слишком тяжёлый':t?tokens(t)||'Пустой состав':'Кандидатов · '+child.order.length+'　'+(take?p.power+' + ?':'?')}</div>
    ${ok&&t?`<strong>${take?p.power+' + '+(result.value-p.power)+' = ':''}${result.value} силы</strong>`:''}
    ${ok&&!t?btn('deeper:'+take,'Исследовать '+icon('arrow'),'teal'):ok?'<small>Ветка рассчитана</small>':''}</article>`;
 };
 const complete=[0,1].every(b=>known(descend(s,b,enemy),enemy,book)!==null);
 pop(`<section class="tree"><label>Метод Беллмана · запомнено решений ${Object.keys(book).length}</label>
 <h2>Дерево решений</h2>
 ${trail.length===1?`<p>Выбери первого бойца для разбора</p>
 <div class="roots">${enemy.map((unit,i)=>btn('root:'+i,tokens([unit])+`<span>${nameOf(unit)}<small>${icon('bag')} ${unit.w}　${icon('blade')} ${unit.power}</small></span>`,i===s.order[0]?'rootActive':'')).join('')}</div>`:''}
 <p>Сравни две ветки. Если все подходящие бойцы помещаются вместе, ветка считается сразу. Остальные решения запоминаются.</p>
 <div class="crumbs">${trail.map((v,i)=>btn('up:'+i,'Карт '+v.order.length+' · вес '+v.w,i===trail.length-1?'on':'')).join('')}</div>
 <div class="rootNode"><div class="seal">${portrait(p)}</div><div><h3>${nameOf(p)} · ${p.power} силы</h3>Вес ${p.w} из ${s.w} ${db.level===2?' · мест '+s.c:''}</div></div>
 ${memo?`<div class="answer">${tokens(memo)}<h3>Записано · ${strength(memo)} силы при весе ${mass(memo)}</h3></div>`:`<div class="twigs">${branch(1)}${branch(0)}</div>`}
 <div class="buttons">${trail.length>1?btn('up:'+(trail.length-2),'← Назад'):''}
 ${memo?trail.length===1&&db.phase==='prep'?btn('forecast','Отметить прогноз','primary'):btn('close','Закрыть'):complete?btn('memo','Запомнить лучший вариант ↑','primary'):'<small>Открой нерассчитанную ветку</small>'}</div></section>`);
}
function treeAction(k:string,i:number){
 if(k==='tree')treeStart(db.phase==='pause'?brokenLimit():LIMIT,db.firstEnemy??0);
 else if(k==='root')treeStart(trail[0].w,i);
 else if(k==='up'){trail.length=i+1;treeView()}
 else if(k==='deeper'){trail.push(descend(trail.at(-1),i,enemy));treeView()}
 else if(k==='memo'){
   memorize(trail.at(-1),enemy,db.treeBook);
   save();if(trail.length>1)trail.pop();treeView();
 }else if(k==='forecast'){
   db.guess=known(trail[0],enemy,db.treeBook).map(i=>enemy[i].id);modal.close();render();
 }else return false;
 return true;
}
