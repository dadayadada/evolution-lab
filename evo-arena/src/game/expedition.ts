function startTrip() {
  if (
    db.ended ||
    db.trip ||
    party().length !== 3
  )
    return;
  session = db.trip = { roster: copy(party()), round: db.round, q: chapter, policy: null };
  paused = true;
  singleStep = false;
  nav('road');
}
function setDuel(index: number) {
  const t = session,
    b = t.battles[index];
  t.index = index;
  t.team = [t.roster[b.slot]];
  t.enemy = b.enemy;
  t.s = copy(b.policy.start);
  t.hp = t.s.hp.slice();
  t.trail = [];
  model = rulesFor(t.team, b.enemy);
  t.policy = b.policy;
}
function cancelReady() {
  if (view === 'road' && !session.policy) {
    db.trip = null;
    session = null;
    nav('prepare');
  }
}
let paused = true,
  speed = 1,
  singleStep = false;
async function launchBattle() {
  if (view !== 'road' || session.policy || busy) return;
  session.forecast = ['guessEnd','guessFirst','guessSwitch','guessKey'].map(key=>val(key)-1);
  if(db.history.length) db.history[0].checks=0;
  const result = planDungeon(session.roster, session.round);
  session.battles = result.battles;
  session.score = result.score;
  session.local = result.local;
  session.greedy = result.greedy;
  session.greedyLoss = result.greedyLoss;
  setDuel(0);
  paused = false;
  singleStep = false;
  nextOrder();
}
function currentCode() {
  return session.policy.steps[session.trail.length].chosen.c;
}
function nextOrder() {
  const code = currentCode();
  if (code === RETREAT) return settleBattle();
  unit = model.actor(room(), code);
  render();
  if (!paused) playTurn(code);
}
function advancePlan(c: number) {
  const t = session,
    s = room();
  if (!t.policy || c !== currentCode()) return;
  t.trail.push({ s, c });
  t.s = model.step(s, c).next;
  t.hp = t.s.hp.slice();
  if (singleStep) paused = true;
  if (model.over(t.s)) return settleBattle();
  singleStep = false;
  nextOrder();
}
function syncPlayback() {
  id('app')
    .getAnimations({ subtree: true })
    .forEach((a) => {
      a.playbackRate = speed;
      if (paused) a.pause();
      else if (a.playState === 'paused') a.play();
    });
}
async function combatDelay(ms: number) {
  const state = room();
  let prev = performance.now();
  while (ms > 0 && view === 'road' && room() === state) {
    syncPlayback();
    await waitBeat(30);
    const now = performance.now();
    if (!paused) ms -= (now - prev) * speed;
    prev = now;
  }
}
function transport(cmd: string) {
  if (view !== 'road' || !session.policy) return;
  if (cmd === 'skip') {
    // Завершаем именно рассчитанную последовательность, включая возможный отход.
    const t = session;
    while (!model.over(t.s) && currentCode() !== RETREAT) {
      const c = currentCode();
      t.trail.push({ s: t.s, c });
      t.s = model.step(t.s, c).next;
    }
    t.hp = t.s.hp.slice();
    paused = false;
    busy = false;
    id('app').removeAttribute('aria-busy');
    return settleBattle(true);
  }
  if (cmd.startsWith('speed:')) speed = +cmd.split(':')[1];
  else {
    singleStep = cmd === 'step';
    paused = cmd === 'pause';
  }
  id('playback').innerHTML = playback();
  syncPlayback();
  if (!paused && !busy) playTurn(currentCode());
}

function describe(team, c) {
  return c < 0
    ? 'Пропуск'
    : identity(team[unitIndex(c)]) + ' · ' + actionName(team[unitIndex(c)], moveIndex(c));
}
function settleBattle(skip = false) {
  const t = session;
  if (t.resolved || !t.policy) return;
  if (t.index + 1 < t.battles.length) {
    setDuel(t.index + 1);
    if (skip) return transport('skip');
    singleStep = false;
    return nextOrder();
  }
  t.type = t.policy.final.outcome;
  t.team = t.roster;
  t.hp = t.battles[t.index].before.slice();
  t.hp[t.battles[t.index].slot] = t.type === 'Поражение' ? 0 : t.s.hp[0];
  t.policy = null;
  delete t.roster;
  resolveBattle(t);
  nav('report');
}
