const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const js = fs.readFileSync(__dirname + '/public/game.js', 'utf8');
const ctx = vm.createContext({ document: { addEventListener() {} }, assert, console });
const end = js.lastIndexOf('restore();');
assert(end > 0);
vm.runInContext(js.slice(0, end), ctx);
// Фиксированные значения для изолированных проверок урона и лечения.
vm.runInContext('function profile(i){return [[24,9,6,1],[27,8,7,1],[37,7,4,3]][i].slice()}', ctx);
function verifyGame() {
  freshDB();
  assert.equal(db.list.length, 12);
  for (const k of [0, 1, 2]) assert.equal(db.list.filter((p) => skill(p) === k).length, 4);
  assert(db.list.every((p) => p.gen === 0 && activeList(p).filter((j) => !flaw(j)).length === 1));
  assert.deepEqual(party().map(skill), [2, 0, 1]);
  const recruit = (n) => {
    const role = [2, 0, 1][n],
      dna = emptyDNA();
    dna[[9, 0, 19][n]] = 2;
    return creature(n, profile(role), dna, role);
  };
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
  assert.throws(() => creature(0, profile(0), emptyDNA(), 3));
  for (const role of [0, 1, 2]) {
    const row = [founder(role, 9, true), founder(role, 0, true)];
    const child = offspring(row, 0);
    assert.equal(skill(child), role);
    const m = rulesFor(row, { ...encounter(0, 'boss'), pattern: [1, 0, 3] });
    const s = m.fresh();
    assert(m.moves(s).includes(3));
    assert(m.step(s, 3).next.used & 1);
    assert.equal(m.solve(s), m.path(s).v);
  }
  assert(compatible(team[0], team[1]));
  assert(!compatible(team[0], team[0]));
  assert([0, 2].includes(skill(offspring(team.slice(0, 2), 0))));
  const other = creature(10, profile(2), team[1].dna, 2);
  assert(compatible(team[0], other));
  const pair = [team[0], other];
  for (let i = 0; i < 6; i++) {
    const child = offspring(pair, i);
    assert.equal(child.gen, 1);
    assert.equal(child.breeds, 2);
    assert.equal(child.skill, 2);
    assert.deepEqual(child.origin.raw, profile(2, 0));
    assert.equal(child.dna.length, features.length);
    assert(child.dna.every((n) => n >= 0 && n <= 2));
    assert.deepEqual(child.origin.inherited[9], [1, 0]);
  }
  const healer = rulesFor(team, { ...encounter(0, 'boss'), pattern: [6, 0] });
  const burned = healer.fresh([20, 0, 12]);
  burned.burn = [2, 0, 2];
  const healed = healer.step(burned, 11);
  assert.equal(healed.hit, 0);
  assert.deepEqual(healed.next.hp, [32, 0, 21]);
  assert.deepEqual(healed.next.burn, [0, 0, 0]);
  assert.deepEqual(burned.hp, [20, 0, 12]);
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
      return r.step(r.fresh([11]), 0);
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
  assert.equal(relation(...pair).risk, 0);
  const family = [recruit(0), recruit(0)];
  family[1].family = [[family[0].uid]];
  const oldRand = Math.random;
  try {
    Math.random = () => 0.2;
    const child = offspring(family, 0);
    assert(child.origin.defects.length > 0);
    assert(child.origin.defects.every((j) => active(child, j) && flaw(j)));
  } finally {
    Math.random = oldRand;
  }
  console.log(
    'OK · Bellman, 4 bosses, 16 attacks, statuses, 6 inheritance schemes, 3 active abilities',
  );
}
vm.runInContext('(' + verifyGame.toString() + ')()', ctx);

