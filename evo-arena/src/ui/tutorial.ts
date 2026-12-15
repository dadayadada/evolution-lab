const hints = {
  map: 'Отметь запас для победы. Затем сравни награду сейчас и лучшее продолжение.',
  battle: 'Оставь блок на опасный ход.',
  genes: 'Найди скрытый признак и передай его через поколение.',
  exit: 'Сравни гарантированный выход и риск продолжения.',
  inherit: 'Выбери источники генов, затем найди мутацию.',
  select: 'Сравни пригодность для похода и ценность для селекции.',
};
function academy() {
  return `<h1>Школа крепости</h1><p>В практике можно ошибаться. В контроле учитывается первая попытка.</p>
 <div class="cards">${Object.keys(titles)
   .map((k, i) => {
     const records = db.attempts.filter((x) => x.key === k && x.exam).slice(0, 3);
     const done = ['map', 'battle'].includes(k)
       ? records.filter((x) => x.pass).length >= 2
       : records[0]?.pass;
     return `<article><small>0${i + 1} · ${done ? 'Зачёт' : db.lessons[k] ? 'Практика пройдена' : 'Новый урок'}</small><h2>${titles[k]}</h2><p>${hints[k]}</p>${btn('lesson:' + k, 'Практика', 'gold')}${btn('exam:' + k, 'Контроль')}<p>${['map', 'battle'].includes(k) ? 'Зачёт за 2 из 3' : 'Зачёт за последнюю попытку'} · ${records.map((x) => (x.pass ? '✓' : '×')).join(' ')}</p></article>`;
   })
   .join('')}</div>
 <section><h2>Журнал обучения</h2>${table(
   ['Задание', 'Режим', 'Первая попытка'],
   db.attempts.slice(0, 20).map((a) => [titles[a.key], a.exam ? 'Контроль' : 'Практика', a.reason]),
 )}</section>`;
}

let guide = 0;
function intro() {
  const [name, body, selector] = [
    [
      'Крепость',
      'Собери до трёх бойцов. На карточке каждого открываются гены, недостатки и особый приём.',
      'inspect:' + db.hero,
    ],
    [
      'Карта',
      'Выбери светящийся узел. Между боями можно уйти с добычей. При поражении теряется добыча. Отряд вернётся в крепость.',
      'plan',
    ],
    [
      'Арена',
      'В тренировке можно проверить порядок ходов без потерь. Выбирай бойца и приём. На следующем ходу ему понадобится отдых.',
      'train',
    ],
    [
      'План',
      'На арене нажми на любой будущий ход и назначь бойца. Сравни два плана. Оптимум появится в хронике после боя.',
      'history',
    ],
    [
      'Ковен',
      'Подбери пару одного класса и схему наследования. После скрещивания родители навсегда исчезнут, останется один потомок.',
      'coven',
    ],
  ][guide];
  document.querySelectorAll('.highlight').forEach((el) => el.classList.remove('highlight'));
  document.querySelector('[data-do="' + selector + '"]')?.classList.add('highlight');
  id('guide').innerHTML =
    `<section><small>${guide + 1} / 5</small><h2>${name}</h2><p>${body}</p>${btn('nextIntro', guide === 4 ? 'К практике' : 'Далее', 'gold')}${btn('hideIntro', 'Закрыть')}</section>`;
}
