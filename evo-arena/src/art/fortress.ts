function landscape(chapterIndex = chapter) {
  let seed = 668 + chapterIndex * 9 + 0,
    rand = (n) => {
      seed = (seed * 16807) % 2147483647;
      return seed % n | 0;
    };
  let out =
    '<svg class="keep" viewBox="0 0 960 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#110f19"/><stop offset=".54" stop-color="' +
    ['#a64f41', '#4f7592', '#8a3853', '#3b7075'][chapterIndex] +
    '"/><stop offset="1" stop-color="#181720"/></linearGradient><radialGradient id="haze"><stop stop-color="#ffc58a" stop-opacity=".85"/><stop offset="1" stop-color="#da7552" stop-opacity="0"/></radialGradient></defs><rect width="960" height="320" fill="url(#sky)"/><circle cx="613" cy="111" r="189" fill="url(#haze)"/><circle cx="613" cy="111" r="70" fill="#ffcc93"/><circle cx="628" cy="100" r="63" fill="#492b35" opacity=".92"/>';
  const rect = (x, y, w, h, c) =>
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>';
  for (let i = 0; i < 130; i++) out += rect(rand(960), rand(158), 1 + rand(2), 1, '#ffecbb88');
  for (let i = 0; i < 42; i++) out += rect(rand(940), 80 + rand(140), rand(280), rand(7), '#c695881c');
  for (let j = 0; j < 3; j++) {
    let d = 'M0 320';
    for (let x = 0; x <= 980; x += 20)
      d += 'L' + x + ' ' + Math.round(174 + 35 * j + Math.sin(x * 0.018 + j) * 29 - rand(37));
    out += '<path d="' + d + 'V320Z" fill="' + ['#492f3dcc', '#2d2130dd', '#141622'][j] + '"/>';
  }
  for (let i = 0; i < 23; i++) {
    let x = 370 + rand(492),
      w = 12 + rand(38),
      y = 75 + rand(124) - Math.round(45 * Math.cos((x - 720) * 0.017)),
      h = 22 + rand(46);
    out +=
      rect(x, y, w, 268 - y, '#16141e') +
      '<path d="M' +
      (x - 4) +
      ' ' +
      y +
      'l' +
      (w / 2 + 4) +
      ' -' +
      h +
      ' ' +
      (w / 2 + 4) +
      ' ' +
      h +
      'Z" fill="#16141e"/>' +
      rect(x + w / 2, y - h - 15, 1, 29, '#171520') +
      rect(x, y, 3, 242 - y, '#46303a');
    for (let j = 0; j < 5; j++)
      out += rect(x + 5 + rand(w - 8), y + rand(65), 2, 7 + rand(12), rand(3) ? '#291f2a' : '#d4825099');
  }
  for (let x = 0; x < 960; x += 21) {
    let y = 193 + rand(55);
    out +=
      '<path d="M' +
      x +
      ' 286v-35l-18 5 13-27 -12 3 19 -' +
      (259 - y) +
      ' 17 ' +
      (259 - y) +
      ' -10 1 17 26 -18 -6 1 37Z" fill="#10111a"/>';
  }
  out += rect(0, 262, 960, 64, '#111119');
  for (let i = 0; i < 190; i++) out += rect(rand(960), 263 + rand(56), rand(45), 1 + rand(4), '#26212b');
  for (let i = 0; i < 90; i++) out += rect(rand(960), 150 + rand(155), 1 + rand(3), 2, '#ee945799');

  if (view === 'home' && chapterIndex === 2) {
    for (let i = 0; i < 960; i += 68) out += rect(i, 0, 7, 260, '#100d17aa');
    for (let i of [25, 118]) out += rect(0, i, 960, 9, '#17121bdd');
  }
  if (view === 'home' && chapterIndex === 3) {
    for (let x of [70, 380, 690]) {
      out +=
        '<path d="M' +
        x +
        ' 276v-152q0 -79 100 -117q100 38 100 117v152" fill="none" stroke="#18131c" stroke-width="31"/>';
    }
    out +=
      '<path d="M480 0V55M423 132H537L522 118 516 77Q480 34 444 77L438 118Z" stroke="#d4ae69" stroke-width="3" fill="#46332a"/><circle cx="480" cy="142" r="9" fill="#dcbd87"/>';
  }
  return out + '</svg>';
}
