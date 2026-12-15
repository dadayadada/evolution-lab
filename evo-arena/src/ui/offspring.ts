function breed() {
  const pair = parents.map(findPet);
  if (
    view !== 'coven' ||
    stage !== 2 ||
    !validPair(pair) ||
    ready().length <= 3 ||
    pair.some((p) => p.wounded)
  )
    return;
  if (
    !confirm(pair.map(identity).join(' и ') + ' навсегда покинут ковен. Получить одного потомка?')
  )
    return;
  const child = offspring(pair, scheme),
    lost = lastCopies(pair).filter((j) => !child.dna[j]);
  const slot = db.squad.findIndex((x) => parents.includes(x));
  db.squad = db.squad.filter((x) => !parents.includes(x));
  if (slot >= 0) db.squad.splice(slot, 0, child.uid);
  db.list = db.list.filter((x) => !parents.includes(x.uid));
  db.list.push(child);
  const record = { pair: copy(pair), child: copy(child), lost, round: db.round };
  db.journal.unshift(record);
  stage = scheme = 0;
  parents = [];
  filterRole = -1;
  render();
  window.scrollTo(0, 0);
  popup(`<div class="birth">${pet(child.n)}<h2>${identity(child)} · ${generationLabel(child.gen)}</h2>${classLabel(child, true)}${stats(child)}</div>
 ${abilityRows(child)}${birthDetails(record)}${btn('prepare', 'К дуэли →', 'gold')}${btn('journal', 'Журнал отбора')}`);
}
function birthDetails(r) {
  const { pair, child: p, lost } = r,
    o = p.origin;
  return `<p>А · ${identity(pair[0])}　 Б · ${identity(pair[1])}　 Родство · ${Math.round(100 * o.kin)}%</p>
 <p>Скрытые признаки · ${hiddenList(p)}</p>
 ${lost.length ? msg('Утрачены последние копии в классе · ' + lost.map((j) => features[j]).join(', ')) : ''}
 ${table(
   ['Ген', 'Источник', 'До мутации', 'Итог'],
   traits.map((n, j) => [n, o.mask[j] ? 'Б' : 'А', o.raw[j], p.g[j]]),
 )}
 ${table(
   ['Признак', 'Получено от А + Б', 'Изменение', 'Копии'],
   features.flatMap((f, j) =>
     p.dna[j] || pair.some((a) => a.dna[j])
       ? [
           [
             f,
             o.inherited[j].join(' + '),
             o.defects.includes(j)
               ? 'Родство'
               : o.mutations.includes(j)
                 ? 'Мутация'
                 : 'Наследование',
             p.dna[j],
           ],
         ]
       : [],
   ),
 )}`;
}
function journal() {
  return `<div class="line"><h1>Журнал отбора</h1>${btn('history', 'Бои')}</div>
 ${db.journal.map((r, i) => `<details class="rules" ${!i ? 'open' : ''}><summary>Бой ${r.round + 1} · ${r.pair.map(identity).join(' × ')} → ${identity(r.child)} · ${generationLabel(r.child.gen)}</summary>${stats(r.child)}${traitsOf(r.child)}${birthDetails(r)}</details>`).join('') || msg('После первого скрещивания здесь появятся источники генов, мутации и потери линий.')}`;
}
