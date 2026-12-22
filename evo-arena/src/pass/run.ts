// Один забег. Составы и награды выбираются один раз и переживают перезагрузку.
const dragonNames=[...species,'Заря','Янтарь','Кремень','Луна','Дымок','Иней','Шторм','Вереск','Лава','Гром','Ива','Шип','Малахит','Туча','Сапфир','Ручей','Рассвет','Ливень','Туман','Комета','Север','Сумрак','Гроза','Оникс','Солнце'];
function fresh(practice=false){
 const pool=founders();
 if(!practice){
   const carrier=beast(4,3,3,2,26,18,1.25);
   carrier.fault=1;carrier.w+=2;pool[3]=carrier;
 }
 const names=dragonNames.slice();
 // Клички не кодируют породу. Пусть у каждой стаи будут свои имена потомков.
 if(!practice)for(let i=names.length-1;i>6;i--){
   const j=6+Math.floor(Math.random()*(i-5));
   [names[i],names[j]]=[names[j],names[i]];
 }
 return {fork:1,treeBook:{} as DecisionBook,firstEnemy:0,pool,names,checkpoint:structuredClone(pool),level:0,lives:3,chosen:[] as number[],guess:[] as number[],
  births:[] as number[],phase:'prep',quick:false,deployed:false,limit:10,extra:0,crystal:false,
  notes:[] as number[][],scores:[] as string[],
  variants:stages.map(()=>practice?0:Math.floor(Math.random()*3)),
  eggs:stages.map(()=>({kind:Math.floor(Math.random()*6),gene:Math.floor(Math.random()*4),
    hidden:Math.floor(Math.random()*4),hp:18+Math.floor(Math.random()*11),atk:10+Math.floor(Math.random()*7),k:(100+Math.floor(Math.random()*16))/100}))};
}
const brokenLimit=()=>broken[db.level];
const zoneId=()=>db.level===1?db.fork:db.level===2?3:0;
const stageName=()=>locationsData[zoneId()].name;
const slots=()=>2+db.extra;
const remaining=()=>slots()-db.births.length;
function setStage(){
 LIMIT=limits[db.level];
 maxCount=db.level===2?3:Infinity;
 db.pool.forEach(p=>localize(p,zoneId()));
 enemy=foesAt(zoneId());
}
function clearPair(){
 pair=[];alleles=[false,false];locks=[];
}
function prepareStage(){
 setStage();clearPair();
 db.chosen=[];db.guess=[];db.births=[];db.notes=[];db.treeBook={};db.firstEnemy=0;db.limit=LIMIT;
 db.quick=false;db.deployed=false;db.phase='prep';
 modal.close();window.scrollTo(0,0);render();
}
function retryBattle(){
 if(!db.lives||db.phase!=='end'||wonBattle())return;
 db.pool=structuredClone(db.checkpoint);
 prepareStage();
}
function egg(){
 const e=db.eggs[db.level];
 return beast(db.pool.length+1,e.kind,e.gene,e.hidden,e.hp,e.atk,e.k);
}
function wonBattle(){return clash(team(),bellman(enemy,db.limit).team).win}
function takePrize(choice:number){
 if(db.phase!=='reward'||![0,1,2].includes(choice)||db.level>=stages.length-1)return;
 if(choice===0)db.pool.push(egg());
 db.extra=choice===1?1:0;db.crystal=choice===2;
 db.checkpoint=structuredClone(db.pool);db.level++;
 chime(2);prepareStage();
}
function journey(){
 return '<div class="journey" aria-label="Прогресс забега">'+stages.map((title,i)=>
   `<span class="${i===db.level?'current':i<db.level?'passed':''}" title="${title} · вес ${limits[i]}">${i<db.level?'✓':i+1}</span>`).join('')+'</div>';
}
function hearts(){
 return `<span class="hearts" aria-label="Осталось жизней ${db.lives}" title="Осталось жизней · ${db.lives}">${'♥'.repeat(db.lives)}<i>${'♥'.repeat(3-db.lives)}</i></span>`;
}
function prizeView(){
 const p=egg(),target=db.level===0?db.fork:3,next=foesAt(target);
 return `<section class="prizes"><label>Победа · перевал ${db.level+1} из 3</label>
 <h1>Выбери одну награду</h1>
 <p>Дальше — ${locationsData[target].name}. Лимит веса ${limits[db.level+1]}. Вот стихии в резерве врага.</p>
 <div class="omens">${elements.map((_,i)=>gene(i)+' × '+next.filter(x=>x.gene===i).length).join('　')}</div>
 <div class="gifts">
 ${btn('prize:0',`<label>До конца забега</label><div class="relic">${portrait(p)}</div><h2>Дракон · ${nameOf(p)}</h2>
 <p>${gene(p.gene)}　◇ ${gene(p.hidden)}<br>Вес ${p.w} · сила ${p.power}<br>HP ${p.hp} · атака ${p.atk} · k ${p.k}</p><strong>Взять в стаю</strong>`)}
 ${btn('prize:1',`<label>На следующий бой</label><div class="relic green">${icon('dna')}</div><h2>Эссенция жизни</h2>
 <p>Три скрещивания вместо двух. Выведи ещё одного дракона и сохрани его до конца забега.</p><strong>Получить попытку</strong>`)}
 ${btn('prize:2',`<label>На следующий бой</label><div class="relic blue">${icon('shield')}</div><h2>Кристалл наследования</h2>
 <p>У первого потомка закрепи сразу две характеристики. Третья достанется от случайного родителя.</p><strong>Забрать кристалл</strong>`)}
 </div>${journey()}</section>`;
}
function notebook(){
 const current=guess(),limit=brokenLimit();
 const same=(n:number[])=>n.length===current.length&&current.every(p=>n.includes(p.id));
 const saved=db.notes.some(same);
 const row=(t:Beast[])=>`<div class="draftSquad">${t.length?`<div>${tokens(t)}</div>${t.map(nameOf).join(' · ')}`:'Выбери бойцов в резерве врага'}</div>
 <div class="draftStats"><b>${icon('bag')} ${mass(t)} / ${LIMIT}　${icon('blade')} ${strength(t)} силы</b>
 <small>${t.length?mass(t)<=limit?'Поместится после диверсии':'После диверсии перевес на '+(mass(t)-limit):'Состав пока пуст'}</small></div>`;
 pop(`<section class="draftBook"><label>Бой ${db.level+1} · резерв врага</label><h2>Черновик</h2>
 <p>Записывай возможные отряды врага, чтобы не держать их в голове. Отметь бойцов в верхнем ряду или в дереве, сохрани состав и сравни его с другими.</p>
 <label>Текущий прогноз</label>
 <div class="draftRow activeDraft">${row(current)}${btn('jot',saved?'Уже записан':'Записать отряд','teal',!current.length||saved)}</div>
 <label>Мои записи · ${db.notes.length}</label>
 ${db.notes.map((n,i)=>`<div class="draftRow">${row(enemy.filter(p=>n.includes(p.id)))}${btn('restore:'+i,'В прогноз','',same(n))}${btn('forget:'+i,'Удалить','clear')}</div>`).join('')||'<p>Здесь появятся варианты с портретами, весом и силой.</p>'}
 <p>Записи хранятся до конца этого боя. С новым лимитом после разрушения моста у врага останется ${limit} единиц веса.</p>
 ${btn('close','К резерву','primary')}</section>`);
}
function ancestry(p:Beast){
 if(!p.origins)return '';
 return '<div class="sourcesRow">'+p.origins.map((id,i)=>'<span>'+['HP','Атака','Метаболизм'][i]+' <b>'+p[traits[i]]+'</b> ← '+nameOf(byId(id))+'</span>').join('')+'</div>';
}
function lineage(id:number){
 const p=byId(id)||db.pool[0];
 const cross=(q:Beast)=>`<button data-k="family:${q.id}">${portrait(q)}${nameOf(q)} · ${q.gen+1} пок.</button>`;
 const kids=db.pool.filter(b=>b.parents.includes(p.id));
 pop(`<label>Питомник · ${db.pool.length} драконов</label><h2>Родословная</h2>
 <div class="family"><div class="progeny">${portrait(p)}<div><h2>${nameOf(p)} · ${gene(p.baseGene??p.gene)}</h2>
 <p>Скрытый ген ${gene(p.hidden)}${zoneId()===2?' (сейчас активен)':''} · поколение ${p.gen+1} · осталось скрещиваний ${p.uses}</p>
 <p>HP ${p.hp} · атака ${p.atk} · метаболизм ${p.k} · вес ${p.w} · сила ${p.power}</p>
 <p>${faultDetails(p)}</p>${ancestry(p)}</div></div>
 <label>Родители</label><div>${p.parents.map(x=>cross(byId(x))).join('')||'Основатель линии'}</div>
 <label>Потомки</label><div>${kids.map(cross).join('')||'Пока нет'}</div>
 <label>Вся стая</label><div>${db.pool.map(cross).join('')}</div></div>`);
}
// Короткие сигналы без загрузки аудиофайлов. Звук включается по желанию.
let audioCtx:AudioContext|undefined,sound=false;
try{sound=localStorage.getItem('pass-sound')==='on'}catch{}
function chime(kind:number){
 if(!sound||!window.AudioContext)return;
 try{
 const ctx=audioCtx??=new AudioContext();
 if(ctx.state==='suspended')void ctx.resume();
 [[330,262,196],[392,494,587],[392,494,587,784]][kind].forEach((frequency,i)=>{
  const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*.095;
  osc.frequency.value=frequency;gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.055,t+.025);
  gain.gain.exponentialRampToValueAtTime(.001,t+.45);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.46);
 });
 }catch{}
}


