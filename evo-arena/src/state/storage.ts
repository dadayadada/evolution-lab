let offspringId = null,
  reserve = null;
let book: Record<number, Creature> = {},
  tier = 0,
  pending = null,
  recent = null,
  round = 0,
  saveOk = true,
  step = 0,
  serial = 0,
  migrated = '';
const saveKey = 'evoArenaCoven3',
  count = () => Object.keys(book).length;
const ids = (t) =>
  Object.keys(book)
    .map(Number)
    .filter((i) => rank(book[i].n) === t);
const tag = (i) => names[book[i].n];
const same = (n) => ids(rank(n)).filter((i) => book[i].n === n);
function storePet(p) {
  book[serial] = p;
  return serial++;
}
function save() {
  if (practice) return;
  try {
    localStorage.setItem(
      saveKey,
      JSON.stringify({
        combatStats: true,
        brood,
        book: Object.entries(book).map(([i, p]) => [+i, p.n, p.g, p.origin, p.chest, p.power]),
        serial,
        hero,
        chapter,
        cleared,
        records,
        loot,
        echoes,
        tier,
        round,
        recent,
        reserve,
        firstPower,
        journal,
        seals,
        marks,
        backlog,
      }),
    );
  } catch {
    saveOk = false;
  }
}
function restore() {
  try {
    let current = localStorage.getItem(saveKey),
      data = JSON.parse(current || localStorage.getItem('evoArenaNight1'));
    if (!data?.book?.length) return;
    // Автосохранение старой, ещё не начатой игры не должно выдавать лишних героев.
    if (
      !data.round &&
      !data.cleared &&
      !data.loot &&
      !data.echoes &&
      !data.hero &&
      data.book.length === (current ? 3 : 5) &&
      data.book.every(
        (row, i) => row[current ? 1 : 0] === i && !row[current ? 3 : 2] && !row[current ? 4 : 3],
      )
    )
      return;
    book = {};
    serial = 0;
    records = [0, 0, 0, 0].map((x, i) => data.records?.[i] || 0);
    echoes = data.echoes || 0;
    cleared = data.cleared || 0;
    chapter = data.chapter || 0;
    round = data.round || 0;
    if (current) {
      brood = data.brood || null;
      seals = data.seals || [0, 0];
      marks = data.marks || marks;
      backlog = data.backlog || [];
      journal = Array.isArray(data.journal) ? data.journal.slice(0, 12) : [];
      reserve = data.reserve || null;
      firstPower = data.firstPower ?? true;
      for (let [i, n, g, o, c, power] of data.book) {
        if (rank(n) < 0 || ids(rank(n)).length >= 10) continue;
        book[i] = creature(n, g, o, power);
        book[i].chest = c;
      }
      serial = Math.max(data.serial || 0, 1 + Math.max(...Object.keys(book).map(Number)));
      if (!data.combatStats) {
        migrated = 'Коллекция перенесена. Характеристики пересчитаны по новой шкале тиров.';
        journal = journal.map((x) => ({ ...x, g: startingStats(x.g, x.n) }));
      }
      hero = book[data.hero] ? data.hero : +Object.keys(book)[0];
      tier = data.tier;
      recent = book[data.recent] ? data.recent : null;
      loot = data.loot || null;
    } else {
      // Старая коллекция остаётся под прежним ключом. В новую сначала попадают
      // выбранный спутник и сохранённые виды, затем наиболее высокие старые тиры.
      const convert = (n) => (rank(n) >= 0 ? n : species(Math.floor(n / 15))[(n % 5) % 3]);
      const priority = (n) => (n === data.hero ? 1000 : 0) + (rank(n) >= 0 ? 100 : 0) + n;
      let excess = 0;
      for (let [n, g, o, c] of data.book.sort((a, b) => priority(b[0]) - priority(a[0]))) {
        let target = convert(n);
        if (ids(rank(target)).length === 10) {
          excess++;
          continue;
        }
        if (o) {
          o.src = o.src.map(convert);
          o.parents = o.parents.map(convert);
        }
        let i = storePet(creature(target, g, o));
        book[i].chest = c;
        if (n === data.hero) hero = i;
      }
      echoes += excess;
      tier = rank(book[hero].n);
      migrated =
        'Коллекция перенесена. Прежние гены распределены между девятью видами.' +
        (excess ? ' За лишние экземпляры получено пепла: ' + excess + '.' : '');
      loot = data.loot ? drawPrize(data.loot.q) : null;
    }
  } catch {
    saveOk = false;
  }
}
function restart(first = false) {
  brood = null;
  journal = [];
  resetQuest();
  book = {};
  serial = 0;
  offspringId = null;
  reserve = null;
  tier = 0;
  recent = null;
  round = 0;
  pending = null;
  migrated = '';
  storePet(creature(0, [120, 28, 12, 6]));
  parents = [];
  mode = 'half';
  phase = 'home';
  resetPlan();
  if (first) restore();
  save();
  render();
  if (brood) return selectChild();
  if (reserve) {
    pending = creature(reserve.n, reserve.g, reserve.origin);
    fullTier();
  }
}
