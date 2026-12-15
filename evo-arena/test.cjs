const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const js = fs.readFileSync(__dirname + '/public/game.js', 'utf8');
const ctx = vm.createContext({ document: { addEventListener() {} }, assert, console });
const end = js.lastIndexOf('restore();');
assert(end > 0);
vm.runInContext(js.slice(0, end), ctx);
function verifyGame() {
  freshDB();
  assert.deepEqual(
    party().map((p) => p.n),
    [0, 1, 2],
  );
  assert.deepEqual(party().map(skill), [2, 0, 1]);
  const team = [0, 1, 2].map(recruit);
  for (const [hp, expected] of [
    [112, 22],
    [275, 55],
    [340, 68],
    [505, 101],
  ]) {
    const rules = rulesFor(team, { ...encounter(0, 'boss'), hp, pattern: [15, 0] });
    const state = rules.fresh();
    assert.equal(rules.step({ ...state, foe: 50 }, 1).next.foe, 50 + expected);
    assert.equal(rules.step({ ...state, foe: hp - 1 }, 1).next.foe, hp);
    assert.equal(rules.step({ ...state, foe: 1 }, 0).next.foe, 0);
    const ban = rulesFor([{ ...team[0], skill: 7 }], { ...encounter(0, 'boss'), hp, pattern: [15, 0] });
    const move = ban.step({ ...ban.fresh(), foe: 90 }, 3);
    assert.equal(move.next.foe, 90 - move.hit);
  }
  const fight = (...pattern) => rulesFor(team, { ...encounter(0, 'boss'), pattern });
  assert.equal(new Set(scripts.flat()).size, 16);
  let m = fight(1, 10, 3, 0),
    s = m.fresh(),
    x = m.step(s, 1).next;
  assert.deepEqual(s.hp, x.hp);
  assert.equal(s.foe, x.foe);
  assert.equal(x.cd, 2);
  assert(!m.moves(x).includes(0));
  assert(!m.moves(x).includes(5));
  x = m.step(x, 4).next;
  assert(m.moves(x).every((c) => c >> 2 === 1));
  x = m.step(x, 4).next;
  assert.equal(x.ice[1], 2);
  assert(!m.moves(x).includes(4));
  assert.deepEqual(m.moves({ ...x, ice: [2, 2, 2] }), [-1]);
  assert(m.over(m.step(x, -1).next));
  assert.equal(m.value(m.step(x, -1).next), 0);
  m = fight(12, 2, 1);
  s = m.fresh();
  assert.deepEqual(m.step(s, 3).next.hp, s.hp);
  assert(m.step(s, 1).next.hp[1] < s.hp[1]);
  assert.equal(m.step({ ...s, foe: 1 }, 0).next.hp[0], s.hp[0]);
  const dead = m.step({ ...s, hp: [1, 1, 1] }, 0).next;
  assert(m.over(dead));
  assert.equal(m.value(dead), 0);
  m = rulesFor(team, { ...encounter(0, 'boss'), hp: 100, pattern: [1, 7, 0] });
  function brute(x) {
    return m.over(x) ? m.value(x) : Math.max(...m.moves(x).map((c) => brute(m.step(x, c).next)));
  }
  assert.equal(m.solve(m.fresh()), brute(m.fresh()));
  let losses = 0;
  for (let q = 0; q < 4; q++) {
    const t = [0, 0, 1, 2][q];
    const group = team.map((p, i) =>
      creature(kinds[t][i], profile(skill(p), t), p.dna, undefined, skill(p)),
    );
    // Передышка Пастыря льда теперь возвращает 68 HP. Проверяем оба маршрута.
    if (q === 1) {
      const plain = rulesFor(group, encounter(q, 'boss'));
      assert.equal(plain.solve(plain.fresh()), 0);
    }
    m = rulesFor(group, encounter(q, 'boss', q === 1 ? 8 : 0));
    if (q === 3) {
      const initial = rulesFor(team, encounter(q, 'boss', 8));
      assert.equal(initial.solve(initial.fresh()), 0);
    }
    s = m.fresh();
    const best = m.solve(s),
      original = JSON.stringify(s);
    assert(best > WIN);
    assert(best >= m.path(s, true).v);
    if (!m.path(s, true).v) losses++;
    for (const c of m.path(s).route) {
      assert(m.moves(s).includes(c));
      s = m.step(s, c).next;
      assert.equal(m.solve(s), best);
    }
    assert.equal(m.value(s), best);
    assert.equal(JSON.stringify(m.fresh()), original);
  }
  assert(losses > 0);
  // Перебираем билеты розыгрыша, включая обе границы редких классов.
  const random = Math.random;
  try {
    for (let t = 0; t < 3; t++) {
      const expected = [
        [1, 1, 1, 0, 0, 0, 0, 0],
        [1, 1, 1, 0, 1, 1, 0, 1],
        [16, 16, 16, 2, 16, 16, 2, 16],
      ][t];
      const count = Array(8).fill(0);
      for (let j = 0; j < sum(expected); j++) {
        Math.random = () => (j + 0.5) / sum(expected);
        const role = rollRole(t);
        count[role]++;
        for (const n of kinds[t]) assert.equal(creature(n, [100, 20, 10, 5], emptyDNA()).skill, role);
        const p = prize([0, 2, 3][t]);
        assert.equal(rank(p.n), t);
        assert.equal(skill(p), role);
      }
      assert.deepEqual(count, expected);
    }
  } finally {
    Math.random = random;
  }
  assert.throws(() => creature(0, profile(3, 0), emptyDNA(), undefined, 3));
  assert.throws(() => creature(10, profile(6, 1), emptyDNA(), undefined, 6));
  const trio = [0, 1, 2].map(recruit);
  for (let id = 0; id < 8; id++) {
    trio[0].skill = id;
    trio[1].skill = id;
    const reward = prize(0);
    const basis = profile(skill(reward), 0);
    reward.g.forEach((v, j) => assert(Math.abs(v - basis[j]) <= basis[j] * 0.08 + 0.5));

    const level = minimumTier(id);
    const pair = kinds[level]
      .slice(0, 2)
      .map((n) => creature(n, profile(id, level), emptyDNA(), undefined, id));
    assert.equal(offspring(pair, 0, level, kinds[level][2], true).skill, id);
    if (level > 0) assert.throws(() => offspring(pair, 0, 0, 1, true));
    const rules = rulesFor(trio, { ...encounter(0, 'boss'), pattern: [1, 0, 3] });
    const t = rules.fresh();
    t.hp[0] = 78;
    t.tired[1] = 2;
    if (id === 3) {
      assert(!rules.moves(t).includes(3));
      t.hp[1] = 0;
    }
    assert(rules.moves(t).includes(3));
    const { next: y, hit } = rules.step(t, 3);
    assert(y.used & 1);
    if (id === 3) {
      assert.equal(y.hp[1], 28);
      assert.equal(hit, 0);
    }
    if (id === 4) assert.equal(hit, 46);
    if (id === 5) assert.equal(y.poison, 4);
    if (id === 6) assert.deepEqual(y.tired, [0, 0, 0]);
    if (id === 7) {
      assert.equal(y.hp[0], 78);
      assert(!rulesFor(trio, encounter(0, 'boss')).moves(t).includes(3));
    }
    assert(Number.isFinite(rules.solve(t)));
  }

  assert(!compatible(team[0], team[1]));
  assert(!compatible(team[0], team[0]));
  assert.throws(() => offspring(team.slice(0, 2), 0, 0, 1, true));
  const other = creature(10, profile(2, 1), team[1].dna, undefined, 2);
  assert(compatible(team[0], other));
  const pair = [team[0], other];
  for (let i = 0; i < 6; i++) {
    const child = offspring(pair, i, 0, 0, true);
    assert.equal(child.gen, 1);
    assert(!('uses' in child));
    assert.equal(child.skill, 2);
    assert.deepEqual(child.origin.raw, profile(2, 0));
    assert.equal(child.dna.length, 33);
    assert(child.dna.every((n) => n >= 0 && n <= 2));
    assert.deepEqual(child.origin.inherited[9], [1, 0]);
  }
  const healer = rulesFor(team, { ...encounter(0, 'boss'), pattern: [6, 0] });
  const burned = healer.fresh([90, 0, 50]);
  burned.burn = [2, 0, 2];
  const healed = healer.step(burned, 11);
  assert.equal(healed.hit, 0);
  assert.deepEqual(healed.next.hp, [137, 0, 76]);
  assert.deepEqual(healed.next.burn, [0, 0, 0]);
  assert.deepEqual(burned.hp, [90, 0, 50]);
  for (const [gene, k] of [
    [27, 12],
    [28, 13],
    [29, 0],
    [30, 0],
    [31, 3],
    [32, 14],
  ]) {
    const fighter = recruit(1);
    fighter.dna = emptyDNA();
    const run = () => {
      const r = rulesFor([fighter], { ...encounter(0, 'boss'), pattern: [k, 0] });
      return r.step(r.fresh([40]), 0);
    };
    const a = run();
    fighter.dna[gene] = 2;
    const z = run();
    if (gene < 29) assert(z.next.hp[0] > a.next.hp[0]);
    if (gene === 29) assert(z.hit > a.hit);
    if (gene === 30) assert(z.hit < a.hit);
    if (gene === 31) assert(z.next.hp[0] < a.next.hp[0]);
    if (gene === 32) assert.equal(z.next.mute[0], 4);
  }
  assert.equal(kinRisk(0), 0);
  assert.equal(kinRisk(1), 75);
  const family = [recruit(0), recruit(0)];
  family[1].family = [[family[0].uid]];
  const oldRand = Math.random;
  try {
    Math.random = () => 0.2;
    const child = offspring(family, 0, 0, 1, true);
    assert(child.origin.defects.length > 0);
    assert(child.origin.defects.every((j) => active(child, j) && flaw(j)));
  } finally {
    Math.random = oldRand;
  }
  console.log('OK · Bellman, 4 bosses, 16 attacks, statuses, 6 inheritance schemes, 8 classes');
}
vm.runInContext('(' + verifyGame.toString() + ')()', ctx);