// Партитура «Полёт над перевалом». Синтезируем один цикл без сетевых запросов.
// Повторяющиеся ноты рассчитываются один раз, хвосты переходят в начало петли.
function composeFlight(ctx:AudioContext){
 const rate=24000,beat=.4,bar=6*beat;
 const chords=[[38,50,57,62,65,69],[34,50,53,58,62,65],[41,48,53,57,60,65],[36,48,55,60,64,67],[31,50,55,58,62,67],[33,49,52,57,64,69]];
 const sequence=[0,1,2,3,4,1,4,5,0,1,2,3,4,1,5,0,1,3,0,2,4,1,3,5,0,1,2,3,4,1,5,0];
 const melody=[
 [69,0,72,74,0,0],[77,0,76,74,0,72],[69,0,0,67,0,65],[67],
 [65,0,67,69,0,72],[74,0,0,72,69,67],[65,0,62,65,0,67],[64],
 [],[],[72,0,74,77],[76,0,0,72],
 [74,0,72,70,0,69],[67,0,65,62,0,65],[64,0,0,61],[62]];
 const buffer=ctx.createBuffer(1,Math.round(rate*sequence.length*bar),rate);
 const track=buffer.getChannelData(0),cache=new Map<string,Float32Array>();
 function note(kind:'harp'|'strings'|'flute'|'drum',start:number,m:number,duration:number,volume:number){
   const key=kind+'-'+m+'-'+duration;
   let sample=cache.get(key);
   if(!sample){
     const omega=2*Math.PI*440*2**((m-69)/12);
     sample=new Float32Array(Math.round(duration*rate));
     for(let i=0;i<sample.length;i++){
       const t=i/rate,x=t*omega,tail=duration-t;
       let y=0;
       if(kind==='harp'){
         const decay=Math.exp(-1.5*t);
         y=(Math.sin(x)+decay*(.42*Math.sin(2*x)+.16*Math.sin(3*x)+.09*Math.sin(4*x)))*decay*Math.min(1,t*150);
       }else if(kind==='strings'){
         y=(Math.sin(x)+.48*Math.sin(x*1.003)+.48*Math.sin(x*.997)+.2*Math.sin(x*2))*Math.sin(Math.PI*t/duration);
       }else if(kind==='flute'){
         const phase=x+.22*Math.sin(t*31)*Math.min(1,t*3);
         y=(Math.sin(phase)+.15*Math.sin(2*phase)+.06*Math.sin(3*phase))*Math.min(1,t*13,tail*5);
       }else y=Math.sin(x+10*(1-Math.exp(-34*t)))*Math.exp(-7*t)*Math.min(1,t*120);
       sample[i]=y*Math.min(1,tail*17);
     }
     cache.set(key,sample);
   }
   const offset=Math.round(start*rate);
   for(let i=0;i<sample.length;i++)track[(i+offset)%track.length]+=volume*sample[i];
 }
 sequence.forEach((ch,b)=>{
   const c=chords[ch],start=b*bar;
   note('strings',start,c[0],3.4,.15);
   for(let j=1;j<=3;j++)note('strings',start+.07*j,c[j],3,.06);
   const pattern=[[1,2,4,3,5,4],[1,3,4,5,3,2],[1,4,3,2,4,3]][b%3];
   pattern.forEach((h,j)=>note('harp',start+j*beat,c[h],3.2,j ? .17 : .27));
   if(b>=8&&b<30){note('drum',start,35,1,.26);note('drum',start+1.2,40,1,.115)}
   if(b>=16&&b<24){
     for(const j of [0,2,3,5])note('harp',start+j*beat,c[[4,5,3,4,5,3][j]]+12,2,.085);
   }else{
     const line=melody[b%16];
     line.forEach((m,j)=>{
       if(!m)return;
       const next=line.findIndex((v,k)=>k>j&&v>0);
       note('flute',start+j*beat,m,((next<0?6:next)-j)*beat+.08,.21);
     });
   }
 });
 for(let i=0;i<track.length;i++)track[i]=.42*Math.tanh(track[i]+.13*track[(i+track.length-5112)%track.length]);
 return buffer;
}

