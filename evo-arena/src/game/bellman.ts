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
  ['Пробитие', 'pierce', 10, 'физ.', 'Тяжёлый физический удар'],
  ['Безмолвие', 'eye', 4, 'чары', 'Подавляет преимущества и особый приём на два хода. Дефекты сохраняются.'],
  ['Передышка', 'heart', 0, 'отдых', `Восстанавливает ${restPercent}% максимального здоровья`],
  ['Белая мгла', 'ice', 11, 'лёд', 'Замораживает на ход и ставит метку двойного урона'],
  ['Ледокол', 'smash', 12, 'физ.', 'Удар по замороженной цели вдвое сильнее'],
  ['Споры', 'toxin', 8, 'яд', 'Отключают лечение на два следующих хода'],
  ['Укус гидры', 'fang', 8, 'физ.', 'Два отдельных удара. Блок отражает оба'],
  ['Затмение', 'moon', 9, 'чары', 'Урон и запрет блока на следующий ход. Божественный щит отражает чары'],
  ['Звездопад', 'star', 15, 'физ.', 'Если у хранителя осталось до половины HP, удар вдвое сильнее'],
  ['Угольный бич', 'fire', 6, 'физ.', 'Физический удар. Без блока или Огненной крови вызывает ожог на три хода'],
] as const;
// В расписании виден урон одного попадания до защитных эффектов.
function strikeLabel(k:number, base:number) {
  return k === 19 ? base+' × 2' : k === 17 || k === 21 ? base+' / '+(2*base) : String(base);
}
const scripts = [
  [0,2,0,22,10,2,15,2],
  [16, 17, 7, 3, 1, 13, 3, 12],
  [18, 19, 4, 5, 11, 18, 8, 9],
  [20, 21, 14, 10, 20, 21, 6, 1],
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
        ? [25, 30, 32, 33]
        : duo
          ? [164, 190, 220, 252]
          : [22, 25, 27, 28])[q],
    pattern: !q && !boss && !duo ? (hard ? [9,10,9,5,13,12] : [0,2,2,13,9]) : boss
      ? scripts[q]
      : hard
        ? [6, 1, [2, 3, 4, 14][q], 5, 13, 0]
        : duo
          ? [10, 13, 11, 1, 7, 5]
          : [0, [2, 3, 4, 9][q], 1, 15, 0],
    scale: [0.55, 0.57, 0.60, 0.61][q] * (boss ? 1 : hard ? 0.94 : duo ? 0.85 : 0.78),
  };
}
type Fight = {
  turn: number;
  hp: number[];
  foe: number;
  cd: number;
  last: number;
  chain: boolean;
  curse: boolean;
  used: number;
  tired: number[];
  ice: number[];
  burn: number[];
  spores: number[];
  virus: number[];
  mark: number;
  mute: number[];
  ghost: number;
  broken: number;
  drought: number;
  struck: number;
  dispel: number;
};
const zeros = (team: Creature[]) => team.map(() => 0);
function battleStart(team: Creature[], hp = team.map((p) => p.v[0])): Fight {
  return {
    turn: 0,
    hp: hp.slice(),
    foe: 0,
    cd: 0,
    last: -1,
    chain: false,
    curse: false,
    used: 0,
    tired: zeros(team),
    ice: zeros(team),
    burn: zeros(team),
    spores: zeros(team),
    virus: zeros(team),
    mark: 0,
    mute: zeros(team),
    ghost: 0,
    broken: 0,
    drought: 0,
    struck: 0,
    dispel: 0,
  };
}
const WIN = 100000;
const actions = ['Удар', 'Блок', 'Архивный приём', 'Особенность', 'Пропустить', 'Срыв чар'];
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
    'Восстанавливает 30% HP и снимает ожог. Даёт барьер от стихий',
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
  return a === 3 ? skillName(p) : actions[a];
}
function actionHint(p, a) {
  const row = classes[skill(p)];
  return [
    'Обычный удар · '+p.v[1]+' урона до эффектов',
    (skill(p) === 1 ? 'Барьер от физического урона и стихий' : 'Блок физического удара') +
      (active(p,Defect.Memory) ? ' · затем два хода отдыха' : ' · затем один ход отдыха'),
    '',
    row[1] + ' · ' + row[2] + ' · раз за бой',
    'Нет готовых бойцов',
    effects[9],
  ][a];
}
// Сохраняем коды приказов в хронике. Слот 2 исключён из списка допустимых действий.
const moveIndex = (c: number) => (c < 0 ? 4 : c >= 12 ? 5 : c % 4);
const unitIndex = (c: number) => (c >= 12 ? c - 12 : c >> 2);
function rulesFor(team: Creature[], enemy: Encounter) {
  const cache = new Map<string, number>(),
    N = team.length;
  const flags = team.map((p) => features.map((_, j) => active(p, j)));
  const is = (s: Fight, i: number, k: number) => (!s.mute[i] || flaw(k)) && flags[i][k];
  function fresh(hp = team.map((p) => p.v[0])) {
    return { ...battleStart(team, hp), foe: enemy.hp };
  }
  const over = (s: Fight) => s.foe <= 0 || s.turn >= enemy.pattern.length || !s.hp.some(Boolean);
  function reason(s: Fight, i: number, a: number) {
    const p = team[i];
    if (!p || !s.hp[i]) return 'Выбыл';
    if (s.chain && i !== s.last && s.hp[s.last]) return 'Цепи';
    const has = (g: Defect) => is(s,i,g);
    const turn = s.turn + 1;
    if (has(Defect.Paralysis) && turn % 2 === 0) return 'Паралич';
    if (has(Defect.Spasm) && turn % 3 === 0) return 'Судороги';
    if (has(Defect.Exhaustion) && turn % 4 === 0) return 'Истощение';
    if (a === 2) return 'Нет такого действия';
    if (turn === 1 && a !== 0 && has(Defect.Impatience)) return 'Нетерпеливость';
    if (a !== 0 && has(Defect.Fear) && s.hp[i] < p.v[0]/2) return 'Боязнь смерти';
    const peaceful = a === 1 || (a === 3 && skill(p) === 1);
    if (!peaceful && has(Defect.Panic) && s.hp[i] < 0.3 * p.v[0]) return 'Паника';
    if (a === 1 && has(Defect.Aggression)) return 'Агрессия';
    if ((a === 3 || a === 5) && has(Defect.Amnesia)) return 'Амнезия';
    if (a === 5) {
      if (!is(s, i, 9) || s.dispel & (1 << i)) return 'Нет Срыва чар';
      if (![2, 3, 4, 9, 10, 11, 14, 16, 18, 20].includes(enemy.pattern[s.turn])) return 'Нет заклинания';
    }
    if (s.ice[i]) return 'Заморозка';
    if (s.tired[i] && (N === 1 || (!s.chain && s.hp.filter(Boolean).length > 1))) return 'Усталость';
    if (a === 1) {
      if (N === 1 && s.chain) return 'Цепи';
      if (s.curse) return 'Проклятие';
      if (s.cd) return 'Блок через ' + s.cd + ' х.';
    }
    if (a === 3) {
      if (s.mute[i]) return 'Безмолвие';
      if (s.used & (1 << i)) return 'Уже применено';
    }
    return '';
  }
  // Обычные приказы занимают слоты 0, 1, 3. Срыв чар кодируется отдельно.
  function moves(s: Fight) {
    const list: number[] = [];
    if (over(s)) return list;
    for (let i = 0; i < N; i++) {
      for (const a of [0, 1, 3, 5]) {
        if (!reason(s, i, a)) list.push(a === 5 ? 12 + i : i * 4 + a);
      }
    }
    return list.length ? list : [-1];
  }
  const actor = (s: Fight, c: number) => (c < 0 ? s.hp.findIndex(Boolean) : unitIndex(c));
  const base = (t: number) => Math.round(attacks[enemy.pattern[t]][2] * enemy.scale);
  function step(s: Fight, c: number) {
    if (moveIndex(c) === 2) throw Error("Недоступный приказ");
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
      spores: s.spores.map(dec),
      virus: s.virus.map(dec),
      mute: s.mute.map(dec),
    };
    const has = (j: number) => is(s, i, j),
      spec = a === 3 ? skill(p) : -1;
    let healed = 0;
    const heal = (j:number, h:number) => {
      if (!x.hp[j] || !h || s.spores[j] || is(s,j,Defect.Unhealable)) return;
      if (is(s,j,Defect.Cursed)) { hurt(j,h); return; }
      const before = x.hp[j];
      x.hp[j] = Math.min(team[j].v[0], before+h);
      if (x.hp[j] > before) healed |= 1 << j;
    };
    if (c >= 0) {
      if (a === 5) x.dispel |= mask;
      x.tired[i] = N === 1 ? 0 : 1;
      // Ход 1 — защита, ход 2 — перезарядка, ход 3 — снова доступна.
      if (a === 1) x.cd = 1 + Number(has(Defect.Memory));
      if (a === 1 && has(Defect.BrokenShield)) x.broken |= mask;
      if (a === 3) x.used |= mask;
      if (spec === 1)
        team.forEach((ally, j) => {
          if (!s.hp[j]) return;
          heal(j, Math.ceil(ally.v[0] * 0.3));
          x.burn[j] = 0;
        });
    }
    const physical = [0, 1, 5, 8, 12, 13, 17, 19, 21, 22].includes(k),
      magical = [2, 3, 4, 16, 18].includes(k);
    const block = spec === 2 || (a === 1 && (physical || (magical && skill(p) === 1)));
    const counter = false;
    const factor = a === 0 ? 1 : a === 3 ? [1.6, 0, 0.8][spec] : a === 5 ? 0.7 : 0;
    // Защита хранителей изменяет сам переход состояния. Отдельной
    // проверки состава при входе или присвоении победы нет.
    const divine = flags[i][DIVINE];
    const penalty = k === 6 && !has(6) && spec !== 0 ? 0.2 : 1;
    const damage = Math.round(
      (p.v[1] + enemy.bonus) *
        factor *
        penalty *
        (enemy.frost && !has(1) ? 0.1 : 1) *
        (enemy.veil && divine ? 1.8 : 1) *
        (has(7) && s.hp[i] < 0.3 * p.v[0] ? 2 : 1) *
        (enemy.boss && enemy.q < 3 && has(enemy.q) ? [1.15,1.25,1.6][enemy.q] : 1),
    );
    const absorbed = enemy.veil && !divine ? Math.min(34,Math.max(0,damage-1)) : 0;
    const hit = Math.min(s.foe, damage-absorbed);
    x.foe -= hit;
    if (damage && has(5)) heal(i, Math.floor(Math.min(damage, hit) * 0.2));
    if (factor && has(Defect.SelfHarm)) hurt(i,2);
    if (hit && has(Defect.Feedback)) hurt(i,Math.ceil(hit/2));
    const firstHp = x.hp.slice();
    function hurt(j: number, v: number, direct = false) {
      if (v <= 0 || !x.hp[j]) return 0;
      const b = 1 << j;
      if (x.mark & b) {
        v *= 2;
        x.mark &= ~b;
      }
      if (direct) {
        if (is(s,j,Defect.Glass)) v *= 2;
        if (is(s,j,Defect.Vulnerable) && !(x.struck & b)) { v *= 2; x.struck |= b; }
        if (x.broken & b) { v *= 2; x.broken &= ~b; }
      }
      const before = x.hp[j];
      x.hp[j] = Math.max(0, before - v);
      if (!x.hp[j] && is(s, j, 4) && !(x.ghost & b)) {
        x.hp[j] = 1;
        x.ghost |= b;
      }
      return before - x.hp[j];
    }
    const target = i;
    const immune =
      (k === 2 && is(s, target, 0)) ||
      ((k === 3 || k === 16) && is(s, target, 1)) ||
      ((k === 4 || k === 18) && is(s, target, 2)) ||
      (k === 20 && divine);
    if (x.foe > 0) {
      if (a !== 5) {
        if (k === 15) x.foe = Math.min(enemy.hp, x.foe + restHP(enemy.hp));
        for (let j = 0; j < N; j++) {
          if (!x.hp[j] || spec === 2) continue;
          if (k === 12 ? j === i && (block || immune) : j !== target || block || immune) continue;
          const unit = team[j],
            bit = 1 << j;
          let amount = base(s.turn);
          if (k === 7) amount = Math.ceil(damage / 2);
          if (k === 8 && x.hp[j] < unit.v[0] * 0.3) amount = x.hp[j];
          if (k === 17 && s.ice[j]) amount *= 2;
          if (k === 21 && x.foe <= enemy.hp/2) amount *= 2;
          let lost = 0;
          for (let strike=0; strike < (k===19 ? 2 : 1); strike++) {
            lost += hurt(j,amount,true);
            if (amount && is(s,j,Defect.Bleed)) hurt(j,2);
          }
          if (k === 16) { x.ice[j] = 1; x.mark |= bit; }
          if (k === 18) x.spores[j] = 2;
          if (k === 20) x.curse = true;
          if (k === 5) x.foe = Math.min(enemy.hp, x.foe + lost);
          if (!x.hp[j]) continue;
          if (k === 2 || (k === 22 && !is(s,j,0))) x.burn[j] = 3;
          if (k === 3) x.ice[j] = 2;
          if (k === 4) x.virus[j] = 3;
          if (k === 9) x.curse = true;
          if (k === 10) {
            x.chain = true;
            x.last = j;
          }
          if (k === 11) x.mark |= bit;
          if (k === 14) x.mute[j] = 2;
        }
      }
      for (let j = 0; j < N; j++) {
        hurt(j,(s.burn[j] && spec !== 1 ? 2 : 0) + (s.virus[j] === 1 ? 8 : 0));
      }
    }
    // Туман действует независимо от блокирования и отмены активной атаки.
    const drain = enemy.miasma && x.foe > 0 && !has(2)
      ? Math.min(38,enemy.hp-x.foe) : 0;
    x.foe += drain;
    const continues = x.foe > 0 && x.turn < enemy.pattern.length;
    for (let j = 0; j < N; j++) {
      if (!x.hp[j]) continue;
      const bit = 1 << j, max = team[j].v[0];
      if (continues && enemy.miasma && !is(s,j,2)) hurt(j,3);
      if (continues && is(s,j,8)) heal(j,Math.ceil(max*0.05));
      // Цена хода сохраняется и при добивании. Взаимная гибель не даёт победы.
      if (is(s,j,Defect.Necrosis)) hurt(j,Math.ceil(max*0.1));
      if (is(s,j,Defect.Dependency)) {
        if (healed & bit) x.drought &= ~bit;
        else {
          if (s.drought & bit) hurt(j,Math.ceil(max*0.15));
          x.drought ^= bit;
        }
      }
      if (is(s,j,Defect.Deadline) && x.turn >= 5) x.hp[j] = 0;
    }
    return { absorbed, drain, target, counter, cancelled: a === 5, next: x, hit, firstHp, block, immune };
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
      s.cd,
      s.last,
      +s.chain,
      +s.curse,
      s.used,
      s.mark,
      s.ghost,
      s.struck,
      s.broken,
      s.drought,
      s.dispel,
      ...s.hp,
      ...s.tired,
      ...s.ice,
      ...s.burn,
      ...s.spores,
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
        if (!enabled || (s.mute[i] && !flaw(j) && j !== DIVINE)) return;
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
