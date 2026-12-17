const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const js = fs.readFileSync(__dirname + '/public/game.js', 'utf8');
const ctx = vm.createContext({ document: { addEventListener() {} }, assert, console });
const end = js.lastIndexOf('restore();');
assert(end > 0);
vm.runInContext(js.slice(0, end), ctx);
// Фиксированные значения для изолированных проверок урона и лечения.
vm.runInContext('function profile(i){return [[24,9],[27,8],[37,7]][i].slice()}', ctx);
function verifyGame() {
  freshDB();
  assert.equal(db.list.length,5);
  assert.deepEqual(party(),[]);
  assert(pairProblem(db.list.slice(0,2)));
  const recruit = (n) => {
    const role = [2, 0, 1][n],
      dna = emptyDNA();
    dna[[9, 0, 1][n]] = 2;
    return creature(n, profile(role), dna, role);
  };
  const team = [0, 1, 2].map(recruit);
  for (const [hp, expected] of [
    [112, 22],
    [275, 55],
    [340, 68],
    [505, 101],
  ]) {
    const rules = rulesFor(team, { ...encounter(0, 'boss'), hp, pattern: [15, 0] });
    const state = rules.fresh();
    assert.equal(rules.step({ ...state, foe: 50 }, 1).next.foe, 50 + expected);
    assert.equal(rules.step({ ...state, foe: hp - 1 }, 1).next.foe, hp);
    assert.equal(rules.step({ ...state, foe: 1 }, 0).next.foe, 0);
  }
  const fight = (...pattern) => rulesFor(team, { ...encounter(0, 'boss'), pattern });
  assert.equal(new Set(scripts.flat()).size, 23);
  let m = fight(1, 10, 3, 0),
    s = m.fresh(),
    x = m.step(s, 1).next;
  assert.deepEqual(s.hp, x.hp);
  assert.equal(s.foe, x.foe);
  assert.equal(x.cd, 1);
  assert(!m.moves(x).includes(0));
  assert(!m.moves(x).includes(5));
  x = m.step(x, 4).next;
  assert(m.moves(x).every((c) => c >> 2 === 1));
  x = m.step(x, 4).next;
  assert.equal(x.ice[1], 2);
  assert(!m.moves(x).includes(4));
  assert.deepEqual(m.moves({ ...x, ice: [2, 2, 2] }), [-1]);
  assert(m.over(m.step(x, -1).next));
  assert.equal(m.value(m.step(x, -1).next), 0);
  m = fight(12, 2, 1);
  s = m.fresh();
  assert.deepEqual(m.step(s, 3).next.hp, s.hp);
  assert(m.step(s, 1).next.hp[1] < s.hp[1]);
  assert.equal(m.step({ ...s, foe: 1 }, 0).next.hp[0], s.hp[0]);
  const dead = m.step({ ...s, hp: [1, 1, 1] }, 0).next;
  assert(m.over(dead));
  assert.equal(m.value(dead), 0);
  m = rulesFor(team, { ...encounter(0, 'boss'), hp: 100, pattern: [1, 7, 0] });
  function brute(x) {
    return m.over(x) ? m.value(x) : Math.max(...m.moves(x).map((c) => brute(m.step(x, c).next)));
  }
  assert.equal(m.solve(m.fresh()), brute(m.fresh()));
  assert.throws(() => creature(0, profile(0), emptyDNA(), 3));
  for (const role of [0, 1, 2]) {
    const row = [founder(role, 9, true), founder(role, 0, true)];
    const child = offspring(row, 0);
    assert.equal(skill(child), role);
    const m = rulesFor(row, { ...encounter(0, 'boss'), pattern: [1, 0, 3] });
    const s = m.fresh();
    assert(m.moves(s).includes(3));
    assert(m.step(s, 3).next.used & 1);
    assert.equal(m.solve(s), m.path(s).v);
  }
  assert(compatible(team[0], team[1]));
  assert(!compatible(team[0], team[0]));
  assert([0, 2].includes(skill(offspring(team.slice(0, 2), 0))));
  const other = creature(10, profile(2), team[1].dna, 2);
  assert(compatible(team[0], other));
  const pair = [team[0], other];
  for (let i = 0; i < 2; i++) {
    const child = offspring(pair, i);
    assert.equal(child.gen, 1);
    assert.equal(child.breeds, 2);
    assert.equal(child.skill, 2);
    assert.deepEqual(child.origin.raw, profile(2, 0));
    assert.equal(child.dna.length, features.length);
    assert(child.dna.every((n) => n >= 0 && n <= 2));
    assert.deepEqual(child.origin.inherited[9], [1, 0]);
  }
  const healer = rulesFor(team, { ...encounter(0, 'boss'), pattern: [6, 0] });
  const burned = healer.fresh([20, 0, 12]);
  burned.burn = [2, 0, 2];
  const healed = healer.step(burned, 11);
  assert.equal(healed.hit, 0);
  assert.deepEqual(healed.next.hp, [32, 0, 21]);
  assert.deepEqual(healed.next.burn, [0, 0, 0]);
  assert.deepEqual(burned.hp, [20, 0, 12]);
  assert.equal(relation(...pair).risk, 0);
  const family = [recruit(0), recruit(0)];
  family[1].family = [[family[0].uid]];
  const oldRand = Math.random;
  try {
    Math.random = () => 0.2;
    const child = offspring(family, 0);
    assert(child.origin.defects.length > 0);
    assert(child.origin.defects.every((j) => active(child, j) && flaw(j)));
  } finally {
    Math.random = oldRand;
  }
  console.log(
    'OK · Bellman, 4 bosses, 23 attacks, statuses, 2 inheritance schemes, 3 active abilities',
  );
}
vm.runInContext('(' + verifyGame.toString() + ')()', ctx);

