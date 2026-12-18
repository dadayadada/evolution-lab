const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/public/game.js','utf8');
const model=src.slice(0,src.indexOf('const icons ='));
if(!model || model.length>=src.length-1)throw Error('Сначала собери игру');
function verify(){
 const pool=founders();
 const [full,low]=[10,9].map(w=>bellman(enemy,w).team);
 assert.deepEqual(full.map(p=>p.id),[12,13]);
 assert.deepEqual(low.map(p=>p.id),[11,15]);
 for(const rows of [enemy,pool,...[0,1,2,3,4,5].map(i=>enemy.map((p,j)=>({...p,w:1+(i*j)%5,power:(i*j)%4+1})))]) {
   const {grid}=bellman(rows,10);
   for(let i=0;i<=rows.length;i++)for(let w=0;w<=10;w++){
     const subsets=Array.from({length:1<<i},(_,m)=>rows.slice(0,i).filter((_,j)=>m&(1<<j)))
       .filter(t=>mass(t)<=w).sort((a,b)=>strength(b)-strength(a)||mass(a)-mass(b)||a.length-b.length||a.map(p=>rows.indexOf(p)).join('').localeCompare(b.map(p=>rows.indexOf(p)).join('')));
     assert.equal(grid[i][w].value,strength(subsets[0]));
     assert.deepEqual(grid[i][w].ids,subsets[0].map(p=>rows.indexOf(p)));
   }
 }
 assert.equal(reference(pool,full).wins,0);
 assert.equal(reference(pool,low).wins,0);
 assert.equal(reference(pool,full).total,18);
 for(const m of [-1,0,1]){
   const fire=childOf(pool[0],pool[5],0,false,false,m,false);
   const rock=childOf(pool[1],pool[3],0,false,false,m,false);
   assert(clash([pool[0],fire],full).win);
   assert(!clash([pool[0],fire],low).win);
   assert(clash([pool[1],rock],low).win);
   assert(!clash([pool[1],rock],full).win);
   assert(related(rock,pool[3])&&!related(fire,pool[1]));
   assert(childOf(fire,pool[0],1,true,false,m,true).k>=.85);
 }
 assert.throws(()=>childOf(pool[1],pool[1],0,false,true,0,false));
 console.log('OK · проверено 616 состояний Беллмана, стартовый баланс и обе развилки при всех мутациях HP');
}
Function('assert',model+';('+verify.toString()+')()')(assert);

// Сверяем кадры до выхода на арену с независимым перебором на каждом префиксе.
function verifyFormation(){
 for(const w of [10,9]){
  const steps=formationSteps(enemy,w);
  steps.forEach((s,j)=>{
   const pool=enemy.slice(0,j+1);
   const sets=Array.from({length:1<<pool.length},(_,mask)=>pool.filter((_,i)=>mask&(1<<i)));
   const max=cap=>Math.max(...sets.filter(a=>mass(a)<=cap).map(strength));
   assert.equal(strength(s.best),max(w));
   assert.equal(s.withValue,strength(s.rest)+s.candidate.power);
   assert(mass(s.rest)<=s.remaining);
   assert(!s.rest.includes(s.candidate));
   assert.equal(s.withoutValue,strength(s.prior));
   assert.equal(s.take,s.best.includes(s.candidate));
   s.row.forEach((cell,c)=>assert.equal(cell.value,max(c)));
  });
  assert.deepEqual(steps.at(-1).best,bellman(enemy,w).team);
 }
 console.log('OK · обе анимации выбора совпадают с расчётом и перебором');
}
Function('assert',model+src.slice(src.indexOf('function formationSteps('),src.indexOf('const formationNames ='))+';('+verifyFormation.toString()+')()')(assert);
