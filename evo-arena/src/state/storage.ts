function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(db));
  } catch {
    note('Не удалось сохранить кампанию. Проверь доступ к хранилищу.');
  }
}
function restore() {
  db = null;
  try {
    const snapshot = JSON.parse(localStorage.getItem(saveKey));
    if (snapshot?.list?.length) db = snapshot;
  } catch {
    note('Не удалось прочитать сохранение.');
  }
  if (!db) freshDB();
  if (db.combatVersion !== 4) {
    // Старые планы содержат удалённые приказы. Возвращаем незавершённый
    // поход к подготовке, не меняя его состав, ресурсы и журнал.
    for (const p of db.list) delete p.wounded;
    if (db.trip) {
      db.squad = db.trip.roster.map(p=>p.uid);
      db.trip = null;
      db.report = false;
      view = 'prepare';
    }
    for (const entry of db.history) {
      entry.checks = 0;
      entry.legacy = true;
    }
    if (db.round===0 && !db.ended) db.resolve=3;
    // Перенос старых 19 локусов в ближайшие по смыслу новые.
    // Базовые характеристики и число копий не изменяются.
    const ids = [0,1,2,3,4,5,6,7,8,9,22,14,30,12,15,17,16,19,18,11,10,23,26,21,20,28,25,13,27];
    function migrate(obj:any) {
      if (!obj || typeof obj !== 'object') return;
      if (Array.isArray(obj.dna) && obj.dna.length === ids.length) {
        const remap = (values:any[],init:()=>any) => {
          const result = features.map(init);
          ids.forEach((g,j)=>result[g]=values[j]);
          return result;
        };
        obj.dna = remap(obj.dna,()=>0);
        if (obj.origin) {
          const o = obj.origin;
          o.inherited = remap(o.inherited,()=>[0,0]);
          for (const k of ['defects','mutations']) o[k] = o[k].map(g=>ids[g]);
        }
        applyStats(obj);
        return;
      }
      Object.values(obj).forEach(migrate);
    }
    migrate(db);
    if (db.combatVersion !== 3) for (const r of db.journal) r.lost = r.lost.map(g=>ids[g]);
    db.combatVersion=4;
  }
  delete db.pending;
  chapter = Math.min(3, Math.floor(db.round / 3));
  if (db.trip) {
    session = db.trip;
    view = 'road';
    paused = true;
    if (session.policy) model = rulesFor(session.team, session.enemy);
  } else if (db.report && db.history.length) {
    session = db.history[0];
    view = 'report';
  }
}
