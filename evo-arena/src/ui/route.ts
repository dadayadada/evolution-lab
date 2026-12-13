function value(v) {
  return isFinite(v) ? Math.floor(v / 1000) + ' душ · ' + (v % 1000) + ' HP' : 'Нет пути к победе';
}
let itinerary, editing, quiz, variants;
const rooms = ['Ворота', 'Костёр', 'Темница', 'Алтарь', 'Бастион', 'Колокольня'];
const entry = (s) => (!s.m && s.s !== 1 ? options({ ...s, h: 1 })[0].next : s);
const least = (s) => Math.min(...losses(entry(s)));
// Для фиксированного плана идём с конца. На выходе из боя возможны
// шесть сочетаний силы и метки. Дешевейшая победа не всегда выгодна дальше.
function trace(start, plan = itinerary) {
  const memo = new Map(),
    max = book[hero].v[0];
  function back(s) {
    if (s.s === 6) return { need: 1, rows: [], souls: 0, finish: s.h };
    const key = [s.s, s.alt, s.ward, s.e, s.k, s.b, s.h].join('/');
    if (memo.has(key)) return memo.get(key);
    const index = s.m ? 0 : plan[s.s],
      choice = s.m ? null : options({ ...s, h: 1 })[index];
    const a = choice ? choice.next : s,
      fight = !!a.m,
      heal = s.s === 1 && !index ? campHP() : 0;
    let bestRow;
    function consider(t, cost) {
      t = { ...t, h: s.h <= 0 ? 0 : Math.max(0, Math.min(max, s.h + heal - cost)) };
      const tail = back(t),
        need = heal ? Math.max(1, tail.need - heal) : cost + tail.need;
      const row = {
        s,
        index,
        cost,
        heal,
        battle: fight ? a : null,
        after: tail.need,
        need,
        t,
        fight,
        min: fight ? least(a) : 0,
      };
      // При полном лечении часть HP теряется. Приоритет у запаса на финише.
      const weight = -tail.finish * 100000 + need + 10000 * (tail.blocked || tail.need > max ? 1 : 0);
      if (
        !bestRow ||
        weight < bestRow.weight ||
        (weight === bestRow.weight && cost < bestRow.rows[0].cost)
      )
        bestRow = {
          weight,
          finish: tail.finish,
          blocked: tail.blocked || tail.need > max,
          need,
          rows: [row, ...tail.rows],
          souls: tail.souls + (fight ? enemy(a)[5] : a.r - s.r),
        };
    }
    if (!fight) consider(a, choice.cost || 0);
    else
      losses(a).forEach((cost, i) => {
        if (isFinite(cost))
          consider(
            {
              ...a,
              s: s.s + 1,
              alt: 0,
              m: 0,
              j: 0,
              last: 0,
              ail: 0,
              e: i >> 1,
              k: i % 2,
              r: s.r + enemy(a)[5],
            },
            cost,
          );
      });
    memo.set(key, bestRow);
    return bestRow;
  }
  const result = back(start);
  let hp = start.h;
  for (const row of result.rows) {
    row.hp = hp;
    hp = hp <= 0 ? 0 : Math.min(max, hp + row.heal - row.cost);
    row.left = Math.max(0, hp);
  }
  return { ...result, ok: hp > 0, end: Math.max(0, hp) };
}
const supply = (t) =>
  'Сила ' +
  t.e +
  (t.ward ? ' · оберег' : '') +
  (t.k ? ' · метка' : '') +
  (t.b ? ' · атака +' + t.b : '');
