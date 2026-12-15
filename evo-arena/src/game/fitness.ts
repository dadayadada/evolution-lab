// Приспособленность оценивается для тройки в контексте уже сыгранного боя.
// Подмена выполняется только над копией и не выдаёт повторных наград.
function swapExperiment(t) {
  const pool = db.list.filter((p) => !p.wounded && !t.team.some((x) => x.uid === p.uid));
  if (!pool.length) return '';
  return `<div class="geneLab"><label>Вместо ${pick(
    'oldSlot',
    t.team.map((p, i) => i + 1 + '. ' + identity(p) + ' · ' + classes[skill(p)][0]),
  )}</label>
 <select aria-label="Замена" id="newUnit">${pool.map((p) => `<option value="${p.uid}">${identity(p)} · ${classes[skill(p)][0]} · ${p.v[0]} HP</option>`).join('')}</select>
 ${btn('simulate', 'Проверить замену')}</div>`;
}
function simulate() {
  const team = copy(session.team),
    p = findPet(val('newUnit')),
    slot = val('oldSlot');
  if (!p || p.wounded) return;
  const title = identity(team[slot]) + ' → ' + identity(p);
  team[slot] = copy(p);
  compareExpedition(session, team, title);
}
function compareExpedition(t, team: Creature[], title: string) {
  const other = planDungeon(team, t.round);
  popup(`<h2>${title}</h2><p>Пересчёт с первого зала. Коллекция и награды не изменятся.</p>
 <h3>Было · ${t.type} · ${t.score} балл.</h3>${routePanel(t.team, t.battles)}
 <h3>После изменения · ${other.type} · ${other.score} балл.</h3>${routePanel(team, other.battles)}
 ${table(
   ['Зал', 'Приказы до', 'Приказы после'],
   phases.map((name, j) => {
     const orders = (sim, roster) => {
       const b = sim.battles[j];
       if (!b) return '—';
       const p = roster[b.slot];
       return (
         identity(p) +
         ' · ' +
         b.policy.steps
           .map((s) =>
             s.chosen.c === RETREAT ? 'Отход' : describe([p], s.chosen.c).split(' · ')[1],
           )
           .join(' → ')
       );
     };
     return [name, orders(t, t.team), orders(other, team)];
   }),
 )}`);
}
