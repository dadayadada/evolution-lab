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
const realms = ['Ворота изгнанных', 'Собор пустых', 'Трон без солнца', 'Пасть вечности'],
  bosses = ['Звонарь пепла', 'Пастырь льда', 'Змей скверны', 'Пожиратель звёзд'];
const bossHealth = [275, 340, 420, 505];
const dropTier = [0, 0, 1, 2],
  target = [1, 2, 2, 3],
  bossArt = [49, 51, 53, 54];
const tierLabel = (i) => ranks[dropTier[i]];
