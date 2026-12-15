function traitsOf(p) {
  return (
    features
      .map((_, j) => (active(p, j) ? badge(j) : p.tested && p.dna[j] ? badge(j, true) : ''))
      .filter(Boolean)
      .join(' ') || '—'
  );
}
function stats(p) {
  return (
    '<div class="stats">' +
    p.v.map((v, j) => '<span>' + icon(statIcons[j]) + ' ' + v + '</span>').join('') +
    '</div>'
  );
}
function card(p, controls) {
  const line = p.origin?.mask
    ?.map(
      (k, j) =>
        '<span class="source' +
        k +
        '">' +
        icon(statIcons[j]) +
        (k ? 'Б' : 'А') +
        ' ' +
        (p.g[j] - p.origin.raw[j] > 0 ? '+' : '') +
        (p.g[j] - p.origin.raw[j] || '') +
        '</span>',
    )
    .join('');
  return `<article class="card t${rank(p.n)}"><small>${gift(p.n)}${rank(p.n) < minimumTier(skill(p)) ? ' · Ветеран' : ''}　·　Поколение ${p.gen}</small>${pet(p.n)}<h3>${names[p.n]}</h3>${classLabel(p, true)}${stats(p)}${db.brood && line ? '<div class="dnaRow">' + line + '</div>' : ''}<p>${traitsOf(p)}</p>${p.known[chapter] != null ? msg('Проба · ' + result(p.known[chapter])) : ''}${db.brood ? candidateGenes(p) : ''}${controls}${btn('inspect:' + p.uid, 'Гены и родословная', 'small')}</article>`;
}
function inspectPet(i) {
  const p = findPet(i);
  if (!p) return;
  const live = db.list.includes(p);
  popup(`<small>${gift(p.n)} · Запись ${p.uid} · Поколение ${p.gen}</small><h2>${names[p.n]}</h2>${classLabel(p, true)} · ${classes[skill(p)][2]}${stats(p)}
 <p>Пробный бой — соло против копии босса с 72% HP и 64% атаки. Базовые гены · ${p.g.join(' / ')}. Скорость сверх скорости врага и броня снижают входящий урон.</p>
 <p>Родословная · ${p.family.map((a, j) => ['родители', 'второе колено', 'третье колено'][j] + ' ' + (a.join(', ') || '—')).join(' / ') || 'новая линия'}</p>
 ${btn('test:' + i, p.tested ? 'Копии раскрыты' : 'Анализ крови · 2 пепла', '', p.tested || db.ash < 2)}
 ${btn('fight:' + i, 'Пробный бой · 1 пепел', '', p.known[chapter] != null || db.ash < 1)}
 ${p.known[chapter] != null ? msg(realms[chapter] + ' · ' + result(p.known[chapter])) : ''}
 ${table(
   ['Признак', 'Действие', 'Наследование', 'Копии'],
   features.map((f, j) => [
     badge(j),
     effects[j],
     dominant(j) ? 'Доминантное' : 'Рецессивное',
     p.tested ? ['AA', 'Aa', 'aa'][p.dna[j]] : active(p, j) ? 'Активен' : 'Не проявлен',
   ]),
 )}
 <p>Активный вариант обозначен a. Доминантному достаточно одной копии, рецессивному нужны две. Действуют первые три положительных признака и все недостатки. ◇ — скрытая или подавленная копия.</p>
 ${live && !db.brood ? btn('skin:' + i, 'Сменить облик · 2 пепла', '', db.ash < 2) + btn('release:' + i, 'Освободить', '', db.list.length < 2) : ''}`);
}
function bloodline(role: number) {
  const group = [...db.list, ...db.reserve].filter((p) => skill(p) === role);
  return {
    count: group.length,

    carriers: features.map((_, j) => group.filter((p) => p.dna[j] > 0).length),
  };
}
function populationBook() {
  const groups = classes
    .map((c, i) => {
      const members = db.list.filter((p) => skill(p) === i),
        stock = bloodline(i);
      if (!stock.count) return '';
      return `<details open><summary>${classLabel({ skill: i })} · ${stock.count} в роду</summary>
 ${members.length < 2 ? msg('Нет пары в коллекции. Проверь резерв или найди бойца этого класса в походе.') : ''}
 ${table(
   ['Боец', 'Поколение', 'Родители', 'Проявленные и изученные гены'],
   [...members, ...db.reserve.filter((p) => skill(p) === i)]
     .sort((a, b) => a.gen - b.gen)
     .map((p) => [
       names[p.n] + ' №' + p.uid + (db.reserve.includes(p) ? ' · резерв' : ''),
       p.gen,
       p.family[0]?.join(' × ') || 'Основатель',

       traitsOf(p),
     ]),
 )}</details>`;
    })
    .join('');
  popup(
    '<h2>Родословная ковена</h2><p>◇ — изученная скрытая копия. Сохрани носителя, если хочешь передать её дальше.</p>' +
      groups,
  );
}
function steps(now: number) {
  const titles = ['Первый родитель', 'Пара', 'Наследование', 'Риски', 'Потомок'];
  const items = titles.map((title, i) => {
    const done = i < now;
    const current = i === now;
    const enabled = now < 4 && (done || (now === 2 && i === 3));
    const label = `<b>${done ? '✓' : i + 1}</b>${title}`;
    const style = done ? 'done' : current ? 'now' : '';
    if (enabled)
      return `<button type="button" class="${style}" data-do="covenStep:${i}">${label}</button>`;
    return `<span class="${style}" ${current ? 'aria-current="step"' : ''}>${label}</span>`;
  });
  return '<div class="lineage">' + items.join('') + '</div>';
}
function navigateCovenStep(index: number) {
  if (view !== 'coven' || db.brood) return;
  if (index === 0 || index === 1) {
    if (index === 1 && parents.length < 2) return;
    // Меняем только выбор. Оба бойца остаются в коллекции до подтверждения.
    parents = parents.slice(0, index);
    seal = false;
    stage = 0;
  } else if ((index === 2 || index === 3) && validPair(parents.map(findPet))) {
    stage = index - 1;
  } else return;
  render();
  window.scrollTo(0, 0);
}
function riskPanel(pair) {
  const kin = relation(pair[0], pair[1]),
    risk = kinRisk(kin);
  const shared = defectGenes.filter((j) => pair.every((p) => p.dna[j] && (p.tested || active(p, j))));
  const retiring = pair;
  const atRisk = features.filter(
    (_, j) =>
      !flaw(j) &&
      retiring.some((p) => p.dna[j] && (active(p, j) || p.tested)) &&
      ![...db.list, ...db.reserve].some(
        (p) =>
          skill(p) === skill(pair[0]) && !retiring.includes(p) && p.dna[j] && (active(p, j) || p.tested),
      ),
  );
  const left = db.list.filter((p) => skill(p) === skill(pair[0]) && !retiring.includes(p)).length;
  return `<section><h2>Проверь, что останется в роду</h2><div class="cards">
 <article><h3>Индекс родства · ${Math.round(100 * kin)}%</h3>Риск дополнительного дефекта у потомка · <b>${risk}%</b>${risk >= 50 ? '<p class="bad">Возможны сразу два дефекта.</p>' : ''}</article>
 <article><h3>Общие недостатки</h3>${shared.map((j) => badge(j)).join(' ') || 'Среди изученных нет совпадений'}<p>${pair.every((p) => p.tested) ? 'Оба генома изучены.' : 'Скрытые гены можно проверить в карточке родителя.'}</p>Если оба скрыто несут один дефект, у потомка 25% риска до мутаций.</article>
 <article><h3>Двое → один</h3>Навсегда исчезнут из коллекции · ${retiring.map((p) => names[p.n] + ' №' + p.uid).join(', ')}. Останется один потомок без повторного выбора.${atRisk.length ? '<p>Последние известные носители · ' + atRisk.join(', ') + '</p>' : ''}${!left ? '<p class="bad">Потомку понадобится новый партнёр из резерва или похода.</p>' : ''}</article></div>
 <div class="line">${btn('stage:1', '← К генам')}${btn('clearPair', 'Сменить пару')}${btn('breed', 'Скрестить →', 'gold')}</div></section>`;
}
function coven() {
  if (db.brood) return offspringView();
  const pair = parents.map(findPet),
    ok = validPair(pair),
    can =
      ok &&
      rank(pair[0].n) >= minimumTier(skill(pair[0])) &&
      rank(pair[0].n) === rank(pair[1].n) &&
      db.seals[rank(pair[0].n)] > 0;
  if (!can) seal = false;
  if (!ok) stage = 0;
  else if (!stage) stage = 1;
  const step = ok ? stage + 1 : parents.length;
  const header = `<div class="line"><h1>Ковен</h1>${btn('population', 'Родословная')}${btn('journal', 'Журнал')}${btn('classes', 'Классы')}${regionSelect()}</div>${steps(step)}`;
  if (!pair.length) return header + '<h2>Выбери первого родителя</h2>' + collection(true);
  const chosen = pair
    .map(
      (p, j) =>
        `<div>${pet(p.n)}<div><b>${j ? 'Б' : 'А'} · ${names[p.n]} №${p.uid}</b> ${stats(p)}${traitsOf(p)}</div>${btn('inspect:' + p.uid, 'Гены')}${btn('parent:' + p.uid, '×')}</div>`,
    )
    .join('<strong>×</strong>');
  return (
    header +
    `<div class="parents">${chosen}</div>` +
    (!ok
      ? collection(true)
      : stage === 1
        ? '<section><h2>Какие гены передать потомку?</h2>' + pairPanel(pair, can) + '</section>'
        : riskPanel(pair))
  );
}
function pairPanel(pair, can) {
  const mask = maskFor(scheme);
  return `<div class="line"><label>Цель ${pick('goal', ['Победа', ...features.map((f, i) => (flaw(i) ? 'Избежать · ' + f : 'Сохранить · ' + f))], goal)}</label>${btn('swap', 'А ⇄ Б')} ${icon('seal')} I → II · ${db.seals[0]}　II → III · ${db.seals[1]} ${btn('seal', seal ? '✓ Печать' : 'Использовать', seal ? 'on' : '', !can)}</div>
 <div class="wizard">${schemes.map((v, i) => btn('scheme:' + i, v, scheme === i ? 'on' : '')).join('')}</div>
 <div class="genes">${mask.map((k, j) => `<div class="source${k}">${icon(statIcons[j])} ${traits[j]}<h2>${k ? 'Б' : 'А'} → ${pair[k].g[j]}</h2></div>`).join('')}</div>
 <p>Потомок · ${classLabel(pair[0], true)}. Схема задаёт источник каждого гена. При смене тира значения масштабируются.</p>
 <p>Тир потомства　${odds(pair, seal)
   .map((w, j) => ranks[j] + ' · ' + w + '%')
   .join('　')}</p>
 <details><summary>Как передаются особенности?</summary>Одна случайная копия от каждого родителя. Одна из четырёх характеристик может измениться от −15% до +30%. Шанс мутации каждого парного гена — 3%. Гадание моделирует 60 проб для потомка.</details>
 ${db.forecasts[forecastKey()] ? msg(db.forecasts[forecastKey()]) : ''}
 ${btn('forecast', icon('ash') + ' 3 · Гадание', '', db.ash < 3 || !!db.forecasts[forecastKey()])}${btn('stage:2', 'Проверить риски →', 'gold')}`;
}
function collection(lab) {
  if (lab && parents.length) {
    const first = findPet(parents[0]);
    const matches = partners(first);
    return `<h2>${classLabel(first)} · подходят из всех тиров · ${matches.length}</h2><div class="cards">${matches.map((p) => card(p, btn('parent:' + p.uid, parents.includes(p.uid) ? 'Убрать из пары' : 'В пару', parents.includes(p.uid) ? 'on' : '', parents.length === 2 && !parents.includes(p.uid)))).join('')}</div>`;
  }

  return `<div class="line"><div>${ranks.map((r, i) => btn('tier:' + i, 'Тир ' + r + ' · ' + inTier(i).length + '/10', tier === i ? 'on' : '')).join('')}</div>${btn('catalog', 'Все виды тира')}${db.reserve.length ? btn('reserve', 'Резерв · ' + db.reserve.length, 'gold') : ''}</div>
 ${lab && !db.list.some((p) => partners(p).length) ? msg('Пока нет пары. Принеси из похода ещё одного бойца уже известного класса.') : ''}
 <div class="cards">${
   inTier(tier)
     .map((p) =>
       card(
         p,
         lab
           ? btn(
               'parent:' + p.uid,
               partners(p).length ? 'В пару · подходит ' + partners(p).length : 'Нет пары',
               parents.includes(p.uid) ? 'on' : '',
               !partners(p).length,
             )
           : btn(
               'hero:' + p.uid,
               db.squad.includes(p.uid) ? 'Убрать из отряда' : 'В отряд',
               db.squad.includes(p.uid) ? 'on' : '',
             ),
       ),
     )
     .join('') || msg('Пока нет существ этого тира.')
 }</div>`;
}
function reserveView() {
  if (!db.reserve.length) return closePop();
  const p = db.reserve[0],
    t = rank(p.n);
  popup(
    '<h2>Резерв · ' +
      db.reserve.length +
      '</h2>' +
      card(
        p,
        btn('claim', 'Забрать', 'gold', inTier(t).length >= 10) + btn('dust', 'Обменять на пепел'),
      ) +
      '<p>Если мест нет, освободи существо нужного тира в его карточке.</p>',
  );
}
