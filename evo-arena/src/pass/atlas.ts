const locationsData=[
 {name:'Янтарный перевал',short:'Перевал',tag:'Переправа',rule:'У обоих отрядов по 10 единиц веса. Сравни составы до и после разрушения моста.',color:'#ffcb79'},
 {name:'Ветреные пики',short:'Ветреные пики',tag:'Сильный ветер',rule:'Бойцы весом от 6 занимают ещё 1 место. Лёгкие летят без штрафа.',color:'#8ce6d5'},
 {name:'Долина затмения',short:'Затмение',tag:'Затмение',rule:'Вместо основной стихии действует скрытая. Для нового дракона её передаёт родитель Б.',color:'#ddb1ff'},
 {name:'Врата великанов',short:'Врата великанов',tag:'Орден охотников',rule:'У Врат охотники на драконов. У каждой стороны три места. Стихию охотника задаёт оружие.',color:'#ff9571'}
];
const indexAt=(z:number)=>z===0?0:z===3?2:1;
function foesAt(z:number){
 const i=indexAt(z);
 return makeEnemy(i,(db.variants[i]+Number(z===2))%3,z);
}
function badge(i:number){
 const glyph=[
 '<path d="M5 33h38M8 32V16h5v16m22 0V16h5v16M6 17l4-7 5 7m18 0 5-7 5 7M13 21h22M13 32c3-12 19-12 22 0"/>',
 '<path d="M4 20h28a6 6 0 1 0-6-6M9 26h31M5 32h19a5 5 0 1 1-5 5"/>',
 '<circle cx="24" cy="24" r="13"/><path d="M29 12a13 13 0 0 0 0 24M24 3v4m0 34v4M3 24h4m34 0h4M9 9l3 3m24 24 3 3M9 39l3-3M36 12l3-3"/>',
 '<path d="M5 42h38M9 42V16L24 4l15 12v26M15 31q4-3 4-10a5 5 0 0 1 10 0q0 7 4 10zM22 35q2 3 4 0M24 13v3"/>'
 ];
 return `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${glyph[i]}</svg>`;
}
// Иллюстрация на карте. Фиксированный посев, чтобы рельеф не прыгал при выборе.
function terrain(){
 let seed=217;
 const r=()=>((seed=seed*16807%2147483647)/2147483647);
 const scatter=(n:number,fn:(j:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const trees=[[74,96],[170,110],[84,337],[246,395],[294,202],[475,226],[580,85],[639,347],[721,272],[913,355]];
 const mountains=[[50,179],[215,65],[480,76],[825,135],[919,170],[526,405],[290,354]];
 return `<svg class="terrain" viewBox="0 0 960 465" preserveAspectRatio="none" aria-hidden="true">
 <defs>
 <linearGradient id="isle" x2=".95" y2=".6"><stop stop-color="#6c805f"/><stop offset=".46" stop-color="#477264"/><stop offset=".76" stop-color="#556255"/><stop offset="1" stop-color="#905541"/></linearGradient>
 <linearGradient id="peak" x2=".2" y2="1"><stop stop-color="#d8e6ce"/><stop offset=".32" stop-color="#789797"/><stop offset="1" stop-color="#284e4b"/></linearGradient>
 <path id="coast" d="M-20 142Q45 57 115 77T201 50L292 40 310 81Q377 88 448 43T600 16L641 69 691 63 735 112Q829 33 912 80L990 65V380L912 396 878 349 819 375 780 356 691 402 645 450 559 426 514 481H241L200 423 104 394 90 340 30 314 39 275-20 260Z"/>
 <filter id="ink"><feTurbulence baseFrequency=".025" numOctaves="3" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="26"/></filter>
 <filter id="grain"><feTurbulence baseFrequency=".43" numOctaves="3" stitchTiles="stitch"/></filter>
 </defs>
 <rect width="960" height="465" fill="#133849"/>
 <g filter="url(#ink)">${[40,25,11,4].map((w,j)=>`<use href="#coast" fill="url(#isle)" stroke="${['#194355','#21535a','#43837d','#b7ab78'][j]}" stroke-width="${w}"/>`).join('')}
 <path d="M480 0 Q462 129 534 165T567 275Q471 337 473 461" fill="none" stroke="#77aba4" stroke-width="13"/>
 <path d="M484 0 Q466 129 538 165T571 275Q475 337 477 461" fill="none" stroke="#26677a" stroke-width="9"/></g>
 ${mountains.map(([x,y])=>scatter(10,()=>`<g transform="translate(${x+r()*125-60},${y+r()*56}) scale(${.45+r()})"><path d="M-40 9 -9-42 0-62 13-38 36 7" fill="url(#peak)" stroke="#29484b"/><path d="M0-62 36 7 11 1 3-27-6-18Z" fill="#243f46"/><path d="M0-62 14-36 4-43-4-31-6-42-16-30Z" fill="#dfebe1"/></g>`)).join('')}
 ${trees.map(([x,y])=>scatter(49,()=>`<path transform="translate(${x+r()*106-53},${y+r()*64-32}) scale(${.6+r()})" d="M0-14 5-3 3-3 7 4 0 7-7 4-4-3-6-3Z" fill="${r()>.5?'#214a41':'#153935'}" stroke="#769677" stroke-width=".7"/>`)).join('')}
 <rect width="960" height="465" filter="url(#grain)" opacity=".15" style="mix-blend-mode:soft-light"/>
 <g transform="translate(86 64)" fill="#f3d09a" stroke="#f3d09a"><circle r="26" fill="none"/><circle r="22" fill="none"/><path d="M0-37 6-6 34 0 6 6 0 35-6 6-34 0-6-6Z"/><path d="M0-31 0 0 6-6 M0 31 0 0-6 6" fill="#312e28"/></g>
 ${[1,2].map(z=>`<path class="routeLine ${(db.phase==='route'?viewed:db.level?db.fork:0)===z?'lit':''}" d="M135 233 C234 232 267 ${z===1?101:343} 451 ${z===1?101:343} S689 233 825 233"/>`).join('')}</svg>`;
}
let viewed=0;
function mapView(z=db.phase==='route'?db.fork:zoneId()){
 viewed=z;
 const choose=db.phase==='route',loc=locationsData[z],i=indexAt(z),foes=foesAt(z);
 const diff=db.pool.map(p=>localize({...p},z)).filter(p=>p.w!==p.baseW||p.gene!==p.baseGene);
 const details=diff.slice(0,4).map(p=>nameOf(p)+' '+(z===1?p.baseW+' → '+p.w:gene(p.baseGene,true)+' → '+gene(p.gene,true))).join('　');
 const live=choose?[1,2]:[zoneId()];
 pop(`<section class="atlas"><label>${choose?'Победа · выбери следующий бой':'Разведка · изучи будущие бои'}</label><h2>Путь стаи</h2>
 <div class="mapGrid"><div class="terrainBox">${terrain()}${locationsData.map((l,j)=>`<button data-k="see:${j}" class="pin ${j===z?'active':''} ${live.includes(j)?'live':''}" style="--c:${l.color};left:${[14,47,47,86][j]}%;top:${[50,22,74,50][j]}%"><span>${badge(j)}</span><b>${l.short}</b></button>`).join('')}</div>
 <aside style="--c:${loc.color}"><label>Бой ${i+1} · Вес ${limits[i]} → ${broken[i]}</label><h2>${loc.name}</h2><h3>${loc.tag}</h3><p>${loc.rule}</p>
 ${details?`<div class="changes">${details}</div>`:''}
 <label>${factions[z].name} · вес / сила</label><div class="miniPool">${foes.map(p=>`<div title="${nameOf(p)+' · '+elements[p.gene]}"><span class="seal">${portrait(p)}</span>${gene(p.gene,true)} ${p.w} / ${p.power}</div>`).join('')}</div>
 ${choose?([1,2].includes(z)?btn('route:'+z,'Выбрать путь '+icon('arrow'),'primary'): 'Выбери пики или затмение на карте'):btn('close','Вернуться','teal')}</aside></div></section>`);
}
