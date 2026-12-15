const rewards = [2, 3, 4],
  phases = ['Дозор', 'Элита', 'Хранитель'];
const pickOne = <T>(a: T[]): T => a[rnd(a.length)];
const goodGenes = features.map((_, j) => j).filter((j) => !flaw(j));
const carriers = features.map((_, j) => j).filter((j) => !dominant(j));
function founder(role: number, gene: number, safe = false) {
  const dna = emptyDNA();
  dna[gene] = 2;
  for (let j = 0; j < 3; j++) {
    const k = pickOne(carriers);
    if (!dna[k]) dna[k] = 1;
  }
  if (!safe && rnd(4) === 0) dna[pickOne(defectGenes)] = 2;
  return creature(
    pickOne(formsPool),
    profile(role).map((v) => Math.round((v * (94 + rnd(13))) / 100)),
    dna,
    role,
  );
}
function reinforcements(round: number, count: number, emergency = false) {
  const q = Math.min(3, Math.floor((round + (emergency ? 0 : 1)) / 3));
  // Среди прибывших всегда есть носитель, полезный в ближайшем районе.
  const pools = [
    [0, 9, 43],
    [1, 16, 45],
    [2, 11, 20],
    [3, 12, 14],
  ];
  const start = rnd(2);
  return Array.from({ length: count }, (_, i) =>
    founder(
      i === 0 ? 0 : i === 3 ? 0 : 1 + ((start + i) % 2),
      !i
        ? q === 3
          ? [12, 3, 14][round % 3]
          : q === 1
            ? 1
            : q === 2
              ? 2
              : pickOne(pools[q])
        : pickOne(goodGenes),
      !i,
    ),
  );
}
function enemyAt(round: number) {
  const e = encounter(Math.floor(round / 3), ['fight', 'elite', 'boss'][round % 3]);
  return e;
}
function threat(e: Encounter) {
  return [
    e.binding ? 'Выход заперт, пока у врага больше 60% HP.' : '',
    e.frost
      ? 'Ледяная стена ослабляет прямые удары на 52%. Маги и носители Вечной мерзлоты пробивают её.'
      : '',
    e.miasma ? 'Туман отнимает у всех по 3 HP между ходами. Чистая кровь даёт иммунитет.' : '',
    e.veil
      ? 'Пелена снижает прямой урон на 45%. Её пробивают Разрушитель и Сквозной выстрел. После Исцеления или Стены щитов Пелена рушится, последующие удары получают +20%.'
      : '',
    [
      'Броня смягчает физические атаки. Огонь оставляет ожог.',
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
  const lost = win ? 0 : defeat ? 2 : 1;
  db.resolve = Math.max(0, db.resolve - lost);
  const injuries = t.team.filter((_, i) => !t.hp[i]).map((p) => p.uid);
  for (const p of db.list) p.wounded = injuries.includes(p.uid);
  db.squad = db.squad.filter((uid) => !injuries.includes(uid));
  if (win) db.round += 3;
  db.ended = db.round === 12 ? 'Четыре колокола разбиты' : !db.resolve ? 'Ковен распался' : '';
  const reward = db.ended ? 0 : Math.max(2, 3 - ready().length);
  t.loot = win
    ? rewards.flatMap((n, j) => reinforcements(t.round + j, n))
    : reinforcements(t.round, reward, true);
  t.injuries = injuries;
  t.cost = lost;
  t.remaining = db.resolve;
  t.ending = db.ended;
  db.list.push(...copy(t.loot));
  if (db.list.length > limit) db.pending = t.loot.map((p) => p.uid);
  db.history.unshift(t);
  db.report = true;
  db.trip = null;
  chapter = Math.min(3, Math.floor(db.round / 3));
}
function dismiss(uid) {
  if (!db.pending.length || db.list.length <= limit || !findPet(uid)) return;
  const p = findPet(uid);
  if (!p.wounded && ready().length <= 3) return note('Нужны три здоровых бойца.');
  const rare = features.filter(
    (_, j) =>
      p.dna[j] && !flaw(j) && !db.list.some((x) => x !== p && skill(x) === skill(p) && x.dna[j]),
  );
  if (
    !confirm(
      'Отпустить ' +
        identity(p) +
        ' навсегда?' +
        (rare.length ? ' Последний носитель в классе · ' + rare.join(', ') : ''),
    )
  )
    return;
  db.list = db.list.filter((x) => x !== p);
  db.squad = db.squad.filter((id) => id !== uid);
  if (db.list.length === limit) db.pending = [];
  render();
}
