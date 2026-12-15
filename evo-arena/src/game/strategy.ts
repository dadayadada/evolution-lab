// Общий для всех отрядов устав. Учитываем потери именно в текущем бою.
// Доля здоровья добавляет до 90 баллов, запас силы при победе — ещё до двух.
const RETREAT = -2;
const victoryBase = [1000, 750, 400],
  retreatBase = [500, 250, 100];
function planBattle(
  m: ReturnType<typeof rulesFor>,
  team: Creature[],
  start: Fight,
  future?: (hp: number, escape: boolean) => number,
) {
  // Цепи запирают выход. В бастионах скверны и пустоты их разрывает урон.
  const allowed = (s: Fight) => m.canRetreat(s);
  const capacity = sum(team.map((p) => p.v[0]));
  const count = start.hp.filter(Boolean).length;
  type Branch = { score: number; end: Fight; code: number; classic: number };
  const memo = new Map<string, Branch>();
  // Отступление — отдельное терминальное действие до ответа противника.
  // При катаклизме отряд теряет всё. Ничья решается в пользу победы, затем меньшего числа ходов.
  function terminal(end: Fight, escape: boolean): Branch {
    const classic = m.value(end);
    if (!escape && !classic) return { score: -1, end, code: -1, classic };
    const alive = end.hp.filter(Boolean).length;
    const losses = count - alive;
    const base = (escape ? retreatBase : victoryBase)[losses];
    const score = future
      ? future(end.hp[0], escape)
      : base + Math.round((90 * sum(end.hp)) / capacity) + (escape ? 0 : end.power);
    return { score, end, code: escape ? RETREAT : -1, classic };
  }
  function better(a: Branch, b: Branch) {
    return (
      !b ||
      a.score > b.score ||
      (a.score === b.score &&
        ((a.end.foe === 0 && b.end.foe > 0) ||
          ((a.end.foe === 0) === (b.end.foe === 0) && a.end.turn < b.end.turn)))
    );
  }
  // V(s) = max{U(отход), max V(T(s,a))}. Параллельно считаем прежний эталон
  // для проверки достижимости победы. Он не участвует в выборе приказов.
  function solve(s: Fight): Branch {
    if (m.over(s)) return terminal(s, false);
    const key = m.keyOf(s),
      known = memo.get(key);
    if (known) return known;
    let best: Branch = allowed(s) ? terminal(s, true) : null;
    let classic = 0;
    for (const code of m.moves(s)) {
      const candidate = solve(m.step(s, code).next);
      classic = Math.max(classic, candidate.classic);
      if (better(candidate, best)) best = { ...candidate, code };
    }
    const result = { ...best, classic };
    memo.set(key, result);
    return result;
  }
  const compact = (b: Branch) => ({
    score: b.score,
    hp: b.end.hp,
    power: b.end.power,
    turn: b.end.turn,
    outcome: b.score < 0 ? 'Поражение' : b.end.foe ? 'Отступление' : 'Победа',
  });
  const root = solve(start);
  const steps = [];
  let s = start;
  while (!m.over(s)) {
    const best = solve(s);
    // Для разбора сохраняем лучший итог ПОСЛЕ каждого альтернативного первого действия.
    const options = m.moves(s).map((c) => {
      const { hit, next } = m.step(s, c);
      return { c, hit, ...compact(solve(next)) };
    });
    if (allowed(s)) options.push({ c: RETREAT, hit: 0, ...compact(terminal(s, true)) });
    const chosen = options.find((o) => o.c === best.code);
    const others = options.filter((o) => o !== chosen).sort((a, b) => b.score - a.score);
    const alternative =
      others
        .filter((o) => o.hit > chosen.hit && o.score < chosen.score)
        .sort((a, b) => b.hit - a.hit)[0] ||
      others.find((o) => o.score < chosen.score) ||
      others[0];
    const genes = m.geneImpact(s, best.code);
    if (best.code === RETREAT && !best.classic) {
      // Даже при отходе показываем ограничения, исключившие приказы на этом ходу.
      for (let j = 0; j < team.length; j++)
        if (s.hp[j] && !m.moves(s).some((c) => c >= 0 && unitIndex(c) === j)) {
          const why = m.reason(s, j, 0);
          if (why) genes.push(names[team[j].n] + ' · ' + why);
        }
    }
    // Для каждой ветви сохраняем только цепочку кодов из уже найденной политики.
    // Дерево расчёта не попадает в localStorage.
    const branches = options.map((o) => {
      const route = [o.c];
      if (o.c !== RETREAT) {
        let cursor = m.step(s, o.c).next;
        while (!m.over(cursor)) {
          const action = solve(cursor).code;
          route.push(action);
          if (action === RETREAT) break;
          cursor = m.step(cursor, action).next;
        }
      }
      return { ...o, route };
    });
    steps.push({ turn: s.turn, chosen, alternative, genes, branches });
    if (best.code === RETREAT) break;
    s = m.step(s, best.code).next;
  }
  memo.clear();
  return { start, steps, best: root.classic, final: compact(root) };
}
