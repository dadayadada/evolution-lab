function regionSelect() {
  return pick('region', realms.slice(0, Math.min(4, db.open + 1)), chapter);
}
function opening() {
  return `<section class="prologue">${landscape()}<div><small>Пролог　 /　 Первый колокол</small><h1>Последний звон</h1>
 <p>Четыре колокола удерживают души за стенами крепости. Безликий нашёл у ворот двух уцелевших. Вместе они могут добраться до звонаря.</p>
 <div class="crew">${party()
   .map((p) => '<div>' + pet(p.n) + '<h2>' + names[p.n] + '</h2> I · ' + classLabel(p) + '</div>')
   .join('')}</div>
 ${btn('oath', 'Собрать отряд →', 'gold')}${btn('glossary', 'Что означают символы?')}</div></section>`;
}
function home() {
  if (db.intro) return opening();
  const squad = party();
  return `<div class="hero">${landscape()}<div><small>Крепость изгнанных　 /　 Район 0${chapter + 1}</small><h1>${realms[chapter]}</h1>
 <p>${bosses[chapter]} · ${icon('heart')} ${bossHealth[chapter]}　${scripts[chapter].map((k) => icon(attacks[k][1], attacks[k][0] + ' · ' + attacks[k][4])).join(' ')}</p>
 ${btn('plan', 'Карта похода →', 'gold')} <small>Добыча · тир ${tierLabel(chapter)}</small> ${btn('train', 'Тренировка с боссом')}${btn('glossary', 'Ресурсы')}</div></div>
 <div class="regions">${realms.map((n, i) => btn('region:' + i, `<small>${i > db.open ? 'Закрыто' : elements[i][0] + '　' + (db.marks[i] || '')}</small><strong>${n}</strong>${icon('soul')} ${db.records[i]} / 24`, chapter === i ? 'on' : '', i > db.open)).join('')}</div>
 ${db.open === 4 ? msg('Четыре колокола разбиты. Спасено по лучшим походам · ' + sum(db.records) + ' / 96') : ''}
 <div class="line"><h2>Отряд · ${squad.length}/3</h2>${btn('classes', 'Классы')}${btn('coven', 'Ковен →')}</div>
 <div class="crew">${[0, 1, 2]
   .map((i) => {
     const p = squad[i];
     return p
       ? btn(
           'inspect:' + p.uid,
           pet(p.n) + '<div><b>' + names[p.n] + '</b> · ' + classLabel(p) + stats(p) + '</div>',
         )
       : btn('scroll', '＋ Выбрать из коллекции');
   })
   .join('')}</div>
 <p>${db.list.length === 3 ? 'Выбери район и открой карту. Для безопасного боя нажми «Тренировка».' : 'Чтобы заменить бойца, выведи его из отряда и выбери другого.'}</p>
 <h2 id="collection">Коллекция · ${db.list.length}/30</h2>${collection(false)}`;
}
function render() {
  closePop();
  id('hint').hidden = true;
  muster();
  id('guide').innerHTML = '';
  const locked = view === 'road' || view === 'map' || db.intro || !!db.brood;
  id('tabs').innerHTML = locked
    ? '<small>' +
      (db.intro
        ? 'Пролог'
        : db.brood
          ? 'Выбор потомства'
          : practice
            ? 'Безопасная тренировка'
            : 'Поход') +
      '</small>'
    : [
        ['home', 'Крепость'],
        ['coven', 'Ковен'],
        ['study', 'Обучение'],
        ['history', 'Хроника'],
      ]
        .map(([k, n]) => btn(k, n, k === view ? 'on' : ''))
        .join('');
  id('help').hidden = locked;
  id('reset').hidden = locked;
  id('fund').innerHTML = btn('glossary', icon('ash') + ' ' + db.ash, 'small');
  id('app').innerHTML = {
    home,
    coven,
    road,
    report,
    map: () => (session.aftermath ? aftermath() : dungeon()),
    study: academy,
    task: exercise,
    history: historyView,
  }[view]();
  if (view === 'road') session.selected = unit;
  if (!practice) save();
}
function nav(k) {
  if (practice) leavePractice();
  stage = 0;
  view = k;
  render();
  window.scrollTo(0, 0);
}
document.addEventListener('change', (e) => {
  const el = e.target as HTMLSelectElement;
  if (busy) return;
  if (el.id === 'goal') {
    goal = +el.value;
    render();
  }
  if (el.id === 'scheme') {
    scheme = +el.value;
    render();
  }
  if (el.id === 'region') {
    chapter = +el.value;
    render();
  }
});
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button');
  if (!b || busy) return;
  const [k, arg] = (b.dataset.do || b.id).split(':'),
    i = +arg;
  if (!k) return;
  if (k !== 'nextIntro') {
    id('guide').innerHTML = '';
    document.querySelectorAll('.highlight').forEach((el) => el.classList.remove('highlight'));
  }
  switch (k) {
    case 'help':
      nav('home');
      guide = 0;
      intro();
      return;
    case 'nextIntro':
      if (++guide === 5) return nav('study');
      intro();
      return;
    case 'hideIntro':
      break;
    case 'reset':
      if (!confirm('Стереть прогресс этой кампании и начать со стартовой тройкой?')) return;
      freshDB();
      chapter = tier = scheme = goal = 0;
      parents = [];
      seal = practice = false;
      session = null;
      return nav('home');
    case 'home':
    case 'history':
    case 'study':
    case 'coven':
      return nav(k);
    case 'region':
      chapter = i;
      break;
    case 'tier':
      tier = i;
      break;
    case 'classes':
      return classBook(view === 'coven' ? tier : dropTier[chapter]);
    case 'bookTier':
      return classBook(i);
    case 'glossary':
      return glossary();
    case 'oath':
      oath();
      return;
    case 'scroll':
      id('collection').scrollIntoView();
      return;
    case 'hero':
      if (db.squad.includes(i)) {
        if (db.squad.length === 1) return note('Нужен хотя бы один боец');
        db.squad = db.squad.filter((j) => j !== i);
      } else if (db.squad.length < 3) db.squad.push(i);
      else return note('Сначала освободи место в отряде');
      break;
    case 'scheme':
      scheme = i;
      break;
    case 'population':
      return populationBook();
    case 'covenStep':
      return navigateCovenStep(i);
    case 'clearPair':
      parents = [];
      seal = false;
      stage = 0;
      break;
    case 'stage':
      stage = i;
      break;
    case 'plan':
      startTrip();
      return;
    case 'train':
      startTrip(true);
      return;
    case 'node':
      site = i;
      break;
    case 'visit':
      visit(i);
      return;
    case 'offer':
      visit(i, 0);
      return;
    case 'rescue':
      visit(i, 1);
      return;
    case 'returnMap':
      if (view === 'map') {
        session.aftermath = false;
        render();
      }
      return;
    case 'retreat':
      if (
        view === 'road' &&
        !practice &&
        confirm('Выйти из похода? Отряд вернётся в крепость. Добыча этого похода будет потеряна.')
      )
        finishTrip('Бегство');
      return;
    case 'exit':
      if (view === 'map' && confirm('Завершить поход с текущей добычей?')) finishTrip('Отступление');
      return;
    case 'unit':
      unit = model.moves(room())[0] === -1 ? model.actor(room(), -1) : i;
      break;
    case 'slot':
      planning = i;
      draft = unit;
      if (session.plans[i] >= 0) draft = session.plans[i] >> 2;
      break;
    case 'draft':
      draft = i;
      break;
    case 'cancelPlan':
      planning = -1;
      break;
    case 'assign':
      session.plans[planning] = i;
      if (planning === room().turn && i >= 0) unit = i >> 2;
      planning = -1;
      break;
    case 'clearSlot':
      delete session.plans[planning];
      planning = -1;
      break;
    case 'wipe':
      session.plans = {};
      planning = -1;
      break;
    case 'compare':
      compare();
      return;
    case 'pin':
      session.saved = {
        state: JSON.stringify(room()),
        plans: copy(session.plans),
        html: session.preview,
      };
      note('Вариант А сохранён');
      break;
    case 'recall':
      session.plans = copy(session.saved.plans);
      planning = -1;
      break;
    case 'eye':
      checkMove(i);
      return;
    case 'leave':
      leavePractice();
      return;
    case 'undo':
      undo();
      return;
    case 'act':
      return playTurn(i);
    case 'review':
      session = db.history[i];
      view = 'report';
      break;
    case 'replay':
      replay(i, +b.dataset.do.split(':')[2]);
      return;

    case 'catalog':
      return popup(
        '<h2>Тир ' +
          ranks[tier] +
          '</h2><div class="cards">' +
          kinds[tier].map((n) => '<article>' + pet(n) + names[n] + '</article>').join('') +
          '</div>',
      );
    case 'inspect':
      return inspectPet(i);
    case 'test':
    case 'fight':
      return checkPet(i, k);
    case 'skin':
      if (db.ash >= 2) {
        const p = findPet(i),
          all = kinds[rank(p.n)];
        p.n = all[(all.indexOf(p.n) + 1) % 3];
        db.ash -= 2;
      }
      break;
    case 'release':
      if (db.list.length > 1 && confirm('Освободить существо навсегда?')) {
        db.list = db.list.filter((x) => x.uid !== i);
        parents = parents.filter((k) => k !== i);
        db.hero = player().uid;
      }
      break;
    case 'reserve':
      return reserveView();
    case 'claim':
    case 'dust': {
      const p = db.reserve.shift();
      if (k === 'dust') db.ash++;
      else storePet(p, true);
      render();
      return reserveView();
    }
    case 'parent':
      if (
        !parents.includes(i) &&
        (!db.list.includes(findPet(i)) ||
          parents.length >= 2 ||
          (parents.length && !compatible(findPet(parents[0]), findPet(i))))
      )
        return note('Выбери двух бойцов одного класса');

      stage = 0;
      window.scrollTo(0, 0);
      parents = parents.includes(i) ? parents.filter((x) => x !== i) : [...parents, i];
      if (parents.length === 2) stage = 1;
      seal = false;
      break;
    case 'swap':
      parents.reverse();
      break;
    case 'seal':
      seal = !seal;
      break;
    case 'breed':
      window.scrollTo(0, 0);
      return breed();
    case 'forecast':
      forecast();
      return;
    case 'keep': {
      const a = db.brood.keep;
      db.brood.keep = a.includes(i) ? [] : [i];
      break;
    }
    case 'accept':
      return accept();
    case 'journal':
      return journal();
    case 'lesson':
    case 'exam':
      return lesson(arg, '', k === 'exam');
    case 'sample':
      task.sampled = true;
      id('sampleResult').textContent =
        'Результат анализа · ' + names[task.idx] + ' — Aa. Другой неизвестный кандидат — AA.';
      return;
    case 'birth': {
      if (Object.keys(task.answers).some((k) => !val('ans' + k)))
        return note('Заполни источники всех признаков');
      for (let j = 0; j < 4; j++) (id('ansm' + j) as HTMLSelectElement).disabled = true;
      task.born = true;
      b.disabled = true;
      task.answers.change = task.changed + 1;
      task.labels.change = 'Мутация';
      id('born').innerHTML =
        '<p>Гены потомка · ' +
        task.child.join(' / ') +
        '</p>Изменившийся признак ' +
        pick('anschange', ['Выбери…', ...traits, 'Без мутации']);
      return;
    }
    case 'verify':
      return verify();
    case 'finish':
      if (nextView === 'coven') stage = 1;
      return nav(nextView || 'study');
    default:
      return;
  }
  render();
});
restore();
render();
