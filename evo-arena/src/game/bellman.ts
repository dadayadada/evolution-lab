function rulesFor(current: () => Creature, area: () => number, cache: Map<string, any>) {
  function fresh(): RunState {
    return {
      s: 0,
      alt: 0,
      ward: 0,
      last: 0,
      ail: 0,
      h: current().v[0],
      e: 0,
      k: 0,
      m: 0,
      j: 0,
      r: 0,
      b: 0,
    };
  }
  const campHP = () => Math.ceil(current().v[0] * 0.38);
  const coal = () => Math.ceil(current().v[1] * 0.24);
  function enemy(s: RunState): Enemy {
    const q = area(),
      i = s.s;
    if (i === 2 && s.alt)
      return [
        ['Костяной гонец', 'Ночной ловчий', 'Теневой гончий', 'Бледный лазутчик'][q],
        [76, 105, 138, 178][q],
        [17, 22, 28, 37][q],
        18 + q,
        [45, 47, 48, 52][q],
        3,
      ];
    if (i === 4)
      return s.alt
        ? [
            ['Знахарка углей', 'Ледяная вдова', 'Чумной певчий', 'Оракул пустоты'][q],
            [88, 115, 146, 190][q],
            [18, 24, 31, 40][q],
            15 + q,
            [13, 23, 34, 44][q],
            2,
          ]
        : [
            ['Рыцарь печи', 'Глыба скорби', 'Могильный князь', 'Титан затмения'][q],
            [145, 186, 238, 308][q],
            [24, 32, 41, 52][q],
            10 + q,
            [14, 25, 36, 43][q],
            4,
          ];
    return i === 0
      ? [
          ['Пёс караула', 'Каменный дьякон', 'Осколок ночи', 'Глашатай конца'][q],
          [82, 110, 155, 210][q],
          [20, 25, 32, 41][q],
          11 + q,
          [46, 55, 57, 59][q],
          3,
        ]
      : i === 2
        ? [
            ['Ткач узилища', 'Бледный исповедник', 'Владыка тумана', 'Бездна в цепях'][q],
            [117, 151, 200, 270][q],
            [24, 30, 39, 50][q],
            13 + q,
            [50, 56, 58, 60][q],
            5,
          ]
        : [
            bosses[q],
            [196, 280, 380, 510][q],
            Math.round([30, 39, 50, 62][q] * (s.ward ? 0.75 : 1)),
            14 + q,
            bossArt[q],
            10,
          ];
  }
  // Порядок приёмов меняется после перехода босса во вторую фазу.
  const patterns = [
    [0, 1, 2, 0],
    [1, 3, 0, 2],
    [0, 1, 3, 2],
    [3, 0, 1, 0],
    [1, 0, 3, 1],
    [3, 1, 0, 1],
  ];
  const bossMoves = [
    [
      [0, 4, 1, 2],
      [4, 1, 2, 0],
    ],
    [
      [3, 4, 0, 1],
      [1, 4, 3, 0],
    ],
    [
      [4, 0, 3, 1],
      [0, 4, 1, 3],
    ],
    [
      [3, 1, 4, 0],
      [4, 1, 3, 1],
    ],
  ];
  const second = (s) => s.s === 5 && s.m * 2 <= enemy(s)[1];
  function intent(s: RunState): [string, number, number] {
    const f = enemy(s),
      stats = current().v,
      rage = second(s);
    let pattern =
      s.s === 4
        ? s.alt
          ? [4, 0, 2, 4]
          : [3, 1, 0, 1]
        : s.s === 2 && s.alt
          ? [0, 0, 2, 1]
          : s.s === 5
            ? bossMoves[area()][+rage]
            : patterns[s.s === 0 ? [0, 2, 3, 4][area()] : [1, 3, 4, 5][area()]];
    let i = pattern[s.j];
    return [
      ['Выпад', 'Сокрушение', 'Передышка', 'Каменная кожа', elements[area()][3]][i],
      i === 2
        ? 0
        : Math.max(
            1,
            Math.round(f[2] * [1, 1.65, 0, 0.78, 0.85][i] * (rage ? 1.15 : 1)) -
              stats[3] -
              Math.max(0, stats[2] - f[3]),
          ),
      i,
    ];
  }
  function options(s: RunState) {
    const p = current(),
      max = p.v[0];
    if (!s.h || s.s === 6) return [];
    if (s.m) return combat(s);
    const path = (title, desc, changes = {}, cost = 0) => ({
      title,
      desc,
      cost,
      next: { ...s, s: s.s + 1, alt: 0, h: Math.max(0, s.h - cost), ...changes },
    });
    function battle(alt, detail) {
      const next = { ...s, alt, e: Math.max(s.e, p.power === 'pure' ? 1 : 0), last: 0, ail: 0 };
      const f = enemy(next);
      next.m = f[1];
      return { title: f[0], desc: detail + ' · +' + f[5] + (f[5] >= 5 ? ' душ' : ' души'), next };
    }
    if (s.s === 0) {
      const fee = Math.ceil(max * 0.08);
      return [
        battle(0, 'Бой за ворота'),
        path('Старый лаз', 'Без потерь и награды'),
        path('Вскрыть решётку', '−' + fee + ' HP · +1 душа · 2 силы', { r: s.r + 1, e: 2 }, fee),
      ];
    }
    if (s.s === 1)
      return [
        path('Отдых', 'Лечение до +' + campHP() + ' HP', { h: Math.min(max, s.h + campHP()) }),
        path('Раскалённый уголь', '+' + coal() + ' к атаке до конца', { b: coal() }),
        path('Ритуал силы', '2 силы и метка', { e: 2, k: 1 }),
      ];
    if (s.s === 2)
      return [
        battle(0, 'Тяжёлый страж'),
        battle(1, 'Быстрый дозорный'),
        path('Подземный ход', 'Без боя · 2 силы', { e: 2 }),
      ];
    if (s.s === 3) {
      const fee = Math.ceil(max * 0.16);
      return [
        path('Кровавая дань', '−' + fee + ' HP · +2 души', { r: s.r + 2 }, fee),
        path('Оберег тишины', '−25% базовой атаки босса', { ward: 1 }),
        path('Знак охоты', '2 силы и метка', { e: 2, k: 1 }),
      ];
    }
    if (s.s === 4)
      return [
        battle(0, 'Кожа и сокрушение'),
        battle(1, 'Чары стихии'),
        path('Обойти по карнизу', 'Без боя и награды'),
      ];
    return [battle(0, 'Финальный бой')];
  }
  // last — приём прошлого хода (1–4), ail — действующий ожог или яд.
  // Каждый приём наносит урон. Разбиваем атаку на 5 долей, чтобы сдержать размер таблицы.
  function combat(s: RunState) {
    const p = current(),
      power = p.power,
      f = enemy(s),
      boss = s.s === 5,
      aff = boss ? matchup(p, area()) : 0;
    const [, inc, kind] = intent(s),
      armor = kind === 3,
      heavy = kind === 1;
    const unit = Math.max(1, Math.round(((p.v[1] + s.b) * (aff > 0 ? 1.35 : aff < 0 ? 0.8 : 1)) / 5));
    const poison = power === 'venom' && s.last === 1 ? 2 : 0,
      mark = s.k ? 2 : 0;
    const cuts = [],
      cap = s.e === 2;
    function add(id, title, units, loss, e, k, note, fee = 0) {
      if (s.last === id) return;
      let hit = unit * (units + mark + poison);
      // При первой попытке перейти через середину шкалы начинается новая фаза.
      const gate = boss && !second(s) ? Math.floor(f[1] / 2) : 0;
      let m = Math.max(gate, s.m - hit),
        entered = gate > 0 && m === gate;
      let ail = area() === 2 && s.ail ? 1 : 0;
      const dot = s.ail && id !== 2 ? Math.ceil(f[2] * (area() === 0 ? 0.45 : 0.24)) : 0;
      if (id === 2) ail = 0;
      let effect = '';
      if (kind === 4 && m && id !== 3) {
        if (area() === 0 && power !== 'ice') {
          ail = 1;
          effect = 'Ожог';
        }
        if (area() === 1 && power !== 'fire') {
          e = 0;
          effect = 'Заморозка';
        }
        if (area() === 2 && power !== 'pure' && id !== 2) {
          ail = 1;
          effect = 'Отравление';
        }
        if (area() === 3) {
          k = 0;
          e = Math.max(0, e - 1);
          effect = 'Потеря метки';
        }
      }
      const paid = fee + (m ? loss + dot : 0),
        h = Math.max(0, s.h - paid);
      const next = {
        ...s,
        h,
        e,
        k,
        m,
        alt: m ? s.alt : 0,
        last: m ? id : 0,
        ail: m ? ail : 0,
        j: m && !entered ? (s.j + 1) % 4 : 0,
        r: s.r + (m ? 0 : f[5]),
        s: s.s + (m ? 0 : 1),
      };
      cuts.push({
        id,
        title,
        paid,
        next,
        note:
          note + (effect ? ' · ' + effect : '') + (!h ? ' · гибель' : entered ? ' · смена фазы' : ''),
        desc: 'Врагу −' + (s.m - m) + ' · тебе −' + paid + ' HP',
      });
    }
    add(
      1,
      'Удар',
      (armor ? 2 : 5) + (power === 'fire' && s.k ? 2 : 0),
      inc,
      Math.min(2, s.e + 1),
      0,
      power === 'venom' ? 'Яд на следующий ход' : cap ? 'Сила полна' : 'Копит силу',
    );
    add(
      2,
      heavy ? 'Контрудар' : 'Стойка',
      heavy ? 4 : 2,
      Math.floor(inc * (heavy ? 0.18 : 0.5) * (power === 'ice' ? 0.7 : 1)),
      s.e,
      1,
      s.ail || (area() === 2 && kind === 4) ? 'Очищение и метка' : 'Метка на следующий ход',
    );
    if (s.e) add(3, 'Печать', armor ? 7 : 3, 0, s.e - 1, 0, 'Отменяет ответ и чары');
    if (cap)
      add(
        4,
        'Кровавый обет',
        12,
        Math.floor(inc * 0.6),
        0,
        0,
        'Плата ' + Math.ceil(p.v[0] * 0.065) + ' HP',
        Math.ceil(p.v[0] * 0.065),
      );
    return cuts;
  }
  // Внутри боя нет лечения. Для каждого остатка силы и метки храним минимальные
  // потери HP до победы. Расчёт не зависит от входных HP: их проверим перед переходом.
  function losses(s: RunState) {
    let key = [s.s, s.alt, s.s === 5 ? s.ward : 0, s.m, s.e, s.k, s.j, s.b, s.last, s.ail].join(',');
    if (cache.has(key)) return cache.get(key);
    let v = [Infinity, Infinity, Infinity, Infinity, Infinity, Infinity];
    for (let a of combat(s)) {
      let t = a.next;
      if (!t.m) {
        let i = t.e * 2 + t.k;
        v[i] = Math.min(v[i], a.paid);
      } else {
        let tail = losses({ ...t, h: 999 });
        for (let i = 0; i < 6; i++) v[i] = Math.min(v[i], a.paid + tail[i]);
      }
    }
    cache.set(key, v);
    return v;
  }
  // После костра лечения нет. Для каждого числа дополнительных душ
  // достаточно хранить минимальную цену в HP, независимо от запаса на входе.
  function frontier(s: RunState) {
    if (s.s === 6) return [[0, 0]];
    const key = 'f' + [s.s, s.alt, s.ward, s.e, s.m, s.j, s.b, s.k, s.last, s.ail].join();
    if (cache.has(key)) return cache.get(key);
    const costs = new Map();
    function merge(t, paid, gain) {
      for (const [souls, cost] of frontier(t)) {
        const n = souls + gain;
        if (!costs.has(n) || paid + cost < costs.get(n)) costs.set(n, paid + cost);
      }
    }
    if (s.m) {
      const gain = enemy(s)[5];
      losses(s).forEach((cost, i) => {
        if (isFinite(cost))
          merge(
            { ...s, s: s.s + 1, alt: 0, last: 0, ail: 0, m: 0, e: i >> 1, k: i % 2, j: 0 },
            cost,
            gain,
          );
      });
    } else for (const a of options({ ...s, h: 999 })) merge(a.next, a.cost || 0, a.next.r - s.r);
    const result = [...costs].sort((a, b) => b[0] - a[0]);
    cache.set(key, result);
    return result;
  }
  // Беллман по комнатам: продолжаем только из достижимых состояний после боя.
  function solve(s: RunState) {
    if (!s.h) return -Infinity;
    if (s.s === 6) return 1000 * s.r + s.h;
    if (s.s >= 2) {
      for (const [reward, cost] of frontier(s))
        if (cost < s.h) return 1000 * (s.r + reward) + s.h - cost;
      return -Infinity;
    }
    let key = 'r' + [s.s, s.alt, s.ward, s.h, s.e, s.m, s.j, s.r, s.b, s.k, s.last, s.ail].join(',');
    if (cache.has(key)) return cache.get(key);
    let v = -Infinity;
    if (s.m) {
      losses(s).forEach((cost, i) => {
        if (cost < s.h)
          v = Math.max(
            v,
            solve({
              ...s,
              s: s.s + 1,
              alt: 0,
              last: 0,
              ail: 0,
              m: 0,
              h: s.h - cost,
              e: i >> 1,
              k: i % 2,
              j: 0,
              r: s.r + enemy(s)[5],
            }),
          );
      });
    } else for (let a of options(s)) v = Math.max(v, solve(a.next));
    cache.set(key, v);
    return v;
  }

  return { fresh, campHP, coal, enemy, second, intent, options, combat, losses, solve };
}
const { fresh, campHP, coal, enemy, second, intent, options, combat, losses, solve } = rulesFor(
  () => book[hero],
  () => chapter,
  cache,
);
