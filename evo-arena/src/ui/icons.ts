const paths = {
  heart: 'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z M5 12h4l2-4 2 8 2-4h4',
  soul: 'M12 2C14 9 21 8 19 16a7 7 0 0 1-14-2Q5 9 8 8l1 4Z M12 13q6 6 0 8-6-2 0-8',
  ash: 'M3 19 9 13l3 2 3-4 6 8ZM8 10l2-3m4 0 2-4M5 6l1-2m13 7 1-2',
  sword: 'M4 20 19 5l2-2-1 6-10 10M5 13l6 6M3 19l2 2',
  shield: 'M12 2 21 6v5q0 7-9 11Q3 18 3 11V6Z M12 5v13M7 9h10',
  wing: 'M3 20Q0 6 21 3l-5 5h-5l7 1-5 4H8l4 2-4 3H5Z',
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7Z',
  seal: 'M12 2 21 8l-3 12H6L3 8ZM7 14l5-6 5 6M12 8v10',
  eye: 'M1 12Q12-2 23 12 12 26 1 12ZM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  gene: 'M6 2c0 12 12 8 12 20M18 2c0 12-12 8-12 20M7 5h10M9 9h6M9 15h6M7 19h10',
  fire: 'M12 2c1 7-8 7-8 13a8 8 0 0 0 16 0q0-5-3-7l-2 4ZM12 14q-6 6 0 8 6-2 0-8',
  ice: 'M12 1v22M3 7l18 10M3 17 21 7M8 3l4 4 4-4M8 21l4-4 4 4M3 11l4-2-1-4M18 19l-1-4 4-2M3 13l4 2-1 4M18 5l-1 4 4 2',
  toxin: 'M8 3h8M10 3v7L3 20q9 3 18 0l-7-10V3M7 15h10m-5 3h1',
  fang: 'M4 5q8 6 16 0l-4 15-3-10h-2L8 20Z',
  smash: 'M5 5l4-3 12 10-4 5ZM11 11l-9 9 3 2 9-9M4 9l-2 2m15 8-2 2',
  mirror: 'M12 2 20 12 12 22 4 12ZM10 13l5-5m-4 8 4-4',
  skull: 'M7 16Q2 15 3 10a9 8 0 0 1 18 0q1 5-4 6v5H7ZM7 10l3 2H7Zm10 0-3 2h3ZM10 18v3m4-3v3',
  moon: 'M18 3A10 10 0 1 0 21 17 10 10 0 0 1 18 3ZM16 9h6m-3-3v6',
  link: 'M10 7l3-3a5 5 0 0 1 7 7l-3 3M7 10l-3 3a5 5 0 0 0 7 7l3-3M8 16l8-8',
  target: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 1v7m0 8v7M1 12h7m8 0h7',
  storm: 'M3 7h12Q21 7 18 3M2 12h18q4 0 2-4M6 17h9q5 1 0 5',
  pierce: 'M3 21 21 3l-3 8-2-3-4-1ZM6 4l4 4m6 6 4 4M3 8l3 3m7 7 3 3',
  chest: 'M2 10q0-6 5-6h10q5 0 5 6v10H2ZM2 11h20M10 10h4v5h-4ZM6 5v15M18 5v15',
  camp: 'M2 20 14 3M22 20 10 3M12 12l6 8H6ZM2 20h20',
  crown: 'M3 6l5 4 4-7 4 7 5-4-3 12H6ZM6 21h12',
  gate: 'M3 21V4h4v4h3V4h4v4h3V4h4v17h-6v-6a3 3 0 0 0-6 0v6Z',
  drop: 'M12 2Q5 12 5 15a7 7 0 0 0 14 0Q19 11 12 2ZM8 15q0 3 3 3',
  star: 'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z',
  hide: 'M3 3l18 18M4 9l-2 3q6 8 13 6M9 6q7-2 13 6l-3 3',
  bell: 'M3 18h18q-3-2-3-8a6 6 0 0 0-12 0q0 6-3 8M10 21h4M12 2v2',
  bone: 'M6 3a2 2 0 1 0-3 3q-1 4 4 3l8 8q-1 5 3 4a2 2 0 1 0 3-3q1-4-4-3L9 7q1-5-3-4Z',
  leaf: 'M4 21 15 10M6 19Q1 8 21 3 19 23 6 19ZM10 15l6 1',
  cross: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  hour: 'M5 3h14M5 21h14M7 3q0 7 5 9-5 3-5 9M17 3q0 7-5 9 5 3 5 9',
  chain: 'M5 5l14 14M17 3l4 4-5 5-4-4ZM7 21l-4-4 5-5 4 4Z',
};
const guides = {
  heart: 'Здоровье · при нуле боец выбывает до воскрешения или конца похода',
  sword: 'Атака · основа урона',
  wing: 'Скорость · каждый пункт сверх скорости врага снижает физический урон на 1',
  shield: 'Броня · снижает физический урон',
  bolt: 'Сила отряда · два заряда нужны для обета',
  soul: 'Души · результат похода. Сохрани их, выйдя живым или победив босса',
  ash: 'Пепел · плата за анализ и гадание. Дают за дубликаты и оценки S или A',

  gene: 'Гены · потомок получает по одной копии от каждого родителя',
  seal: 'Печать · гарантирует повышение тира при скрещивании пары одного тира',
};
const colors = {
  heart: '#ff948f',
  sword: '#efc28b',
  wing: '#9cd8d7',
  shield: '#a3b8fb',
  bolt: '#ffdc73',
  eye: '#cfafff',
  soul: '#80ece2',
  ash: '#ffad75',
  seal: '#eac879',
  gene: '#bbd790',
  fire: '#ff8349',
  ice: '#83dcff',
  toxin: '#b4e470',
  drop: '#ff7481',
};
function icon(k: string, tip = '', color = '') {
  const label = tip || guides[k] || '';
  return `<svg class="sig" ${label ? 'data-tip="' + label + '" aria-label="' + label + '" tabindex="0"' : ''} style="color:${color || colors[k] || 'currentColor'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k] || paths.star}"/></svg>`;
}
const geneIcons = [
  'fire',
  'ice',
  'toxin',
  'fang',
  'heart',
  'bolt',
  'shield',
  'bone',
  'moon',
  'gate',
  'hide',
  'drop',
  'smash',
  'sword',
  'skull',
  'mirror',
  'wing',
  'hour',
  'chain',
  'cross',
  'leaf',
  'bell',
  'fire',
  'hour',
  'fang',
  'drop',
  'eye',
  'storm',
  'shield',
  'sword',
  'drop',
  'ice',
  'moon',
];
const statIcons = ['heart', 'sword', 'wing', 'shield'];
function badge(i, hidden = false) {
  const color = hidden
    ? '#c3afdc'
    : flaw(i)
      ? '#ff888e'
      : ['#ff9b60', '#82dcff', '#b3dc72', '#9beaaf', '#ff9fb8', '#ffd375', '#a4bcff'][i % 7];
  return `<span class="trait" style="color:${color}" tabindex="0" data-tip="${hidden ? 'Скрытый признак · ' : ''}${effects[i]}">${icon(geneIcons[i], features[i] + ' · ' + effects[i], color)}${features[i]}${hidden ? ' ◇' : ''}</span>`;
}
function classIcon(p) {
  const [name, move, desc, color, path] = classes[skill(p)];
  return `<svg class="sig roleSig" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="color:${color}" data-tip="${name} · ${move} · ${desc}" aria-label="${name}"><path d="${path}"/></svg>`;
}
function classLabel(p, full = false) {
  const [name, move, , color] = classes[skill(p)];
  return `<span class="roleLabel" style="color:${color}" data-tip="${actionHint(p, 3)}">${classIcon(p)} ${name}${full ? ' · ' + move : ''}</span>`;
}
function classBook(t: number) {
  const weights = roleWeights[t];
  const cards = weights
    .map((w, role) => {
      if (!w) return '';
      const [name, move, desc, color] = classes[role];
      const odds = ((100 * w) / sum(weights)).toLocaleString('ru-RU', { maximumFractionDigits: 2 });
      return `<article style="border-color:${color}"><div>${classIcon({ skill: role })}</div><div><strong style="color:${color}">${name} · ${move}</strong>　<small>${minimumTier(role) === 2 ? 'Ультраредкий · ' : ''}${odds}%</small><br>${desc}${stats({ v: profile(role, t) })}</div></article>`;
    })
    .join('');
  popup(`<div class="line"><h2>Классы</h2>${ranks.map((r, j) => btn('bookTier:' + j, 'Тир ' + r + ' · ' + roleWeights[j].filter(Boolean).length, t === j ? 'on' : '')).join('')}</div>
 <p>Шанс на одно существо из награды и базовые характеристики тира. Скрещивание сохраняет класс родителей.</p>
 <div class="roleBook">${cards}</div>`);
}
function glossary() {
  popup(
    '<h2>Памятка крепости</h2>' +
      Object.keys(guides)
        .map((k) => '<p>' + icon(k) + ' ' + guides[k] + '</p>')
        .join(''),
  );
}
function tip(e) {
  const el = e.target.closest('[data-tip]'),
    box = id('hint');
  box.hidden = !el;
  if (!el) return;
  const dialog = el.closest('dialog');
  (dialog || document.body).append(box);
  box.textContent = el.dataset.tip;
  const r = el.getBoundingClientRect();
  box.style.left = Math.max(8, Math.min(innerWidth - box.offsetWidth - 8, r.left)) + 'px';
  box.style.top = (r.top > box.offsetHeight + 12 ? r.top - box.offsetHeight - 8 : r.bottom + 8) + 'px';
}
document.addEventListener('mouseover', tip);
document.addEventListener('focusin', tip);
document.addEventListener('mouseout', () => (id('hint').hidden = true));
document.addEventListener('focusout', () => (id('hint').hidden = true));
