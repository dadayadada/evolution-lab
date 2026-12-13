function branchHint(s, i) {
  const plan = itinerary.slice();
  plan[s.s] = i;
  const z = trace(s, plan),
    row = z.rows[0];
  return (
    '<small class="cost">' +
    (row.fight ? 'Потеря от ' + row.min + ' HP · ' : '') +
    (z.ok ? 'Финиш по плану: ' + (s.r + z.souls) + ' душ · ' + z.end + ' HP' : 'Этот план не пройдёт') +
    '</small>'
  );
}
function moveCards(s, moves, now) {
  const types = ['Удар', 'Стойка', 'Печать', 'Кровавый обет'];
  return (s.m ? [1, 2, 3, 4] : moves.map((_, i) => i))
    .map((code) => {
      let i = s.m ? moves.findIndex((a) => a.id === code) : code,
        a = moves[i];
      if (!a)
        return (
          '<button disabled class="pick cool"><b>' +
          types[code - 1] +
          '</b><small>' +
          (s.last === code ? 'Восстановление · 1 ход' : 'Нужно силы: ' + (code === 3 ? 1 : 2)) +
          '</small></button>'
        );
      let v = advice ? solve(a.next) : 0,
        good = advice && isFinite(v) && v === now;
      return btn(
        'act:' + i,
        '<b>' +
          (!s.m && itinerary[s.s] === i ? '◆ ' : '') +
          a.title +
          '</b>' +
          (a.note ? '<em>' + a.note + ' · сила ' + s.e + ' → ' + a.next.e + '</em>' : '') +
          '<small>' +
          a.desc +
          '</small>' +
          (!s.m ? branchHint(s, i) : '') +
          (advice ? '<small>Итог: ' + value(v) + '</small>' : ''),
        good ? 'pick best' : 'pick',
      );
    })
    .join('');
}
function incoming(s) {
  const [title, damage, key] = intent(s),
    f = enemy(s);
  const later = { ...s, j: (s.j + 1) % 4 };
  const tip = [
    'Удар даст силу. Стойка подготовит метку.',
    'Контрудар отражает 82% урона. Печать отменит ответ.',
    'Враг не отвечает. Время накопить силу или потратить её.',
    'Кожа ослабляет удар, но уязвима к печати.',
    chapter < 3 && matchup(book[hero]) === 1
      ? 'Мутация блокирует эффект стихии. Сам удар наносит урон.'
      : elements[chapter][4],
  ][key];
  let statuses = [];
  if (s.k) statuses.push('Метка: +40% к атаке');
  if (s.ail)
    statuses.push(
      (chapter === 0 ? 'Ожог' : 'Яд') +
        ': −' +
        Math.ceil(f[2] * (chapter === 0 ? 0.45 : 0.24)) +
        ' HP · стойка очищает',
    );
  if (book[hero].power === 'venom' && s.last === 1) statuses.push('Отравлен враг: +40% к атаке');
  return (
    '<div class="forecast"><div class="spread"><b>Сейчас · ' +
    title +
    ' · ' +
    damage +
    ' урона до защиты</b><small>Следом · ' +
    intent(later)[0] +
    ' · ' +
    intent(later)[1] +
    ' урона</small></div><p>' +
    tip +
    '</p>' +
    (statuses.length ? '<strong>' + statuses.join(' · ') + '</strong>' : '') +
    '</div>'
  );
}

// Награды за комнаты сохраняются сразу. Отмена хода не создаёт вторую награду.
