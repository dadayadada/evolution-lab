const schemes = ['half', 'alt', 'edge'],
  schemeNames = ['По половине', 'Через один ген', 'Крайние гены'];
// Хромосома — четыре базовые боевые характеристики. Отдельных очков нет.
const caps = [
  [210, 52, 22, 16],
  [252, 62, 26, 19],
  [302, 75, 31, 23],
];
const oddsByPair = {
  '00': [64, 35, 1],
  '01': [60, 35, 5],
  '02': [55, 30, 15],
  '11': [0, 60, 40],
  '12': [0, 65, 35],
  '22': [0, 0, 100],
};
function weighted(weights, roll = rnd(100)) {
  let i = 0;
  while (i < weights.length - 1 && roll >= weights[i]) roll -= weights[i++];
  return i;
}
function tierWeights(pair) {
  const [a, b] = pair.map((p) => rank(p.n)).sort((x, y) => x - y);
  if (useSeal && a === b && seals[a] > 0) return a === 0 ? [0, 100, 0] : [0, 0, 100];
  return oddsByPair['' + a + b];
}
function odds(pair) {
  const weights = tierWeights(pair);
  return (
    '<div class="odds">' +
    weights.map((v, i) => (v ? '<span>Тир ' + ranks[i] + '<b>' + v + '%</b></span>' : '')).join('') +
    '</div>'
  );
}
function crossGenes(pair, rule) {
  const mask = rule === 'half' ? [0, 0, 1, 1] : rule === 'alt' ? [0, 1, 0, 1] : [0, 1, 1, 0];
  return { mask, raw: mask.map((k, i) => pair[k].g[i]) };
}
let brood = null;
const changes = [-15, -5, 0, 10, 20, 30],
  weights = [10, 15, 25, 25, 20, 5];
