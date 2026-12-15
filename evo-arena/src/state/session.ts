let db: any,
  chapter = 0,
  view = 'home',
  practice = false,
  session: any = null,
  model: ReturnType<typeof rulesFor>,
  tier = 0,
  parents: number[] = [],
  scheme = 0,
  seal = false,
  goal = 0,
  busy = false;
function player(): Creature {
  return db.list.find((x) => x.uid === db.hero) || db.list[0];
}
function findPet(i: number): Creature {
  return [...db.list, ...(db.brood?.children || []), ...db.reserve].find((x) => x.uid === i);
}
const inTier = (t) => db.list.filter((x) => rank(x.n) === t);
function freshDB() {
  db = {
    serial: 1,
    classStats: true,
    duskRules: true,
    tierRules: true,
    list: [],
    hero: 1,
    open: 0,
    chapter: 0,
    ash: 0,
    seals: [0, 0],
    reserve: [],
    marks: ['', '', '', ''],
    records: [0, 0, 0, 0],
    lessons: {},
    attempts: [],
    history: [],
    journal: [],
    squad: [],
    intro: true,
    trip: null,
    brood: null,
    forecasts: {},
    line: {},
  };
  db.list = kinds[0].map(recruit);
  db.squad = db.list.map((p) => p.uid);
}

function recruit(n: number) {
  const dna = emptyDNA();
  dna[[9, 0, 19][n]] = 2;
  const role = [2, 0, 1][n];
  return creature(n, profile(role, 0), dna, undefined, role);
}
function muster() {
  if (!db.list.length && !db.brood) db.list.push(recruit(0));
  db.squad = db.squad.filter((i) => db.list.some((x) => x.uid === i));
  if (!db.squad.length && db.list.length) db.squad.push(db.list[0].uid);
  db.hero = db.squad[0];
}
function party(): Creature[] {
  return db.squad.map(findPet);
}
function oath() {
  if (!db.intro) return;
  db.intro = false;

  db.squad = db.list.slice(0, 3).map((p) => p.uid);
  render();
}
let unit = 0,
  planning = -1,
  draft = 0,
  site = 0,
  stage = 0;
function room(): Fight {
  return session.s;
}
