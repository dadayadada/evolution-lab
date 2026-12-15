const features = [
  'Огненная кровь',
  'Вечная мерзлота',
  'Чистая кровь',
  'Ядовитые когти',
  'Второе сердце',
  'Накопитель',
  'Магический барьер',
  'Хрупкость',
  'Слабая воля',
  'Каменная кожа',
  'Бестелесность',
  'Вампиризм',
  'Разрушитель',
  'Берсерк',
  'Палач',
  'Неотразимый',
  'Неутомимый',
  'Предвидение',
  'Освободитель',
  'Лечебный блок',
  'Очищение',
  'Последний рывок',
  'Горючесть',
  'Истощение',
  'Проклятая кровь',
  'Кровоточивость',
  'Трусость',
  'Громоотвод',
  'Латы',
  'Натиск',
  'Малокровие',
  'Обморожение',
  'Робость',
  'Агрессивность',
  'Осторожность',
  'Паника',
  'Растерянность',
  'Упрямство',
  'Милосердие',
  'Мстительность',
  'Регенерация',
  'Контратака',
  'Стальная воля',
  'Ответный натиск',
  'Отвод боли',
  'Срыв чар',
  'Несокрушимость',
  'Адаптация',
  'Пробуждение',
  'Охотник',
  'Стеклянная пушка',
  'Тяжёлые латы',
  'Кровожадность',
  'Второе дыхание',
  'Следопыт',
  'Охотник на хранителей',
  'Добивание',
  'Светобоязнь',
  'Плохая память',
  'Открытая рана',
];
const effects = [
  'Иммунитет к огню и +15% урона Звонарю пепла',
  'Иммунитет ко льду и +15% урона Пастырю льда',
  'Иммунитет к заражению и туману, +15% урона Змею скверны',
  'Яд наносит 2 урона два хода. +15% урона Пожирателю звёзд',
  '+12% здоровья',
  '+1 сила в начале дуэли',
  'Блок защищает от стихий',
  '−10% HP, +20% физического урона',
  'Обычный удар на первом ходу боя не даёт силы',
  'Первый физический удар слабее на 70%',
  'Переживает смертельный удар один раз',
  'Лечит на 20% своего урона',
  'Пробивает панцирь',
  'Ниже 30% HP удваивает атаку',
  'Цель ниже 35% HP получает ×1,5',
  'Иммунитет к отражению',
  'После мощного удара сохраняет 1 силу',
  'Блок отдыхает на ход меньше',
  'Игнорирует цепи',
  'Блок восстанавливает 4 HP',
  'Блок снимает ожог и заражение',
  'При HP ниже половины обычный удар даёт 2 силы',
  'Двойной урон огня',
  'После мощного удара пропускает ход',
  'Не может лечиться',
  '+30% урона от яда и ожога',
  'Ниже 30% HP может только блокировать или лечить',
  'Буря наносит половину урона',
  'Пробитие наносит половину урона',
  '+35% урона на первом ходу дуэли',
  'При здоровье ниже половины урон падает на 40%',
  'Двойной урон льда и три хода заморозки',
  'Безмолвие длится четыре хода',
  'Отказывается от обычного блока. Стена щитов остаётся.',
  'Не применяет Кровавый обет из-за платы здоровьем.',
  'При падении ниже половины HP пропускает следующий ход',
  'Особый приём недоступен на первых двух ходах',
  'Повторяет свой последний приём, пока он доступен.',
  'Не применяет мощный удар, если у врага осталось менее 30% HP',
  'При HP ниже половины наносит на 40% больше урона',
  'В конце каждого хода восстанавливает 5% максимума HP, если бой продолжается.',
  'При успешном обычном блоке наносит 75% атаки до ответа врага.',
  'Первый удар не менее чем на 8 HP наносит половину урона',
  'После блока наносит на 40% больше урона на следующем ходу',
  'Если есть сила, тратит 1 для снижения прямого урона на 3',
  'Новый приказ за 1 силу раз за бой. Отменяет огонь, лёд, яд или чары противника, нанося 70% атаки.',
  'Каждый третий ход отменяет ответ врага, кроме Передышки. Длительные эффекты сохраняются.',
  'Повтор атаки врага два хода подряд снижает её прямой урон на 70%.',
  'С пятого хода прямой урон увеличивается на 50%.',
  'После победы восстанавливает 20% максимума HP перед следующим залом.',
  '+40% атаки, −30% максимума HP.',
  '+3 брони, −2 скорости.',
  '+30% прямого урона. В конце каждого незавершённого хода теряет 2 HP.',
  'При блоке с HP ниже половины получает 1 силу.',
  'В дозоре наносит на 30% больше прямого урона.',
  'Против хранителя +25% прямого урона, в остальных залах −15%.',
  'В последний ход дуэли прямой урон удваивается.',
  'В первые два хода прямой урон снижен на 35%.',
  'Блок восстанавливается на один ход дольше.',
  'При HP ниже половины получает на 30% больше прямого урона.',
];
const flaw = (i) => i >= 57 || i === 7 || i === 8 || (i >= 22 && i <= 26) || (i >= 30 && i <= 38);
const dominant = (i) => !flaw(i) && ![4, 10, 16, 19, 21, 42, 45, 46, 49, 56].includes(i);
const expressed = (p, i) => p.dna[i] >= (dominant(i) ? 1 : 2);
function active(p: Creature, i: number) {
  if (!expressed(p, i)) return false;
  if (flaw(i)) return true;
  // Лимит ограничивает проявление, но не передачу скрытых копий.
  let n = 0;
  for (let k = 0; k < i; k++) if (!flaw(k) && expressed(p, k)) n++;
  return n < potential(p.gen);
}
const potential = (gen: number) => Math.min(5, 1 + gen);
const skill = (p: Creature) => p.skill ?? p.n % 3;
const emptyDNA = () => Array(features.length).fill(0);

