const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(__dirname+'/public/game.js','utf8');
const model=src.slice(0,src.indexOf('const icons ='));
const steps=src.slice(src.indexOf('function formationSteps('),src.indexOf('const formationNames ='));
const trees=src.slice(src.indexOf('function initialProblem('),src.indexOf('function treeStart('));
function verify(){
 const pool=founders(),base=makeEnemy(0,0);
 assert.deepEqual(bellman(base,10).team.map(p=>p.id),[12,13]);
 assert.deepEqual(bellman(base,9).team.map(p=>p.id),[11,15]);
 let cases=0;
 for(let z=0;z<4;z++)for(let v=0;v<3;v++){
   const l=[0,1,1,2][z];maxCount=l===2?3:Infinity;
   const list=makeEnemy(l,v,z),cap=limits[l];
   assert.equal(list.length,z===0?6:factions[z].units.length);
   assert.equal(new Set(list.map(p=>p.rank)).size,list.length);
   assert(list.every((p,i)=>p.faction===z&&(z?p.rank===i:Math.floor(p.rank/2)===p.gene&&!!factions[z].units[p.rank])));
   assert(pool.every(p=>p.faction===undefined));
   const maxima=Array.from({length:list.length+1},()=>Array(cap+1).fill(0));
   // Независимая проверка всех префиксов и всех промежуточных лимитов.
   for(let m=1;m<(1<<list.length);m++){
     const set=list.filter((_,i)=>m&(1<<i)),w=mass(set),s=strength(set);
     if(w>cap||set.length>maxCount)continue;
     for(let i=32-Math.clz32(m);i<=list.length;i++)
       for(let j=w;j<=cap;j++)maxima[i][j]=Math.max(maxima[i][j],s);
   }
   const solutions=[cap,broken[l]].map(w=>{
     const {grid,team}=bellman(list,w);
     assert(mass(team)<=w);assert.equal(strength(team),maxima[list.length][w]);
     grid.forEach((row,i)=>row.forEach((cell,j)=>{cases++;assert.equal(cell.value,maxima[i][j])}));
     const book={};
     function solve(s){
       if(known(s,list,book))return;
       for(const take of [0,1])solve(descend(s,take,list));
       memorize(s,list,book);
     }
     list.forEach((_,first)=>{
       const root=initialProblem(list,first,w,maxCount);
       assert.equal(root.order[0],first);
       solve(root);
       assert.deepEqual(known(root,list,book).map(i=>list[i]),team);
     });
     const frames=formationSteps(list,w);
     frames.forEach((frame,i)=>{
       assert.equal(strength(frame.best),maxima[i+1][w]);
       assert.equal(frame.take,frame.best.includes(frame.candidate));
       assert(!frame.rest.includes(frame.candidate));
       assert.equal(frame.withValue,frame.candidate.power+strength(frame.rest));
     });
     assert.deepEqual(frames.at(-1).best,team);
     const own=[...pool,...list.slice(0,4)];
     let max=-Infinity;
     for(let m=1;m<(1<<own.length);m++){
       const t=own.filter((_,i)=>m&(1<<i));
       if(mass(t)>cap||t.length>maxCount)continue;
       const r=clash(t,team);
       max=Math.max(max,r.ours-r.theirs);
     }
     assert.equal(reference(own,team,cap).margin,max);
     return team;
   });
   assert.notDeepEqual(...solutions.map(t=>t.map(p=>p.gene).sort()));
 }
 maxCount=Infinity;
 const sample=founders()[0];
 assert.equal(localize(sample,1).w,7);
 assert.equal(localize(sample,1).w,7);
 assert.equal(localize(sample,2).gene,sample.hidden);
 assert.equal(localize(sample,3).w,6);
 assert.equal(sample.gene,0);
 // Одна достижимая линия должна проходить все варианты перевалов без наград.
 const f=founders();f[3]=Object.assign(beast(4,3,3,2,26,18,1.25),{w:7,fault:1});
 const pairs=[[6,1,true,40,4],[1,6,false,56,5],[2,4,false,44,4],[4,2,false,62,5],[3,5,false,37,4],[5,3,true,35,4]];
 for(let l=0;l<3;l++){
   for(const [a,b,hidden,power,w] of pairs.slice(2*l,2*l+2)){
     let child;
     for(let mask=0;mask<8;mask++){
       let bit=0;
       const candidate=childOf(f[a-1],f[b-1],f.length+1,[hidden,false],
         [{trait:'hp',side:mask%2}],()=>bit<2?((mask>>++bit)&1)*.5+.25:.95);
       if(candidate.power===power&&candidate.w===w)child=candidate;
     }
     if(!child)throw Error('kid '+a);f[a-1].uses--;f[b-1].uses--;f.push(child);
   }
   for(const z of [[0],[1,2],[3]][l])for(let v=0;v<3;v++){
     maxCount=l===2?3:Infinity;
     const own=f.map(p=>localize({...p},z));
     if(![limits[l],broken[l]].some(w=>reference(own,bellman(makeEnemy(l,v,z),w).team,limits[l]).margin>=0))throw Error('route '+z+' variant '+v);
   }
 }
 maxCount=Infinity;
 const [a,b]=[pool[5],pool[0]],lock=[{trait:'hp',side:1}];
 const kid=childOf(a,b,7,[true,true],lock,()=>.2);
 assert.deepEqual([kid.hp,kid.atk,kid.k,kid.gene,kid.hidden,kid.w,kid.power,kid.fault],[26,7,1.02,0,1,4,40,0]);
 assert.equal(kid.kind,a.kind);assert.equal(kid.horn,b.horn);assert.equal(kid.wing,a.wing);
 assert(clash([b,kid],bellman(base,10).team).win);
 assert(!clash([b,kid],bellman(base,9).team).win);
 assert.equal(risk(kid,b),.6);assert.equal(risk(kid,pool[2]),.1);
 const bad=childOf(a,b,7,[false,true],lock,()=>0);
 assert.equal(bad.fault,1);assert.equal(bad.w,6);
 const rolls=[.6,.01,.95];
 const weak=childOf(a,b,8,[true,true],[...lock,{trait:'atk',side:0}],()=>rolls.shift());
 assert.equal(weak.fault,2);assert.equal(weak.power,32);
 assert.throws(()=>childOf(b,b,9,[false,false],[]));
 assert.throws(()=>childOf({...a,uses:0},b,9,[false,false],[]));
 const large=Array.from({length:32},(_,i)=>beast(i,1,0,0,3,3,1));
 assert.equal(reference(large,[base[1]],30).best.length,30);
 assert.equal(bonus(base[1],large),-40);
 console.log('OK · '+cases+' ячеек, 12 резервов, обе ветки, разбор боя, наследование, мутации, большая стая');
}
Function('assert',model+steps+trees+';('+verify.toString()+')()')(assert);