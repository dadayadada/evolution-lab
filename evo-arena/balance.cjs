const js=require('node:fs').readFileSync(__dirname+'/public/game.js','utf8');
function run(){
 const pool=founders();
 for(const w of [10,9]){
   const t=bellman(enemy,w).team;
   let all=0,some=0,none=0;
   for(const a of pool)for(const b of pool)if(a!==b)for(const h of [false,true]){
     const results=[-1,0,1].map(m=>reference([...pool,childOf(a,b,0,h,false,m,false)],t).wins);
     if(results.every(Boolean))all++;
     else if(results.some(Boolean))some++;
     else none++;
   }
   console.log({limit:w,opponents:t.map(p=>species[p.kind]),base:strength(t),start:reference(pool,t).wins,all,some,none});
 }
}
Function(js.slice(0,js.indexOf('const icons ='))+';('+run.toString()+')()')();