function alter(raw, t, j, rate) {
  return raw.map((v, k) => {
    const change =
      k === j && rate ? Math.sign(rate) * Math.max(1, Math.round((v * Math.abs(rate)) / 100)) : 0;
    return Math.min(caps[t][k], Math.max(1, v + change));
  });
}
function variation(o) {
  if (o.axis === undefined) return 'Прежний бонус +' + o.rate + '%';
  return o.rate ? traits[o.axis] + ' ' + (o.rate > 0 ? '+' : '') + o.rate + '%' : 'Без числовой мутации';
}
function preview(pair, rule = mode) {
  const { mask, raw } = crossGenes(pair, rule);
  const low = tierWeights(pair).findIndex(Boolean);
  return (
    table(
      ['Признак', 'А', 'Б', 'Источник', 'Основа'],
      traits.map((label, j) => [
        label,
        ...pair.map((p, k) => (mask[j] === k ? '<b class="rise">' + p.g[j] + '</b>' : p.g[j])),
        mask[j] ? 'Б' : 'А',
        raw[j],
      ]),
    ) +
    '<small>Это первый кандидат до мутации. У каждого может измениться один признак. «Второе сердце» добавляет 12% HP отдельно.</small>' +
    (raw.some((v, i) => v > caps[low][i])
      ? '<div class="note">При выпадении младшего тира предел ограничит часть характеристик.</div>'
      : '')
  );
}
// Все трое одного тира. Игрок задаёт первую маску, ещё две берём без повторения.
function evolve() {
  if (brood || parents.length !== 2 || parents[0] === parents[1] || parents.some((i) => !book[i]))
    return;
  const pair = parents.map((i) => book[i]),
    base = rank(pair[0].n),
    t = weighted(tierWeights(pair));
  const first = schemes.indexOf(mode),
    rest = [0, 1, 2, 3, 4, 5].filter((i) => i !== first);
  const masks = [first, rest.splice(rnd(rest.length), 1)[0], rest[rnd(rest.length)]];
  const lineage = pair.map((p) => p.power),
    scores = pair.map((p) => fitness(p)),
    looks = species(t).slice();
  const candidates = masks.map((index) => {
    const rule = schemes[index % 3],
      mask = crossGenes(pair, rule).mask.map((k) => (index < 3 ? k : 1 - k));
    const raw = mask.map((k, j) => pair[k].g[j]),
      axis = rnd(4),
      rate = changes[weighted(weights)],
      n = looks.splice(rnd(looks.length), 1)[0];
    const o = {
      mask,
      raw,
      axis,
      rate,
      rule,
      reverse: index >= 3,
      original: n,
      area: chapter,
      lineage,
      scores,
      parents: pair.map((p) => p.n),
      actual: pair.map((p) => p.v.slice()),
      power: rollPower(lineage),
      sequence: round + 1,
    };
    return creature(n, alter(raw, t, axis, rate), o);
  });
  if (useSeal && base === rank(pair[1].n) && seals[base] > 0) seals[base]--;
  useSeal = false;
  // Блокируем пару и сохраняем результаты до выбора, включая случай пустой коллекции.
  brood = { ids: parents.slice(), candidates };
  save();
  selectChild();
}
function selectChild() {
  const { candidates } = brood,
    q = candidates[0].origin.area;
  popup(
    '<div class="stack"><div class="eyebrow">' +
      realms[q] +
      '　 /　 Тир ' +
      ranks[rank(candidates[0].n)] +
      '</div><h2>Оставь одного потомка</h2>' +
      '<p>Первый следует твоей схеме. У двух других иное наследование. Сравни финиш сейчас и признаки, которые пригодятся в следующем поколении.</p>' +
      '<div class="candidates">' +
      candidates
        .map((p, i) => {
          const o = p.origin,
            v = fitness(p, q);
          return (
            '<section>' +
            pet(p.n) +
            '<h3>' +
            names[p.n] +
            '</h3><small>' +
            (i ? 'Вариант ' + (i + 1) : 'Твоя схема') +
            ' · ' +
            (o.reverse ? 'Б × А' : 'А × Б') +
            '</small>' +
            '<b>' +
            schemeNames[schemes.indexOf(o.rule)] +
            '</b>' +
            badge(p) +
            '<strong class="' +
            (o.rate < 0 ? 'bad' : o.rate ? 'rise' : '') +
            '">' +
            variation(o) +
            '</strong>' +
            traits
              .map((name, j) =>
                line(
                  name + ' · ' + (o.mask[j] ? 'Б' : 'А'),
                  (o.raw[j] === p.v[j] ? '' : o.raw[j] + ' → ') + p.v[j],
                ),
              )
              .join('') +
            '<div class="result"><small>Оптимум по Беллману</small><b>' +
            resultText(v) +
            '</b><small>' +
            comparison(v, Math.max(...o.scores)) +
            '</small></div>' +
            btn('pickChild:' + i, 'Оставить · ' + names[p.n], 'gold wide') +
            '</section>'
          );
        })
        .join('') +
      '</div><small>А — ' +
      names[candidates[0].origin.parents[0]] +
      ', Б — ' +
      names[candidates[0].origin.parents[1]] +
      '. Показатели справа учитывают и боевую особенность. После выбора родители и два остальных кандидата исчезнут.</small></div>',
  );
}
function pickChild(i) {
  if (!brood?.candidates[i]) return;
  const child = brood.candidates[i],
    n = child.n,
    t = rank(n);
  for (const key of brood.ids) delete book[key];
  brood = null;
  parents = [];
  round++;
  resetPlan();
  offspringId = null;
  if (ids(t).length < 10) {
    recordChild(child);
    offspringId = storePet(child);
    hero = recent = offspringId;
  } else {
    reserve = { n, g: child.g, origin: child.origin };
    if (!book[hero]) hero = ids(t)[0];
    if (!book[recent]) recent = null;
  }
  pending = creature(n, child.g.slice(), { ...child.origin });
  tier = t;
  save();
  render();
  reveal();
}
function growthSide(pair) {
  const t = rank(pair[0].n),
    seal = t === rank(pair[1].n) && seals[t] > 0;
  return (
    btn('swapPair', 'Поменять А и Б местами', 'tiny') +
    '<div class="eyebrow">Тир потомка</div>' +
    odds(pair) +
    (seal
      ? btn(
          'seal',
          useSeal
            ? '✓ Печать активна · снять'
            : 'Печать ' + ranks[t] + ' → ' + ranks[t + 1] + ' · ' + seals[t],
          useSeal ? 'gold wide' : 'wide',
        ) + '<small>Гарантирует +1 тир для двух родителей одного тира.</small>'
      : '') +
    inheritanceView() +
    btn('pairLab', 'Сравнить 6 вариантов', 'gold wide')
  );
}
function geneTable(p) {
  const o = p.origin;
  if (!o?.mask) return table(traits, [p.v]);
  const limits = caps[rank(p.n)];
  return (
    '<div class="evoDelta">' +
    traits
      .map((name, j) => {
        const d = p.g[j] - o.raw[j],
          source = o.mask[j];
        return (
          '<div><small>' +
          name +
          ' · ' +
          (source ? 'Б' : 'А') +
          '</small><strong>' +
          o.raw[j] +
          ' → ' +
          p.g[j] +
          '</strong><b class="' +
          (d < 0 ? 'bad' : 'rise') +
          '">' +
          (d > 0 ? '+' : '') +
          d +
          (p.g[j] === limits[j] ? ' · предел' : '') +
          '</b></div>'
        );
      })
      .join('') +
    '</div>' +
    table(
      ['В бою', ...traits],
      [
        ...o.actual.map((v, k) => [(k ? 'Б · ' : 'А · ') + names[o.parents[k]], ...v]),
        [
          'Потомок',
          ...p.v.map((v, j) =>
            v > Math.max(...o.actual.map((x) => x[j])) ? '<b class="rise">' + v + '</b>' : v,
          ),
        ],
      ],
    ) +
    '<small>Сверху — изменение к унаследованной основе. В таблице учтены мутации. Зелёным выделены характеристики выше обоих родителей.</small>'
  );
}
function geneReport(p) {
  const o = p.origin;
  if (!o?.mask) return '';
  const q = o.area,
    baseline = Math.max(...o.scores),
    now = fitness(p, q);
  return (
    '<div class="lineage"><div class="eyebrow">' +
    realms[q] +
    ' · Беллман</div><h3>' +
    comparison(now, baseline) +
    '</h3>' +
    line('Лучший родитель', resultText(baseline)) +
    line('Потомок', resultText(now)) +
    '</div>'
  );
}
function childView() {
  const p = pending,
    o = p.origin,
    n = p.n;
  popup(
    '<div class="eyebrow">Скрещивание · тир ' +
      ranks[rank(n)] +
      '</div><div class="line newborn">' +
      pet(n) +
      '<div><h2>' +
      names[n] +
      '</h2><strong class="rise">' +
      variation(o) +
      '</strong><br>' +
      badge(p, true) +
      '</div></div>' +
      geneTable(p) +
      geneReport(p) +
      '<p>' +
      (reserve ? 'Тир заполнен. Выбери замену.' : 'Потомок уже в коллекции.') +
      (o.price ? ' Смена облика стоит 2 пепла.' : '') +
      '</p>' +
      btn('collect', reserve ? 'Выбрать замену' : 'Готово', 'gold wide') +
      btn('steer', 'Сменить облик · 2 пепла', 'wide', echoes < 2),
  );
}

// Для конкретной особи фитнес равен ценности начального состояния.
// В расчёте математического ожидания поражение приносит ноль.
