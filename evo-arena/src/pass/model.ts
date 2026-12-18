// Стихия i имеет преимущество против (i + 1) mod 4.
const elements=['Огонь','Кислота','Камень','Вода'];
const species=['Волк','Медведь','Лиса','Орёл','Змея','Паук','Рысь','Филин'];
const colors=['#ff946b','#b6d870','#eac285','#78c5ee'];
const LIMIT=10;
type Beast={id:number,kind:number,gene:number,hidden:number,power:number,w:number,k:number,hp:number,atk:number,parents:number[],gen:number,uses:number};
const weight=(p:number,k:number)=>Math.max(1,Math.round(p/(10*k)));
function beast(id:number,kind:number,gene:number,hidden:number,hp:number,atk:number,k:number,parents:number[]=[],gen=0):Beast {
  const power=hp+2*atk;
  return {id,kind,gene,hidden,power,w:weight(power,k),k,hp,atk,parents,gen,uses:2};
}
const enemy=[
  beast(11,0,3,3,29,18,1.08), beast(12,1,1,1,32,13,1.16),
  beast(13,2,1,1,25,15,1.1), beast(14,3,0,0,22,11,1.1),
  beast(15,4,3,3,19,10,1.23), beast(16,5,2,2,7,3,.85)
];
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
function bellman(pool:Beast[],limit:number){
  const grid:Cell[][]=[Array.from({length:limit+1},()=>({value:0,weight:0,ids:[],take:false}))];
  for(const [j,p] of pool.entries()){
    const row:Cell[]=[];
    for(let w=0;w<=limit;w++){
      let best={...grid[j][w],take:false};
      if(w>=p.w){
        const prev=grid[j][w-p.w];
        const take={value:prev.value+p.power,weight:prev.weight+p.w,ids:[...prev.ids,j],take:true};
        if(better(take,best))best=take;
      }
      row.push(best);
    }
    grid.push(row);
  }
  let w=limit;
  const path:string[]=[],team:Beast[]=[];
  for(let i=pool.length;i>0;i--){
    path.push(i+'-'+w);
    if(grid[i][w].take){team.unshift(pool[i-1]);w-=pool[i-1].w}
  }
  path.push('0-'+w);
  return {grid,path,team};
}
function related(a:Beast,b:Beast){
  return a.parents.includes(b.id)||b.parents.includes(a.id)||a.parents.some(id=>b.parents.includes(id));
}
// Контролируемый кроссовер. По одной копии из каждого родителя.
// Геном первого определяет активную стихию, второй передаёт резервную.
function childOf(a:Beast,b:Beast,slot:number,hiddenA:boolean,hiddenB:boolean,mutation:number,defect:boolean){
  if(a.id===b.id||!a.uses||!b.uses||slot<0||slot>=2)throw Error('Недоступная пара');
  const hp=Math.round((a.hp+b.hp)/2)+mutation;
  const atk=Math.round((a.atk+b.atk)/2);
  const k=Math.min(1.25,Math.max(.85,Math.round((a.k+b.k)*50)/100-(defect?.15:0)));
  return beast(slot+7,slot+6,hiddenA?a.hidden:a.gene,hiddenB?b.hidden:b.gene,
    hp,atk,Number(k.toFixed(2)),[a.id,b.id],1+Math.max(a.gen,b.gen));
}
// Эталон после боя: бонус игрока аддитивен, но состав влияет и на
// силу врага. Для восьми карт проверяем все допустимые подмножества.
function reference(pool:Beast[],foes:Beast[]){
  let best:Beast[]=[],margin=-Infinity,total=0,wins=0;
  for(let m=1;m<(1<<pool.length);m++){
    const t=pool.filter((_,i)=>m&(1<<i));
    if(mass(t)>LIMIT)continue;
    const c=clash(t,foes);total++;if(c.win)wins++;
    if(c.ours-c.theirs>margin){margin=c.ours-c.theirs;best=t}
  }
  return {best,margin,wins,total};
}
