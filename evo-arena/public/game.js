// Стихия i имеет преимущество против (i + 1) mod 4.
const elements = ['Огонь', 'Кислота', 'Камень', 'Вода'];
const species = ['Волк', 'Медведь', 'Лиса', 'Орёл', 'Змея', 'Паук', 'Рысь', 'Филин'];
const colors = ['#ff946b', '#b6d870', '#eac285', '#78c5ee'];
const LIMIT = 10;
const weight = (p, k) => Math.max(1, Math.round(p / (10 * k)));
function beast(id, kind, gene, hidden, hp, atk, k, parents = [], gen = 0) {
    const power = hp + 2 * atk;
    return { id, kind, gene, hidden, power, w: weight(power, k), k, hp, atk, parents, gen, uses: 2 };
}
const enemy = [
    beast(11, 0, 3, 3, 29, 18, 1.08), beast(12, 1, 1, 1, 32, 13, 1.16),
    beast(13, 2, 1, 1, 25, 15, 1.1), beast(14, 3, 0, 0, 22, 11, 1.1),
    beast(15, 4, 3, 3, 19, 10, 1.23), beast(16, 5, 2, 2, 7, 3, .85)
];
function founders() {
    return [beast(1, 0, 0, 1, 26, 15, .94), beast(2, 1, 2, 3, 25, 9, .95),
        beast(3, 2, 1, 0, 19, 10, .99), beast(4, 3, 3, 2, 23, 14, .91),
        beast(5, 4, 0, 3, 17, 9, .88), beast(6, 5, 3, 0, 14, 7, 1.02)];
}
const mass = (group) => group.reduce((n, x) => n + x.w, 0);
const strength = (group) => group.reduce((n, x) => n + x.power, 0);
function affinity(a, b) { return (a + 1) % 4 === b ? 1 : (b + 1) % 4 === a ? -1 : 0; }
function bonus(p, foes) {
    return Math.max(-40, Math.min(40, 5 * foes.reduce((s, f) => s + affinity(p.gene, f.gene), 0)));
}
// Все вычисления боя в сотых долях, без ошибок округления на границе победы.
const force = (team, foes) => team.reduce((v, p) => v + p.power * (100 + bonus(p, foes)), 0);
function clash(team, foes) {
    const ours = force(team, foes), theirs = force(foes, team);
    return { ours, theirs, win: ours >= theirs };
}
function better(a, b) {
    if (a.value !== b.value)
        return a.value > b.value;
    if (a.weight !== b.weight)
        return a.weight < b.weight;
    if (a.ids.length !== b.ids.length)
        return a.ids.length < b.ids.length;
    for (let i = 0; i < a.ids.length; i++)
        if (a.ids[i] !== b.ids[i])
            return a.ids[i] < b.ids[i];
    return false;
}
// F(i,w) сравнивает два продолжения из предыдущей строки. Одна особь
// может попасть в решение только один раз. Стихии враг не учитывает.
function bellman(pool, limit) {
    const grid = [Array.from({ length: limit + 1 }, () => ({ value: 0, weight: 0, ids: [], take: false }))];
    for (const [j, p] of pool.entries()) {
        const row = [];
        for (let w = 0; w <= limit; w++) {
            let best = { ...grid[j][w], take: false };
            if (w >= p.w) {
                const prev = grid[j][w - p.w];
                const take = { value: prev.value + p.power, weight: prev.weight + p.w, ids: [...prev.ids, j], take: true };
                if (better(take, best))
                    best = take;
            }
            row.push(best);
        }
        grid.push(row);
    }
    let w = limit;
    const path = [], team = [];
    for (let i = pool.length; i > 0; i--) {
        path.push(i + '-' + w);
        if (grid[i][w].take) {
            team.unshift(pool[i - 1]);
            w -= pool[i - 1].w;
        }
    }
    path.push('0-' + w);
    return { grid, path, team };
}
function related(a, b) {
    return a.parents.includes(b.id) || b.parents.includes(a.id) || a.parents.some(id => b.parents.includes(id));
}
// Контролируемый кроссовер. По одной копии из каждого родителя.
// Геном первого определяет активную стихию, второй передаёт резервную.
function childOf(a, b, slot, hiddenA, hiddenB, mutation, defect) {
    if (a.id === b.id || !a.uses || !b.uses || slot < 0 || slot >= 2)
        throw Error('Недоступная пара');
    const hp = Math.round((a.hp + b.hp) / 2) + mutation;
    const atk = Math.round((a.atk + b.atk) / 2);
    const k = Math.min(1.25, Math.max(.85, Math.round((a.k + b.k) * 50) / 100 - (defect ? .15 : 0)));
    return beast(slot + 7, slot + 6, hiddenA ? a.hidden : a.gene, hiddenB ? b.hidden : b.gene, hp, atk, Number(k.toFixed(2)), [a.id, b.id], 1 + Math.max(a.gen, b.gen));
}
// Эталон после боя: бонус игрока аддитивен, но состав влияет и на
// силу врага. Для восьми карт проверяем все допустимые подмножества.
function reference(pool, foes) {
    let best = [], margin = -Infinity, total = 0, wins = 0;
    for (let m = 1; m < (1 << pool.length); m++) {
        const t = pool.filter((_, i) => m & (1 << i));
        if (mass(t) > LIMIT)
            continue;
        const c = clash(t, foes);
        total++;
        if (c.win)
            wins++;
        if (c.ours - c.theirs > margin) {
            margin = c.ours - c.theirs;
            best = t;
        }
    }
    return { best, margin, wins, total };
}
const icons = {
    flame: 'M12 2C14 9 21 9 20 16a8 8 0 0 1-16 0c0-4 3-7 5-9v5q5-4 3-10ZM9 20q-1-4 3-6 4 3 3 6',
    acid: 'M8 3h8M10 3v7L3 20q9 2 18 0l-7-10V3M7 14h10m-5 3h1',
    rock: 'M3 16 7 6l8-3 6 9-2 8H6ZM7 6l5 4 3-7m-3 7-2 9m2-9 9 2',
    drop: 'M12 2Q4 12 5 16a7 7 0 0 0 14 0Q20 12 12 2ZM8 15q0 3 3 3',
    dna: 'M5 2c0 11 14 9 14 20M19 2C19 13 5 11 5 22M6 5h12M9 9h6M9 15h6M6 19h12',
    bag: 'M4 20 7 8h10l3 12ZM9 6a3 3 0 1 1 6 0v2H9Z',
    blade: 'M3 21l6-6m-4-3 7 7M8 15 18 3l3-1-1 5-10 10M5 20l-1-1',
    shield: 'M12 2 3 5v6q0 7 9 11 9-4 9-11V5ZM12 6v11m-4-7h8',
    grid: 'M3 3h18v18H3ZM9 3v18m6-18v18M3 9h18M3 15h18',
    book: 'M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1ZM12 6v14',
    reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
    arrow: 'M3 12h17m-6-6 6 6-6 6', check: 'M4 12l5 5L20 6',
    eye: 'M2 12Q12 -3 22 12 12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    cross: 'M5 5l14 14M19 5 5 19', plus: 'M4 12h16M12 4v16',
    bell: 'M3 18h18q-3-3-3-9a6 6 0 0 0-12 0q0 6-3 9M9 20q3 4 6 0M12 1v2'
};
function icon(k) { return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`; }
function gene(g, mini = false) { return `<span class="gene" style="color:${colors[g]}" title="${elements[g]}">${icon(['flame', 'acid', 'rock', 'drop'][g])}${mini ? '' : elements[g]}</span>`; }
function scene() { return '<span class="land" aria-hidden="true"></span>'; }
// Общий атлас портретов 4 × 2. Независимые слои для рамки и изображения.
function portrait(p) {
    const col = p.kind % 4, row = Math.floor(p.kind / 4);
    return `<span class="animal" role="img" aria-label="${species[p.kind]}" style="--x:${col * 100 / 3}%;--y:${row * 100}%"></span>`;
}
// Время принадлежит текущему экрану. При пропуске, паузе или открытии
// справочника ход сцены синхронизирован с Web Animations.
let sceneFrame = 0, stopped = false, rate = 1;
const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function selectFeedback(key) {
    const b = document.querySelector('[data-k="' + key + '"]');
    if (!b)
        return;
    if (b.matches('[aria-pressed=true]')) {
        b.classList.add('justPicked');
        if (!quiet())
            b.animate([{ transform: 'scale(.96)' }, { transform: 'translateY(-7px) scale(1.035)' }, { transform: 'translateY(-3px)' }], 240);
    }
    if (b.matches(':focus-visible') || keyboardMode)
        b.focus({ preventScroll: true });
}
let keyboardMode = false;
document.addEventListener('keydown', () => keyboardMode = true);
document.addEventListener('pointerdown', () => keyboardMode = false);
let tipTimer;
function hideTip() {
    clearTimeout(tipTimer);
    $('cardTip')?.remove();
}
function inspectCard(el) {
    if (training())
        return;
    hideTip();
    tipTimer = window.setTimeout(() => {
        if (!el.isConnected || (!el.matches(':hover') && !el.matches(':focus-visible')))
            return;
        const [mode, id] = el.dataset.k.split(':');
        const p = mode === 'foe' ? enemy.find(b => b.id === +id) : byId(+id);
        if (!p)
            return;
        const tip = document.createElement('div');
        tip.id = 'cardTip';
        tip.innerHTML = `<strong>${nameOf(p)}</strong> · ${gene(p.gene)}
     <p>${icon('bag')} Вес ${p.w}　${icon('blade')} Сила ${p.power}</p>
     <p>Преимущество против · ${gene((p.gene + 1) % 4)}</p>
     <p>Уязвимость · ${gene((p.gene + 3) % 4)}</p>
     ${mode === 'foe' ? '<small>Клик — отметить прогноз</small>' : '<p>Скрытый ген · ' + gene(p.hidden) + '</p><small>HP ' + p.hp + ' · атака ' + p.atk + ' · метаболизм ' + p.k + '</small>'}
     ${el.classList.contains('dim') ? '<p>Не помещается в остаток снабжения</p>' : ''}`;
        (el.closest('dialog') || document.body).append(tip);
        const r = el.getBoundingClientRect();
        tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, r.x + (r.width - tip.offsetWidth) / 2)) + 'px';
        tip.style.top = (r.y > tip.offsetHeight + 12 ? r.y - tip.offsetHeight - 9 : r.bottom + 9) + 'px';
    }, 420);
}
document.addEventListener('pointerover', e => {
    const card = e.target.closest('.card');
    if (card && !card.contains(e.relatedTarget))
        inspectCard(card);
});
document.addEventListener('pointerout', e => {
    const card = e.target.closest('.card');
    if (card && !card.contains(e.relatedTarget))
        hideTip();
});
document.addEventListener('focusin', e => {
    const el = e.target.closest('.card');
    if (el && keyboardMode)
        inspectCard(el);
});
document.addEventListener('focusout', hideTip);
document.addEventListener('scroll', hideTip, true);
window.addEventListener('resize', hideTip);
const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scaleV = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dotV = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crossV = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normV = (v) => scaleV(v, 1 / (Math.hypot(...v) || 1));
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const curve = (n) => { n = clamp01(n); return n * n * (3 - 2 * n); };
const blend = (a, b, t) => a + (b - a) * t;
class Stage3D {
    canvas;
    ctx;
    w = 0;
    h = 0;
    scale = 0;
    tilt = .32;
    zoom = 1;
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.resize();
    }
    resize() {
        const pixel = Math.min(1.65, devicePixelRatio);
        this.w = this.canvas.clientWidth;
        this.h = this.canvas.clientHeight;
        this.canvas.width = Math.round(this.w * pixel);
        this.canvas.height = Math.round(this.h * pixel);
        this.ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
        this.scale = Math.min(this.h * .199, this.w / 13.7);
    }
    project([x, y, z]) {
        const d = z * .947 + y * this.tilt, k = this.scale * this.zoom * 20 / (20 - d);
        return [this.w / 2 + x * k, this.h * .721 + (z * this.tilt - y * .947) * k, d];
    }
    shadow(x, z, r) {
        const ctx = this.ctx, [u, v] = this.project([x, 0, z]);
        ctx.save();
        ctx.translate(u, v);
        ctx.scale(r * this.scale, .29 * r * this.scale);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, '#0a0909db');
        g.addColorStop(1, '#0a080700');
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
    }
}
class Knight {
    stage;
    x;
    z;
    direction;
    turn;
    fall;
    flash;
    faces = [];
    constructor(stage, x, z, direction, turn, fall, flash) {
        this.stage = stage;
        this.x = x;
        this.z = z;
        this.direction = direction;
        this.turn = turn;
        this.fall = fall;
        this.flash = flash;
    }
    // Отражение позы по оси движения сохраняет читаемость оружия обеих армий.
    world([u, y, v]) {
        const a = this.turn, c = Math.cos(a), s = Math.sin(a);
        const b = this.fall * 1.48;
        const h = u * Math.cos(b) - y * Math.sin(b);
        return [this.x + this.direction * (c * h - s * v), .03 + Math.max(0, y * Math.cos(b) + u * Math.sin(b)), this.z + s * h + c * v];
    }
    face(local, color, lit = true) {
        const points = local.map(p => this.world(p));
        const n = normV(crossV(vSub(points[1], points[0]), vSub(points[2], points[0])));
        // Двусторонние пластины. Нормаль ориентируем к камере.
        const dir = dotV(n, [-points[0][0] / 20, .32, 1]) < 0 ? -1 : 1;
        const key = dir * dotV(n, [-.48, .78, .39]);
        const rim = Math.max(0, dir * dotV(n, [.34, .88, -.3]));
        const shade = lit ? 0.46 + .56 * Math.max(0, key) + .46 * rim : 1;
        const spec = lit ? Math.pow(Math.max(0, key), 18) * 48 + rim ** 6 * 60 + this.flash * 80 : 0;
        const rgb = [16, 8, 0].map((shift, i) => Math.min(255, Math.round(((color >> shift) & 255) * shade + spec * [1, .82, .6][i]))).join(',');
        const ps = points.map(p => this.stage.project(p));
        this.faces.push({ points: ps, color: 'rgb(' + rgb + ')', depth: ps.reduce((s, p) => s + p[2], 0) / ps.length });
    }
    // Усечённый конус между двумя суставами, с овальным сечением.
    limb(a, b, r, t, col, ratio = 1, n = 7) {
        const axis = normV(vSub(b, a));
        const u = normV(crossV(axis, Math.abs(axis[2]) < .9 ? [0, 0, 1] : [1, 0, 0]));
        const v = crossV(axis, u);
        const ring = (p, q) => Array.from({ length: n }, (_, i) => {
            const f = (i + .5) * Math.PI * 2 / n;
            return vAdd(p, vAdd(scaleV(u, q * Math.cos(f)), scaleV(v, q * ratio * Math.sin(f))));
        });
        const lo = ring(a, r), hi = ring(b, t);
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            this.face([lo[i], lo[j], hi[j], hi[i]], col);
        }
        this.face(lo, col);
        this.face(hi, col);
    }
    draw() {
        const ctx = this.stage.ctx;
        ctx.lineWidth = .48;
        ctx.lineJoin = 'round';
        for (const f of this.faces.sort((a, b) => a.depth - b.depth)) {
            ctx.beginPath();
            for (const [x, y] of f.points)
                ctx.lineTo(x, y);
            ctx.closePath();
            ctx.fillStyle = ctx.strokeStyle = f.color;
            ctx.fill();
            ctx.stroke();
        }
    }
    build(side, time, run, stride, swing, hit, guard, heavy) {
        const steel = side ? 0xcb5041 : 0x4496bf, trim = 0xe6b762, iron = 0xa7b7bf, dark = 0x323445, leather = 0x513b36;
        const cloth = side ? 0x912732 : 0x1b546e;
        const body = Math.sin(time * 3) * .016 + Math.abs(Math.sin(stride)) * .066 * run - .075 * swing;
        const lean = run * .15 + .23 * swing - hit * .22;
        const hip = [0, .91 + body, 0], neck = [lean, 1.52 + body, 0];
        const chest = vAdd(hip, scaleV(vSub(neck, hip), .78));
        // Два звена ноги. Стопа описывает дугу только на фазе переноса.
        for (const sign of [-1, 1]) {
            const joint = vAdd(hip, [0, 0, .135 * sign]);
            const phase = stride + (sign > 0 ? 0 : Math.PI);
            const foot = [sign * (.22 + .12 * swing) * (1 - run) + Math.cos(phase) * .46 * run, .11 + Math.max(0, Math.sin(phase)) * .28 * run, sign * .205];
            const delta = vSub(foot, joint);
            const knee = vAdd(vAdd(joint, scaleV(delta, .52)), scaleV(normV(crossV([0, 0, 1], delta)), Math.sqrt(Math.max(.004, .46 ** 2 - dotV(delta, delta) / 4))));
            this.limb(joint, knee, .142, .105, dark);
            this.limb(foot, knee, .087, .13, steel);
            this.limb(vAdd(knee, [0, -.045, 0]), vAdd(knee, [0, .06, 0]), .135, .121, iron);
            this.limb(vAdd(foot, [-.065, -.028, 0]), vAdd(foot, [.18, -.045, 0]), .1, .073, leather, 1.16);
        }
        this.limb(vAdd(hip, [0, -.11, 0]), vAdd(hip, [0, .15, 0]), .24, .17, cloth, 1.38);
        this.limb(hip, chest, .19, .24, steel, 1.35, 9);
        this.limb(chest, neck, .24, .135, iron, 1.36);
        this.limb(vAdd(hip, [0, .038, 0]), vAdd(hip, [0, .106, 0]), .215, .218, leather, 1.36);
        this.limb(vAdd(chest, [0, -.05, 0]), chest, .249, .256, trim, 1.35);
        // Плащ из нескольких продольных складок.
        for (let j = 0; j < 5; j++) {
            const top = (i) => [lean - .13, neck[1] - .02, (i - 2.5) * .11];
            const hem = (i) => [-.45 - run * .41 + Math.sin(i * 3 + time * 5) * .06, .55 + run * .26 + body + Math.cos(i * 2) * .05, (i - 2.5) * .16];
            this.face([top(j), hem(j), hem(j + 1), top(j + 1)], j % 2 ? cloth : steel);
        }
        const head = (h) => [lean + .028, neck[1] + h, 0];
        this.limb(head(.01), head(.26), .146, .193, steel, 1, 10);
        this.limb(head(.255), head(.37), .19, .088, steel, 1, 10);
        this.limb(head(.16), head(.225), .194, .197, dark, 1, 10);
        this.limb(head(.225), head(.25), .202, .20, trim, 1, 10);
        this.limb(vAdd(head(.066), [.158, 0, 0]), vAdd(head(.25), [.19, 0, 0]), .025, .036, trim);
        this.limb(head(.345), vAdd(head(.49), [-.08, 0, 0]), .065, .047, trim);
        this.limb(vAdd(head(.48), [-.08, 0, 0]), vAdd(head(.42), [-.34, 0, 0]), .075, .008, cloth);
        for (const sign of [-1, 1]) {
            const sword = sign === 1, raise = sword ? swing : guard;
            const shoulder = vAdd(chest, [0, .06, sign * .32]);
            const elbow = vAdd(shoulder, [-.11 + .42 * raise, -.294 + .30 * raise, sign * .05]);
            const hand = vAdd(elbow, [.34, .06 + .09 * raise, -sign * .05]);
            this.limb(shoulder, elbow, .116, .085, dark);
            this.limb(elbow, hand, .105, .07, iron);
            this.limb(vAdd(shoulder, [0, -.096, 0]), vAdd(shoulder, [0, .10, 0]), .17 + heavy, .111, steel);
            this.limb(vAdd(shoulder, [0, -.108, 0]), vAdd(shoulder, [0, -.07, 0]), .176 + heavy, .17 + heavy, trim);
            this.limb(vAdd(hand, [-.07, 0, 0]), vAdd(hand, [.07, 0, 0]), .09, .076, leather);
            if (!sword) {
                const shield = vAdd(hand, [.1, 0, -.06]);
                this.limb(shield, vAdd(shield, [.08, 0, 0]), .315, .33, trim, 1, 10);
                this.limb(vAdd(shield, [.08, 0, 0]), vAdd(shield, [.155, 0, 0]), .296, .21, steel, 1, 10);
                this.limb(vAdd(shield, [.15, 0, 0]), vAdd(shield, [.225, 0, 0]), .094, .045, trim);
            }
            else {
                const angle = 1.15 - swing * 1.41 + .15 * Math.sin(time * 3) + .14 * run;
                const blade = (r) => vAdd(hand, [Math.cos(angle) * r, Math.sin(angle) * r, 0]);
                const cross = [-Math.sin(angle) * .152, Math.cos(angle) * .152, 0];
                this.limb(blade(-.19), blade(.14), .034, .036, trim);
                this.limb(vSub(blade(.13), cross), vAdd(blade(.13), cross), .035, .035, trim);
                this.limb(blade(.135), blade(.94), .073, .046, 0xd9e7f2, .45, 4);
                this.limb(blade(.94), blade(1.1), .046, .003, 0xffffff, .45, 4);
                this.face([blade(.15), vAdd(blade(.94), scaleV(cross, .24)), blade(1.1)], 0xe4f6ff, false);
            }
        }
    }
}
function battlefield(us, them) {
    const done = db.phase === 'end', result = clash(us, them);
    const scout = db.phase === 'scout' || db.phase === 'pause';
    const title = done ? (result.win ? 'Перевал удержан' : 'Оборона прорвана') : db.phase === 'pause' ? 'Судьба моста' : db.phase === 'reform' ? 'Враг меняет строй' : 'Бой на перевале';
    return `<div class="theatre"><div class="battleTop"><div><label>Твой отряд · вес ${mass(us)}/10</label>
 <strong id="sum0">${done ? fmt(result.ours) : scout ? strength(us) : 0}</strong></div>
 <div><label>Янтарный перевал · ${done ? 'Итог' : scout ? 'Разведка' : 'Сила с учётом стихий'}</label><h1>${title}</h1></div>
 <div><label>Враг · вес ${mass(them)}/${db.limit}</label><strong id="sum1">${done ? fmt(result.theirs) : scout ? strength(them) : 0}</strong></div></div>
 <div class="arena battlefield ${db.phase}"><canvas id="ground" aria-label="Сражение двух отрядов на перевале"></canvas>
 ${[us, them].map((group, side) => group.map((p, j) => `<div class="callSign side${side}" id="actor${side}-${j}">
 ${portrait(p)}<div><b>${nameOf(p)}</b><small>${gene(p.gene, true)} ${p.power}${done ? ' → ' + fmt(p.power * (100 + bonus(p, side ? us : them))) : ' силы'}</small></div></div>`).join('')).join('')}
 </div></div>`;
}
function playScene(entranceMs = 0) {
    const canvas = $('ground');
    const stage = new Stage3D(canvas), ctx = stage.ctx;
    const groups = [team(), bellman(enemy, db.limit).team];
    const scouting = db.phase === 'scout', breaking = db.phase === 'reform', done = db.phase === 'end', waiting = db.phase === 'pause';
    const frozen = done || waiting || quiet(), won = clash(groups[0], groups[1]).win;
    const fighters = groups.flatMap((group, side) => group.map((p, j) => ({
        side, p, j, s: side ? -1 : 1, tag: $('actor' + side + '-' + j),
        z: (j - (group.length - 1) / 2) * 1.75,
        order: 2 * j + side
    })));
    const blows = fighters.slice().sort((a, b) => a.order - b.order);
    const first = breaking ? 2.45 : 1.88;
    const interval = scouting ? 0.66 : .96;
    const last = first + (blows.length - 1) * interval;
    const duration = last + (scouting ? 1.18 : 1.76);
    const events = blows.map((a, i) => ({
        a, b: fighters.filter(b => b.side !== a.side)[a.j % groups[1 - a.side].length],
        at: first + i * interval,
        points: a.p.power * (100 + bonus(a.p, groups[1 - a.side]))
    }));
    const caption = $('caption'), clock = $('clock');
    let elapsed = 0, previous = performance.now(), next = 0;
    const sums = [0, 0];
    stopped = false;
    function glow(x, y, r, color) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, '#fffae8');
        g.addColorStop(.21, color);
        g.addColorStop(1, color + '00');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function burst(x, y, t, c, s) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp01(1 - t * 2);
        glow(x, y, stage.scale * (.78 + t), c);
        ctx.translate(x, y);
        ctx.strokeStyle = c;
        ctx.shadowColor = c;
        ctx.shadowBlur = 10;
        ctx.lineWidth = stage.scale * .064;
        ctx.beginPath();
        ctx.moveTo(-s * stage.scale, -stage.scale * .92);
        ctx.quadraticCurveTo(-s * stage.scale * .3, 0, s * stage.scale * .48, stage.scale * .24);
        ctx.stroke();
        for (let i = 0; i < 32; i++) {
            const a = i * 2.39, r = stage.scale * t * (1.4 + (i % 7) * .51);
            ctx.globalAlpha = clamp01(1 - t * 1.72);
            ctx.lineWidth = 1 + i % 3;
            ctx.strokeStyle = i % 3 ? c : '#fff8ca';
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r + 145 * t * t);
            ctx.lineTo(Math.cos(a) * (r + 9), Math.sin(a) * (r + 9) + 145 * t * t);
            ctx.stroke();
        }
        ctx.restore();
    }
    function draw(t) {
        if (stage.w !== canvas.clientWidth || stage.h !== canvas.clientHeight)
            stage.resize();
        ctx.clearRect(0, 0, stage.w, stage.h);
        const moving = !frozen;
        const enter = curve((t - (breaking ? 0.48 : 0)) / 1.27);
        const leave = curve((t - last - .21) / .85);
        const now = moving ? t : 0;
        stage.zoom = moving ? 1 + .065 * enter + .014 * Math.sin(t * 1.3) : 1;
        const poses = fighters.map(f => {
            const { s, j, p, tag, side } = f;
            const own = events.find(e => e.a === f);
            const since = t - own.at;
            const wind = curve((since + .62) / .28) * (1 - curve((since + .34) / .20));
            const swing = curve((since + .37) / .34) * (1 - curve((since - .04) / .41));
            const threat = events.filter(e => e.b === f);
            const hit = Math.max(0, ...threat.map(e => curve((t - e.at + .04) / .10) * (1 - curve((t - e.at - .08) / .37))));
            const guard = Math.max(0, ...threat.map(e => curve((t - e.at + .52) / .38) * (1 - curve((t - e.at - .05) / .31))));
            const win = side === 0 ? won : !won;
            const fall = done ? (win ? 0 : 1) : !moving || scouting || win ? 0 : leave;
            const advance = curve((since + .62) / .56) * (1 - curve((since - .08) / .53));
            const d = moving ? blend(5.5, 1.42, enter) - advance * .49 + hit * .34 + wind * .18 + leave * (scouting ? 1.7 : win ? 0 : .32) : waiting ? 3.5 : done ? 2.6 : 2.1;
            const lane = groups[side].length === 3 ? (j - 1) * 1.46 : f.z;
            const z = lane + (moving ? advance * (own.b.z - lane) * .84 : 0);
            // В точке контакта острие доходит до щита цели независимо от ряда.
            const home = d - z * .78 * (1 - enter * .46) + Math.max(0, groups[side].length - 2) * .29;
            const targetD = 1.42 - own.b.z * .42 + Math.max(0, groups[1 - side].length - 2) * .29;
            const x = -s * blend(home, 1.66 - targetD, moving ? advance : 0);
            const run = moving ? Math.sin(Math.PI * enter) : 0;
            const knight = new Knight(stage, x, z, s, .25 + .08 * Math.sin(now * 1.8 + j) - .24 * swing, fall, hit);
            knight.build(side, now + j * 2, run, now * 13 + j, swing - .61 * wind, hit, guard, p.kind === 1 ? 0.04 : 0);
            const pos = stage.project([x, 2.25 - fall * 1.48, z]);
            const anchor = stage.project([x, 1.2, z]);
            return { f, x, z, knight, tag, pos, anchor, fall };
        });
        for (const a of poses) {
            stage.shadow(a.x, a.z, .94);
            const [x, y] = stage.project([a.x, 0, a.z]);
            ctx.beginPath();
            ctx.ellipse(x, y, stage.scale * .58, stage.scale * .16, 0, 0, Math.PI * 2);
            ctx.strokeStyle = a.f.side ? '#ff8462ba' : '#83d9ffcc';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        const boxes = [];
        for (const a of poses.sort((a, b) => a.z - b.z)) {
            a.knight.draw();
            const { f } = a;
            const spread = (f.j - (groups[f.side].length - 1) / 2) * 54;
            let x = Math.max(62, Math.min(stage.w - 62, a.pos[0] + spread * f.s));
            let y = Math.max(61, a.pos[1] - 4);
            // Если соседние подписи сблизились, отодвигаем заднюю в сторону края.
            for (const b of boxes)
                if (Math.abs(x - b.x) < 124 && Math.abs(y - b.y) < 46)
                    y = b.y + 47;
            boxes.push({ x, y });
            a.tag.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
            a.tag.style.opacity = a.fall > .8 ? '.73' : '1';
        }
        if (!moving)
            return;
        for (const e of events) {
            const dt = t - e.at;
            if (dt < 0 || dt > 1)
                continue;
            const a = poses.find(v => v.f === e.a), b = poses.find(v => v.f === e.b);
            if (dt < .61)
                burst(b.anchor[0] - e.a.s * stage.scale * .16, b.anchor[1], dt, colors[e.a.p.gene], e.a.s);
            ctx.save();
            ctx.globalAlpha = Math.min(1, (1 - dt) * 2);
            ctx.textAlign = 'center';
            ctx.lineWidth = 4;
            ctx.font = 'bold 23px Segoe UI';
            ctx.strokeStyle = '#161514';
            const label = scouting ? elements[e.a.p.gene] : '+' + fmt(e.points);
            const x = a.anchor[0] - e.a.s * stage.scale * .8, y = a.anchor[1] - dt * stage.scale * .85;
            ctx.strokeText(label, x, y);
            ctx.fillStyle = colors[e.a.p.gene];
            ctx.fillText(label, x, y);
            ctx.restore();
        }
        if (breaking && t < .62)
            burst(stage.w * .5, stage.h * .74, t, '#ffa340', 1);
    }
    function frame(ms) {
        if (!canvas.isConnected)
            return;
        const delta = Math.max(0, Math.min(110, ms - previous));
        previous = ms;
        if (!waiting && !done && !stopped && !modal.open && !document.hidden) {
            if (entranceMs > 0) {
                entranceMs -= delta;
                sceneFrame = requestAnimationFrame(frame);
                return;
            }
            elapsed += delta * .001 * rate;
            clock.style.width = clamp01(elapsed / duration) * 100 + '%';
            if (breaking && !next)
                caption.textContent = 'Диверсия · новый лимит врага 9';
            while (next < events.length && elapsed >= events[next].at) {
                const e = events[next++], side = e.a.side;
                sums[side] += e.points;
                if (!scouting)
                    $('sum' + side).textContent = fmt(sums[side]);
                caption.textContent = (side ? 'Враг' : 'Союзник') + ' · ' + nameOf(e.a.p) + ' атакует · ' + (scouting ? elements[e.a.p.gene] : '+' + fmt(e.points) + ' к силе отряда');
            }
            if (elapsed >= duration)
                return advance();
            if (!quiet())
                draw(elapsed);
        }
        else if (canvas.clientWidth !== stage.w || canvas.clientHeight !== stage.h)
            draw(elapsed);
        sceneFrame = requestAnimationFrame(frame);
    }
    draw(0);
    sceneFrame = requestAnimationFrame(frame);
}
const steps = [];
function lesson(chapter, rows) {
    for (const [focus, title, text, action] of rows)
        steps.push({ chapter, focus, title, text, action });
}
lesson('Разведка', [
    ['foe:11', 'Кого выберет враг?', 'Тренировка идёт отдельно от партии. Враг максимизирует силу (меч) при весе до 10 (мешок). Попробуй начать с самого сильного. Нажми на Волка в верхнем ряду.'],
    ['foe:14', 'Осталось 4 места', 'Волк весит 6 и даёт 65 силы. Орёл весит 4 и даёт 44. Добавь его к прогнозу.'],
    ['clear:0', '109 силы. Можно лучше?', 'Лимит заполнен, но это ещё не максимум. Сними прогноз, чтобы проверить вариант без Волка.'],
    ['.squadHint', 'Сколько силы даёт единица веса?', 'КПД помогает наметить состав. У Змеи он самый высокий — 39 силы при весе 3. Проверим, выгодно ли её брать.', 'next'],
    ['foe:15', 'Начни со Змеи', 'Выбери Змею с КПД 13. Останется 7 единиц веса.'],
    ['foe:12', 'Добавь Медведя', 'Из тех, кто помещается, у Медведя самый высокий КПД. Он даёт 58 силы за 5 единиц веса.'],
    ['foe:16', 'Используй остаток', 'Паук весит 2 и даёт 13 силы. Добавь его к прогнозу.'],
    ['clear:0', '110 силы. А без Змеи?', 'Даже самый высокий КПД не гарантирует максимум. Сними прогноз и проверь, что поместится без Змеи.'],
    ['foe:12', 'Отметь свой прогноз', 'Верхний ряд — предположение о выборе врага. Твои отметки не меняют его решение. Выбери Медведя.'],
    ['foe:13', 'Заполни остальные 5 мест', 'Добавь Лису. Враг выберет эту пару по базовой силе. Стихии он не учитывает.'],
    ['.key', 'Как использовать слабость', 'У обоих врагов кислота. Иди по часовой стрелке. Огонь бьёт кислоту, кислота — камень, камень — воду, вода — огонь. Каждый наш огненный боец получит +10% за двух соперников. Каждый враг потеряет по 5% за каждого огненного бойца.', 'next']
]);
lesson('Селекция', [
    ['.heading [data-k="lab"]', 'Нужен огненный напарник', 'У нашего Волка огонь и вес 6. Змея весит 4, но вместе они дают лишь 91 базовой силы. Открой ковен, чтобы вывести более сильного напарника весом до 4.', 'lab'],
    ['breed:6', 'Родитель А задаёт стихию', 'Выбери Паука. Он лёгкий, а рядом с надписью «Скрыт» у него огонь. Эту копию можно сделать активной у потомка.'],
    ['breed:1', 'Родитель Б передаёт скрытый ген', 'Выбери Волка за высокую силу. HP, атака и метаболизм потомка зависят от обоих родителей. Скрещивание с близким родственником может увеличить вес.'],
    ['gene:0:1', 'Активируй скрытый огонь', 'Сейчас потомку досталась бы вода Паука. Нажми «◇ Огонь» у родителя А. Только активная стихия влияет на этот бой.'],
    ['gene:1:1', 'Сохрани ген для будущей линии', 'Выбери скрытую кислоту Волка у родителя Б. У Рыси останется активным огонь, а кислоту она сможет передать своим потомкам.'],
    ['.source.result', 'Проверь прогноз', 'У Рыси ожидается 41–43 силы. Мутация меняет HP на единицу или оставляет их прежними. Вес при любом из этих исходов равен 4. Вместе с Волком получится ровно 10.', 'next'],
    ['birth', 'Выведи Рысь', 'Нажми «Вывести потомка». Рождение стоит одну из двух попыток. Родители остаются доступны. В основной партии попытки сохранятся.'],
    ['.log:last-of-type', 'Результат скрещивания', 'В журнале показаны фактическая сила, вес, мутация и обе стихии Рыси. Сравни их с прогнозом.', 'next'],
    ['.wide[data-k="close"]', 'Пора собрать отряд', 'Рысь уже в твоей популяции. Вернись к отряду.', 'close'],
    ['pick:1', 'Выбери Волка', 'Теперь нижний ряд. У твоего Волка огонь, вес 6 и сила 56. Добавь его в отряд.'],
    ['pick:7', 'Добавь Рысь', 'Осталось 4 места. Выбери Рысь, чтобы оба твоих бойца получили преимущество против кислоты.'],
    ['fight', 'Проверь прогноз в бою', 'Сравни прогноз с шестью шагами Беллмана. На шаге с Лисой посмотри, кто сменит Волка. Для перехода к бою нажми «На арену» или дождись конца расчёта.']
]);
lesson('Диверсия', [
    ['.arena', 'Сверь прогноз', 'Враг действительно выставил Медведя и Лису. Их общий вес 10, сила 113. Первая стычка раскрыла состав без потерь.', 'next'],
    ['.reserves', 'Что изменит диверсия?', 'Если разрушить мост, врагу останется 9 мест. Медведь и Лиса вместе не поместятся. Беллман пересоберёт всю армию. Какая пара сильнее при новом лимите?', 'quiz'],
    ['.choice .buttons', 'Решение за тобой', 'Волк и Змея дают 104 силы, но оба водяные. Вода сильнее твоего огня. Против воды выгоден камень. Сохрани мост или проверь, чем обернётся диверсия.', 'resolve'],
    ['.review .three article:nth-child(2)', 'Сравни оба исхода', '', 'finish']
]);
function snapshot() {
    return { db: structuredClone(db), pair: pair.slice(), alleles: alleles.slice(), sortBy, rate, scroll: window.scrollY,
        panel: modal.open ? 'lab' : '' };
}
let original = null;
let stepIndex = 0;
let checkpoints = [];
let spotTarget = null;
const training = () => original !== null;
function clearGuide() {
    $('coach')?.remove();
    $('focusBox')?.remove();
    hideTip();
    spotTarget = null;
}
function startLesson() {
    if (training() || (db.phase !== 'prep' && !document.body.classList.contains('welcome')))
        return;
    original = snapshot();
    db = fresh();
    pair = [];
    alleles = [false, false];
    rate = 1;
    sortBy = 'id';
    document.body.classList.add('learning');
    stepIndex = 0;
    checkpoints = [];
    window.scrollTo(0, 0);
    render();
    guide();
}
function loadLessonState(s) {
    clearGuide();
    modal.close();
    db = structuredClone(s.db);
    pair = s.pair.slice();
    alleles = s.alleles.slice();
    sortBy = s.sortBy;
    rate = s.rate;
    render();
    if (s.panel === 'lab')
        lab();
    window.scrollTo(0, s.scroll);
}
function exitLesson() {
    if (!original)
        return;
    const state = original;
    original = null;
    checkpoints = [];
    document.body.classList.remove('learning');
    loadLessonState(state);
    document.querySelector('[data-k="learn"]')?.focus({ preventScroll: true });
}
function backTo(index) {
    stepIndex = index;
    loadLessonState(checkpoints[index]);
    checkpoints.length = index + 1;
    guide();
}
function nextLesson() {
    clearGuide();
    stepIndex++;
    guide();
}
function locateCoach() {
    const box = $('focusBox'), coach = $('coach');
    if (!box || !coach || !spotTarget)
        return;
    const r = spotTarget.getBoundingClientRect();
    Object.assign(box.style, { left: r.left - 5 + 'px', top: r.top - 5 + 'px', width: r.width + 10 + 'px', height: r.height + 10 + 'px' });
    const w = coach.offsetWidth, h = coach.offsetHeight;
    let left = r.left + (r.width - w) / 2, top = r.bottom + 16;
    if (top + h > innerHeight - 8) {
        if (r.top >= h + 22)
            top = r.top - h - 16;
        else if (r.left > w + 26 || r.right + w + 26 < innerWidth) {
            left = r.left > w + 26 ? r.left - w - 16 : r.right + 16;
            top = r.top + (r.height - h) / 2;
        }
        else
            top = r.top > innerHeight - r.bottom ? 10 : innerHeight - h - 10;
    }
    coach.style.left = Math.max(9, Math.min(innerWidth - w - 9, left)) + 'px';
    coach.style.top = Math.max(8, Math.min(innerHeight - h - 8, top)) + 'px';
}
function guide() {
    if (!training())
        return;
    clearGuide();
    const step = steps[stepIndex], root = modal.open ? modal : document.body;
    if (['scout', 'final', 'reform'].includes(db.phase)) {
        $('game').insertAdjacentHTML('beforeend', btn('quitLesson', 'Выйти из обучения', 'lessonExit'));
        return;
    }
    const target = root.querySelector(step.focus.startsWith('.') ? step.focus : '[data-k="' + step.focus + '"]');
    if (!target) {
        exitLesson();
        toast('Не удалось открыть шаг. Партия восстановлена.');
        return;
    }
    checkpoints[stepIndex] = snapshot();
    const end = step.action === 'finish';
    const body = end ? (db.limit === 9 ? 'Вода победила огонь, хотя сила врага упала со 113 до 104. С целым мостом у врага осталась бы кислота, и ты бы выиграл.' : 'Огонь победил кислоту. Если бы мост рухнул, враг взял бы двух водяных бойцов и выиграл. Диверсия полезна, когда твой отряд готов к новому составу.') : step.text;
    const controls = step.action === 'quiz' ? '<div class="answers">' + btn('answerA', 'Медведь + Орёл') + btn('answerB', 'Волк + Змея') + '</div>' : end ? btn('replayBridge', 'Другой исход') + btn('quitLesson', 'К своей партии', 'primary') : step.action === 'next' ? btn('nextLesson', 'Далее →', 'primary') : '';
    root.insertAdjacentHTML('beforeend', `<div id="focusBox"></div><aside id="coach" aria-label="Обучение" aria-live="polite">
 <div class="guideTop"><label>${step.chapter} · ${stepIndex + 1} / ${steps.length}</label>${btn('quitLesson', 'Выйти', 'leave')}</div>
 <div class="guideBar"><i style="width:${100 * (stepIndex + 1) / steps.length}%"></i></div>
 <h3>${step.title}</h3><p>${body}</p><div id="guideHint" role="status"></div>
 <div class="guideButtons">${stepIndex && !end ? btn('guideBack', '← Назад', 'back') : ''}${controls || '<small>' + (step.action === 'resolve' ? 'Выбери действие' : 'Нажми на выделенный элемент') + '</small>'}</div></aside>`);
    spotTarget = target;
    const r = target.getBoundingClientRect();
    if (r.top < 15 || r.bottom > innerHeight - 20 || modal.open) {
        target.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    const focus = target.matches('button') ? target : $('coach').querySelector('.primary,.answers button') || target.querySelector('button');
    focus?.focus({ preventScroll: true });
    locateCoach();
    requestAnimationFrame(locateCoach);
}
function hint(text) {
    if (!$('guideHint'))
        return;
    $('guideHint').innerText = text;
    locateCoach();
}
// Пропускаем только действие текущего шага. Обработчики самой игры
// остаются общими для обучения и обычного прохождения.
function tutorialClick(e) {
    const element = e.target;
    const button = element.closest('button[data-k]');
    const action = button?.dataset.k;
    if (element.closest('[data-element]'))
        return;
    if (action === 'learn' && !training()) {
        startLesson();
        return;
    }
    if (!training())
        return gameClick(e);
    if (action === 'quitLesson')
        return exitLesson();
    if (action === 'guideBack')
        return backTo(stepIndex - 1);
    if (action === 'replayBridge') {
        const previous = db.limit;
        backTo(steps.findIndex(s => s.action === 'resolve'));
        hint('Попробуй теперь ' + (previous === 9 ? 'сохранить мост.' : 'разрушить мост.'));
        return;
    }
    if (action === 'nextLesson')
        return nextLesson();
    if (action === 'answerA')
        return hint('Медведь и Орёл дают 58 + 44 = 102. Проверь сумму 65 + 39 при том же весе.');
    if (action === 'answerB')
        return nextLesson();
    if (['scout', 'reform', 'final'].includes(db.phase)) {
        if (['stop', 'rate', 'skip', 'prevDraft', 'nextDraft', 'deploy'].includes(action))
            gameClick(e);
        return;
    }
    const step = steps[stepIndex];
    if (step.action === 'resolve' ? ['resolve:9', 'resolve:10'].includes(action) : button === spotTarget && action === (step.action || step.focus)) {
        gameClick(e);
        return nextLesson();
    }
    e.preventDefault();
    if (!element.closest('#coach'))
        hint('Выполни действие в золотой рамке или выйди из тренировки.');
}
window.addEventListener('resize', locateCoach);
document.addEventListener('scroll', locateCoach, true);
document.addEventListener('keydown', e => {
    if (!training())
        return;
    if (e.key === 'Escape') {
        e.preventDefault();
        exitLesson();
        return;
    }
    if (e.key !== 'Tab' || !spotTarget)
        return;
    const list = [...document.querySelectorAll('button:not(:disabled),input')].filter(el => el.closest('#coach') || el === spotTarget ||
        (steps[stepIndex].action === 'resolve' && el.dataset.k?.startsWith('resolve:')));
    e.preventDefault();
    const i = list.indexOf(document.activeElement);
    list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length]?.focus({ preventScroll: true });
});
// Снимок решения после добавления каждой карты в резерв.
// Используем ту же таблицу и те же правила равенства, что в самом бою.
function formationSteps(pool, limit) {
    const { grid } = bellman(pool, limit);
    const unpack = (cell) => cell.ids.map(j => pool[j]);
    return pool.map((candidate, j) => {
        const remaining = limit - candidate.w;
        const prior = grid[j][limit], best = grid[j + 1][limit];
        const rest = remaining >= 0 ? grid[j][remaining] : null;
        return { candidate, remaining, prior: unpack(prior), rest: rest ? unpack(rest) : [],
            withValue: rest ? candidate.power + rest.value : null, withoutValue: prior.value,
            row: grid[j + 1], best: unpack(best), take: best.take };
    });
}
const formationNames = (t) => t.map(nameOf).join(' + ') || 'Пустой отряд';
function tokens(t) {
    return t.map(p => `<span class="seal" data-id="${p.id}" title="${nameOf(p)} · вес ${p.w} · сила ${p.power}">${portrait(p)}</span>`).join('');
}
function flyPortrait(p, from, to, host, delay = 0, ms = 520) {
    if (quiet() || !from.width || !to.width)
        return;
    const token = document.createElement('span');
    token.className = 'seal flight';
    token.innerHTML = portrait(p);
    token.setAttribute('aria-hidden', 'true');
    const x = to.left + to.width / 2 - from.left - from.width / 2;
    const y = to.top + to.height / 2 - from.top - from.height / 2;
    Object.assign(token.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.width + 'px' });
    host.append(token);
    const a = token.animate([
        { transform: 'translateY(0) scale(1)', opacity: .95 },
        { offset: .44, transform: `translate(${x * .42}px,${y * .42 - 35}px) scale(1.18) rotate(-7deg)`, opacity: 1 },
        { transform: `translate(${x}px,${y}px) scale(${to.width / from.width})`, opacity: 1 }
    ], { duration: ms, delay, easing: 'cubic-bezier(.27,.1,.23,1)', fill: 'both' });
    a.onfinish = () => token.remove();
    return a;
}
function predictFlight(id, source) {
    const dest = document.querySelector('.forecastTokens [data-id="' + id + '"]');
    const p = enemy.find(p => p.id === id);
    if (!dest || !p || quiet())
        return;
    const origin = new DOMRect(source.x + source.width / 2 - 29, source.y + source.height / 2 - 29, 58, 58);
    flyPortrait(p, origin, dest.getBoundingClientRect(), $('game'), 0, 380);
    dest.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 345, fill: 'backwards' });
}
function formationScreen() {
    const bridge = db.limit === 9, forecast = bridge ? bellman(enemy, 10).team : guess();
    return `<section class="muster" id="muster">
 <div class="musterHead"><div><label>${bridge ? 'Диверсия · снабжение 10 → 9' : 'Разведка · лимит веса 10'}</label><h1>${bridge ? 'Враг меняет строй' : 'Сбор вражеского отряда'}</h1></div>
 <div class="prediction"><span>${tokens(forecast)}</span><div><label>${bridge ? 'До диверсии' : 'Твой прогноз'}</label>
 <b>${forecast.length ? formationNames(forecast) + ' · ' + strength(forecast) : 'Без прогноза'}</b></div></div></div>
 <div class="bench">${enemy.map((p, j) => `<div id="bench${j}" class="reserveToken"><span class="seal">${portrait(p)}</span><strong>${nameOf(p)}</strong>${stats(p)}</div>`).join('')}</div>
 <div class="staging">
 <div class="compare" aria-live="polite" id="comparison"></div>
 <div class="linebox"><label id="lineLabel">Лучший состав сейчас</label>
 <div id="ranks"></div><div id="totals"></div></div></div>
 <div class="controlStrip">${btn('prevDraft', '← Назад')}${btn('stop', 'Ⅱ Пауза')}${btn('nextDraft', 'Шаг →')}${btn('rate', '×' + rate)}
 ${btn('deploy', 'На арену ' + icon('arrow'), 'primary')}</div>
 <div class="track"><div id="draftTime"></div></div></section>`;
}
let controlDraft;
function startFormation() {
    const host = $('muster'), limit = db.limit;
    const rows = formationSteps(enemy, limit);
    const prev = host.querySelector('[data-k="prevDraft"]');
    const next = host.querySelector('[data-k="nextDraft"]');
    const stop = host.querySelector('[data-k="stop"]');
    const speedButton = host.querySelector('[data-k="rate"]');
    let index = 0, elapsed = 0, settled = false, previous = performance.now(), paused = false;
    let running = [];
    let manualStep = false;
    const duration = quiet() ? 3300 : 2650, decision = quiet() ? 0 : 850;
    const animate = (a) => { if (a) {
        a.playbackRate = rate;
        running.push(a);
    } };
    const final = rows[rows.length - 1].best;
    function drawTeam(t, moving = false) {
        const line = $('ranks');
        const old = new Map();
        line.querySelectorAll('.rank').forEach(el => old.set(Number(el.dataset.id), el.querySelector('.seal').getBoundingClientRect()));
        line.innerHTML = t.map(p => `<div class="rank" data-id="${p.id}">${tokens([p])}<b>${nameOf(p)}</b>${gene(p.gene)}</div>`).join('') || '<span class="vacant">Пока никто не выбран</span>';
        $('totals').innerHTML = `<span>${icon('bag')} Вес <b>${mass(t)} / ${limit}</b></span><span>${icon('blade')} Сила <b>${strength(t)}</b></span>`;
        if (!moving || quiet())
            return;
        const seat = (p) => $('bench' + enemy.indexOf(p)).querySelector('.seal').getBoundingClientRect();
        for (const [id, r] of old) {
            const p = enemy.find(q => q.id === id);
            if (!t.includes(p))
                animate(flyPortrait(p, r, seat(p), host, 0, 350));
        }
        t.forEach((p, j) => {
            const el = line.children[j];
            const to = el.querySelector('.seal').getBoundingClientRect();
            const from = old.get(p.id) || seat(p);
            if (old.has(p.id) && Math.abs(to.x - from.x) < 2)
                return;
            const delay = j * 85;
            animate(flyPortrait(p, from, to, host, delay));
            animate(el.animate([{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'scale(1.08)' }, { opacity: 1, transform: 'none' }], { duration: 270, delay: delay + 470, fill: 'backwards' }));
        });
    }
    function showStep() {
        running.forEach(a => a.cancel());
        running = [];
        host.querySelectorAll('.flight').forEach(el => el.remove());
        const summary = index === rows.length;
        const r = rows[Math.min(index, rows.length - 1)], p = r.candidate;
        prev.disabled = index === 0;
        next.disabled = summary;
        $('lineLabel').textContent = summary ? 'На арену выходят' : 'Лучший состав сейчас';
        enemy.forEach((q, i) => $('bench' + i).className = 'reserveToken ' + (i === index ? 'examining' : i > index ? 'pending' : (summary ? final : r.prior).includes(q) ? 'enlisted' : 'passed'));
        if (summary) {
            const initial = limit === 9 ? bellman(enemy, 10).team : guess();
            const correct = initial.length === final.length && final.every(q => initial.includes(q));
            $('comparison').innerHTML = `<label>Расчёт завершён</label><h2>${limit === 9 ? 'Новый состав' : !initial.length ? 'Выбор Беллмана' : correct ? 'Прогноз совпал' : 'Состав отличается'}</h2>
      <p>${formationNames(final)} дают ${strength(final)} силы при весе ${mass(final)}. ${limit === 9 ? 'После диверсии изменились и стихии врага.' : 'Теперь вступают в силу преимущества стихий.'}</p>`;
            drawTeam(final);
            return;
        }
        drawTeam(r.prior);
        const detail = r.withValue === null ? 'Не помещается' : p.power + ' + ' + strength(r.rest) + ' = ' + r.withValue;
        $('comparison').innerHTML = `<label>Шаг ${index + 1} из ${rows.length} · Метод Беллмана</label><h2>${nameOf(p)} · вес ${p.w}</h2>
    <div class="branch"><div><small>Без этой карты</small><span>${formationNames(r.prior)}</span></div><b>${r.withoutValue}</b></div>
    <div class="branch"><div><small>С картой · остаток веса ${r.remaining}</small><span>${formationNames([p, ...r.rest])}</span></div><b>${detail}</b></div>
    <p id="verdict">Сравниваем два варианта…</p>`;
    }
    function settle() {
        settled = true;
        if (index === rows.length)
            return;
        const r = rows[index];
        $('comparison').querySelectorAll('.branch')[r.take ? 1 : 0].classList.add('winner');
        $('verdict').textContent = r.take ? 'Берём в отряд · сила +' + (r.row[limit].value - r.withoutValue) : 'Пропускаем · прежний состав сильнее на ' + (r.withoutValue - r.withValue);
        enemy.forEach((p, i) => { if (i <= index)
            $('bench' + i).className = 'reserveToken ' + (r.best.includes(p) ? 'enlisted' : 'passed'); });
        drawTeam(r.best, true);
    }
    function step(i, manual = false) {
        index = i;
        elapsed = manual ? decision : 0;
        settled = false;
        manualStep = manual;
        showStep();
        if (manual || quiet())
            settle();
        if (manual) {
            paused = true;
            stop.textContent = '▶ Продолжить';
        }
        $('draftTime').style.width = ((index + elapsed / duration) / (rows.length + 1) * 100) + '%';
    }
    function deploy() {
        controlDraft = () => { };
        const positions = final.map(p => (host.querySelector('.rank[data-id="' + p.id + '"] .seal') || $('bench' + enemy.indexOf(p)).querySelector('.seal')).getBoundingClientRect());
        cancelAnimationFrame(sceneFrame);
        db.deployed = true;
        save();
        $('game').innerHTML = battle();
        window.scrollTo(0, 0);
        playScene(quiet() ? 0 : 620);
        if (training())
            guide();
        if (!quiet())
            final.forEach((p, j) => {
                const tag = $('actor1-' + j);
                flyPortrait(p, positions[j], tag.querySelector('.animal').getBoundingClientRect(), $('game'), j * 100, 470);
            });
    }
    controlDraft = action => {
        if (action === 'deploy')
            return deploy();
        if (action === 'stop') {
            manualStep = false;
            paused = !paused;
            stop.textContent = paused ? '▶ Продолжить' : 'Ⅱ Пауза';
        }
        if (action === 'rate') {
            rate = rate === 1 ? 2 : 1;
            speedButton.textContent = '×' + rate;
        }
        if (action === 'prevDraft' && index > 0)
            step(index - 1, true);
        if (action === 'nextDraft' && index < rows.length)
            step(index + 1, true);
    };
    function frame(ms) {
        if (!host.isConnected)
            return;
        const dt = Math.max(0, Math.min(120, ms - previous));
        previous = ms;
        const hold = paused || modal.open || document.hidden;
        const freeze = modal.open || document.hidden || (paused && !manualStep);
        for (const a of host.getAnimations({ subtree: true })) {
            if (a.playbackRate !== rate)
                a.updatePlaybackRate(rate);
            if (freeze && a.playState === 'running')
                a.pause();
            if (!freeze && a.playState === 'paused')
                a.play();
        }
        if (!hold) {
            elapsed += dt * rate;
            if (!settled && elapsed >= decision)
                settle();
            if (elapsed >= duration) {
                if (index === rows.length)
                    return deploy();
                step(index + 1);
            }
            $('draftTime').style.width = ((index + elapsed / duration) / (rows.length + 1) * 100) + '%';
        }
        sceneFrame = requestAnimationFrame(frame);
    }
    step(0);
    sceneFrame = requestAnimationFrame(frame);
}
const $ = (id) => document.getElementById(id);
const modal = $('modal');
const key = 'amberPass-v1';
const fmt = (n) => String(Number((n / 100).toFixed(2))).replace('.', ',');
const signed = (n) => (n > 0 ? '+' : '') + n;
const btn = (k, label, cl = '', disabled = false) => `<button data-k="${k}" class="${cl}" ${disabled ? 'disabled' : ''}>${label}</button>`;
function fresh() {
    return { pool: founders(), chosen: [], guess: [], births: [], phase: 'prep', deployed: false, limit: 10, seen: false };
}
let db = fresh(), notice;
try {
    const old = JSON.parse(localStorage.getItem(key));
    if (old?.pool?.length)
        db = old;
}
catch { }
let pair = [], alleles = [false, false], sortBy = 'id';
const byId = (i) => db.pool.find(p => p.id === i);
const team = () => db.chosen.map(byId);
const guess = () => enemy.filter(p => db.guess.includes(p.id));
const nameOf = (p) => species[p.kind];
function save() { if (training())
    return; try {
    localStorage.setItem(key, JSON.stringify(db));
}
catch {
    toast('Браузер не сохранил прогресс');
} }
function toast(s) { $('toast').innerText = s; clearTimeout(notice); notice = window.setTimeout(() => $('toast').innerText = '', 3200); }
function pop(html) {
    hideTip();
    $('modal').innerHTML = btn('close', icon('cross'), 'close') + html;
    if (!modal.open)
        modal.showModal();
    modal.scrollTop = 0;
}
const stats = (p) => `<div class="stats"><span title="Вес · расход снабжения">${icon('bag')}${p.w}</span><b title="Базовая сила">${icon('blade')}${p.power}</b></div>`;
function card(p, mode) {
    const picked = mode === 'foe' ? db.guess : mode === 'pick' ? db.chosen : pair;
    const idx = picked.indexOf(p.id), on = idx >= 0;
    const over = !on && mode !== 'breed' && mass(mode === 'foe' ? guess() : team()) + p.w > LIMIT;
    const dead = mode === 'breed' && !p.uses;
    const tag = on ? (mode === 'breed' ? ['А', 'Б'][idx] : icon('check')) : over ? '×' : mode === 'foe' ? '?' : icon('plus');
    return btn(mode + ':' + p.id, `<span class="inlay"></span><span class="mark">${tag}</span><div class="portrait">${portrait(p)}</div>${stats(p)}<strong>${nameOf(p)}</strong>
 ${gene(p.gene)}
 ${mode === 'foe' ? '<small>КПД ' + (p.power / p.w).toFixed(1) + '</small>' : `<small>Скрыт ${gene(p.hidden, true)} · ${mode === 'breed' ? 'попыток ' + p.uses : 'КПД ' + (p.power / p.w).toFixed(1)}</small>`}`, 'card ' + (on ? 'selected ' : '') + (over ? 'dim ' : '') + mode, dead).replace('class="card', 'aria-label="' + nameOf(p) + ', ' + elements[p.gene] + ', вес ' + p.w + ', сила ' + p.power + '" data-kind="' + p.kind + '" style="--tone:' + colors[p.gene] + '" aria-pressed="' + on + '" class="card');
}
let focusGene = 0;
function ring() {
    return `<div class="elementWheel">
 <div class="cycle" role="group" aria-label="Стихии по часовой стрелке. Огонь бьёт кислоту, кислота — камень, камень — воду, вода — огонь">
 <svg viewBox="0 0 160 160" aria-hidden="true">${colors.map((c, i) => `<g transform="rotate(${i * 90} 80 80)" fill="${c}"><path d="M101 22Q129 32 137 57" fill="none" stroke="${c}" stroke-width="3"/><path d="M129 52l9 8 3-13Z"/></g>`).join('')}</svg>
 ${elements.map((e, i) => `<button type="button" class="el${i}" data-element="${i}" style="--tint:${colors[i]}" aria-label="${e}" aria-pressed="${i === focusGene}">${gene(i, true)}<span>${e}</span></button>`).join('')}
 ${icon('blade')}</div>
 <div class="matchup">${matchup(focusGene)}</div></div>`;
}
function matchup(g) {
    const strong = (g + 1) % 4, weak = (g + 3) % 4;
    return '<label>Круг стихий</label><b>' + gene(g) + '</b><span>Бьёт ' + gene(strong, true) + ['огонь', 'кислоту', 'камень', 'воду'][strong] + ' <i>+5%</i></span><span>Слабее ' + gene(weak, true) + ['огня', 'кислоты', 'камня', 'воды'][weak] + ' <i>−5%</i></span>';
}
function changeElement(e) {
    const button = e.target.closest('[data-element]');
    if (!button)
        return;
    const root = button.closest('.elementWheel');
    const g = Number(button.dataset.element);
    focusGene = g;
    root.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    root.querySelector('.matchup').innerHTML = matchup(g);
}
for (const type of ['pointerover', 'focusin', 'click'])
    document.addEventListener(type, changeElement);
function navbar() {
    const prep = db.phase === 'prep';
    $('head').innerHTML = `<div class="wrap"><div class="brand">${icon('bell')}Последний звон</div><nav>
 ${prep && !training() ? btn('learn', icon('book') + 'Обучение', 'learn') : ''}
 ${prep ? btn('lab', icon('dna') + 'Ковен') : ''}
 ${btn('help', icon('book') + 'Правила')}${btn('reset', icon('reset') + 'Заново')}</nav></div>`;
}
const meter = (n, cap) => `<div class="meter" aria-label="Снабжение ${n} из ${cap}">${Array.from({ length: cap }, (_, i) => '<i class="' + (i < n ? 'full' : '') + '"></i>').join('')}</div>`;
function prep() {
    const list = [...db.pool].sort((a, b) => sortBy === 'ratio' ? b.power / b.w - a.power / a.w : sortBy === 'power' ? b.power - a.power : sortBy === 'weight' ? a.w - b.w : a.id - b.id);
    const m = mass(team());
    return `<section class="banner">${scene()}<div><label>Глава I　 ◆　 Оборона моста</label><h1>Янтарный перевал</h1>
 <p>Предугадай выбор врага и собери отряд для защиты моста.</p></div><aside class="key">${ring()}</aside></section>
 <div class="heading"><h2>${icon("eye")} Резерв врага</h2><span>Отметь прогноз. Враг выбирает максимум силы без учёта стихий.</span>
 <span class="forecastTokens">${tokens(guess())}</span>${db.guess.length ? btn('clear:0', 'Снять прогноз', 'clear') : ''}<b>${icon('bag')}${mass(guess())}/10　${icon('blade')}${strength(guess())}</b></div>
 <div class="cards">${enemy.map(p => card(p, 'foe')).join('')}</div>

 <aside class="squadHint">${icon('grid')}<b>КПД = сила / вес</b><span>Начни с бойца с высоким КПД. Сравни лучшие составы с ним и без него при весе до 10.</span></aside>
 <div class="heading"><h2>${icon("shield")} Твой отряд</h2><span>Учитывай стихии противника.</span>${team().length ? btn("clear:1", "Снять выбор", "clear") : ""}
 <select id="sort" aria-label="Сортировка">${['По порядку', 'По силе', 'По весу', 'По КПД'].map((s, i) => '<option value="' + ['id', 'power', 'weight', 'ratio'][i] + '" ' + (['id', 'power', 'weight', 'ratio'][i] === sortBy ? 'selected' : '') + '>' + s + '</option>').join('')}</select>
 ${btn('lab', icon('dna') + 'Ковен · ' + (2 - db.births.length) + '/2', 'teal')}</div>
 <div class="cards own" style="--n:${list.length}">${list.map(p => card(p, 'pick')).join('')}</div>
 <div class="dock"><div><small>Снабжение</small><b>${icon('bag')} ${m} / 10</b></div>${meter(m, 10)}
 <div><small>Базовая сила</small><b>${icon('blade')} ${strength(team())}</b></div>
 <p>${!db.births.length ? 'Выведи потомка в ковене.' : team().map(nameOf).join(' + ') || 'Добавь бойцов из нижнего ряда.'}</p>
 ${btn('fight', 'Начать бой ' + icon('arrow'), 'primary', !team().length)}</div>`;
}
function lab() {
    const [a, b] = pair.map(byId), slot = db.births.length;
    const relatedPair = a && b && related(a, b);
    const kid = a && b && slot < 2 ? childOf(a, b, slot, alleles[0], alleles[1], 0, false) : null;
    const source = (p, i) => `<div class="source"><label>${i ? 'Б · Скрытый ген потомка' : 'А · Активный ген потомка'}</label>${p ? `<h3>${nameOf(p)} · k ${p.k}</h3>
 ${btn('gene:' + i + ':0', gene(p.gene), !alleles[i] ? 'on' : '')}${btn('gene:' + i + ':1', '◇ ' + gene(p.hidden), alleles[i] ? 'on' : '')}
 <small>HP ${p.hp} · атака ${p.atk} · поколение ${p.gen + 1}</small>` : '<p>Выбери родителя</p>'}</div>`;
    pop(`<label>Селекция · ${2 - slot} из 2 попыток</label><h2>Ковен</h2>
 <p>Выбери двух родителей и по одной копии гена от каждого. Первый задаёт стихию бойца, второй — скрытый ген для следующего поколения. Родители остаются, у каждого два скрещивания.</p>
 ${ring()}
 ${slot < 2 ? `<div class="cards own" style="--n:${db.pool.length}">${db.pool.map(p => card(p, 'breed')).join('')}</div>
 <div class="sources">${source(a, 0)}${source(b, 1)}<div class="source result"><label>Потомок · прогноз</label>
 ${kid ? `<h3>${nameOf(kid)} · ${gene(kid.gene)} ◇ ${gene(kid.hidden, true)}</h3>
 ${stats(kid)}<small>k ${kid.k} · вес ${[...new Set([weight(kid.power - 1, kid.k), weight(kid.power + 1, relatedPair ? Math.max(.85, kid.k - .15) : kid.k)])].join("–")} · сила ${kid.power - 1}–${kid.power + 1}</small>` : '<p>Здесь появится прогноз</p>'}</div></div>
 <p class="risk">${relatedPair ? 'Близкое родство. С вероятностью 50% метаболизм снизится на 0,15 и вес может вырасти.' : 'Родства нет. Мутация HP равновероятно даёт −1, 0 или +1. Стихии сохраняются.'}</p>
 <div class="buttons">${btn('swap', 'Поменять А и Б', '', !b)}${btn('birth', 'Вывести потомка', 'primary', !kid)}</div>` : '<p>Обе попытки использованы. Выбери состав для боя.</p>'}
 ${db.births.map(s => '<p class="log">' + s + '</p>').join('')}
 <details><summary>Как подобрать пару для этого уровня</summary><p>Сначала реши, оставишь ли мост. Для выбранного лимита найди сильнейшую комбинацию врага и посмотри, какая стихия её побеждает. Подбери одного бойца с этой стихией и выведи ему напарника на остаток веса. Например, к бойцу весом 6 подходит потомок весом до 4. Скрытый ген родителя А можно сделать активным.</p></details>
 <details><summary>Как считаются сила и вес</summary><p>HP и атака — средние родителей с округлением вверх. Сила = HP + 2 × атака. Метаболизм k усредняется до сотых, диапазон 0,85–1,25. Вес = сила / (10 × k) с округлением до целого, минимум 1. Более высокий k помогает уместить бойца в отряд. КПД = сила / вес.</p></details>
 ${btn('close', 'К отряду →', 'wide')}`);
}
function birth() {
    if (pair.length !== 2 || db.births.length >= 2)
        return;
    const [a, b] = pair.map(byId), mutation = Math.floor(Math.random() * 3) - 1, defect = related(a, b) && Math.random() < .5;
    const kid = childOf(a, b, db.births.length, alleles[0], alleles[1], mutation, defect);
    a.uses--;
    b.uses--;
    db.pool.push(kid);
    db.births.push(nameOf(a) + ' × ' + nameOf(b) + ' → <b>' + nameOf(kid) + '</b> ' + gene(kid.gene) + ' ◇ ' + gene(kid.hidden, true) + ' · вес ' + kid.w + ' · сила ' + kid.power + ' · мутация HP ' + signed(mutation) + (defect ? ' · дефект метаболизма' : ''));
    pair = [];
    alleles = [false, false];
    render();
    lab();
    modal.querySelectorAll('.log').item(db.births.length - 1)?.scrollIntoView({ block: 'nearest' });
}
function help() {
    pop(`<label>Полевое руководство</label><h2>Как удержать перевал</h2>
 <h3>1 · Предскажи состав врага</h3><p>У обеих армий 10 единиц снабжения. Мешок — вес, меч — базовая сила. Враг берёт каждую карту максимум один раз. Он максимизирует базовую силу без учёта стихий. Верхний ряд — твой необязательный прогноз. После старта Беллман покажет выбор по шагам. Для каждого бойца сравни силу без него с суммой его силы и лучшего состава на оставшийся вес.</p>
 <h3>2 · Выведи контротряд</h3>${ring()}<p>Стрелка идёт от сильной стихии к слабой. За каждого противника со слабой стихией боец получает +5% силы, с сильной — теряет 5%. Предел ±40%. Эффект работает для обеих сторон. Один огненный боец против двух кислотных получает +10%, а каждый кислотный теряет 5%.</p>
 <p>Основателям не хватает силы. В ковене выбери родителей, проверь вес потомка и реши, какой ген проявится сразу. Доступно два рождения. Родственная пара рискует потерять эффективность.</p>
 <h3>3 · Реши судьбу моста</h3><p>Отправь бойцов из нижнего ряда. После первой стычки можно оставить мост или разрушить его. Во втором случае лимит врага падает до 9 и Беллман заново выбирает всю армию. Меньшая базовая сила может обернуться более опасной стихией.</p>
 <p>Оценка подбора сравнивает разность сил с лучшей возможной из твоей популяции при том же мосте. S — максимум, A — отставание не больше 10% базовой силы врага, B — больше. Даже S не гарантирует победу, если популяция слаба.</p>
 <p>Первая стычка раскрывает состав без потерь. Финал решает сумма сил с учётом стихий. При равенстве ты удерживаешь мост. После боя можно изучить оба решения и попробовать другой состав.</p>${btn('close', 'Понятно', 'primary')}`);
}
function battle() {
    const us = team(), them = bellman(enemy, db.limit).team, done = db.phase === 'end', pause = db.phase === 'pause';
    return `${battlefield(us, them)}
 ${pause ? `<section class="choice"><h2>Разрушить мост?</h2><p>После разведки потерь нет. Если разрушить мост, снабжение врага упадёт с 10 до 9. Беллман заново выберет бойцов из всего резерва. Изменятся и стихийные бонусы.</p>${ring()}
 <div class="buttons">${btn('resolve:10', 'Сохранить мост · 10', 'teal')}${btn('resolve:9', 'Разрушить мост · 9', 'primary')}</div>
 <div class="reserves">${enemy.map(p => '<span>' + gene(p.gene, true) + nameOf(p) + icon('bag') + p.w + icon('blade') + p.power + '</span>').join('')}</div></section>` : done ? analysisPanel(us, them) : `<div class="choice transport"><label>${db.phase === 'scout' ? 'Разведка · без потерь' : 'Решающий бой · вклад в силу отряда'}</label><h2 id="caption">Отряды сходятся на мосту</h2><div class="track"><div id="clock"></div></div><div class="buttons">${btn('stop', 'Ⅱ Пауза')}${btn('rate', '×' + rate)}${btn('skip', 'Пропустить ' + icon('arrow'))}</div></div>`}`;
}
function analysisPanel(us, them) {
    const first = bellman(enemy, 10).team, alt = bellman(enemy, db.limit === 10 ? 9 : 10).team;
    const other = clash(us, alt), ref = reference(db.pool, them), diff = ref.margin - (force(us, them) - force(them, us));
    const rank = diff === 0 ? 'S' : diff <= strength(them) * 10 ? 'A' : 'B';
    const correct = first.length === guess().length && first.every(p => db.guess.includes(p.id));
    return `<section class="review"><div class="heading"><h2>Разбор боя</h2><span>Подбор состава · ${rank}　${diff ? "Отставание по запасу силы " + fmt(diff) : "Лучший в этой популяции"}</span></div>
 <div class="three"><article><label>Прогноз · ${!db.guess.length ? 'не задан' : correct ? 'точно' : 'расхождение'}</label>
 <h3>${first.map(nameOf).join(' + ')} · ${strength(first)}</h3>
 <p>При лимите 10 Волк и Орёл дают 109. Пропустив сильнейшего, враг набирает 113.</p>
 ${guess().length ? 'Твой прогноз · ' + guess().map(nameOf).join(' + ') + ' (' + strength(guess()) + ')' : ''}</article>
 <article><label>${db.limit === 9 ? 'Без диверсии' : 'При диверсии'}</label><h3>${alt.map(nameOf).join(' + ')} · ${strength(alt)}</h3><p>${fmt(other.ours)} против ${fmt(other.theirs)} · ${other.win ? 'победа' : 'поражение'}</p>При весе 9 Волк и Змея дают 104. Вода меняет выгодную стихию с огня на камень.</article>
 <article><label>Лучший запас силы · лимит врага ${db.limit}</label><h3>${ref.best.map(nameOf).join(' + ')}</h3>
 <p>${fmt(force(ref.best, them))} против ${fmt(force(them, ref.best))} · запас ${fmt(ref.margin)}</p>
 ${ref.wins ? 'Победных составов из текущей популяции · ' + ref.wins + ' из ' + ref.total : 'Эта популяция не побеждает при выбранном лимите. Измени решение у моста или выведи другого бойца.'}</article></div>
 <div class="buttons">${btn('reset', 'Новая попытка')}${btn('retry', 'Изменить состав →', 'primary')}</div></section>`;
}
// Заставка открывается только при загрузке страницы. До выбора игрока
// не запускаем анимацию и не перезаписываем сохранение.
function welcome() {
    const resume = db.phase !== 'prep' || db.births.length || db.chosen.length || db.guess.length;
    document.body.classList.add('welcome');
    $('game').innerHTML = `<section class="prologue" aria-labelledby="welcomeTitle">
 <div class="sigil">${icon('bell')}</div>
 <h1 id="welcomeTitle">Последний звон</h1>
 <div class="mission">Янтарный перевал</div>
 <div class="brief">
 <p>${icon('eye')}<span><b>Изучи резерв врага.</b> Ты видишь всех кандидатов. Отметь тех, кто, по твоему прогнозу, выйдет в бой. Обе стороны могут взять сколько угодно бойцов при общем весе до <b>${LIMIT}</b>.</span></p>
 <p>${icon('grid')}<span><b>Предугадай выбор Беллмана.</b> Враг ищет максимум базовой силы без учёта генов и стихий. Для каждого лимита веса он решает, взять бойца или пропустить. Например, Волк весит 6 и даёт 65 силы. Враг сравнит <b>65 + лучший результат на вес 4</b> с лучшим результатом без Волка на вес 10. Для следующего шага он сохранит большее значение.</span></p>
 <p>${icon('blade')}<span><b>Подбери стихии против его отряда.</b> Огонь → Кислота → Камень → Вода → Огонь. Каждый боец получает <b>+5%</b> силы за каждого врага, чью стихию он бьёт, и <b>−5%</b> за каждого, кому уступает. Против двух кислотных бойцов огненный получит +10%.</span></p>
 <p>${icon('dna')}<span><b>Не хватает силы?</b> В Ковене скрести двух бойцов. Выбери у первого родителя ген нужной стихии, а у второго — запасной ген. Добавь потомка в отряд. Для победы хватит равенства сил после всех бонусов.</span></p>
 </div>
 <div class="startActions">${btn('enter', (resume ? 'Продолжить' : 'К отряду') + icon('arrow'), 'primary')}${btn('learn', icon('book') + 'Пошаговое обучение', 'learn')}</div>
 </section>`;
}
function render() {
    document.body.classList.remove('welcome');
    hideTip();
    cancelAnimationFrame(sceneFrame);
    const gathering = !db.deployed && (db.phase === 'scout' || db.phase === 'reform');
    navbar();
    $('game').innerHTML = db.phase === 'prep' ? prep() : gathering ? formationScreen() : battle();
    save();
    if (gathering)
        return startFormation();
    if ($('sort'))
        $('sort').onchange = () => { sortBy = $('sort').value; render(); };
    if (db.phase !== 'prep')
        playScene();
}
function advance() {
    if (db.phase === 'scout')
        db.phase = 'pause';
    else if (['reform', 'final'].includes(db.phase))
        db.phase = 'end';
    else
        return;
    render();
    if (training())
        guide();
}
function reset() { db = fresh(); pair = []; alleles = [false, false]; sortBy = 'id'; modal.close(); render(); }
function gameClick(e) {
    hideTip();
    const button = e.target.closest('button[data-k]');
    if (!button || button.disabled)
        return;
    e.preventDefault();
    const [k, arg, arg2] = button.dataset.k.split(':'), i = Number(arg), j = Number(arg2);
    if (k === 'enter') {
        window.scrollTo(0, 0);
        return render();
    }
    if (k === 'close')
        return modal.close();
    if (k === 'reset')
        return pop('<h2>Начать заново?</h2><p>Потомки и состав этой попытки будут сброшены.</p>' + btn('close', 'Отмена') + btn('confirm', 'Начать заново', 'primary'));
    if (k === 'confirm')
        return reset();
    if (k === 'help')
        return help();
    if ($('muster') && ['deploy', 'prevDraft', 'nextDraft', 'rate', 'stop'].includes(k))
        return controlDraft(k);
    if (k === 'stop') {
        stopped = !stopped;
        button.innerText = stopped ? '▶ Продолжить' : 'Ⅱ Пауза';
        return;
    }
    if (k === 'rate') {
        rate = rate === 1 ? 2 : 1;
        button.innerText = '×' + rate;
        return;
    }
    if (k === 'clear') {
        if (i)
            db.chosen = [];
        else
            db.guess = [];
        return render();
    }
    if (k === 'skip')
        return advance();
    if (k === 'resolve' && db.phase === 'pause') {
        window.scrollTo(0, 0);
        db.limit = i;
        db.deployed = false;
        db.phase = i === 9 ? 'reform' : 'final';
        return render();
    }
    if (k === 'retry' && db.phase === 'end') {
        db.phase = 'prep';
        db.limit = 10;
        render();
        window.scrollTo(0, 0);
        return;
    }
    if (db.phase !== 'prep')
        return;
    if (k === 'lab')
        return lab();
    if (k === 'breed') {
        if (pair.includes(i)) {
            pair = pair.filter(x => x !== i);
            alleles = [false, false];
        }
        else {
            if (pair.length === 2)
                pair.pop();
            alleles[pair.length] = false;
            pair.push(i);
        }
        lab();
        selectFeedback('breed:' + i);
        return;
    }
    if (k === 'gene') {
        alleles[i] = !!j;
        return lab();
    }
    if (k === 'swap') {
        pair.reverse();
        alleles.reverse();
        return lab();
    }
    if (k === 'birth')
        return birth();
    const source = k === 'foe' ? button.querySelector('.animal').getBoundingClientRect() : null;
    if (k === 'pick' || k === 'foe') {
        const group = k === 'pick' ? db.chosen : db.guess, idx = group.indexOf(i);
        if (idx >= 0)
            group.splice(idx, 1);
        else if (mass(k === 'pick' ? team() : guess()) + (k === 'pick' ? byId(i) : enemy.find(p => p.id === i)).w <= LIMIT)
            group.push(i);
        else
            return toast('Превышен лимит снабжения. Сними одну из выбранных карт.');
    }
    if (k === 'fight' && team().length) {
        window.scrollTo(0, 0);
        db.deployed = false;
        db.phase = 'scout';
    }
    render();
    if (source)
        predictFlight(i, source);
    if (k === 'pick' || k === 'foe')
        selectFeedback(k + ':' + i);
}
document.addEventListener('click', tutorialClick);
welcome();
