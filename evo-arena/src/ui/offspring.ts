function breed() {
  const pair = parents.map(findPet);
  if (stage !== 2 || !validPair(pair) || db.brood || busy) return;
  const label = pair.map((p) => names[p.n] + ' №' + p.uid).join(' и ');
  if (
    !confirm(
      label +
        ' навсегда исчезнут из коллекции и отряда. Ты получишь одного потомка. Отменить скрещивание нельзя. Продолжить?',
    )
  )
    return;
  const before = bloodline(skill(pair[0]));
  const t = weighted(odds(pair, seal));
  const child = offspring(pair, scheme, t, kinds[t][rnd(kinds[t].length)]);
  const forecast = db.forecasts[forecastKey()];
  const slot = db.squad.findIndex((uid) => parents.includes(uid));
  if (seal) db.seals[rank(pair[0].n)]--;
  db.list = db.list.filter((p) => !parents.includes(p.uid));
  db.squad = db.squad.filter((uid) => !parents.includes(uid));
  storePet(child);
  const reserved = db.reserve.includes(child);
  if (slot >= 0 && !reserved) db.squad.splice(slot, 0, child.uid);
  const b = {
    before,
    after: bloodline(skill(child)),
    goal,
    forecast,
    pair: copy(pair),
    children: [copy(child)],
    keep: [child.uid],
    q: chapter,
    t,
    scores: [...pair, child].map((p) => fitness(p)),
  };
  db.journal.unshift(b);
  db.journal.length = Math.min(24, db.journal.length);
  parents = [];
  seal = false;
  stage = 0;
  tier = t;
  muster();
  render();
  popup(`${steps(4)}<h2>${names[child.n]} · ${gift(child.n)}</h2>
  <div class="spoils">${pet(child.n)}<div>${classLabel(child, true)}${stats(child)}${traitsOf(child)}</div></div>
  <p>${reserved ? 'Тир заполнен. Потомок в резерве.' : slot >= 0 ? 'Потомок занял место в отряде.' : 'Потомок добавлен в коллекцию.'} Родители остались только в родословной.</p>
  ${candidateGenes(child, goal)}${selectionReport(b)}${btn('journal', 'Разбор наследования', 'gold')}${btn('inspect:' + child.uid, 'Гены и родословная')}`);
}
function candidateGenes(p, target = db.brood.goal) {
  const j = target - 1;
  const copies = features
    .map((_, i) => (p.dna[i] && !active(p, i) ? badge(i, true) : ''))
    .filter(Boolean);
  return `<div class="genesNote">${j >= 0 ? '<b>' + features[j] + ' · копий ' + p.dna[j] + '/2</b>' : ''}<div>${copies.length ? 'Скрытые · ' + copies.join(' ') : 'Нет скрытых копий'}</div></div>`;
}
function selectionReport(b) {
  if (!b.before || !b.after) return '';
  const lost = features.filter((_, i) => !flaw(i) && b.before.carriers[i] && !b.after.carriers[i]);
  const chosen = b.children.find((p) => b.keep.includes(p.uid));
  const negatives = defectGenes.filter((i) => active(chosen, i));
  return `<div class="lineReport"><b>Поколение ${chosen.gen} · ${names[chosen.n]} №${chosen.uid}</b> · в роду ${b.before.count} → ${b.after.count}
 ${lost.length ? '<p class="bad">Утрачен последний носитель в классе · ' + lost.join(', ') + '. Вернуть признак можно с новым бойцом или мутацией.</p>' : ''}
 ${negatives.map((j) => '<p class="bad">' + features[j] + ' · ' + effects[j] + (chosen.origin.defects.includes(j) ? ' · родство' : chosen.origin.mutations.includes(j) ? ' · мутация' : ' · наследование') + '</p>').join('')}
 ${b.after.count < 2 ? '<p>Линия остановилась. Найди ещё одного бойца этого класса.</p>' : ''}</div>`;
}
// Только для незавершённого отбора в сохранениях предыдущей версии.
function offspringView() {
  const { pair, children, keep, t } = db.brood;

  return `${steps(4)}<div class="line"><h1>Завершение старого отбора · ${ranks[t]}</h1><b>${realms[chapter]}</b></div>
 <section><h3>${pair.map((x) => names[x.n]).join(' × ')}</h3>
 <p>Цель · ${db.brood.goal && flaw(db.brood.goal - 1) ? 'избежать ' : ''}${features[db.brood.goal - 1] || 'Лучший исход похода'}. Выбери одного. Буква под геном — родитель, число — изменение. ${inTier(t).length >= 10 ? 'Тир заполнен — потомок уйдёт в резерв.' : 'Остальные исчезнут.'}</p>
 <div class="cards">${children.map((p) => card(p, btn('keep:' + p.uid, keep.includes(p.uid) ? '✓ Оставить' : 'Выбрать', keep.includes(p.uid) ? 'on' : ''))).join('')}</div>
 ${btn('accept', keep.length ? 'Забрать · ' + names[findPet(keep[0]).n] : 'Выбери потомка', 'gold', !keep.length)}</section>`;
}
function accept() {
  const b = db.brood;
  if (b?.keep.length !== 1) return;
  const chosen = b.children.filter((x) => b.keep.includes(x.uid));
  if (chosen.length !== 1) return;
  storePet(chosen[0]);
  b.after = bloodline(skill(chosen[0]));
  muster();
  db.journal.unshift({ ...b, scores: [...b.pair, ...b.children].map((x) => fitness(x, b.q)) });
  db.journal.length = Math.min(24, db.journal.length);
  db.brood = null;
  stage = 0;
  tier = b.t;
  view = 'coven';
  render();
  journal();
}
function journal() {
  popup(
    '<h2>Журнал селекции</h2><p>Одиночная проба против ослабленной копии босса. А и Б — источники генов.</p>' +
      (db.journal
        .map(
          (
            b,
            k,
          ) => `<details ${!k ? 'open' : ''}><summary>${realms[b.q]} · ${b.pair.map((x) => names[x.n]).join(' × ')} · родство ${Math.round(100 * b.children[0].origin.kin)}%</summary>
 ${selectionReport(b)}${b.goal ? msg('Цель · ' + (flaw(b.goal - 1) ? 'избежать ' : '') + features[b.goal - 1] + '. ' + (b.children.some((x) => b.keep.includes(x.uid) && x.dna[b.goal - 1]) ? 'Копия сохранена у потомка.' : 'У потомка копии нет.')) : ''}${b.forecast ? msg(b.forecast) : ''}${table(
   ['Роль', 'Существо', 'Лучший исход', 'Изменения'],
   [...b.pair, ...b.children].map((p, i) => {
     const o = p.origin;
     return [
       i < 2
         ? 'Родитель'
         : b.children.length === 1
           ? 'Потомок'
           : b.keep.includes(p.uid)
             ? 'Оставлен'
             : 'Отпущен',
       names[p.n] + ' · ' + p.uid,
       result(b.scores[i]),
       i < 2
         ? p.g.join(' / ')
         : `${o.mask.map((x) => (x ? 'Б' : 'А')).join('')} · ${o.raw.join('/')} → ${p.g.join('/')} · ${traits[o.axis]} ${o.rate}% · мутации ${o.mutations.map((j) => features[j]).join(', ') || '—'} · родство добавило ${o.defects.map((j) => features[j]).join(', ') || '—'}`,
     ];
   }),
 )}<p>${Math.max(...b.children.filter((p) => b.keep.includes(p.uid)).map((p) => b.scores[b.children.indexOf(p) + 2])) > Math.max(...b.scores.slice(0, 2)) ? 'Лучший родитель превзойдён.' : 'Родительский максимум не превышен.'}</p></details>`,
        )
        .join('') || 'Скрещиваний ещё не было.'),
  );
}
