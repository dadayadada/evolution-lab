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
  return a === 3 ? classIcon(p) : icon(['sword', 'shield', 'drop', '', 'hour'][a], label);
}
function badges(s, i) {
  const flags = [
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
// Вперёд моделируются только собственные приказы до первой незаполненной клетки.
function planState(t: number) {
  let s = room();
  for (let j = s.turn; j < t; j++) {
    const c = session.plans[j];
    if (!model.moves(s).includes(c)) return null;
    s = model.step(s, c).next;
  }
  return s;
}
function conflict(t: number, code: number) {
  const i = code >> 2,
    a = code % 4,
    p = session.team[i],
    s = planState(t);
  if (code < 0) return '';
  if (s) {
    if (model.over(s)) return 'Бой завершится раньше';
    return model.reason(s, i, a);
  }
  if (!room().hp[i] && !session.team.some((u) => skill(u) === 3)) return 'Выбыл';
  if (a === 3 && room().used & (1 << i)) return 'Уже применено';
  const prev = session.plans[t - 1];
  if (
    prev >= 0 &&
    prev >> 2 === i &&
    !active(p, 16) &&
    session.enemy.pattern[t - 1] !== 10 &&
    room().hp.filter(Boolean).length > 1
  )
    return 'Усталость';
  if (a === 1 && prev >= 0 && prev % 4 === 1) return 'Блок на отдыхе';
  if (
    a === 3 &&
    Object.entries(session.plans).some(([j, v]) => +j >= room().turn && +j < t && v === code)
  )
    return 'Уже применено';
  return '';
}
function timeline() {
  const t = session,
    s = room();
  return `<div class="line"><small>Нажми на ход, чтобы назначить бойца</small>${btn('compare', 'Сравнить планы', 'small')}${btn('wipe', 'Очистить', 'small')}</div><div class="queue">${t.enemy.pattern
    .map((k, j) => {
      const [name, style, , type, effect] = attacks[k],
        c = j < s.turn ? t.trail.find((a) => a.s.turn === j)?.c : t.plans[j],
        warning = c != null && j >= s.turn ? conflict(j, c) : '';
      const cta =
        c == null
          ? '＋'
          : c < 0
            ? 'Пропуск'
            : pet(t.team[c >> 2].n) + actIcon(t.team[c >> 2], c % 4, describe(t.team, c));
      return `<button data-do="slot:${j}" class="slot ${j === s.turn ? 'current' : ''} ${planning === j ? 'selected' : ''} ${warning ? 'invalid' : ''}" ${j < s.turn ? 'disabled' : ''} data-tip="${effect} · ${type}${warning ? ' · ' + warning : ''}"><small>${j === s.turn ? 'Сейчас' : 'Ход ' + (j + 1)}</small>${icon(style, effect)}<b>${name}</b><span>${k === 15 ? '+' + restPercent + '% · ' + restHP(t.enemy.hp) + ' HP' : model.base(j) ? '−' + model.base(j) : type}</span><div>${cta}${warning ? ' !' : ''}</div></button>`;
    })
    .join(
      '',
    )}<div class="end" data-tip="Если враг жив после последнего хода, поход завершится без добычи">${icon('skull', 'Катаклизм')}<small>Предел</small></div></div>`;
}
function planEditor() {
  const t = session,
    j = planning,
    s = planState(j),
    p = t.team[draft],
    k = t.enemy.pattern[j],
    input = s || room();
  return `<section class="editor"><div class="line"><h2>Ход ${j + 1} · ${attacks[k][0]}</h2>${attacks[k][4]}${k === 15 ? ' · до ' + restHP(t.enemy.hp) + ' HP' : ''} ${btn('cancelPlan', 'К бою')}</div>
 ${t.team.map((p, i) => btn('draft:' + i, names[p.n], i === draft ? 'on' : '')).join('')}
 <p>${s ? 'Состояние по твоему плану · ' + s.hp[draft] + ' HP · ' + s.power + ' силы' : 'Сначала можно заполнить конец. Точный расчёт появится после заполнения пропусков.'}</p>
 <div class="choices">${actions
   .slice(0, 4)
   .map((_, a) => {
     const code = draft * 4 + a,
       why = conflict(j, code);
     const x = s && !why ? model.step(s, code) : null;
     return btn(
       'assign:' + code,
       actIcon(p, a, actionHint(p, a)) +
         actionName(p, a) +
         (a === 3 ? '<small>' + classes[skill(p)][2] + '</small>' : '') +
         '<small>' +
         (why ||
           (x ? 'Врагу −' + x.hit + ' · останется ' + x.next.hp[draft] + ' HP' : actionHint(p, a))) +
         '</small>',
       '',
       !!why,
     );
   })
   .join('')}</div>
 ${btn('clearSlot', 'Убрать приказ', 'small')} ${s && model.moves(s)[0] === -1 ? btn('assign:-1', 'Пропустить') : ''}</section>`;
}
function compare() {
  const t = session,
    s = room();
  let x = s,
    rows = [];
  for (let j = s.turn; j < t.enemy.pattern.length && !model.over(x); j++) {
    const c = t.plans[j];
    if (!model.moves(x).includes(c)) break;
    x = model.step(x, c).next;
    rows.push([j + 1, describe(t.team, c), x.foe, x.hp.join(' / '), x.power]);
  }
  const prev = t.saved?.state === JSON.stringify(s) ? t.saved : null;
  popup(
    '<h2>Твоя последовательность</h2>' +
      (rows.length
        ? table(['Ход', 'Приказ', 'Враг', 'HP отряда', 'Сила'], rows)
        : 'Назначь действие на текущий ход.') +
      msg(model.over(x) ? result(model.value(x)) : 'Расчёт до первого пропуска или конфликта.') +
      btn('pin', 'Запомнить вариант А', '', !rows.length) +
      (prev ? '<h3>Вариант А</h3>' + prev.html + btn('recall', 'Вернуть вариант А') : ''),
  );
  t.preview = table(['Ход', 'Приказ', 'Враг', 'HP отряда', 'Сила'], rows);
}
function road() {
  const t = session,
    s = room(),
    foe = foeView(t.enemy, s),
    k = t.enemy.pattern[s.turn],
    attack = attacks[k],
    inc = model.base(s.turn),
    m = model.moves(s),
    p = t.team[unit],
    plan = t.plans[s.turn];
  const warning = plan != null ? conflict(s.turn, plan) : '';
  const act = m[0] < 0 ? [-1] : [0, 1, 2, 3].map((a) => unit * 4 + a);
  const log = t.trail.at(-1);
  const reason = model.reason(s, unit, 0);
  const prompt =
    m[0] === -1
      ? 'Никто не может действовать. Пропусти ход.'
      : reason
        ? (reason === 'Усталость'
            ? names[p.n] + ' отдыхает · осталось ходов ' + s.tired[unit]
            : names[p.n] + ' · ' + reason) + '. Выбери другого бойца.'
        : '';

  return `<div class="line"><h2>${t.enemy.title} <small> · ${practice ? 'Тренировка' : realms[t.q]}</small></h2>
 <div>${t.bonus ? icon('sword') + ' Алтарь +' + t.bonus + '　' : ''}${icon('bolt')} ${s.power}/2　${icon('soul')} ${t.souls}　${practice ? btn('undo', 'Назад', '', !log) + btn('leave', 'Выйти') : btn('retreat', 'Выйти из похода', 'withdraw')}</div></div>
 ${timeline()}
 ${
   planning >= 0
     ? planEditor()
     : `<section class="arena">
 <div class="fighter">${pet(p.n)}<h2>${names[p.n]} ${classIcon(p)}</h2>${bar(s.hp[unit], p.v[0])}<small>${badges(s, unit) || traitsOf(p)}</small></div>
 <div class="center" aria-live="polite"><div class="intent" style="--tone:${colors[attack[1]] || '#ff9b80'}"><div class="signal">${icon(attack[1], attack[3])} Враг готовит</div><h2>${attack[0]}</h2><div class="incoming"><b>${k === 15 ? 'До +' + restHP(t.enemy.hp) + ' HP' : inc ? '−' + inc + ' HP' : attack[3]}</b>${inc ? 'до защиты' : ''}</div>${attack[4]}</div></div>
 <div class="fighter">${pet(foe.art)}${t.enemy.second && s.foe > t.enemy.hp / 2 ? '<aside class="partner" data-tip="Второй дозорный вступит после первого">' + pet(t.enemy.second) + '</aside>' : ''}<h2>${foe.name}</h2>${bar(foe.hp, foe.max)}<small>${t.enemy.second ? 'Осталось у пары · ' + s.foe : 'Скорость ' + (12 + t.q)} ${s.poison ? ' · Яд ' + s.poison : ''}</small></div></section>
 <div class="crew">${t.team.map((u, i) => btn('unit:' + i, pet(u.n) + '<div>' + names[u.n] + ' · ' + s.hp[i] + ' HP<small>' + (model.reason(s, i, 0) || (prompt ? '<b>Готов к ходу</b>' : badges(s, i) || classLabel(u))) + '</small></div>', i === unit ? 'on' : '', !s.hp[i])).join('')}</div>
 ${plan != null ? '<small>Приказ · ' + describe(t.team, plan) + ' ' + warning + '</small>' : ''}
 ${prompt ? '<p role="status" style="text-align:center;color:var(--gold)">' + prompt + '</p>' : ''}
 ${reason && m[0] !== -1 ? '' : `<div class="moves">${act.map((c) => moveCard(c)).join('')}</div>`}
 <details><summary>Расчёт хода · ${names[p.n]}</summary>
 <p>Атака ${p.v[1]} + ${t.enemy.bonus} от алтаря. ${[0, 1, 5, 8, 12, 13].includes(k) ? 'Физический удар до эффектов · ' + inc + ' − ' + (k === 13 ? 0 : p.v[3]) + ' (броня) − ' + Math.max(0, p.v[2] - 12 - t.q) + ' (скорость), минимум 1.' : 'Броня и скорость не снижают этот эффект.'} ${badges(s, unit)}</p>
 ${table(
   ['Приём', 'HP врага', ...t.team.map((u) => names[u.n] + ' · HP')],
   act
     .filter((c) => m.includes(c))
     .map((c) => {
       const y = model.step(s, c);
       return [
         actionName(p, c < 0 ? 4 : c % 4),
         s.foe + ' → ' + y.next.foe,
         ...s.hp.map((h, j) => h + ' → ' + y.firstHp[j] + ' → ' + y.next.hp[j]),
       ];
     }),
 )}<small>Здоровье бойцов до хода → после приёма → после ответа и эффектов.</small></details>
 <details><summary>Как читать бой</summary>Один боец за ход. Он принимает ответ и отдыхает следующий ход, пока живы союзники. Выбери следующего бойца на карточке или заранее назначь приказ. Блок гасит физический удар, барьер добавляет защиту от стихий. Обет требует 2 силы. Нажми на приём, чтобы сделать ход. Числа учитывают защиту и эффекты. После последнего хода — катаклизм.</details>`
 }`;
}
function moveCard(c) {
  const t = session,
    s = room(),
    i = model.actor(s, c),
    p = t.team[i],
    a = c < 0 ? 4 : c % 4,
    why = c < 0 ? '' : model.reason(s, i, a);
  const x = why ? null : model.step(s, c);
  const key = s.turn + ':' + c;
  const recovery = x
    ? x.firstHp
        .map((hp, j) => (hp > s.hp[j] ? names[t.team[j].n] + ' +' + (hp - s.hp[j]) : ''))
        .filter(Boolean)
    : [];
  const reply = x ? x.firstHp[i] - x.next.hp[i] : 0;
  const effect =
    a === 3
      ? classes[skill(p)][2]
      : a === 2
        ? '−2 силы · цена ' + Math.ceil(p.v[0] * 0.1) + ' HP'
        : a === 1
          ? x?.block
            ? 'Блок ответа · без удара'
            : 'Этот приём не блокируется'
          : a === 0
            ? 'Сила ' + (x?.next.power ?? s.power) + '/2'
            : 'Ход противника';
  const detail = why
    ? '<b class="bad">' + why + '</b>'
    : `<div class="numbers"><span>Врагу −${x.hit}</span><span>Ответ ${reply > 0 ? '−' + reply : reply < 0 ? '+' + -reply : '0'} HP</span></div>${recovery.length ? '<div class="heals">' + recovery.join(' · ') + '</div>' : ''}${practice ? btn('eye:' + c, 'Проверить', 'small', !!t.seen[key]) + (t.seen[key] || '') : ''}`;
  return `<article class="move m${[1, 2, 4, 3, 1][a]}">${btn('act:' + c, actIcon(p, a, actionHint(p, a)) + actionName(p, a) + '<small>' + effect + '</small>', 'action wide ' + (t.plans[s.turn] === c ? 'on' : ''), !!why)}${detail}</article>`;
}
function checkMove(c) {
  const t = session,
    s = room(),
    key = s.turn + ':' + c;
  if (!practice || !model.moves(s).includes(c) || t.seen[key]) return;
  t.seen[key] = result(model.solve(model.step(s, c).next));
  render();
}
