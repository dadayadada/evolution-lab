let journal = [];
function recordChild(p) {
  const o = p.origin;
  if (!o?.sequence) return;
  const row = {
    id: o.sequence,
    q: o.area,
    parents: o.parents,
    rule: o.rule,
    n: p.n,
    g: p.v,
    baseline: Math.max(...o.scores),
    score: fitness(p, o.area),
  };
  journal = [row, ...journal.filter((x) => x.id !== row.id)].slice(0, 12);
}
function journalView() {
  popup(
    '<div class="stack"><div class="eyebrow">Ковен · последние 12 скрещиваний</div><h2>Журнал отбора</h2><p>Обе оценки относятся к району, выбранному при скрещивании. Сравнивай результаты в одинаковых условиях.</p>' +
      table(
        [
          '№ / район',
          'Пара / схема',
          'Потомок / HP · атака · скорость · броня',
          'Лучший родитель',
          'Потомок',
        ],
        journal.map((x) => [
          x.id + ' · ' + realms[x.q],
          x.parents.map((n) => names[n]).join(' × ') + '<br>' + schemeNames[schemes.indexOf(x.rule)],
          names[x.n] + '<br>' + genome(x.g),
          resultText(x.baseline),
          resultText(x.score),
        ]),
      ) +
      '</div>',
  );
}
const scores = new Map();
const genome = (g) => g.join(' · ');
function fitness(p, q = chapter) {
  const key = [q, ...p.v, p.power].join('/');
  if (!scores.has(key)) {
    const model = rulesFor(
      () => p,
      () => q,
      new Map(),
    );
    const v = model.solve(model.fresh());
    if (scores.size > 4000) scores.clear();
    scores.set(key, Number.isFinite(v) ? v : 0);
  }
  return scores.get(key);
}
const resultText = (v) => (v ? value(v) : 'Нет победы');
const rating = (p) => resultText(fitness(p));
const comparison = (x, y) =>
  x === y ? 'На уровне лучшего родителя' : x > y ? 'Лучше обоих родителей' : 'Слабее лучшего родителя';
const asPct = (x) =>
  x <= 0
    ? '0%'
    : x >= 1 - 1e-9
      ? '100%'
      : x < 0.0001
        ? '<0,01%'
        : x > 0.9999
          ? '>99,99%'
          : +(100 * x).toFixed(2) + '%';
