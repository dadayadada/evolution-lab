const btn = (key, text, cl = '', off = false) =>
  '<button data-do="' +
  key +
  '" class="' +
  cl +
  '" ' +
  (off ? 'disabled' : '') +
  '>' +
  text +
  '</button>';
const meter = (v, m = 100) =>
  '<div class="meter"><div style="width:' + (100 * v) / m + '%"></div></div>';
const line = (a, b) => '<div class="spread"><span>' + a + '</span><b>' + b + '</b></div>';
const table = (cols, rows) =>
  '<div class="scroll"><table><thead><tr>' +
  cols.map((t) => '<th>' + t + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows.map((r) => '<tr>' + r.map((x) => '<td>' + x + '</td>').join('') + '</tr>').join('') +
  '</tbody></table></div>';
const who = (n) => '<div class="line">' + pet(n) + '<b>' + names[n] + '</b></div>';

function popup(html) {
  if (skipPractice) return;
  id('modal').querySelector('form').hidden = !!(reserve || brood);
  id('body').innerHTML = html;
  if (!id('modal').open) id('modal').showModal();
  id('modal').scrollTop = 0;
}
function lab() {
  const list = ids(tier),
    ready = parents.length === 2,
    pair = parents.map((i) => book[i]);
  const tabs = ranks
    .map(
      (a, t) =>
        '<div class="tierItem">' +
        btn(
          'tier:' + t,
          '<b>Тир ' + a + '</b><small>' + ids(t).length + ' / 10</small>',
          tier === t ? 'selected' : '',
        ) +
        btn('allSpecies:' + t, 'Все виды', 'allViews') +
        '</div>',
    )
    .join('');
  const cards = list
    .map((i) => {
      let p = book[i],
        n = p.n,
        k = parents.indexOf(i);
      return (
        '<button class="card ' +
        (k >= 0 ? 'chosen' : '') +
        '" data-do="parent:' +
        i +
        '" style="--tint:' +
        palette[n] +
        '42;--glow:' +
        palette[n] +
        '" aria-pressed="' +
        (k >= 0) +
        '"><div class="portrait">' +
        pet(n) +
        '<span class="mark">' +
        (k < 0 ? '+' : k + 1) +
        '</span></div><div class="info"><strong>' +
        tag(i) +
        '</strong><small class="gift">' +
        (hero === i ? 'Спутник · ' : '') +
        gift(n) +
        '</small>' +
        badge(p) +
        p.v.map((v, j) => line(traits[j], v)).join('') +
        '<div class="fitness">Финиш<br><b>' +
        rating(p) +
        '</b></div>' +
        '</div></button>'
      );
    })
    .join('');
  const hint =
    count() < 2
      ? 'Победи первого стража, чтобы получить второго родителя.'
      : ready
        ? 'Выбери схему наследования. Можно снять выбор кликом на родителя справа.'
        : 'Выбери двух существ любых тиров. При смене вкладки выбранный родитель останется в паре.';
  const side =
    '<h2>Скрещивание</h2><div class="pair">' +
    [0, 1]
      .map((k) => {
        let i = parents[k],
          p = book[i];
        return p
          ? btn(
              'parent:' + i,
              pet(p.n) + (k ? 'Б · ' : 'А · ') + tag(i) + ' · ' + ranks[rank(p.n)] + badge(p),
              'slot',
            )
          : '<div class="slot">Родитель ' + (k + 1) + '</div>';
      })
      .join('<b>×</b>') +
    '</div><label>Наследование<select id="mode">' +
    [
      ['half', 'По половине'],
      ['alt', 'Через один ген'],
      ['edge', 'Крайние гены'],
    ]
      .map(
        ([key, title]) =>
          '<option value="' + key + '" ' + (key === mode ? 'selected' : '') + '>' + title + '</option>',
      )
      .join('') +
    '</select></label><small>' +
    desc() +
    '</small>' +
    (ready ? growthSide(pair) : '') +
    btn('powers', 'Боевые мутации', 'tiny') +
    btn('evolve', 'Прогноз и скрещивание', 'primary wide', !ready) +
    '<small>Один кандидат по твоей схеме и два по другим. Потратишь обоих родителей, оставишь одного кандидата. Сменить облик можно за 2 пепла. В запасе: ' +
    echoes +
    '.</small>';
  let msg =
    recent !== null && book[recent]
      ? '<div class="spread muted"><span>Потомок · <b>' +
        tag(recent) +
        '</b>　Тир ' +
        ranks[rank(book[recent].n)] +
        '</span>' +
        btn('detail:' + recent, 'Разбор', 'tiny') +
        btn('deploy:' + recent, 'В поход →', 'gold') +
        '</div>'
      : '';
  return (
    '<div class="spread top"><div><div class="eyebrow">Ковен　 /　 Генетический алгоритм</div><h1>Скрещивание</h1></div><div class="flex">' +
    (journal.length ? btn('journal', 'Журнал отбора') : '') +
    btn('book', 'Инвентарь　' + count() + ' / 30') +
    btn('home', 'В крепость', 'gold') +
    '</div></div>' +
    '<div class="layout"><div class="stack">' +
    goalPanel() +
    '<div class="tiers">' +
    tabs +
    '</div><div class="muted">' +
    hint +
    '</div>' +
    (ready
      ? '<div class="panel stack"><div class="spread"><h3>Наследование · первый кандидат</h3>' +
        btn('trainLab', 'Обучение', 'tiny') +
        '</div>' +
        preview(pair) +
        '</div>'
      : '') +
    msg +
    (list.length
      ? '<div class="cards">' + cards + '</div>' + rankedList(list)
      : '<div class="panel"><h3>Виды этого тира</h3><div class="catalog">' +
        species(tier)
          .map((n) => '<div>' + pet(n) + names[n] + '</div>')
          .join('') +
        '</div>' +
        btn('tier:0', 'Вернуться к I тиру') +
        '</div>') +
    '<small>' +
    (saveOk ? 'Коллекция и пройденные районы сохраняются в этом браузере.' : 'Сохранение недоступно.') +
    '</small></div><aside>' +
    side +
    '<hr>' +
    btn('choose', 'Выбрать спутника', 'wide') +
    btn('home', 'В крепость →', 'gold wide') +
    '</aside></div>'
  );
}

function desc() {
  return {
    half: 'Первый родитель даёт здоровье и атаку, второй — скорость и броню.',
    alt: 'Первый даёт здоровье и скорость, второй — атаку и броню.',
    edge: 'Первый даёт здоровье и броню, второй — атаку и скорость.',
  }[mode];
}
function detail(i) {
  let p = book[i];
  if (!p) return;
  popup(
    '<div class="line newborn">' +
      pet(p.n) +
      '<div><h2>' +
      tag(i) +
      ' · ' +
      ranks[rank(p.n)] +
      '</h2><small>' +
      realms[chapter] +
      ' · ' +
      rating(p) +
      '</small></div></div>' +
      badge(p, true) +
      geneTable(p) +
      geneReport(p) +
      btn('champion:' + i, 'Выбрать спутником', 'gold wide'),
  );
}
function catalog(squad = false) {
  let list = '';
  for (let t = 0; t < 3; t++) {
    let members = ids(t);
    list +=
      '<div class="eyebrow">Тир ' +
      ranks[t] +
      ' · ' +
      members.length +
      ' / 10</div><div class="catalog">' +
      members
        .map((i) =>
          btn(
            (squad ? 'champion:' : 'detail:') + i,
            pet(book[i].n) +
              '<b>' +
              tag(i) +
              '</b><small>' +
              rating(book[i]) +
              '</small>' +
              badge(book[i]) +
              (matchup(book[i]) > 0 ? '<span class="ok">+35%</span>' : ''),
            hero === i ? 'selected' : '',
          ),
        )
        .join('') +
      '</div>';
  }
  popup(
    '<h2>' +
      (squad ? 'Выбери спутника' : 'Инвентарь · ' + count() + ' / 30') +
      '</h2><p>Финиш в районе «' +
      realms[chapter] +
      '» при оптимальной игре. Золотым отмечен спутник. Зелёный плюс означает преимущество против текущего босса.</p>' +
      list,
  );
}

// Тренировка заново использует тот же HTML и игровой движок в изолированном окне.
// Основной документ остаётся на месте, включая незаконченный бой и прокрутку.
