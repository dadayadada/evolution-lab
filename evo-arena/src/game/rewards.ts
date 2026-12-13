let backlog = [],
  wonRooms = new Set(),
  bossBatch: Array<ReturnType<typeof drawPrize> & { queued?: boolean; dupe?: boolean }> & {
    seal?: boolean;
  } = [],
  marks = ['', '', '', ''],
  seals = [0, 0],
  useSeal = false;
const letters = 'SABC';
function grade(optimal, souls, hp, maxHP) {
  const missed = Math.max(0, Math.floor(optimal / 1000) - souls),
    lost = Math.max(0, (optimal % 1000) - hp);
  const penalty = 10 * missed + (100 * lost) / maxHP;
  const index = optimal === 1000 * souls + hp ? 0 : penalty <= 15 ? 1 : penalty <= 40 ? 2 : 3;
  return { letter: letters[index], amount: 5 - index, missed, lost, penalty };
}
function reportCard() {
  const g = grade(best, run.r, run.h, book[hero].v[0]);
  const optimal = trail.filter((t) => t.before === t.after).length;
  return (
    '<div class="verdict"><div class="seal grade' +
    g.letter +
    '">' +
    g.letter +
    '</div><div><div class="eyebrow">Беллман · ' +
    tag(hero) +
    '</div><h2>' +
    (g.letter === 'S' ? 'Идеальный поход' : 'Оценка за поход') +
    '</h2>' +
    '<p>Оптимальных решений ' +
    optimal +
    ' из ' +
    trail.length +
    ' · недобор душ ' +
    g.missed +
    ' · нехватка HP ' +
    g.lost +
    '</p>' +
    '<small>Твой итог — ' +
    value(run.r * 1000 + run.h) +
    '　 /　 Оптимум — ' +
    value(best) +
    '</small></div></div>' +
    '<details><summary>Как получилась оценка? Отклонение ' +
    Number(g.penalty.toFixed(2)) +
    '</summary>' +
    '<p>' +
    gradeGuide +
    '</p></details>' +
    '<div class="spread"><h2>От босса · ' +
    g.amount +
    '　 /　 От стражей · ' +
    (wonRooms.size - 1) +
    '</h2><span class="eyebrow">Тир ' +
    tierLabel(chapter) +
    '</span></div>' +
    prizeTiles(bossBatch) +
    (bossBatch.some((x) => x.queued)
      ? '<small>Места закончились. Лишние существа ждут разбора в крепости.</small>'
      : '<small>Существа уже в ковене. За повторный вид начисляется 1 пепел.</small>') +
    (bossBatch.seal
      ? '<div class="note">За первую победу получена печать ' +
        ranks[dropTier[chapter]] +
        ' → ' +
        ranks[dropTier[chapter] + 1] +
        '. В ковене можно потратить её при скрещивании, чтобы гарантировать повышение на один тир.</div>'
      : '') +
    btn('rewardLab', 'Выбрать родителей в ковене →', 'gold wide')
  );
}
const gradeGuide =
  'S — совпали и души, и HP. За каждую упущенную душу начисляется 10 баллов отклонения, за каждый недостающий процент от максимума HP — 1. Лишние HP не компенсируют души. A — до 15 включительно, B — до 40 включительно, C — больше 40. Награды за S, A, B и C — 5, 4, 3 и 2 существа соответственно. Учитывается итог выбранного спутника, равноценные ходы допустимы.';