// Бюджет наследуемых чисел. Временные усиления и эффекты ДНК в него не входят.
const statBudget = (v: number[]) => v[0] / 3 + v[1] + v[2] + 2 * v[3];
const generationCap = (gen: number) => [30, 35, 39, 42, 44, 45][Math.min(5, gen)];
const foundation: number[][] = [];
for (let hp = 18; hp <= 39; hp += 3)
  for (let attack = 5; attack <= 12; attack++)
    for (let speed = 3; speed <= 10; speed++) {
      const armor = (30 - hp / 3 - attack - speed) / 2;
      if (Number.isInteger(armor) && armor >= 1 && armor <= 5)
        foundation.push([hp, attack, speed, armor]);
    }
// Разложение по целым очкам с учётом двойной стоимости брони.
// Выбираем самое близкое к пропорциям распределение при точной сумме.
function distributeStats(raw: number[], budget: number) {
  const units = [raw[0] / 3, raw[1], raw[2], raw[3] * 2];
  const target = units.map((v) => (v * budget) / sum(units));
  let best: number[] = [],
    error = Infinity;
  for (let armor = 2; armor <= budget - 3; armor += 2) {
    const fit = [1, 1, 1, armor];
    for (let left = budget - armor - 3; left > 0; left--) {
      let i = 0;
      for (let j = 1; j < 3; j++) if (target[j] - fit[j] > target[i] - fit[i]) i = j;
      fit[i]++;
    }
    const score = sum(fit.map((v, i) => (v - target[i]) ** 2));
    if (score < error) {
      error = score;
      best = [fit[0] * 3, fit[1], fit[2], armor / 2];
    }
  }
  return best;
}
function inheritedStats(pair: Creature[], rule: number) {
  return maskFor(rule).map((k, j) => pair[k].g[j]);
}
function compatible(a: Creature, b: Creature) {
  return !!a && !!b && a.uid !== b.uid;
}
function validPair(pair: Creature[]) {
  return (
    pair.length === 2 && compatible(pair[0], pair[1]) && pair.every((p) => db.list.includes(p))
  );
}
function partners(p: Creature): Creature[] {
  return db.list.filter((b) => compatible(p, b));
}
function applyStats(p: Creature) {
  p.v = p.g.slice();
  if (active(p, 50)) p.v[1] = Math.round(p.v[1] * 1.4);
  if (active(p, 51)) {
    p.v[3] += 3;
    p.v[2] = Math.max(1, p.v[2] - 2);
  }
  p.v[0] = Math.ceil(
    p.g[0] * (active(p, 4) ? 1.12 : 1) * (active(p, 7) ? 0.9 : 1) * (active(p, 50) ? 0.7 : 1),
  );
}
const schemes = ['По половине', 'Через один ген', 'Крайние гены'];
const maskFor = (i) =>
  [
    [0, 0, 1, 1],
    [0, 1, 0, 1],
    [0, 1, 1, 0],
  ][i % 3].map((k) => (i >= 3 ? 1 - k : k));
