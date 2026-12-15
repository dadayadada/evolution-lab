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
function badges(s, i) {
  const flags = [
    s.panic & (1 << i) ? 'Паника' : '',
    s.taunt === i ? 'Ответный натиск' : '',
    s.revenge && active(session.team[i], 39) && !s.mute[i] ? 'Месть +40%' : '',
    s.tired[i] && !s.chain && s.hp.filter(Boolean).length > 1 ? 'Усталость ' + s.tired[i] : '',
    s.burn[i] ? 'Ожог ' + s.burn[i] : '',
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
      return `<div class="slot ${j === s.turn ? 'current' : j < s.turn ? 'past' : ''}" data-tip="${effect} · ${type}"><small>${j === s.turn ? 'Сейчас' : 'Ход ' + (j + 1)}</small>${icon(style, effect)}<b>${name}</b><span>${k === 15 ? '+' + restHP(t.enemy.hp) + ' HP' : model.base(j) ? '−' + model.base(j) : type}</span></div>`;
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
  if (has(33) && [17, 19, 41, 43].some(has))
    links.push('Агрессивность исключает блок и его эффекты.');
  if (has(24) && [11, 40].some(has)) links.push('Проклятая кровь мешает восстановлению HP.');
  if (has(41) && has(17) && !has(33)) links.push('Предвидение быстрее возвращает контратаку.');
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
  const groups = [
    ['Ритм дуэли и специализация', features.map((_, j) => j).filter((j) => j >= 46)],
    ['Поведение', [26, 33, 34, 35, 36, 37, 38, 39]],
    ['Приёмы и восстановление', [6, 16, 17, 19, 20, 21, 40, 41, 42, 43, 44, 45]],
    [
      'Урон, защита и уязвимости',
      features.map((_, j) => j).filter((j) => j < 33 && ![26, 6, 16, 17, 19, 20, 21].includes(j)),
    ],
  ];
  popup(`<h2>Боевые гены · ${features.length}</h2><p>Любое существо может унаследовать любой ген. Основатель проявляет одно преимущество. Каждое поколение открывает ещё одно, до пяти. Порядок задаётся геномом. Недостатки действуют без ограничения. Безмолвие временно отключает боевые эффекты.</p>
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
  <h3>Сочетания</h3><p>Контратака и Предвидение позволяют чаще отвечать на удары. Агрессивность запрещает блок и ломает эту связку.</p>`);
}
function fieldCard(p, i) {
  return `<article class="fieldCard ${session.s.hp[i] ? '' : 'unfit'}">${!session.s.hp[i] ? '<strong>Ранен</strong>' : ''}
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
 <div class="line commit"><div id="launchStatus">Три дуэли подряд. HP сохраняется, сила и приёмы обновляются.<br>Отход стоит 1 стойкость, поражение — 2. Повтор с первого зала.</div>${btn('launch', 'Начать поход →', 'gold')}</div>
 <div class="squadRow">${t.roster.map((p) => `<div class="duelist">${pet(p.n)}<div><b>${identity(p)}</b><br>${classLabel(p)}${stats(p)}</div></div>`).join('')}</div>
 ${charter()}`;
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
  ${t.enemy.miasma || t.enemy.frost || t.enemy.veil || t.enemy.binding ? `<small>${t.enemy.veil && t.team.some((u, j) => skill(u) !== 0 && s.used & (1 << j)) ? 'Пелена разрушена · прямой урон +20%' : t.enemy.binding && model.canRetreat(s) ? 'Оковы разрушены · отступление доступно' : threat(t.enemy)}</small>` : ''}
  <div class="command">${actIcon(p, moveIndex(code), 'Приказ')} ${describe(t.team, code)}　·　${icon('bolt')} ${s.power}/2　<small>${actionHint(p, moveIndex(code))}</small></div>
  <div class="liveGenes">${t.policy.steps[t.trail.length].genes.map((g) => `<span>${g}</span>`).join('')}</div>
  <section class="arena">
 <div class="fighter">${pet(p.n)}<h2>${names[p.n]} ${classIcon(p)}</h2>${bar(s.hp[unit], p.v[0])}<small>${badges(s, unit) || traitsOf(p)}</small></div>
 <div class="center" aria-live="polite"><div class="intent" style="--tone:${colors[attack[1]] || '#ff9b80'}"><div class="signal">${icon(attack[1], attack[3])} Враг готовит</div><h2>${attack[0]}</h2><div class="incoming"><b>${k === 15 ? 'До +' + restHP(t.enemy.hp) + ' HP' : inc ? '−' + inc + ' HP' : attack[3]}</b>${inc ? 'до защиты' : ''}</div>${attack[4]}</div></div>
 <div class="fighter">${pet(foe.art)}${t.enemy.second && s.foe > t.enemy.hp / 2 ? '<aside class="partner" data-tip="Второй дозорный вступит после первого">' + pet(t.enemy.second) + '</aside>' : ''}<h2>${foe.name}</h2>${bar(foe.hp, foe.max)}<small>${t.enemy.second ? 'Осталось у пары · ' + s.foe : 'Скорость ' + (12 + t.q)} ${s.poison ? ' · Яд ' + s.poison : ''}</small></div></section>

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
      : ` · ${sum(o.hp)} HP · ${o.power}/2 силы · ${o.turn} х.${lost.length ? ' · вне строя: ' + lost.join(', ') : ''}`)
  );
}
function strategyReview(t, b, i) {
  const { steps, final } = b.policy;
  const probes = t.team.flatMap((p, j) =>
    activeList(p).map((g) => `<option value="${j}:${g}">${identity(p)} · ${features[g]}</option>`),
  );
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
      a.power !== z.power ? 'Сила ' + a.power + ' вместо ' + z.power : '',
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
  <p>${final.outcome === 'Отступление' && !b.best ? 'Победа недостижима с этим составом и запасом здоровья.' : final.outcome === 'Отступление' ? 'Для победы пришлось бы потерять двух бойцов.' : ''}
  </p>
  ${!b.policy.start.turn && probes.length ? `<div class="geneLab"><label>Бой без гена　<select id="knockout${i}">${probes.join('')}</select></label>${btn('probeGene:' + i, 'Сравнить исходы')}</div>` : ''}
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
  start.power = Math.min(2, start.power + (b.policy.carried || 0));
  const added = activeList(p).filter((j) => !before.includes(j));
  const plan = planBattle(m, alternate, start);
  return { plan, added };
}
function probeGene(i: number) {
  const t = session,
    b = t.battles[i],
    slot = b.slot;
  const g = Number((id('knockout' + i) as HTMLSelectElement).value.split(':')[1]);
  const team = copy(t.team);
  team[slot].dna[g] = 0;
  applyStats(team[slot]);
  compareExpedition(t, team, identity(team[slot]) + ' без признака «' + features[g] + '»');
}
