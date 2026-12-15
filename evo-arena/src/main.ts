function render() {
  closePop();
  id('hint').hidden = true;
  const locked = view === 'road' || db.intro || db.pending.length > 0;
  id('tabs').innerHTML = locked
    ? ''
    : [
        ['home', 'Карта'],
        ['population', 'Популяция'],
        ['coven', 'Ковен'],
        ['history', 'Хроника'],
      ]
        .map(([k, n]) =>
          btn(
            k,
            n,
            view === k || (view === 'prepare' && k === 'home') ? 'on' : '',
            k === 'coven' && !!db.ended,
          ),
        )
        .join('');
  id('fund').innerHTML =
    `<span class="resolve" data-tip="Стойкость ковена">${icon('soul')} ${db.resolve} / 3</span><span class="essence" data-tip="Эссенция крови · 1 за скрещивание. За первые три района +4, +5, +6">${icon('drop')} ${db.essence}</span>`;
  id('help').hidden = view === 'road';
  id('reset').hidden = view === 'road' || db.intro;
  id('app').innerHTML = db.intro
    ? opening()
    : { home, prepare, population, coven, road, report, history: historyView, journal, overflow }[
        view
      ]();
  save();
}
function nav(k) {
  if (db.trip && k !== 'road') return;
  if (k !== 'report') db.report = false;
  if (db.pending.length && k !== 'report') k = 'overflow';
  if (k === 'coven' && db.ended) k = 'home';
  view = k;
  parents = [];
  scheme = stage = 0;
  filterRole = replaceSlot = -1;
  render();
  window.scrollTo(0, 0);
}
document.addEventListener('click', (ev) => {
  const target = ev.target as Element;
  const b =
    target.closest('button') ||
    target.closest('.stockCard')?.querySelector<HTMLButtonElement>('.pickCard');
  if (!b || b.disabled) return;
  if (b.closest('.transport')) return transport(b.dataset.do);
  if (busy) return;
  const [k, arg] = (b.dataset.do || b.id).split(':'),
    i = +arg;
  if (view === 'road' && session.policy) return;
  switch (k) {
    case 'oath':
      db.intro = false;
      return nav('home');
    case 'reset':
      if (!confirm('Начать новую кампанию? Текущая популяция, бои и журнал будут сброшены.'))
        return;
      freshDB();
      return nav('home');
    case 'help':
      return popup(lessonText());
    case 'prepare':
    case 'population':
    case 'home':
    case 'history':
    case 'journal':
    case 'coven':
      return nav(k);
    case 'continue':
      return nav(
        db.ended || (session?.type === 'Победа' && db.round % 3 === 0) ? 'home' : 'prepare',
      );
    case 'parent': {
      const p = findPet(i);
      if (!p || p.wounded || !db.essence || !p.breeds) return;
      if (parents.includes(i)) parents = [];
      else if (!parents.length || compatible(p, findPet(parents[0]))) parents.push(i);
      if (parents.length === 2) {
        stage = 1;
        window.scrollTo(0, 0);
      }
      break;
    }
    case 'stage':
      if (i > stage) return;
      stage = i;
      if (!stage) {
        parents = [];
        filterRole = -1;
        scheme = 0;
      }
      window.scrollTo(0, 0);
      break;
    case 'scheme':
      scheme = i;
      break;
    case 'swap':
      parents.reverse();
      break;
    case 'risks':
      stage = 2;
      window.scrollTo(0, 0);
      break;
    case 'breed':
      return breed();
    case 'filter':
      filterRole = i;
      break;
    case 'replace':
      replaceSlot = +b.dataset.do.split(':')[2];
      return selectMember(i);
    case 'hero':
      return selectMember(i);
    case 'dismiss':
      dismiss(i);
      if (!db.pending.length) nav('home');
      return;
    case 'codex':
      return combatCodex();
    case 'inspect':
      return inspectPet(i);
    case 'plan':
      return startTrip();
    case 'cancel':
      return cancelReady();
    case 'launch':
      return launchBattle();
    case 'review':
      session = db.history[i];
      return nav('report');
    case 'probeGene':
      return probeGene(i);
    case 'simulate':
      return simulate();
    default:
      return;
  }
  render();
});
restore();
render();
