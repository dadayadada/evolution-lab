const phases = ['Дозор', 'Элита', 'Хранитель'];
const pickOne = <T>(a: T[]): T => a[rnd(a.length)];
const goodGenes = features.map((_, j) => j).filter((j) => !flaw(j));
// Облик, HP, атака, особый приём, преимущество и скрытый дефект.
const startingLineup = [
  [0,20,3,2,8,-1],
  [1,18,4,0,0,12],
  [2,14,6,0,7,-1],
  [10,16,5,1,5,12],
  [11,12,7,0,1,18],
];
function startingFive() {
  return startingLineup.map(([n,hp,attack,role,gene,defect])=>{
    const dna=emptyDNA();
    dna[gene]=2;
    if(defect>=0) dna[defect]=1;
    return creature(n,[hp,attack],dna,role);
  });
}
const ordinaryGenes = goodGenes.filter(g=>g!==DIVINE);
function founder(role:number, gene:number, safe=false) {
  const dna=emptyDNA();
  if (!ordinaryGenes.includes(gene)) throw Error('Недопустимый ген основателя');
  dna[gene]=2;
  if (!safe && rnd(4)===0) dna[pickOne(defectGenes)]=1;
  return creature(pickOne(formsPool),pickOne(foundation).slice(),dna,role);
}
function recruits(next:number) {
  // Две гарантированные стихии перед финалом оставляют путь к пробуждению
  // даже после утраты обеих стартовых линий.
  const genes = [[1,6], [2,4], [0,1]][next-1];
  return [...genes,pickOne(ordinaryGenes)].map((g,i)=>founder([2,0,1][i],g));
}
function* triples(list: Creature[]) {
  for (let i=0; i<list.length-2; i++)
    for (let j=i+1; j<list.length-1; j++)
      for (let k=j+1; k<list.length; k++) yield [list[i],list[j],list[k]];
}
function enemyAt(round: number) {
  const e = encounter(Math.floor(round / 3), ['fight', 'elite', 'boss'][round % 3]);
  return e;
}
function threat(e: Encounter) {
  return [
    e.binding ? 'Выход заперт, пока у врага больше 60% HP.' : '',
    e.frost
      ? 'Ледяная броня поглощает 90% урона. Вечная мерзлота обходит её, защищает от льда и усиливает удары на 25%.'
      : '',
    e.miasma ? 'Туман восстанавливает Змею до 38 HP за ход и отнимает 3 HP между ходами. Чистая кровь останавливает оба эффекта и усиливает удары на 60%.' : '',
    e.veil
      ? 'Пелена поглощает до 34 урона за удар, оставляя минимум 1. Божественная сила даёт щит от Затмения, обходит Пелену и усиливает атаки на 80% даже под Безмолвием.'
      : '',
    [
      'Блок отменяет физический удар. Ожог можно снять Исцелением.',
      'Заморозка лишает бойца двух ходов. Цепи запрещают блок и отход на один ход.',
      'Яд наносит отложенный урон. Вампиризм лечит врага.',
      'Береги способности от Безмолвия и учитывай отражение урона.',
    ][e.q],
  ]
    .filter(Boolean)
    .join(' ');
}
// Единственная точка записи последствий боя. Просмотр хроники только читает снимок.
function resolveBattle(t) {
  if (t.resolved || t.round !== db.round || db.ended) return;
  t.resolved = true;
  const win = t.type === 'Победа',
    defeat = t.type === 'Поражение';
  const lost = win || t.round === 0 ? 0 : defeat ? 2 : 1;
  const before = db.resolve;
  db.resolve = Math.min(3, Math.max(0, before + (win ? 1 : -lost)));
  t.resolveChange = db.resolve - before;
  t.checks = t.round === 0 ? -1 : 3;
  t.experiments = [];
  if (db.history.length) db.history[0].checks = 0;
  t.essenceGain = win ? [4, 5, 6, 0][t.round / 3] : 0;
  db.essence += t.essenceGain;
  if (win) db.round += 3;
  db.ended = db.round === 12 ? 'Четыре колокола разбиты' : !db.resolve ? 'Ковен распался' : '';
  t.loot = win && !db.ended ? recruits(db.round / 3) : [];
  t.cost = lost;
  t.remaining = db.resolve;
  t.ending = db.ended;
  db.list.push(...copy(t.loot));
  db.history.unshift(t);
  db.report = true;
  db.trip = null;
  chapter = Math.min(3, Math.floor(db.round / 3));
}
function dismiss(uid) {
  if (!db.round || db.trip || db.ended || stage || !findPet(uid)) return;
  const p = findPet(uid);
  if (ready().length <= 3) return note('Нужны три бойца.');
  const rare = features.filter(
    (_, j) => p.dna[j] && !db.list.some((x) => x !== p && x.dna[j]),
  );
  if (
    !confirm(
      'Отпустить ' +
        identity(p) +
        ' навсегда?' +
        (rare.length ? ' Последний носитель в ковене · ' + rare.join(', ') : ''),
    )
  )
    return;
  parents = parents.filter(id => id !== uid);
  db.list = db.list.filter((x) => x !== p);
  db.squad = db.squad.filter((id) => id !== uid);
  render();
}
