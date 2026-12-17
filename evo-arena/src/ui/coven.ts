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
  const arrivals = new Set(db.history[0]?.loot?.map(p => p.uid) ?? []);
  const rows = db.list
    .filter((p) => filterRole < 0 || skill(p) === filterRole)
    .slice()
    .sort(
      (a, b) => !db.round ? b.v[1]-a.v[1] :
        Number(arrivals.has(b.uid)) - Number(arrivals.has(a.uid)) ||
        a.skill - b.skill ||
        b.gen - a.gen,
    );
  return `<div class="line"><h2>Популяция · ${db.list.length}</h2><div>${['Все', 'Выстрел', 'Исцеление', 'Щиты'].map((s, i) => btn('filter:' + (i - 1), s, filterRole === i - 1 ? 'on' : '')).join('')}${btn('codex', 'Гены')}</div></div>
 <div class="stock${db.round ? '' : ' startingStock'}">${
   rows
     .map((p) => {
       const selected = db.squad.includes(p.uid),
         chosen = parents.includes(p.uid);
       const selectable = mode === 'team' || mode === 'pair';
       const picked = mode === 'team' ? selected : chosen;
       const blocked = (mode === 'pair' && (!db.essence || !p.breeds));
       const marker = chosen
             ? '✓ РОДИТЕЛЬ'
             : blocked && mode === 'pair'
               ? 'НЕДОСТУПЕН'
               : selected
                 ? 'ВЫБРАН'
                 : arrivals.has(p.uid) ? 'НОВЫЙ' : '';
       const action = mode === 'team' ? 'hero' : 'parent';
       return `<article class="stockCard ${picked ? 'picked' : ''} ${selectable ? (blocked ? 'unavailable' : 'selectable') : ''}">
 ${selectable ? `<button class="pickCard" data-do="${action}:${p.uid}" aria-pressed="${picked}" aria-label="${picked ? 'Снять выбор' : 'Выбрать'} · ${identity(p)}, ${classes[skill(p)][0]}" ${blocked ? 'disabled' : ''}></button>` : ''}
 ${db.round ? `<small>Преимущества · ${activeList(p).filter(j=>!flaw(j)).length}/${potential(p.gen)}　${marker}</small>${budgetLabel(p)}${fertility(p)}` : '<small>'+(marker || 'В РЕЗЕРВЕ')+'</small>'}
 <div class="stockHead">${pet(p.n)}<div><b>${identity(p)}</b><br>${stats(p)}</div></div>
 ${moveList(p)}
 <div class="badges">${traitsOf(p)}</div>
 ${!db.round || hiddenList(p) === '—' ? '' : '<small>Скрыты или отключены</small><div class="badges">'+hiddenList(p)+'</div>'}
 <div class="rowActions">${btn('inspect:' + p.uid, mode === 'team' && choices(p).length > potential(p.gen) ? 'Выбрать гены' : 'Геном')}${mode === 'pair' ? btn('dismiss:' + p.uid, 'Отпустить', 'withdraw') : ''}</div></article>`;
     })
     .join('') || msg('Нет бойцов с этим приёмом.')
 }</div>`;
}
function inspectPet(uid) {
  const p = findPet(uid);
  if (!p) return;
  popup(`<h2>${identity(p)} · ${generationLabel(p.gen)}</h2>${classLabel(p, true)} · ${classes[skill(p)][2]}${stats(p)}${fertility(p)}${budgetLabel(p)}<p>Базовые гены · ${p.g.map((v, i) => traits[i] + ' ' + v).join(' · ')}</p>
 <p>Родители · ${p.family[0]?.map(ancestorName).join(' и ') || 'основатель'}.</p>
 ${moveList(p)}${selectionPanel(p)}${abilityRows(p)}<h3>Скрытые или подавленные признаки</h3>${hiddenList(p)}
 <p>Проявляется до ${potential(p.gen)} преимуществ по твоему выбору. Ограничения на недостатки нет.</p>
 ${table(
   ['Признак', 'Копии', 'Нужно', 'Эффект'],
   features.flatMap((f, j) =>
     p.dna[j] ? [[badge(j,!active(p,j)), p.dna[j] + '/2', dominant(j) ? 1 : 2, effects[j]]] : [],
   ),
 )}
 <p>Предки · ${
   p.family
     .map((a) => a.map(ancestorName).join(', '))
     .filter(Boolean)
     .join(' ← ') || 'нет'
 }</p>`);
}
function defectGuide() {
  return `<details class="rules"><summary>Справочник · 21 наследственный дефект</summary>
  <p>◇ Одна копия скрыта. Две включают эффект в каждой дуэли. Безмолвие не снимает дефекты.</p>
  ${defectLabels.map((label,i)=>`<details class="rules"><summary style="color:${defectColors[i]}">${label} · 7</summary>
  ${table(['Дефект','Эффект'], defectGenes.filter(g=>severity(g)===i).map(g=>[badge(g),effects[g]]))}</details>`).join('')}
  <p>За одно рождение · 90% без новой мутации признака, 5% незначительный дефект, 2% серьёзный, 1% критический, 2% преимущество. Мутация дефекта сразу даёт две копии. Изменения HP и атаки считаются отдельно.</p></details>`;
}
function coven() {
  if (!db.round) return msg('Пройди Ворота изгнанных, чтобы открыть селекцию.') + btn('prepare','Собрать отряд');

  const pair = parents.map(findPet);
  const header = `<div class="line"><h1>Ковен</h1><span class="essence">${icon('drop')} Эссенция крови · ${db.essence}</span><div>${btn('journal', 'Журнал отбора')}${btn('home', 'В крепость')}</div></div>
 <div class="stepsNew">${['Родители', 'Наследование', 'Риски'].map((n, i) => btn('stage:' + i, i + 1 + ' · ' + n, i === stage ? 'on' : '', i > stage)).join('')}</div>`;
  if (!stage)
    return (
      header + defectGuide() +
      msg('Божественная сила открывается у потомка, получившего Огненную кровь и Вечную мерзлоту. Активируй её в геноме перед финальным боем.') +
      msg(
        !db.essence
          ? 'Эссенция закончилась. За первые три подземелья можно получить 4, 5 и 6 единиц.'
          : pair.length
            ? 'Выбери любого другого бойца. Повторная пара разрешена.'
            : 'Выбери двух бойцов с любыми приёмами. За 1 эссенцию родится один потомок. Каждый родитель уходит после своего второго скрещивания.',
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
      `<section><h2>Наследование характеристик</h2>
 ${schemes.map((v, i) => btn('scheme:' + i, v, scheme === i ? 'on' : '')).join('')}
 <div class="genes">${mask.map((k, j) => `<div class="source${k}">${icon(statIcons[j])} ${traits[j]}<h2>${k ? 'Б' : 'А'} → ${pair[k].g[j]}</h2></div>`).join('')}</div>
 <div class="geneBudget"><b>До мутации · ${rawBudget} очков</b>　Предел поколения · ${cap} ${rawBudget > cap ? ' · Избыток будет уменьшен пропорционально' : ''}</div>
 <p>Один случайный ген может снизиться на 5% (шанс 15%) или на 15% (шанс 10%). Затем потенциал растёт на 5–10% с округлением до целых очков. Итог зависит от выбранной схемы.</p>
 <h2>Парные признаки</h2>${awakeningHint(pair)}<p>Потомок получает по случайной копии от каждого. Мутация признака возможна один раз за рождение (10%). Доминантному нужна одна копия, рецессивному две.</p>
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
    banner + awakeningHint(pair) +
    `<section><h2>${kin.label} · ${kin.risk}% риска</h2><p>Это риск дополнительного дефекта. Наследование и мутации рассчитываются отдельно.${kin.risk >= 50 ? ' При срабатывании возможен второй дефект.' : ''}</p>
 <div class="bloodSummary">${pair.map((p, j) => `<span>${j ? 'Б' : 'А'} · ${identity(p)}<br><b>${p.breeds === 1 ? 'Покинет ковен' : 'Останется · ещё 1 раз'}</b></span>`).join('')}<span>Эссенция крови<br><b>${db.essence} → ${db.essence - 1}</b></span></div>
 <details class="rules"><summary>Как определяется риск?</summary>По трём поколениям предков. Нет общих предков — 0%, дальнее родство — 10%, двоюродные — 25%, один общий родитель — 50%, два общих родителя или родитель и потомок — 75%. Учитывается наибольший риск.</details>
 <h3>Общие дефекты · до мутаций и влияния родства</h3>
 ${shared.length ? table(['Признак','Тяжесть','Две копии','В бою'],shared.map(j=>[badge(j),defectLabels[severity(j)],(25*a.dna[j]*b.dna[j])+'%',effects[j]])) : 'Нет совпадений. Потомок может стать носителем.'}
 <p>При срабатывании риска родства первыми проявляются скрытые дефекты потомка, затем семейные, затем новые.</p>${defectGuide()}
 <h3>Последние носители в ковене</h3>${rare.map((j) => badge(j)).join(' ') || 'Нет'}<p>Если потомок не унаследует эти копии, вернуть их можно через мутацию или нового основателя.</p>
 <p>Популяция · ${db.list.length} → ${db.list.length + 1 - retiring(pair).length}</p>
 ${problem ? msg(problem) : ''}
 ${btn('stage:1', '← Изменить схему')}${btn('breed', 'Скрестить · 1 эссенция', 'gold', !!problem)}</section>`
  );
}
function lastCopies(pair) {
  pair = retiring(pair);
  return features.map((_,j)=>j).filter(
    (j) => pair.some((p) => p.dna[j]) && !db.list.some((p) => !pair.includes(p) && p.dna[j]),
  );
}
function fertility(p: Creature) {
  return `<span class="fertility" data-tip="После второго скрещивания родитель навсегда покидает ковен">Скрещивания · осталось ${p.breeds}/2 <b>${p.breeds === 2 ? '◆ ◆' : '◆ ◇'}</b></span>`;
}

function budgetLabel(p: Creature) {
  return `<span class="potential" data-tip="Базовые гены до эффектов. HP + удвоенная атака. Пределы поколений — 26, 30, 33, 36, 38 и 39.">Потенциал · ${+statBudget(p.g).toFixed(1)} / ${generationCap(p.gen)}</span>`;
}

function choices(p: Creature) {
  return goodGenes.filter(g => expressed(p,g));
}
function selectionPanel(p: Creature) {
  const available = choices(p), cap = potential(p.gen);
  if (!['prepare','population'].includes(view) || db.trip || available.length <= cap)
    return '';
  const count = activeList(p).filter(g => !flaw(g)).length;
  return `<section class="loadout"><h3>Активные преимущества · ${count} / ${cap}</h3>
    <p>Сними отметку, чтобы освободить место. Без отметок действует первый набор. Наследуются все копии.</p>
    ${available.map(g => btn('trait:'+p.uid+':'+g,
      (active(p,g)?'✓ ':'○ ')+features[g]+'<small>'+effects[g]+'</small>',
      active(p,g)?'on':'',!active(p,g) && !!p.selected?.length && cap>1 && count>=cap)).join('')}
    ${btn('trait:'+p.uid+':-1','По умолчанию')}</section>`;
}
function chooseTrait(uid:number,g:number) {
  const p=findPet(uid);
  if(!p || db.trip || db.ended || !['prepare','population'].includes(view)) return;
  const cap=potential(p.gen);
  if(choices(p).length<=cap) return;
  if(g===-1) delete p.selected;
  else {
    if(!choices(p).includes(g)) return;
    // Первое нажатие вместо полного автоматического набора допускает прямую замену.
    const list=p.selected?.length ? p.selected : activeList(p).filter(j=>!flaw(j));
    if(list.includes(g)) p.selected=list.filter(j=>j!==g);
    else if(list.length<cap) p.selected=[...list,g];
    else if(!p.selected?.length || cap===1) p.selected=[...list.slice(0,cap-1),g];
    else return;
  }
  applyStats(p);
  const position=id('modal').scrollTop;
  render();
  inspectPet(uid);
  id('modal').scrollTop=position;
}

function awakeningHint(pair:Creature[]) {
  const chance=(g:number)=>1-(1-pair[0].dna[g]/2)*(1-pair[1].dna[g]/2);
  return msg('Шанс получить обе стихии до мутаций · '+(100*chance(0)*chance(1)).toFixed(1)+'%. Их сочетание пробуждает Божественную силу. Готовая сила также наследуется отдельно.');
}
