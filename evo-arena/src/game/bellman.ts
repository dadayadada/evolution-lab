// Для каждого босса очередь фиксируется до первого хода. Нет скрытых бросков в бою.
const restPercent = 20;
const restHP = (maxHP: number) => Math.round((maxHP * restPercent) / 100);
const attacks = [
  ['Выпад', 'sword', 6, 'физ.', 'Обычный удар'],
  ['Сокрушение', 'smash', 17, 'физ.', 'Тяжёлый удар'],
  ['Испепеление', 'fire', 10, 'огонь', 'Ожог · 2 HP ещё три хода'],
  ['Заморозка', 'ice', 8, 'лёд', 'Боец пропустит два хода'],
  ['Заражение', 'toxin', 5, 'яд', 'Через три хода −8 HP'],
  ['Вампиризм', 'fang', 9, 'физ.', 'Лечится на величину урона'],
  ['Панцирь', 'shield', 0, 'защита', 'Снижает получаемый урон на 80%'],
  ['Отражение', 'mirror', 0, 'аура', 'Отражает половину удара'],
  ['Казнь', 'skull', 6, 'физ.', 'Убивает цель ниже 30% HP'],
  ['Проклятие', 'moon', 3, 'чары', 'Блок закрыт на следующий ход'],
  ['Цепи', 'link', 5, 'чары', 'На следующий ход нельзя отступить или блокировать'],
  ['Метка смерти', 'target', 4, 'чары', 'Следующий урон по цели удвоен'],
  ['Буря', 'storm', 6, 'все', 'Физический урон бури'],
  ['Пробитие', 'pierce', 10, 'физ.', 'Игнорирует броню'],
  ['Безмолвие', 'eye', 4, 'чары', 'Особенности цели отключены на два хода'],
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
  binding?: boolean;
  veil?: boolean;
  frost?: boolean;
  miasma?: boolean;
};
function encounter(q: number, type: string, bonus = 0): Encounter {
  const boss = type === 'boss',
    hard = type === 'elite',
    duo = type === 'duo';
  return {
    q,
    boss,
    binding: q >= 2 && hard,
    veil: q === 3 && boss,
    frost: q === 1 && boss,
    miasma: q === 2 && boss,
    bonus,
    title: boss ? bosses[q] : hard ? elites[q] : duo ? 'Парный дозор' : enemies[q],
    art: boss ? bossArt[q] : hard ? eliteArts[q] : arts[q],
    second: duo ? eliteArts[q] : undefined,
    hp: (boss
      ? bossHealth
      : hard
        ? [48, 51, 56, 61]
        : duo
          ? [164, 190, 220, 252]
          : [38, 40, 49, 53])[q],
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
  panic: number;
  revenge: boolean;
  sacrifice: number;
  taunt: number;
  memory: number;
  dispel: number;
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
    panic: 0,
    revenge: false,
    sacrifice: 0,
    taunt: -1,
    memory: 0,
    dispel: 0,
  };
}
const WIN = 100000;
const actions = ['Удар', 'Блок', 'Кровавый обет', 'Особенность', 'Пропустить', 'Срыв чар'];
// Индексы наследуемых приёмов совпадают с прежними ID для совместимости сохранений.
const classes = [
  [
    'Выстрел',
    'Сквозной выстрел',
    '×1,6 атаки, игнорирует панцирь',
    '#ffbd6b',
    'M3 3Q22 2 21 21L3 3ZM3 21L21 3M15 3H21V9',
  ],
  [
    'Исцеление',
    'Исцеление',
    'Восстанавливает 30% HP и снимает ожог. Даёт барьер от стихий и пробивает ледяную стену',
    '#74e9b0',
    'M12 21C9 18 2 14 2 8a5 5 0 0 1 10-2A5 5 0 0 1 22 8c0 6-7 10-10 13ZM9 11h6m-3-3v6',
  ],
  [
    'Щиты',
    'Стена щитов',
    'Удар ×0,8 и защита бойца от ответного удара',
    '#8bd2ff',
    'M2 18a10 10 0 0 1 20 0H2ZM12 3v2M3 5l2 2m16-2-2 2M8 12l4-2 4 2-1 3-3 3-3-3Z',
  ],
] as const;
const skillName = (p) => classes[skill(p)][1];
function actionName(p, a) {
  if (a === 1 && skill(p) === 1) return 'Барьер';
  if (a === 2 && skill(p) === 0) return 'Мощный выстрел';
  return a === 3 ? skillName(p) : actions[a];
}
function actionHint(p, a) {
  const row = classes[skill(p)];
  return [
    'Атака · +1 сила',
    skill(p) === 1
      ? 'Барьер блокирует физический урон и стихии'
      : 'Блок на 1 ход, затем 2 хода отдыха',
    '×2,5 атаки · −2 силы, плата 10% HP',
    row[1] + ' · ' + row[2] + ' · раз за бой',
    'Нет готовых бойцов',
    effects[45],
  ][a];
}
// Коды 0–11 — прежние четыре приёма каждого бойца, 12–14 — наследуемый приём.
const moveIndex = (c: number) => (c < 0 ? 4 : c >= 12 ? 5 : c % 4);
const unitIndex = (c: number) => (c >= 12 ? c - 12 : c >> 2);
function rulesFor(team: Creature[], enemy: Encounter) {
  const cache = new Map<string, number>(),
    N = team.length;
  const support = team.reduce((bits, p, i) => (skill(p) === 0 ? bits : bits | (1 << i)), 0);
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
    if (s.panic & (1 << i)) return 'Паника';
    const peaceful = a === 1 || (a === 3 && skill(p) === 1);
    if (!peaceful && is(s, i, 26) && s.hp[i] < 0.3 * p.v[0]) return 'Трусость';
    if (
      !peaceful &&
      is(s, i, 38) &&
      s.hp.some((h, j) => j !== i && h > 0 && h < team[j].v[0] * 0.3)
    )
      return 'Пацифизм';
    if (a === 1 && is(s, i, 33)) return 'Агрессивность';
    if (a === 2 && is(s, i, 34)) return 'Осторожность';
    if (a === 5) {
      if (!is(s, i, 45) || s.dispel & (1 << i)) return 'Нет Срыва чар';
      if (!s.power) return 'Нужна сила';
      if (![2, 3, 4, 9, 10, 11, 14].includes(enemy.pattern[s.turn])) return 'Нет заклинания';
    }
    if (N === 1 && a === 3 && is(s, i, 36) && s.turn < 2) return 'Растерянность';
    if (N === 1 && a === 2 && is(s, i, 38) && s.foe < enemy.hp * 0.3) return 'Милосердие';
    if (s.ice[i]) return 'Заморозка';
    if (s.tired[i] && !s.chain && (N === 1 || s.hp.filter(Boolean).length > 1)) return 'Усталость';
    if (a === 1) {
      if (N === 1 && s.chain) return 'Цепи';
      if (s.curse) return 'Проклятие';
      if (s.cd) return 'Блок через ' + s.cd + ' х.';
    }
    if (a === 2) {
      if (s.power < 2) return 'Нужно 2 силы';
      if (s.hp[i] <= Math.ceil(p.v[0] * 0.1)) return 'Мало HP';
    }
    if (a === 3) {
      if (s.mute[i]) return 'Безмолвие';
      if (s.used & (1 << i)) return 'Уже применено';
    }
    return '';
  }
  // Код приказа: индекс бойца × 4 плюс номер действия. −1 — вынужденный пропуск.
  function moves(s: Fight) {
    const list: number[] = [];
    if (over(s)) return list;
    for (let i = 0; i < N; i++) {
      const prior = ((s.memory >> (3 * i)) & 7) - 1;
      const repeat = is(s, i, 37) && prior >= 0 && !reason(s, i, prior);
      for (const a of [0, 1, 2, 3, 5]) {
        if (repeat && a !== prior) continue;
        if (!reason(s, i, a)) list.push(a === 5 ? 12 + i : i * 4 + a);
      }
    }
    return list.length ? list : [-1];
  }
  const actor = (s: Fight, c: number) => (c < 0 ? s.hp.findIndex(Boolean) : unitIndex(c));
  const base = (t: number) => Math.round(attacks[enemy.pattern[t]][2] * enemy.scale);
  function step(s: Fight, c: number) {
    const i = actor(s, c),
      p = team[i],
      a = moveIndex(c),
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
      panic: 0,
      taunt: -1,
    };
    const has = (j: number) => is(s, i, j),
      spec = a === 3 ? skill(p) : -1;
    const fee = a === 2 ? Math.ceil(p.v[0] * 0.1) : 0;
    x.hp[i] -= fee;
    const heal = (j, h) => {
      if (x.hp[j] && !is(s, j, 24)) x.hp[j] = Math.min(team[j].v[0], x.hp[j] + h);
    };
    const selfish = has(36);
    if (c >= 0) {
      if (has(37)) x.memory = (s.memory & ~(7 << (i * 3))) | ((a + 1) << (i * 3));
      if (a === 5) {
        x.power--;
        x.dispel |= mask;
      }
      if (a === 1 && has(43) && (N === 1 || !selfish)) x.taunt = i;
      if (has(20) && (N === 1 ? a === 1 : s.last !== i)) {
        x.burn[i] = 0;
        x.virus[i] = 0;
      }
      x.tired[i] = N === 1 ? +(a === 2 && has(23)) : has(23) ? 2 : has(16) && s.last !== i ? 0 : 1;
      if (a === 0 && !(has(8) && !s.turn))
        x.power = Math.min(2, s.power + (N === 1 && has(21) && s.hp[i] < p.v[0] / 2 ? 2 : 1));
      if (a === 1) {
        if (N === 1 && has(19)) heal(i, 4);
        x.cd = (has(17) ? 1 : 2) + Number(has(58));
        if (has(53) && s.hp[i] < p.v[0] / 2) x.power = Math.min(2, x.power + 1);
        if (has(19) && !selfish)
          team.forEach((_, j) => {
            if (j !== i) heal(j, 16);
          });
      }
      if (a === 2) x.power = N === 1 && has(16) ? 1 : 0;
      if (a === 3) x.used |= mask;
      if (spec === 1)
        team.forEach((ally, j) => {
          if (!s.hp[j] || (selfish && j !== i)) return;
          heal(j, Math.ceil(ally.v[0] * 0.3));
          x.burn[j] = 0;
        });
    }
    const physical = [0, 1, 5, 8, 12, 13].includes(k),
      magical = [2, 3, 4].includes(k);
    const block = spec === 2 || (a === 1 && (physical || (magical && (has(6) || skill(p) === 1))));
    const counter = a === 1 && block && has(41);
    const factor =
      a === 0
        ? 1
        : a === 2
          ? 2.5
          : a === 3
            ? [1.6, 0, 0.8][spec]
            : a === 5
              ? 0.7
              : counter
                ? 0.75
                : 0;
    // Снятие Пелены определяется уже потраченными приёмами поддержки.
    const fractured = enemy.veil && (s.used & support) !== 0;
    const veil = fractured ? 1.2 : enemy.veil && !has(12) && spec !== 0 ? 0.55 : 1;
    const penalty = k === 6 && !has(12) && spec !== 0 ? 0.2 : 1;
    const damage = Math.round(
      (p.v[1] + enemy.bonus) *
        factor *
        inheritedDamage(has, s.turn, enemy) *
        (N === 1 && has(43) && s.taunt === i ? 1.4 : 1) *
        (has(39) && (N === 1 ? s.hp[i] < p.v[0] / 2 : s.revenge) ? 1.4 : 1) *
        penalty *
        veil *
        (enemy.frost && skill(p) !== 1 && !has(1) ? 0.48 : 1) *
        (has(30) && s.hp[i] < p.v[0] * 0.5 ? 0.6 : 1) *
        (has(29) && s.turn === 0 ? 1.35 : 1) *
        (has(13) && s.hp[i] < 0.3 * p.v[0] ? 2 : 1) *
        (has(14) && s.foe < 0.35 * enemy.hp ? 1.5 : 1) *
        (enemy.boss && has(enemy.q) ? 1.15 : 1),
    );
    const hit = Math.min(s.foe, damage + (s.poison ? 2 : 0));
    x.foe -= hit;
    if (damage && has(3)) x.poison = Math.max(2, x.poison);

    if (damage && has(11)) heal(i, Math.floor(Math.min(damage, hit) * 0.2));
    if (!x.foe && has(49)) heal(i, Math.ceil(p.v[0] * 0.2));
    const firstHp = x.hp.slice();
    function hurt(j: number, v: number, direct = false) {
      if (v <= 0 || !x.hp[j]) return 0;
      const b = 1 << j;
      if (s.mark & b) {
        v *= 2;
        x.mark &= ~b;
      }
      // Переносится уже рассчитанный урон, без повторного деления или цепочки спасений.
      if (direct && k !== 12 && N > 1) {
        if (is(s, j, 44)) {
          let ally = -1;
          for (let l = 0; l < N; l++) if (l !== j && x.hp[l] > (x.hp[ally] || 0)) ally = l;
          if (ally >= 0) {
            hurt(ally, Math.floor(v / 2));
            v = Math.ceil(v / 2);
          }
        }
        if (v >= x.hp[j] && !(is(s, j, 10) && !(s.ghost & b))) {
          const guard = team.findIndex(
            (_, l) =>
              l !== j && x.hp[l] && is(s, l, 42) && !is(s, l, 36) && !(x.sacrifice & (1 << l)),
          );
          if (guard >= 0) {
            x.sacrifice |= 1 << guard;
            return hurt(guard, v);
          }
        }
      }
      if (N === 1 && direct) {
        if (is(s, j, 47) && s.turn > 0 && enemy.pattern[s.turn - 1] === k) v = Math.ceil(v * 0.3);
        if (is(s, j, 59) && x.hp[j] < team[j].v[0] / 2) v = Math.ceil(v * 1.3);
        if (v >= 8 && is(s, j, 42) && !x.sacrifice) {
          v = Math.ceil(v / 2);
          x.sacrifice = 1;
        }
        if (x.power && is(s, j, 44)) {
          v = Math.max(0, v - 3);
          x.power--;
        }
      }
      const before = x.hp[j];
      x.hp[j] = Math.max(0, before - v);
      if (!x.hp[j] && is(s, j, 10) && !(s.ghost & b)) {
        x.hp[j] = 1;
        x.ghost |= b;
      }
      if (!x.hp[j] && is(s, j, 21) && !is(s, j, 36)) team.forEach((_, l) => heal(l, 26));
      return before - x.hp[j];
    }
    const target =
      a !== 5 &&
      s.taunt >= 0 &&
      s.hp[s.taunt] &&
      ![6, 7, 12, 15].includes(k) &&
      !block &&
      is(s, s.taunt, 43)
        ? s.taunt
        : i;
    const immune =
      (has(46) && (s.turn + 1) % 3 === 0 && k !== 15) ||
      (k === 2 && is(s, target, 0)) ||
      (k === 3 && is(s, target, 1)) ||
      (k === 4 && is(s, target, 2)) ||
      (k === 10 && is(s, target, 18)) ||
      (k === 7 && is(s, target, 15));
    if (x.foe > 0) {
      if (a !== 5) {
        if (k === 15) x.foe = Math.min(enemy.hp, x.foe + restHP(enemy.hp));
        for (let j = 0; j < N; j++) {
          if (!x.hp[j] || (spec === 2 && !selfish)) continue;
          if (k === 12 ? j === i && (block || immune) : j !== target || block || immune) continue;
          const unit = team[j],
            bit = 1 << j;
          let amount = base(s.turn);
          if (physical) {
            amount = Math.max(1, amount - (k === 13 ? 0 : unit.v[3]) - Math.max(0, unit.v[2] - 6));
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
          const lost = hurt(j, amount, true);
          if (k === 5) x.foe = Math.min(enemy.hp, x.foe + lost);
          if (!x.hp[j]) continue;
          if (k === 2) x.burn[j] = 3;
          if (k === 3) x.ice[j] = is(s, j, 31) ? 3 : 2;
          if (k === 4) x.virus[j] = 3;
          if (k === 9) x.curse = true;
          if (k === 10) {
            x.chain = true;
            x.last = j;
          }
          if (k === 11) x.mark |= bit;
          if (k === 14) x.mute[j] = is(s, j, 32) ? 4 : 2;
        }
      }
      for (let j = 0; j < N; j++) {
        if (j === i && has(20) && (N === 1 ? a === 1 : s.last !== i) && c >= 0) continue;
        hurt(
          j,
          Math.ceil(
            ((s.burn[j] && (spec !== 1 || (selfish && i !== j)) ? 2 : 0) +
              (s.virus[j] === 1 ? 8 : 0)) *
              (is(s, j, 25) ? 1.3 : 1),
          ),
        );
      }
    }
    if (x.foe > 0 && x.turn < enemy.pattern.length) {
      // Ядовитый туман срабатывает на границе ходов до регенерации.
      if (enemy.miasma) for (let j = 0; j < N; j++) if (!is(s, j, 2)) hurt(j, 3);
      if (has(52)) hurt(i, 2);
      const fallen = x.hp.some((h, j) => !h && s.hp[j] > 0);
      if (fallen) x.revenge = true;
      for (let j = 0; j < N; j++)
        if (x.hp[j]) {
          if (
            (N === 1 ? s.hp[j] >= team[j].v[0] / 2 && x.hp[j] < team[j].v[0] / 2 : fallen) &&
            is(s, j, 35)
          )
            x.panic |= 1 << j;
          if (is(s, j, 40)) heal(j, Math.ceil(team[j].v[0] * 0.05));
        }
    }
    return { target, counter, cancelled: a === 5, next: x, hit, firstHp, block, immune, fee };
  }
  // Лексикографический приоритет: победа, выжившие, HP, более ранний финиш.
  function value(s: Fight) {
    if (s.foe || !s.hp.some(Boolean)) return 0;
    return WIN + s.hp.filter(Boolean).length * 20000 + sum(s.hp) * 10 + 9 - s.turn;
  }
  function keyOf(s: Fight) {
    return [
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
      s.memory,
      s.panic,
      +s.revenge,
      s.sacrifice,
      s.taunt,
      s.dispel,
      ...s.hp,
      ...s.tired,
      ...s.ice,
      ...s.burn,
      ...s.virus,
      ...s.mute,
    ].join(',');
  }
  // Отключаем по одному активному эффекту на один ход, сохраняя исходные
  // характеристики. Сравнение не меняет живой бой.
  function geneImpact(s: Fight, c: number) {
    const real = c === RETREAT ? null : step(s, c).next;
    const changes: string[] = [];
    const legal = moves(s).join();
    flags.forEach((row, i) =>
      row.forEach((enabled, j) => {
        if (!enabled || s.mute[i]) return;
        row[j] = false;
        try {
          if (moves(s).join() !== legal || (real && keyOf(real) !== keyOf(step(s, c).next)))
            changes.push(names[team[i].n] + ' · ' + features[j] + ' — ' + effects[j]);
        } finally {
          row[j] = true;
        }
      }),
    );
    return changes;
  }
  function solve(s: Fight): number {
    if (over(s)) return value(s);
    const key = keyOf(s);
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
  const canRetreat = (s: Fight) => !s.chain && (!enemy.binding || s.foe <= enemy.hp * 0.6);
  return {
    canRetreat,
    keyOf,
    geneImpact,
    fresh,
    moves,
    reason,
    step,
    over,
    solve,
    path,
    actor,
    base,
    value,
  };
}