let musicCtx:AudioContext,theme:AudioBufferSourceNode,started=false,muted=false;
try{muted=localStorage.getItem('flight-mute')==='1'}catch{}
let themeGain:GainNode;
const audible=()=>!!theme&&musicCtx.state==='running'&&!muted;
function mixer(){
 return `<button type="button" class="musicToggle" data-k="music" aria-label="Фоновая музыка" aria-pressed="${audible()}"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M12 6 28 3v19a5.5 4  -24 1 1-3-3.5V10l-10 2v13a5.5 4 -24 1 1-3-3.5Z"/><path class="muteLine" d="M4 3l25 26" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></button>`;
}
function refreshMusic(){
 document.querySelectorAll('[data-k="music"]').forEach(button=>button.setAttribute('aria-pressed',String(audible())));
}
async function syncMusic(){
 try{
   if(!started||document.hidden||muted){
     if(musicCtx)await musicCtx.suspend();
   }else{
     if(!musicCtx){
       musicCtx=new AudioContext();
       musicCtx.onstatechange=refreshMusic;
     }
     await musicCtx.resume();
     if(!theme&&!muted&&!document.hidden){
       const source=musicCtx.createBufferSource();
       source.buffer=composeFlight(musicCtx);
       source.loop=true;
       themeGain=musicCtx.createGain();
       source.connect(themeGain).connect(musicCtx.destination);
       source.start();
       theme=source;
     }
   }
 }catch(error){
   console.warn('Музыка',error);
   toast('Проверь разрешение на звук в браузере.');
 }
 refreshMusic();
}
function setMusic(){
 muted=audible();
 started=true;
 try{localStorage.setItem('flight-mute',muted?'1':'0')}catch{}
 void syncMusic();
}
document.addEventListener('visibilitychange',syncMusic);
document.addEventListener('click',e=>{
 if((e.target as Element).closest('[data-k="enter"],[data-k="learn"],[data-k="confirm"]')){
   started=true;void syncMusic();
 }
},true);

