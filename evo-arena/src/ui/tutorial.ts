const modules = ['Крепость', 'Карта и Беллман', 'Бой и ресурсы', 'Босс и оценка', 'Эволюция'];
function openTour(part = 0) {
  if (practice || id('practiceFrame')) return;
  const frame = document.createElement('iframe'),
    focus = document.activeElement as HTMLElement,
    root = document.documentElement;
  const previous = root.style.overflow;
  frame.id = 'practiceFrame';
  frame.title = 'Тренировочный поход';
  frame.srcdoc = tourSource.replace('<html', '<html data-practice="' + part + '"');
  frame.addEventListener('load', () => frame.contentWindow.focus(), { once: true });
  frame.addEventListener(
    'finishPractice',
    () => {
      frame.remove();
      root.style.overflow = previous;
      focus?.focus({ preventScroll: true });
    },
    { once: true },
  );
  root.style.overflow = 'hidden';
  document.body.append(frame);
}
function bestMove() {
  const bestNow = solve(run);
  return options(run).findIndex((a) => solve(a.next) === bestNow);
}
function* walkthrough(start) {
  const note = (selector, title, text) => ({ selector, title, text });
  const press = (action, title, text) => ({
    selector: '[data-do="' + action + '"]',
    title,
    text,
    action,
  });
  if (start === 0) {
    section = 0;
    yield press(
      'chapter:0',
      'Разбей четыре колокола',
      'В каждом подземелье освободи пленников и победи босса. Победа открывает следующий район. Нажми «Ворота изгнанных». Это тренировка, твой поход и коллекция сохранятся.',
    );
    yield note(
      '.chosenHero',
      'Твой первый спутник',
      'Сейчас у тебя один Безликий. За победы ты получишь других существ. Между походами их можно скрещивать и выбирать, кто лучше справится со следующим боссом.',
    );
    yield note(
      '.dossier',
      'Изучи стихию',
      'Звонарь пепла обжигает. «Ледяное сердце» защищает от ожога и даёт 35% к урону против него. Пока такой особенности нет, спасут правильные действия.',
    );
    yield press(
      'powers',
      'Проверь особенности',
      'В справочнике можно проверить, что делает каждая мутация. Посмотри, кто защищает от ожога и какой признак стоит искать для следующего района.',
    );
    yield {
      ...note(
        '#modal form button',
        'Вернись к спутнику',
        'На карте виден тип босса. Огонь сдерживает Ледяное сердце, лёд — Пламя крови, яд — Чистая кровь. Закрой справочник.',
      ),
      action: 'dismiss',
    };
    yield press(
      'launch',
      'Сначала составь план',
      'Выжить важнее всего. Среди победных маршрутов ищи тот, где больше спасённых душ. При равенстве выбирай больший остаток HP. Открой карту.',
    );
  }
  if (start <= 1) {
    section = 1;
    yield note(
      '.planBar',
      'Что ты прогнозируешь',
      'Это итог всего похода при отмеченном маршруте и точных действиях в боях. Карта показывает, сколько душ спасёшь и с каким здоровьем выйдешь. Сам бой ещё предстоит сыграть.',
    );
    yield press(
      'pin',
      'Сохрани исходный план',
      'Нажми «Запомнить план А». Сравним с ним две замены. В строках карты число слева — HP на входе и выходе, справа — итог при замене одного шага.',
    );
    yield press(
      'path:30',
      'Обменяй защиту на души',
      'Оберег ослабляет финального босса. Вместо него выбери «Кровавую дань». Заплатишь 16% максимума HP за две души. Хватит ли здоровья на два боя?',
    );
    yield press(
      'path:40',
      'Проверь риск в бастионе',
      'Знахарка отдаёт две души. Рыцарь охраняет четыре, но у него каменная кожа и тяжёлые удары. Выбери рыцаря и посмотри на новый финиш.',
    );
    yield note(
      '.compareRoute',
      'Сравни оба маршрута',
      'Новый план спасает больше душ и оставляет героя в живых. Поэтому он выгоднее, даже если на финише останется меньше HP. При нехватке здоровья верни оберег или пропусти бой.',
    );
    yield press(
      'study',
      'От финиша к началу',
      'Открой «Око судьбы». Метод Беллмана сначала оценивает, что нужно на последних этапах. Так можно понять, какой расход допустим сейчас.',
    );
    for (let n = 0; n < 2; n++) {
      const r = trace(run).rows[5 - n];
      const button = Array.from(id('body').querySelectorAll<HTMLElement>('[data-do^="answer:"]')).find(
        (el) => el.textContent === r.need + ' HP',
      );
      yield press(
        button.dataset.do,
        n ? 'Прибавь потери в бастионе' : 'Оставь 1 HP после босса',
        'После этапа нужно ' +
          r.after +
          ' HP. Этот бой по плану стоит ' +
          r.cost +
          ' HP. Минимум на входе равен ' +
          r.after +
          ' + ' +
          r.cost +
          ' = ' +
          r.need +
          '. Выбери этот ответ.',
      );
      if (!n)
        yield press(
          'continueStudy',
          'Теперь на шаг назад',
          'Нужное здоровье перед боссом станет обязательным остатком после предыдущего боя. Перейди к бастиону.',
        );
    }
    yield {
      ...note(
        '#modal form button',
        'Обратный ход',
        'В обычной игре можешь так проверить все комнаты. У костра вычитай лечение, но оставляй хотя бы 1 HP до огня. Закрой окно, чтобы проверить план в бою.',
      ),
      action: 'dismiss',
    };
    yield press(
      'resume',
      'Проверь план на практике',
      'Ромб указывает запланированное действие. После каждого выбора прогноз обновляется. Даже с хорошим планом можно потерять лишнее здоровье. Войди в район.',
    );
  }
  if (start <= 2) {
    section = 2;
    yield press(
      'act:1',
      'Проверим, что стоит обход',
      'Сделай пробный ход через старый лаз. Он сохранит HP, но за воротами останутся три души. Дальше мы отменим этот ход.',
    );
    yield press(
      'undo',
      'Верни три души в план',
      'Ты избежал боя, но уже не сможешь спасти всех 24 пленников. Отмени ход. Так можно проверить другую ветку, пока поход не завершён.',
    );
    yield press(
      'hint',
      'Сравни продолжения',
      'Включи подсказку Беллмана. Под ходами появится лучший достижимый финиш с учётом всех будущих решений. Золотом отмечены равноценные оптимальные варианты.',
    );
    yield press(
      'future',
      'Посмотри путь целиком',
      'Открой разбор. Он показывает одну из оптимальных последовательностей, включая бои. На каждом шаге видно, как изменятся HP, сила и число душ.',
    );
    yield note(
      '#body tbody tr:first-child',
      'Как читать расчёт',
      'В этой строке указаны место, действие и ресурсы после него. В конце списка — лучший финиш. Если допустишь ошибку, расчёт построит новый путь из твоего состояния.',
    );
    yield {
      ...note(
        '#modal form button',
        'Возвращайся к воротам',
        'Закрой разбор. Сам поход остаётся пошаговым. Подсказка не выполняет действия за тебя.',
      ),
      action: 'dismiss',
    };
    yield press(
      'act:0',
      'Зайди в бой',
      'За победу над псом получишь три души и существо. Выбери стража. Смотри на итог внизу кнопки, а не только на расход в этой комнате.',
    );
    yield note(
      '.forecast',
      'Что собирается делать враг',
      '«Сейчас» — ответ после твоего действия, если враг выживет. «Следом» — намерение ещё через ход. Выпад нанесёт 13 до применения приёма. После него ожидается сокрушение.',
    );
    yield note(
      '.choices',
      'Сравни цену приёмов',
      'На каждой кнопке указано, сколько HP потеряете вы оба. Внизу — прогноз всего похода. Серые приёмы требуют силы или восстанавливаются один ход.',
    );
    yield note(
      '.budget',
      'Запас на ошибку',
      'Это количество HP, которое ещё можно потерять сверх плана и всё же выжить. Даже если ты выживешь, лишняя потеря может ухудшить оценку.',
    );
  }
  const entryText = [
    '',
    'Восстанови потерянные HP. Уголь усилит все атаки, ритуал даст два заряда с меткой, но с этим спутником отдых оставляет на финише больше HP.',
    'Ткач держит пять душ, быстрый дозорный три. Войти с полной силой выгодно — печать отменит первый тяжёлый ответ.',
    'Мы уже проверили, что на босса хватит HP. Отдай часть здоровья за две души. С другим спутником здесь может понадобиться оберег.',
    'Выбери рыцаря за четыре души. За обход не дают ни душ, ни существа. Второй мини-босс слабее, но начинает со стихийных чар.',
    'Последние десять пленников за колоколом. Босса нельзя обойти. При половине HP он сменит порядок атак и станет бить на 15% сильнее.',
  ];
  let seen = new Set(),
    secondPhase = false;
  while (start <= 3 && run.s < 6) {
    if (run.s === 5) section = 3;
    const i = bestMove(),
      a = options(run)[i],
      stage = run.s;
    if (!run.m) {
      yield press('act:' + i, rooms[stage] + ' · ' + a.title, entryText[stage]);
      continue;
    }
    if (second(run) && !secondPhase) {
      secondPhase = true;
      yield note(
        '.forecast',
        'Началась вторая фаза',
        'Урон сверх порога половины HP не переносится. Босс уже сменил порядок приёмов. Проверь новое намерение и сохрани силу для защиты от чар.',
      );
    }
    const [intentName, , kind] = intent(run),
      charged = run.k,
      kill = !a.next.m;
    let why = {
      1: 'Удар наносит урон и даёт один заряд силы. Максимум — два. Повторить один приём сразу нельзя.',
      2:
        kind === 1
          ? 'Контрудар отражает 82% сокрушения и ставит метку. Следующий приём получит прибавку к урону.'
          : 'Стойка уменьшает урон, очищает от яда и ожога и ставит метку. Она добавит к следующему приёму 40% силы атаки.',
      3:
        kind === 4
          ? 'Печать тратит один заряд, блокирует урон и не даёт наложить ожог.'
          : 'Печать тратит заряд и отменяет ответ. Против каменной кожи она особенно эффективна.',
      4: 'Обет стоит двух зарядов и 6,5% максимума HP. Даже добивание требует этой платы.',
    }[a.id];
    if (seen.has(a.id) && kind !== 4)
      why = kill
        ? 'Добивание отменит ответ. Остаток силы и метка перейдут дальше.'
        : kind === 1
          ? 'Сокрушение сильнее выпада. Потрать ход на защиту и сохрани HP для следующих ударов.'
          : kind === 2
            ? 'Враг не отвечает. Используй передышку, чтобы нанести урон.'
            : kind === 3
              ? 'Каменная кожа ослабляет обычный удар. Сравни, сколько силы останется для следующего хода.'
              : 'Сравни ближайший урон с итогом похода. Выгодный приём сохраняет лучший возможный финиш.';
    if (stage === 2 && run.j === 0 && run.m === enemy(run)[1])
      why =
        'Кровавый обет за 2 силы бьёт мощно, но отнимает и твои HP. Здесь печать за 1 силу полностью остановит сокрушение.';
    if (charged && a.id === 1)
      why =
        'Метка усиливает удар. ' +
        (kill ? 'Добей врага до его ответа.' : 'Удар восстановит заряд силы.');
    const alternatives = options(run).filter((b) => b !== a && solve(b.next) < solve(run));
    if (alternatives.length && stage === 5)
      why += ' Приём «' + alternatives[0].title + '» даст худший итог.';
    seen.add(a.id);
    yield press(
      'act:' + i,
      intentName + ' → ' + a.title,
      why + ' Врагу −' + (run.m - a.next.m) + ' HP, тебе −' + a.paid + ' HP.',
    );
    if (kill && stage !== 5)
      yield press(
        'return',
        'Победа над стражем',
        'Существо уже в ковене. Оно останется у тебя даже при поражении. В первых двух районах добыча I тира, в следующих двух — II. Продолжи поход.',
      );
  }
  if (start <= 3) {
    yield note(
      '.verdict',
      'Как получить S',
      'Ты повторил лучший финиш Безликого. Все равноценные пути дают S. За недобор душ или HP оценка снижается до A, B или C. В разборе видно, на каком ходу ухудшился прогноз.',
    );
    yield note(
      '.prizes .prize:first-child',
      'Награда за точные решения',
      'За S босс даёт пять существ, за A четыре, за B три, за C два. Их характеристики различаются. При полном тире лишние награды ждут в крепости.',
    );
    yield press(
      'rewardLab',
      'Подготовься к следующему району',
      'Вторая локация опаснее. Перейди к отбору родителей. В ковене уже появятся полученные за поход существа.',
    );
  }
  section = 4;
  yield note(
    '#targetArea',
    'Для кого нужна эволюция',
    'Цель — Собор пустых. У ледяного босса слабость к «Пламени крови». Выбери район до скрещивания, чтобы сравнивать существ именно для этого похода.',
  );
  yield note(
    '.tiers',
    'Три тира',
    'В каждом тире до десяти мест. В «Все виды» можно увидеть ещё не открытые облики. Можно выбрать родителей разных тиров — при переключении вкладок пара сохранится.',
  );
  yield press(
    'parent:1',
    'Выбери выносливого родителя',
    'Нужны здоровье и броня. HP определяет, сколько урона можно пережить. Броня уменьшает каждый ответ врага. Выбери первого бойца по подсветке.',
  );
  yield press(
    'parent:2',
    'Добавь атаку и скорость',
    'Этот боец хорошо атакует. Каждая единица скорости сверх скорости врага уменьшает входящий урон ещё на 1. Возьми его вторым родителем.',
  );
  yield note(
    '#mode',
    'Распредели признаки',
    'При схеме «По половине» А даёт здоровье и атаку. При «Через один ген» — здоровье и скорость. При «Крайних генах» — здоровье и броню. Остальное берётся у Б. Сейчас подберём схему в сравнении.',
  );
  yield note(
    '.pair',
    'Два родителя → один потомок',
    'При подтверждении скрещивания ты потратишь обоих родителей. Пока можешь поменять их местами или снять выбор. В тренировке основная коллекция защищена.',
  );
  yield press(
    'seal',
    'Гарантируй повышение',
    'За первую победу в одном из первых трёх районов дают печать. Для пары одного тира она гарантирует повышение на одну ступень. Включи её для этой пары.',
  );
  yield note(
    '.heredity',
    'Наследование особенности',
    'Если особенность есть у обоих, одна передастся гарантированно. У одного — шанс 50%. Без особенностей у родителей шанс новой составляет 5%.',
  );
  yield press(
    'pairLab',
    'Сравни схемы скрещивания',
    'В трёх схемах меняется, какие два признака передаёт каждый родитель. С учётом порядка это шесть вариантов. Открой сравнение.',
  );
  yield note(
    '#variants tbody tr:nth-child(3)',
    'Что рассчитывает Беллман',
    'Каждая строка — прогноз для первого кандидата. Победа означает шанс пройти район, души — среднее с учётом поражений, HP — остаток при победе. «Лучше» показывает шанс превзойти лучшего родителя.',
  );
  yield press(
    'useRule:2',
    'Собери сильные стороны',
    'Выбери «Крайние гены» в порядке А × Б. Первый передаст HP и броню, второй — атаку и скорость. Сумма характеристик не выравнивается.',
  );
  yield press(
    'evolve',
    'Проверь наследование',
    'Открой прогноз выбранной пары. Посмотри, откуда взят каждый признак. У младших тиров ниже пределы характеристик.',
  );
  yield press(
    'confirmPair',
    'Подтверди скрещивание',
    'Первый кандидат получит выбранную схему, остальные два — другие. У всех один тир. Один случайный признак может уменьшиться, увеличиться или остаться прежним.',
  );
  yield note(
    '.candidates section:first-child .result',
    'Выбери одного из трёх',
    'Сравни финиш по Беллману. Больше душ важнее, при равенстве важнее HP. Для будущих поколений можно сохранить редкую особенность. Рост силы не гарантирован.',
  );
  const values = brood.candidates.map((p) => fitness(p)),
    index = values.indexOf(Math.max(...values));
  yield note(
    '.candidates section:nth-child(' + (index + 1) + ') strong',
    'Мутация одного признака',
    'Один признак может потерять 5% или 15%, получить 10%, 20% или 30% либо остаться прежним. Изменения округляются. Даже удачный бросок ограничен пределом тира.',
  );
  yield press(
    'pickChild:' + index,
    'Отбор потомства',
    'Для этого района лучший прогноз — ' +
      resultText(values[index]) +
      '. Оставь выделенного кандидата. Двое других исчезнут.',
  );
  yield press(
    'reveal',
    'Рождение',
    'Посмотри результат скрещивания. Нажми «Пропустить», чтобы перейти к подробному сравнению.',
  );
  yield note(
    '.evoDelta',
    'Проверь, что изменилось',
    'Сверху ты видишь, что передал родитель и как признак изменился. Внизу — сравнение боевых характеристик с учётом особенностей.',
  );
  yield press(
    'collect',
    'Сохрани выбор',
    'Нажми «Готово». Последние двенадцать скрещиваний можно проверить в журнале отбора.',
  );
  yield press(
    'journal',
    'Проверь журнал',
    'Открой историю скрещиваний. Здесь можно проверить, улучшали ли твои решения результат в выбранном районе.',
  );
  yield note(
    '#body tbody tr:first-child',
    'Сравни одинаковые условия',
    'Последние два столбца показывают, чего смогли бы добиться лучший родитель и выбранный потомок при оптимальной игре в одном и том же районе.',
  );
  yield {
    ...note(
      '#modal form button',
      'К следующему походу',
      'Вернись в ковен. Проверить наследование конкретного существа можно и позже через инвентарь.',
    ),
    action: 'dismiss',
  };
  yield press(
    'deploy:' + hero,
    'Испытай потомка',
    'Перейди на карту второго района. Новый спутник меняет цену боёв и доступные маршруты. Лучшим теперь может стать другой план.',
  );
  yield {
    ...note(
      '.planBar',
      'Теперь твой ход',
      'Пройди все четыре района. Сравнивай маршруты, трать силу с расчётом и подбирай потомков под следующего босса. Нажми «К игре», чтобы вернуться туда, где остановился.',
    ),
    end: true,
  };
}
let section = 0,
  steps,
  currentStep,
  ring,
  coach,
  busy = false,
  skipPractice = false;