function verifyStrategy() {
  freshDB();
  assert.equal(features.length, 31);
  assert.equal(effects.length, features.length);
  assert.equal(geneIcons.length, features.length);
  assert.equal(classes.length, 3);
  const fighter = (role, ...genes) => {
    const dna = emptyDNA();
    for (const j of genes) dna[j] = 2;
    return creature(0, profile(role), dna, role, Math.max(0, genes.length - 1));
  };
  const fight = (team, pattern, hp = 900) =>
    rulesFor(team, { ...encounter(0, 'boss'), hp, pattern });
  const team = db.list.slice(0,3),
    model = fight(team, [1, 7, 0], 100),
    start = model.fresh();
  function brute(s) {
    const win = !s.foe && s.hp.some(Boolean);
    if (!win && model.over(s)) return -1;
    const lost = team.length - s.hp.filter(Boolean).length;
    const value =
      (win ? [1000, 750, 400] : [500, 250, 100])[lost] +
      Math.round((90 * sum(s.hp)) / sum(start.hp));
    return Math.max(value, ...model.moves(s).map((c) => brute(model.step(s, c).next)));
  }
  const plan = planBattle(model, team, start);
  assert.equal(plan.final.score, brute(start));
  assert.equal(plan.best, model.solve(start));
  for (const branch of plan.steps[0].branches) {
    let state = start;
    for (const action of branch.route) {
      if (action === RETREAT) {
        assert(model.canRetreat(state));
        break;
      }
      assert(model.moves(state).includes(action));
      state = model.step(state, action).next;
    }
    assert.deepEqual(state.hp, branch.hp);
    assert.equal(state.turn, branch.turn);
  }

  const lone = (genes,k) => {
    const row = [fighter(0,...genes)];
    const m=fight(row,[k,0,1]);
    return m.step(m.fresh(),0);
  };
  assert(lone([0],2).immune);
  assert(lone([1],3).immune);
  assert(lone([2],4).immune);
  assert(lone([8],0).next.hp[0] > lone([],0).next.hp[0]);
  assert(lone([Defect.Glass],0).next.hp[0] < lone([],0).next.hp[0]);
  assert.equal(lone([Defect.Bleed],3).next.ice[0],2);
  assert.equal(lone([Defect.Spasm],14).next.mute[0],2);
  const seal=rulesFor([fighter(0,6)],enemyAt(11));
  assert.equal(seal.step(seal.fresh(),3).hit,1);
  const divine=rulesFor([fighter(0,3)],enemyAt(11));
  assert(divine.step(divine.fresh(),0).hit>0);
  assert(divine.step({...divine.fresh(),mute:[2]},0).hit>0);
  assert.equal(defectGenes.length,21);
  assert.equal(goodGenes.length,10);
  assert.throws(()=>founder(0,DIVINE));
  console.log('OK · Bellman vs exhaustive search, genes and immunity');
}
vm.runInContext('(' + verifyStrategy.toString() + ')()',ctx);

