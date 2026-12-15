let task: any = null,
  nextView = '',
  wrong = 0;
const titles = {
  map: 'Цена трёх душ',
  battle: 'Когда применить блок',
  genes: 'Второе сердце',
  exit: 'Последний выход',
  inherit: 'Чей это ген?',
  select: 'Боец и носитель',
};
function lesson(key, after = '', exam = false) {
  const v = exam ? rnd(6) + 1 : 0,
    fee = 6 + v,
    boss = 12 + v,
    gate = 8 + v,
    threshold = boss + gate + 1;
  const high = exam ? !!rnd(2) : false,
    shots = high ? [16 + v, 4 + v] : [4 + v, 16 + v];
  const idx = exam ? rnd(3) : 1;
  const answers: any = {},
    labels: any = {};
  let html = '';
  function ask(k, label, a, list = null) {
    answers[k] = a;
    labels[k] = label;
    return `<label>${label} ${list ? pick('ans' + k, ['Выбери…', ...list]) : `<input type="number" id="ans${k}" placeholder="?" min="0">`}</label>`;
  }
  if (key === 'map') {
    html = `<p>Иди от босса к началу. Все бои необязательны, кроме босса. Обход бесплатный. При 0 HP спутник погибает.</p>
 ${table(['Темница', 'Бастион', 'Босс'], [['−' + fee + ' HP, +3 души', '−' + gate + ' HP, +5 душ', '−' + boss + ' HP']])}
 <h3>1. Сколько нужно на входе?</h3>${ask('end', 'Минимум HP для босса', boss + 1)}${ask('gate', 'Минимум HP для боя в Бастионе и победы над боссом', threshold)}
 <h3>2. Сравни ветви</h3><p>Для каждого хода посчитай лучший итог до босса. Души за самого босса здесь не учитываются.</p>`;
    const starts = [threshold + fee - 2, threshold + fee];
    if (exam && rnd(2)) starts.reverse();
    for (const h of starts) {
      const rich = h - fee >= threshold;
      html += `<article><h3>На входе ${h} HP</h3>${ask(h + 'a', 'HP после боя в Темнице', h - fee)}${ask(h + 'b', 'Души за весь путь, если сначала сражаться', rich ? 8 : 3)}${ask(h + 'c', 'Души за весь путь, если сначала обойти', 5)}${ask(h + 'd', 'Приказ в Темнице', rich ? 1 : 2, ['Бой', 'Обход'])}</article>`;
    }
    html += ask('why', 'Почему меняется приказ?', 2, [
      'Меняется цена боя',
      'После Темницы становится доступен бой в Бастионе',
      'Меняется награда за обход',
    ]);
  }
  if (key === 'battle') {
    html = `<p>Враг не погибнет за два хода. Используй удар и блок по одному разу. Блок отменяет ответ, обычный удар пропускает весь урон.</p>
 ${table(['Ход 1', 'Ход 2'], [shots.map((x) => '−' + x + ' HP')])}
 ${ask('turn', 'На каком ходу применить блок?', high ? 1 : 2, ['На первом', 'На втором'])}${ask('saved', 'Сколько HP спасёт блок?', Math.max(...shots))}${ask('loss', 'Сколько HP потеряешь за оба хода?', Math.min(...shots))}
 ${ask('again', 'Если враг поменяет атаки местами, когда нужен блок?', high ? 2 : 1, ['На первом', 'На втором'])}`;
  }
  if (key === 'genes') {
    const labels = ['Безликий', 'Костегрыз', 'Плакальщик'];
    html = `<p>«Второе сердце» проявляется только у aa. В коллекции три бойца одного класса из разных семей. В каждой семье скрестили Aa и AA. Подбери носителя для неродственного партнёра Aa. Мутации и родство отключены.</p>
 ${table(
   ['Кандидат', 'Передано от Aa', 'От AA'],
   labels.map((n, i) => [n, i === idx || i === (idx + 1) % 3 ? '?' : 'A', 'A']),
 )}
 ${btn('sample', 'Бесплатный анализ крови')}<p id="sampleResult"></p>
 ${ask('carrier', 'Кого скрестить с партнёром Aa?', idx + 1, labels)}
 <h3>Следующее поколение · Aa × Aa</h3><p>У каждого родителя две равновероятные копии. Порядок Aa и aA равнозначен. Заполни сочетания.</p>
 ${['A × A', 'A × a', 'a × A', 'a × a'].map((s, i) => ask('g' + i, s, [1, 2, 2, 3][i], ['AA', 'Aa', 'aa'])).join('')}
 ${ask('chance', 'Вероятность бонуса у одного потомка, %', 25)}
 ${ask('repeat', 'Три пары Aa × Aa не дали бонус. Каков шанс у новой пары Aa × Aa, %?', 25)}`;
  }
  if (key === 'exit')
    html =
      `<p>Босс отнимет ${boss} HP. Перед ним есть один страж за 3 души, бой с ним стоит ${fee} HP. После стража можно отступить. Победа важнее любой добычи, гибель обнуляет добычу.</p>` +
      [boss, boss + 1]
        .map((h, i) =>
          ask('r' + i, 'На входе ' + h + ' HP', i ? 2 : 3, [
            'Уйти сразу',
            'Обойти стража и победить босса',
            'Победить стража и уйти',
          ]),
        )
        .join('');
  if (key === 'inherit') {
    const a = [120, 28, 12, 6],
      b = [100, 40, 16, 8],
      mask = maskFor(idx),
      changed = exam ? rnd(5) : 2;
    html =
      table(
        ['Родитель', ...traits],
        [
          ['А', ...a],
          ['Б', ...b],
        ],
      ) +
      '<p>Схемы задают порядок источников. По половине — ААББ, через один — АБАБ, крайние — АББА. Схема «' +
      schemes[idx] +
      '». Укажи источник до мутации.</p>' +
      traits.map((x, j) => ask('m' + j, x, mask[j] + 1, ['А', 'Б'])).join('') +
      btn('birth', 'Показать потомка') +
      '<div id="born"></div>';
    task = {
      changed,
      child: mask.map(
        (k, j) => [a, b][k][j] + (j === changed ? Math.max(1, Math.round([a, b][k][j] * 0.2)) : 0),
      ),
    };
  }
  if (key === 'select')
    html = `<p>После похода доступен журнал. На следующем этапе нужен ген a. Есть один неродственный партнёр Aa. После скрещивания оба родителя исчезнут.</p>${table(
      ['Особь', 'Результат', 'Ген'],
      [
        ['А', 'Победа · 18 душ', 'AA'],
        ['Б', 'Отступление · 20 душ', 'Aa'],
        ['В', 'Победа · 17 душ', 'AA'],
      ],
    )}${ask('best', 'Лучший боец для текущего района', 1, ['А', 'Б', 'В'])}${ask('line', 'Кого скрестить с Aa для получения aa?', 2, ['А', 'Б', 'В'])}`;
  if (!exam)
    html =
      '<details><summary>Подсказка и пример</summary>' +
      msg(
        {
          map: 'Беллман · пример. Если босс отнимет 9 HP, перед ним нужно 10. Если страж заберёт ещё 4, то с 14 HP доступны оба боя, а с 13 — только обход стража. Сначала определи доступные продолжения, затем сравни души.',
          genes:
            'Ген — наследуемый признак. У каждой особи две копии. A — обычная, a — особая. У Aa способность скрыта, но a может перейти к потомству. Один родитель передаёт только одну копию.',
          battle: 'Сравни остаток здоровья после обоих ходов. После блока нужно ждать два хода.',
          exit: 'Цель — победа. Если победа невозможна, сохрани спутника и как можно больше душ.',
          inherit: 'Сначала выбери источники, затем сравни прогноз с реальными значениями.',
          select:
            'Сравни исход похода, затем души. Для наследования отдельно проверь наличие нужной копии.',
        }[key],
      ) +
      '</details>' +
      html;
  task = { ...(key === 'inherit' ? task : {}), key, answers, labels, html, idx, exam, done: false };
  wrong = 0;
  nextView = after;
  window.scrollTo(0, 0);
  view = 'task';
  render();
  window.scrollTo(0, 0);
}
function exercise() {
  return `<section class="exercise"><small>${task.exam ? 'Контроль · без подсказок' : 'Практикум · самостоятельная попытка'}</small><h1>${titles[task.key]}</h1>${task.html}<div id="feedback"></div>${btn('verify', 'Проверить', 'gold')}${btn('study', 'К занятиям')}</section>`;
}
function verify() {
  const { key, answers, labels, exam } = task;
  if (task.done) return;
  if (key === 'inherit' && !task.born) return note('Сначала покажи потомка');
  if (key === 'genes' && !task.sampled)
    return note('Используй анализ крови, чтобы проверить скрытую копию.');
  const bad = Object.keys(answers).filter(
    (k) => !(id('ans' + k) as HTMLInputElement).value || val('ans' + k) !== answers[k],
  );
  const k = bad[0],
    pass = !bad.length;
  if (!wrong) {
    db.attempts.unshift({ key, pass, exam, reason: pass ? 'Выполнено' : labels[k] });
    db.attempts.length = Math.min(100, db.attempts.length);
  }
  wrong++;
  const why = {
    map: 'К потерям на боссе добавь 1 HP. Сравни остаток после Темницы с порогом Бастиона. Прибавь только доступную награду.',
    battle: 'Сравни две последовательности. Блок должен отменить более тяжёлую атаку.',
    genes:
      'Каждый родитель Aa передаёт одну копию. Из четырёх равновероятных сочетаний только aa даёт бонус. Шанс трёх попыток без бонуса равен (3/4)³ ≈ 42%.',
    exit: 'Если победить нельзя, ищи максимум добычи с живым спутником. Иначе выбирай победу.',
    inherit:
      'По половине — ААББ, через один — АБАБ, крайние — АББА. Сравни унаследованное с фактическим.',
    select: 'Сначала сравни исход боя, затем души. Для следующего поколения важен носитель a.',
  }[key];
  if (pass) {
    db.lessons[key] = true;
    if (key === db.pendingLesson) db.pendingLesson = null;
  }
  task.done = pass || exam;
  const box = id('feedback');
  box.innerHTML =
    msg(
      (pass ? 'Верно. ' : 'Проверь поле «' + labels[k] + '». ') +
        (pass || exam || wrong > 1 ? why : 'Исправь этот шаг и проверь продолжение.'),
    ) + (task.done ? btn('finish', 'Продолжить →', 'gold') : '');
  if (task.done)
    document
      .querySelectorAll('.exercise input,.exercise select,.exercise button[data-do="verify"]')
      .forEach((el: HTMLInputElement) => (el.disabled = true));
  if (!task.done && key === 'inherit')
    document
      .querySelectorAll('.exercise select')
      .forEach((el: HTMLSelectElement) => (el.disabled = false));
  if (pass || exam || wrong > 1) {
    const checks = Object.keys(answers).map((name) => {
      const x = id('ans' + name) as HTMLSelectElement;
      const asText = (n) => (x.tagName === 'SELECT' ? x.options[n]?.textContent : n);
      return [labels[name], x.value === '' ? '—' : asText(val('ans' + name)), asText(answers[name])];
    });
    box.innerHTML +=
      '<details ' +
      (pass ? '' : 'open') +
      '><summary>Сравнить ответы</summary>' +
      table(['Шаг', 'Твой ответ', 'Решение'], checks) +
      '</details>';
  }
  box.scrollIntoView({ block: 'center' });
  save();
}
