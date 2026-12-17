// Приспособленность оценивается для тройки в контексте уже сыгранного боя.
// Подмена выполняется только над копией и не выдаёт повторных наград.
function swapExperiment(t) {
  const pool = db.list.filter((p) => !t.team.some((x) => x.uid === p.uid));
  if (!pool.length) return '';
  return `<div class="geneLab"><label>Вместо ${pick(
    'oldSlot',
    t.team.map((p, i) => i + 1 + '. ' + identity(p) + ' · ' + classes[skill(p)][0]),
  )}</label>
 <select aria-label="Замена" id="newUnit">${pool.map((p) => `<option value="${p.uid}">${identity(p)} · ${classes[skill(p)][0]} · ${p.v.join(' / ')} · ${activeList(p).map(g=>features[g]).join(', ')}</option>`).join('')}</select>
 ${btn('simulate', 'Проверить замену')}</div>`;
}
function simulate() {
  const team = copy(session.team),
    p = findPet(val('newUnit')),
    slot = val('oldSlot');
  if (!p || !team[slot] || team.some(x=>x.uid===p.uid)) return;
  const title = identity(team[slot]) + ' → ' + identity(p);
  team[slot] = copy(p);
  compareExpedition(session, team, title);
}
function compareExpedition(t, team: Creature[], title: string) {
  if (!canCheck(t)) return;
  const other = planDungeon(team, t.round);
  if (t.checks > 0) t.checks--;
  if (t.checks === -1 && t.experiments.length >= 30) t.experiments.shift();
  t.experiments.push({title,type:other.type,score:other.score});
  const position=window.scrollY;
  render();
  window.scrollTo(0,position);
  popup(`<h2>${title}</h2><strong>Осталось проверок · ${t.checks===-1?'без ограничений':t.checks+' / 3'}</strong><p>Пересчёт с первого зала. Коллекция и награды не изменятся.</p>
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

function canCheck(t) {
  return view==='report' && !db.trip && db.history[0]===t && (t.checks>0 || t.checks===-1);
}
function experiments(t) {
  const log = t.experiments?.length ? table(['Изменение','Исход','J','Разница'],
    t.experiments.map(x=>[x.title,x.type,x.score,x.score-t.score])) : '';
  if (!canCheck(t)) return '<h3>Что если</h3>'+log+msg('Проверки закрыты. Открой разбор последнего похода.');
  const options=t.team.flatMap((p,i)=>features.flatMap((name,g)=>p.dna[g] ?
    ['<option value="'+i+':'+g+'">'+(i+1)+'. '+identity(p)+' · '+name+(active(p,g)?'':' (скрыт)')+'</option>']:[]));
  return `<section class="predict"><h3>Что если · ${t.checks===-1?'тренировка без ограничений':t.checks+' из 3'}</h3>
    <p>Одна проверка меняет одно условие исходного похода. Проверки закрываются при скрещивании или запуске следующего похода.</p>
    ${log}${swapExperiment(t)}
    ${options.length ? '<div class="geneLab"><label>Удалить обе копии гена <select id="knockout">'+options.join('')+'</select></label>'+btn('probeGene','Проверить без гена')+'</div>':''}</section>`;
}
function probeGene() {
  if(!canCheck(session)) return;
  const [slot,g]=(id('knockout') as HTMLSelectElement).value.split(':').map(Number);
  const team=copy(session.team), p=team[slot];
  if(!p?.dna[g]) return;
  p.dna[g]=0;
  if(p.selected?.includes(g)){
    p.selected=p.selected.filter(j=>j!==g);
    const replacement=choices(p).find(j=>!p.selected.includes(j));
    if(replacement!==undefined) p.selected.push(replacement);
  }
  applyStats(p);
  compareExpedition(session, team, identity(p)+' без признака «'+features[g]+'»');
}
