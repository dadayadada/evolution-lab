function save() {
  if (practice) return;
  try {
    db.chapter = chapter;
    localStorage.setItem(saveKey, JSON.stringify(db));
  } catch {
    note('Не удалось сохранить прогресс. Проверь доступ к хранилищу.');
  }
}
function restore() {
  freshDB();
  try {
    const latest = JSON.parse(localStorage.getItem(saveKey));
    if (latest) db = latest;
    else {
      const old = JSON.parse(localStorage.getItem('lastBellSchool1'));
      if (old?.list?.length || old?.brood) {
        for (const k of [
          'list',
          'reserve',
          'brood',
          'serial',
          'ash',
          'chapter',
          'open',
          'records',
          'marks',
          'seals',
          'attempts',
          'lessons',
        ])
          if (old[k] != null) db[k] = old[k];
        const transfer = (p) => {
          const dna = emptyDNA();
          p.dna.forEach((v, j) => (dna[[0, 1, 2, 3, 4, 5, 6, 7, 8, 25][j]] = v));
          return { ...p, dna, skill: p.n % 3, known: {}, tested: false };
        };
        db.classStats = false;
        db.list = db.list.map(transfer);
        db.reserve = db.reserve.map(transfer);
        if (db.brood) {
          db.brood.children = db.brood.children.map(transfer);
          db.brood.pair = db.brood.pair.map(transfer);
          db.brood.forecast = null;
        }
        db.squad = [...new Set([old.hero, ...db.list.map((p) => p.uid)])]
          .filter((i) => db.list.some((x) => x.uid === i))
          .slice(0, 3);
        db.intro = false;
        // Новые союзники помогают начать отряд при переходе с одиночной кампании.
        if (!db.brood)
          while (db.squad.length < 3) {
            const p = recruit(db.squad.length);
            db.list.push(p);
            db.squad.push(p.uid);
          }
        note('Коллекция перенесена. Предыдущая кампания сохранена отдельно.');
      }
    }
  } catch {
    note('Не удалось прочитать сохранение');
  }
  if (!db.classStats) {
    // Текущий бой и записи прошлых боёв продолжают использовать исходный снимок.
    const all = [...db.list, ...db.reserve, ...(db.brood?.children || []), ...(db.trip?.loot || [])];
    for (const p of all) {
      const base = profile(skill(p), rank(p.n));
      p.g = p.g.map((v, j) => limitGene(v, base[j]));
      applyStats(p);
      p.known = {};
    }
    db.forecasts = {};
    db.classStats = true;
  }
  if (!db.tierRules) {
    // Не меняем классы уже заработанных бойцов и не переписываем начатые бои.
    if (db.intro && db.list.length === 1) {
      db.list.push(recruit(1), recruit(2));
      db.squad = db.list.map((p) => p.uid);
    }
    for (const p of [...db.list, ...db.reserve, ...(db.brood?.children || []), ...(db.trip?.loot || [])])
      p.known = {};
    db.forecasts = {};
    db.tierRules = true;
  }
  if (!db.duskRules) {
    const all = [
      ...db.list,
      ...db.reserve,
      ...(db.brood?.children || []),
      ...(db.brood?.pair || []),
      ...(db.trip?.loot || []),
      ...(db.trip?.team || []),
    ];
    for (const p of all) {
      while (p.dna.length < features.length) p.dna.push(0);
      p.known = {};
    }
    db.forecasts = {};
    db.duskRules = true;
  }
  chapter = db.chapter;
  if (db.trip) {
    session = db.trip;
    if (session.enemy && session.s?.foe && session.node === session.fightNode) {
      model = rulesFor(session.team, session.enemy);
      const first = model.moves(room())[0];
      unit = first !== -1 && room().hp[session.selected] ? session.selected : model.actor(room(), first);
      view = 'road';
    } else view = 'map';
  } else if (db.brood) view = 'coven';
}