function stopTour() {
  window.frameElement.dispatchEvent(new Event('finishPractice'));
}
function placeCoach(center = false) {
  if (!currentStep || !coach.isConnected) return;
  const target = document.querySelector(currentStep.selector);
  if (!target) return;
  const w = innerWidth,
    h = innerHeight;
  if (center) {
    target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    if (!id('modal').open && target.getBoundingClientRect().top < 80) window.scrollBy(0, -95);
  }
  const r = target.getBoundingClientRect();
  const x = Math.max(0, r.left - 5),
    y = Math.max(0, r.top - 5),
    right = Math.min(w, r.right + 5),
    bottom = Math.min(h, r.bottom + 5);
  Object.assign(ring.style, {
    left: x + 'px',
    top: y + 'px',
    width: Math.max(0, right - x) + 'px',
    height: Math.max(0, bottom - y) + 'px',
  });
  const a = coach.offsetWidth,
    b = coach.offsetHeight,
    gap = 12;
  let l = (x + right - a) / 2,
    t = (y + bottom - b) / 2;
  if (right + a + gap + 10 < w) l = right + gap;
  else if (x > a + gap + 10) l = x - a - gap;
  else if (h - bottom > b + gap + 10) t = bottom + gap;
  else if (y > b + gap + 10) t = y - b - gap;
  else {
    t = y > h - bottom ? 10 : h - b - 10;
    l = x > w - right ? 10 : w - a - 10;
  }
  coach.style.left = Math.max(8, Math.min(w - a - 12, l)) + 'px';
  coach.style.top = Math.max(8, Math.min(h - b - 12, t)) + 'px';
}
function nextTour() {
  busy = false;
  currentStep = steps.next().value;
  if (!currentStep) return stopTour();
  const { selector, title, text, action, end } = currentStep;
  const target = document.querySelector(selector);
  const host = id('modal').open ? id('modal') : document.body;
  host.append(ring, coach);
  coach.innerHTML =
    '<div class="mentorTop"><select aria-label="Раздел тренировки" id="part">' +
    modules
      .map(
        (x, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === section ? 'selected' : '') +
          '>' +
          (i + 1) +
          ' / 5 · ' +
          x +
          '</option>',
      )
      .join('') +
    '</select><button data-tour="exit" title="Выйти из обучения (Esc)">Выйти ×</button></div>' +
    '<div class="mentorProgress">' +
    modules.map((_, i) => '<i class="' + (i <= section ? 'lit' : '') + '"></i>').join('') +
    '</div><h3>' +
    title +
    '</h3><p>' +
    text +
    '</p>' +
    '<div class="mentorBottom"><button data-tour="again" title="Повторить раздел">↻ Повторить</button>' +
    (action
      ? '<b>Нажми на выделенное</b>'
      : '<button class="gold" data-tour="' +
        (end ? 'exit' : 'next') +
        '">' +
        (end ? 'К игре' : 'Дальше →') +
        '</button>') +
    '</div>';
  id('part').onchange = (e) => beginTour(+(e.target as HTMLSelectElement).value);
  if (!target) {
    coach.querySelector('p').textContent =
      'Этот шаг недоступен. Повтори раздел или выбери другой в списке.';
    return;
  }
  if (action) target.focus({ preventScroll: true });
  else coach.querySelector('.mentorBottom .gold').focus({ preventScroll: true });
  placeCoach(true);
}
function beginTour(part) {
  busy = false;
  currentStep = null;
  ring.remove();
  coach.remove();
  clearTimeout(revealTimer);
  id('modal').close();
  id('modal').classList.remove('summoning');
  section = part;
  skipPractice = true;
  restart(false);
  if (part > 0) launch();
  if (part >= 2) {
    editing = false;
    itinerary = [0, 0, 0, 0, 0, 0];
  }
  if (part >= 3) {
    advice = true;
    const until = part === 3 ? 5 : 6;
    while (run.s < until) act(bestMove());
    if (part === 4) {
      phase = 'lab';
      chapter = 1;
      tier = 0;
      parents = [];
    }
  }
  skipPractice = false;
  topView();
  render();
  steps = walkthrough(part);
  nextTour();
}
function runTour() {
  ring = document.createElement('div');
  ring.id = 'spotlight';
  coach = document.createElement('div');
  coach.id = 'mentor';
  coach.setAttribute('aria-live', 'polite');
  document.body.classList.add('training');
  window.addEventListener(
    'click',
    (e) => {
      if (coach.contains(e.target)) {
        const cmd = (e.target as Element).closest<HTMLElement>('[data-tour]')?.dataset.tour;
        if (cmd === 'exit') stopTour();
        if (cmd === 'next') nextTour();
        if (cmd === 'again') beginTour(section);
        return;
      }
      const hit = currentStep && document.querySelector(currentStep.selector);
      if (!busy && currentStep?.action && hit?.contains(e.target)) {
        busy = true;
        if (currentStep.action === 'dismiss') {
          e.preventDefault();
          id('modal').close();
        }
        setTimeout(nextTour, 0);
        return;
      }
      e.stopImmediatePropagation();
      e.preventDefault();
      placeCoach(true);
      ring.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 270 });
    },
    true,
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        return stopTour();
      }
      if (e.key === 'Tab') {
        const allowed = [...coach.querySelectorAll('button,select')];
        if (currentStep?.action) allowed.push(document.querySelector(currentStep.selector));
        e.preventDefault();
        allowed[
          (allowed.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + allowed.length) %
            allowed.length
        ]?.focus({ preventScroll: true });
      }
    },
    true,
  );
  new MutationObserver(() => {
    if (!busy && currentStep) placeCoach();
  }).observe(id('body'), { childList: true, subtree: true });
  window.addEventListener('scroll', () => placeCoach(), true);
  window.addEventListener('resize', () => placeCoach(true));
  beginTour(+document.documentElement.dataset.practice);
}
