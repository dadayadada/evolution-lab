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
const ready = (): Creature[] => db.list;
const room = (): Fight => session.s;

function freshDB() {
  db = {
    statsVersion: 3,
    combatVersion: 4,
    serial: 1,
    essence: 5,
    list: [],
    squad: [],
    round: 0,
    resolve: 3,
    history: [],
    journal: [],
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
  db.list = startingFive();
}
function selectMember(uid: number) {
  const p = findPet(uid);
  if (!p || db.ended) return;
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
