let db: any,
  chapter = 0,
  view = 'home',
  session: any = null,
  model: ReturnType<typeof rulesFor>,
  unit = 0,
  busy = false,
  parents: number[] = [],
  scheme = 0,
  stage = 0,
  filterRole = -1,
  replaceSlot = -1;
const findPet = (uid: number): Creature => db.list.find((p) => p.uid === uid);
const party = (): Creature[] => db.squad.map(findPet).filter(Boolean);
const ready = (): Creature[] => db.list.filter((p) => !p.wounded);
const room = (): Fight => session.s;
const limit = 24;
function freshDB() {
  db = {
    statsVersion: 2,
    serial: 1,
    essence: 5,
    list: [],
    squad: [],
    round: 0,
    resolve: 3,
    history: [],
    journal: [],
    pending: [],
    trip: null,
    ended: '',
    intro: true,
    report: false,
  };
  chapter = 0;
  session = null;
  view = 'home';
  parents = [];
  scheme = stage = 0;
  filterRole = replaceSlot = -1;
  // Три линии с четырьмя основателями. Каждый старт даёт разные пары
  // для защиты, восстановления и усиления атак.
  const pools = [
    [9, 43, 41, 46],
    [0, 3, 14, 12],
    [48, 40, 45, 1],
  ];
  for (const [i, role] of [2, 0, 1].entries()) {
    const pool = pools[i].slice();
    for (let j = 0; j < 4; j++) {
      const p = founder(role, pool.splice(rnd(pool.length), 1)[0], j === 0);
      if (!j) db.squad.push(p.uid);
      db.list.push(p);
    }
  }
}
function selectMember(uid: number) {
  const p = findPet(uid);
  if (!p || p.wounded || db.ended) return;
  const at = db.squad.indexOf(uid);
  if (at >= 0) db.squad.splice(at, 1);
  else if (db.squad.length < 3) db.squad.push(uid);
  else if (replaceSlot >= 0) db.squad[replaceSlot] = uid;
  else
    return popup(
      `<h2>Кого заменит ${identity(p)}?</h2><div class="squadRow">${party()
        .map((a, i) =>
          btn(
            'replace:' + uid + ':' + i,
            pet(a.n) + '<div>' + identity(a) + '<br>' + classLabel(a) + stats(a) + '</div>',
          ),
        )
        .join('')}</div>`,
    );
  replaceSlot = -1;
  render();
}
