function specialCast(p, s, a) {
  const role = skill(p);
  const banner = (el, label) => {
    if (el)
      el.insertAdjacentHTML(
        'beforeend',
        `<span class="casting spell${role}">${classIcon(p)}<b>${label}</b></span>`,
      );
  };
  const labels = [
    'Рывок',
    'Исцеление',
    'Купол',
    'Возвращение',
    'Ярость',
    'Яд · 4 хода',
    'Без усталости',
    'Запрет',
  ];
  if ([0, 4, 5, 7].includes(role))
    banner(document.querySelector('.arena .fighter:last-child'), labels[role]);
  else
    s.hp.forEach((v, j) => {
      if (role === 3 ? v || !a.firstHp[j] : !v) return;
      const gain = a.firstHp[j] - v;
      const text = gain
        ? '+' + gain + ' HP'
        : role === 1
          ? active(session.team[j], 24) && !s.mute[j]
            ? 'Нет лечения'
            : 'Полное HP'
          : labels[role];
      banner(document.querySelector('[data-do="unit:' + j + '"]'), text);
    });
}
function bar(n, max) {
  return `<div class="bar"><i style="width:${(100 * n) / max}%"></i><b>${n} / ${max} HP</b></div>`;
}

// Символы приёмов встроены в страницу и работают без сети.
function glyph(action: number) {
  const symbols = [
    '',
    '<path d="M7 25 24 6l9-2-2 9-19 17M5 22l11 11M5 34l5-6M15 22 28 9"/>',
    '<path d="M19 3 33 8v9q0 11-14 18Q5 28 5 17V8Z"/><path d="M19 8v21M10 13l9-3 9 3"/>',
    '<circle cx="19" cy="19" r="15"/><path d="m19 5 9 14-9 14-9-14Z M5 19h28"/><circle cx="19" cy="19" r="3"/>',
    '<path d="M19 3C15 12 7 17 7 24a12 12 0 0 0 24 0C31 17 23 12 19 3Z M12 24q1 6 6 6 M19 15v9 M15 20h8"/>',
  ];
  return `<svg class="symbol" viewBox="0 0 38 38" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[action]}</svg>`;
}
const waitBeat = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
// Модель считает обе части хода вместе. Отображаем их по очереди, без второго расчёта урона.
async function playTurn(i: number) {
  if (busy || view !== 'road') return;
  const s = room();
  if (!model.moves(s).includes(i)) return;
  const u = model.actor(s, i),
    p = session.team[u],
    a = model.step(s, i),
    x = a.next,
    f = session.enemy;
  const action = i < 0 ? 4 : i % 4,
    kind = f.pattern[s.turn],
    move = a.cancelled ? 'Приём отменён' : attacks[kind][0];
  const foeBefore = foeView(f, s);
  const left = document.querySelector<HTMLElement>('.fighter'),
    right = document.querySelector<HTMLElement>('.fighter:last-child');
  const center = document.querySelector<HTMLElement>('.arena .center');
  const lowMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const beat = (ms: number) => waitBeat(lowMotion ? ms * 0.38 : ms);
  const arena = center.parentElement;
  const gap = right.getBoundingClientRect().left - left.getBoundingClientRect().left;
  const reach = gap - left.querySelector('.pet').getBoundingClientRect().height * 0.74;
  left.style.setProperty('--reach', reach + 'px');
  right.style.setProperty('--reach', -reach + 'px');
  arena.classList.add('inTurn');
  const title = (actor, label, sub = '') => {
    center.innerHTML = `<small>${actor}</small><h2>${label}</h2><p>${sub}</p>`;
  };
  const impact = (side, hp, max, text, style) => {
    side.querySelector('.bar').outerHTML = bar(hp, max);
    side.classList.add(style);
    if (!lowMotion && (style === 'wound' || style === 'safe')) {
      const sparkColor =
        style === 'safe'
          ? '#9aeaff'
          : side === right
            ? '#ffcd6a'
            : kind === 4
              ? elements[chapter][5]
              : '#ff735b';
      side.style.setProperty('--hit', sparkColor);
      const burst = document.createElement('div');
      burst.className = 'burst';
      burst.setAttribute('aria-hidden', 'true');
      for (let j = 0; j < 14; j++) {
        const ray = document.createElement('i');
        ray.style.transform = 'rotate(' + (j * 360) / 14 + 'deg)';
        ray.style.width = (j % 2 ? 54 : 88) + 'px';
        burst.append(ray);
      }
      side.append(burst);
    }
    const n = document.createElement('span');
    n.className = 'float ' + style;
    n.textContent = text;
    side.append(n);
  };
  const app = id('app');
  busy = true;
  app.setAttribute('aria-busy', 'true');
  app.querySelectorAll('button').forEach((el) => (el.disabled = true));
  try {
    const fee = a.fee || 0,
      life = a.firstHp[u];

    const chosen = app.querySelector('[data-do="act:' + i + '"]');
    chosen.classList.add('playing');
    title('Твой ход', actionName(p, action));
    if (action === 3) specialCast(p, s, a);
    if (action !== 3 || ![1, 3].includes(skill(p)))
      left.classList.add('cast', 'cast' + (action === 1 ? 2 : 1));
    await beat(450);
    if (a.hit) impact(right, Math.max(0, foeBefore.hp - a.hit), foeBefore.max, '−' + a.hit, 'wound');
    if (life > s.hp[u]) impact(left, life, p.v[0], '+' + (life - s.hp[u]), 'safe');
    if (fee) impact(left, life, p.v[0], '−' + fee, 'price');
    if (!x.foe || !life) {
      title('Бой окончен', 'Победа');
      if (!x.foe) right.classList.add('fallen');
      await beat(950);
    } else {
      await beat(660);
      // Тряска и замах управляют одной трансформацией. Завершаем реакцию до ответа.
      right.classList.remove('wound');
      left.classList.remove('cast', 'cast' + (action === 1 ? 2 : 1));
      arena.classList.add('enemyTurn');
      const recovered = kind === 15 ? x.foe - (s.foe - a.hit) : 0;
      const blocked = a.block || a.immune;
      title(
        'Ход противника',
        move,
        a.cancelled
          ? 'Запрет'
          : blocked
            ? 'Защита'
            : kind === 15
              ? '+' + recovered + ' HP'
              : 'Урон до защиты · ' + model.base(s.turn),
      );
      if (!a.cancelled && kind !== 15 && kind !== 6) {
        right.style.setProperty(
          '--aura',
          kind === 4 ? elements[chapter][5] : kind === 1 ? '#ff433b' : '#ff8849',
        );
        right.classList.add('retaliate');
      }
      if (blocked) left.insertAdjacentHTML('beforeend', '<div class="ward">' + glyph(2) + '</div>');
      await beat(kind === 15 ? 470 : 720);
      if (recovered > 0) impact(right, x.foe, f.hp, '+' + recovered + ' HP', 'safe');
      const loss = life - x.hp[u];
      impact(
        left,
        x.hp[u],
        p.v[0],
        loss
          ? (loss < 0 ? '+' : '−') + Math.abs(loss)
          : blocked
            ? 'Блок'
            : kind === 15
              ? 'Передышка'
              : 'Без урона',
        loss ? 'wound' : 'safe',
      );
      if (kind !== 15 && x.hp[u])
        title(
          'Ход противника',
          move,
          loss
            ? (loss < 0 ? '+' : '−') + Math.abs(loss) + ' HP'
            : blocked
              ? 'Заблокировано'
              : 'Нет урона',
        );
      x.hp.forEach((hp, j) => {
        if (!hp && s.hp[j]) app.querySelector('[data-do="unit:' + j + '"]')?.classList.add('knocked');
      });
      if (!x.hp[u]) left.classList.add('fallen');
      if (x.turn >= f.pattern.length) title('Катаклизм', 'Время вышло');
      else if (!x.hp[u]) title('Итог хода', 'Боец выбыл');
      await beat(910);
    }
  } finally {
    busy = false;
    app.removeAttribute('aria-busy');
    if (view === 'road' && room() === s) act(i);
  }
}
