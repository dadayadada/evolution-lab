function charter() {
  return `<details class="rules"><summary>Почему Беллман выбирает этого бойца?</summary><p>Перед каждым залом алгоритм сравнивает всех троих. Для каждой победы он проверяет, как оставшееся здоровье изменит следующие дуэли. HP между залами не восстанавливается. Сила, эффекты и разовые приёмы обновляются. Один боец может выйти повторно.</p><p>Каждый пройденный зал даёт 1000 баллов. К ним прибавляются суммарные HP всей тройки в конце похода. При отходе вместо завершения добавляется 200 и оставшиеся HP, при поражении вычитается 1 без бонуса HP. При равной ценности бойцов учитывается порядок в отряде.</p></details>`;
}
function home() {
  if (db.ended) return ending();
  return `<div class="line"><h1>Карта похода</h1><small>Победы　${db.round} / 12</small></div>
 <div class="atlas">${realms
   .map((name, i) => {
     const open = i === chapter,
       passed = i < chapter;
     const art = landscape(i).replace(/(id="|url\(#)(sky|haze)/g, '$1$2-' + i);
     return btn(
       open ? 'prepare' : 'locked',
       `${art}<small>0${i + 1}　·　${elements[i][0]}</small><strong>${name}</strong>
 <span class="stops">${phases
   .map((phase, j) => {
     const r = i * 3 + j;
     return `<span class="${r < db.round ? 'cleared' : r === db.round ? 'current' : ''}">${r < db.round ? '✓' : r === db.round ? '◆' : '◇'} ${phase}</span>`;
   })
   .join('')}</span>
 <span class="districtFoot">${passed ? 'Пройдено' : open ? 'Собрать отряд →' : 'Закрыто · пройди «' + realms[i - 1] + '»'}</span>`,
       'district ' + (open ? 'active' : ''),
       !open,
     );
   })
   .join('')}</div>
 ${btn(
   'population',
   `<span class="headcount">${party()
     .map((p) => pet(p.n))
     .join(
       '',
     )}</span><span><b>Популяция · ${db.list.length}/24</b><br>В строю ${ready().length}　·　Ранены ${db.list.length - ready().length}</span><span>Выбрать тройку →</span>`,
   'barracks',
 )}`;
}
function population() {
  if (db.ended) return ending();
  return `<div class="line"><h1>Крепость</h1>${btn('prepare', realms[chapter] + ' →', 'gold')}</div>${squadPanel(false)}`;
}
function prepare() {
  if (db.ended) return ending();
  return `<div class="line">${btn('home', '← Карта')}<h2>${realms[chapter]}</h2><small>Три дуэли · без лечения между залами</small></div>
  <div class="rooms3">${[0, 1, 2]
    .map((j) => {
      const e = enemyAt(db.round + j);
      return `<article><div>${pet(e.art)}<small>${j + 1} · ${phases[j]}　${e.hp} HP</small><h3>${e.title}</h3></div>
    <div class="intent">${e.pattern.map((k, i) => `<span data-tip="${i + 1}. ${attacks[k][0]} · ${attacks[k][4]}">${icon(attacks[k][1])}${k === 15 ? '+' + restHP(e.hp) : Math.round(attacks[k][2] * e.scale) || ''}</span>`).join('')}</div>
    <details><summary>Особенности · ${e.pattern.length} ходов</summary>${threat(e)}</details></article>`;
    })
    .join('')}</div>${squadPanel(true)}`;
}
function squadPanel(battle: boolean) {
  return `<div class="line"><h2>Отряд · ${party().length}/3</h2><div>${btn('coven', 'К селекции')}${battle ? btn('plan', 'В подземелье →', 'gold', party().length !== 3) : ''}</div></div>
 <div class="squadRow">${[0, 1, 2]
   .map((i) => {
     const p = party()[i];
     return p
       ? btn(
           'hero:' + p.uid,
           pet(p.n) +
             `<div><b>${identity(p)}</b><br>${classLabel(p, true)}${stats(p)}</div><span>×</span>`,
         )
       : '<div class="emptySlot">Выбери бойца ниже</div>';
   })
   .join('')}</div>
 <p>Нажми на карточку, чтобы добавить, снять или заменить бойца. Беллман сам распределит дуэли.</p>
 ${lesson()}${roster('team')}${charter()}`;
}
function routePanel(team: Creature[], battles: any[]) {
  return `<div class="matchups">${[0, 1, 2]
    .map((j) => {
      const b = battles[j];
      if (!b) return `<div><small>${phases[j]}</small><br>Не достигнут</div>`;
      const p = team[b.slot],
        f = b.policy.final;
      return `<div>${pet(p.n)}<small>${j + 1} · ${b.enemy.title}</small><br>${classIcon(p)} <b>${identity(p)}</b> · ${b.before[b.slot]} → ${f.outcome === 'Поражение' ? 0 : f.hp[0]} HP${f.outcome === 'Победа' ? '' : ' · ' + f.outcome}</div>`;
    })
    .join('')}</div>`;
}
function ending() {
  return `<section class="prologue">${landscape()}<div><small>КОНЕЦ КАМПАНИИ</small><h1>${db.ended}</h1>
 <p>Победы · ${db.round}/12　 Скрещивания · ${db.journal.length}　 Старшее поколение · ${Math.max(...db.list.map((p) => p.gen))}</p>
 ${btn('reset', 'Новая кампания', 'gold')}${btn('history', 'Хроника')}</div></section>${roster('archive')}`;
}
function report() {
  const t = session,
    b = t.battles[0],
    victory = t.type === 'Победа';
  const art = victory
    ? t.team
        .filter((_, i) => t.hp[i])
        .map((p) => pet(p.n))
        .join('')
    : pet(t.enemy.art);
  const next = db.pending.length
    ? 'Разобрать пополнение'
    : db.ended
      ? 'Итоги кампании'
      : victory
        ? db.round % 3 === 0
          ? 'Карта похода →'
          : 'Следующий бой →'
        : 'Сменить состав →';
  return `<section class="ending ${victory ? 'victory' : t.cost === 1 ? 'escape' : 'defeat'}">${landscape()}
 <div class="resultText"><small>ПОДЗЕМЕЛЬЕ ${t.q + 1} / 4 · ${realms[t.q]}</small><h1>${t.type}</h1><p>${t.cost ? 'Потеря стойкости · ' + t.cost : 'Пополнение · ' + t.loot.length}　/　Стойкость ${t.remaining}/3${t.essenceGain?'　·　Эссенция крови +'+t.essenceGain:''}</p>
 <b>${
   t.ending ||
   (t.injuries.length
     ? 'Пропустят поход · ' +
       t.team
         .filter((p) => t.injuries.includes(p.uid))
         .map(identity)
         .join(', ')
     : 'Все в строю')
 }</b></div><div class="resultArt">${art}</div></section>
 <div class="line"><h2>${t.type === 'Победа' ? 'Новые основатели' : t.loot.length ? 'Подкрепление' : 'Итог битвы'}</h2>${btn('continue', next, 'gold')}</div>
 <div class="arrivals">${t.loot.map((p) => `<div>${pet(p.n)}<div>${identity(p)}<br>${classLabel(p)}<br>${traitsOf(p)}</div></div>`).join('')}</div>
 <section><h2>Разбор Беллмана</h2><p>${t.team.map((p, i) => identity(p) + ' · ' + t.hp[i] + ' HP').join('　 /　 ')}</p>
 ${routePanel(t.team, t.battles)}
 <h3>Кому доверить зал?</h3><p>Баллы учитывают весь оставшийся путь. Галочкой отмечен выбранный боец.</p>
 ${table(
   [
     'Противник',
     ...t.team.map((p, i) => i + 1 + '. ' + identity(p) + ' · ' + classes[skill(p)][0]),
   ],
   t.battles.map((b) => [
     b.enemy.title,
     ...b.options.map((v, i) => (b.slot === i ? '✓ ' : '') + v),
   ]),
 )}
 ${swapExperiment(t)}${charter()}${t.battles.map((b, i) => strategyReview({ ...t, team: [t.team[b.slot]] }, b, i)).join('')}</section>`;
}
function historyView() {
  return `<div class="line"><h1>Хроника</h1>${btn('journal', 'Родословные и отбор')}</div>
 ${
   db.history.length
     ? table(
         ['Поход', 'Район', 'Отряд', 'Исход', ''],
         db.history.map((t, i) => [
           t.q + 1,
           realms[t.q],
           t.team.map(identity).join(', '),
           t.type,
           btn('review:' + i, 'Разбор'),
         ]),
       )
     : msg('После первого боя здесь появятся приказы Беллмана и альтернативные исходы.')
 }`;
}
