// Внешняя задача Беллмана: каким бойцом пройти очередной зал?
// Внутренняя: какими приказами получить наилучшее продолжение похода?
// Между дуэлями переносим только HP. Более низкое HP иногда включает Берсерка,
// поэтому сохраняем ВСЕ достижимые остатки, а не только наибольший.
// Общий кэш допустим только для серии с неизменной популяцией.
function planDungeon(team: Creature[], round: number,
  cache = new Map<string, { wins: number[]; withdraw: number }>(), summary = false) {
  if (
    team.length !== 3 ||
    new Set(team.map((p) => p.uid)).size !== 3
  )
    throw Error('Нужны три разных бойца');
  const enemies = [0, 1, 2].map((j) => enemyAt(round + j));
  const models = enemies.map((e) => team.map((p) => rulesFor([p], e)));

  function reachable(j: number, i: number, h: number) {
    const key = [round + j, team[i].uid, h].join();
    if (cache.has(key)) return cache.get(key);
    const m = models[j][i],
      visited = new Set<string>(),
      wins = new Set<number>();
    let withdraw = -1;
    function walk(s: Fight) {
      if (m.over(s)) {
        if (!s.foe && s.hp[0] > 0) wins.add(s.hp[0]);
        return;
      }
      const k = m.keyOf(s);
      if (visited.has(k)) return;
      visited.add(k);
      if (m.canRetreat(s)) withdraw = Math.max(withdraw, s.hp[0]);
      for (const c of m.moves(s)) walk(m.step(s, c).next);
    }
    walk(m.fresh([h]));
    const result = { wins: [...wins], withdraw };
    cache.set(key, result);
    return result;
  }
  const memo = new Map<string, { slot: number; score: number; options: number[] }>();
  function value(j: number, hp: number[], i: number, h: number, escape: boolean) {
    const next = hp.slice();
    next[i] = h;
    if (escape) return 200 + sum(next);
    const continuation = j === 2 ? sum(next) : solve(j + 1, next).score;
    // Устав запрещает предпочесть неизбежное поражение безопасному выходу
    // ради баллов за уже пройденные залы.
    return continuation < 0 ? -1 : 1000 + continuation;
  }
  function solve(j: number, hp: number[]) {
    const key = [j, ...hp].join();
    if (memo.has(key)) return memo.get(key);
    const options = hp.map((h, i) => {
      const { wins, withdraw } = reachable(j, i, h);
      let v = withdraw < 0 ? -1 : value(j, hp, i, withdraw, true);
      for (const rest of wins) v = Math.max(v, value(j, hp, i, rest, false));
      return v;
    });
    const score = Math.max(...options),
      result = { slot: options.indexOf(score), score, options };
    memo.set(key, result);
    return result;
  }
  const hp = team.map((p) => p.v[0]),
    score = solve(0, hp).score;
  const battles = [];
  // Жадный вариант минимизирует потерю HP только в первом зале.
  // Все последующие назначения для сравнения по-прежнему оптимальны.
  const losses = hp.map((h, i) => {
    const wins = reachable(0, i, h).wins;
    return wins.length ? h - Math.max(...wins) : Infinity;
  });
  const greedy = losses.indexOf(Math.min(...losses));
  const local = Number.isFinite(losses[greedy])
    ? value(0, hp, greedy, hp[greedy] - losses[greedy], false) : -1;
  if (summary) return {score, hp, battles, type: score >= 3000 ? 'Победа' : '',
    first: solve(0,hp).slot, local};
  for (let j = 0; j < 3; j++) {
    const { slot, options, score: expected } = solve(j, hp),
      m = models[j][slot];
    const policy = planBattle(m, [team[slot]], m.fresh([hp[slot]]), (h, escape) =>
      value(j, hp, slot, h, escape),
    );
    if (policy.final.score !== expected) throw Error('Расхождение при восстановлении маршрута');
    battles.push({
      slot,
      options,
      enemy: enemies[j],
      before: hp.slice(),
      policy,
      best: policy.best,
    });
    hp[slot] = policy.final.outcome === 'Поражение' ? 0 : policy.final.hp[0];
    if (policy.final.outcome !== 'Победа') break;
  }
  return { score, hp, battles, local, greedy, greedyLoss: losses[greedy], type: battles[battles.length - 1].policy.final.outcome };
}
