function charter() {
  return `<details class="rules"><summary>Устав Тактика · метод Беллмана</summary><p>Цель Тактика — победа в трёх залах. При невозможности победить Тактик ищет безопасный отход. Он не учитывает стойкость, эссенцию и редкость генов.</p><p>Перед каждым залом алгоритм сравнивает всех троих. Для каждой победы он проверяет, как оставшееся здоровье изменит следующие дуэли. HP между залами не восстанавливается. Эффекты и разовые приёмы обновляются. Один боец может выйти повторно.</p><p>При победе и безопасном отходе каждый пройденный зал даёт 1000 баллов. К ним прибавляются суммарные HP всей тройки в конце похода. При отходе вместо завершения добавляется 200 и оставшиеся HP, при поражении весь поход оценивается в −1. При равной ценности бойцов учитывается порядок в отряде.</p></details>`;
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
       open ? 'prepare' : 'scout:'+i,
       `${art}<small>0${i + 1}　·　${elements[i][0]}</small><strong>${name}</strong>
 <span class="stops">${phases
   .map((phase, j) => {
     const r = i * 3 + j;
     return `<span class="${r < db.round ? 'cleared' : r === db.round ? 'current' : ''}">${r < db.round ? '✓' : r === db.round ? '◆' : '◇'} ${phase}</span>`;
   })
   .join('')}</span>
 <span class="districtFoot">${passed ? 'Пройдено · разведка' : open ? 'Собрать отряд →' : 'Разведка →'}</span>`,
       'district ' + (open ? 'active' : ''),
       false,
     );
   })
   .join('')}</div>
 ${btn(
   'population',
   `<span class="headcount">${party()
     .map((p) => pet(p.n))
     .join(
       '',
     )}</span><span><b>Популяция · ${db.list.length}</b><br>В отряде · ${party().length} / 3</span><span>Выбрать тройку →</span>`,
   'barracks',
 )}`;
}
function population() {
  if (db.ended) return ending();
  return `<div class="line"><h1>Крепость</h1>${btn('prepare', realms[chapter] + ' →', 'gold')}</div>${squadPanel(false)}`;
}
function prepare() {
  if (db.ended) return ending();
  return `<div class="line">${btn('home', '← Карта')}<h2>${realms[chapter]}</h2><small>${chapter===0?'Тренировка · стойкость не расходуется':'Три дуэли · остаток HP переносится между залами'}</small></div>
  ${roomsPreview(chapter)}${squadPanel(true)}`;
}
function scout(q:number) {
  popup(`<h2>${realms[q]} · разведка</h2>
  <p>${q>chapter?'Сначала пройди район «'+realms[q-1]+'».':'Район пройден.'} Изучи очередь ходов и особенности противников.</p>
  ${roomsPreview(q)}
  ${q===3?msg('Божественная сила пробуждается у потомка с Огненной кровью и Вечной мерзлотой. Перед походом включи её в геноме.'):''}`);
}
function roomsPreview(q:number) {
  return `<div class="rooms3">${[0, 1, 2]
    .map((j) => {
      const e = enemyAt(3*q + j);
      return `<article><div>${pet(e.art)}<small>${j + 1} · ${phases[j]}　${e.hp} HP</small><h3>${e.title}</h3></div>
    <div class="intent">${e.pattern.map((k, i) => `<span data-tip="${i + 1}. ${attacks[k][0]} · ${attacks[k][4]}">${icon(attacks[k][1])}${k === 15 ? '+' + restHP(e.hp) : attacks[k][2] ? strikeLabel(k,Math.round(attacks[k][2] * e.scale)) : ''}</span>`).join('')}</div>
    <details ${e.boss && q ? 'open' : ''}><summary>Особенности · ${e.pattern.length} ходов</summary>${threat(e)}</details></article>`;
    })
    .join('')}</div>`;
}
function squadPanel(battle: boolean) {
  return `<div class="line"><h2>Отряд · ${party().length}/3</h2><div>${db.round?btn('coven','К селекции'):'<small>Селекция откроется после победы</small>'}${battle ? btn('plan', 'В подземелье →', 'gold', party().length !== 3) : ''}</div></div>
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
 <p>Нажми на карточку, чтобы добавить или убрать бойца. Порядок выбора решает ничьи.</p>
 ${chapter>0 && party().length===3 && !party().some(p=>active(p,chapter)) ? msg('В отряде нет активного признака «'+features[chapter]+'». '+threat(enemyAt(3*chapter+2))) : ''}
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
    victory = t.type === 'Победа';
  const art = victory
    ? t.team
        .filter((_, i) => t.hp[i])
        .map((p) => pet(p.n))
        .join('')
    : pet(t.enemy.art);
  const next = db.ended
      ? 'Итоги кампании'
      : victory
        ? db.round % 3 === 0
          ? 'Карта похода →'
          : 'Следующий бой →'
        : 'Сменить состав →';
  return `<section class="ending ${victory ? 'victory' : t.type === 'Отступление' ? 'escape' : 'defeat'}">${landscape()}
 <div class="resultText"><small>ПОДЗЕМЕЛЬЕ ${t.q + 1} / 4 · ${realms[t.q]}</small><h1>${t.type}</h1><p>${t.cost ? 'Потеря стойкости · ' + t.cost : t.resolveChange ? 'Стойкость +1' : 'Стойкость сохранена'}　/　Стойкость ${t.remaining}/3${t.essenceGain?'　·　Эссенция крови +'+t.essenceGain:''}</p>
 <b>${
   t.ending ||
   (t.round===0 && !victory ? 'Тренировка · попробуй другой состав' : 'Все бойцы доступны')
 }</b></div><div class="resultArt">${art}</div></section>
 <div class="line"><h2>${t.loot.length && victory ? 'Новые основатели' : t.loot.length ? 'Подкрепление' : 'Итог битвы'}</h2>${btn('continue', next, 'gold')}</div>
 <div class="arrivals">${t.loot.map((p) => `<div>${pet(p.n)}<div>${identity(p)}<br>${classLabel(p)}<br>${traitsOf(p)}</div></div>`).join('')}</div>
 <section>${t.legacy?msg('Архив предыдущей версии боевой системы. Повторный расчёт недоступен.'):''}<h2>Разбор Тактика · J = ${t.score}</h2>${lossReport(t)}${forecastResult(t)}
 ${routePanel(t.team, t.battles)}
 <h3>Кому доверить зал?</h3><p>Баллы учитывают весь оставшийся путь. Галочкой отмечен выбранный боец.</p>
 ${table(
   [
     'Противник',
     'HP на входе',
     ...t.team.map((p, i) => i + 1 + '. ' + identity(p) + ' · ' + classes[skill(p)][0]),
   ],
   t.battles.map((b) => [
     b.enemy.title, b.before.join(' / '),
     ...b.options.map((v, i) => (b.slot === i ? '✓ ' : '') + v),
   ]),
 )}
 ${t.local>=0 && t.greedy!==undefined ? table(['Первый зал','Дуэлянт','Потеря HP','Итог похода','J'],[
   ['Минимум потерь сразу',identity(t.team[t.greedy]),t.greedyLoss,t.local>=3000?'Победа':'Отступление',t.local],
   ['План Тактика',identity(t.team[t.battles[0].slot]),t.battles[0].before[t.battles[0].slot]-t.battles[0].policy.final.hp[0],t.type,t.score]
 ]) : ''}
 ${experiments(t)}${charter()}${t.battles.map((b, i) => strategyReview({ ...t, team: [t.team[b.slot]] }, b, i)).join('')}</section>`;
}
function historyView() {
  return `${predictionStats()}<div class="line"><h1>Хроника</h1>${btn('journal', 'Родословные и отбор')}</div>
 ${
   db.history.length
     ? table(
         ['Поход', 'Район', 'Отряд', 'Исход', ''],
         db.history.map((t, i) => [
           db.history.length - i,
           realms[t.q],
           t.team.map(identity).join(', '),
           t.type,
           btn('review:' + i, 'Разбор'),
         ]),
       )
     : msg('После первого боя здесь появятся приказы Беллмана и альтернативные исходы.')
 }`;
}