function verifyStrategy() {
  freshDB();
  assert.equal(features.length, 60);
  assert.equal(effects.length, features.length);
  assert.equal(geneIcons.length, features.length);
  assert.equal(classes.length, 3);
  const fighter = (role, ...genes) => {
    const dna = emptyDNA();
    for (const j of genes) dna[j] = 2;
    return creature(0, profile(role), dna, role, Math.max(0, genes.length - 1));
  };
  const fight = (team, pattern, hp = 900) =>
    rulesFor(team, { ...encounter(0, 'boss'), hp, pattern });
  const team = party(),
    model = fight(team, [1, 7, 0], 100),
    start = model.fresh();
  function brute(s) {
    const win = !s.foe && s.hp.some(Boolean);
    if (!win && model.over(s)) return -1;
    const lost = team.length - s.hp.filter(Boolean).length;
    const value =
      (win ? [1000, 750, 400] : [500, 250, 100])[lost] +
      Math.round((90 * sum(s.hp)) / sum(start.hp)) +
      (win ? s.power : 0);
    return Math.max(value, ...model.moves(s).map((c) => brute(model.step(s, c).next)));
  }
  const plan = planBattle(model, team, start);
  assert.equal(plan.final.score, brute(start));
  assert.equal(plan.best, model.solve(start));
  for (const branch of plan.steps[0].branches) {
    let state = start;
    for (const action of branch.route) {
      if (action === RETREAT) {
        assert(model.canRetreat(state));
        break;
      }
      assert(model.moves(state).includes(action));
      state = model.step(state, action).next;
    }
    assert.deepEqual(state.hp, branch.hp);
    assert.equal(state.turn, branch.turn);
  }
  // Две неизбежные потери: победа достижима, но Беллман уводит отряд.
  const fragile = [0, 1, 2].map(() => fighter(0, 33, 34));
  const trap = fight(fragile, [1, 1, 0], 38);
  const retreat = planBattle(trap, fragile, trap.fresh([5, 5, 5]));
  assert(retreat.best > 0);
  assert.equal(retreat.steps[0].chosen.c, RETREAT);
  const fire = (genes) => {
    const row = [fighter(0, ...genes)],
      m = fight(row, [2, 0], 22);
    return planBattle(m, row, m.fresh([8]));
  };
  assert.equal(fire([]).final.outcome, 'Отступление');
  assert.equal(fire([0]).final.outcome, 'Победа');
  assert(fire([0]).steps[0].genes.some((s) => s.includes(features[0])));
  let m = fight([fighter(0, 33, 34)], [1, 1]);
  assert.deepEqual(m.moves({ ...m.fresh(), power: 2 }), [0, 3]);
  m = fight([fighter(0, 37)], [0, 0]);
  assert.deepEqual(m.moves(m.step(m.fresh(), 0).next), [0]);
  assert(m.moves(m.step(m.fresh(), 3).next).includes(0));
  m = fight([fighter(1, 38), fighter(0)], [1, 1]);
  assert.deepEqual(
    m.moves(m.fresh([21, 6])).filter((c) => c < 4),
    [1, 3],
  );
  m = fight([fighter(1, 36), fighter(0)], [6, 0]);
  assert.deepEqual(m.step(m.fresh([12, 12]), 3).next.hp, [21, 12]);
  m = fight([fighter(0), fighter(0, 35), fighter(0, 39)], [1, 0, 1]);
  const after = m.step(m.fresh([10, 20, 20]), 0).next;
  assert.equal(m.reason(after, 1, 0), 'Паника');
  assert.equal(m.step(after, 8).hit, 13);
  assert.equal(m.step(after, 8).next.panic, 0);
  m = fight([fighter(0, 40)], [6, 0]);
  assert.equal(m.step(m.fresh([15]), 1).next.hp[0], 17);
  m = fight([fighter(0, 41)], [1, 2]);
  assert.equal(m.step(m.fresh(), 1).hit, 7);
  m = fight([fighter(0), fighter(2, 42, 10)], [1, 0]);
  const rescue = m.step(m.fresh([5, 10]), 0).next;
  assert.deepEqual(rescue.hp, [5, 1]);
  assert.equal(rescue.sacrifice, 2);
  assert.equal(rescue.ghost, 2);
  m = fight([fighter(2, 43, 0), fighter(0)], [0, 2, 1]);
  const intercept = m.step(m.step(m.fresh(), 1).next, 4);
  assert.equal(intercept.target, 0);
  assert.deepEqual(intercept.next.hp, [37, 24]);
  assert(intercept.immune);
  m = fight([fighter(0, 44), fighter(2)], [1, 0]);
  assert.deepEqual(m.step(m.fresh(), 0).next.hp, [16, 29]);
  m = fight([fighter(0, 45)], [2, 2]);
  const charged = { ...m.fresh(), power: 2 };
  assert(m.moves(charged).includes(12));
  assert(!m.moves({ ...charged, mute: [1] }).includes(12));
  const cast = m.step(charged, 12);
  assert(cast.cancelled);
  assert.equal(cast.next.power, 1);
  assert.equal(cast.next.burn[0], 0);
  assert(!m.moves(cast.next).includes(12));
  assert.equal(m.actor(charged, 12), 0);
  // Дуэльные эффекты не требуют второго бойца.
  m = fight([fighter(0, 19)], [1, 0]);
  assert.equal(m.step(m.fresh([10]), 1).next.hp[0], 14);
  m = fight([fighter(0, 43)], [1, 0]);
  assert.equal(m.step(m.step(m.fresh(), 1).next, 0).hit, 13);
  m = fight([fighter(0, 42)], [1, 1]);
  assert.equal(m.step(m.fresh(), 0).next.hp[0], 16);
  m = fight([fighter(0, 23)], [6, 0]);
  assert.deepEqual(m.moves(m.step({ ...m.fresh(), power: 2 }, 2).next), [-1]);
  m = fight([fighter(0, 35)], [1, 0]);
  assert.deepEqual(m.moves(m.step(m.fresh(), 0).next), [-1]);
  const single = (g) => fight([fighter(0, g)], [0, 0, 0, 0, 0]);
  for (let g = 46; g < 60; g++) {
    const r = single(g),
      s = r.fresh();
    switch (g) {
      case 46:
        assert(r.step({ ...s, turn: 2 }, 0).immune);
        break;
      case 47:
        assert.equal(r.step({ ...s, turn: 1 }, 0).next.hp[0], 22);
        break;
      case 48:
        assert.equal(r.step({ ...s, turn: 4 }, 0).hit, 14);
        break;
      case 49:
        assert.equal(r.step({ ...s, foe: 1, hp: [10] }, 0).next.hp[0], 15);
        break;
      case 50:
        assert.equal(s.hp[0], 17);
        assert.equal(r.step(s, 0).hit, 13);
        break;
      case 51:
        assert.equal(r.step(s, 0).next.hp[0], 22);
        break;
      case 52:
        assert.equal(r.step(s, 0).next.hp[0], 17);
        break;
      case 53:
        assert.equal(r.step({ ...s, hp: [10] }, 1).next.power, 1);
        break;
      case 54:
        assert.equal(r.step(s, 0).hit, 12);
        break;
      case 55:
        assert.equal(r.step(s, 0).hit, 11);
        break;
      case 56:
        assert.equal(r.step({ ...s, turn: 4 }, 0).hit, 18);
        break;
      case 57:
        assert.equal(r.step(s, 0).hit, 6);
        break;
      case 58:
        assert.equal(r.step(s, 1).next.cd, 3);
        break;
      case 59:
        assert.equal(r.step({ ...s, hp: [10] }, 0).next.hp[0], 3);
        break;
    }
  }
  const source = [fighter(0, 0)];
  const enemy = { ...encounter(0, 'boss'), hp: 22, pattern: [2, 0] };
  const sim = rulesFor(source, enemy);
  const policy = planBattle(sim, source, sim.fresh([8]));
  const snapshot = JSON.stringify(source);
  const comparison = geneTrial(source, { enemy, policy }, 0, 0);
  assert.equal(comparison.plan.final.outcome, 'Отступление');
  assert.equal(policy.final.outcome, 'Победа');
  assert.equal(JSON.stringify(source), snapshot);
  const oldRand = Math.random;
  try {
    Math.random = () => 0.5;
    const pair = [fighter(2, 33, 43, 45), fighter(2, 33, 43, 45)];
    const child = offspring(pair, 0);
    for (const gene of [33, 43, 45]) assert(active(child, gene));
    const r = fight([child], [0, 2]);
    assert(!r.moves(r.fresh()).includes(1));
  } finally {
    Math.random = oldRand;
  }
  console.log('OK · Bellman vs exhaustive search, 60 traits, inheritance and combat interactions');
}
vm.runInContext('(' + verifyStrategy.toString() + ')()', ctx);