function verifyOpening(){
  freshDB();
  const snapshot=JSON.stringify(db.list);
  freshDB();
  assert.equal(JSON.stringify(db.list),snapshot);
  assert(db.list.every(p=>p.g.length===2 && statBudget(p.g)===26));
  const rows=[...triples(db.list)];
  assert.equal(rows.length,10);
  const wins=[];
  let greedyMisses=0;
  for(const team of rows){
    const d=planDungeon(team,0);
    const summary=planDungeon(team,0,new Map(),true);
    assert.equal(d.score,summary.score);
    for(let i=0;i<3;i++){
      const a=team[i],b=team[(i+1)%3],c=team[(i+2)%3];
      for(const perm of [[a,b,c],[a,c,b]]) assert.equal(planDungeon(perm,0).type,d.type);
    }
    if(d.type==='Победа'){
      wins.push(team);
      if(d.local>=0 && d.local<3000)greedyMisses++;
    }
  }
  assert.equal(wins.length,4);
  assert.equal(new Set(wins.flat()).size,5);
  assert(greedyMisses>=2);
  for(const axis of [0,1]){
    const strongest=db.list.slice().sort((a,b)=>b.v[axis]-a.v[axis]).slice(0,3);
    assert.notEqual(planDungeon(strongest,0).type,'Победа');
  }
  console.log('OK · 60 permutations, 4/10 wins, greedy misses',greedyMisses);
}
vm.runInContext('(' + verifyOpening.toString() + ')()',ctx);

function verifyCampaign(){
  let seed=1784;
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
  freshDB();
  globalThis.confirm=()=>true;
  globalThis.window={scrollTo(){}};
  render=popup=()=>{};
  function cross(a,b){
    parents=[a,b]; view='coven'; stage=2; scheme=0;
    const before=db.essence;
    breed();
    assert.equal(db.essence,before-1);
    return db.list.at(-1);
  }
  function play(ids) {
    db.squad=ids;
    const team=party(), d=planDungeon(team,db.round);
    assert.equal(d.type,'Победа');
    assert.equal(d.battles.length,3);
    let hp=team.map(p=>p.v[0]);
    for(const b of d.battles){
      assert.deepEqual(b.before,hp);
      const m=rulesFor([team[b.slot]],b.enemy);
      let state=m.fresh([hp[b.slot]]);
      for(const step of b.policy.steps){
        assert(m.moves(state).includes(step.chosen.c));
        state=m.step(state,step.chosen.c).next;
      }
      assert.equal(state.foe,0);
      hp[b.slot]=state.hp[0];
    }
    assert.deepEqual(hp,d.hp);
    const t={...d,team:copy(team),round:db.round};
    resolveBattle(t);
    resolveBattle(t);
    assert.equal(t.loot.length,db.ended?0:3);
    assert.equal(t.checks,t.round===0?-1:3);
    assert(t.loot.every(p=>!p.dna[DIVINE] && statBudget(p.g)===26));
  }
  play([2,4,5]);
  cross(1,5);
  assert.equal(db.history[0].checks,0);
  play([1,5,9]);
  assert(ready().includes(findPet(5)));
  assert.equal(pairProblem([findPet(2),findPet(5)]),'');
  cross(10,7);
  assert.equal(findPet(10).breeds,1);
  play([1,12,13]);
  assert(ready().includes(findPet(5)));
  assert(findPet(14).dna[0] && findPet(15).dna[1]);
  const child=cross(2,5);
  assert(child.origin.awakened);
  assert(child.dna[DIVINE] && !active(child,DIVINE));
  child.selected=[0,DIVINE];
  assert(active(child,DIVINE));
  cross(13,17); cross(9,17);
  assert.equal(relation(findPet(18),findPet(19)).risk,50);
  cross(18,19);
  findPet(18).selected=[3,0,1];
  play([1,13,20]);
  assert.equal(db.round,12);
  assert.equal(db.history.length,4);
  assert(db.ended);
  freshDB();
  db.round=3;
  while(db.list.length<24) db.list.push(founder(1,0));
  cross(1,2);
  assert.equal(db.list.length,25);
  cross(1,2);
  assert.equal(relation(findPet(25),findPet(26)).risk,75);
  db.squad=[3,4,5];
  db.resolve=2;
  resolveBattle({round:3,team:party(),type:'Победа',hp:[10,4,10]});
  assert.equal(db.resolve,3);
  assert(db.squad.includes(4));
  db.squad=[3,5,6];
  resolveBattle({round:6,team:party(),type:'Отступление',hp:[10,10,10]});
  assert.equal(db.resolve,2);
  assert(ready().includes(findPet(4)));
  console.log('OK · complete campaign, selection, recovery, unlimited population, kinship');
  for(let n=0;n<1000;n++){
    let pair=[founder(0,0),founder(1,1)];
    for(let g=1;g<=6;g++){
      const kid=offspring(pair,n%2);
      assert.equal(kid.g.length,2);
      assert(kid.g.every(x=>Number.isInteger(x)&&x>0));
      assert.equal(statBudget(kid.g),Math.min(generationCap(g),kid.origin.beforeCap));
      assert(kid.dna.every(x=>[0,1,2].includes(x)));
      pair=[pair[1],kid];
    }
  }
  console.log('OK · 6000 descendants');
}
vm.runInContext('('+verifyCampaign.toString()+')()',ctx);

