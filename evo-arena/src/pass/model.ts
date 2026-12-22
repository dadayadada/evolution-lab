// Стихия i имеет преимущество против (i + 1) mod 4.
const elements=['Огонь','Природа','Земля','Вода'];
const species=['Искра','Гранит','Вьюн','Бриз','Уголёк','Роса'];
const colors=['#ff946b','#b6d870','#eac285','#78c5ee'];
const limits=[10,13,16],broken=[9,11,14];
const stages=['Янтарный перевал','Развилка','Врата великанов'];
let maxCount=Infinity;
let LIMIT=limits[0];
let enemy:Beast[]=[];
type Trait='hp'|'atk'|'k';
type TraitLock={trait:Trait,side:number};
const traits:Trait[]=['hp','atk','k'];
const faults=['','Тяжёлые кости','Слабость'];
function faultLabel(p:Beast){
 return p.fault===1?'Тяжёлые кости +2 веса':p.fault===2?'Слабость −20% силы':'Без мутации';
}
function faultDetails(p:Beast){
 if(!p.fault)return 'Без мутации · нет штрафа к весу или силе.';
 const base=p.baseW??p.w;
 const change=p.fault===1
   ?`Вес ${base-2} → ${base} (+2). Сила не меняется.`
   :`Сила ${p.hp+2*p.atk} → ${p.power} (−20% с округлением). Вес не меняется.`;
 return `<b>${faults[p.fault]}</b> · ${change} Штраф уже учтён.${p.w>base?' Ветер добавляет ещё 1 к весу.':''}`;
}
type Beast={faction?:number,rank?:number,id:number,kind:number,horn:number,wing:number,fault:number,gene:number,hidden:number,power:number,w:number,k:number,hp:number,atk:number,parents:number[],gen:number,uses:number,baseW?:number,baseGene?:number,origins?:number[]};
const weight=(p:number,k:number)=>Math.max(1,Math.round(p/(10*k)));
function beast(id:number,kind:number,gene:number,hidden:number,hp:number,atk:number,k:number,parents:number[]=[],gen=0):Beast {
  const power=hp+2*atk;
  return {id,kind,horn:kind,wing:kind,fault:0,gene,hidden,power,w:weight(power,k),k,hp,atk,parents,gen,uses:2};
}
function founders(){
  return [beast(1,0,0,1,26,15,.94),beast(2,1,2,3,25,9,.95),
    beast(3,2,1,0,19,10,.99),beast(4,3,3,2,23,14,.91),
    beast(5,4,0,3,17,9,.88),beast(6,5,3,0,14,7,1.02)];
}
const mass=(group:Beast[])=>group.reduce((n,x)=>n+x.w,0);
const strength=(group:Beast[])=>group.reduce((n,x)=>n+x.power,0);
function affinity(a:number,b:number){return (a+1)%4===b ? 1 : (b+1)%4===a ? -1 : 0}
function bonus(p:Beast,foes:Beast[]){
  return Math.max(-40,Math.min(40,5*foes.reduce((s,f)=>s+affinity(p.gene,f.gene),0)));
}
// Все вычисления боя в сотых долях, без ошибок округления на границе победы.
const force=(team:Beast[],foes:Beast[])=>team.reduce((v,p)=>v+p.power*(100+bonus(p,foes)),0);
function clash(team:Beast[],foes:Beast[]){
  const ours=force(team,foes),theirs=force(foes,team);
  return {ours,theirs,win:ours>=theirs};
}
type Cell={value:number,weight:number,ids:number[],take:boolean};
function better(a:Cell,b:Cell){
  if(a.value!==b.value)return a.value>b.value;
  if(a.weight!==b.weight)return a.weight<b.weight;
  if(a.ids.length!==b.ids.length)return a.ids.length<b.ids.length;
  for(let i=0;i<a.ids.length;i++) if(a.ids[i]!==b.ids[i])return a.ids[i]<b.ids[i];
  return false;
}
// F(i,w) сравнивает два продолжения из предыдущей строки. Одна особь
// может попасть в решение только один раз. Стихии враг не учитывает.
// У великанов третья координата состояния — число доступных мест.
function bellman(pool:Beast[],limit:number,count=maxCount){
 const cap=Math.min(pool.length,count);
 const blank=():Cell=>({value:0,weight:0,ids:[],take:false});
 const layers:Cell[][][]=[Array.from({length:cap+1},()=>Array.from({length:limit+1},blank))];
 for(const [j,p] of pool.entries()){
   const prev=layers[j];
   layers.push(prev.map((row,c)=>row.map((skip,w)=>{
     const best={...skip,take:false};
     if(!c||p.w>w)return best;
     const prior=prev[c-1][w-p.w];
     const take={value:prior.value+p.power,weight:prior.weight+p.w,ids:[...prior.ids,j],take:true};
     return better(take,best)?take:best;
   })));
 }
 const grid=layers.map(layer=>layer[cap]);
 const team=grid[pool.length][limit].ids.map(i=>pool[i]);
 return {grid,team,layers,cap};
}
function related(a:Beast,b:Beast){
  return a.parents.includes(b.id)||b.parents.includes(a.id)||a.parents.some(id=>b.parents.includes(id));
}
// У каждого количественного признака свой независимый выбор родителя.
// Игрок закрепляет один признак (с кристаллом — два). Вес всегда производный.
function childOf(a:Beast,b:Beast,id:number,genes:boolean[],locks:TraitLock[],roll:()=>number=Math.random){
  if(a.id===b.id||!a.uses||!b.uses)throw Error('Недоступная пара');
  const from=(trait:Trait)=>[a,b][locks.find(l=>l.trait===trait)?.side??(roll()<.5?0:1)];
  const health=from('hp'),attack=from('atk'),metabolism=from('k');
  const kid=beast(id,a.kind,genes[0]?a.hidden:(a.baseGene??a.gene),genes[1]?b.hidden:(b.baseGene??b.gene),
    health.hp,attack.atk,metabolism.k,[a.id,b.id],1+Math.max(a.gen,b.gen));
  kid.origins=[health.id,attack.id,metabolism.id];
  kid.horn=b.horn;
  kid.wing=metabolism.wing;
  if(roll()<risk(a,b)) {
    const inherited=[a.fault,b.fault].filter(Boolean);
    kid.fault=inherited.length?inherited[Math.floor(roll()*inherited.length)]:roll()<.5?1:2;
    if(kid.fault===1)kid.w+=2;
    else kid.power=Math.round(kid.power*.8);
  }
  return kid;
}
function risk(a:Beast,b:Beast){
  return Math.min(.8,(related(a,b)?.6:.1)+(a.fault?.25:0)+(b.fault?.25:0));
}
// Для разбора боя достаточно хранить лучший состав при том же весе и
// тех же разностях числа огненных и земляных, природных и водных.
// От этих двух разностей полностью зависят ответные бонусы врага, включая порог 40%.
function reference(pool:Beast[],foes:Beast[],cap=LIMIT){
  type State={t:Beast[],w:number,x:number,y:number,v:number};
  const states=new Map<number,State>([[0,{t:[],w:0,x:0,y:0,v:0}]]);
  for(const p of pool){
    const value=p.power*(100+bonus(p,foes));
    for(const s of Array.from(states.values())){
      const w=s.w+p.w;if(w>cap||s.t.length>=maxCount)continue;
      const x=s.x+[1,0,-1,0][p.gene],y=s.y+[0,1,0,-1][p.gene];
      const key=(Number.isFinite(maxCount)?(s.t.length+1)*1000000:0)+w*10000+x*100+y,v=s.v+value;
      if((states.get(key)?.v??-1)<v)states.set(key,{t:[...s.t,p],w,x,y,v});
    }
  }
  let best:Beast[]=[],margin=-Infinity;
  for(const s of states.values())if(s.w){
    const delta=s.v-force(foes,s.t);
    if(delta>margin){margin=delta;best=s.t}
  }
  return {best,margin};
}

// Эффект перевала не передаётся по наследству и не суммируется при загрузке.
function localize(p:Beast,zone:number){
 p.baseW??=p.w;p.baseGene??=p.gene;
 p.w=p.baseW+Number(zone===1&&p.baseW>=6);
 p.gene=zone===2?p.hidden:p.baseGene;
 return p;
}
