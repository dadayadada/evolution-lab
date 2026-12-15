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
  'Целитель',
  'Очищение',
  'Жертвенность',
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
];
const effects = [
  'Иммунитет к огню',
  'Иммунитет к заморозке',
  'Иммунитет к заражению',
  'После удара яд наносит ещё 8 два хода',
  '+12% здоровья',
  '+1 сила отряду в начале боя',
  'Блок защищает от стихий',
  '−10% HP, +20% физического урона',
  'Первый ход боя не даёт силы',
  'Первый физический удар слабее на 70%',
  'Переживает смертельный удар один раз',
  'Лечит на 20% своего урона',
  'Пробивает панцирь',
  'Ниже 30% HP удваивает атаку',
  'Цель ниже 35% HP получает ×1,5',
  'Иммунитет к отражению',
  'Может ходить дважды подряд',
  'Блок отдыхает на ход меньше',
  'Игнорирует цепи',
  'При блоке лечит союзников на 16',
  'При смене очищает себя от ожога и яда',
  'При гибели лечит отряд на 26',
  'Двойной урон огня',
  'Усталость два хода',
  'Не может лечиться',
  '+30% урона от яда и ожога',
  'Ниже 30% HP не действует',
  'Буря наносит половину урона',
  'Пробитие наносит половину урона',
  '+35% урона на первом ходу отряда',
  'При здоровье ниже половины урон падает на 40%',
  'Двойной урон льда и три хода заморозки',
  'Безмолвие длится четыре хода',
];
const flaw = (i) => i === 7 || i === 8 || (i >= 22 && i <= 26) || i >= 30;
const dominant = (i) => !flaw(i) && ![4, 10, 16, 19, 21].includes(i);
const expressed = (p, i) => p.dna[i] >= (dominant(i) ? 1 : 2);
function active(p: Creature, i: number) {
  if (!expressed(p, i)) return false;
  if (flaw(i)) return true;
  // Одновременно проявляются только первые три положительных признака.
  let n = 0;
  for (let k = 0; k < i; k++) if (!flaw(k) && expressed(p, k)) n++;
  return n < 3;
}
const skill = (p: Creature) => p.skill ?? p.n % 3;
const emptyDNA = () => Array(features.length).fill(0);

// В порядке справочника классов. HP, атака, скорость, броня.
const classProfiles = [
  [92, 46, 16, 4], // Штурмовик
  [86, 20, 22, 4], // Целитель
  [156, 23, 10, 14], // Защитник
  [94, 22, 20, 5], // Некромант
  [106, 40, 13, 5], // Берсерк
  [98, 31, 18, 5], // Алхимик
  [82, 21, 24, 3], // Хрономант
  [116, 30, 15, 9], // Инквизитор
];
function profile(role: number, t: number) {
  return classProfiles[role].map((v) => Math.round(v * [1, 1.2, 1.44][t]));
}
function limitGene(value: number, base: number) {
  return Math.max(Math.round(base * 0.8), Math.min(Math.round(base * 1.3), Math.round(value)));
}
function compatible(a: Creature, b: Creature) {
  return !!a && !!b && a.uid !== b.uid && skill(a) === skill(b);
}
function validPair(pair: Creature[]) {
  return pair.length === 2 && compatible(pair[0], pair[1]) && pair.every((p) => db.list.includes(p));
}
function partners(p: Creature): Creature[] {
  return db.list.filter((b) => compatible(p, b));
}
function applyStats(p: Creature) {
  p.v = p.g.slice();
  p.v[0] = Math.ceil(p.g[0] * (active(p, 4) ? 1.12 : 1) * (active(p, 7) ? 0.9 : 1));
}
const schemes = ['По половине', 'Через один ген', 'Крайние гены'];
const maskFor = (i) =>
  [
    [0, 0, 1, 1],
    [0, 1, 0, 1],
    [0, 1, 1, 0],
  ][i % 3].map((k) => (i >= 3 ? 1 - k : k));
function creature(n, g, dna, uid = db.serial++, role = rollRole(rank(n))): Creature {
  if (!roleWeights[rank(n)]?.[role]) throw new Error('Класс недоступен на этом тире');
  const p: Creature = {
    n,
    g,
    dna,
    uid,
    skill: role,
    v: g.slice(),

    family: [],
    gen: 0,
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
function odds(pair, use) {
  const [a, b] = pair.map((x) => rank(x.n)).sort();
  if (use && a === b && db.seals[a] > 0 && a >= minimumTier(skill(pair[0])))
    return a === 0 ? [0, 100, 0] : [0, 0, 100];
  const weights = {
    '00': [64, 35, 1],
    '01': [60, 35, 5],
    '02': [55, 30, 15],
    '11': [0, 60, 40],
    '12': [0, 65, 35],
    '22': [0, 0, 100],
  }['' + a + b];
  // У ветеранов старого сохранения класс мог появиться раньше своего тира.
  const floor = minimumTier(skill(pair[0]));
  for (let t = 0; t < floor; t++) {
    weights[floor] += weights[t];
    weights[t] = 0;
  }
  return weights;
}
function weighted(weights) {
  let roll = rnd(100);
  return weights.findIndex((v) => (roll -= v) < 0);
}
const defectGenes = features.map((_, j) => j).filter(flaw);
function kinRisk(kin: number) {
  return kin >= 0.5 ? 75 : kin > 0.25 ? 50 : kin >= 0.1 ? 20 : 0;
}
function offspring(pair: Creature[], rule: number, t: number, n: number, sim = false) {
  if (pair.length !== 2 || !compatible(pair[0], pair[1]))
    throw new Error('Нужны два разных бойца одного класса');
  if (rank(n) !== t) throw new Error('Вид не соответствует тиру');
  const role = skill(pair[0]),
    base = profile(role, t),
    mask = maskFor(rule);
  // При смене тира наследуется отклонение от нормы класса.
  const raw = mask.map((k, j) =>
    Math.round((pair[k].g[j] * base[j]) / profile(role, rank(pair[k].n))[j]),
  );
  const axis = rnd(4),
    rate = [-15, -5, 0, 10, 20, 30][weighted([10, 15, 25, 25, 20, 5])];
  const g = raw.map((v, j) =>
    limitGene(
      v +
        (axis === j && rate ? Math.sign(rate) * Math.max(1, Math.round((v * Math.abs(rate)) / 100)) : 0),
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
  const x = creature(n, g, dna, sim ? 0 : undefined, role);
  x.family = [
    pair.map((y) => y.uid),
    ...[0, 1].map((j) => [...new Set(pair.flatMap((y) => y.family[j] || []))]),
  ];
  x.gen = Math.max(...pair.map((y) => y.gen)) + 1;
  x.origin = { mask, raw, axis, rate, mutations, inherited, defects, kin };
  return x;
}
