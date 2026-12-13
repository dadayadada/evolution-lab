function study(step = 0, answer = null) {
  const z = trace(run),
    rows = z.rows,
    at = rows.length - 1 - step,
    q = chapter;
  let prompt, info, answers, correct, why;
  if (at >= 0) {
    const r = rows[at],
      a = r.s;
    prompt =
      'Сколько HP нужно при входе в ' +
      ['ворота', 'лагерь', 'темницу', 'святилище', 'бастион', 'колокольню'][a.s] +
      '?';
    info =
      'После этапа оставь минимум <b>' +
      r.after +
      ' HP</b>' +
      (a.s === 5 ? ' — при нуле спутник погибает.' : ' для продолжения пути.') +
      '<br>' +
      (r.fight
        ? 'Цена боя по плану — ' +
          r.cost +
          ' HP. На выходе нужны ресурсы как в плане. ' +
          supply(r.t) +
          '.'
        : r.heal
          ? 'Костёр восстанавливает до ' + r.heal + ' HP.'
          : r.cost
            ? 'Плата — ' + r.cost + ' HP.'
            : 'Этот выбор не меняет здоровье.');
    const formula = r.heal ? 'max(1, ' + r.after + ' − ' + r.heal + ')' : r.after + ' + ' + r.cost;
    why =
      formula +
      ' = ' +
      r.need +
      ' HP. ' +
      (r.heal
        ? 'Дойти до огня нужно живым.'
        : 'К запасу на следующие комнаты прибавляем расход текущей.');
    const n = r.need;
    answers = [n, Math.max(0, n - 1), n + Math.max(1, Math.floor(n / 5))].sort((a, b) => a - b);
    if (answer === null) {
      for (let j = 2; j > 0; j--) {
        let k = rnd(j + 1);
        [answers[j], answers[k]] = [answers[k], answers[j]];
      }
      variants = answers;
    } else answers = variants;
    correct = [answers.indexOf(n)];
    answers = answers.map((v) => v + ' HP');
  } else {
    const s = run,
      opts = options(s),
      scores = opts.map((a) => solve(a.next));
    prompt = 'Какой ход даст лучший финал из текущей позиции?';
    info =
      'Теперь сравни все варианты, включая смену плана. В таблице показан лучший достижимый финал после каждого решения.' +
      table(
        ['Решение', 'Сразу после выбора', 'Финал'],
        opts.map((a, i) => [
          a.title,
          a.next.m && !s.m ? 'Бой от −' + least(a.next) + ' HP' : a.desc,
          value(scores[i]),
        ]),
      );
    correct = opts.map((a, i) => i).filter((i) => scores[i] === solve(s));
    answers = opts.map((a) => a.title);
    why =
      'Сравниваем продолжения до самого конца. Сначала выживание, затем души, затем HP. Лучший итог — ' +
      value(solve(s)) +
      '. При равенстве подходят все равноценные пути.';
    if (!isFinite(solve(s))) {
      answers.push('Победа невозможна');
      correct = [opts.length];
      why = 'Победы нет при любом продолжении. Вернись к прошлому выбору или смени спутника.';
    }
  }
  const good = correct.includes(answer);
  if (at < 0 && q >= 2 && answer === null) {
    info =
      'Сейчас у тебя ' +
      run.h +
      ' HP и ' +
      run.r +
      ' душ. Для каждого варианта уже найдено лучшее продолжение. Прибавь награду за текущий этап к будущим душам. При равенстве сравни остаток HP.' +
      table(
        ['Решение', 'За этап', 'Дальше', 'HP в конце'],
        options(run).map((a) => {
          const v = solve(a.next),
            gain = run.m ? enemy(run)[5] : a.next.m ? enemy(a.next)[5] : a.next.r - run.r;
          return isFinite(v)
            ? [a.title, gain, Math.floor(v / 1000) - run.r - gain, v % 1000]
            : [a.title, '—', '—', 'Поражение'];
        }),
      );
  }
  if (at >= 0 && q === 3 && step > 0 && answer === null)
    info = info.split('<br>')[1] + ' Вспомни порог прошлого шага.';
  quiz = step;
  popup(
    '<div class="stack"><div class="eyebrow">Око судьбы · ' +
      (step + 1) +
      ' / ' +
      (rows.length + 1) +
      '</div><h2>' +
      prompt +
      '</h2>' +
      (step === 0
        ? '<p>Беллман идёт от финиша назад. Сначала вычислим пороги HP для выбранного пути, затем сравним выгоду разных решений.</p>'
        : '') +
      (at >= 0 && q === 0
        ? '<small>Подсказка · прибавь потери к нужному остатку или вычти лечение. Минимум для жизни — 1 HP.</small>'
        : '') +
      '<div>' +
      info +
      '</div><div class="flex">' +
      answers.map((a, i) => btn('answer:' + i, a, answer === i ? 'gold' : '', good)).join('') +
      '</div>' +
      (answer === null
        ? ''
        : '<div class="note">' +
          (good
            ? 'Верно. ' + why
            : 'Попробуй ещё раз. ' +
              (at < 0
                ? 'Учитывай весь поход.'
                : q < 2
                  ? why
                  : 'Проверь, сколько HP потребуется после этапа.')) +
          '</div>') +
      (good ? btn(at < 0 ? 'return' : 'continueStudy', at < 0 ? 'К плану' : 'Дальше →', 'gold') : '') +
      '</div>',
  );
}
