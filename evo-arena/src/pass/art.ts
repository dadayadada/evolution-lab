const icons={
  flame:'M12 2C14 9 21 9 20 16a8 8 0 0 1-16 0c0-4 3-7 5-9v5q5-4 3-10ZM9 20q-1-4 3-6 4 3 3 6',
  acid:'M8 3h8M10 3v7L3 20q9 2 18 0l-7-10V3M7 14h10m-5 3h1',
  rock:'M3 16 7 6l8-3 6 9-2 8H6ZM7 6l5 4 3-7m-3 7-2 9m2-9 9 2',
  drop:'M12 2Q4 12 5 16a7 7 0 0 0 14 0Q20 12 12 2ZM8 15q0 3 3 3',
  dna:'M5 2c0 11 14 9 14 20M19 2C19 13 5 11 5 22M6 5h12M9 9h6M9 15h6M6 19h12',
  bag:'M4 20 7 8h10l3 12ZM9 6a3 3 0 1 1 6 0v2H9Z',
  blade:'M3 21l6-6m-4-3 7 7M8 15 18 3l3-1-1 5-10 10M5 20l-1-1',
  shield:'M12 2 3 5v6q0 7 9 11 9-4 9-11V5ZM12 6v11m-4-7h8',
  grid:'M3 3h18v18H3ZM9 3v18m6-18v18M3 9h18M3 15h18',
  book:'M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1ZM12 6v14',
  reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  arrow:'M3 12h17m-6-6 6 6-6 6',check:'M4 12l5 5L20 6',
  eye:'M2 12Q12 -3 22 12 12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  cross:'M5 5l14 14M19 5 5 19',plus:'M4 12h16M12 4v16',
  bell:'M3 18h18q-3-3-3-9a6 6 0 0 0-12 0q0 6-3 9M9 20q3 4 6 0M12 1v2'
};
function icon(k:string){return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`}
function gene(g:number,mini=false){return `<span class="gene" style="color:${colors[g]}" title="${elements[g]}">${icon(['flame','acid','rock','drop'][g])}${mini?'':elements[g]}</span>`}

function scene(){return '<span class="land" aria-hidden="true"></span>'}
// Общий атлас портретов 4 × 2. Независимые слои для рамки и изображения.
function portrait(p:Beast){
 const col=p.kind%4,row=Math.floor(p.kind/4);
 return `<span class="animal" role="img" aria-label="${species[p.kind]}" style="--x:${col*100/3}%;--y:${row*100}%"></span>`;
}
