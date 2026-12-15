function generationLabel(n: number) {
  return n ? 'Поколение ' + n : 'Основатель';
}
function identity(p) {
  return names[p.n];
}
function ancestorName(uid: number) {
  const parent =
    findPet(uid) ?? db.journal.flatMap((entry) => entry.pair).find((p) => p.uid === uid);
  return parent ? identity(parent) : 'Неизвестный предок';
}
function traitsOf(p) {
  return (
    activeList(p)
      .map((j) => badge(j))
      .join(' ') || 'Нет проявленных признаков'
  );
}
function stats(p) {
  return (
    '<div class="stats">' +
    p.v.map((v, j) => '<span>' + icon(statIcons[j]) + ' ' + v + '</span>').join('') +
    '</div>'
  );
}
function hiddenList(p) {
  return (
    features
      .map((_, j) => (!active(p, j) && p.dna[j] ? badge(j, true) : ''))
      .filter(Boolean)
      .join(' ') || '—'
  );
}
function roster(mode) {
  const rows = db.list
    .filter((p) => filterRole < 0 || skill(p) === filterRole)
    .slice()
    .sort(
      (a, b) =>
        Number(db.pending.includes(b.uid)) - Number(db.pending.includes(a.uid)) ||
        a.skill - b.skill ||
        b.gen - a.gen,
    );
  return `<div class="line"><h2>Популяция · ${db.list.length}/24</h2><div>${['Все', 'Выстрел', 'Исцеление', 'Щиты'].map((s, i) => btn('filter:' + (i - 1), s, filterRole === i - 1 ? 'on' : '')).join('')}${btn('codex', 'Гены')}</div></div>
 <div class="stock">${
   rows
     .map((p) => {
       const selected = db.squad.includes(p.uid),
         chosen = parents.includes(p.uid);
       const selectable = mode === 'team' || mode === 'pair';
       const picked = mode === 'team' ? selected : chosen;
       const blocked = p.wounded || (mode === 'pair' && (!db.essence || !p.breeds));
       const marker = p.wounded
         ? 'РАНЕН'
         : db.pending.includes(p.uid)
           ? 'НОВЫЙ'
           : chosen
             ? '✓ РОДИТЕЛЬ'
             : blocked && mode === 'pair'
               ? 'НЕДОСТУПЕН'
               : selected
                 ? 'ВЫБРАН'
                 : '';
       const action = mode === 'team' ? 'hero' : 'parent';
       return `<article class="stockCard ${picked ? 'picked' : ''} ${selectable ? (blocked ? 'unavailable' : 'selectable') : ''}">
 ${selectable ? `<button class="pickCard" data-do="${action}:${p.uid}" aria-pressed="${picked}" aria-label="${picked ? 'Снять выбор' : 'Выбрать'} · ${identity(p)}, ${classes[skill(p)][0]}" ${blocked ? 'disabled' : ''}></button>` : ''}
 <small>Преимущества · ${activeList(p).filter((j) => !flaw(j)).length}/${potential(p.gen)}　${marker}</small>${budgetLabel(p)}${fertility(p)}
 <div class="stockHead">${pet(p.n)}<div><b>${identity(p)}</b><br>${classLabel(p, true)}${stats(p)}</div></div>
 <div class="badges">${traitsOf(p)}</div>
 <div class="rowActions">${btn('inspect:' + p.uid, 'Геном')}${mode === 'drop' ? btn('dismiss:' + p.uid, 'Отпустить', 'withdraw') : ''}</div></article>`;
     })
     .join('') || msg('Нет бойцов с этим приёмом.')
 }</div>`;
}
function inspectPet(uid) {
  const p = findPet(uid);
  if (!p) return;
  popup(`<h2>${identity(p)} · ${generationLabel(p.gen)}</h2>${classLabel(p, true)} · ${classes[skill(p)][2]}${stats(p)}${fertility(p)}${budgetLabel(p)}<p>Базовые гены · ${p.g.map((v, i) => traits[i] + ' ' + v).join(' · ')}</p>
 <p>${p.wounded ? 'Ранен. Пропустит следующий бой и пока недоступен для селекции.' : ''} Родители · ${p.family[0]?.map(ancestorName).join(' и ') || 'основатель'}.</p>
 ${abilityRows(p)}<h3>Скрытые или подавленные признаки</h3>${hiddenList(p)}
 <p>Проявляется до ${potential(p.gen)} преимуществ в порядке генома. Ограничения на недостатки нет.</p>
 ${table(
   ['Признак', 'Копии', 'Нужно', 'Эффект'],
   features.flatMap((f, j) =>
     p.dna[j] ? [[f, p.dna[j] + '/2', dominant(j) ? 1 : 2, effects[j]]] : [],
   ),
 )}
 <p>Предки · ${
   p.family
     .map((a) => a.map(ancestorName).join(', '))
     .filter(Boolean)
     .join(' ← ') || 'нет'
 }</p>`);
}
function coven() {
  const pair = parents.map(findPet);
  const header = `<div class="line"><h1>Ковен</h1><span class="essence">${icon('drop')} Эссенция крови · ${db.essence}</span><div>${btn('journal', 'Журнал отбора')}${btn('home', 'В крепость')}</div></div>
 <div class="stepsNew">${['Родители', 'Наследование', 'Риски'].map((n, i) => btn('stage:' + i, i + 1 + ' · ' + n, i === stage ? 'on' : '', i > stage)).join('')}</div>`;
  if (!stage)
    return (
      header +
      msg(
        !db.essence
          ? 'Эссенция закончилась. За первые три подземелья можно получить 4, 5 и 6 единиц.'
          : pair.length
            ? 'Выбери любого другого здорового бойца. Повторная пара разрешена.'
            : 'Выбери двух здоровых бойцов с любыми приёмами. За 1 эссенцию родится один потомок. Каждый родитель уходит после своего второго скрещивания.',
      ) +
      roster('pair')
    );
  const [a, b] = pair,
    gen = 1 + Math.max(a.gen, b.gen),
    kin = relation(a, b);
  const banner = `<div class="pairPortraits">${pair.map((p, j) => `<div>${pet(p.n)}<div><b>${j ? 'Б' : 'А'} · ${identity(p)} · ${generationLabel(p.gen)}</b>${stats(p)}${budgetLabel(p)}${classLabel(p)}${traitsOf(p)}${fertility(p)}<br>${btn('inspect:' + p.uid, 'Геном', 'small')}</div></div>`).join('')}<div><div><h2>${generationLabel(gen)}</h2>Предел · ${generationCap(gen)} очков<br>До ${potential(gen)} преимуществ<br>${skill(a) === skill(b) ? skillName(a) + ' · 100%' : skillName(a) + ' · 50%<br>' + skillName(b) + ' · 50%'}</div></div></div>`;
  if (stage === 1) {
    const mask = maskFor(scheme),
      rawBudget = statBudget(inheritedStats(pair, scheme)),
      cap = generationCap(gen);
    return (
      header +
      banner +
      `<section><div class="line"><h2>Числовые гены</h2>${btn('swap', 'Поменять А и Б')}</div>
 ${schemes.map((v, i) => btn('scheme:' + i, v, scheme === i ? 'on' : '')).join('')}
 <div class="genes">${mask.map((k, j) => `<div class="source${k}">${icon(statIcons[j])} ${traits[j]}<h2>${k ? 'Б' : 'А'} → ${pair[k].g[j]}</h2></div>`).join('')}</div>
 <div class="geneBudget"><b>До мутации · ${rawBudget} очков</b>　Предел поколения · ${cap} ${rawBudget > cap ? ' · Избыток будет уменьшен пропорционально' : ''}</div>
 <p>Один случайный ген может снизиться на 5% (шанс 15%) или на 15% (шанс 10%). Затем потенциал растёт на 5–10% с округлением до целых очков. Итог зависит от выбранной схемы.</p>
 <h2>Парные признаки</h2><p>Потомок получает по случайной копии от каждого. Шанс мутации каждого признака — 3%. Доминантному нужна одна копия, рецессивному две.</p>
 ${table(
   ['Признак', 'А', 'Б', 'Нужно', 'В бою'],
   features.flatMap((_, j) =>
     a.dna[j] || b.dna[j]
       ? [[badge(j), a.dna[j] + '/2', b.dna[j] + '/2', dominant(j) ? 1 : 2, effects[j]]]
       : [],
   ),
 )}
 ${btn('risks', 'Оценить риски →', 'gold wide')}</section>`
    );
  }
  const shared = defectGenes.filter((j) => a.dna[j] && b.dna[j]);
  const rare = lastCopies(pair),
    problem = pairProblem(pair);
  return (
    header +
    banner +
    `<section><h2>${kin.label} · ${kin.risk}% риска</h2><p>Это риск дополнительного дефекта. Наследование и мутации рассчитываются отдельно.${kin.risk >= 50 ? ' При срабатывании возможен второй дефект.' : ''}</p>
 <div class="bloodSummary">${pair.map((p, j) => `<span>${j ? 'Б' : 'А'} · ${identity(p)}<br><b>${p.breeds === 1 ? 'Покинет ковен' : 'Останется · ещё 1 раз'}</b></span>`).join('')}<span>Эссенция крови<br><b>${db.essence} → ${db.essence - 1}</b></span></div>
 <details class="rules"><summary>Как определяется риск?</summary>По трём поколениям предков. Нет общих предков — 0%, дальнее родство — 10%, двоюродные — 25%, один общий родитель — 50%, два общих родителя или родитель и потомок — 75%. Учитывается наибольший риск.</details>
 <h3>Общие недостатки</h3>${shared.map((j) => badge(j)).join(' ') || 'Нет совпадений'}
 <h3>Последние носители в ковене</h3>${rare.map((j) => badge(j)).join(' ') || 'Нет'}<p>Если потомок не унаследует эти копии, вернуть их можно через мутацию или нового основателя.</p>
 <p>Популяция · ${db.list.length} → ${db.list.length + 1 - retiring(pair).length} / ${limit}. ${!retiring(pair).length && db.list.length === limit ? 'После рождения потребуется освободить одно место.' : ''}</p>
 ${problem ? msg(problem) : ''}
 ${btn('stage:1', '← Изменить схему')}${btn('breed', 'Скрестить · 1 эссенция', 'gold', !!problem)}</section>`
  );
}
function lastCopies(pair) {
  pair = retiring(pair);
  return goodGenes.filter(
    (j) => pair.some((p) => p.dna[j]) && !db.list.some((p) => !pair.includes(p) && p.dna[j]),
  );
}
function overflow() {
  return `<h1>Ковен переполнен</h1>${msg('Освободи мест · ' + (db.list.length - limit) + '. Новички отмечены. Проверь скрытые признаки перед выбором.')}${roster('drop')}`;
}

function fertility(p: Creature) {
  return `<span class="fertility" data-tip="После второго скрещивания родитель навсегда покидает ковен">Скрещивания · осталось ${p.breeds}/2 <b>${p.breeds === 2 ? '◆ ◆' : '◆ ◇'}</b></span>`;
}

function budgetLabel(p: Creature) {
  return `<span class="potential" data-tip="Базовые гены до эффектов. 3 HP, 1 атака или 1 скорость стоят 1 очко, броня — 2. Пределы поколений: 30, 35, 39, 42, 44, 45.">Потенциал · ${+statBudget(p.g).toFixed(1)} / ${generationCap(p.gen)}</span>`;
}