function verifyCampaign() {
  freshDB();
  // Тестируем реальные обработчики селекции, без зависимости от разметки.
  const prev = [render, popup];
  render = () => {};
  popup = () => {};
  globalThis.confirm = () => true;
  globalThis.window = { scrollTo() {} };
  view = 'coven';
  parents = [1, 2];
  stage = 2;
  breed();
  assert.equal(db.list.length, 13);
  assert.equal(db.essence, 4);
  assert.equal(findPet(1).breeds, 1);
  assert.equal(relation(findPet(1), findPet(13)).risk, 75);
  assert.equal(db.squad[0], 1);
  parents = [1, 2];
  stage = 2;
  breed();
  assert.equal(db.list.length, 12);
  assert.equal(db.essence, 3);
  assert.equal(relation(findPet(13), findPet(14)).risk, 75);
  assert(!findPet(1) && !findPet(2));
  assert.equal(db.squad[0], 14);
  assert.equal(findPet(13).gen, 1);
  assert.deepEqual(findPet(13).family[0], [1, 2]);
  assert.equal(db.journal.length, 2);
  parents = [13, 14];
  stage = 2;
  breed();
  assert.equal(findPet(15).origin.kin.risk, 75);
  const x = { family: [[1, 2], [4], [5]] },
    y = { family: [[1, 3], [6], [7]] };
  assert.equal(relation(x, y).risk, 50);
  y.family = [[8, 3], [4], [7]];
  assert.equal(relation(x, y).risk, 25);
  y.family = [[8, 3], [6], [5]];
  assert.equal(relation(x, y).risk, 10);
  db.essence = 0;
  parents = [13, 14];
  stage = 2;
  breed();
  assert.equal(db.journal.length, 3);
  freshDB();
  while (db.list.length < 24) db.list.push(founder(1, 0, true));
  parents = [1, 2];
  view = 'coven';
  stage = 2;
  breed();
  assert.equal(view, 'overflow');
  assert.equal(db.list.length, 25);
  dismiss(25);
  assert.equal(db.list.length, 24);
  assert.equal(db.pending.length, 0);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(potential), [1, 2, 3, 4, 5, 5]);
  const multi = founder(0, 0, true);
  multi.dna.fill(2);
  for (let gen = 0; gen < 7; gen++) {
    multi.gen = gen;
    assert.equal(activeList(multi).filter((k) => !flaw(k)).length, potential(gen));
    assert.equal(activeList(multi).filter(flaw).length, defectGenes.length);
  }
  freshDB();
  function result(type, hp) {
    const t = { round: db.round, type, hp, team: party() };
    resolveBattle(t);
    resolveBattle(t);
    return t;
  }
  const first = result('Победа', [10, 10, 10]);
  assert.equal(first.loot.length, 9);
  assert(!findPet(1).wounded);
  db.squad = [];
  db.squad.push(2);
  result('Отступление', [10]);
  assert(!findPet(1).wounded);
  assert.equal(db.resolve, 2);
  assert.equal(db.round, 3);
  result('Поражение', [0]);
  assert(findPet(2).wounded);
  assert.equal(db.resolve, 0);
  assert(db.ended);
  freshDB();
  const hold = rulesFor(party(), enemyAt(7));
  assert(!hold.canRetreat(hold.fresh()));
  assert(hold.canRetreat({ ...hold.fresh(), foe: 1 }));
  assert(!hold.canRetreat({ ...hold.fresh(), foe: 1, chain: true }));
  // Одна воспроизводимая кампания. Берём родителей только из популяции и реальных наград.
  const oldRand = Math.random;
  Math.random = () => 0.35;
  freshDB();
  const gifts = [];
  const cross = (a, b) => {
    assert(a && b && a.uid !== b);
    parents = [a.uid, b.uid];
    view = 'coven';
    stage = 2;
    scheme = 0;
    breed();
    assert.equal(!!findPet(a.uid), a.breeds > 0);
    assert.equal(!!findPet(b.uid), b.breeds > 0);
    const newborn = db.list.at(-1);
    while (db.pending.length)
      dismiss(
        db.list.find(
          (p) =>
            p !== newborn &&
            !gifts.includes(p) &&
            !db.squad.includes(p.uid) &&
            p.uid !== 1 &&
            p.gen === 0,
        ).uid,
      );
    return db.list.at(-1);
  };
  const branchA = cross(findPet(5), findPet(6));
  const branchB = cross(findPet(7), findPet(8));
  let hero = cross(branchA, branchB);
  const frost = rulesFor([hero], enemyAt(5));
  assert.equal(planBattle(frost, [hero], frost.fresh()).final.outcome, 'Отступление');

  let helper = findPet(9);
  for (let i = 0; i < 12; i += 3) {
    if (i === 3 || i === 6) hero = cross(hero, gifts[i - 1]);
    if (i === 9) {
      helper = cross(cross(gifts[8], gifts[7]), gifts[0]);
      helper = cross(cross(helper, gifts[3]), gifts[6]);
    }
    db.squad = [];
    for (const p of [hero, helper, findPet(1)]) selectMember(p.uid);
    const lineup = party(),
      d = planDungeon(lineup, i);
    assert.equal(d.type, 'Победа', 'Район ' + i);
    assert.equal(d.battles.length, 3);
    const hp = lineup.map((p) => p.v[0]);
    for (const b of d.battles) {
      assert.deepEqual(b.before, hp);
      assert.equal(b.policy.start.hp[0], hp[b.slot]);
      const m = rulesFor([lineup[b.slot]], b.enemy);
      let state = m.fresh([hp[b.slot]]);
      for (const step of b.policy.steps) {
        assert(m.moves(state).includes(step.chosen.c));
        state = m.step(state, step.chosen.c).next;
      }
      assert.equal(state.foe, 0);
      hp[b.slot] = state.hp[0];
    }
    assert.deepEqual(hp, d.hp);
    assert.equal(d.score, 3000 + sum(hp));
    const balance = db.essence;
    const t = result('Победа', hp);
    assert.equal(db.essence, balance + [4, 5, 6, 0][i / 3]);
    assert.equal(t.loot.length, 9);
    for (const j of [0, 2, 5]) gifts.push(findPet(t.loot[j].uid));
    assert(t.loot.every((p) => p.gen === 0 && activeList(p).filter((g) => !flaw(g)).length === 1));
    while (db.pending.length)
      dismiss(db.list.find((p) => !gifts.includes(p) && !db.squad.includes(p.uid)).uid);
    assert(db.list.length <= 24);
  }
  Math.random = oldRand;
  assert.equal(db.round, 12);
  assert(db.ended);
  assert.equal(db.history.length, 4);
  [render, popup] = prev;
  console.log('OK · G0–G4, roster, injuries, retreat, capacity, 12 encounters and campaign end');
}
vm.runInContext('(' + verifyCampaign.toString() + ')()', ctx);

