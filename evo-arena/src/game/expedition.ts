function launch() {
  pinned = null;
  wonRooms.clear();
  bossBatch = [];
  availableGenes = profiles.slice();
  phase = 'road';
  resetPlan();
  run = fresh();
  itinerary = [0, 0, 0, 1, 1, 0];
  editing = true;
  best = solve(run);
  motion = false;
  feedback = '';
  topView();
  render();
}
function act(i) {
  let a = options(run)[i];
  if (!a) return;
  pinned = null;
  const stage = run.s,
    defeated = run.m && a.next.s === stage + 1 && a.next.h > 0;
  trail.push({ s: run, i, plan: itinerary.slice(), before: solve(run), after: solve(a.next) });
  if (!run.m) itinerary[run.s] = i;
  motion = !!run.m;
  feedback = run.m
    ? a.next.m
      ? a.title + '. ' + a.desc + '.'
      : 'Страж повержен. Спасено душ: ' + enemy(run)[5] + '.'
    : a.title + ' · ' + a.desc;
  run = a.next;
  if (!run.h || run.s === 6) topView();
  let reward = null;
  if (defeated && !wonRooms.has(stage)) {
    wonRooms.add(stage);
    if (stage === 5) {
      const g = grade(best, run.r, run.h, book[hero].v[0]);
      bossBatch = grant(g.amount);
      if (chapter === cleared && chapter < 3) {
        seals[dropTier[chapter]]++;
        bossBatch.seal = true;
      }
      if (!marks[chapter] || letters.indexOf(g.letter) < letters.indexOf(marks[chapter]))
        marks[chapter] = g.letter;
      cleared = Math.max(cleared, chapter + 1);
      records[chapter] = Math.max(records[chapter], run.r);
    } else reward = grant(1);
    save();
  }
  render();
  if (reward)
    popup(
      '<div class="stack"><div class="eyebrow">' +
        realms[chapter] +
        ' · тир ' +
        tierLabel(chapter) +
        '</div><h2>Страж повержен</h2>' +
        prizeTiles(reward) +
        '<p>' +
        (reward[0].queued
          ? 'Тир заполнен. Награда ждёт в крепости.'
          : 'Существо уже в ковене и останется там даже при поражении.') +
        '</p>' +
        btn('return', 'Продолжить поход →', 'gold wide') +
        '</div>',
    );
}
function undo() {
  pinned = null;
  if (run.s === 6 && run.h) return;
  let last = trail.pop();
  if (!last) return;
  run = last.s;
  itinerary = last.plan;
  feedback = 'Ход отменён.';
  motion = false;
  render();
}
function stageTitle(s) {
  return s.m ? enemy(s)[0] : rooms[s.s] || 'Тишина';
}
function future() {
  let s = run,
    rows = [];
  while (s.s !== 6 && s.h) {
    let a = options(s).find((a) => solve(a.next) === solve(s));
    if (!a || !isFinite(solve(s))) break;
    rows.push([stageTitle(s), a.title, a.next.h, a.next.e, a.next.r]);
    s = a.next;
  }
  popup(
    '<h2>Путь по Беллману</h2><p>Для каждого решения игра рассчитывает лучший достижимый финал. Сначала нужно выжить, затем спасти больше душ, при равенстве — сохранить больше здоровья.</p>' +
      (rows.length
        ? table(['Место', 'Ход', 'HP', 'Сила', 'Души'], rows)
        : '<p>Победа отсюда недостижима. Вернись на шаг назад или выбери другого спутника.</p>') +
      '<p>Значения показаны после каждого хода. Одинаковые состояния считаются один раз. В этом походе просчитано позиций: ' +
      cache.size +
      '.</p>',
  );
}
function hp(name, v, max) {
  return '<div class="vital">' + line(name, v + ' / ' + max) + meter(v, max) + '</div>';
}
function recap() {
  let win = run.s === 6 && run.h > 0,
    error = trail.find((t) => solve(t.s) > solve(options(t.s)[t.i].next));
  let adviceText = '';
  if (error) {
    let a = options(error.s),
      correct = a.find((x) => solve(x.next) === solve(error.s));
    adviceText =
      '<div class="note">Первое упущение: ' +
      stageTitle(error.s) +
      '. Вместо «' +
      a[error.i].title +
      '» попробуй «' +
      correct.title +
      '». Лучший итог до хода — ' +
      value(solve(error.s)) +
      '. После хода — ' +
      value(solve(a[error.i].next)) +
      '.</div>';
  }
  return (
    '<div class="end panel stack"><div class="eyebrow">' +
    realms[chapter] +
    '</div><h1>' +
    (win ? (chapter === 3 ? 'Проклятие снято' : 'Колокол разбит') : 'Спутник пал') +
    '</h1>' +
    (win
      ? reportCard()
      : '<div class="scene">' +
        landscape() +
        pet(book[hero].n, 'solo') +
        '</div><p>Спутник вернулся в ковен. Все награды за стражей сохранены.</p>' +
        line('Лучший путь для спутника', value(best))) +
    adviceText +
    '<details><summary>Разбор решений по этапам</summary>' +
    table(
      ['Этап', 'Твой выбор', 'До выбора', 'После выбора'],
      trail.map((t, i) => {
        const a = options(t.s)[t.i];
        return [i + 1 + ' · ' + stageTitle(t.s), a.title, value(t.before), value(t.after)];
      }),
    ) +
    '<small>Показан лучший достижимый финал до и после каждого хода. Одинаковые значения означают, что ход сохранил оптимум.</small></details>' +
    (win && chapter < 3 ? btn('chapter:' + (chapter + 1), 'В следующий район →', 'gold') : '') +
    '<div class="flex">' +
    (win ? '' : btn('undo', 'Отменить ход')) +
    btn('launch', 'Повторить') +
    btn('home', 'В крепость') +
    '</div></div>'
  );
}
function bossPet(q, cls = '') {
  return pet(bossArt[q], cls + ' aspect' + q);
}
function road() {
  if (!run.h || run.s === 6) return recap();
  if (editing) return mapView();
  let p = book[hero],
    f = enemy(run),
    moves = options(run),
    active = run.m > 0,
    foe = active || run.s === 5,
    now = solve(run);
  const text = [
    'Страж удерживает три души. Решётка откроется за часть HP и даст силу, а старый лаз позволит сохранить здоровье.',
    'Отдохни, усиль все будущие атаки или получи два заряда с меткой.',
    'Тяжёлый страж охраняет больше душ. Дозорный быстрее, но у него меньше HP. Подземный ход даёт два заряда.',
    'Заплати 16% максимума HP за две души, ослабь атаку финального босса или подготовь удар с меткой.',
    'Первый мини-босс чередует каменную кожу и сокрушение. Второй начинает со стихийных чар. Можно сберечь ресурсы и пройти по карнизу.',
    'Разбей колокол и освободи десять душ.' +
      (run.ward ? ' Оберег снизил базовую атаку босса на 25%.' : ''),
  ][run.s];
  let title = active ? f[0] : stageTitle(run);
  let choices = moveCards(run, moves, now);
  return (
    '<div class="spread top"><div><div class="eyebrow">' +
    realms[chapter] +
    ' · ' +
    (run.s + 1) +
    ' / 6</div><h1>' +
    title +
    '</h1></div>' +
    '<div class="flex">' +
    btn('map', 'Карта похода', 'gold') +
    btn('retreat', 'Покинуть поход') +
    '</div>' +
    '</div>' +
    '<div class="layout"><div class="stack"><div class="panel stack"><div class="spread">' +
    hp(tag(hero), run.h, p.v[0]) +
    (foe ? hp(f[0], run.m || f[1], f[1]) : '') +
    '</div><div class="scene">' +
    landscape() +
    pet(book[hero].n, motion ? 'left strike' : 'left') +
    (foe
      ? run.s === 5
        ? bossPet(chapter, motion ? 'right recoil' : 'right')
        : pet(f[4], motion ? 'right recoil' : 'right')
      : '<div class="fire">' + (run.s === 1 ? '♨' : run.s === 3 ? '✧' : '◇') + '</div>') +
    '</div>' +
    (active ? incoming(run) : '<p>' + text + '</p>') +
    routeHint(run) +
    '<div class="choices">' +
    choices +
    '</div>' +
    (active
      ? '<small>Приём восстанавливается один ход. При смене фазы следующий ход босса изменится. В прогнозе учтены метка, эффекты и цена обета.</small>'
      : '') +
    '</div>' +
    '<div class="spread"><small>' +
    feedback +
    '</small>' +
    btn('undo', 'Отменить ход', 'tiny', !trail.length) +
    '</div></div>' +
    '<aside><div class="eyebrow">' +
    (run.s === 5 && run.m ? (second(run) ? 'Фаза II · ярость' : 'Фаза I · порог 50%') : 'Цель похода') +
    '</div><h2>Разбей колокол</h2>' +
    badge(p, true) +
    line('Спасено душ', run.r + ' / 24') +
    line('Сила', run.e + ' / 2') +
    line('Атака', p.v[1] + run.b) +
    line('Метка', run.k ? 'Активна' : 'Нет') +
    line('Награды', 'Тир ' + tierLabel(chapter)) +
    btn('grades', 'Оценки и награды', 'tiny') +
    '<div class="route">' +
    rooms
      .map(
        (t, i) =>
          '<div class="' +
          (i === run.s ? 'here' : '') +
          '">' +
          (i < run.s ? '✓' : i === run.s ? '◆' : '◇') +
          '　' +
          t +
          '</div>',
      )
      .join('') +
    '</div>' +
    (run.s === 5 ? dossier(p) : '') +
    btn('hint', advice ? 'Скрыть подсказку' : 'Подсказка Беллмана', 'wide') +
    (advice
      ? '<small>Под каждым ходом — лучший итог всего похода после этого решения. Золотом отмечены лучшие ходы.</small>' +
        btn('future', 'Разобрать путь', 'gold')
      : '') +
    '</aside></div>'
  );
}
function home() {
  let p = book[hero];
  return (
    (migrated ? '<p class="muted">' + migrated + '</p>' : '') +
    '<div class="heroMap">' +
    landscape() +
    '<div class="intro"><div class="eyebrow">Четыре колокола · ' +
    cleared +
    ' из 4 разбито · Души ' +
    sum(records) +
    ' / 96</div><h1>Проклятая крепость</h1><p>Звон держит души пленников в заточении. Проведи одного спутника через крепость и разбей четыре колокола.</p></div></div>' +
    chest() +
    '<div class="layout"><div class="stack"><h2>Выбери район</h2><div class="districts">' +
    realms
      .map((name, i) =>
        btn(
          'chapter:' + i,
          bossPet(i) +
            '<small>' +
            ['I', 'II', 'III', 'IV'][i] +
            ' · ' +
            (i < cleared ? 'Пройден' : i > cleared ? 'Закрыт' : 'Доступен') +
            '</small><b>' +
            name +
            '</b><span>' +
            'Совет: ' +
            ranks[target[i] - 1] +
            ' · добыча ' +
            tierLabel(i) +
            (marks[i] ? ' · ' + marks[i] : '') +
            '<br><b style="font:inherit;color:' +
            elements[i][5] +
            '">' +
            elements[i][0] +
            '</b> · ' +
            bosses[i] +
            (records[i] ? ' · ' + records[i] + '/24' : '') +
            '</span>',
          chapter === i ? 'here' : '',
          i > cleared,
        ),
      )
      .join('') +
    '</div>' +
    dossier(p) +
    '</div>' +
    '<aside><div class="spread"><span class="eyebrow">Твой спутник</span>' +
    btn('choose', 'Сменить', 'tiny') +
    '</div><div class="chosenHero">' +
    pet(book[hero].n) +
    '<div><h2>' +
    tag(hero) +
    '</h2><small>Тир ' +
    ranks[rank(book[hero].n)] +
    '</small></div></div>' +
    badge(p, true) +
    btn('powers', 'Справочник мутаций', 'tiny') +
    line('Лучший финиш', rating(p)) +
    line('Здоровье', p.v[0]) +
    line('Атака', p.v[1]) +
    line('Скорость', p.v[2]) +
    line('Броня', p.v[3]) +
    btn('launch', 'Спланировать поход →', 'gold wide') +
    btn('lab', 'Скрещивание · ' + count() + ' / 30', 'wide') +
    '</aside></div>'
  );
}