function verifyTraining(){
  freshDB();
  db.squad=[1,2,3];
  for(const type of ['Отступление','Поражение','Отступление','Поражение']){
    const t={round:0,team:party(),type,hp:[0,1,1]};
    resolveBattle(t);
    assert.equal(db.resolve,3);
    assert.equal(t.cost,0);
    assert.equal(t.checks,-1);
    assert.equal(db.round,0);
    assert.equal(db.ended,'');
    assert.equal(db.list.length,5);
    assert.deepEqual(db.squad,[1,2,3]);
    assert.deepEqual(planDungeon(party(),0).battles[0].before,[20,18,14]);
  }
  db.round=3;
  resolveBattle({round:3,team:party(),type:'Поражение',hp:[0,1,1]});
  assert.equal(db.resolve,1);
  assert.equal(pairProblem(party().slice(0,2)),'');
  assert.deepEqual(db.squad,[1,2,3]);
  const model=(genes=[],role=0,pattern=[0,0,0,0])=>{
    const dna=emptyDNA();
    genes.forEach(g=>dna[g]=2);
    return rulesFor([creature(1,[20,6],dna,role)],{...enemyAt(0),pattern,hp:80});
  };
  for (const role of [0,1,2]){
    const m=model([],role);
    const start=m.fresh();
    assert(!('power' in start));
    assert.deepEqual(m.moves(start),[0,1,3]);
    assert.throws(()=>m.step(start,2));
    const after=m.step(start,1).next;
    assert.equal(after.hp[0],20);
    assert(!m.moves(after).includes(1));
    assert(m.moves(m.step(after,0).next).includes(1));
    assert(!m.moves(m.step(start,3).next).includes(3));
  }
  const dispel=model([9],0,[2,2,2]);
  assert(dispel.moves(dispel.fresh()).includes(12));
  assert(!dispel.moves(dispel.step(dispel.fresh(),12).next).includes(12));
  const D=Defect;
  const moves=(genes,hp=20,turn=0)=>{
    const m=model(genes);
    return m.moves({...m.fresh([hp]),turn});
  };
  assert.deepEqual(moves([D.Aggression]),[0,3]);
  assert.deepEqual(moves([D.Amnesia]),[0,1]);
  assert.deepEqual(moves([D.Impatience]),[0]);
  assert.deepEqual(moves([D.Panic],5),[1]);
  assert.deepEqual(moves([D.Fear],9),[0]);
  for (const [g,n] of [[D.Exhaustion,4],[D.Spasm,3],[D.Paralysis,2]]) {
    assert.deepEqual(moves([g],20,n-1),[-1]);
    assert.deepEqual(moves([g],20,n-2),[0,1,3]);
  }
  const memory=model([D.Memory]);
  assert.equal(memory.step(memory.fresh(),1).next.cd,2);
  const simulate=(genes,actions=[0],pattern=[6,6,6,6,6,6],hp=20,role=0)=>{
    const m=model(genes,role,pattern);
    return actions.reduce((s,c)=>{assert(m.moves(s).includes(c));return m.step(s,c).next},m.fresh([hp])).hp[0];
  };
  assert.equal(model([D.Fragile]).fresh().hp[0],10);
  assert.equal(simulate([D.Bleed],[0],[0]),15);
  assert.equal(simulate([D.Bleed],[1],[0]),20);
  assert.equal(simulate([D.SelfHarm]),18);
  assert.equal(simulate([D.BrokenShield],[1,0,0],[0,0,0]),11);
  assert.equal(simulate([D.Dependency],[0,0]),17);
  assert.equal(simulate([D.Dependency,8],[0,0],undefined,15),17);
  assert.equal(simulate([D.Vulnerable],[1,0,0],[0,0,0]),11);
  assert.equal(simulate([D.Glass],[0,0],[0,0]),8);
  assert.equal(simulate([D.Necrosis]),18);
  assert.equal(simulate([D.Cursed,8]),19);
  assert.equal(simulate([D.Cursed],[3],undefined,20,1),14);
  assert.equal(simulate([D.Unhealable,8],[3],undefined,10,1),10);
  assert.equal(simulate([D.Feedback],[0],[15]),17);
  assert.equal(simulate([D.Deadline,4],[0,0,0,0,0]),0);
  const counts=[0,0,0,0,0];
  for(let roll=0;roll<100;roll++){
    const dna=emptyDNA(), [g]=mutateTrait(dna,roll);
    counts[g===undefined?0:flaw(g)?severity(g)+1:4]++;
    if(g!==undefined) assert(expressed({dna},g));
  }
  assert.deepEqual(counts,[90,5,2,1,2]);
  assert.equal(coven().includes('21 наследственный дефект'),true);
  console.log('OK · training retries, cooldown, roster retention, no power, revised genes');
}
vm.runInContext('('+verifyTraining.toString()+')()',ctx);

