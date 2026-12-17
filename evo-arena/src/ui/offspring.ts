function breed() {
  const pair = parents.map(findPet);
  if (view !== 'coven' || stage !== 2 || db.ended || pairProblem(pair)) return;
  const leaving = retiring(pair),
    notice = leaving.length
      ? 'Ковен навсегда покинут · ' + leaving.map(identity).join(', ')
      : 'Оба родителя останутся в ковене.';
  if (
    !confirm(
      `${pair.map(identity).join(' × ')}\n${notice}\nПотратить 1 эссенцию крови и получить одного потомка?`,
    )
  )
    return;
  const child = offspring(pair, scheme),
    lost = lastCopies(pair).filter((j) => !child.dna[j]);
  const record = {
    pair: copy(pair),
    child: copy(child),
    lost,
    round: db.round,
    leaving: leaving.map(identity),
    essence: db.essence - 1,
  };
  const removed = new Set(leaving.map((p) => p.uid));
  const slot = db.squad.findIndex((uid) => removed.has(uid));
  db.squad = db.squad.filter((uid) => !removed.has(uid));
  if (slot >= 0) db.squad.splice(slot, 0, child.uid);
  db.essence--;
  pair.forEach((p) => p.breeds--);
  db.list = db.list.filter((p) => !removed.has(p.uid));
  db.list.push(child);
  if (db.history.length) db.history[0].checks = 0;
  db.journal.unshift(record);
  stage = scheme = 0;
  parents = [];
  filterRole = -1;
  render();
  window.scrollTo(0, 0);
  popup(`<div class="birth">${pet(child.n)}<h2>${identity(child)} · ${generationLabel(child.gen)}</h2>${classLabel(child, true)}${stats(child)}</div>
 ${abilityRows(child)}${birthDetails(record)}${btn('prepare', 'К отряду →', 'gold')}${btn('journal', 'Журнал отбора')}`);
}
function birthDetails(r) {
  const { pair, child: p, lost } = r,
    o = p.origin;
  return `<p>А · ${identity(pair[0])}　 Б · ${identity(pair[1])}　 Родство · ${o.kin?.label ? o.kin.label + ' · риск ' + o.kin.risk + '%' : Math.round(100 * o.kin) + '%'}</p>${r.leaving ? `<p>${r.leaving.length ? 'Покинули ковен · ' + r.leaving.join(', ') : 'Оба родителя остались'} · Эссенция −1, остаток ${r.essence}</p>` : ''}
 ${o.awakened?msg('Пробудилась Божественная сила. Выбери её в геноме перед походом против Пожирателя звёзд.') : ''}
 ${o.growth ? `<div class="geneBudget"><b>Потенциал · ${statBudget(o.raw)} → ${statBudget(p.g)} / ${generationCap(p.gen)}</b><br>${o.rate ? traits[o.axis] + ' ' + o.rate + '%' : 'Без числовой мутации'} · Прирост +${o.growth}%${o.beforeCap > generationCap(p.gen) ? ' · До ограничения ' + o.beforeCap : ''}<br>${skillName(p)} · от родителя ${o.source ? 'Б' : 'А'}</div>` : ''}
 ${defectGenes.filter(j=>active(p,j)).map(j=>msg(defectLabels[severity(j)]+' · '+features[j]+' — '+effects[j])).join('')}
 <p>Скрытые признаки · ${hiddenList(p)}</p>
 ${lost.length ? msg('Утрачены последние копии в ковене · ' + lost.map((j) => features[j]).join(', ')) : ''}
 ${table(
   ['Ген', 'Источник', 'От родителей', 'После мутации', 'Итоговая база'],
   traits.map((n, j) => [n, o.mask[j] ? 'Б' : 'А', o.raw[j], o.changed?.[j] ?? '—', p.g[j]]),
 )}
 ${table(
   ['Признак', 'Получено от А + Б', 'Изменение', 'Копии'],
   features.flatMap((f, j) =>
     p.dna[j] || pair.some((a) => a.dna[j])
       ? [
           [
             badge(j,!active(p,j)),
             o.inherited[j].join(' + '),
             o.awakened && j === DIVINE ? 'Сочетание стихий' : o.defects.includes(j)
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
