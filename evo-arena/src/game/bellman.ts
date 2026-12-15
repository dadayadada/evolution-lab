// Для каждого босса очередь фиксируется до первого хода. Нет скрытых бросков в бою.
const restPercent = 20;
const restHP = (maxHP: number) => Math.round((maxHP * restPercent) / 100);
const attacks = [
  ['Выпад', 'sword', 26, 'физ.', 'Обычный удар'],
  ['Сокрушение', 'smash', 68, 'физ.', 'Тяжёлый удар'],
  ['Испепеление', 'fire', 39, 'огонь', 'Ожог · 6 HP ещё три хода'],
  ['Заморозка', 'ice', 32, 'лёд', 'Боец пропустит два хода'],
  ['Заражение', 'toxin', 20, 'яд', 'Через три хода −32 HP'],
  ['Вампиризм', 'fang', 35, 'физ.', 'Лечится на величину урона'],
  ['Панцирь', 'shield', 0, 'защита', 'Снижает получаемый урон на 80%'],
  ['Отражение', 'mirror', 0, 'аура', 'Отражает половину удара'],
  ['Казнь', 'skull', 22, 'физ.', 'Убивает цель ниже 30% HP'],
  ['Проклятие', 'moon', 12, 'чары', 'Блок закрыт на следующий ход'],
  ['Цепи', 'link', 20, 'чары', 'Тот же боец ходит снова'],
  ['Метка смерти', 'target', 14, 'чары', 'Следующий урон по цели удвоен'],
  ['Буря', 'storm', 26, 'все', 'Бьёт каждого в отряде'],
  ['Пробитие', 'pierce', 42, 'физ.', 'Игнорирует броню'],
  ['Безмолвие', 'eye', 17, 'чары', 'Особенности цели отключены на два хода'],
  ['Передышка', 'heart', 0, 'отдых', `Восстанавливает ${restPercent}% максимального здоровья`],
] as const;
const scripts = [
  [0, 2, 6, 9, 1, 15, 12, 8],
  [3, 7, 10, 1, 3, 13, 15, 12],
  [4, 5, 11, 12, 4, 9, 8, 5],
  [14, 7, 11, 10, 13, 12, 6, 1],
];
const enemies = ['Пёс караула', 'Каменный дьякон', 'Осколок ночи', 'Глашатай конца'];
const elites = ['Рыцарь печи', 'Глыба скорби', 'Могильный князь', 'Титан затмения'];
const arts = [46, 55, 57, 59],
  eliteArts = [14, 25, 36, 43];
