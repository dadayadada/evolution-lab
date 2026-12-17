// npm run balance -- 3  — число воспроизводимых кампаний.
// Вне интерфейса игрока, чтобы не раскрывать прогноз будущего похода.
const vm = require('node:vm');
const js = require('node:fs').readFileSync(__dirname+'/public/game.js','utf8');
const runs = Number(process.argv[2] || 1);
if (!Number.isSafeInteger(runs) || runs<1) throw Error('Укажите число кампаний');
const ctx=vm.createContext({document:{addEventListener(){}},console,runs});
vm.runInContext(js.slice(0,js.lastIndexOf('restore();')),ctx);
function benchmark(){
  function ranks(values){
    const order=values.map((_,i)=>i).sort((a,b)=>values[a]-values[b]);
    const result=[];
    for(let i=0;i<order.length;){
      let j=i+1;
      while(j<order.length && values[order[i]]===values[order[j]]) j++;
      const average=(i+j-1)/2;
      while(i<j) result[order[i++]]=average;
    }
    return result;
  }
  function spearman(x,y){
    const center=v=>v-(x.length-1)/2;
    const a=ranks(x).map(center),b=ranks(y).map(center);
    const dot=(u,v)=>sum(u.map((n,i)=>n*v[i]));
    const divisor=Math.sqrt(dot(a,a)*dot(b,b));
    return divisor ? +(dot(a,b)/divisor).toFixed(3) : null;
  }
  let seed=7921;
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
  const results=[];
  for(let n=0;n<runs;n++){
    freshDB();
    // Без селекции. В следующий район переводим первую победившую тройку.
    for(let district=0;district<4;district++){
      const list=ready(),cache=new Map(),x=[],y=[];
      let a=0,b=0,wins=0,first;
      for(const team of triples(list)){
        const d=planDungeon(team,db.round,cache,true);
        const power=team.map(p=>sum(p.v));
        x.push(sum(power));
        y.push(d.score);
        if(d.first!==power.indexOf(Math.max(...power))) a++;
        if(d.score>=3000){
          wins++;
          first??=team;
          if(d.local>=0 && d.local<3000 && Math.floor(d.local%1000)>=200) b++;
        }
      }
      const percent=k=>+(100*k/x.length).toFixed(2);
      results.push({campaign:n+1, district:district+1, healthy:list.length,
        triples:x.length,wins,'A%':percent(a),'B%':percent(b),C:spearman(x,y)});
      if(!first)break;
      const d=planDungeon(first,db.round);
      resolveBattle({round:db.round,type:d.type,hp:d.hp,team:first});
    }
  }
  console.table(results);
  for (const district of [1,2,3,4]){
    const rows=results.filter(row=>row.district===district);
    if(!rows.length)continue;
    const mean=k=>+(sum(rows.map(r=>r[k]))/rows.length).toFixed(3);
    console.log('Район',district,'кампаний',rows.length,'средние A%, B%, C',mean('A%'),mean('B%'),mean('C'));
  }
}
vm.runInContext('('+benchmark.toString()+')()',ctx);
