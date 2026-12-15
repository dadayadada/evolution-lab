// Веса в порядке справочника. Ноль полностью исключает класс из наград тира.
const roleWeights = [
  [1, 1, 1, 0, 0, 0, 0, 0],
  [1, 1, 1, 0, 1, 1, 0, 1],
  [16, 16, 16, 2, 16, 16, 2, 16],
];
const minimumTier = (role: number) => roleWeights.findIndex((row) => row[role] > 0);
function rollRole(t: number) {
  const weights = roleWeights[t];
  let ticket = rnd(sum(weights));
  return weights.findIndex((w) => (ticket -= w) < 0);
}
function prize(q: number) {
  const t = dropTier[q],
    n = kinds[t][rnd(3)],
    d: number[] = features.map((_, i) => (rnd(100) < (i < 4 ? 12 : 7) ? 1 : 0));
  d[[0, 1, 2, 3, 6, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 27, 28, 29][rnd(21)]] = 2;
  if (rnd(3) === 0) d[4 + rnd(3)] = 2;
  // Скрытое носительство не мешает в бою, но влияет на отбор.
  if (rnd(2)) d[defectGenes[rnd(defectGenes.length)]] = 1;
  if (q && rnd(5) === 0) d[defectGenes[rnd(defectGenes.length)]] = 2;
  const role = rollRole(t);
  const g = profile(role, t).map((v) => Math.round((v * (92 + rnd(17))) / 100));
  return creature(n, g, d, undefined, role);
}
function storePet(p: Creature, loot = false) {
  if (inTier(rank(p.n)).length >= 10) {
    db.reserve.push(p);
    return;
  }
  if (loot && db.list.some((a) => a.n === p.n)) db.ash++;
  db.list.push(p);
}
