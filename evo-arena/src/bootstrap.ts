const saveKey = 'lastBellDungeon1',
  rooms = ['Ворота', 'Костёр', 'Темница', 'Алтарь', 'Бастион', 'Колокольня'];
function btn(key: string, text: string, cl = '', off = false) {
  return `<button data-do="${key}" class="${cl}" ${off ? 'disabled' : ''}>${text}</button>`;
}
function table(headers, rows) {
  return `<table><thead><tr>${headers.map((x) => '<th>' + x + '</th>').join('')}</tr></thead><tbody>${rows.map((r) => '<tr>' + r.map((x) => '<td>' + x + '</td>').join('') + '</tr>').join('')}</tbody></table>`;
}
const msg = (s) => '<div class="notice">' + s + '</div>';
function pick(key, list, ix = 0) {
  return `<select id="${key}">${list.map((x, i) => `<option value="${i}" ${ix === i ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
}
function val(key: string) {
  return +(id(key) as HTMLInputElement).value;
}
function popup(s) {
  id('body').innerHTML = s;
  if (!id('modal').open) id('modal').showModal();
  id('modal').scrollTop = 0;
}
function closePop() {
  id('modal').close();
}
function note(s) {
  id('toast').textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => (id('toast').textContent = ''), 4500);
}
let timer: number;
const copy = (x) => JSON.parse(JSON.stringify(x));
