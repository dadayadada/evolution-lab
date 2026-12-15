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
  'Отказывается от обычного блока. Классовая защита остаётся.',
  'Не применяет Кровавый обет из-за платы здоровьем.',
  'При падении ниже половины HP пропускает следующий ход',
  'Классовый приём недоступен на первых двух ходах',
  'Повторяет свой последний приём, пока он доступен.',
  'Не применяет мощный удар, если у врага осталось менее 30% HP',
  'При HP ниже половины наносит на 40% больше урона',
  'В конце каждого хода восстанавливает 5% максимума HP, если бой продолжается.',
  'При успешном обычном блоке наносит 75% атаки до ответа врага.',
  'Первый удар не менее чем на 8 HP наносит половину урона',
  'После блока наносит на 40% больше урона на следующем ходу',
  'Если есть сила, тратит 1 для снижения прямого урона на 3',
  'Новый приказ за 1 силу раз за бой. Отменяет огонь, лёд, яд или чары противника, нанося 70% атаки.',
];
const flaw = (i) => i === 7 || i === 8 || (i >= 22 && i <= 26) || (i >= 30 && i <= 38);
const dominant = (i) => !flaw(i) && ![4, 10, 16, 19, 21, 42, 45].includes(i);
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

// В порядке справочника классов. HP, атака, скорость, броня.
const classProfiles = [
  [24, 9, 6, 1], // Лучник
  [27, 8, 7, 1], // Маг
  [37, 7, 4, 3], // Воин
];
function profile(role: number) {
  return classProfiles[role].slice();
}
function limitGene(value: number, base: number) {
  return Math.max(Math.round(base * 0.8), Math.min(Math.round(base * 1.3), Math.round(value)));
}
function compatible(a: Creature, b: Creature) {
  return !!a && !!b && a.uid !== b.uid && skill(a) === skill(b);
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
  // Синергия возникает только при проявлении нескольких полезных признаков.
  const combo = Math.max(0, features.filter((_, j) => !flaw(j) && active(p, j)).length - 1);
  p.v[1] += combo;
  p.v[0] = 3 * combo + Math.ceil(p.g[0] * (active(p, 4) ? 1.12 : 1) * (active(p, 7) ? 0.9 : 1));
}
const schemes = ['По половине', 'Через один ген', 'Крайние гены'];
const maskFor = (i) =>
  [
    [0, 0, 1, 1],
    [0, 1, 0, 1],
    [0, 1, 1, 0],
  ][i % 3].map((k) => (i >= 3 ? 1 - k : k));
function creature(n, g, dna, role: number, gen = 0): Creature {
  if (!classes[role]) throw new Error('Неизвестный класс');
  const p: Creature = {
    n,
    g,
    dna,
    uid: db.serial++,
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
function relation(a, b) {
  const A = new Set(a.family.flat()),
    B = new Set(b.family.flat());
  if (A.has(b.uid) || B.has(a.uid)) return 1;
  return [...A].filter((i) => B.has(i)).length / (new Set([...A, ...B]).size || 1);
}
function weighted(weights) {
  let roll = rnd(100);
  return weights.findIndex((v) => (roll -= v) < 0);
}
const defectGenes = features.map((_, j) => j).filter(flaw);
function kinRisk(kin: number) {
  return kin >= 0.5 ? 75 : kin > 0.25 ? 50 : kin >= 0.1 ? 20 : 0;
}
function offspring(pair: Creature[], rule: number) {
  if (pair.length !== 2 || !compatible(pair[0], pair[1]))
    throw new Error('Нужны два разных бойца одного класса');
  const role = skill(pair[0]),
    base = profile(role),
    mask = maskFor(rule);
  const raw = mask.map((k, j) => pair[k].g[j]);
  const axis = rnd(4),
    rate = [-15, -5, 0, 10, 20, 30][weighted([10, 15, 25, 25, 20, 5])];
  const g = raw.map((v, j) =>
    limitGene(
      v +
        (axis === j && rate
          ? Math.sign(rate) * Math.max(1, Math.round((v * Math.abs(rate)) / 100))
          : 0),
      base[j],
    ),
  );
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
    risk = kinRisk(kin);
  const defects: number[] = [];
  if (rnd(100) < risk) {
    const pool = defectGenes.slice();
    const i = pool.splice(rnd(pool.length), 1)[0];
    defects.push(i);
    if (risk >= 50 && rnd(2)) defects.push(pool[rnd(pool.length)]);
    defects.forEach((j) => (dna[j] = 2));
  }
  const x = creature(pair[rnd(2)].n, g, dna, role, 1 + Math.max(...pair.map((p) => p.gen)));
  x.family = [
    pair.map((p) => p.uid),
    ...[0, 1].map((j) => [...new Set(pair.flatMap((p) => p.family[j] || []))]),
  ];
  x.origin = { mask, raw, axis, rate, mutations, inherited, defects, kin };
  return x;
}
