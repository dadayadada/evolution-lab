function foeView(e: Encounter, s: Fight) {
  const first = e.second != null && s.foe > e.hp / 2;
  return {
    name: e.second == null ? e.title : first ? 'Дозорный I' : 'Дозорный II',
    art: first ? e.art : (e.second ?? e.art),
    hp: s.foe - (first ? e.hp / 2 : 0),
    max: e.second == null ? e.hp : e.hp / 2,
  };
}
function actIcon(p, a, label) {
  return a === 3 ? classIcon(p) : icon(['sword', 'shield', 'drop', '', 'hour', 'bolt'][a], label);
}
// Карточки используют те же данные, что и приказы в дуэли.
function moveList(p: Creature) {
  const skillId = skill(p);
  const special = [
    'Сквозь защиту · '+Math.round(1.6*p.v[1]),
    '+'+Math.ceil(.3*p.v[0])+' HP, снимает ожог',
    'Защита и удар · '+Math.round(.8*p.v[1]),
  ][skillId];
  const row = (a:number, description:string, interval:string, disabled=false) =>
    `<div class="moveInfo${disabled?' blockedMove':''}">
      ${actIcon(p,a,actionHint(p,a))}<div><b>${actionName(p,a)}</b><span>${description}</span>
      <small>${interval}</small></div></div>`;
  const blocked=active(p,Defect.Aggression), amnesia=active(p,Defect.Amnesia);
  const once = amnesia ? 'Недоступен · Амнезия' : 'Раз за дуэль';
  const healing = active(p,Defect.Unhealable) ? 'Только снятие ожога' :
    active(p,Defect.Cursed) ? '−'+Math.ceil(.3*p.v[0])+' HP · Проклятая кровь' : special;
  return `<div class="moveList">${row(0,'Базовый урон · '+p.v[1],'Каждый ход')}
    ${row(1,skillId===1?'Отменяет физ. урон и стихии':'Отменяет физ. урон',
      blocked?'Недоступен · Агрессия':active(p,Defect.Memory)?'Раз в 3 хода · Плохая память':'Раз в 2 хода',blocked)}
    ${row(3,skillId===1?healing:special,once,amnesia)}
    ${active(p,9)?row(5,'Отмена чар и удар ×0,7',once,amnesia):''}</div>`;
}
function badges(s, i) {
  const flags = [
    s.broken & (1 << i) ? 'Щит сломан ×2' : '',
    s.drought & (1 << i) ? 'Без лечения · 1/2' : '',
    s.tired[i] ? 'Усталость ' + s.tired[i] : '',
    s.burn[i] ? 'Ожог ' + s.burn[i] : '',
    s.spores[i] ? 'Споры · без лечения ' + s.spores[i] : '',
    s.virus[i] ? 'Яд ' + s.virus[i] : '',
    s.ice[i] ? 'Лёд ' + s.ice[i] : '',
    s.mute[i] ? 'Молчание ' + s.mute[i] : '',
    s.mark & (1 << i) ? 'Метка ×2' : '',
    s.chain && s.last === i ? 'Цепи' : '',
  ];
  return flags.filter(Boolean).join(' · ');
}
function timeline() {
  const t = session,
    s = room();
  return `<div class="queue tactics">${t.enemy.pattern
    .map((k, j) => {
      const [name, style, , type, effect] = attacks[k];
      return `<div class="slot ${j === s.turn ? 'current' : j < s.turn ? 'past' : ''}" data-tip="${effect} · ${type}"><small>${j === s.turn ? 'Сейчас' : 'Ход ' + (j + 1)}</small>${icon(style, effect)}<b>${name}</b><span>${k === 15 ? '+' + restHP(t.enemy.hp) + ' HP' : model.base(j) ? '−' + strikeLabel(k,model.base(j)) : type}</span></div>`;
    })
    .join(
      '',
    )}<div class="end" data-tip="После последнего хода выживший враг победит бойца">${icon('skull', 'Катаклизм')}<small>Предел</small></div></div>`;
}
const roles = ['Урон', 'Восстановление', 'Защита'];
function activeList(p) {
  return features.map((_, j) => j).filter((j) => active(p, j));
}
function skillNotes(p) {
  const has = (j) => active(p, j);
  const links = [];
  if (has(Defect.Cursed) && [5,8].some(has)) links.push('Проклятая кровь мешает восстановлению HP.');
  return links.map((x) => `<p class="linkNote">${x}</p>`).join('');
}
function abilityRows(p) {
  return (
    activeList(p)
      .map((j) => `<div class="geneLine">${badge(j)}<span>${effects[j]}</span></div>`)
      .join('') + skillNotes(p)
  );
}
function combatCodex() {
  const groups = [['Преимущества', goodGenes], ...defectLabels.map((label,i)=>[label+' дефект',defectGenes.filter(g=>severity(g)===i)])];
  popup(`${charter()}<h2>Боевые гены · ${features.length}</h2><p>Любое существо может унаследовать любой ген. Основатель проявляет одно преимущество. Каждое поколение открывает ещё одно, до пяти. Выбор доступен в карточке генома при сборе отряда. Недостатки действуют без ограничения. Безмолвие подавляет преимущества, но сохраняет дефекты и право пробить финальную печать.</p>
  <p>Одна копия нужна для доминантного признака, две — для рецессивного. Изучай родословные в ковене.</p>
  ${groups
    .map(
      ([title, ids], i) =>
        `<details ${!i ? 'open' : ''}><summary>${title} · ${ids.length}</summary>${table(
          ['Признак', 'Копии', 'Правило'],
          (ids as number[]).map((j) => [badge(j), dominant(j) ? '1+' : '2', effects[j]]),
        )}</details>`,
    )
    .join('')}
  <h3>Божественная сила</h3><p>Если потомок получает Огненную кровь и Вечную мерзлоту, открывается Божественная сила. Активируй её в геноме перед финалом.</p>`);
}
function fieldCard(p, i) {
  return `<article class="fieldCard ${session.s.hp[i] ? '' : 'unfit'}">${!session.s.hp[i] ? '<strong>Выбыл</strong>' : ''}
  <div class="identity">${pet(p.n)}<div><small>${roles[skill(p)]}</small><h2>${identity(p)}</h2>${classLabel(p)}</div></div>
  ${bar(session.s.hp[i], p.v[0])}
  <div class="fieldStats">${p.v
    .slice(1)
    .map((v, j) => icon(statIcons[j + 1]) + ' ' + v)
    .join('　')}</div>
  <div class="signature">${classIcon(p)} <b>${skillName(p)}</b> · раз за бой<br>${classes[skill(p)][2]}</div>
  ${abilityRows(p)}
  </article>`;
}
function prepareScreen() {
  const t = session;
  return `<div class="line"><h2>${realms[t.q]} · состав отряда</h2>${btn('cancel', 'Изменить состав')}</div>
 <div class="line commit"><div id="launchStatus">HP сохраняется между залами. Приёмы обновляются.<br>${!t.round ? 'Тренировка · стойкость не расходуется. Пробуй любые составы.' : 'Победа возвращает 1 стойкость. Отход стоит 1, поражение — 2.'}</div>${btn('launch', 'Начать поход →', 'gold')}</div>
 <div class="squadRow">${t.roster.map((p) => `<div class="duelist">${pet(p.n)}<div><b>${identity(p)}</b><br>${stats(p)}${moveList(p)}<div class="badges">${traitsOf(p)}</div></div></div>`).join('')}</div>
 ${forecastForm(t)}${charter()}`;
}
function playback() {
  return (
    btn(paused ? 'resume' : 'pause', paused ? '▶ Продолжить' : 'Ⅱ Пауза', 'gold') +
    btn('step', 'Один ход', '', !paused) +
    [1, 2, 4].map((v) => btn('speed:' + v, '×' + v, v === speed ? 'on' : '')).join('') +
    btn('skip', 'Итог похода →')
  );
}
function road() {
  const t = session;
  if (!t.policy) {
    return prepareScreen();
  }
  const s = room(),
    code = currentCode(),
    who = model.actor(s, code);
  unit = who;
  const p = t.team[unit],
    foe = foeView(t.enemy, s),
    k = t.enemy.pattern[s.turn],
    attack = attacks[k],
    inc = model.base(s.turn);
  return `<div class="line"><h2>Зал ${t.index + 1}/3 · ${t.enemy.title} · ${s.turn + 1} / ${t.enemy.pattern.length}</h2><div class="transport" id="playback">${playback()}</div></div>
  ${timeline()}
  ${t.enemy.miasma || t.enemy.frost || t.enemy.veil || t.enemy.binding ? `<small>${t.enemy.binding && model.canRetreat(s) ? 'Оковы разрушены · отступление доступно' : threat(t.enemy)}</small>` : ''}
  <div class="command">${actIcon(p, moveIndex(code), 'Приказ')} ${describe(t.team, code)}　·　<small>${code===-1?model.reason(s,unit,0):actionHint(p, moveIndex(code))}</small></div>
  <div class="liveGenes">${t.policy.steps[t.trail.length].genes.map((g) => `<span>${g}</span>`).join('')}</div>
  <section class="arena">
 <div class="fighter">${pet(p.n)}<h2>${names[p.n]} ${classIcon(p)}</h2>${bar(s.hp[unit], p.v[0])}<small>${badges(s, unit) || traitsOf(p)}</small>
 <div class="guardState">${icon('shield')} ${actionName(p,1)} · ${model.moves(s).includes(unit*4+1) ? 'готов' : model.reason(s,unit,1) || 'недоступен'}</div></div>
 <div class="center" aria-live="polite"><div class="intent" style="--tone:${colors[attack[1]] || '#ff9b80'}"><div class="signal">${icon(attack[1], attack[3])} Враг готовит</div><h2>${attack[0]}</h2><div class="incoming"><b>${k === 15 ? 'До +' + restHP(t.enemy.hp) + ' HP' : inc ? '−' + strikeLabel(k,inc) + ' HP' : attack[3]}</b>${inc ? 'до защиты' : ''}</div>${attack[4]}</div></div>
 <div class="fighter">${pet(foe.art)}${t.enemy.second && s.foe > t.enemy.hp / 2 ? '<aside class="partner" data-tip="Второй дозорный вступит после первого">' + pet(t.enemy.second) + '</aside>' : ''}<h2>${foe.name}</h2>${bar(foe.hp, foe.max)}<small>${t.enemy.second ? 'Осталось у пары · ' + s.foe : 'Ход ' + (s.turn+1) + ' / ' + t.enemy.pattern.length}</small></div></section>

  <div class="crew">${t.roster
    .map((u, i) => {
      const b = t.battles[t.index],
        activeNow = b.slot === i;
      return `<div data-do="${activeNow ? 'unit:0' : 'reserve'}" class="watcher ${activeNow ? 'on' : ''}">${pet(u.n)}<div>${identity(u)} · ${activeNow ? s.hp[0] : b.before[i]} HP<small>${classLabel(u)} · ${activeNow ? 'На арене' : 'Резерв'}</small></div></div>`;
    })
    .join('')}</div>`;
}
function outcomeText(team, o) {
  const lost = team.filter((_, i) => !o.hp[i]).map(identity);
  return (
    o.outcome +
    (o.score < 0
      ? ''
      : ` · ${sum(o.hp)} HP · ${o.turn} х.${lost.length ? ' · вне строя: ' + lost.join(', ') : ''}`)
  );
}
function strategyReview(t, b, i) {
  const { steps, final } = b.policy;
  const score = (o) => (o.score < 0 ? 'Поражение' : o.score + ' балл.');
  const label = (o) => (o.c === RETREAT ? 'Отход' : describe(t.team, o.c));
  const choice = (o) =>
    `<b>${label(o)}</b>${o.hit > 0 ? ' · урон ' + o.hit : ''}<br>${outcomeText(t.team, o)}<br><strong>${score(o)}</strong>`;
  const deltaText = (a, z) => {
    const survivors = (x) => x.hp.filter(Boolean).length;
    const differences = [
      a.outcome !== z.outcome ? a.outcome : '',
      survivors(a) !== survivors(z) ? 'Выжившие ' + survivors(a) + ' вместо ' + survivors(z) : '',
      sum(a.hp) !== sum(z.hp) ? 'HP ' + sum(a.hp) + ' вместо ' + sum(z.hp) : '',
    ];
    return differences.filter(Boolean).join(' · ');
  };
  const tree = steps
    .map(({ turn, chosen, branches }) => {
      if (!branches) return '';
      return `<details class="rules"><summary>Ход ${turn + 1} · ${attacks[b.enemy.pattern[turn]][0]} · ${branches.length} вариантов</summary>
      ${table(
        ['Приказ', 'Лучшее продолжение', 'Исход', 'Баллы'],
        branches.map((o) => [
          (o.c === chosen.c ? '✓ ' : '') + label(o),
          o.route
            .slice(1)
            .map((c) => (c === RETREAT ? 'Отход' : describe(t.team, c)))
            .join(' → ') || '—',
          outcomeText(t.team, o),
          score(o),
        ]),
      )}</details>`;
    })
    .join('');
  const rows = steps.map(({ turn, chosen, alternative, genes }) => {
    const why = !alternative
      ? 'Единственный доступный приказ'
      : chosen.score === alternative.score
        ? chosen.outcome !== alternative.outcome
          ? 'При равенстве важнее победа'
          : chosen.turn < alternative.turn
            ? 'Равная ценность, меньше ходов'
            : 'Равноценные варианты'
        : alternative.score < 0
          ? 'Альтернатива ведёт к поражению'
          : (alternative.hit > chosen.hit ? 'Больший урон сейчас ухудшил бы итог. ' : '') +
            '<b>+' +
            (chosen.score - alternative.score) +
            ' балл.</b><br>' +
            deltaText(chosen, alternative);
    return [
      turn + 1,
      choice(chosen),
      alternative ? choice(alternative) : '—',
      why + genes.map((g) => '<br>' + g).join(''),
    ];
  });
  return `<details class="debrief" ${i === t.battles.length - 1 ? 'open' : ''}><summary>${b.enemy.title} · ${outcomeText(t.team, final)}</summary>
  <p>Показаны итоги текущей дуэли. Баллы учитывают и все последующие залы.</p>
  ${table(['Ход', 'Выбор Беллмана', 'Если изменить ход', 'Причина и гены'], rows)}${tree ? '<h3>Ветви решений</h3><p>Каждая ветвь начинается в состоянии реального боя. Галочкой отмечен выбранный приказ.</p>' + tree : ''}</details>`;
}

// Контрольный опыт доступен только после боя. Удаляем обе копии у копии бойца,
// затем заново проявляем признаки и решаем всю задачу с первого хода.
function geneTrial(team: Creature[], b, slot: number, g: number) {
  const alternate: Creature[] = copy(team),
    p = alternate[slot];
  const before = activeList(p);
  const oldMax = p.v[0];
  p.dna[g] = 0;
  applyStats(p);
  const hp = b.policy.start.hp.slice();
  if (hp[slot]) hp[slot] = Math.max(1, Math.round((hp[slot] * p.v[0]) / oldMax));
  const m = rulesFor(alternate, b.enemy),
    start = m.fresh(hp);
  const added = activeList(p).filter((j) => !before.includes(j));
  const plan = planBattle(m, alternate, start);
  return { plan, added };
}
