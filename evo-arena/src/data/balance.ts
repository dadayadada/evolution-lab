// Номера обликов нужны только для отрисовки, они не определяют силу.
const formsPool = [0, 1, 2, 10, 11, 12, 40, 41, 42];
const rank = (n: number) => Math.floor(n / 9);
const traits = ['Здоровье', 'Атака', 'Скорость', 'Броня'];
function id(x: 'modal'): HTMLDialogElement;
function id(x: string): HTMLElement;
function id(x: string) {
  return document.getElementById(x);
}
const rnd = (n: number) => Math.floor(Math.random() * n),
  sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const elements = [
  ['Пламя', '#ff9860'],
  ['Лёд', '#85d9ff'],
  ['Скверна', '#bbda70'],
  ['Пустота', '#d6a5ff'],
];
const realms = ['Ворота изгнанных', 'Собор пустых', 'Трон без солнца', 'Пасть вечности'],
  bosses = ['Звонарь пепла', 'Пастырь льда', 'Змей скверны', 'Пожиратель звёзд'];
const bossHealth = [65, 70, 76, 85],
  bossArt = [49, 51, 53, 54];