type Encounter = {
  q: number;
  title: string;
  art: number;
  hp: number;
  pattern: number[];
  scale: number;
  bonus: number;
  boss: boolean;
  second?: number;
};
function encounter(q: number, type: string, bonus = 0): Encounter {
  const boss = type === 'boss',
    hard = type === 'elite',
    duo = type === 'duo';
  return {
    q,
    boss,
    bonus,
    title: boss ? bosses[q] : hard ? elites[q] : duo ? 'Парный дозор' : enemies[q],
    art: boss ? bossArt[q] : hard ? eliteArts[q] : arts[q],
    second: duo ? eliteArts[q] : undefined,
    hp: (boss
      ? bossHealth
      : hard
        ? [185, 218, 253, 290]
        : duo
          ? [164, 190, 220, 252]
          : [112, 137, 163, 190])[q],
    pattern: boss
      ? scripts[q]
      : hard
        ? [6, 1, [2, 3, 4, 14][q], 5, 13, 0]
        : duo
          ? [10, 13, 11, 1, 7, 5]
          : [0, [2, 3, 4, 9][q], 1, 15, 0],
    scale: [1, 1.14, 1.28, 1.45][q] * (boss ? 1 : hard ? 0.94 : duo ? 0.85 : 0.78),
  };
}
type Fight = {
  turn: number;
  hp: number[];
  foe: number;
  power: number;
  cd: number;
  last: number;
  chain: boolean;
  curse: boolean;
  used: number;
  tired: number[];
  ice: number[];
  burn: number[];
  virus: number[];
  mark: number;
  mute: number[];
  skin: number;
  ghost: number;
  poison: number;
};
const zeros = (team: Creature[]) => team.map(() => 0);
function battleStart(team: Creature[], hp = team.map((p) => p.v[0])): Fight {
  return {
    turn: 0,
    hp: hp.slice(),
    foe: 0,
    power: Math.min(2, team.filter((p, i) => hp[i] && active(p, 5)).length),
    cd: 0,
    last: -1,
    chain: false,
    curse: false,
    used: 0,
    tired: zeros(team),
    ice: zeros(team),
    burn: zeros(team),
    virus: zeros(team),
    mark: 0,
    mute: zeros(team),
    skin: 0,
    ghost: 0,
    poison: 0,
  };
}
const WIN = 100000;
const actions = ['Удар', 'Блок', 'Кровавый обет', 'Особенность', 'Пропустить'];
// Номера первых трёх классов сохранены для старых коллекций.
const classes = [
  [
    'Штурмовик',
    'Рывок',
    '×1,6 атаки, игнорирует панцирь',
    '#ffbd6b',
    'M2 8h6M1 12h4M2 16h3M6 18l6-11 10-4-4 10-11 6M7 17L22 3M5 14l5 5',
  ],
  [
    'Целитель',
    'Исцеление',
    'Восстанавливает 30% максимума HP каждому живому бойцу и снимает ожоги. Без удара',
    '#74e9b0',
    'M12 21C9 18 2 14 2 8a5 5 0 0 1 10-2A5 5 0 0 1 22 8c0 6-7 10-10 13ZM9 11h6m-3-3v6',
  ],
  [
    'Защитник',
    'Купол',
    'Удар ×0,8 и защита всего отряда от ответного удара',
    '#8bd2ff',
    'M2 18a10 10 0 0 1 20 0H2ZM12 3v2M3 5l2 2m16-2-2 2M8 12l4-2 4 2-1 3-3 3-3-3Z',
  ],
  [
    'Некромант',
    'Воскрешение',
    'Возвращает первого павшего в порядке отряда с 30% HP. Без удара',
    '#ce9bff',
    'M7 17a7 7 0 1 1 10 0v5H7ZM9 14h1m4 0h1m-4 8v-3m3 3v-3M12 8V1M9 4l3-3 3 3',
  ],
  [
    'Берсерк',
    'Ярость',
    'От ×1 до ×3 атаки. Каждые потерянные 10% HP добавляют ×0,2',
    '#ff7973',
    'M3 3l6 4h6l6-4-2 9-7 10-7-10ZM7 11l3 2m7-2-3 2m-2-6-1 3h2l-1 6',
  ],
  [
    'Алхимик',
    'Отрава',
    'Удар ×0,8 и 8 урона в каждый из четырёх следующих ходов. Яд не суммируется',
    '#bada69',
    'M8 2h8m-6 0v7L3 19q-1 3 2 3h14q3 0 2-3L14 9V2M7 14q3-2 5 0t5 0m-8 4h1m5-1h1',
  ],
  [
    'Хрономант',
    'Перемотка',
    'Удар ×1 и снятие усталости со всех, включая себя. Лёд остаётся',
    '#78eee3',
    'M6 3h12M6 21h12M7 3v4l10 10v4M17 3v4L7 17v4M3 16Q0 10 4 6M1 6h3v3m17-1q3 6-1 10m3 0h-3v-3',
  ],
  [
    'Инквизитор',
    'Запрет',
    'Удар ×0,7 и отмена приёма врага в этот ход, включая панцирь или лечение. Обычный выпад не отменяется',
    '#f7db86',
    'M1 12Q12-2 23 12 12 26 1 12ZM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM3 21 21 3',
  ],
] as const;
const skillName = (p) => classes[skill(p)][1];
function actionName(p, a) {
  return a === 3 ? skillName(p) : actions[a];
}
function actionHint(p, a) {
  const row = classes[skill(p)];
  return [
    'Атака · +1 сила',
    'Без урона врагу. Блок на 1 ход, затем 2 хода отдыха',
    '×2,5 атаки · −2 силы, плата 10% HP',
    row[0] + ' · ' + row[2] + ' · раз за бой',
    'Нет готовых бойцов',
  ][a];
}
function rulesFor(team: Creature[], enemy: Encounter) {
  const cache = new Map<string, number>(),
    N = team.length;
  const flags = team.map((p) => features.map((_, j) => active(p, j)));
  const is = (s: Fight, i: number, k: number) => !s.mute[i] && flags[i][k];
  function fresh(hp = team.map((p) => p.v[0])) {
    return { ...battleStart(team, hp), foe: enemy.hp };
  }
  const over = (s: Fight) => s.foe <= 0 || s.turn >= enemy.pattern.length || !s.hp.some(Boolean);
  function reason(s: Fight, i: number, a: number) {
    const p = team[i];
    if (!p || !s.hp[i]) return 'Выбыл';
    if (s.chain && i !== s.last && s.hp[s.last]) return 'Цепи';
    if (is(s, i, 26) && s.hp[i] < 0.3 * p.v[0]) return 'Трусость';
    if (s.ice[i]) return 'Заморозка';
    if (s.tired[i] && !s.chain && s.hp.filter(Boolean).length > 1) return 'Усталость';
    if (a === 1) {
      if (s.curse) return 'Проклятие';
      if (s.cd) return 'Блок через ' + s.cd + ' х.';
    }
    if (a === 2) {
      if (s.power < 2) return 'Нужно 2 силы';
      if (s.hp[i] <= Math.ceil(p.v[0] * 0.1)) return 'Мало HP';
    }
    if (a === 3) {
      if (s.mute[i]) return 'Безмолвие';
      if (skill(p) === 3 && !s.hp.includes(0)) return 'Нет павших';
      if (skill(p) === 7 && enemy.pattern[s.turn] === 0) return 'Обычный выпад';
      if (s.used & (1 << i)) return 'Уже применено';
    }
    return '';
  }
  // Код приказа: индекс бойца × 4 плюс номер действия. −1 — вынужденный пропуск.
  function moves(s: Fight) {
    const list: number[] = [];
    if (over(s)) return list;
    for (let i = 0; i < N; i++)
      if (!reason(s, i, 0)) for (let a = 0; a < 4; a++) if (!reason(s, i, a)) list.push(i * 4 + a);
    return list.length ? list : [-1];
  }
  const actor = (s: Fight, c: number) => (c < 0 ? s.hp.findIndex(Boolean) : c >> 2);
  const base = (t: number) => Math.round(attacks[enemy.pattern[t]][2] * enemy.scale);
  function step(s: Fight, c: number) {
    const i = actor(s, c),
      p = team[i],
      a = c < 0 ? 4 : c % 4,
      k = enemy.pattern[s.turn],
      mask = 1 << i;
    const dec = (x) => Math.max(0, x - 1);
    const x: Fight = {
      ...s,
      turn: s.turn + 1,
      hp: s.hp.slice(),
      cd: dec(s.cd),
      last: c < 0 ? -1 : i,
      chain: false,
      curse: false,
      tired: s.tired.map(dec),
      ice: s.ice.map(dec),
      burn: s.burn.map(dec),
      virus: s.virus.map(dec),
      mute: s.mute.map(dec),
      poison: dec(s.poison),
    };
    const has = (j: number) => is(s, i, j),
      spec = a === 3 ? skill(p) : -1;
    const fee = a === 2 ? Math.ceil(p.v[0] * 0.1) : 0;
    x.hp[i] -= fee;
    const heal = (j, h) => {
      if (x.hp[j] && !is(s, j, 24)) x.hp[j] = Math.min(team[j].v[0], x.hp[j] + h);
    };
    if (c >= 0) {
      if (has(20) && s.last !== i) {
        x.burn[i] = 0;
        x.virus[i] = 0;
      }
      x.tired[i] = has(23) ? 2 : has(16) && s.last !== i ? 0 : 1;
      if (a === 0 && !(has(8) && !s.turn)) x.power = Math.min(2, s.power + 1);
      if (a === 1) {
        x.cd = has(17) ? 1 : 2;
        if (has(19))
          team.forEach((_, j) => {
            if (j !== i) heal(j, 16);
          });
      }
      if (a === 2) x.power = 0;
      if (a === 3) x.used |= mask;
      if (spec === 3) {
        const j = s.hp.indexOf(0);
        if (j >= 0) {
          x.hp[j] = Math.ceil(team[j].v[0] * 0.3);
          x.tired[j] = x.ice[j] = x.burn[j] = x.virus[j] = x.mute[j] = 0;
          x.mark &= ~(1 << j);
        }
      }
      if (spec === 6) x.tired.fill(0);
      if (spec === 1)
        team.forEach((ally, j) => {
          if (!s.hp[j]) return;
          heal(j, Math.ceil(ally.v[0] * 0.3));
          x.burn[j] = 0;
        });
    }
    const factor =
      a === 0
        ? 1
        : a === 2
          ? 2.5
          : a !== 3
            ? 0
            : [1.6, 0, 0.8, 0, 3 - (2 * s.hp[i]) / p.v[0], 0.8, 1, 0.7][spec];
    const penalty = k === 6 && !has(12) && spec !== 0 && spec !== 7 ? 0.2 : 1;
    const damage = Math.round(
      (p.v[1] + enemy.bonus) *
        factor *
        penalty *
        (has(30) && s.hp[i] < p.v[0] * 0.5 ? 0.6 : 1) *
        (has(29) && s.turn === 0 ? 1.35 : 1) *
        (has(13) && s.hp[i] < 0.3 * p.v[0] ? 2 : 1) *
        (has(14) && s.foe < 0.35 * enemy.hp ? 1.5 : 1) *
        (enemy.boss && has(enemy.q) ? 1.15 : 1),
    );
    const hit = Math.min(s.foe, damage + (s.poison ? 8 : 0));
    x.foe -= hit;
    if (damage && has(3)) x.poison = Math.max(2, x.poison);
    if (spec === 5) x.poison = 4;
    if (has(11)) heal(i, Math.floor(hit * 0.2));
    const firstHp = x.hp.slice();
    function hurt(j: number, v: number) {
      if (v <= 0 || !x.hp[j]) return 0;
      const b = 1 << j,
        start = x.hp[j];
      if (s.mark & b) {
        v *= 2;
        x.mark &= ~b;
      }
      x.hp[j] = Math.max(0, start - v);
      if (!x.hp[j] && is(s, j, 10) && !(s.ghost & b)) {
        x.hp[j] = 1;
        x.ghost |= b;
      }
      if (!x.hp[j] && is(s, j, 21)) team.forEach((_, l) => heal(l, 26));
      return start - x.hp[j];
    }
    const physical = [0, 1, 5, 8, 12, 13].includes(k),
      magical = [2, 3, 4].includes(k);
    const block = spec === 2 || (a === 1 && (physical || (magical && has(6))));
    const immune =
      (k === 2 && has(0)) ||
      (k === 3 && has(1)) ||
      (k === 4 && has(2)) ||
      (k === 10 && has(18)) ||
      (k === 7 && has(15));
    if (x.foe > 0) {
      if (spec !== 7) {
        if (k === 15) x.foe = Math.min(enemy.hp, x.foe + restHP(enemy.hp));
        for (let j = 0; j < N; j++) {
          if (!x.hp[j] || spec === 2 || ((j !== i || block || immune) && !(k === 12 && j !== i)))
            continue;
          const unit = team[j],
            bit = 1 << j;
          let amount = base(s.turn);
          if (physical) {
            amount = Math.max(
              1,
              amount - (k === 13 ? 0 : unit.v[3]) - Math.max(0, unit.v[2] - 12 - enemy.q),
            );
            if (is(s, j, 7)) amount = Math.ceil(amount * 1.2);
            if (is(s, j, 9) && !(s.skin & bit)) {
              amount = Math.ceil(amount * 0.3);
              x.skin |= bit;
            }
          }
          if (k === 12 && is(s, j, 27)) amount = Math.ceil(amount * 0.5);
          if (k === 13 && is(s, j, 28)) amount = Math.ceil(amount * 0.5);
          if (k === 3 && is(s, j, 31)) amount *= 2;
          if (k === 2 && is(s, j, 22)) amount *= 2;
          if (k === 7) amount = Math.ceil(damage / 2);
          if (k === 8 && x.hp[j] < unit.v[0] * 0.3) amount = x.hp[j];
          const lost = hurt(j, amount);
          if (k === 5) x.foe = Math.min(enemy.hp, x.foe + lost);
          if (!x.hp[j]) continue;
          if (k === 2) x.burn[j] = 3;
          if (k === 3) x.ice[j] = is(s, j, 31) ? 3 : 2;
          if (k === 4) x.virus[j] = 3;
          if (k === 9) x.curse = true;
          if (k === 10) x.chain = true;
          if (k === 11) x.mark |= bit;
          if (k === 14) x.mute[j] = is(s, j, 32) ? 4 : 2;
        }
      }
      for (let j = 0; j < N; j++) {
        if (j === i && has(20) && s.last !== i && c >= 0) continue;
        hurt(
          j,
          Math.ceil(
            ((s.burn[j] && spec !== 1 ? 6 : 0) + (s.virus[j] === 1 ? 32 : 0)) * (is(s, j, 25) ? 1.3 : 1),
          ),
        );
      }
    }
    return { cancelled: spec === 7, next: x, hit, firstHp, block, immune, fee };
  }
  // Лексикографический приоритет: победа, выжившие, HP, более ранний финиш.
  function value(s: Fight) {
    if (s.foe || !s.hp.some(Boolean)) return 0;
    return WIN + s.hp.filter(Boolean).length * 20000 + sum(s.hp) * 10 + 9 - s.turn;
  }
  function solve(s: Fight): number {
    if (over(s)) return value(s);
    const key = [
      s.turn,
      s.foe,
      s.power,
      s.cd,
      s.last,
      +s.chain,
      +s.curse,
      s.used,
      s.mark,
      s.skin,
      s.ghost,
      s.poison,
      ...s.hp,
      ...s.tired,
      ...s.ice,
      ...s.burn,
      ...s.virus,
      ...s.mute,
    ].join(',');
    if (cache.has(key)) return cache.get(key);
    let best = 0;
    for (const code of moves(s)) best = Math.max(best, solve(step(s, code).next));
    cache.set(key, best);
    return best;
  }
  function path(start: Fight, greedy = false) {
    let s = start;
    const route: number[] = [];
    while (!over(s)) {
      let id = -1,
        best = -Infinity;
      for (const c of moves(s)) {
        const x = step(s, c).next;
        const rating = greedy ? s.foe - x.foe + sum(x.hp) - sum(s.hp) : solve(x);
        if (rating > best) {
          best = rating;
          id = c;
        }
      }
      route.push(id);
      s = step(s, id).next;
    }
    return { route, v: value(s) };
  }
  return { fresh, moves, reason, step, over, solve, path, actor, base, value };
}
