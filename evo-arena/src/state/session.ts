let firstPower = true,
  records = [0, 0, 0, 0],
  loot = null,
  echoes = 0;
let hero = 0,
  chapter = 0,
  cleared = 0,
  run: RunState = null,
  trail = [],
  advice = false,
  cache = new Map(),
  best = 0,
  feedback = '',
  motion = false,
  phase,
  parents: number[],
  mode,
  team = [];
function resetPlan() {
  run = null;
  cache.clear();
  trail = [];
  advice = false;
}
function resetQuest() {
  marks = ['', '', '', ''];
  backlog = [];
  seals = [0, 0];
  useSeal = false;
  availableGenes = [];
  firstPower = true;
  records = [0, 0, 0, 0];
  hero = chapter = cleared = echoes = 0;
  loot = null;
  resetPlan();
}
// Один расчёт для живого похода и для изолированных прогнозов в ковене.
