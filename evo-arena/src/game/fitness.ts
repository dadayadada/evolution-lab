function result(v: number) {
  if (v < WIN) return 'Поражение';
  const r = v - WIN;
  return (
    'Победа · ' +
    Math.floor(r / 20000) +
    ' в живых · ' +
    Math.floor((r % 20000) / 10) +
    ' HP · ' +
    (9 - (r % 10)) +
    ' х.'
  );
}
const fitMemo = new Map<string, number>();
function fitness(p: Creature, q = chapter) {
  const key = [q, skill(p), ...p.v, ...features.map((_, i) => +active(p, i))].join();
  if (!fitMemo.has(key)) {
    if (fitMemo.size > 300) fitMemo.clear();
    // Одинаковая проверка каждой линии: одиночный бой против ослабленной копии босса.
    const trial = encounter(q, 'boss');
    trial.hp = Math.round(trial.hp * 0.72);
    trial.scale *= 0.64;
    const m = rulesFor([p], trial);
    fitMemo.set(key, m.solve(m.fresh()));
  }
  return fitMemo.get(key);
}
function checkPet(i, kind) {
  const p = findPet(i),
    cost = kind === 'test' ? 2 : 1;
  if (!p || db.ash < cost || (kind === 'test' ? p.tested : p.known[chapter] != null)) return;
  db.ash -= cost;
  if (kind === 'test') p.tested = true;
  else p.known[chapter] = fitness(p);
  render();
  inspectPet(i);
}
async function forecast() {
  const pair = parents.map(findPet),
    key = forecastKey();
  if (!validPair(pair) || db.ash < 3 || db.forecasts[key] || busy) return;
  busy = true;
  const best = Math.max(...pair.map((p) => fitness(p))),
    N = 60;
  let win = 0,
    hp = 0,
    souls = 0,
    better = 0;
  try {
    for (let i = 0; i < N; i++) {
      if (i % 5 === 0) {
        note('Гадание · ' + i + ' / ' + N);
        await new Promise((r) => setTimeout(r, 5));
      }
      const t = weighted(odds(pair, seal)),
        v = fitness(offspring(pair, scheme, t, kinds[t][0], true));
      if (v >= WIN) win++;
      if (v > best) better++;
      if (v >= WIN) {
        hp += Math.floor((v % 20000) / 10);
      }
    }
    db.forecasts[key] =
      `Оценка по ${N} пробам для потомка · победа ${Math.round((100 * win) / N)}% · в среднем ${(hp / N).toFixed(1)} HP · лучше родителей ${Math.round((100 * better) / N)}%`;
    db.ash -= 3;
    note('Гадание завершено');
    render();
  } finally {
    busy = false;
  }
}
function forecastKey() {
  return [chapter, ...parents, scheme, +seal].join(':');
}
