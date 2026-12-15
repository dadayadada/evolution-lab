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
