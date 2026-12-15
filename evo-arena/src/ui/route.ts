// Узлы образуют ориентированный граф. Дороги ведут только слева направо.
const places = [
  ['gate', 'Вход', 6, 50, [1, 2]],
  ['fight', 'Дозор', 22, 25, [3, 4]],
  ['event', 'Развилка', 22, 75, [4, 5]],
  ['camp', 'Костёр', 38, 16, [6]],
  ['duo', 'Близнецы', 38, 50, [6, 7]],
  ['chest', 'Тайник', 38, 84, [7]],
  ['altar', 'Алтарь', 55, 27, [8, 9]],
  ['fight', 'Страж', 55, 73, [9, 10]],
  ['elite', 'Рыцарь', 73, 16, [11]],
  ['camp', 'Костёр', 73, 50, [11]],
  ['elite', 'Каратель', 73, 84, [11]],
  ['boss', 'Колокол', 93, 50, []],
] as const;
const nodeIcons = {
  gate: 'gate',
  fight: 'sword',
  event: 'star',
  duo: 'chain',
  camp: 'camp',
  chest: 'chest',
  altar: 'drop',
  elite: 'skull',
  boss: 'bell',
};
const soulsByNode = { fight: 3, elite: 5, duo: 3, boss: 10 };
function nodeInfo(j) {
  const kind = places[j][0];
  return (
    {
      gate: 'Начало пути',
      event: 'Две души или лечение',
      camp: 'Восстановить 35% здоровья отряду',
      chest: 'Существо · тир ' + tierLabel(chapter) + ' и 1 пепел',
      altar: 'Обменять здоровье на силу или души',
    }[kind] || 'Бой · ' + soulsByNode[kind] + ' душ · тир ' + tierLabel(chapter)
  );
}
function strip(team, hp) {
  return (
    '<div class="strip">' +
    team
      .map(
        (p, i) =>
          `<div class="mini ${hp[i] ? '' : 'dead'}">${pet(p.n)}<div><b>${names[p.n]} ${classIcon(p)}</b>${bar(hp[i], p.v[0])}${stats(p)}</div></div>`,
      )
      .join('') +
    '</div>'
  );
}
function dungeon() {
  const t = session,
    j = t.node,
    access = places[j][4] as readonly number[];
  const target = access.includes(site) ? site : access[0],
    kind = places[target][0];
  const path = t.path;
  const links = places
    .map(([, , x, y, edges], i) =>
      edges
        .map(
          (k) =>
            `<line class="${path.includes(i) && path.includes(k) ? 'traced' : i === j ? 'next' : ''}" x1="${x}%" y1="${y}%" x2="${places[k][2]}%" y2="${places[k][3]}%"/>`,
        )
        .join(''),
    )
    .join('');
  const nodes = places
    .map(
      ([type, name, x, y], i) =>
        `<button data-do="node:${i}" style="left:${x}%;top:${y}%" class="pin ${path.includes(i) ? 'visited' : ''} ${i === j ? 'here' : ''} ${i === target ? 'selected' : ''} ${type}" ${access.includes(i) ? '' : 'disabled'} data-tip="${nodeInfo(i)}">${icon(nodeIcons[type], nodeInfo(i))}<b>${i === j ? 'Вы здесь' : name}</b></button>`,
    )
    .join('');
  const e = soulsByNode[kind] ? encounter(chapter, kind, t.bonus) : null;
  return `<div class="line"><h1>${realms[chapter]}</h1><h3>${icon('soul')} ${t.souls}　${icon('chest', 'Добыча')} ${t.loot.length}　${icon('sword', 'Бонус атаки')} +${t.bonus}</h3>${btn(practice ? 'leave' : 'exit', practice ? 'Закончить тренировку' : 'Выйти с добычей')}</div>
 ${strip(t.team, t.hp)}
 <div class="world"><div class="chart">${landscape()}<svg class="roads">${links}</svg>${nodes}</div>
 <section class="destination"><small>Следующий шаг</small>${e ? pet(e.art) : icon(nodeIcons[kind], nodeInfo(target))}<h2>${e?.title || places[target][1]}</h2><p>${nodeInfo(target)}</p>
 ${e ? `<div>${icon('heart')} ${e.hp}　${icon('sword', 'Максимальный базовый урон')} до ${Math.max(...e.pattern.map((k) => Math.round(attacks[k][2] * e.scale)))}　${icon('wing')} ${12 + chapter}</div><div class="preview">${e.pattern.map((k) => icon(attacks[k][1], attacks[k][0] + ' · ' + attacks[k][3])).join('')}</div>` : ''}
 ${btn('visit:' + target, e ? 'Вступить в бой' : 'Перейти', 'gold wide')}</section></div>
 <small>Выбери узел на карте. Здоровье сохраняется между боями. ${t.note || ''}</small>`;
}
function visit(j: number, option = -1) {
  const t = session;
  if (view !== 'map' || !(places[t.node][4] as readonly number[]).includes(j)) return;
  const type = places[j][0];
  if ((type === 'altar' || type === 'event') && option < 0) {
    const altar = type === 'altar';
    return popup(
      `<h2>${places[j][1]}</h2>${btn('offer:' + j, altar ? '−12 HP каждому · +8 атаки до конца похода' : 'Вылечить 20 HP каждому', 'gold', altar && t.hp.some((h) => h && h <= 12))}${btn('rescue:' + j, altar ? 'Освободить пленников · +2 души' : 'Открыть клетку · +2 души')}`,
    );
  }
  t.node = j;
  t.path.push(j);
  t.note = '';
  site = 0;
  if (soulsByNode[type]) return beginFight(encounter(t.q, type, t.bonus));
  if (option === 1) {
    t.souls += 2;
    t.note = 'Две души спасены';
  } else if (type === 'chest') {
    t.loot.push(prize(chapter));
    t.ash++;
    t.note = 'В тайнике существо и пепел';
  } else if (type === 'altar') {
    t.bonus += 8;
    t.hp = t.hp.map((h) => (h ? h - 12 : 0));
    t.note = 'Атака отряда +8';
  } else {
    t.hp = t.hp.map((h, i) =>
      h && !active(t.team[i], 24)
        ? Math.min(t.team[i].v[0], h + (type === 'camp' ? Math.ceil(t.team[i].v[0] * 0.35) : 20))
        : h,
    );
    t.note = 'Отряд отдохнул';
  }
  render();
}
