const features = [
  'Огненная кровь',
  'Вечная мерзлота',
  'Чистая кровь',
  'Божественная сила',
  'Второе сердце',
  'Вампиризм',
  'Разрушитель',
  'Берсерк',
  'Регенерация',
  'Срыв чар',
  'Агрессия',
  'Амнезия',
  'Истощение',
  'Плохая память',
  'Нетерпеливость',
  'Невосприимчивость',
  'Паника',
  'Кровоточивость',
  'Судороги',
  'Саморазрушение',
  'Сломанный щит',
  'Зависимость',
  'Уязвимость',
  'Боязнь смерти',
  'Проклятая кровь',
  'Некроз',
  'Паралич',
  'Разрушение тела',
  'Обратная связь',
  'Смертельный отсчёт',
  'Хрустальное тело',
];
const effects = [
  'Иммунитет к огню и +15% урона Звонарю пепла',
  'Иммунитет ко льду, пробитие ледяной брони и +25% урона Пастырю льда',
  'Иммунитет к заражению, спорам и туману, +60% урона Змею скверны',
  'Божественный щит отражает Затмение, обходит Пелену и даёт +80% урона Пожирателю звёзд даже под Безмолвием. Проявляется у потомка с Огненной кровью и Вечной мерзлотой.',
  'Переживает смертельный удар один раз',
  'Лечит на 20% своего урона',
  'Пробивает панцирь',
  'Ниже 30% HP удваивает атаку',
  'В конце каждого хода восстанавливает 5% максимума HP, если бой продолжается.',
  'Раз за дуэль. Отменяет огонь, лёд, яд или чары противника, нанося 70% атаки.',
  'Блок и барьер недоступны. Стена щитов остаётся.',
  'Недоступны особый приём и Срыв чар.',
  'Пропускает каждый четвёртый ход дуэли.',
  'Перезарядка блока на ход дольше.',
  'На первом ходу доступен только обычный удар.',
  'Лечение не действует, даже при Проклятой крови.',
  'Ниже 30% HP нельзя атаковать, включая атакующие приёмы.',
  'После пробившей защиту атаки теряет ещё 2 HP.',
  'Пропускает каждый третий ход дуэли.',
  'Каждая своя атака стоит 2 HP, даже при нулевом уроне.',
  'После блока или барьера следующий полученный удар наносит двойной урон.',
  'За каждые два хода подряд без восстановления HP теряет 15% максимума.',
  'Первый пропущенный удар наносит двойной урон.',
  'Ниже 50% HP недоступны блок и особые приёмы.',
  'Лечение наносит урон, даже при полном здоровье.',
  'В конце каждого хода теряет 10% максимума HP.',
  'Пропускает каждый второй ход дуэли.',
  'Вдвое меньше максимальных HP. Потомству передаётся исходное значение.',
  'Теряет 50% урона, фактически нанесённого врагу.',
  'Погибает в конце пятого хода, даже при добивании врага. Второе сердце не спасает.',
  'Получает двойной урон от всех прямых атак.',
];
// Порядок локусов хранится в сохранении. По семь дефектов каждой степени.
enum Defect {
  Aggression = 10,
  Amnesia = 11,
  Exhaustion = 12,
  Memory = 13,
  Impatience = 14,
  Unhealable = 15,
  Panic = 16,
  Bleed = 17,
  Spasm = 18,
  SelfHarm = 19,
  BrokenShield = 20,
  Dependency = 21,
  Vulnerable = 22,
  Fear = 23,
  Cursed = 24,
  Necrosis = 25,
  Paralysis = 26,
  Fragile = 27,
  Feedback = 28,
  Deadline = 29,
  Glass = 30,
}
const severity = (g:number) => Math.floor((g-10)/7);
const defectLabels = ['Незначительный','Серьёзный','Критический'];
const defectColors = ['#e1c36d','#ee9758','#f26c77'];
const DIVINE = 3;
const flaw = (i: number) => i >= 10;
const dominant = (i: number) => !flaw(i) && i !== 4 && i !== 9;
const expressed = (p, i) => p.dna[i] >= (dominant(i) ? 1 : 2);
function active(p: Creature, i: number) {
  if (!expressed(p, i)) return false;
  if (flaw(i)) return true;
  // Лимит ограничивает проявление, но не передачу скрытых копий.
  if (p.selected?.length) return p.selected.includes(i);
  let n = 0;
  for (let k = 0; k < i; k++) if (!flaw(k) && expressed(p, k)) n++;
  return n < potential(p.gen);
}
const potential = (gen: number) => Math.min(5, 1 + gen);
const skill = (p: Creature) => p.skill ?? p.n % 3;
const emptyDNA = () => Array(features.length).fill(0);

