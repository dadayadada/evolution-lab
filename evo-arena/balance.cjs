// Диагностика сложности без интерфейса. Запуск после сборки: node balance.cjs
const js=require('node:fs').readFileSync(__dirname+'/public/game.js','utf8');
function balance(){
 const pool=founders(),results=[];
 for(let z=0;z<4;z++)for(let v=0;v<3;v++){
   const l=[0,1,1,2][z];maxCount=l===2?3:Infinity;
   pool[3]=Object.assign(beast(4,3,3,2,26,18,1.25),{w:7,fault:1});pool.forEach(p=>localize(p,z));
   const list=makeEnemy(l,v,z),row={zone:z,level:l+1,variant:v+1,n:list.length};
   for(const cap of [limits[l],broken[l]]){
     const t=bellman(list,cap).team,ref=reference(pool,t,limits[l]);
     row[cap===limits[l]?'full':'broken']=strength(t)+' / '+t.map(p=>elements[p.gene][0]).join('')+' / '+ref.margin/100;
   }
   results.push(row);
 }
 console.log('Сила врага / стихии / лучшая разница стартовой стаи');
 console.table(results);
}
Function(js.slice(0,js.indexOf('const icons ='))+';('+balance.toString()+')()')();