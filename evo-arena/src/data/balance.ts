const ranks = ['I', 'II', 'III'],
  kinds = [
    [0, 1, 2],
    [10, 11, 12],
    [40, 41, 42],
  ];
const species = (t) => kinds[t],
  rank = (n) => kinds.findIndex((a) => a.includes(n));
const traits = ['Здоровье', 'Атака', 'Скорость', 'Броня'];
function id(x: 'modal'): HTMLDialogElement;
function id(x: string): HTMLElement;
function id(x: string) {
  return document.getElementById(x);
}
const rnd = (n: number) => Math.floor(Math.random() * n),
  sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
// Преобразование профиля добычи и старых сохранений в боевые значения.
function startingStats([h, a, s, d]: number[], n: number) {
  const t = rank(n),
    mult = [1, 1.2, 1.44][t];
  return [96 + 4 * h, 20 + 2 * a, 8 + s, Math.max(4, d)].map((v) => Math.round(v * mult));
}
const gift = (n) => 'Тир ' + ranks[rank(n)];
// Особенность наследуется независимо от тира и числовых генов.
const powers = {
  ice: [
    'Ледяное сердце',
    '#94dcff',
    'Не горит. Стойка пропускает на 30% меньше урона. Сильно против огня.',
  ],
  fire: [
    'Пламя крови',
    '#ff9b65',
    'Иммунитет к заморозке. Удар по метке наносит ещё 40% атаки. Сильно против льда.',
  ],
  pure: [
    'Чистая кровь',
    '#97efbc',
    'Иммунитет к отравлению. В начале каждого боя есть хотя бы 1 сила. Сильно против яда.',
  ],
  venom: [
    'Ядовитый шип',
    '#cddb66',
    'Удар отравляет цель. В следующий ход яд наносит ещё 40% атаки. Сильно против пустоты.',
  ],
  life: ['Второе сердце', '#ff8dae', 'Максимум HP увеличен на 12%. Помогает пережить тяжёлые удары.'],
};
const powerKeys = Object.keys(powers);
const elements = [
  ['Огонь', 'ice', 'fire', 'Вспышка', 'Ожог в следующий ход. Печать гасит пламя.', '#ff9860'],
  ['Лёд', 'fire', 'ice', 'Ледяные оковы', 'Отнимают всю силу. Защити заряд печатью.', '#85d9ff'],
  ['Яд', 'pure', 'venom', 'Споры', 'Яд действует каждый ход. Стойка очищает кровь.', '#bbda70'],
  [
    'Пустота',
    'venom',
    null,
    'Затмение',
    'Поглощает метку и 1 силу. Печать остановит затмение.',
    '#d6a5ff',
  ],
];
const traitText = (p) => powers[p?.power]?.[0] || 'Без особенности';
function badge(p, long = false) {
  let m = powers[p?.power];
  return (
    '<span class="ability" style="--power:' +
    (m ? m[1] : '#a8a2a3') +
    '">' +
    (m ? '◆ ' : '◇ ') +
    traitText(p) +
    '</span>' +
    (long && m ? '<small class="abilityInfo">' + m[2] + '</small>' : '')
  );
}
function chance(pair) {
  return [5, 50, 100][pair.filter(Boolean).length];
}
function rollPower(pair, roll = rnd(100)) {
  if (roll >= chance(pair)) return null;
  const pool = pair.filter(Boolean);
  return pool.length ? pool[rnd(pool.length)] : powerKeys[rnd(powerKeys.length)];
}
function inheritanceView() {
  let pair = parents.map((i) => book[i].power),
    valid = pair.filter(Boolean);
  return (
    '<div class="heredity">' +
    line('Шанс мутации', chance(pair) + '%') +
    '<small>' +
    (valid.length
      ? [...new Set(valid)].map((x) => powers[x][0]).join(' или ')
      : 'Может возникнуть любая из пяти особенностей.') +
    '</small></div>'
  );
}
function powerGuide() {
  popup(
    '<div class="eyebrow">Ковен · Наследование</div><h2>Боевые мутации</h2><p>Одна особенность на существо. Без неё можно пройти игру. Изменение характеристики и боевая особенность определяются независимо.</p>' +
      table(
        ['Мутировавших родителей', 'Шанс'],
        [
          [0, '5%'],
          [1, '50%'],
          [2, '100%'],
        ],
      ) +
      '<p>Если мутировал один родитель, при успехе передаётся его особенность. Если оба — случайно выбирается одна из двух. У обычных родителей может появиться любая мутация. Первая награда за победу гарантирует мутацию, следующие дают её с вероятностью 40%.</p>' +
      powerKeys.map((x) => '<div class="heredity">' + badge({ power: x }, true) + '</div>').join('') +
      '<p>Против уязвимого босса атаки наносят на 35% больше урона. Совпадающая с защитой стихия снижает урон на 20%.</p>',
  );
}
function matchup(p, q = chapter) {
  return !p.power ? 0 : elements[q][1] === p.power ? 1 : elements[q][2] === p.power ? -1 : 0;
}
function dossier(p) {
  let e = elements[chapter],
    v = matchup(p);
  return (
    '<div class="dossier" style="--hue:' +
    e[5] +
    '"><div class="eyebrow">' +
    e[0] +
    ' · ' +
    bosses[chapter] +
    '</div><h3>' +
    e[3] +
    '</h3><p>' +
    e[4] +
    '</p><div class="flex">' +
    badge({ power: e[1] }) +
    '<b>+35% урона</b>' +
    (e[2] ? badge({ power: e[2] }) + '<b>−20%</b>' : '') +
    '</div><small>' +
    (v > 0
      ? 'У твоего спутника преимущество.'
      : v < 0
        ? 'Босс устойчив к мутации спутника.'
        : 'У твоего спутника обычный урон.') +
    ' При половине HP босс меняет порядок ходов и получает +15% к атаке.</small></div>'
  );
}

const realms = ['Ворота изгнанных', 'Собор пустых', 'Трон без солнца', 'Пасть вечности'],
  bosses = ['Звонарь пепла', 'Пастырь льда', 'Змей скверны', 'Пожиратель звёзд'];
const dropTier = [0, 0, 1, 1],
  target = [1, 2, 2, 3],
  bossArt = [49, 51, 53, 54];
const tierLabel = (i) => ranks[dropTier[i]];