function verifySelectionBudget() {
  const random = Math.random;
  let seed = 9147;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try {
    freshDB();
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(generationCap), [30, 35, 39, 42, 44, 45, 45]);
    for (const g of foundation) {
      assert.equal(statBudget(g), 30);
      assert(
        g[0] >= 18 &&
          g[0] <= 39 &&
          g[1] >= 5 &&
          g[1] <= 12 &&
          g[2] >= 3 &&
          g[2] <= 10 &&
          g[3] >= 1 &&
          g[3] <= 5,
      );
    }
    const dna = emptyDNA();
    dna[0] = dna[1] = dna[2] = 2;
    const noBonus = creature(1, [30, 8, 6, 3], dna, 1, 2);
    assert.deepEqual(noBonus.g, noBonus.v);
    const picks = new Set();
    let low = 0,
      high = 0,
      optimal = 0,
      poor = 0;
    for (let j = 0; j < 1000; j++) {
      const a = founder(0, 0, true),
        b = founder(2, 1, true);
      assert.equal(statBudget(a.g), 30);
      assert.equal(statBudget(b.g), 30);
      const order = [0, 1, 2, 3, 4, 5].sort(
        (i, k) => statBudget(inheritedStats([a, b], i)) - statBudget(inheritedStats([a, b], k)),
      );
      optimal += statBudget(offspring([a, b], order[5]).g);
      poor += statBudget(offspring([a, b], order[0]).g);
      let parent = a;
      for (let gen = 1; gen <= 6; gen++) {
        const c = offspring([parent, b], rnd(6)),
          budget = statBudget(c.g);
        assert.equal(c.gen, gen);
        assert.equal(budget, Math.min(c.origin.beforeCap, generationCap(gen)));
        assert(c.g.every((n) => n > 0 && Number.isInteger(n)));
        assert(c.origin.growth >= 5 && c.origin.growth <= 10);
        assert.equal(skill(c), skill([parent, b][c.origin.source]));
        if (gen === 1) {
          picks.add(skill(c));
          low += +(budget < 30);
          high += +(budget > 30);
        }
        parent = c;
      }
    }
    assert.equal(picks.size, 2);
    assert(low > 0 && high > 0 && optimal > poor);
    console.log(
      'OK · 6000 descendants, first generation weaker/stronger',
      low,
      high,
      'mean high/low scheme',
      optimal / 1000,
      poor / 1000,
    );
  } finally {
    Math.random = random;
  }
}
vm.runInContext('(' + verifySelectionBudget.toString() + ')()', ctx);