// Разные специализации добычи. За один поход профили не повторяются.
const profiles = [
  [104, 40, 15, 4],
  [116, 26, 13, 10],
  [112, 28, 18, 5],
  [136, 32, 11, 5],
  [108, 36, 12, 8],
  [112, 26, 17, 7],
  [132, 26, 11, 9],
  [116, 36, 14, 4],
  [112, 32, 14, 6],
];
let availableGenes = [];
function drawPrize(q, batch = []) {
  if (practice && run.s === 1) return { n: 1, genes: [136, 26, 11, 9], power: 'ice', q };
  if (practice && run.s === 3) return { n: 2, genes: [104, 40, 15, 4], power: 'fire', q };
  const all = species(dropTier[q]),
    fresh = all.filter((n) => !same(n).length && !batch.some((x) => x.n === n));
  const pool = fresh.length
    ? fresh
    : all.filter((n) => batch.filter((x) => x.n === n).length === Math.floor(batch.length / all.length));
  if (!availableGenes.length) availableGenes = profiles.slice();
  const n = pool[rnd(pool.length)],
    genes = availableGenes
      .splice(rnd(availableGenes.length), 1)[0]
      .map((v) => Math.round(v * [1, 1.2, 1.44][rank(n)]));
  return { q, n, genes, power: firstPower || rnd(100) < 40 ? powerKeys[rnd(powerKeys.length)] : null };
}
function grant(amount) {
  const batch = [];
  for (let j = 0; j < amount; j++) {
    const x = drawPrize(chapter, batch),
      t = rank(x.n);
    firstPower = false;
    if (ids(t).length >= 10) {
      if (!loot) loot = x;
      else backlog.push(x);
      batch.push({ ...x, queued: true });
    } else {
      const p = creature(x.n, x.genes, null, x.power);
      p.chest = true;
      const dupe = !!same(x.n).length;
      if (dupe) echoes++;
      storePet(p);
      batch.push({ ...x, dupe });
    }
  }
  return batch;
}
function prizeTiles(batch) {
  return (
    '<div class="prizes">' +
    batch
      .map(
        (x, j) =>
          '<div class="prize" style="--delay:' +
          j * 90 +
          'ms">' +
          pet(x.n) +
          '<b>' +
          names[x.n] +
          '</b>' +
          badge(x) +
          '<small>' +
          genome(creature(x.n, x.genes, null, x.power).v) +
          '</small><small>' +
          (x.queued ? 'В резерве' : x.dupe ? '+1 пепел' : 'Новый вид') +
          '</small></div>',
      )
      .join('') +
    '</div>'
  );
}
function chest() {
  if (!loot) return '';
  return (
    '<div class="chestbox"><div><h3>Ожидают места · ' +
    (1 + backlog.length) +
    '</h3><small>' +
    names[loot.n] +
    ' · тир ' +
    ranks[rank(loot.n)] +
    ' · можно заменить существо или получить пепел</small></div>' +
    btn('roll', 'Разобрать награды', 'gold') +
    '</div>'
  );
}
function roll() {
  if (!loot) return;
  if (!loot.genes) loot.genes = [5, 5, 5, 5];
  if (loot.power === undefined) loot.power = firstPower ? powerKeys[rnd(powerKeys.length)] : null;
  pending = creature(loot.n, loot.genes, null, loot.power);
  pending.chest = true;
  collect();
}
function nextLoot() {
  loot = backlog.shift() || null;
  pending = null;
  save();
  render();
}

function lootBreeding(i) {
  useSeal = false;
  phase = 'lab';
  tier = rank(book[i].n);
  parents = [i];
  id('modal').close();
  render();
  topView();
}
function steer() {
  if (echoes < 2 || !pending?.origin) return;
  popup(
    '<h2>Выбери вид · 2 пепла</h2><p>Тир уже выпал. Смена облика не влияет на характеристики. Пепел спишется при сохранении.</p><div class="catalog">' +
      species(rank(pending.n))
        .map((n) =>
          btn(
            'shape:' + n,
            pet(n) +
              names[n] +
              '<small>' +
              gift(n) +
              ' · ' +
              rating(creature(n, pending.g, null, pending.power)) +
              '</small>',
          ),
        )
        .join('') +
      '</div>' +
      btn('backChild', 'Назад к потомку', 'wide'),
  );
}
function shape(n) {
  if (!pending?.origin || echoes < 2 || rank(n) !== rank(pending.n)) return;
  let o = pending.origin;
  o.price = n === o.original ? 0 : 2;
  pending = creature(n, pending.g.slice(), o);
  childView();
}