const guesses=['Победа','Отступление','Поражение'];
const changes=['Во втором зале','В третьем зале','Без смены'];
function forecastForm(t) {
  const field=(key,label,items)=>'<label>'+label+pick(key,['Не указывать',...items])+'</label>';
  return `<section class="predict"><h3>Твой прогноз <small> · по желанию</small></h3>
    <p>Сверь догадку с решением Тактика после похода. Прогноз не влияет на действия отряда.</p>
    <div class="fields">${field('guessEnd','Исход',guesses)}
    ${field('guessFirst','Кто выйдет первым',t.roster.map((p,i)=>(i+1)+'. '+identity(p)))}
    ${field('guessSwitch','Первая смена бойца',changes)}
    ${field('guessKey','Решающий зал',phases)}</div></section>`;
}
function firstChange(t) {
  const j=t.battles.findIndex(b=>b.slot!==t.battles[0].slot);
  return j<0 ? 2 : j-1;
}
function forecastResult(t) {
  const f=t.forecast;
  if(!f || f.every(v=>v<0)) return '';
  const names=t.team.map((p,i)=>(i+1)+'. '+identity(p));
  const result=[guesses.indexOf(t.type), t.battles[0].slot, firstChange(t)];
  const rows=[guesses,names,changes].flatMap((a,i)=>f[i]<0 ? [] :
    [[['Исход','Первый боец','Первая смена'][i],a[f[i]],a[result[i]],f[i]===result[i]?'✓':'×']]);
  return '<h3>Твой прогноз</h3>'+(rows.length?table(['Событие','Прогноз','Факт','Совпадение'],rows):'')+
    (f[3]>=0?'<p>Решающим ты назвал зал «'+phases[f[3]]+'». Сравни варианты назначения в таблице ниже.</p>':'');
}
function predictionStats() {
  const rows=realms.flatMap((name,q)=>{
    const attempts=db.history.filter(t=>t.q===q && t.forecast?.[0]>=0 && t.forecast[2]>=0);
    const n=attempts.length;
    const matches=attempts.filter(t=>guesses[t.forecast[0]]===t.type && firstChange(t)===t.forecast[2]).length;
    return n?[[name,matches+' / '+n,Math.round(100*matches/n)+'%']]:[];
  });
  return rows.length?'<details class="rules"><summary>Точность прогнозов по районам</summary><p>Засчитываются походы, где указаны и исход, и первая смена бойца. Для успеха должны совпасть оба.</p>'+table(['Район','Совпадения','Точность'],rows)+'</details>':'';
}
function lossReport(t) {
  const last=t.battles.at(-1);
  const reason=t.type==='Победа'?'Все три зала пройдены.':
    t.type==='Отступление'?'Тактик выбрал отход в зале «'+last.enemy.title+'». Продолжение не давало победы в районе.':
    last.policy.final.hp[0]?'Закончились ходы. Катаклизм завершил дуэль.':'Боец потерял всё здоровье.';
  return '<p>'+reason+' Следующий поход каждый боец начинает с полным здоровьем.</p>'+
    table(['Участник','HP на входе','Осталось','Потеря'],t.team.map((p,i)=>[
      (i+1)+'. '+identity(p),p.v[0],t.hp[i],p.v[0]-t.hp[i]]));
}