function possibilities(pair) {
  const lineage = pair.map((p) => p.power),
    mut = chance(lineage) / 100,
    available = lineage.filter(Boolean);
  const powersPool = available.length ? available : powerKeys;
  const powerOdds = new Map([[null, 1 - mut]]);
  for (const key of powersPool) powerOdds.set(key, (powerOdds.get(key) || 0) + mut / powersPool.length);
  const out = [];
  // Вид внутри тира меняет только облик. Объединяем три равновероятных вида.
  tierWeights(pair).forEach((amount, t) => {
    if (amount)
      for (const [power, w] of powerOdds)
        for (let j = 0; j < changes.length; j++) {
          const prob = (w * amount * weights[j]) / 10000,
            axisCount = changes[j] ? 4 : 1;
          if (prob)
            for (let axis = 0; axis < axisCount; axis++)
              out.push({ n: species(t)[0], t, rate: changes[j], axis, power, prob: prob / axisCount });
        }
  });
  return out;
}
// Перебираем исходы с их вероятностями. Между порциями отдаём управление браузеру.
async function expectation(g, out, q, baseline, alive) {
  let win = 0,
    souls = 0,
    better = 0,
    health = 0,
    last = performance.now();
  for (const x of out) {
    if (!alive()) return null;
    const v = fitness(creature(x.n, alter(g, x.t, x.axis, x.rate), null, x.power), q);
    if (v) win += x.prob;
    if (v > baseline) better += x.prob;
    souls += Math.floor(v / 1000) * x.prob;
    health += (v % 1000) * x.prob;
    if (performance.now() - last > 35) {
      await new Promise((r) => setTimeout(r, 0));
      last = performance.now();
    }
  }
  return { win, souls, better, hp: win ? health / win : 0 };
}
function parentTable(pair) {
  return table(
    ['Родитель', 'HP · атака · скорость · броня', 'Финиш'],
    pair.map((p, i) => [(i ? 'Б · ' : 'А · ') + names[p.n], genome(p.g), rating(p)]),
  );
}
async function pairLab(confirm = false) {
  if (parents.length !== 2) return;
  const pair = parents.map((i) => book[i]),
    q = chapter,
    baseline = Math.max(...pair.map((p) => fitness(p))),
    out = possibilities(pair);
  const rows: CrossPreview[] = Array.from({ length: confirm ? 1 : 6 }, (_, i) => {
    const side = i < 3 ? pair : [...pair].reverse(),
      rule = confirm ? mode : schemes[i % 3];
    return { rule, ...crossGenes(side, rule) };
  });
  popup(
    '<div class="stack"><div class="eyebrow">' +
      realms[q] +
      ' · ' +
      bosses[q] +
      '</div><h2>' +
      (confirm ? 'Перед скрещиванием' : 'Какую схему выбрать?') +
      '</h2>' +
      parentTable(pair) +
      (confirm
        ? preview(pair) + odds(pair)
        : '<small>А × Б — текущий порядок. Б × А меняет родителей местами. Указана основа до мутации. Первый всегда передаёт здоровье.</small>') +
      '<div id="variants"></div><small>Победа — шанс пройти район. Души — среднее с учётом поражений. HP — средний остаток при победе. «Лучше» — шанс превзойти финиш лучшего родителя. Это прогноз для первого кандидата. Учтены тир и оба вида мутаций. Каждый вариант проходит район оптимально.</small>' +
      (confirm ? '<div id="prediction"></div>' : '') +
      '</div>',
  );
  const box = id('variants'),
    alive = () => id('modal').open && id('variants') === box;
  const display = () => {
    box.innerHTML = table(
      ['Пара', 'Схема', 'Основа', 'Победа', 'Души', 'HP', 'Лучше', ...(confirm ? [] : [''])],
      rows.map((r, i) => [
        i < 3 ? 'А × Б' : 'Б × А',
        schemeNames[schemes.indexOf(r.rule)],
        genome(r.raw),
        r.est ? asPct(r.est.win) : '…',
        r.est ? r.est.souls.toFixed(2) : '…',
        r.est && r.est.win ? r.est.hp.toFixed(1) : '—',
        r.est ? asPct(r.est.better) : '…',
        ...(confirm ? [] : [btn('useRule:' + i, 'Выбрать', 'tiny')]),
      ]),
    );
  };
  display();
  if (confirm) {
    id('prediction').innerHTML =
      '<div class="stack"><small>Будут созданы три кандидата одного тира. Первый получит выбранную схему, ещё двое — другие. Отменить скрещивание или вернуть родителей после подтверждения нельзя.</small>' +
      btn('confirmPair', 'Скрестить и выбрать одного из трёх', 'gold wide') +
      '</div>';
  }
  for (const r of rows) {
    r.est = await expectation(r.raw, out, q, baseline, alive);
    if (!alive()) return;
    display();
  }
}
function goalPanel() {
  const el = elements[chapter];
  return (
    '<div class="panel stack"><div class="spread"><div><div class="eyebrow">Цель отбора · скрещиваний ' +
    round +
    '</div><h2>' +
    bosses[chapter] +
    '</h2></div><select id="targetArea" aria-label="Район для отбора">' +
    realms
      .map(
        (name, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === chapter ? 'selected' : '') +
          (i > cleared ? ' disabled' : '') +
          '>' +
          name +
          (i > cleared ? ' · закрыт' : '') +
          '</option>',
      )
      .join('') +
    '</select></div>' +
    '<div class="spread"><span style="color:' +
    el[5] +
    '">' +
    el[0] +
    ' · уязвимость — ' +
    powers[el[1]][0] +
    ' (+35%)</span>' +
    btn('trainLab', 'Как сравнивать?', 'tiny') +
    '</div>' +
    '<small>Фитнес — лучший финиш во всём районе. Сначала сравни души, при равенстве — оставшиеся HP. Отбор и поход используют один и тот же расчёт Беллмана.</small></div>'
  );
}
function rankedList(list) {
  const ordered = list.slice().sort((a, b) => fitness(book[b]) - fitness(book[a]));
  return (
    '<div class="panel stack"><div class="spread"><h2>Отбор · ' +
    realms[chapter] +
    '</h2>' +
    btn('trainLab', 'Показать отбор', 'tiny') +
    '</div>' +
    table(
      ['Существо', 'HP · атака · скорость · броня', 'Против босса', 'Лучший финиш', ''],
      ordered.map((i) => {
        const p = book[i],
          eff = matchup(p);
        return [
          tag(i),
          genome(p.v),
          eff > 0 ? '+35%' : eff < 0 ? '−20%' : 'Обычно',
          rating(p),
          btn('champion:' + i, 'В крепость', 'tiny'),
        ];
      }),
    ) +
    '<small>Выбери спутника для похода или нажми на карточки выше, чтобы скрестить пару. «Нет победы» означает, что даже оптимальные ходы не спасут это существо в выбранном районе.</small></div>'
  );
}
