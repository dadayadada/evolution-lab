function showSpecies(t) {
  const list = species(t);
  popup(
    '<div class="eyebrow">Все виды · тир ' +
      ranks[t] +
      '</div><h2>Открыто ' +
      list.filter((n) => same(n).length).length +
      ' из 3</h2><div class="speciesList">' +
      list
        .map((n) => {
          const num = same(n).length;
          return (
            '<div class="speciesRow">' +
            pet(n) +
            '<div><h3>' +
            names[n] +
            '</h3><small>' +
            gift(n) +
            '</small></div><b class="' +
            (num ? 'ok' : '') +
            '">' +
            (num ? 'В наличии: ' + num : 'Не открыт') +
            '</b></div>'
          );
        })
        .join('') +
      '</div><p>Вид определяет облик. Сила зависит от наследования, тира и мутации.</p>',
  );
}
let revealTimer = null;
function reveal() {
  const delta = Math.max(0, rank(pending.n) - Math.min(...pending.origin.parents.map(rank)));
  const colours = ['#bcafb0', '#7ddcff', '#ffbd55'],
    time = [1200, 1750, 2200][delta];
  const sparks = Array.from({ length: [4, 20, 48][delta] }, (_, i) => {
    let angle = i * 137.508,
      r = 40 + ((i * 41) % 54) * (delta + 1) * 0.7;
    return (
      '<i style="--dx:' +
      Math.round(Math.cos(angle) * r) +
      'px;--dy:' +
      Math.round(Math.sin(angle) * r) +
      'px;--delay:' +
      (i % 6) * 23 +
      'ms"></i>'
    );
  }).join('');
  const inscription = variation(pending.origin);
  popup(
    '<div class="summon level' +
      delta +
      '" style="--light:' +
      colours[delta] +
      ';--duration:' +
      time +
      'ms"><div class="eyebrow">Ковен · Скрещивание</div><div class="ritual">' +
      '<div class="orbit"></div><div class="orbit inner"></div>' +
      pending.origin.parents.map((n, k) => pet(n, 'source source' + k)).join('') +
      '<div class="flare"></div>' +
      sparks +
      pet(pending.n, 'spawn') +
      '</div><div class="inscription"><h2>' +
      inscription +
      '</h2><b>' +
      names[pending.n] +
      ' · тир ' +
      ranks[rank(pending.n)] +
      '</b></div>' +
      btn('reveal', 'Пропустить', 'tiny') +
      '</div>',
  );
  id('modal').classList.add('summoning');
  if (!practice)
    revealTimer = setTimeout(
      endReveal,
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 650 : time + 400,
    );
}
function endReveal() {
  if (!id('modal').classList.contains('summoning')) return;
  clearTimeout(revealTimer);
  id('modal').classList.remove('summoning');
  childView();
}

function fullTier() {
  const p = pending,
    t = rank(p.n);
  popup(
    '<div class="eyebrow">Тир ' +
      ranks[t] +
      ' · 10 / 10</div><h2>Кого заменить?</h2><p>Все места заняты. Сравни характеристики и выбери, с кем расстаться. Активного спутника можно заменить только потомком, который займёт его место.</p>' +
      table(
        ['Существо', 'HP', 'Атака', 'Скор.', 'Броня', ''],
        [
          ['Новый · ' + names[p.n] + '<br>' + rating(p) + '<br>' + badge(p), ...p.v, ''],
          ...ids(t).map((i) => [
            tag(i) + '<br>' + rating(book[i]) + '<br>' + badge(book[i]),
            ...book[i].v,
            btn(
              'replace:' + i,
              hero === i && p.chest ? 'Спутник' : 'Заменить',
              'tiny',
              hero === i && p.chest,
            ),
          ]),
        ],
      ) +
      (p.chest
        ? btn('ash', 'Оставить коллекцию и получить 1 пепел', 'gold wide')
        : btn('release', 'Отпустить потомка за 1 пепел', 'wide')),
  );
}
function confirmReplace(i) {
  if (!pending || !book[i] || rank(book[i].n) !== rank(pending.n) || (hero === i && pending.chest))
    return;
  popup(
    '<h2>Заменить ' +
      tag(i) +
      '?</h2><p>Этот экземпляр исчезнет. На его место придёт ' +
      names[pending.n] +
      '.</p>' +
      btn('replaceYes:' + i, 'Подтвердить замену', 'gold wide') +
      btn('backFull', 'Вернуться к списку', 'wide'),
  );
}
function collect(replace = null) {
  if (!pending) return;
  let p = pending,
    t = rank(p.n),
    dupe = same(p.n).length > 0;
  if (!p.chest && offspringId !== null) {
    // Сохранение изменений не создаёт вторую копию потомка.
    if (!book[offspringId]) return;
    book[offspringId] = p;
    recordChild(p);
    echoes -= p.origin.price || 0;
    offspringId = null;
    pending = null;
    id('modal').close();
    save();
    render();
    topView();
    return;
  }
  if (!p.chest && !reserve) return;
  if (ids(t).length >= 10) {
    if (replace === null) return fullTier();
    if (!ids(t).includes(replace) || (hero === replace && p.chest)) return;
    delete book[replace];
    if (recent === replace) recent = null;
    parents = parents.filter((i) => i !== replace);
  }
  let i = storePet(p);
  pending = null;
  if (p.chest) {
    if (dupe) echoes++;
    firstPower = false;
    nextLoot();
    popup(
      '<div class="reward"><div class="eyebrow">' +
        (dupe ? 'Новый экземпляр · +1 пепел' : 'Новый вид') +
        '</div>' +
        pet(p.n) +
        '<h2>' +
        tag(i) +
        ' · тир ' +
        ranks[t] +
        '</h2>' +
        badge(p, true) +
        '<p>В этом тире занято ' +
        ids(t).length +
        ' из 10 мест.</p></div>' +
        table(traits, [p.v]) +
        btn('champion:' + i, 'Выбрать спутником', 'gold wide') +
        btn('breedLoot:' + i, 'В ковен', 'wide'),
    );
    return;
  }
  recordChild(p);
  echoes -= p.origin.price || 0;
  reserve = null;
  recent = i;
  hero = i;
  parents = [];
  resetPlan();
  if (ids(tier).length < 2) tier = t;
  id('modal').close();
  save();
  render();
  topView();
}

function creature(
  n: number,
  g: number[],
  origin: Creature['origin'] = null,
  power: string = origin?.power || null,
): Creature {
  if (g[0] < 50) g = startingStats(g, n);
  let p = { n, g, v: g.slice(), origin, power };
  if (power === 'life') p.v[0] = Math.ceil(p.v[0] * 1.12);
  return p;
}