// Бюджет наследуемых чисел. Временные усиления и эффекты ДНК в него не входят.
const statBudget = ([hp,attack]: number[]) => hp + 2 * attack;
const generationCap = (gen: number) => [26,30,33,36,38,39][Math.min(5,gen)];
const foundation = Array.from({length:6}, (_,i) => [20-2*i,3+i]);
function distributeStats(raw: number[], budget: number) {
  // Округляем только атаку. Остаток отдаём здоровью, сохраняя точный бюджет.
  const attack = Math.max(1, Math.min(Math.floor((budget-1)/2),
    Math.round(raw[1]*budget/statBudget(raw))));
  return [budget-2*attack,attack];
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
  if (active(p, Defect.Fragile)) p.v[0] = Math.ceil(p.g[0]/2);
}
const schemes = ['HP от А · атака от Б','HP от Б · атака от А'];
const maskFor = (rule: number) => rule === 0 ? [0,1] : [1,0];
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
  if (!validPair(pair) || pair.some((p) => !(p.breeds > 0)))
    return 'Нужны два бойца.';
  if (!db.round) return 'Селекция откроется после Ворот изгнанных.';
  if (db.essence < 1) return 'Закончилась эссенция крови.';
  if (ready().length + 1 - retiring(pair).length < 3)
    return 'После скрещивания нужно сохранить трёх бойцов.';
  return '';
}
function weighted(weights) {
  let roll = rnd(100);
  return weights.findIndex((v) => (roll -= v) < 0);
}
const defectGenes = features.map((_, j) => j).filter(flaw);
// Один бросок на весь геном. Мутация проявляется сразу, а в следующем
// поколении каждая копия снова наследуется по обычным правилам.
function mutateTrait(dna:number[], roll = rnd(100)): number[] {
  if (roll < 90) return [];
  const level = roll < 95 ? 0 : roll < 97 ? 1 : roll < 98 ? 2 : -1;
  const pool = (level < 0 ? ordinaryGenes : defectGenes.filter(g => severity(g) === level))
    .filter(g => dna[g] < (dominant(g) ? 1 : 2));
  if (!pool.length) return [];
  const g = pickOne(pool);
  dna[g] = dominant(g) ? 1 : 2;
  return [g];
}
function offspring(pair: Creature[], rule: number) {
  if (pair.length !== 2 || !compatible(pair[0], pair[1])) throw new Error('Нужны два разных бойца');
  const source = rnd(2),
    role = skill(pair[source]),
    mask = maskFor(rule);
  const raw = inheritedStats(pair, rule),
    gen = 1 + Math.max(...pair.map((p) => p.gen));
  const growth = 5 + rnd(6),
    axis = rnd(2),
    rate = [-15, -5, 0][weighted([10, 15, 75])];
  // Прирост применяется к общей сумме. Отдельная мутация может снизить один ген.
  const changed = raw.slice();
  if (rate) {
    const step = 1;
    changed[axis] = Math.max(
      step,
      raw[axis] - step * Math.max(1, Math.round((raw[axis] * -rate) / 100 / step)),
    );
  }
  const beforeCap = Math.round((statBudget(changed) * (100 + growth)) / 100);
  const g = distributeStats(changed, Math.min(generationCap(gen), beforeCap));
  // Две копии в каждом локусе. Каждая родительская гамета передаёт одну.
  const inherited = features.map((_, i) => pair.map((x) => +(rnd(2) < x.dna[i])));
  const dna = inherited.map(bits => sum(bits));
  const mutations = mutateTrait(dna);
  // Сочетание стихий открывает наследуемую силу. Случайно она не выпадает.
  const awakened = !!(dna[0] && dna[1] && !dna[DIVINE]);
  if (awakened) dna[DIVINE] = 1;
  const kin = relation(pair[0], pair[1]),
    risk = kin.risk;
  const defects: number[] = [];
  if (rnd(100) < risk) {
    // Сначала проявляем скрытые семейные дефекты, затем возможны новые.
    const pool = defectGenes.filter(g => dna[g] < 2);
    const count = risk >= 50 && rnd(2) ? 2 : 1;
    while (pool.length && defects.length < count) {
      const carriers = pool.filter(g => dna[g] === 1);
      const family = pool.filter(g => pair.some(p => p.dna[g]));
      const g = pickOne(carriers.length ? carriers : family.length ? family : pool);
      pool.splice(pool.indexOf(g),1);
      defects.push(g);
      dna[g] = 2;
    }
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
    awakened,
    mutations,
    inherited,
    defects,
    kin,
  };
  return x;
}