function routeHint(s) {
  const z = trace(s),
    r = z.rows[0],
    margin = s.h - z.need;
  return (
    '<div class="budget">' +
    (z.ok
      ? 'Допустимая потеря сверх плана сейчас · <b>' + margin + ' HP</b>'
      : z.blocked
        ? 'Для одной из комнат нужно больше HP, чем есть у спутника даже при полном здоровье.'
        : 'По плану не хватает <b>' + -margin + ' HP</b>') +
    (r.fight
      ? '<br>До конца боя минимум ' +
        r.min +
        ' HP. По плану потратишь ' +
        r.cost +
        ' HP и выйдешь с ' +
        r.t.e +
        ' ед. силы' +
        (r.t.k ? ' и меткой' : '') +
        '.'
      : '') +
    '</div>'
  );
}
let pinned = null;
function compareRoutes(z, result) {
  if (!pinned) return '';
  const old = trace(run, pinned),
    delta = (n) => (n > 0 ? '+' : '') + n;
  const changed = rooms.filter((_, i) => i >= run.s && pinned[i] !== itinerary[i]);
  return (
    '<div class="spread compareRoute"><div><b>План А · ' +
    result(old) +
    '</b>　' +
    (old.ok && z.ok
      ? 'Изменение · души ' + delta(z.souls - old.souls) + '　HP ' + delta(z.end - old.end)
      : 'Текущий план · ' + result(z)) +
    '<br><small>' +
    (changed.length
      ? 'Другие решения · ' + changed.join(', ')
      : 'Меняй решения ниже, чтобы сравнить с планом А.') +
    '</small></div><div class="flex">' +
    btn('restoreRoute', 'Вернуть А', 'tiny') +
    btn('unpin', 'Снять сравнение', 'tiny') +
    '</div></div>'
  );
}
function mapView() {
  const z = trace(run),
    q = chapter,
    first = !trail.length;
  const result = (x) =>
    x.ok
      ? run.r + x.souls + ' душ · ' + x.end + ' HP'
      : 'Срыв · ' + rooms[x.rows.find((r) => !r.left).s.s];
  return (
    '<div class="spread top"><div><div class="eyebrow">' +
    realms[q] +
    '　 /　 ' +
    tag(hero) +
    ' · ' +
    run.h +
    ' HP</div><h1>План похода</h1></div><div class="flex">' +
    btn('study', '✧ Око судьбы', 'gold') +
    btn(first ? 'home' : 'resume', first ? 'В крепость' : 'Вернуться в поход') +
    '</div></div>' +
    '<div class="stack"><div class="panel spread planBar"><div><h2>Прогноз · ' +
    result(z) +
    '</h2>' +
    routeHint(run) +
    '</div><div class="flex">' +
    (pinned ? '' : btn('pin', 'Запомнить план А')) +
    btn('resume', first ? 'Войти в район →' : 'Продолжить →', 'gold') +
    '</div></div>' +
    compareRoutes(z, result) +
    '<small>Читай сверху вниз. Выбери один путь в каждой строке. Нижняя строка варианта показывает финал, если заменить только этот шаг плана. Цель — спасти до 24 душ, затем сохранить больше HP.</small>' +
    '<div class="atlas">' +
    rooms
      .map((name, j) => {
        const r = z.rows.find((row) => row.s.s === j);
        if (!r) return '<div class="waypoint done">✓ ' + name + '</div>';
        const s = r.s,
          f = enemy(r.battle || s);
        const icon = j === 1 ? '♨' : j === 3 ? '✧' : j === 5 ? bossPet(q) : r.fight ? pet(f[4]) : '◇';
        const actions = s.m
          ? [{ title: 'Завершить бой', desc: f[0], next: s }]
          : options({ ...s, h: r.hp || 1 });
        return (
          '<section class="waypoint"><div class="stageName"><span>' +
          icon +
          '</span><div><b>0' +
          (j + 1) +
          '　' +
          name +
          '</b><small>' +
          r.hp +
          ' → ' +
          r.left +
          ' HP</small><small>' +
          supply(s) +
          '</small></div></div>' +
          actions
            .map((a, i) => {
              const selected = i === r.index,
                plan = itinerary.slice();
              plan[j] = i;
              const variant = selected ? z : trace(run, plan);
              const cost = a.next.m ? ' · от −' + least(a.next) + ' HP' : '';
              return btn(
                'path:' + (10 * j + i),
                '<b>' +
                  (selected ? '◆ ' : '◇ ') +
                  a.title +
                  '</b><small>' +
                  a.desc +
                  cost +
                  '</small><em class="' +
                  (variant.ok ? '' : 'bad') +
                  '">Финиш · ' +
                  result(variant) +
                  '</em>',
                'fork' + (selected ? ' chosen' : ''),
              );
            })
            .join('') +
          (j === 5
            ? '<div class="lastFoe"><b>' +
              elements[q][0] +
              ' · ' +
              elements[q][3] +
              '</b><small>' +
              elements[q][4] +
              '</small><small>' +
              (s.ward ? 'Оберег действует' : 'Без оберега') +
              ' · ' +
              f[1] +
              ' HP · атака ' +
              f[2] +
              '</small></div>'
            : '') +
          '</section>'
        );
      })
      .join('') +
    '</div>' +
    '<small>«От» — минимальная потеря HP в отдельном бою. План учитывает силу и метку на выходе. Иногда стоит пожертвовать здоровьем ради следующей комнаты. Бои ручные, карту можно открыть снова.</small></div>'
  );
}