function creature(n, g, dna, role: number, gen = 0): Creature {
  if (!classes[role]) throw new Error('Неизвестный приём');
  const p: Creature = {
    n,
    g,
    dna,
    uid: db.serial++,
    breeds: 2,
    skill: role,
    v: g.slice(),

    family: [],
    gen,
    tested: false,
    known: {},
  };
  applyStats(p);
  return p;
}
// Сравниваем идентификаторы, а не имена. Глубина родословной — три поколения.
function relation(a: Creature, b: Creature) {
  const [pa = [], ga = []] = a.family,
    [pb = [], gb = []] = b.family;
  if (pa.includes(b.uid) || pb.includes(a.uid)) return { label: 'Родитель и потомок', risk: 75 };
  const common = pa.filter((id) => pb.includes(id));
  if (common.length >= 2) return { label: 'Два общих родителя', risk: 75 };
  if (common.length) return { label: 'Один общий родитель', risk: 50 };
  if (ga.some((id) => gb.includes(id))) return { label: 'Двоюродные родственники', risk: 25 };
  const A = a.family.flat(),
    B = b.family.flat();
  if (A.includes(b.uid) || B.includes(a.uid) || A.some((id) => B.includes(id)))
    return { label: 'Дальнее родство', risk: 10 };
  return { label: 'Родство не обнаружено', risk: 0 };
}
function retiring(pair: Creature[]) {
  return pair.filter((p) => p.breeds === 1);
}
function pairProblem(pair: Creature[]) {
  if (!validPair(pair) || pair.some((p) => p.wounded || !(p.breeds > 0)))
    return 'Нужны два здоровых бойца.';
  if (db.essence < 1) return 'Закончилась эссенция крови.';
  if (db.pending.length) return 'Освободи место в ковене.';
  if (ready().length + 1 - retiring(pair).length < 3)
    return 'После скрещивания нужно сохранить трёх здоровых бойцов.';
  return '';
}
function weighted(weights) {
  let roll = rnd(100);
  return weights.findIndex((v) => (roll -= v) < 0);
}
const defectGenes = features.map((_, j) => j).filter(flaw);
function offspring(pair: Creature[], rule: number) {
  if (pair.length !== 2 || !compatible(pair[0], pair[1])) throw new Error('Нужны два разных бойца');
  const source = rnd(2),
    role = skill(pair[source]),
    mask = maskFor(rule);
  const raw = inheritedStats(pair, rule),
    gen = 1 + Math.max(...pair.map((p) => p.gen));
  const growth = 5 + rnd(6),
    axis = rnd(4),
    rate = [-15, -5, 0][weighted([10, 15, 75])];
  // Прирост применяется к общей сумме. Отдельная мутация может снизить один ген.
  const changed = raw.slice();
  if (rate) {
    const step = axis === 0 ? 3 : 1;
    changed[axis] = Math.max(
      step,
      raw[axis] - step * Math.max(1, Math.round((raw[axis] * -rate) / 100 / step)),
    );
  }
  const beforeCap = Math.round((statBudget(changed) * (100 + growth)) / 100);
  const g = distributeStats(changed, Math.min(generationCap(gen), beforeCap));
  // Две копии в каждом локусе. Каждая родительская гамета передаёт одну.
  const inherited = features.map((_, i) => pair.map((x) => +(rnd(2) < x.dna[i])));
  const mutations: number[] = [];
  const dna = inherited.map((bits, i) => {
    const a = bits.slice();
    if (rnd(100) < 3) {
      mutations.push(i);
      a[rnd(2)] ^= 1;
    }
    return sum(a);
  });
  const kin = relation(pair[0], pair[1]),
    risk = kin.risk;
  const defects: number[] = [];
  if (rnd(100) < risk) {
    const pool = defectGenes.slice();
    const i = pool.splice(rnd(pool.length), 1)[0];
    defects.push(i);
    if (risk >= 50 && rnd(2)) defects.push(pool[rnd(pool.length)]);
    defects.forEach((j) => (dna[j] = 2));
  }
  const x = creature(pair[rnd(2)].n, g, dna, role, gen);
  x.family = [
    pair.map((p) => p.uid),
    ...[0, 1].map((j) => [...new Set(pair.flatMap((p) => p.family[j] || []))]),
  ];
  x.origin = {
    mask,
    raw,
    growth,
    beforeCap,
    source,
    changed,
    axis,
    rate,
    mutations,
    inherited,
    defects,
    kin,
  };
  return x;
}

// Модификаторы правил дуэли не меняют функцию ценности и поиск Беллмана.
function inheritedDamage(has: (g: number) => boolean, turn: number, e: Encounter) {
  let factor = 1;
  if (has(48) && turn >= 4) factor *= 1.5;
  if (has(52)) factor *= 1.3;
  if (has(54) && e.pattern.length === 5) factor *= 1.3;
  if (has(55)) factor *= e.boss ? 1.25 : 0.85;
  if (has(56) && turn === e.pattern.length - 1) factor *= 2;
  if (has(57) && turn < 2) factor *= 0.65;
  return factor;
}