// Удар большого колокола и короткая каденция в ре мажоре.
// Отдельная шина позволяет убрать хвост звука при пропуске финала.
function playLastBell(){
 if(!audible())return;
 const ctx=musicCtx,start=ctx.currentTime,output=ctx.createGain();
 output.connect(ctx.destination);
 themeGain.gain.cancelScheduledValues(start);
 themeGain.gain.setTargetAtTime(.035,start,.11);
 function tone(frequency:number,delay:number,peak:number,duration:number,attack=.012){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=start+delay;
   osc.frequency.value=frequency;
   gain.gain.setValueAtTime(0,t);
   gain.gain.linearRampToValueAtTime(peak,t+attack);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   osc.connect(gain).connect(output);
   osc.start(t);osc.stop(t+duration);
 }
 [0.5,1,1.19,1.51,2,2.77,3.98,5.4].forEach((ratio,i)=>{
   tone(293.66*ratio,.22,[.11,.16,.055,.07,.07,.04,.03,.015][i],5.9-i*.53);
 });
 [[146.83,220,293.66],[196,293.66,392],[220,329.63,440],[146.83,220,293.66,369.99,440,587.33]].forEach((chord,i)=>{
   chord.forEach((f,j)=>tone(f,1.1+.83*i+.07*j,.062,i===3?2.15:1.75,.28));
 });
 [440,587.33,659.26,739.99,880,1174.66].forEach((f,i)=>tone(f,2.25+i*.36,.046,1.72));
 return ()=>{
   const now=ctx.currentTime;
   output.gain.setTargetAtTime(0,now,.025);
   themeGain.gain.setTargetAtTime(1,now,.35);
   window.setTimeout(()=>output.disconnect(),180);
 };
}
