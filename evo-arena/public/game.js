// Стихия i имеет преимущество против (i + 1) mod 4.
const elements = ['Огонь', 'Природа', 'Земля', 'Вода'];
const species = ['Искра', 'Гранит', 'Вьюн', 'Бриз', 'Уголёк', 'Роса'];
const colors = ['#ff946b', '#b6d870', '#eac285', '#78c5ee'];
const limits = [10, 13, 16], broken = [9, 11, 14];
const stages = ['Янтарный перевал', 'Развилка', 'Врата великанов'];
let maxCount = Infinity;
let LIMIT = limits[0];
let enemy = [];
const traits = ['hp', 'atk', 'k'];
const faults = ['', 'Тяжёлые кости', 'Слабость'];
function faultLabel(p) {
    return p.fault === 1 ? 'Тяжёлые кости +2 веса' : p.fault === 2 ? 'Слабость −20% силы' : 'Без мутации';
}
function faultDetails(p) {
    if (!p.fault)
        return 'Без мутации · нет штрафа к весу или силе.';
    const base = p.baseW ?? p.w;
    const change = p.fault === 1
        ? `Вес ${base - 2} → ${base} (+2). Сила не меняется.`
        : `Сила ${p.hp + 2 * p.atk} → ${p.power} (−20% с округлением). Вес не меняется.`;
    return `<b>${faults[p.fault]}</b> · ${change} Штраф уже учтён.${p.w > base ? ' Ветер добавляет ещё 1 к весу.' : ''}`;
}
const weight = (p, k) => Math.max(1, Math.round(p / (10 * k)));
function beast(id, kind, gene, hidden, hp, atk, k, parents = [], gen = 0) {
    const power = hp + 2 * atk;
    return { id, kind, horn: kind, wing: kind, fault: 0, gene, hidden, power, w: weight(power, k), k, hp, atk, parents, gen, uses: 2 };
}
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
// У великанов третья координата состояния — число доступных мест.
function bellman(pool, limit, count = maxCount) {
    const cap = Math.min(pool.length, count);
    const blank = () => ({ value: 0, weight: 0, ids: [], take: false });
    const layers = [Array.from({ length: cap + 1 }, () => Array.from({ length: limit + 1 }, blank))];
    for (const [j, p] of pool.entries()) {
        const prev = layers[j];
        layers.push(prev.map((row, c) => row.map((skip, w) => {
            const best = { ...skip, take: false };
            if (!c || p.w > w)
                return best;
            const prior = prev[c - 1][w - p.w];
            const take = { value: prior.value + p.power, weight: prior.weight + p.w, ids: [...prior.ids, j], take: true };
            return better(take, best) ? take : best;
        })));
    }
    const grid = layers.map(layer => layer[cap]);
    const team = grid[pool.length][limit].ids.map(i => pool[i]);
    return { grid, team, layers, cap };
}
function related(a, b) {
    return a.parents.includes(b.id) || b.parents.includes(a.id) || a.parents.some(id => b.parents.includes(id));
}
// У каждого количественного признака свой независимый выбор родителя.
// Игрок закрепляет один признак (с кристаллом — два). Вес всегда производный.
function childOf(a, b, id, genes, locks, roll = Math.random) {
    if (a.id === b.id || !a.uses || !b.uses)
        throw Error('Недоступная пара');
    const from = (trait) => [a, b][locks.find(l => l.trait === trait)?.side ?? (roll() < .5 ? 0 : 1)];
    const health = from('hp'), attack = from('atk'), metabolism = from('k');
    const kid = beast(id, a.kind, genes[0] ? a.hidden : (a.baseGene ?? a.gene), genes[1] ? b.hidden : (b.baseGene ?? b.gene), health.hp, attack.atk, metabolism.k, [a.id, b.id], 1 + Math.max(a.gen, b.gen));
    kid.origins = [health.id, attack.id, metabolism.id];
    kid.horn = b.horn;
    kid.wing = metabolism.wing;
    if (roll() < risk(a, b)) {
        const inherited = [a.fault, b.fault].filter(Boolean);
        kid.fault = inherited.length ? inherited[Math.floor(roll() * inherited.length)] : roll() < .5 ? 1 : 2;
        if (kid.fault === 1)
            kid.w += 2;
        else
            kid.power = Math.round(kid.power * .8);
    }
    return kid;
}
function risk(a, b) {
    return Math.min(.8, (related(a, b) ? .6 : .1) + (a.fault ? .25 : 0) + (b.fault ? .25 : 0));
}
// Для разбора боя достаточно хранить лучший состав при том же весе и
// тех же разностях числа огненных и земляных, природных и водных.
// От этих двух разностей полностью зависят ответные бонусы врага, включая порог 40%.
function reference(pool, foes, cap = LIMIT) {
    const states = new Map([[0, { t: [], w: 0, x: 0, y: 0, v: 0 }]]);
    for (const p of pool) {
        const value = p.power * (100 + bonus(p, foes));
        for (const s of Array.from(states.values())) {
            const w = s.w + p.w;
            if (w > cap || s.t.length >= maxCount)
                continue;
            const x = s.x + [1, 0, -1, 0][p.gene], y = s.y + [0, 1, 0, -1][p.gene];
            const key = (Number.isFinite(maxCount) ? (s.t.length + 1) * 1000000 : 0) + w * 10000 + x * 100 + y, v = s.v + value;
            if ((states.get(key)?.v ?? -1) < v)
                states.set(key, { t: [...s.t, p], w, x, y, v });
        }
    }
    let best = [], margin = -Infinity;
    for (const s of states.values())
        if (s.w) {
            const delta = s.v - force(foes, s.t);
            if (delta > margin) {
                margin = delta;
                best = s.t;
            }
        }
    return { best, margin };
}
// Эффект перевала не передаётся по наследству и не суммируется при загрузке.
function localize(p, zone) {
    p.baseW ??= p.w;
    p.baseGene ??= p.gene;
    p.w = p.baseW + Number(zone === 1 && p.baseW >= 6);
    p.gene = zone === 2 ? p.hidden : p.baseGene;
    return p;
}
// Резервы подобраны заранее. Внутри боя жеребьёвки нет.
// Каждая четвёрка хранит стихию, здоровье, атаку и коэффициент веса.
// Для каждого этапа есть три раскладки. При разрушении моста меняются
// минимум два участника оптимального отряда и баланс стихий.
const encounterPools = [
    // Этап 1. Лимиты 10 и 9
    [
        [[3, 29, 18, 1.08], [1, 32, 13, 1.16], [1, 25, 15, 1.1], [0, 22, 11, 1.1], [3, 19, 10, 1.23], [2, 7, 3, 0.85]],
        [[1, 34, 14, 1.03], [2, 10, 8, 0.87], [0, 22, 8, 0.95], [3, 30, 12, 1.08], [3, 25, 15, 1.08], [1, 18, 8, 1.13]],
        [[3, 29, 13, 0.92], [0, 27, 19, 1.08], [2, 32, 11, 1.08], [1, 15, 7, 0.97], [0, 14, 9, 1.07], [2, 23, 16, 1.1]],
    ],
    // Второй бой. У ветра и затмения разные резервы.
    [
        [[0, 27, 15, 1], [1, 19, 10, 1], [2, 21, 6, 1], [3, 12, 7, 1.05], [0, 26, 12, 1.06], [2, 17, 14, 1.1], [1, 26, 19, 1]],
        [[2, 25, 15, 1.04], [0, 24, 9, 1.08], [1, 25, 17, 1], [2, 23, 11, 1], [3, 18, 8, 1.12], [0, 14, 8, 1], [3, 19, 14, 1.13]],
        [[1, 28, 15, 1], [0, 18, 9, 1.1], [1, 24, 9, 1], [3, 16, 8, 1.1], [2, 21, 14, 1], [3, 23, 11, 1.1], [0, 26, 18, 1]]
    ],
    [
        [[1, 28, 17, 1.04], [1, 19, 12, 1], [2, 22, 17, 1.12], [1, 17, 9, 1.1], [3, 26, 15, 1], [1, 14, 11, 1.05], [2, 20, 11, 1.05], [3, 23, 14, 1.02]],
        [[2, 28, 17, 1.04], [0, 19, 12, 1], [1, 22, 17, 1.12], [0, 17, 9, 1.1], [3, 26, 15, 1], [2, 14, 11, 1.05], [1, 20, 11, 1.05], [0, 23, 14, 1.02]],
        [[3, 28, 17, 1.04], [1, 19, 12, 1], [3, 22, 17, 1.12], [1, 17, 9, 1.1], [2, 26, 15, 1], [2, 14, 11, 1.05], [0, 20, 11, 1.05], [0, 23, 14, 1.02]]
    ]
];
// Индексы портретов внутри атласов. В стае игрока таких бойцов нет.
const factions = [
    { name: 'Янтарная дружина', offset: 0, units: ['Рысь', 'Лис', 'Олень', 'Медведь', 'Барсук', 'Вепрь', 'Морж', 'Тюлень'] },
    { name: 'Стражи небес', offset: 6, units: ['Орёл', 'Сова', 'Сокол', 'Ворон', 'Муфлон', 'Йети', 'Сильф'] },
    { name: 'Двор затмения', offset: 13, units: ['Лич', 'Тень', 'Вампир', 'Анубис', 'Банши', 'Горгулья', 'Мумия'] },
    { name: 'Орден охотников', offset: 0, units: ['Маршал', 'Лучница', 'Молот', 'Алхимик', 'Оборотень', 'Ведьма', 'Колосс', 'Стрелок'] }
];
function makeEnemy(level, variant, zone = 0) {
    const firstId = level === 0 ? 11 : 101;
    // На перевале по два разных портрета на стихию. Порядок карт и параметры боя сохраняются.
    const seen = [0, 0, 0, 0];
    return encounterPools[level][variant].map(([gene, hp, atk, k], index) => {
        const unit = localize(beast(firstId + index, index % 6, gene, (gene + 1 + index % 3) % 4, hp, atk, k), zone);
        unit.faction = level === 0 ? 0 : level === 2 ? 3 : zone === 2 ? 2 : 1;
        unit.rank = level === 0 ? gene * 2 + seen[gene]++ : index;
        return unit;
    });
}
const icons = {
    flame: 'M12 2C14 9 21 9 20 16a8 8 0 0 1-16 0c0-4 3-7 5-9v5q5-4 3-10ZM9 20q-1-4 3-6 4 3 3 6',
    leaf: 'M21 3C20 17 16 22 7 19S3 5 13 5Q17 5 21 3ZM2 22L15 10M9 15V11M11 13H15',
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
function gene(g, mini = false) { return `<span class="gene" style="color:${colors[g]}" title="${elements[g]}">${icon(['flame', 'leaf', 'rock', 'drop'][g])}${mini ? '' : elements[g]}</span>`; }
function scene() { return '<span class="land" aria-hidden="true"></span>'; }
// У всех шести портретов совпадают линии глаз и основания рогов.
// Каждая деталь выбирается отдельно, в том числе у потомков второго поколения.
const scaleHue = [8, 100, 34, 205];
const naturalHue = [8, 34, 100, 222, 8, 189];
function dragonPart(part, kind, gene) {
    const shift = [0, 2, 1, 3, 0, 3][kind] === gene ? 0 : scaleHue[gene] - naturalHue[kind];
    const col = kind % 3, row = Math.floor(kind / 3);
    return `<span class="dragonPart ${part}" style="background-position:${col * 50}% ${row * 100}%;${shift ? 'filter:hue-rotate(' + shift + 'deg)' : ''}"></span>`;
}
function portrait(p) {
    if (p.faction !== undefined) {
        const order = p.faction === 3, amber = p.faction === 0;
        const cols = order || amber ? 4 : 5, rows = order || amber ? 2 : 4;
        const index = factions[p.faction].offset + p.rank;
        const x = index % cols, y = Math.floor(index / cols);
        return `<span class="animal rival ${amber ? 'amberGuard' : order ? 'hunter' : 'localFoe'}" role="img" aria-label="${nameOf(p)}, ${elements[p.gene]}" style="--hx:${x * 100 / (cols - 1)}%;--hy:${y * 100 / (rows - 1)}%"></span>`;
    }
    const horn = p.horn ?? p.kind, wing = p.wing ?? p.kind;
    const head = dragonPart('headPart', p.kind, p.gene);
    const crown = horn === p.kind ? '' : dragonPart('hornPart horn' + horn, horn, p.gene);
    const mantle = wing === p.kind ? '' : dragonPart('wingPart', wing, p.gene);
    return `<span class="animal dragonFace" role="img" aria-label="${nameOf(p)}, ${elements[p.gene]}" style="--jewel:${colors[p.hidden]}"><span class="dragonFrame">${head}${crown}${mantle}${p.gen ? '<span class="bloodGem"></span>' : ''}</span></span>`;
}
// Один забег. Составы и награды выбираются один раз и переживают перезагрузку.
const dragonNames = [...species, 'Заря', 'Янтарь', 'Кремень', 'Луна', 'Дымок', 'Иней', 'Шторм', 'Вереск', 'Лава', 'Гром', 'Ива', 'Шип', 'Малахит', 'Туча', 'Сапфир', 'Ручей', 'Рассвет', 'Ливень', 'Туман', 'Комета', 'Север', 'Сумрак', 'Гроза', 'Оникс', 'Солнце'];
function fresh(practice = false) {
    const pool = founders();
    if (!practice) {
        const carrier = beast(4, 3, 3, 2, 26, 18, 1.25);
        carrier.fault = 1;
        carrier.w += 2;
        pool[3] = carrier;
    }
    const names = dragonNames.slice();
    // Клички не кодируют породу. Пусть у каждой стаи будут свои имена потомков.
    if (!practice)
        for (let i = names.length - 1; i > 6; i--) {
            const j = 6 + Math.floor(Math.random() * (i - 5));
            [names[i], names[j]] = [names[j], names[i]];
        }
    return { fork: 1, treeBook: {}, firstEnemy: 0, pool, names, checkpoint: structuredClone(pool), level: 0, lives: 3, chosen: [], guess: [],
        births: [], phase: 'prep', quick: false, deployed: false, limit: 10, extra: 0, crystal: false,
        notes: [], scores: [],
        variants: stages.map(() => practice ? 0 : Math.floor(Math.random() * 3)),
        eggs: stages.map(() => ({ kind: Math.floor(Math.random() * 6), gene: Math.floor(Math.random() * 4),
            hidden: Math.floor(Math.random() * 4), hp: 18 + Math.floor(Math.random() * 11), atk: 10 + Math.floor(Math.random() * 7), k: (100 + Math.floor(Math.random() * 16)) / 100 })) };
}
const brokenLimit = () => broken[db.level];
const zoneId = () => db.level === 1 ? db.fork : db.level === 2 ? 3 : 0;
const stageName = () => locationsData[zoneId()].name;
const slots = () => 2 + db.extra;
const remaining = () => slots() - db.births.length;
function setStage() {
    LIMIT = limits[db.level];
    maxCount = db.level === 2 ? 3 : Infinity;
    db.pool.forEach(p => localize(p, zoneId()));
    enemy = foesAt(zoneId());
}
function clearPair() {
    pair = [];
    alleles = [false, false];
    locks = [];
}
function prepareStage() {
    setStage();
    clearPair();
    db.chosen = [];
    db.guess = [];
    db.births = [];
    db.notes = [];
    db.treeBook = {};
    db.firstEnemy = 0;
    db.limit = LIMIT;
    db.quick = false;
    db.deployed = false;
    db.phase = 'prep';
    modal.close();
    window.scrollTo(0, 0);
    render();
}
function retryBattle() {
    if (!db.lives || db.phase !== 'end' || wonBattle())
        return;
    db.pool = structuredClone(db.checkpoint);
    prepareStage();
}
function egg() {
    const e = db.eggs[db.level];
    return beast(db.pool.length + 1, e.kind, e.gene, e.hidden, e.hp, e.atk, e.k);
}
function wonBattle() { return clash(team(), bellman(enemy, db.limit).team).win; }
function takePrize(choice) {
    if (db.phase !== 'reward' || ![0, 1, 2].includes(choice) || db.level >= stages.length - 1)
        return;
    if (choice === 0)
        db.pool.push(egg());
    db.extra = choice === 1 ? 1 : 0;
    db.crystal = choice === 2;
    db.checkpoint = structuredClone(db.pool);
    db.level++;
    chime(2);
    prepareStage();
}
function journey() {
    return '<div class="journey" aria-label="Прогресс забега">' + stages.map((title, i) => `<span class="${i === db.level ? 'current' : i < db.level ? 'passed' : ''}" title="${title} · вес ${limits[i]}">${i < db.level ? '✓' : i + 1}</span>`).join('') + '</div>';
}
function hearts() {
    return `<span class="hearts" aria-label="Осталось жизней ${db.lives}" title="Осталось жизней · ${db.lives}">${'♥'.repeat(db.lives)}<i>${'♥'.repeat(3 - db.lives)}</i></span>`;
}
function prizeView() {
    const p = egg(), target = db.level === 0 ? db.fork : 3, next = foesAt(target);
    return `<section class="prizes"><label>Победа · перевал ${db.level + 1} из 3</label>
 <h1>Выбери одну награду</h1>
 <p>Дальше — ${locationsData[target].name}. Лимит веса ${limits[db.level + 1]}. Вот стихии в резерве врага.</p>
 <div class="omens">${elements.map((_, i) => gene(i) + ' × ' + next.filter(x => x.gene === i).length).join('　')}</div>
 <div class="gifts">
 ${btn('prize:0', `<label>До конца забега</label><div class="relic">${portrait(p)}</div><h2>Дракон · ${nameOf(p)}</h2>
 <p>${gene(p.gene)}　◇ ${gene(p.hidden)}<br>Вес ${p.w} · сила ${p.power}<br>HP ${p.hp} · атака ${p.atk} · k ${p.k}</p><strong>Взять в стаю</strong>`)}
 ${btn('prize:1', `<label>На следующий бой</label><div class="relic green">${icon('dna')}</div><h2>Эссенция жизни</h2>
 <p>Три скрещивания вместо двух. Выведи ещё одного дракона и сохрани его до конца забега.</p><strong>Получить попытку</strong>`)}
 ${btn('prize:2', `<label>На следующий бой</label><div class="relic blue">${icon('shield')}</div><h2>Кристалл наследования</h2>
 <p>У первого потомка закрепи сразу две характеристики. Третья достанется от случайного родителя.</p><strong>Забрать кристалл</strong>`)}
 </div>${journey()}</section>`;
}
function notebook() {
    const current = guess(), limit = brokenLimit();
    const same = (n) => n.length === current.length && current.every(p => n.includes(p.id));
    const saved = db.notes.some(same);
    const row = (t) => `<div class="draftSquad">${t.length ? `<div>${tokens(t)}</div>${t.map(nameOf).join(' · ')}` : 'Выбери бойцов в резерве врага'}</div>
 <div class="draftStats"><b>${icon('bag')} ${mass(t)} / ${LIMIT}　${icon('blade')} ${strength(t)} силы</b>
 <small>${t.length ? mass(t) <= limit ? 'Поместится после диверсии' : 'После диверсии перевес на ' + (mass(t) - limit) : 'Состав пока пуст'}</small></div>`;
    pop(`<section class="draftBook"><label>Бой ${db.level + 1} · резерв врага</label><h2>Черновик</h2>
 <p>Записывай возможные отряды врага, чтобы не держать их в голове. Отметь бойцов в верхнем ряду или в дереве, сохрани состав и сравни его с другими.</p>
 <label>Текущий прогноз</label>
 <div class="draftRow activeDraft">${row(current)}${btn('jot', saved ? 'Уже записан' : 'Записать отряд', 'teal', !current.length || saved)}</div>
 <label>Мои записи · ${db.notes.length}</label>
 ${db.notes.map((n, i) => `<div class="draftRow">${row(enemy.filter(p => n.includes(p.id)))}${btn('restore:' + i, 'В прогноз', '', same(n))}${btn('forget:' + i, 'Удалить', 'clear')}</div>`).join('') || '<p>Здесь появятся варианты с портретами, весом и силой.</p>'}
 <p>Записи хранятся до конца этого боя. С новым лимитом после разрушения моста у врага останется ${limit} единиц веса.</p>
 ${btn('close', 'К резерву', 'primary')}</section>`);
}
function ancestry(p) {
    if (!p.origins)
        return '';
    return '<div class="sourcesRow">' + p.origins.map((id, i) => '<span>' + ['HP', 'Атака', 'Метаболизм'][i] + ' <b>' + p[traits[i]] + '</b> ← ' + nameOf(byId(id)) + '</span>').join('') + '</div>';
}
function lineage(id) {
    const p = byId(id) || db.pool[0];
    const cross = (q) => `<button data-k="family:${q.id}">${portrait(q)}${nameOf(q)} · ${q.gen + 1} пок.</button>`;
    const kids = db.pool.filter(b => b.parents.includes(p.id));
    pop(`<label>Питомник · ${db.pool.length} драконов</label><h2>Родословная</h2>
 <div class="family"><div class="progeny">${portrait(p)}<div><h2>${nameOf(p)} · ${gene(p.baseGene ?? p.gene)}</h2>
 <p>Скрытый ген ${gene(p.hidden)}${zoneId() === 2 ? ' (сейчас активен)' : ''} · поколение ${p.gen + 1} · осталось скрещиваний ${p.uses}</p>
 <p>HP ${p.hp} · атака ${p.atk} · метаболизм ${p.k} · вес ${p.w} · сила ${p.power}</p>
 <p>${faultDetails(p)}</p>${ancestry(p)}</div></div>
 <label>Родители</label><div>${p.parents.map(x => cross(byId(x))).join('') || 'Основатель линии'}</div>
 <label>Потомки</label><div>${kids.map(cross).join('') || 'Пока нет'}</div>
 <label>Вся стая</label><div>${db.pool.map(cross).join('')}</div></div>`);
}
// Короткие сигналы без загрузки аудиофайлов. Звук включается по желанию.
let audioCtx, sound = false;
try {
    sound = localStorage.getItem('pass-sound') === 'on';
}
catch { }
function chime(kind) {
    if (!sound || !window.AudioContext)
        return;
    try {
        const ctx = audioCtx ??= new AudioContext();
        if (ctx.state === 'suspended')
            void ctx.resume();
        [[330, 262, 196], [392, 494, 587], [392, 494, 587, 784]][kind].forEach((frequency, i) => {
            const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + i * .095;
            osc.frequency.value = frequency;
            gain.gain.setValueAtTime(.001, t);
            gain.gain.exponentialRampToValueAtTime(.055, t + .025);
            gain.gain.exponentialRampToValueAtTime(.001, t + .45);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + .46);
        });
    }
    catch { }
}
// Партитура «Полёт над перевалом». Синтезируем один цикл без сетевых запросов.
// Повторяющиеся ноты рассчитываются один раз, хвосты переходят в начало петли.
function composeFlight(ctx) {
    const rate = 24000, beat = .4, bar = 6 * beat;
    const chords = [[38, 50, 57, 62, 65, 69], [34, 50, 53, 58, 62, 65], [41, 48, 53, 57, 60, 65], [36, 48, 55, 60, 64, 67], [31, 50, 55, 58, 62, 67], [33, 49, 52, 57, 64, 69]];
    const sequence = [0, 1, 2, 3, 4, 1, 4, 5, 0, 1, 2, 3, 4, 1, 5, 0, 1, 3, 0, 2, 4, 1, 3, 5, 0, 1, 2, 3, 4, 1, 5, 0];
    const melody = [
        [69, 0, 72, 74, 0, 0], [77, 0, 76, 74, 0, 72], [69, 0, 0, 67, 0, 65], [67],
        [65, 0, 67, 69, 0, 72], [74, 0, 0, 72, 69, 67], [65, 0, 62, 65, 0, 67], [64],
        [], [], [72, 0, 74, 77], [76, 0, 0, 72],
        [74, 0, 72, 70, 0, 69], [67, 0, 65, 62, 0, 65], [64, 0, 0, 61], [62]
    ];
    const buffer = ctx.createBuffer(1, Math.round(rate * sequence.length * bar), rate);
    const track = buffer.getChannelData(0), cache = new Map();
    function note(kind, start, m, duration, volume) {
        const key = kind + '-' + m + '-' + duration;
        let sample = cache.get(key);
        if (!sample) {
            const omega = 2 * Math.PI * 440 * 2 ** ((m - 69) / 12);
            sample = new Float32Array(Math.round(duration * rate));
            for (let i = 0; i < sample.length; i++) {
                const t = i / rate, x = t * omega, tail = duration - t;
                let y = 0;
                if (kind === 'harp') {
                    const decay = Math.exp(-1.5 * t);
                    y = (Math.sin(x) + decay * (.42 * Math.sin(2 * x) + .16 * Math.sin(3 * x) + .09 * Math.sin(4 * x))) * decay * Math.min(1, t * 150);
                }
                else if (kind === 'strings') {
                    y = (Math.sin(x) + .48 * Math.sin(x * 1.003) + .48 * Math.sin(x * .997) + .2 * Math.sin(x * 2)) * Math.sin(Math.PI * t / duration);
                }
                else if (kind === 'flute') {
                    const phase = x + .22 * Math.sin(t * 31) * Math.min(1, t * 3);
                    y = (Math.sin(phase) + .15 * Math.sin(2 * phase) + .06 * Math.sin(3 * phase)) * Math.min(1, t * 13, tail * 5);
                }
                else
                    y = Math.sin(x + 10 * (1 - Math.exp(-34 * t))) * Math.exp(-7 * t) * Math.min(1, t * 120);
                sample[i] = y * Math.min(1, tail * 17);
            }
            cache.set(key, sample);
        }
        const offset = Math.round(start * rate);
        for (let i = 0; i < sample.length; i++)
            track[(i + offset) % track.length] += volume * sample[i];
    }
    sequence.forEach((ch, b) => {
        const c = chords[ch], start = b * bar;
        note('strings', start, c[0], 3.4, .15);
        for (let j = 1; j <= 3; j++)
            note('strings', start + .07 * j, c[j], 3, .06);
        const pattern = [[1, 2, 4, 3, 5, 4], [1, 3, 4, 5, 3, 2], [1, 4, 3, 2, 4, 3]][b % 3];
        pattern.forEach((h, j) => note('harp', start + j * beat, c[h], 3.2, j ? .17 : .27));
        if (b >= 8 && b < 30) {
            note('drum', start, 35, 1, .26);
            note('drum', start + 1.2, 40, 1, .115);
        }
        if (b >= 16 && b < 24) {
            for (const j of [0, 2, 3, 5])
                note('harp', start + j * beat, c[[4, 5, 3, 4, 5, 3][j]] + 12, 2, .085);
        }
        else {
            const line = melody[b % 16];
            line.forEach((m, j) => {
                if (!m)
                    return;
                const next = line.findIndex((v, k) => k > j && v > 0);
                note('flute', start + j * beat, m, ((next < 0 ? 6 : next) - j) * beat + .08, .21);
            });
        }
    });
    for (let i = 0; i < track.length; i++)
        track[i] = .42 * Math.tanh(track[i] + .13 * track[(i + track.length - 5112) % track.length]);
    return buffer;
}
let musicCtx, theme, started = false, muted = false;
try {
    muted = localStorage.getItem('flight-mute') === '1';
}
catch { }
let themeGain;
const audible = () => !!theme && musicCtx.state === 'running' && !muted;
function mixer() {
    return `<button type="button" class="musicToggle" data-k="music" aria-label="Фоновая музыка" aria-pressed="${audible()}"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M12 6 28 3v19a5.5 4  -24 1 1-3-3.5V10l-10 2v13a5.5 4 -24 1 1-3-3.5Z"/><path class="muteLine" d="M4 3l25 26" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></button>`;
}
function refreshMusic() {
    document.querySelectorAll('[data-k="music"]').forEach(button => button.setAttribute('aria-pressed', String(audible())));
}
async function syncMusic() {
    try {
        if (!started || document.hidden || muted) {
            if (musicCtx)
                await musicCtx.suspend();
        }
        else {
            if (!musicCtx) {
                musicCtx = new AudioContext();
                musicCtx.onstatechange = refreshMusic;
            }
            await musicCtx.resume();
            if (!theme && !muted && !document.hidden) {
                const source = musicCtx.createBufferSource();
                source.buffer = composeFlight(musicCtx);
                source.loop = true;
                themeGain = musicCtx.createGain();
                source.connect(themeGain).connect(musicCtx.destination);
                source.start();
                theme = source;
            }
        }
    }
    catch (error) {
        console.warn('Музыка', error);
        toast('Проверь разрешение на звук в браузере.');
    }
    refreshMusic();
}
function setMusic() {
    muted = audible();
    started = true;
    try {
        localStorage.setItem('flight-mute', muted ? '1' : '0');
    }
    catch { }
    void syncMusic();
}
document.addEventListener('visibilitychange', syncMusic);
document.addEventListener('click', e => {
    if (e.target.closest('[data-k="enter"],[data-k="learn"],[data-k="confirm"]')) {
        started = true;
        void syncMusic();
    }
}, true);
// Удар большого колокола и короткая каденция в ре мажоре.
// Отдельная шина позволяет убрать хвост звука при пропуске финала.
function playLastBell() {
    if (!audible())
        return;
    const ctx = musicCtx, start = ctx.currentTime, output = ctx.createGain();
    output.connect(ctx.destination);
    themeGain.gain.cancelScheduledValues(start);
    themeGain.gain.setTargetAtTime(.035, start, .11);
    function tone(frequency, delay, peak, duration, attack = .012) {
        const osc = ctx.createOscillator(), gain = ctx.createGain(), t = start + delay;
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(peak, t + attack);
        gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
        osc.connect(gain).connect(output);
        osc.start(t);
        osc.stop(t + duration);
    }
    [0.5, 1, 1.19, 1.51, 2, 2.77, 3.98, 5.4].forEach((ratio, i) => {
        tone(293.66 * ratio, .22, [.11, .16, .055, .07, .07, .04, .03, .015][i], 5.9 - i * .53);
    });
    [[146.83, 220, 293.66], [196, 293.66, 392], [220, 329.63, 440], [146.83, 220, 293.66, 369.99, 440, 587.33]].forEach((chord, i) => {
        chord.forEach((f, j) => tone(f, 1.1 + .83 * i + .07 * j, .062, i === 3 ? 2.15 : 1.75, .28));
    });
    [440, 587.33, 659.26, 739.99, 880, 1174.66].forEach((f, i) => tone(f, 2.25 + i * .36, .046, 1.72));
    return () => {
        const now = ctx.currentTime;
        output.gain.setTargetAtTime(0, now, .025);
        themeGain.gain.setTargetAtTime(1, now, .35);
        window.setTimeout(() => output.disconnect(), 180);
    };
}
let locks = [];
const lockCount = () => db.crystal && !db.births.length ? 2 : 1;
const traitName = { hp: 'Здоровье', atk: 'Атака', k: 'Метаболизм' };
function eggSigil() {
    return `<svg class="egg" viewBox="0 0 108 112" fill="none" aria-hidden="true">
 <defs><radialGradient id="opal" cx=".34" cy=".24" r=".75"><stop stop-color="#f8e4ad"/><stop offset=".32" stop-color="#6ec5bd"/><stop offset=".78" stop-color="#225165"/><stop offset="1" stop-color="#122039"/></radialGradient></defs>
 <g stroke="#efcf91"><ellipse cx="54" cy="95" rx="45" ry="9"/><ellipse cx="54" cy="95" rx="37" ry="5"/>
 <path fill="url(#opal)" stroke-width="2" d="M54 10C37 10 21 46 21 65a33 33 0 0 0 66 0C87 46 71 10 54 10Z"/>
 <path d="M25 46Q54 68 83 46M28 38Q54 58 80 38M21 65Q54 90 87 65M21 71Q54 98 87 71M54 23V8M37 18l-8-8M71 18l8-8"/>
 <path fill="#173041" d="m54 40 12 20-12 21-12-21Z"/><path fill="#ffde90" d="m54 49 5 11-5 10-5-10Z"/></g></svg>`;
}
function lab(hatched = false) {
    const [a, b] = pair.map(byId), can = remaining() > 0;
    const priorScroll = modal.open ? (modal.querySelector('.brood')?.scrollTop || 0) : 0;
    const source = (p, i) => `<div class="source" data-parent="${i}"><label>${zoneId() === 2 ? (i ? 'Б · Стихия этого боя' : 'А · После затмения') : (i ? 'Б · Скрытый ген' : 'А · Активная стихия')}</label>${p ? `<div class="elder" draggable="${!training()}" data-return-id="${p.id}" ${training() ? '' : 'title="Перетащи в верхний ряд, чтобы вернуть в стаю"'}><div class="orb" style="--shine:${colors[p.gene]}">${portrait(p)}</div><div><h3>${nameOf(p)}</h3><small>Поколение ${p.gen + 1} · КПД ${efficiency(p).toFixed(1)}</small>${p.fault ? `<small class="mutationTag">${faultLabel(p)}</small>` : ''}</div></div>
 ${btn('gene:' + i + ':0', gene(p.baseGene ?? p.gene), !alleles[i] ? 'on' : '')}${btn('gene:' + i + ':1', '◇ ' + gene(p.hidden), alleles[i] ? 'on' : '')}
 <div class="traitList">${traits.map((t, j) => btn('lock:' + i + ':' + j, traitName[t] + ' <b>' + p[t] + '</b>', locks.some(l => l.trait === t && l.side === i) ? 'on' : '')).join('')}</div>` : `<div class="hollow">${icon('plus')}</div><p>${i ? 'Второй родитель' : 'Первый родитель'}</p>`}</div>`;
    const preview = () => {
        if (!a || !b)
            return eggSigil() + '<h3>Драконье яйцо</h3><small>Нажми на карточку или перетащи её на место А или Б</small>';
        const randomTraits = traits.length - locks.length;
        const kids = Array.from({ length: 1 << randomTraits }, (_, m) => {
            let bit = 0;
            return localize(childOf(a, b, db.pool.length + 1, alleles, locks, () => bit < randomTraits ? ((m >> bit++) & 1) : 1), zoneId());
        });
        // В прогнозе перечисляем все независимые варианты без мутации.
        const range = (f) => {
            const values = kids.map(f), lo = Math.min(...values), hi = Math.max(...values);
            return lo === hi ? String(lo) : lo + '–' + hi;
        };
        const kid = kids[0];
        return `<h3>${nameOf(kid)} · ${gene(kid.gene)} ${zoneId() === 2 ? ' · после ' + gene(kid.baseGene, true) : '◇ ' + gene(kid.hidden, true)}</h3>
   <div class="previewPair"><div class="orb" style="--shine:${colors[kid.gene]}">${portrait(kid)}</div><div><b>Вес ${range(p => p.w)}</b><br>Сила ${range(p => p.power)}<br>КПД ${range(p => Number(efficiency(p).toFixed(1)))}<br><small>До штрафа за мутацию</small></div></div>
   <small>Голова от А, рога от Б. Крылья от того, кто передаст метаболизм.</small>`;
    };
    const last = byId(db.births.at(-1));
    const instruction = zoneId() === 2 && (!a || !b) ? 'Сначала выбери А для будущих боёв, затем Б для боя при затмении.' : !a ? '1 · Выбери родителя А. Он передаст голову и активную стихию.' :
        !b ? '2 · Выбери родителя Б. Он передаст рога и скрытый ген.' :
            '3 · Выбери стихии и закрепи ' + (lockCount() === 2 ? 'две характеристики' : 'одну характеристику') + '. Для остальных игра выбирает родителя независимо с шансом 50%.';
    pop(`<div class="sanctum"><label>Селекция · осталось ${remaining()} из ${slots()} ${lockCount() === 2 ? '　◆ Кристалл активен' : ''}</label><h2>Ковен</h2>${zoneId() ? '<p class="zoneTip">' + locationsData[zoneId()].rule + ' Прогноз учитывает условие.</p>' : ''}
 ${last && !a && !b ? `<div class="log newborn ${hatched ? 'hatched' : ''}" style="--shine:${colors[last.gene]}"><div class="inherit">${portrait(byId(last.parents[0]))} + ${portrait(byId(last.parents[1]))} ${icon('arrow')} <div class="orb">${portrait(last)}</div></div><div><label>Новый дракон · поколение ${last.gen + 1}</label><h3>${last.parents.map(id => nameOf(byId(id))).join(' × ')} → ${nameOf(last)}　${gene(last.gene)} ${zoneId() === 2 ? ' · после ' + gene(last.baseGene, true) : '◇ ' + gene(last.hidden, true)}</h3>
 <p>Вес ${last.w} · сила ${last.power} · КПД ${efficiency(last).toFixed(1)}</p><p>${faultDetails(last)}</p>${ancestry(last)}</div>${btn('close', 'К отряду', 'teal')}</div>` : ''}
 ${can ? `<p>${instruction} Каждый дракон даёт до двух потомков.</p>
 <div class="brood"><div class="cards own" style="--n:${Math.min(7, db.pool.length)}">${db.pool.map(p => card(p, 'breed')).join('')}</div></div>
 <div class="sources">${source(a, 0)}<div class="source result"><label>Потомок · прогноз</label>${preview()}</div>${source(b, 1)}</div>
 <div class="risk">${a && b ? `<b>${related(a, b) ? 'Близкое родство' : 'Нет близкого родства'} · риск мутации ${Math.round(100 * risk(a, b))}%</b>　${[...new Set([a.fault, b.fault].filter(Boolean))].map(i => i === 1 ? 'Тяжёлые кости (+2 веса)' : 'Слабость (−20% силы)').join(' или ') || 'Тяжёлые кости (+2 веса) или Слабость (−20% силы)'}. ` : 'Ген со знаком ◇ скрыт у родителя. У потомка он может стать активным.'}</div>
 <div class="buttons">${btn('swap', 'Поменять А и Б', '', !a || !b)}${a && b ? '<span>Закреплено ' + locks.length + ' / ' + lockCount() + '</span>' : ''}${btn('birth', 'Вывести потомка', 'primary', !a || !b || locks.length !== lockCount())}</div>` : '<p>Попытки на этот бой закончились. После победы они восстановятся.</p>'}
 <details><summary>Признаки, мутации и родство</summary>${geneRules()}</details>
 ${btn('close', 'К отряду →', 'wide')}</div>`);
    const brood = modal.querySelector('.brood');
    if (brood) {
        brood.scrollTop = priorScroll;
        brood.querySelectorAll('.breed:enabled').forEach(card => card.draggable = true);
    }
}
function geneRules() {
    return `<p>Сила = HP + 2 × атака. Вес = сила / (10 × метаболизм k), округлённый до целого, минимум 1. КПД на карте равен силе, делённой на итоговый вес.</p>
 <p>Родитель А передаёт форму головы и активную стихию, Б — рога и скрытую стихию. Узор показывает скрытый ген. Его можно активировать в следующем поколении. Форма крыльев наследуется вместе с k.</p>
 <p>Риск мутации 10%. У родителей с общим предком в первом поколении и у пары родитель–потомок риск 60%. Каждая мутация родителей прибавляет 25 процентных пунктов (предел 80%). При срабатывании передаётся один из их дефектов. Если оба здоровы, выпадет один из двух с равной вероятностью.</p>
 <p>Тяжёлые кости дают +2 к весу. Слабость снижает силу на 20% с округлением, вес сохраняется. На повторную попытку после поражения возвращаются драконы, с которыми ты начал этот этап.</p>`;
}
function toggleLock(side, trait) {
    const prior = locks.find(l => l.trait === trait);
    locks = locks.filter(l => l !== prior);
    if (prior?.side !== side) {
        if (locks.length === lockCount())
            locks.shift();
        locks.push({ side, trait });
    }
    lab();
}
function birth() {
    if (!pair[0] || !pair[1] || remaining() <= 0 || locks.length !== lockCount())
        return;
    const [a, b] = pair.map(byId);
    // Повторяемый пример обучения, все значения получаются обычным наследованием.
    const kid = childOf(a, b, db.pool.length + 1, alleles, locks, training() ? () => .2 : Math.random);
    localize(kid, zoneId());
    a.uses--;
    b.uses--;
    db.pool.push(kid);
    db.births.push(kid.id);
    chime(1);
    clearPair();
    render();
    lab(true);
}
// Нулевой id означает свободное место. Это позволяет сначала заполнить Б.
function chooseParent(id, slot) {
    if (!byId(id)?.uses || remaining() <= 0)
        return;
    const from = pair.indexOf(id);
    if (slot === undefined && from >= 0) {
        pair[from] = 0;
        alleles[from] = false;
    }
    else {
        const to = slot ?? (pair[0] ? 1 : 0);
        if (from === to)
            return;
        const inherited = from >= 0 && alleles[from];
        if (from >= 0) {
            pair[from] = pair[to] || 0;
            alleles[from] = alleles[to];
        }
        pair[to] = id;
        alleles[to] = inherited;
    }
    locks = [];
    lab();
    selectFeedback('breed:' + id);
}
let draggedParent = null;
function finishParentDrag() {
    draggedParent?.classList.remove('moving');
    draggedParent = null;
    modal.classList.remove('draggingParent');
    modal.querySelectorAll('.canDrop,.returnTarget').forEach(el => el.classList.remove('canDrop', 'dropHere', 'returnTarget'));
}
document.addEventListener('dragstart', e => {
    const card = e.target.closest('.sanctum :is(.breed,.elder)[draggable="true"]');
    if (!card)
        return;
    if (training() && card !== spotTarget) {
        e.preventDefault();
        return;
    }
    hideTip();
    draggedParent = card;
    e.dataTransfer.effectAllowed = 'move';
    const returning = card.dataset.returnId;
    e.dataTransfer.setData('text/plain', returning || card.dataset.k);
    modal.classList.add('draggingParent');
    card.classList.add('moving');
    if (returning) {
        modal.querySelector('.brood')?.classList.add('canDrop');
        modal.querySelector(`[data-k="breed:${returning}"]`)?.classList.add('returnTarget');
        return;
    }
    modal.querySelectorAll('[data-parent]').forEach(el => {
        if (!training() || Number(el.dataset.parent) === (pair[0] ? 1 : 0))
            el.classList.add('canDrop');
    });
});
document.addEventListener('dragover', e => {
    if (!draggedParent)
        return;
    const slot = e.target.closest('.canDrop');
    modal.querySelectorAll('.canDrop').forEach(el => el.classList.toggle('dropHere', el === slot));
    if (slot) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    }
});
document.addEventListener('drop', e => {
    if (!draggedParent)
        return;
    e.preventDefault();
    const slot = e.target.closest('.canDrop');
    const card = draggedParent;
    finishParentDrag();
    if (!slot || !card.isConnected || !modal.open)
        return;
    if (card.dataset.returnId) {
        const id = Number(card.dataset.returnId);
        if (!slot.matches('.brood') || !pair.includes(id))
            return;
        chooseParent(id);
        const target = modal.querySelector(`[data-k="breed:${id}"]`);
        target?.scrollIntoView({ block: 'nearest' });
        if (!quiet())
            target?.animate([{ boxShadow: 'inset 0 0 0 3px #ffe4a0,0 0 14px #fbc66f' }, { boxShadow: 'none' }], 520);
        return;
    }
    if (training())
        card.click();
    else
        chooseParent(Number(card.dataset.k.split(':')[1]), Number(slot.dataset.parent));
});
document.addEventListener('dragend', finishParentDrag);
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
     ${mode === 'foe' ? '' : `<p class="faultInfo">${faultDetails(p)}</p>`}
     <p>В бою за каждого соперника</p>
     <div>${gene((p.gene + 1) % 4)} +5% силы　${gene((p.gene + 3) % 4)} −5% силы</div>
     ${mode === 'foe' ? '<small>Клик — отметить прогноз</small>' : '<p>Скрытый ген · ' + gene(p.hidden) + '</p><small>HP ' + p.hp + ' · атака ' + p.atk + ' · метаболизм ' + p.k + '</small><p>Осталось скрещиваний · ' + p.uses + '</p>'}
     ${el.classList.contains('dim') ? '<p>Не помещается в остаток снабжения</p>' : ''}`;
        (el.closest('dialog') || document.body).append(tip);
        const r = el.getBoundingClientRect();
        tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, r.x + (r.width - tip.offsetWidth) / 2)) + 'px';
        const top = r.y > tip.offsetHeight + 12 ? r.y - tip.offsetHeight - 9 : r.bottom + 9;
        tip.style.top = Math.max(6, Math.min(innerHeight - tip.offsetHeight - 6, top)) + 'px';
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
// Вступление перекрывает уже подготовленный экран отряда.
// Пока оно идёт, карточки и меню не принимают клики и нажатия клавиш.
function openPrologue() {
    const scene = document.createElement('section');
    scene.className = 'opening';
    scene.setAttribute('aria-label', 'Вступление');
    scene.innerHTML = `<div class="openingView"></div>
 <div class="openingCaption"><div>Первый из трёх перевалов</div><h1>Янтарный перевал</h1>
 <p>Дружина перекрыла мост. Проведи стаю через ущелье.</p></div>
 `;
    showCinema(scene, quiet() ? 1800 : 4200);
}
function openEpilogue() {
    const scene = document.createElement('section');
    scene.className = 'opening epilogue';
    scene.setAttribute('aria-label', 'Финал забега');
    scene.innerHTML = `<div class="haven"></div>
 <div class="towerZoom" aria-hidden="true">
   <div class="bellTower"></div><div class="gateLeft"></div><div class="gateRight"></div>
 </div>
 <div class="dawnGlow"></div>
 <div class="openingCaption"><div>Все три перевала пройдены</div><h1>Последний звон</h1>
 <p>Три перевала позади. Стая наконец обрела новый дом.</p></div>`;
    showCinema(scene, 6200, playLastBell());
}
function showCinema(scene, duration, onFinish) {
    scene.insertAdjacentHTML('beforeend', `<button type="button" class="openingSkip">Пропустить ${icon('arrow')}</button>`);
    const skip = scene.querySelector('button');
    const finish = () => {
        clearTimeout(timer);
        onFinish?.();
        document.removeEventListener('keydown', onKey, true);
        scene.remove();
        $('game').inert = $('head').inert = false;
        document.body.classList.remove('inOpening');
    };
    function onKey(e) {
        if (['Escape', ' ', 'Enter'].includes(e.key) && !e.repeat) {
            e.preventDefault();
            e.stopPropagation();
            finish();
        }
    }
    const timer = window.setTimeout(finish, duration);
    skip.addEventListener('click', finish);
    document.addEventListener('keydown', onKey, true);
    document.body.classList.add('inOpening');
    $('game').inert = $('head').inert = true;
    document.body.append(scene);
    skip.focus({ preventScroll: true });
}
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const curve = (n) => { n = clamp01(n); return n * n * (3 - 2 * n); };
const blend = (a, b, t) => a + (b - a) * t;
function battlefield(us, them) {
    const done = db.phase === 'end', result = clash(us, them);
    const scout = db.phase === 'scout' || db.phase === 'pause';
    const title = done ? (result.win ? (training() ? 'Перевал удержан' : 'Победа') : 'Оборона прорвана') : db.phase === 'pause' ? 'Судьба моста' : db.phase === 'reform' ? 'Враг меняет строй' : db.level === 2 ? 'Охота на драконов' : 'Битва за перевал';
    return `<div class="theatre"><div class="battleTop"><div><label>Твой отряд · вес ${mass(us)}/${LIMIT}</label>
 <strong id="sum0">${done ? fmt(result.ours) : scout ? strength(us) : 0}</strong></div>
 <div><label>${stageName()} · ${done ? 'Итог' : scout ? 'Разведка' : 'Сила с учётом стихий'}</label><h1>${title}</h1></div>
 <div><label>${factions[zoneId()].name} · вес ${mass(them)}/${db.limit}</label><strong id="sum1">${done ? fmt(result.theirs) : scout ? strength(them) : 0}</strong></div></div>
 <div class="arena battlefield ${db.phase} ${Math.max(us.length, them.length) > 6 ? 'legion' : ''}"><div id="ground" aria-hidden="true"></div>
 ${[us, them].map((group, side) => group.map((p, j) => `<div class="callSign side${side} ${group.length >= 4 ? 'tight' : ''}" id="actor${side}-${j}">
 ${portrait(p)}<div><b>${nameOf(p)}</b><small>${gene(p.gene, true)} ${p.power}${done ? ' → ' + fmt(p.power * (100 + bonus(p, side ? us : them))) : group.length >= 4 ? '' : ' силы'}</small></div></div>`).join('')).join('')}
 </div></div>`;
}
let arenaObserver;
function playScene(entranceMs = 0) {
    const field = $('ground');
    const sparks = document.createElement('div');
    sparks.className = 'strike';
    field.append(sparks);
    const groups = [team(), bellman(enemy, db.limit).team];
    const scouting = db.phase === 'scout', breaking = db.phase === 'reform', done = db.phase === 'end', waiting = db.phase === 'pause';
    const frozen = done || waiting || quiet() || db.quick, won = clash(groups[0], groups[1]).win;
    const fighters = groups.flatMap((group, side) => group.map((p, j) => ({
        side, p, j, s: side ? -1 : 1, tag: $('actor' + side + '-' + j),
        order: 2 * j + side
    })));
    const blows = fighters.slice().sort((a, b) => a.order - b.order);
    const first = breaking ? 2.45 : 1.88;
    // Сохраняем видимый момент удара, сокращаем паузу в больших отрядах.
    const interval = Math.max(.56, (scouting ? .66 : .96) * Math.min(1, 8 / blows.length));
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
    // Портреты двигаются только через transform. Размеры поля читаем при изменении окна.
    function layout() {
        const width = field.clientWidth, height = field.clientHeight;
        // На каждой стороне от одного до трёх рядов. Неполные ряды центрируем.
        const band = width * .43, top = 76, available = height - top - 14;
        return fighters.map(f => {
            const count = groups[f.side].length;
            const rows = count === 1 ? 1 : count <= 6 ? 2 : 3;
            const cols = Math.ceil(count / rows);
            const row = Math.floor(f.j / cols);
            const inRow = Math.min(cols, count - row * cols);
            const column = f.j % cols - (inRow - 1) / 2;
            const pitch = Math.min(band / cols, Math.max(145, band * .33));
            const compact = count >= 4;
            const diameter = Math.min(116, (available / rows) - (compact ? 42 : 25), pitch - 15, width * .115);
            const size = Math.max(42, diameter);
            f.tag.style.setProperty('--diameter', size + 'px');
            f.tag.style.setProperty('--name-width', Math.floor(pitch - 5) + 'px');
            const x = width * (.5 - f.s * (count <= 2 ? .19 : .246)) - f.s * column * pitch;
            const y = top + available / 2 - (compact ? 14 : 7) + (row - (rows - 1) / 2) * Math.min(available / rows, size + (compact ? 55 : 33));
            return { f, x, y, size, own: events.find(e => e.a === f), incoming: events.filter(e => e.b === f) };
        });
    }
    let poses = layout();
    function draw(t) {
        const leave = curve((t - last - .21) / .85);
        let flash = false;
        for (const { f, x, y, size, own, incoming } of poses) {
            const dt = t - own.at;
            const target = poses.find(v => v.f === own.b);
            const lunge = frozen ? 0 : curve((dt + .32) / .32) * (1 - curve(dt / .31));
            const wind = frozen ? 0 : curve((dt + .49) / .17) * (1 - curve((dt + .32) / .16));
            let recoil = 0;
            if (!frozen)
                for (const e of incoming) {
                    const age = t - e.at;
                    if (age < 0 || age > .32)
                        continue;
                    recoil = Math.sin(Math.PI * curve(age / .32));
                    flash = true;
                    sparks.style.color = colors[e.a.p.gene];
                    sparks.style.opacity = String(1 - age / .32);
                    sparks.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + (-f.s * 42) + 'deg) scale(' + (.5 + age * 3) + ')';
                }
            const dx = target.x - x, dy = target.y - y;
            const travel = lunge * (1 - (size + target.size) * .41 / Math.hypot(dx, dy));
            const px = x + dx * travel - f.s * (wind * 16 + recoil * 22);
            const py = y + dy * travel - Math.sin(lunge * Math.PI) * 34;
            const loss = (f.side === 0 ? !won : won) ? (done ? 1 : scouting || frozen ? 0 : leave) : 0;
            f.tag.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0) translate(-50%,-50%) rotate(' + (f.s * (lunge * 9 - wind * 8 - recoil * 12 - loss * 15)) + 'deg) scale(' + (1 + lunge * .12 - recoil * .08 - loss * .18) + ')';
            f.tag.style.zIndex = lunge > 0 ? '2' : '1';
            f.tag.style.opacity = String(1 - loss * .30);
        }
        if (!flash)
            sparks.style.opacity = '0';
    }
    arenaObserver?.disconnect();
    const observer = arenaObserver = new ResizeObserver(() => {
        if (!field.isConnected)
            return;
        poses = layout();
        draw(elapsed);
    });
    observer.observe(field);
    function frame(ms) {
        if (!field.isConnected) {
            observer.disconnect();
            return;
        }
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
                caption.textContent = 'Диверсия · новый лимит врага ' + brokenLimit();
            while (next < events.length && elapsed >= events[next].at) {
                const e = events[next++], side = e.a.side;
                sums[side] += e.points;
                if (!scouting)
                    $('sum' + side).textContent = fmt(sums[side]);
                caption.textContent = (side ? 'Враг' : 'Союзник') + ' · ' + nameOf(e.a.p) + ' атакует · ' + (scouting ? elements[e.a.p.gene] : '+' + fmt(e.points) + ' к силе отряда');
            }
            if (elapsed >= duration) {
                observer.disconnect();
                return advance();
            }
            if (!quiet())
                draw(elapsed);
        }
        sceneFrame = requestAnimationFrame(frame);
    }
    draw(0);
    if (!waiting && !done && !db.quick)
        sceneFrame = requestAnimationFrame(frame);
}
// Быстрый бой. Суммы начисляются одновременно, пауза и пропуск доступны.
function rush() {
    const field = $('ground').parentElement, scout = db.phase === 'scout';
    const duration = scout ? 1050 : 1550, clock = $('clock');
    let elapsed = 0, prev = performance.now(), impact = false;
    field.classList.add('rush');
    $('caption').textContent = scout ? 'Разведка · противник собрал отряд' : db.phase === 'reform' ? 'Мост разрушен · новый состав' : 'Стаи идут в атаку';
    const result = clash(team(), bellman(enemy, db.limit).team);
    function tick(now) {
        if (!field.isConnected)
            return;
        if (!modal.open && !stopped && !document.hidden)
            elapsed += Math.min(now - prev, 100) * rate;
        prev = now;
        const t = Math.min(1, elapsed / duration);
        clock.style.width = t * 100 + '%';
        if (!quiet())
            field.style.setProperty('--shift', String(scout ? -(1 - curve(t * 3)) * 60 : Math.sin(Math.PI * curve(t * 1.35)) * field.clientWidth * .17) + 'px');
        if (t > .36 && !impact && !scout) {
            impact = true;
            field.classList.add('collision');
            chime(1);
            $('caption').textContent = 'Столкновение · сила с учётом стихий';
        }
        if (!scout) {
            const x = curve((t - .28) * 2);
            $('sum0').textContent = fmt(Math.round(result.ours * x));
            $('sum1').textContent = fmt(Math.round(result.theirs * x));
        }
        if (t >= 1)
            return advance();
        sceneFrame = requestAnimationFrame(tick);
    }
    sceneFrame = requestAnimationFrame(tick);
}
const steps = [];
function lesson(chapter, rows) {
    for (const [focus, title, text, action] of rows)
        steps.push({ chapter, focus, title, text, action });
}
lesson('Разведка', [
    ['foe:11', 'Кого выберет враг?', 'Тренировка идёт отдельно от партии. Враг максимизирует силу (меч) при весе до 10 (мешок). Попробуй начать с самого сильного. Нажми на Моржа в верхнем ряду.'],
    ['foe:14', 'Осталось 4 места', 'Морж весит 6 и даёт 65 силы. Рысь весит 4 и даёт 44. Добавь её к прогнозу.'],
    ['clear:0', '109 силы. Можно лучше?', 'Лимит заполнен, но это ещё не максимум. Сними прогноз, чтобы проверить вариант без Моржа.'],
    ['.squadHint', 'Сколько силы даёт единица веса?', 'КПД помогает наметить состав. У Тюленя он самый высокий — 39 силы при весе 3. Проверим, выгодно ли его брать.', 'next'],
    ['foe:15', 'Начни с Тюленя', 'Выбери Тюленя с КПД 13. Останется 7 единиц веса.'],
    ['foe:12', 'Добавь Оленя', 'Из тех, кто помещается, у Оленя самый высокий КПД. Он даёт 58 силы за 5 единиц веса.'],
    ['foe:16', 'Используй остаток', 'Барсук весит 2 и даёт 13 силы. Добавь его к прогнозу.'],
    ['clear:0', '110 силы. А без Тюленя?', 'Даже самый высокий КПД не гарантирует максимум. Сними прогноз и проверь, что поместится без Тюленя.'],
    ['foe:12', 'Отметь свой прогноз', 'Верхний ряд — предположение о выборе врага. Твои отметки не меняют его решение. Выбери Оленя.'],
    ['foe:13', 'Заполни остальные 5 мест', 'Добавь Медведя. Враг выберет эту пару по базовой силе. Стихии он не учитывает.'],
    ['.key', 'Преимущество стихий', 'У обоих врагов природа. Иди по часовой стрелке. Огонь бьёт природу, природа — землю, земля — воду, вода — огонь. Каждый наш огненный боец получит +10% за двух соперников. Каждый враг потеряет по 5% за каждого огненного бойца.', 'next']
]);
lesson('Селекция', [
    ['.heading [data-k="lab"]', 'Нужен огненный напарник', 'У Искры вес 6 и сила 56. Уголёк весит 4, но вместе они дают лишь 91 силы. Открой Ковен и выведи более сильного напарника весом до 4.', 'lab'],
    ['breed:6', 'Родитель А задаёт стихию', 'Нажми на Росу или перетащи её на место А. Она лёгкая, а её скрытый ген огня можно сделать активным. Потомок получит её форму головы.'],
    ['breed:1', 'Родитель Б передаёт скрытый ген', 'Нажми на Искру или перетащи её на место Б. Её рога достанутся потомку. Оба родителя останутся в стае.'],
    ['gene:0:1', 'Активируй скрытый огонь', 'Сейчас потомку досталась бы вода Росы. Нажми «◇ Огонь» у родителя А. Только активная стихия влияет на этот бой.'],
    ['gene:1:1', 'Сохрани ген для будущей линии', 'Выбери «◇ Природа» у Искры. Потомок сможет передать этот ген в следующем поколении.'],
    ['lock:1:0', 'Закрепи здоровье Искры', 'Выбери здоровье 26 у родителя Б. Остальные характеристики независимо наследуются с вероятностью 50% от каждого. В тренировке исход заранее задан.'],
    ['.source.result', 'Проверь прогноз', 'Если потомок получит атаку 7 и метаболизм 1,02 от Росы, то сила составит 26 + 2 × 7 = 40, а вес 4. Вместе с Искрой получится ровно 10.', 'next'],
    ['birth', 'Выведи Зарю', 'Нажми «Вывести потомка». Рождение стоит одну из двух попыток этого этапа. У близких родственников выше риск мутаций — тяжёлых костей (+2 веса) или слабости (−20% силы).'],
    ['.newborn', 'Результат скрещивания', 'Заря получила голову Росы, рога Искры и активный огонь. Сравни её силу и вес с прогнозом.', 'next'],
    ['.wide[data-k="close"]', 'Пора собрать отряд', 'Заря уже в стае. Вернись к отряду.', 'close'],
    ['pick:1', 'Выбери Искру', 'У Искры огонь, вес 6 и сила 56. Добавь её в отряд.'],
    ['pick:7', 'Добавь Зарю', 'Осталось 4 места. Выбери Зарю, чтобы оба дракона получили преимущество против природы.'],
    ['fight', 'Проверь прогноз в бою', 'Сравни прогноз с шестью шагами Беллмана. Посмотри, кто вытеснит Моржа. Нажми «На арену» или дождись конца расчёта.']
]);
lesson('Диверсия', [
    ['.arena', 'Сверь прогноз', 'Враг действительно выставил Оленя и Медведя. Их общий вес 10, сила 113. Первая стычка раскрыла состав без потерь.', 'next'],
    ['.reserves', 'Что изменит диверсия?', 'Если разрушить мост, врагу останется 9 мест. Олень и Медведь вместе не поместятся. Беллман пересоберёт всю армию. Какая пара сильнее при новом лимите?', 'quiz'],
    ['.choice .buttons', 'Решение за тобой', 'Морж и Тюлень дают 104 силы, но оба водяные. Вода сильнее твоего огня. Против воды выгодна земля. Сохрани мост или проверь, чем обернётся диверсия.', 'resolve'],
    ['.review .three article:nth-child(2)', 'Сравни оба исхода', '', 'finish']
]);
function snapshot() {
    return { db: structuredClone(db), pair: pair.slice(), locks: structuredClone(locks), alleles: alleles.slice(), sortBy, rate, scroll: window.scrollY,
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
    db = fresh(true);
    setStage();
    locks = [];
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
    setStage();
    locks = structuredClone(s.locks);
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
    const body = end ? (db.limit === 9 ? 'Вода победила огонь, хотя сила врага упала со 113 до 104. С целым мостом у врага осталась бы природа, и ты бы выиграл.' : 'Огонь победил природу. Если бы мост рухнул, враг взял бы двух водяных бойцов и выиграл. Диверсия полезна, когда твой отряд готов к новому составу.') : step.text;
    const controls = step.action === 'quiz' ? '<div class="answers">' + btn('answerA', 'Олень + Рысь') + btn('answerB', 'Морж + Тюлень') + '</div>' : end ? btn('replayBridge', 'Другой исход') + btn('quitLesson', 'К своей партии', 'primary') : step.action === 'next' ? btn('nextLesson', 'Далее →', 'primary') : '';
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
    if (action === 'music')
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
        return hint('Олень и Рысь дают 58 + 44 = 102. Проверь сумму 65 + 39 при том же весе.');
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
    const { grid, layers, cap } = bellman(pool, limit);
    const unpack = (cell) => cell.ids.map(j => pool[j]);
    return pool.map((candidate, j) => {
        const remaining = limit - candidate.w;
        const prior = grid[j][limit], best = grid[j + 1][limit];
        const rest = remaining >= 0 ? layers[j][cap - 1][remaining] : null;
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
    const bridge = db.limit === brokenLimit(), forecast = bridge ? bellman(enemy, LIMIT).team : guess();
    return `<section class="muster" id="muster">
 <div class="musterHead"><div><label>${bridge ? 'Диверсия · снабжение ' + LIMIT + ' → ' + db.limit : 'Разведка · лимит веса ' + LIMIT}</label><h1>${bridge ? 'Враг меняет строй' : 'Сбор вражеского отряда'}</h1></div>
 <div class="prediction"><span>${tokens(forecast)}</span><div><label>${bridge ? 'До диверсии' : 'Твой прогноз'}</label>
 <b>${forecast.length ? formationNames(forecast) + ' · ' + strength(forecast) : 'Без прогноза'}</b></div></div></div>
 <div class="bench ${enemy.length > 7 ? 'longBench' : ''}" style="--bench-count:${Math.ceil(enemy.length / 2)}">${enemy.map((p, j) => `<div id="bench${j}" class="reserveToken"><span class="seal">${portrait(p)}</span><strong>${nameOf(p)}</strong>${stats(p)}</div>`).join('')}</div>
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
    const pace = Math.min(1, 8 / rows.length);
    const duration = (quiet() ? 3300 : 2650) * pace, decision = quiet() ? 0 : 850 * pace;
    const animate = (a) => { if (a) {
        a.playbackRate = rate;
        running.push(a);
    } };
    const final = rows[rows.length - 1].best;
    function drawTeam(t, moving = false) {
        const line = $('ranks');
        line.classList.toggle('ranksMany', t.length >= 4);
        line.style.setProperty('--columns', String(t.length > 5 ? Math.ceil(t.length / 2) : t.length));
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
            if (old.has(p.id) && Math.hypot(to.x - from.x, to.y - from.y) < 2)
                return;
            const delay = j * 85 * Math.min(1, 4 / t.length);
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
            const initial = limit === brokenLimit() ? bellman(enemy, LIMIT).team : guess();
            const correct = initial.length === final.length && final.every(q => initial.includes(q));
            $('comparison').innerHTML = `<label>Расчёт завершён</label><h2>${limit === brokenLimit() ? 'Новый состав' : !initial.length ? 'Выбор Беллмана' : correct ? 'Прогноз совпал' : 'Состав отличается'}</h2>
      <p>${formationNames(final)} дают ${strength(final)} силы при весе ${mass(final)}. ${limit === brokenLimit() ? 'Сравни стихии врага с прежним составом.' : 'Теперь вступают в силу преимущества стихий.'}</p>`;
            drawTeam(final);
            return;
        }
        drawTeam(r.prior);
        const detail = r.withValue === null ? 'Не помещается' : p.power + ' + ' + strength(r.rest) + ' = ' + r.withValue;
        $('comparison').innerHTML = `<label>Шаг ${index + 1} из ${rows.length} · Метод Беллмана</label><h2>${nameOf(p)} · вес ${p.w}</h2>
    <div class="branch"><div><small>Без этой карты</small><span>${formationNames(r.prior)}</span></div><b>${r.withoutValue}</b></div>
    <div class="branch"><div><small>${r.remaining >= 0 ? 'С картой · остаток веса ' + r.remaining : 'С картой · перевес на ' + (-r.remaining)}</small><span>${formationNames([p, ...r.rest])}</span></div><b>${detail}</b></div>
    <p id="verdict">Сравниваем два варианта…</p>`;
    }
    function settle() {
        settled = true;
        if (index === rows.length)
            return;
        const r = rows[index];
        $('comparison').querySelectorAll('.branch')[r.take ? 1 : 0].classList.add('winner');
        const tie = r.withValue === r.withoutValue;
        $('verdict').textContent = r.withValue === null ? 'Пропускаем · превышен лимит веса' :
            tie ? (r.take ? 'Берём' : 'Пропускаем') + ' · при равной силе учитываем вес, число карт и порядок в резерве' :
                r.take ? 'Берём в отряд · сила +' + (r.withValue - r.withoutValue) : 'Пропускаем · прежний состав сильнее на ' + (r.withoutValue - r.withValue);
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
                flyPortrait(p, positions[j], tag.querySelector('.animal').getBoundingClientRect(), $('game'), j * 100 / Math.max(1, final.length - 1), 470);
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
const locationsData = [
    { name: 'Янтарный перевал', short: 'Перевал', tag: 'Переправа', rule: 'У обоих отрядов по 10 единиц веса. Сравни составы до и после разрушения моста.', color: '#ffcb79' },
    { name: 'Ветреные пики', short: 'Ветреные пики', tag: 'Сильный ветер', rule: 'Бойцы весом от 6 занимают ещё 1 место. Лёгкие летят без штрафа.', color: '#8ce6d5' },
    { name: 'Долина затмения', short: 'Затмение', tag: 'Затмение', rule: 'Вместо основной стихии действует скрытая. Для нового дракона её передаёт родитель Б.', color: '#ddb1ff' },
    { name: 'Врата великанов', short: 'Врата великанов', tag: 'Орден охотников', rule: 'У Врат охотники на драконов. У каждой стороны три места. Стихию охотника задаёт оружие.', color: '#ff9571' }
];
const indexAt = (z) => z === 0 ? 0 : z === 3 ? 2 : 1;
function foesAt(z) {
    const i = indexAt(z);
    return makeEnemy(i, (db.variants[i] + Number(z === 2)) % 3, z);
}
function badge(i) {
    const glyph = [
        '<path d="M5 33h38M8 32V16h5v16m22 0V16h5v16M6 17l4-7 5 7m18 0 5-7 5 7M13 21h22M13 32c3-12 19-12 22 0"/>',
        '<path d="M4 20h28a6 6 0 1 0-6-6M9 26h31M5 32h19a5 5 0 1 1-5 5"/>',
        '<circle cx="24" cy="24" r="13"/><path d="M29 12a13 13 0 0 0 0 24M24 3v4m0 34v4M3 24h4m34 0h4M9 9l3 3m24 24 3 3M9 39l3-3M36 12l3-3"/>',
        '<path d="M5 42h38M9 42V16L24 4l15 12v26M15 31q4-3 4-10a5 5 0 0 1 10 0q0 7 4 10zM22 35q2 3 4 0M24 13v3"/>'
    ];
    return `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${glyph[i]}</svg>`;
}
// Иллюстрация на карте. Фиксированный посев, чтобы рельеф не прыгал при выборе.
function terrain() {
    let seed = 217;
    const r = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
    const scatter = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    const trees = [[74, 96], [170, 110], [84, 337], [246, 395], [294, 202], [475, 226], [580, 85], [639, 347], [721, 272], [913, 355]];
    const mountains = [[50, 179], [215, 65], [480, 76], [825, 135], [919, 170], [526, 405], [290, 354]];
    return `<svg class="terrain" viewBox="0 0 960 465" preserveAspectRatio="none" aria-hidden="true">
 <defs>
 <linearGradient id="isle" x2=".95" y2=".6"><stop stop-color="#6c805f"/><stop offset=".46" stop-color="#477264"/><stop offset=".76" stop-color="#556255"/><stop offset="1" stop-color="#905541"/></linearGradient>
 <linearGradient id="peak" x2=".2" y2="1"><stop stop-color="#d8e6ce"/><stop offset=".32" stop-color="#789797"/><stop offset="1" stop-color="#284e4b"/></linearGradient>
 <path id="coast" d="M-20 142Q45 57 115 77T201 50L292 40 310 81Q377 88 448 43T600 16L641 69 691 63 735 112Q829 33 912 80L990 65V380L912 396 878 349 819 375 780 356 691 402 645 450 559 426 514 481H241L200 423 104 394 90 340 30 314 39 275-20 260Z"/>
 <filter id="ink"><feTurbulence baseFrequency=".025" numOctaves="3" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="26"/></filter>
 <filter id="grain"><feTurbulence baseFrequency=".43" numOctaves="3" stitchTiles="stitch"/></filter>
 </defs>
 <rect width="960" height="465" fill="#133849"/>
 <g filter="url(#ink)">${[40, 25, 11, 4].map((w, j) => `<use href="#coast" fill="url(#isle)" stroke="${['#194355', '#21535a', '#43837d', '#b7ab78'][j]}" stroke-width="${w}"/>`).join('')}
 <path d="M480 0 Q462 129 534 165T567 275Q471 337 473 461" fill="none" stroke="#77aba4" stroke-width="13"/>
 <path d="M484 0 Q466 129 538 165T571 275Q475 337 477 461" fill="none" stroke="#26677a" stroke-width="9"/></g>
 ${mountains.map(([x, y]) => scatter(10, () => `<g transform="translate(${x + r() * 125 - 60},${y + r() * 56}) scale(${.45 + r()})"><path d="M-40 9 -9-42 0-62 13-38 36 7" fill="url(#peak)" stroke="#29484b"/><path d="M0-62 36 7 11 1 3-27-6-18Z" fill="#243f46"/><path d="M0-62 14-36 4-43-4-31-6-42-16-30Z" fill="#dfebe1"/></g>`)).join('')}
 ${trees.map(([x, y]) => scatter(49, () => `<path transform="translate(${x + r() * 106 - 53},${y + r() * 64 - 32}) scale(${.6 + r()})" d="M0-14 5-3 3-3 7 4 0 7-7 4-4-3-6-3Z" fill="${r() > .5 ? '#214a41' : '#153935'}" stroke="#769677" stroke-width=".7"/>`)).join('')}
 <rect width="960" height="465" filter="url(#grain)" opacity=".15" style="mix-blend-mode:soft-light"/>
 <g transform="translate(86 64)" fill="#f3d09a" stroke="#f3d09a"><circle r="26" fill="none"/><circle r="22" fill="none"/><path d="M0-37 6-6 34 0 6 6 0 35-6 6-34 0-6-6Z"/><path d="M0-31 0 0 6-6 M0 31 0 0-6 6" fill="#312e28"/></g>
 ${[1, 2].map(z => `<path class="routeLine ${(db.phase === 'route' ? viewed : db.level ? db.fork : 0) === z ? 'lit' : ''}" d="M135 233 C234 232 267 ${z === 1 ? 101 : 343} 451 ${z === 1 ? 101 : 343} S689 233 825 233"/>`).join('')}</svg>`;
}
let viewed = 0;
function mapView(z = db.phase === 'route' ? db.fork : zoneId()) {
    viewed = z;
    const choose = db.phase === 'route', loc = locationsData[z], i = indexAt(z), foes = foesAt(z);
    const diff = db.pool.map(p => localize({ ...p }, z)).filter(p => p.w !== p.baseW || p.gene !== p.baseGene);
    const details = diff.slice(0, 4).map(p => nameOf(p) + ' ' + (z === 1 ? p.baseW + ' → ' + p.w : gene(p.baseGene, true) + ' → ' + gene(p.gene, true))).join('　');
    const live = choose ? [1, 2] : [zoneId()];
    pop(`<section class="atlas"><label>${choose ? 'Победа · выбери следующий бой' : 'Разведка · изучи будущие бои'}</label><h2>Путь стаи</h2>
 <div class="mapGrid"><div class="terrainBox">${terrain()}${locationsData.map((l, j) => `<button data-k="see:${j}" class="pin ${j === z ? 'active' : ''} ${live.includes(j) ? 'live' : ''}" style="--c:${l.color};left:${[14, 47, 47, 86][j]}%;top:${[50, 22, 74, 50][j]}%"><span>${badge(j)}</span><b>${l.short}</b></button>`).join('')}</div>
 <aside style="--c:${loc.color}"><label>Бой ${i + 1} · Вес ${limits[i]} → ${broken[i]}</label><h2>${loc.name}</h2><h3>${loc.tag}</h3><p>${loc.rule}</p>
 ${details ? `<div class="changes">${details}</div>` : ''}
 <label>${factions[z].name} · вес / сила</label><div class="miniPool">${foes.map(p => `<div title="${nameOf(p) + ' · ' + elements[p.gene]}"><span class="seal">${portrait(p)}</span>${gene(p.gene, true)} ${p.w} / ${p.power}</div>`).join('')}</div>
 ${choose ? ([1, 2].includes(z) ? btn('route:' + z, 'Выбрать путь ' + icon('arrow'), 'primary') : 'Выбери пики или затмение на карте') : btn('close', 'Вернуться', 'teal')}</aside></div></section>`);
}
function initialProblem(pool, first, w, count) {
    return { order: [first, ...pool.map((_, i) => i).filter(i => i !== first).reverse()], w, c: Math.min(count, pool.length) };
}
const memoId = (s) => [s.order.join('.'), s.w, s.c].join('/');
function descend(s, take, pool) {
    return { order: s.order.slice(1), w: s.w - take * pool[s.order[0]].w, c: Math.min(s.c - take, s.order.length - 1) };
}
function known(s, pool, book) {
    if (!s.c || s.w <= 0)
        return [];
    const fit = s.order.filter(i => pool[i].w <= s.w);
    if (fit.length <= s.c && mass(fit.map(i => pool[i])) <= s.w)
        return fit.sort((a, b) => a - b);
    return book[memoId(s)] ?? null;
}
function branchResult(s, take, pool, book) {
    const child = descend(s, take, pool);
    const rest = known(child, pool, book);
    if (!rest)
        return null;
    // Равенство решаем по исходному порядку в резерве, независимо от корня.
    const ids = take ? [...rest, s.order[0]].sort((a, b) => a - b) : rest;
    const team = ids.map(i => pool[i]);
    return { ids, weight: mass(team), value: child.w < 0 ? -1 : strength(team), take: !!take };
}
function memorize(s, pool, book) {
    const yes = branchResult(s, 1, pool, book), no = branchResult(s, 0, pool, book);
    if (yes && no)
        book[memoId(s)] = (better(yes, no) ? yes : no).ids;
}
let trail = [];
function treeStart(w, first = 0) {
    db.treeBook ??= {};
    db.firstEnemy = first;
    trail = [initialProblem(enemy, first, w, maxCount)];
    treeView();
}
function treeView() {
    const s = trail.at(-1), p = enemy[s.order[0]], book = db.treeBook;
    const memo = known(s, enemy, book)?.map(i => enemy[i]);
    const branch = (take) => {
        const child = descend(s, take, enemy), result = branchResult(s, take, enemy, book), ok = child.w >= 0;
        const t = result?.ids.map(i => enemy[i]);
        return `<article class="twig ${take ? 'take' : ''}">
    <label>${take ? 'Взять' : 'Пропустить'} · ${nameOf(p)}</label>
    <h3>${ok ? 'Остаток веса ' + child.w + (db.level === 2 ? ' · мест ' + child.c : '') : 'Не хватает веса'}</h3>
    <div>${!ok ? 'Боец слишком тяжёлый' : t ? tokens(t) || 'Пустой состав' : 'Кандидатов · ' + child.order.length + '　' + (take ? p.power + ' + ?' : '?')}</div>
    ${ok && t ? `<strong>${take ? p.power + ' + ' + (result.value - p.power) + ' = ' : ''}${result.value} силы</strong>` : ''}
    ${ok && !t ? btn('deeper:' + take, 'Исследовать ' + icon('arrow'), 'teal') : ok ? '<small>Ветка рассчитана</small>' : ''}</article>`;
    };
    const complete = [0, 1].every(b => known(descend(s, b, enemy), enemy, book) !== null);
    pop(`<section class="tree"><label>Метод Беллмана · запомнено решений ${Object.keys(book).length}</label>
 <h2>Дерево решений</h2>
 ${trail.length === 1 ? `<p>Выбери первого бойца для разбора</p>
 <div class="roots">${enemy.map((unit, i) => btn('root:' + i, tokens([unit]) + `<span>${nameOf(unit)}<small>${icon('bag')} ${unit.w}　${icon('blade')} ${unit.power}</small></span>`, i === s.order[0] ? 'rootActive' : '')).join('')}</div>` : ''}
 <p>Сравни две ветки. Если все подходящие бойцы помещаются вместе, ветка считается сразу. Остальные решения запоминаются.</p>
 <div class="crumbs">${trail.map((v, i) => btn('up:' + i, 'Карт ' + v.order.length + ' · вес ' + v.w, i === trail.length - 1 ? 'on' : '')).join('')}</div>
 <div class="rootNode"><div class="seal">${portrait(p)}</div><div><h3>${nameOf(p)} · ${p.power} силы</h3>Вес ${p.w} из ${s.w} ${db.level === 2 ? ' · мест ' + s.c : ''}</div></div>
 ${memo ? `<div class="answer">${tokens(memo)}<h3>Записано · ${strength(memo)} силы при весе ${mass(memo)}</h3></div>` : `<div class="twigs">${branch(1)}${branch(0)}</div>`}
 <div class="buttons">${trail.length > 1 ? btn('up:' + (trail.length - 2), '← Назад') : ''}
 ${memo ? trail.length === 1 && db.phase === 'prep' ? btn('forecast', 'Отметить прогноз', 'primary') : btn('close', 'Закрыть') : complete ? btn('memo', 'Запомнить лучший вариант ↑', 'primary') : '<small>Открой нерассчитанную ветку</small>'}</div></section>`);
}
function treeAction(k, i) {
    if (k === 'tree')
        treeStart(db.phase === 'pause' ? brokenLimit() : LIMIT, db.firstEnemy ?? 0);
    else if (k === 'root')
        treeStart(trail[0].w, i);
    else if (k === 'up') {
        trail.length = i + 1;
        treeView();
    }
    else if (k === 'deeper') {
        trail.push(descend(trail.at(-1), i, enemy));
        treeView();
    }
    else if (k === 'memo') {
        memorize(trail.at(-1), enemy, db.treeBook);
        save();
        if (trail.length > 1)
            trail.pop();
        treeView();
    }
    else if (k === 'forecast') {
        db.guess = known(trail[0], enemy, db.treeBook).map(i => enemy[i].id);
        modal.close();
        render();
    }
    else
        return false;
    return true;
}
const $ = (id) => document.getElementById(id);
const modal = $('modal');
const key = 'dragonPass-v3';
const fmt = (n) => String(Number((n / 100).toFixed(2))).replace('.', ',');
const btn = (k, label, cl = '', disabled = false) => `<button data-k="${k}" class="${cl}" ${disabled ? 'disabled' : ''}>${label}</button>`;
let db = fresh(), notice, hasSave = false;
try {
    const old = JSON.parse(localStorage.getItem(key));
    if (old?.pool?.length && old.checkpoint && old.variants?.length === 3 && limits[old.level]) {
        db = old;
        hasSave = true;
    }
}
catch { }
setStage();
let pair = [], alleles = [false, false], sortBy = 'id';
const byId = (i) => db.pool.find(p => p.id === i);
const team = () => db.chosen.map(byId);
const guess = () => enemy.filter(p => db.guess.includes(p.id));
const nameOf = (p) => p.faction !== undefined ? factions[p.faction].units[p.rank] : (db.names || dragonNames)[p.id - 1];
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
const efficiency = (p) => p.power / p.w;
function card(p, mode) {
    const picked = mode === 'foe' ? db.guess : mode === 'pick' ? db.chosen : pair;
    const idx = picked.indexOf(p.id), on = idx >= 0;
    const over = !on && mode !== 'breed' && (picked.length >= maxCount || mass(mode === 'foe' ? guess() : team()) + p.w > LIMIT);
    const dead = mode === 'breed' && !p.uses;
    const tag = on ? (mode === 'breed' ? ['А', 'Б'][idx] : icon('check')) : over ? '×' : mode === 'foe' ? '?' : icon('plus');
    return btn(mode + ':' + p.id, `<span class="inlay"></span><span class="mark">${tag}</span><div class="portrait">${portrait(p)}</div>${stats(p)}<strong>${nameOf(p)}</strong>
 ${zoneId() === 2 ? '<small>' + gene(p.baseGene ?? p.gene, true) + ' → ' + gene(p.gene) + '</small>' : gene(p.gene)}${zoneId() === 1 && p.baseW < p.w ? '<small class="bad">Ветер · ' + p.baseW + ' → ' + p.w + '</small>' : ''}${p.fault ? '<small class="bad">' + faultLabel(p) + '</small>' : ''}
 <small>${mode === 'foe' || zoneId() === 2 ? '' : '◇ ' + gene(p.hidden, true) + ' · '}КПД ${efficiency(p).toFixed(1)}</small>
 ${mode === 'breed' ? '<small>Попыток · ' + p.uses + '</small>' : ''}`, 'card ' + (on ? 'selected ' : '') + (over ? 'dim ' : '') + mode, dead).replace('class="card', 'aria-label="' + nameOf(p) + ', ' + elements[p.gene] + ', вес ' + p.w + ', сила ' + p.power + (p.fault ? ', ' + faultLabel(p) : '') + '" data-kind="' + p.kind + '" style="--tone:' + colors[p.gene] + '" aria-pressed="' + on + '" class="card');
}
let focusGene = 0;
function ring() {
    return `<div class="elementWheel">
 <div class="cycle" role="group" aria-label="Стихии по часовой стрелке. Огонь бьёт природу, природа — землю, земля — воду, вода — огонь">
 <svg viewBox="0 0 160 160" aria-hidden="true">${colors.map((c, i) => `<g transform="rotate(${i * 90} 80 80)" fill="${c}"><path d="M101 22Q129 32 137 57" fill="none" stroke="${c}" stroke-width="3"/><path d="M129 52l9 8 3-13Z"/></g>`).join('')}</svg>
 ${elements.map((e, i) => `<button type="button" class="el${i}" data-element="${i}" style="--tint:${colors[i]}" aria-label="${e}" aria-pressed="${i === focusGene}">${gene(i, true)}<span>${e}</span></button>`).join('')}
 ${icon('blade')}</div>
 <div class="matchup">${matchup(focusGene)}</div></div>`;
}
function matchup(g) {
    const strong = (g + 1) % 4, weak = (g + 3) % 4;
    return '<label>Круг стихий</label><b>' + gene(g) + '</b><span>Бьёт ' + gene(strong, true) + ['огонь', 'природу', 'землю', 'воду'][strong] + ' <i>+5%</i></span><span>Слабее ' + gene(weak, true) + ['огня', 'природы', 'земли', 'воды'][weak] + ' <i>−5%</i></span>';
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
    $('head').innerHTML = `<div class="wrap"><div class="brand">${icon('bell')}Последний звон</div>
 <div class="progress">${training() ? 'Обучение' : journey() + hearts()}</div><nav>
 ${prep && !training() ? btn('learn', 'Обучение', 'learn') : ''}
 ${!training() ? btn('map', 'Карта') : ''}
 ${prep ? btn('family:1', 'Питомник') : ''}
 ${btn('help', icon('book') + 'Правила')}${btn('reset', icon('reset') + 'Заново')}${mixer()}</nav></div>`;
}
const meter = (n, cap) => `<div class="meter" aria-label="Снабжение ${n} из ${cap}">${Array.from({ length: cap }, (_, i) => '<i class="' + (i < n ? 'full' : '') + '"></i>').join('')}</div>`;
function prep() {
    const list = [...db.pool].sort((a, b) => sortBy === 'ratio' ? b.power / b.w - a.power / a.w : sortBy === 'power' ? b.power - a.power : sortBy === 'weight' ? a.w - b.w : a.id - b.id);
    const m = mass(team());
    return `<section class="banner">${scene()}<span class="dust" aria-hidden="true"></span><div><label>Бой ${db.level + 1} из 3　 ◆　 ${locationsData[zoneId()].tag} · вес ${LIMIT} → ${brokenLimit()}</label><h1>${stageName()}</h1>
 <p>${locationsData[zoneId()].rule}</p></div><aside class="key">${ring()}</aside></section>
 <div class="heading"><h2>${icon("eye")} ${factions[zoneId()].name}</h2><span>Резерв врага · отметь прогноз</span>
 <span class="forecastTokens">${tokens(guess())}</span>${db.guess.length ? btn('clear:0', 'Снять прогноз', 'clear') : ''}<b>${icon('bag')}${mass(guess())}/${LIMIT}　${icon('blade')}${strength(guess())}</b></div>
 <div class="cards foeRow" style="--n:${enemy.length <= 8 ? enemy.length : Math.ceil(enemy.length / 2)}">${enemy.map(p => card(p, 'foe')).join('')}</div>

 <aside class="squadHint">${icon('grid')}<b>КПД = сила / вес</b><span>Запиши составы врага в черновик, чтобы сравнить их позже.</span>${btn('tree', icon('grid') + 'Дерево решений', 'teal')}${btn('notes', icon('book') + 'Черновик' + (db.notes.length ? ' · ' + db.notes.length : ''))}</aside>
 <div class="heading"><h2>${icon("shield")} Твой отряд</h2><span>${db.level === 2 ? 'Места · ' + team().length + '/3' : 'В стае · ' + db.pool.length}</span>${team().length ? btn("clear:1", "Снять выбор", "clear") : ""}
 <select id="sort" aria-label="Сортировка">${['По порядку', 'По силе', 'По весу', 'По КПД'].map((s, i) => '<option value="' + ['id', 'power', 'weight', 'ratio'][i] + '" ' + (['id', 'power', 'weight', 'ratio'][i] === sortBy ? 'selected' : '') + '>' + s + '</option>').join('')}</select>
 ${btn('lab', icon('dna') + 'Ковен · ' + remaining() + '/' + slots(), 'teal')}</div>
 <div class="cards own" style="--n:${Math.min(list.length, 8)}">${list.map(p => card(p, 'pick')).join('')}</div>
 <div class="dock"><div><small>Снабжение</small><b>${icon('bag')} ${m} / ${LIMIT}</b></div>${meter(m, LIMIT)}
 <div><small>Базовая сила</small><b>${icon('blade')} ${strength(team())}</b></div>
 <div class="lineup">${team().length ? team().map(p => `<button data-k="pick:${p.id}" class="seal" title="Снять · ${nameOf(p)}" aria-label="Снять ${nameOf(p)}" style="--tone:${colors[p.gene]}">${portrait(p)}</button>`).join('') : '<span>Выбери драконов для боя</span>'}</div>
 ${!training() ? btn('detail', 'По шагам', '', !team().length) : ''}${btn('fight', 'Начать бой ' + icon('arrow'), 'primary', !team().length)}</div>`;
}
function help() {
    pop(`<label>Справочник</label><h2>Три перевала</h2>
 <p>Три сердца на три боя. Между победами стая сохраняется. После поражения вернись к началу этапа за одно сердце. Полный перезапуск собирает новый набор соперников.</p>
 <h3>Как думает противник</h3><p>Мешок показывает вес, меч — базовую силу. При лимите ${LIMIT} противник ищет отряд с наибольшей суммой силы. В финале доступно только три места, каждого берут один раз. Гены и стихии враг не учитывает.</p>
 <p>Для каждого кандидата и каждого лимита веса Беллман сравнивает два варианта. Пропустить бойца и сохранить предыдущий максимум или взять его и прибавить лучший результат на остаток веса из уже рассмотренных бойцов. На старте все максимумы равны нулю. В финале для варианта с бойцом остаётся ещё и на одно место меньше. При равной силе выигрывает более лёгкий отряд, затем меньший по числу бойцов, затем более ранний в резерве.</p>
 <p>Нажимай на карты врага для прогноза. Сохраняй варианты в черновике. Прогноз не влияет на расчёт. В дереве выбери первого бойца и сравни ветки «Взять» и «Пропустить». Чтобы перенести выбранный состав в резерв, нажми «Отметить прогноз». Кнопка «По шагам» запускает бой с подробным разбором.</p>
 <h3>Условия на карте</h3><p>${locationsData.slice(1).map(l => l.tag + ' · ' + l.rule).join('<br>')}</p><h3>Стихии и бой</h3>${ring()}<p>Стрелка идёт от сильной стихии к слабой. Боец получает +5% за каждого уязвимого врага и −5% за каждого, к кому уязвим сам. Предел ±40%. Эффект работает для обеих сторон. Ничья в твою пользу.</p>
 <p>Разведка проходит без потерь. Разрушение моста заставит врага пересобрать отряд при лимите ${brokenLimit()}. Более слабый отряд может получить выгодные стихии. Твой отряд останется тем же.</p>
 <h3>Селекция</h3><p>Две попытки на бой. Остаток не переносится. У каждого дракона два скрещивания на весь забег. Родители остаются. Выбери стихии и закрепи одну характеристику, остальные независимо выбираются у одного из родителей с вероятностью 50%.</p>${geneRules()}
 <h3>Оценка</h3><p>S — лучший запас силы среди составов твоей стаи при выбранном мосте. A — отставание до 10% базовой силы врага, B — больше. Даже S не гарантирует победу.</p>${btn('close', 'К игре', 'primary')}`);
}
function battle() {
    const us = team(), them = bellman(enemy, db.limit).team, done = db.phase === 'end', pause = db.phase === 'pause';
    return `${battlefield(us, them)}
 ${pause ? `<section class="choice"><h2>Разрушить мост?</h2><p>После разведки потерь нет. Если разрушить мост, снабжение врага упадёт с ${LIMIT} до ${brokenLimit()}. Беллман заново выберет бойцов из всего резерва. Изменятся и стихийные бонусы.</p>${ring()}
 <div class="buttons">${!training() ? btn('tree', 'Дерево решений') : ''}${btn('resolve:' + LIMIT, 'Сохранить мост · ' + LIMIT, 'teal')}${btn('resolve:' + brokenLimit(), 'Разрушить мост · ' + brokenLimit(), 'primary')}</div>
 <div class="reserves">
 <div class="reserveHead"><b>Резерв врага</b> Отметь бойцов для расчёта после диверсии <output id="estimate" aria-live="polite">Вес 0 / ${brokenLimit()} · Сила 0</output></div>
 ${enemy.map(p => `<button data-k="estimate:${p.id}" aria-pressed="false">${portrait(p)}<div><b>${nameOf(p)}</b>${gene(p.gene)}<small>Вес ${p.w} · Сила ${p.power}</small></div></button>`).join('')}
 </div></section>` : done ? analysisPanel(us, them) : `<div class="choice transport"><label>${db.phase === 'scout' ? 'Разведка · без потерь' : 'Решающий бой · вклад в силу отряда'}</label><h2 id="caption">Отряды сходятся на мосту</h2><div class="track"><div id="clock"></div></div><div class="buttons">${btn('stop', 'Ⅱ Пауза')}${btn('rate', '×' + rate)}${btn('skip', 'Пропустить ' + icon('arrow'))}</div></div>`}`;
}
function analysisPanel(us, them) {
    const first = bellman(enemy, LIMIT).team, alt = bellman(enemy, db.limit === LIMIT ? brokenLimit() : LIMIT).team;
    const other = clash(us, alt), ref = reference(db.pool, them), diff = ref.margin - (force(us, them) - force(them, us));
    const rank = diff === 0 ? 'S' : diff <= strength(them) * 10 ? 'A' : 'B';
    const correct = first.length === guess().length && first.every(p => db.guess.includes(p.id));
    const win = clash(us, them).win, final = win && db.level === 2;
    const outcome = final ? 'Все три перевала пройдены' : win ? 'Перевал удержан' : db.lives ? 'Потеряно одно сердце' : 'Забег окончен';
    const action = win && !final ? btn('reward', db.level ? 'Выбрать награду →' : 'Выбрать путь →', 'primary') : !win && db.lives ? btn('retry', 'Повторить бой →', 'primary') : btn('confirm', 'Новый забег →', 'primary');
    return `<section class="review">
 ${training() ? '' : `<div class="outcome"><div><label>${outcome}　${hearts()}</label><h2>${win ? db.scores.join('　·　') : db.lives ? 'Стая и попытки вернутся к началу боя' : 'Пройдено перевалов · ' + db.level + ' / 3'}</h2></div>${action}</div>`}
 <div class="heading"><h2>Разбор боя</h2><span>Подбор состава · ${rank}　${diff ? "Отставание по запасу силы " + fmt(diff) : "Лучший в этой стае"}</span></div>
 <div class="three"><article><label>Прогноз · ${!db.guess.length ? 'не задан' : correct ? 'точно' : 'расхождение'}</label>
 <h3>${first.map(nameOf).join(' + ')} · ${strength(first)}</h3>
 <p>При лимите ${LIMIT} это максимум базовой силы. Вес отряда ${mass(first)}.</p>
 ${guess().length ? 'Твой прогноз · ' + guess().map(nameOf).join(' + ') + ' (' + strength(guess()) + ')' : ''}</article>
 <article><label>${db.limit === brokenLimit() ? 'Без диверсии' : 'При диверсии'}</label><h3>${alt.map(nameOf).join(' + ')} · ${strength(alt)}</h3><p>${fmt(other.ours)} против ${fmt(other.theirs)} · ${other.win ? 'победа' : 'поражение'}</p>
 ${other.win !== win ? 'Решение у моста изменило исход боя.' : 'Оба варианта моста дали бы тот же исход.'}</article>
 <article><label>Лучший запас силы · лимит врага ${db.limit}</label><h3>${ref.best.map(nameOf).join(' + ')}</h3>
 <p>${fmt(force(ref.best, them))} против ${fmt(force(them, ref.best))} · запас ${fmt(ref.margin)}</p>
 ${ref.margin < 0 ? 'Эта стая не побеждает при выбранном лимите. Попробуй другую пару или измени решение у моста.' : ''}</article></div></section>`;
}
function welcome() {
    document.body.classList.add('welcome');
    const finished = !db.lives || (db.level === 2 && db.phase === 'end' && wonBattle());
    $('game').innerHTML = `<section class="prologue" aria-labelledby="welcomeTitle">
 <div class="sigil">${icon('bell')}　Три перевала</div>
 <h1 id="welcomeTitle">Последний звон</h1>
 <div class="mission">Драконы перевала</div>
 <div class="brief">
 <p>${icon('eye')}<span><b>Собери стаю.</b> Три сражения, три жизни. На каждом перевале ты видишь весь резерв врага. На карте заранее видны оба пути и финальный противник.</span></p>
 <p>${icon('grid')}<span><b>Предугадай выбор Беллмана.</b> Враг ищет максимум силы без учёта стихий. Он сравнивает лучший состав без бойца с его силой плюс лучшим составом на оставшийся вес. Так при лимите 10 к бойцу весом 6 он подберёт лучших на 4.</span></p>
 <p>${icon('blade')}<span><b>Используй стихии.</b> Огонь → Природа → Земля → Вода → Огонь. За каждого врага слабой стихии дракон получает +5% силы, за каждого сильного теряет 5%.</span></p>
 <p>${icon('dna')}<span><b>Выводи драконов в Ковене.</b> Потомки остаются до конца забега. После разведки реши, разрушать ли мост. Меньший лимит заставит врага пересобрать отряд.</span></p>
 </div>
 <div class="startActions">${btn('enter', (hasSave ? finished ? 'Итоги забега' : 'Продолжить · ' + (db.level + 1) + '/3' : 'Начать забег') + icon('arrow'), 'primary')}${btn('learn', icon('book') + 'Пошаговое обучение', 'learn')}</div>
 ${hasSave ? btn('reset', 'Начать заново', 'plain') : ''}
 </section>${mixer()}<div class="herald" aria-hidden="true">${portrait(founders()[0])}</div>`;
}
function render() {
    arenaObserver?.disconnect();
    document.body.classList.remove('welcome');
    hideTip();
    cancelAnimationFrame(sceneFrame);
    document.body.dataset.phase = db.phase;
    document.body.dataset.level = String(db.level);
    document.body.dataset.zone = String(zoneId());
    const gathering = !db.deployed && (db.phase === 'scout' || db.phase === 'reform');
    navbar();
    if (db.phase === 'route') {
        $('game').innerHTML = '<div class="prizes"><h1>Развилка</h1>' + btn('map', 'Выбрать путь', 'primary') + '</div>';
        save();
        return mapView();
    }
    $('game').innerHTML = db.phase === 'prep' ? prep() : db.phase === 'reward' ? prizeView() : gathering ? formationScreen() : battle();
    save();
    if (gathering)
        return startFormation();
    if ($('sort'))
        $('sort').onchange = () => { sortBy = $('sort').value; render(); };
    if (!['prep', 'reward'].includes(db.phase)) {
        playScene();
        if (db.quick && ['scout', 'reform', 'final'].includes(db.phase))
            rush();
    }
}
function advance() {
    let finale = false;
    if (db.phase === 'scout')
        db.phase = 'pause';
    else if (['reform', 'final'].includes(db.phase)) {
        db.phase = 'end';
        if (!training()) {
            const foes = bellman(enemy, db.limit).team, us = team(), out = clash(us, foes);
            if (!out.win)
                db.lives--;
            else {
                const diff = reference(db.pool, foes).margin - (out.ours - out.theirs);
                db.scores[db.level] = diff === 0 ? 'S' : diff <= strength(foes) * 10 ? 'A' : 'B';
            }
            finale = out.win && db.level === 2;
            if (!finale)
                chime(out.win ? 2 : 0);
        }
    }
    else
        return;
    render();
    if (training())
        guide();
    else if (finale)
        openEpilogue();
}
function reset() { db = fresh(); sortBy = 'id'; prepareStage(); openPrologue(); }
function gameClick(e) {
    hideTip();
    const button = e.target.closest('button[data-k]');
    if (!button || button.disabled)
        return;
    e.preventDefault();
    const [k, arg, arg2] = button.dataset.k.split(':'), i = Number(arg), j = Number(arg2);
    if (k === 'estimate' && db.phase === 'pause') {
        button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
        const selected = enemy.filter(p => document.querySelector('[data-k="estimate:' + p.id + '"][aria-pressed="true"]'));
        const w = mass(selected);
        $('estimate').textContent = 'Вес ' + w + ' / ' + brokenLimit() + ' · Сила ' + strength(selected) + (selected.length > maxCount ? ' · Максимум три' : w > brokenLimit() ? ' · Перевес на ' + (w - brokenLimit()) : '');
        $('estimate').classList.toggle('over', w > brokenLimit() || selected.length > maxCount);
        return;
    }
    if (k === 'music')
        return setMusic();
    if (treeAction(k, i))
        return;
    if (k === 'map')
        return mapView();
    if (k === 'see')
        return mapView(i);
    if (k === 'route' && db.phase === 'route' && (i === 1 || i === 2)) {
        db.fork = i;
        db.phase = 'reward';
        modal.close();
        render();
        return;
    }
    if (k === 'family')
        return lineage(i);
    if (k === 'reward' && db.phase === 'end' && wonBattle() && db.level < 2) {
        db.phase = db.level ? 'reward' : 'route';
        window.scrollTo(0, 0);
        return render();
    }
    if (k === 'prize')
        return takePrize(i);
    if (k === 'enter') {
        window.scrollTo(0, 0);
        render();
        if (!hasSave)
            openPrologue();
        return;
    }
    if (k === 'close')
        return modal.close();
    if (k === 'reset')
        return pop('<h2>Начать заново?</h2><p>Весь текущий забег и выведенные драконы будут сброшены.</p>' + btn('close', 'Отмена') + btn('confirm', 'Начать заново', 'primary'));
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
        db.deployed = db.quick;
        db.phase = i === brokenLimit() ? 'reform' : 'final';
        return render();
    }
    if (k === 'retry')
        return retryBattle();
    if (db.phase !== 'prep')
        return;
    if (k === 'notes')
        return notebook();
    if (k === 'jot') {
        db.notes.push(guess().map(p => p.id));
        save();
        return notebook();
    }
    if (k === 'forget') {
        db.notes.splice(i, 1);
        save();
        return notebook();
    }
    if (k === 'restore') {
        db.guess = db.notes[i].slice();
        modal.close();
        return render();
    }
    if (k === 'lab')
        return lab();
    if (k === 'lock')
        return toggleLock(i, traits[j]);
    if (k === 'breed')
        return chooseParent(i);
    if (k === 'gene') {
        alleles[i] = !!j;
        return lab();
    }
    if (k === 'swap') {
        pair.reverse();
        alleles.reverse();
        locks = [];
        return lab();
    }
    if (k === 'birth')
        return birth();
    const source = k === 'foe' ? button.querySelector('.animal').getBoundingClientRect() : null;
    if (k === 'pick' || k === 'foe') {
        const group = k === 'pick' ? db.chosen : db.guess, idx = group.indexOf(i);
        if (idx >= 0)
            group.splice(idx, 1);
        else if (group.length >= maxCount)
            return toast('Во Вратах великанов только три места.');
        else if (mass(k === 'pick' ? team() : guess()) + (k === 'pick' ? byId(i) : enemy.find(p => p.id === i)).w <= LIMIT)
            group.push(i);
        else
            return toast('Превышен лимит снабжения. Сними одну из выбранных карт.');
    }
    if ((k === 'fight' || k === 'detail') && team().length) {
        window.scrollTo(0, 0);
        db.quick = k === 'fight' && !training();
        db.deployed = db.quick;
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
