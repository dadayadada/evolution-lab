function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(db));
  } catch {
    note('Не удалось сохранить кампанию. Проверь доступ к хранилищу.');
  }
}
function restore() {
  freshDB();
  try {
    const snapshot = JSON.parse(localStorage.getItem(saveKey));
    if (snapshot?.list?.length) db = snapshot;
  } catch {
    note('Не удалось прочитать сохранение.');
  }
  // У прежних живых бойцов не могло быть потомства без выбытия.
  db.essence ??= [5, 9, 14, 20, 20][Math.floor(db.round / 3)];
  for (const p of db.list) {
    p.breeds ??= 2;
    while (p.dna.length < features.length) p.dna.push(0);
  }
  if (db.statsVersion !== 2) {
    // Приводим только живую коллекцию к новому бюджету. Архив и идущий бой неизменны.
    for (const p of db.list) {
      p.g =
        p.gen === 0
          ? foundation
              .reduce((a, b) => {
                const error = (v) =>
                  sum(v.map((n, i) => ((n - p.g[i]) * [1 / 3, 1, 1, 2][i]) ** 2));
                return error(a) <= error(b) ? a : b;
              })
              .slice()
          : distributeStats(p.g, Math.min(generationCap(p.gen), Math.round(statBudget(p.g))));
      applyStats(p);
    }
    db.statsVersion = 2;
  }
  chapter = Math.min(3, Math.floor(db.round / 3));
  if (db.trip) {
    session = db.trip;
    view = 'road';
    paused = true;
    if (session.policy) model = rulesFor(session.team, session.enemy);
  } else if (db.report && db.history.length) {
    session = db.history[0];
    view = 'report';
  } else if (db.pending.length) view = 'overflow';
}
