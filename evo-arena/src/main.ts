function render() {
  if (skipPractice) return;
  id('tabs').innerHTML = ['Крепость', 'Ковен', 'Поход']
    .map(
      (t, i) =>
        '<span class="' + (phase === ['home', 'lab', 'road'][i] ? 'now' : '') + '">' + t + '</span>',
    )
    .join('　›　');
  id('app').dataset.phase = phase;
  id('app').innerHTML = phase === 'home' ? home() : phase === 'lab' ? lab() : road();
  if (id('targetArea'))
    id('targetArea').onchange = (e) => {
      let q = +(e.target as HTMLSelectElement).value;
      if (q <= cleared) {
        chapter = q;
        resetPlan();
        save();
        render();
      }
    };
  if (id('mode'))
    id('mode').onchange = (e) => {
      mode = (e.target as HTMLSelectElement).value;
      render();
    };
  motion = false;
}

function topView() {
  window.scrollTo(0, 0);
}
document.addEventListener('click', (e) => {
  let button = (e.target as Element).closest<HTMLElement>('button[data-do]');
  if (!button) return;
  let [key, v] = button.dataset.do.split(':'),
    i = +v;
  switch (key) {
    case 'grades':
      return popup(
        '<h2>Оценка Беллмана</h2><p>' +
          gradeGuide +
          '</p><p>Победа над каждым стражем даёт ещё одно существо. Обход не даёт существ. В районах 1 и 2 добыча I тира, в районах 3 и 4 — II.</p>',
      );
    case 'rewardLab':
      phase = 'lab';
      tier = dropTier[chapter];
      parents = [];
      useSeal = false;
      chapter = Math.min(3, chapter + 1);
      save();
      topView();
      break;
    case 'swapPair':
      parents.reverse();
      break;
    case 'seal':
      useSeal = !useSeal;
      break;
    case 'journal':
      return journalView();
    case 'pairLab':
      return pairLab();
    case 'useRule':
      if (i >= 3) parents.reverse();
      mode = schemes[i % 3];
      id('modal').close();
      break;
    case 'powers':
      return powerGuide();
    case 'roll':
      return roll();
    case 'breedLoot':
      return lootBreeding(i);
    case 'steer':
      return steer();
    case 'shape':
      return shape(i);
    case 'parent':
      if (!book[i]) return;
      useSeal = false;
      if (parents.includes(i)) parents = parents.filter((k) => k !== i);
      else {
        if (parents.length === 2) parents.shift();
        parents.push(i);
      }
      break;
    case 'evolve':
      return pairLab(true);
    case 'pickChild':
      return pickChild(i);
    case 'confirmPair':
      id('modal').close();
      evolve();
      return;
    case 'allSpecies':
      return showSpecies(i);
    case 'reveal':
      return endReveal();
    case 'book':
      return catalog();
    case 'home':
      phase = 'home';
      id('modal').close();
      topView();
      break;
    case 'lab':
      useSeal = false;
      phase = 'lab';
      tier = rank(book[hero].n);
      parents = [];
      topView();
      break;
    case 'chapter':
      if (i > cleared) return;
      chapter = i;
      phase = 'home';
      save();
      topView();
      break;
    case 'choose':
      return catalog(true);
    case 'champion':
      if (!book[i]) return;
      hero = i;
      phase = 'home';
      id('modal').close();
      save();
      topView();
      break;
    case 'deploy':
      if (book[i]) {
        hero = i;
        save();
        launch();
      }
      return;
    case 'launch':
      return launch();
    case 'pin':
      pinned = itinerary.slice();
      break;
    case 'unpin':
      pinned = null;
      break;
    case 'restoreRoute':
      itinerary = pinned.slice();
      break;
    case 'map':
      editing = true;
      topView();
      break;
    case 'resume':
      editing = false;
      topView();
      break;
    case 'path':
      itinerary[Math.floor(i / 10)] = i % 10;
      break;
    case 'study':
      return study();
    case 'answer':
      return study(quiz, i);
    case 'continueStudy':
      return study(quiz + 1);
    case 'act':
      return act(i);
    case 'undo':
      return undo();
    case 'hint':
      advice = !advice;
      break;
    case 'future':
      return future();
    case 'retreat':
      return popup(
        '<h2>Вернуться к воротам?</h2><p>Этот поход придётся начать заново. Коллекция и завершённые районы сохранятся.</p>' +
          btn('home', 'Покинуть поход', 'gold wide'),
      );

    case 'tier':
      tier = i;
      id('modal').close();
      save();
      topView();
      break;
    case 'detail':
      return detail(i);
    case 'trainLab':
      return openTour(4);
    case 'return':
      id('modal').close();
      return;
    case 'backChild':
      return childView();
    case 'release':
      if (reserve)
        popup(
          '<h2>Отпустить потомка?</h2><p>Ты получишь 1 пепел. Родители не вернутся.</p>' +
            btn('releaseYes', 'Отпустить', 'gold wide') +
            btn('backFull', 'Назад', 'wide'),
        );
      return;
    case 'releaseYes':
      if (reserve) {
        reserve = null;
        pending = null;
        echoes++;
        id('modal').close();
        save();
        render();
      }
      return;
    case 'collect':
      return collect();
    case 'replace':
      return confirmReplace(i);
    case 'replaceYes':
      return collect(i);
    case 'backFull':
      return fullTier();
    case 'ash':
      if (pending?.chest && loot) {
        echoes++;
        id('modal').close();
        nextLoot();
      }
      return;

    case 'fresh':
      id('modal').close();
      restart();
      topView();
      return;
  }
  render();
});
function pause() {}
id('help').onclick = () => openTour();
id('reset').onclick = () => {
  pause();
  popup(
    '<h2>Начать заново?</h2><p>Вся коллекция и пройденные районы будут сброшены. Останется только Безликий I тира.</p>' +
      btn('fresh', 'Начать заново', 'gold wide') +
      '<br><br>',
  );
};
id('modal').addEventListener('cancel', (e) => {
  if (reserve || brood) e.preventDefault();
  if (id('modal').classList.contains('summoning')) {
    e.preventDefault();
    endReveal();
  }
});
if (practice) runTour();
else restart(true);
