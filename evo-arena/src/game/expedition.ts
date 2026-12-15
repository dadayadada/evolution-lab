function startTrip(train = false) {
  if (!db.squad.length) return note('Выбери бойца');
  parents = [];
  practice = train;
  site = 0;
  const team = copy(party());
  session = {
    team,
    hp: team.map((x) => x.v[0]),
    q: chapter,
    path: [0],
    node: 0,
    bonus: 0,
    ash: 0,
    loot: [],
    souls: 0,

    battles: [],
  };
  if (!train) db.trip = session;
  if (train) beginFight(encounter(chapter, 'boss'));
  else navTrip('map');
}
function navTrip(k) {
  view = k;
  render();
  window.scrollTo(0, 0);
}
function beginFight(e: Encounter, start?: Fight) {
  const t = session;
  model = rulesFor(t.team, e);
  t.fightNode = t.node;
  t.enemy = e;
  t.s = start || model.fresh(t.hp);
  t.trail = [];
  t.plans = {};
  t.saved = null;
  t.seen = {};
  unit = model.actor(t.s, model.moves(t.s)[0]);
  planning = -1;
  navTrip('road');
}
function leavePractice() {
  if (!practice) return;
  practice = false;
  session = null;
  chapter = db.chapter;
  navTrip('home');
}
function act(c: number) {
  const t = session,
    s = room();
  if (view !== 'road' || !model.moves(s).includes(c)) return;
  t.trail.push({ s, c });
  t.s = model.step(s, c).next;
  t.hp = t.s.hp.slice();
  if (model.over(t.s)) return settleBattle();
  const codes = model.moves(t.s),
    plan = t.plans[t.s.turn];
  // Усталость ограничивает приёмы, но сама по себе не меняет выбранного бойца.
  if (codes.includes(plan)) unit = model.actor(t.s, plan);
  else if (!t.s.hp[unit] || codes[0] === -1) unit = model.actor(t.s, codes[0]);
  planning = -1;
  render();
}
function undo() {
  if (!practice || !session.trail.length) return;
  const prev = session.trail.pop();
  session.s = prev.s;
  session.hp = prev.s.hp.slice();
  unit = model.actor(prev.s, prev.c);
  session.seen = {};
  planning = -1;
  navTrip('road');
}
function settleBattle() {
  const t = session,
    s = room(),
    initial = t.trail[0].s,
    actual = model.value(s);
  const best = model.solve(initial);
  const grade = !actual
    ? '—'
    : actual === best
      ? 'S'
      : best - actual < 320
        ? 'A'
        : best - actual < 800
          ? 'B'
          : 'C';
  const b = {
    enemy: t.enemy,
    trail: t.trail,
    actual,
    best,
    grade,
    optimal: model.path(initial).route,
    greedy: model.path(initial, true),
    scores: t.trail.map(({ s, c }) => [model.solve(s), model.solve(model.step(s, c).next)]),
  };
  if (practice) {
    t.battles = [b];
    t.type = actual ? 'Победа в тренировке' : 'Поражение в тренировке';
    return navTrip('report');
  }
  t.battles.push(b);
  if (!actual) {
    t.hp = t.hp.map(() => 0);
    return finishTrip('Поражение');
  }
  t.souls += soulsByNode[places[t.node][0]];
  if (!t.enemy.boss) {
    t.loot.push(prize(chapter));
    t.aftermath = true;
    t.note = 'Победа · ' + grade + ' · +1 существо';
    return navTrip('map');
  }
  const g = 'SABC'.indexOf(grade);
  if (db.open === chapter && chapter < 3) db.seals[dropTier[chapter]]++;
  db.open = Math.max(db.open, chapter + 1);
  if (!db.marks[chapter] || g < 'SABC'.indexOf(db.marks[chapter])) db.marks[chapter] = grade;
  for (let j = 0; j < 5 - g; j++) t.loot.push(prize(chapter));
  t.ash += Math.max(0, 2 - g);
  finishTrip('Победа');
}
function finishTrip(type: string) {
  const t = session;
  t.type = type;
  // HP принадлежит походу, коллекция остаётся в крепости.
  if (type === 'Поражение' || type === 'Бегство') {
    t.souls = 0;
    t.loot = [];
    t.ash = 0;
  } else {
    db.records[chapter] = Math.max(db.records[chapter], t.souls);
    db.ash += t.ash;
    t.loot.forEach((p) => storePet(p, true));
  }
  muster();
  db.trip = null;
  db.history.unshift(t);
  db.history.length = Math.min(10, db.history.length);
  navTrip('report');
}
function replay(i, j) {
  const b = session.battles[i],
    team = copy(session.team);
  practice = true;
  chapter = session.q;
  session = {
    team,
    q: chapter,
    hp: b.trail[j].s.hp,

    loot: [],
    souls: 0,
    battles: [],
    bonus: b.enemy.bonus,
  };
  beginFight(b.enemy, b.trail[j].s);
}
function describe(team, c) {
  return c < 0 ? 'Пропуск' : names[team[c >> 2].n] + ' · ' + actionName(team[c >> 2], c % 4);
}
function breakdown(t, b, i) {
  const first = b.scores.findIndex(([a, z]) => z < a),
    lost = b.scores.findIndex(([a, z]) => a >= WIN && z < WIN);
  const explain =
    first < 0
      ? b.best
        ? 'Лучший исход сохранён.'
        : 'Победа с таким составом и запасом HP недостижима.'
      : `Ход ${first + 1} · ${describe(t.team, b.trail[first].c)}. Проверь другой ход — ${describe(t.team, rulesFor(t.team, b.enemy).path(b.trail[first].s).route[0])}. ${lost >= 0 ? 'С хода ' + (lost + 1) + ' победа стала недостижимой.' : ''}`;
  return `<details ${i === t.battles.length - 1 ? 'open' : ''}><summary>${b.enemy.title} · ${b.grade}</summary>${msg(explain)}
 ${table(
   ['Стратегия', 'Результат', 'Ходы'],
   [
     ['Ты', b.actual, b.trail.map((z) => z.c)],
     ['Беллман', b.best, b.optimal],
     ['Жадный выбор', b.greedy.v, b.greedy.route],
   ].map(([k, v, codes]) => [
     k,
     result(v),
     '<details><summary>Посмотреть</summary>' +
       codes.map((c) => describe(t.team, c)).join(' → ') +
       '</details>',
   ]),
 )}
 ${table(
   ['Ход', 'Выбор', 'Доступный итог до', 'После', ''],
   b.trail.map(({ s, c }, j) => [
     j + 1,
     describe(t.team, c),
     result(b.scores[j][0]),
     result(b.scores[j][1]),
     btn('replay:' + i + ':' + j, 'Повтор'),
   ]),
 )}</details>`;
}
function resultArt(t, round = false) {
  const b = t.battles.at(-1),
    escape = !round && ['Бегство', 'Отступление'].includes(t.type);
  const win = !escape && b?.actual > 0;
  const title = escape ? 'Отступление' : win ? 'Победа' : 'Поражение';
  const sub = escape
    ? t.type === 'Бегство'
      ? 'Добыча осталась в подземелье'
      : 'Добыча доставлена в крепость'
    : win
      ? b.enemy.title + ' · Оценка ' + b.grade
      : (t.s?.hp.some(Boolean) ? 'Катаклизм · не хватило времени' : 'Отряд пал') +
        ' · ' +
        (practice ? 'Тренировка без потерь' : 'Потеряна только добыча');
  const art = win || escape ? t.team.filter((_, i) => t.hp[i]) : [];
  return `<section class="ending ${win ? 'victory' : escape ? 'escape' : 'defeat'}">${landscape()}<div class="resultText"><small>${realms[t.q]}　/　${round ? 'Бой ' + t.battles.length : practice ? 'Тренировка' : 'Конец похода'}</small><h1>${title}</h1><p>${sub}</p>${!practice && !round ? '<b>Все бойцы вернулись в крепость</b>' : ''}</div>
 <div class="resultArt">${art.length ? art.map((p) => pet(p.n)).join('') : pet(b?.enemy.art ?? t.team[0].n)}</div></section>`;
}
function aftermath() {
  const t = session,
    p = t.loot.at(-1);
  return (
    resultArt(t, true) +
    `<section class="spoils">${pet(p.n)}<div><small>Добыча · ${gift(p.n)}</small><h2>${names[p.n]}</h2>${classLabel(p, true)}${stats(p)}</div><div>${btn('returnMap', 'Продолжить поход →', 'gold')}${btn('exit', 'Выйти с добычей')}</div></section>${strip(t.team, t.hp)}`
  );
}
function report() {
  const t = session;
  return `${resultArt(t)}<div class="line"><h2>${practice ? 'Тренировка' : 'Итоги похода'}</h2>${practice ? btn('undo', 'Назад') + btn('leave', 'Выйти из тренировки') : btn('home', 'В крепость', 'gold') + btn('coven', 'Ковен')}</div>
 ${practice ? msg('Тренировка · коллекция не меняется') : `<h3>${icon('soul')} ${t.souls}　${icon('chest', 'Добыча')} ${t.loot.length}　${icon('ash')} ${t.ash}</h3>${strip(t.team, t.hp)}<div class="loot">${t.loot.map((x) => '<div>' + pet(x.n) + names[x.n] + '<br>' + classLabel(x) + '</div>').join('')}</div>`}
 <section><h2>Разбор боёв</h2>${t.battles.map((b, i) => breakdown(t, b, i)).join('') || 'Выход без боя'}</section>`;
}
function historyView() {
  return (
    '<h1>Хроника</h1>' +
    btn('journal', 'Журнал отбора') +
    table(
      ['Район', 'Отряд', 'Результат', ''],
      db.history.map((t, i) => [
        realms[t.q],
        t.team.map((p) => names[p.n]).join(' · '),
        t.type + ' · ' + t.souls + ' душ',
        btn('review:' + i, 'Разбор'),
      ]),
    )
  );
}