function verifyMigration(){
  freshDB();
  db.combatVersion=2;
  for (const p of db.list) p.dna=p.dna.slice(0,29);
  const old=db.list[0];
  old.dna[27]=2;
  old.dna[20]=1;
  db.trip={roster:db.list.slice(0,3)};
  db.history=[{checks:3,team:db.list}];
  db.journal=[{pair:db.list.slice(0,2),lost:[27],child:{...old,origin:{
    inherited:old.dna.map(()=>[0,0]),defects:[27],mutations:[20]
  }}}];
  const snapshot=JSON.stringify(db);
  globalThis.localStorage={getItem:()=>snapshot};
  restore();
  assert.equal(db.combatVersion,4);
  assert.deepEqual(db.squad,[1,2,3]);
  assert.equal(db.trip,null);
  assert(db.history[0].legacy);
  assert.equal(db.list[0].dna[Defect.Aggression],1);
  assert(active(db.list[0],Defect.Memory));
  assert.equal(db.journal[0].child.origin.inherited.length,31);
  assert.deepEqual(db.journal[0].lost,[Defect.Memory]);
  assert.equal(db.essence,5);
  console.log('OK · save migration, journal and interrupted expedition');
}
vm.runInContext('('+verifyMigration.toString()+')()',ctx);

function verifyKeepers(){
  freshDB();
  assert.deepEqual(bossHealth,[34,48,64,86]);
  const unit=(genes,stats=[20,7])=>{
    const dna=emptyDNA();
    for(const g of genes) dna[g]=2;
    return creature(0,stats,dna,0,5);
  };
  // Верхняя оценка сильнее любого легального бойца. Даём максимум атаки,
  // постоянный двойной урон и полную неуязвимость ко всем ответам.
  // В каждой дуэли только один выстрел. Остальные атаки не сильнее удара.
  const ceiling=Math.floor((generationCap(5)-1)/2);
  for(const q of [1,2,3]){
    const e=enemyAt(q*3+2);
    const m=rulesFor([unit([6,7],[20,ceiling])],e);
    const start=m.fresh([1]);
    const basic=m.step(start,0).hit, shot=m.step(start,3).hit;
    const recovery=q===2?m.step(start,3).drain:0;
    assert(basic>0 && shot>0);
    const bound=shot+(e.pattern.length-1)*Math.max(0,basic-recovery);
    assert(bound<e.hp);
    console.log('OK ·',e.title,'upper bound without gene',bound,'/',e.hp);
  }
  const run=(q,genes,pattern)=>{
    const m=rulesFor([unit(genes)],{...enemyAt(q*3+2),pattern});
    return m.step(m.fresh(),0);
  };
  assert.equal(run(0,[],[22,0]).next.burn[0],3);
  assert.equal(run(0,[0],[22,0]).next.burn[0],0);
  assert.equal(run(1,[],[16,17]).next.ice[0],1);
  assert(run(1,[1],[16,17]).immune);
  assert.equal(run(2,[],[18,19]).next.spores[0],2);
  assert.equal(run(2,[2],[18,19]).drain,0);
  assert.equal(run(2,[2],[19,4]).next.hp[0],10);
  assert(run(3,[3],[20,21]).immune);
  const m=rulesFor([unit([3])],enemyAt(11));
  assert.equal(m.step({...m.fresh(),turn:1,foe:45},0).next.hp[0],2);
  assert.equal(m.step({...m.fresh(),turn:1,foe:45},1).next.hp[0],20);
}
vm.runInContext('('+verifyKeepers.toString()+')()',ctx);
