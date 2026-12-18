// Небольшой программный 3D-рендерер. Координаты в метрах: высота Y,
// глубина Z. Рисуем выпуклые секции доспехов от дальних к ближним.
type V3=[number,number,number];
const vAdd=(a:V3,b:V3):V3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const vSub=(a:V3,b:V3):V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const scaleV=(a:V3,k:number):V3=>[a[0]*k,a[1]*k,a[2]*k];
const dotV=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const crossV=(a:V3,b:V3):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normV=(v:V3)=>scaleV(v,1/(Math.hypot(...v)||1));
const clamp01=(n:number)=>Math.min(1,Math.max(0,n));
const curve=(n:number)=>{n=clamp01(n);return n*n*(3-2*n)};
const blend=(a:number,b:number,t:number)=>a+(b-a)*t;
type Surface={points:V3[],depth:number,color:string};
class Stage3D {
 ctx:CanvasRenderingContext2D;
 w=0;h=0;scale=0;tilt=.32;zoom=1;
 constructor(public canvas:HTMLCanvasElement){
   this.ctx=canvas.getContext('2d');
   this.resize();
 }
 resize(){
   const pixel=Math.min(1.65,devicePixelRatio);
   this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight;
   this.canvas.width=Math.round(this.w*pixel);this.canvas.height=Math.round(this.h*pixel);
   this.ctx.setTransform(pixel,0,0,pixel,0,0);
   this.scale=Math.min(this.h*.199,this.w/13.7);
 }
 project([x,y,z]:V3):V3{
   const d=z*.947+y*this.tilt,k=this.scale*this.zoom*20/(20-d);
   return [this.w/2+x*k,this.h*.721+(z*this.tilt-y*.947)*k,d];
 }
 shadow(x:number,z:number,r:number){
   const ctx=this.ctx,[u,v]=this.project([x,0,z]);
   ctx.save();ctx.translate(u,v);ctx.scale(r*this.scale,.29*r*this.scale);
   const g=ctx.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'#0a0909db');g.addColorStop(1,'#0a080700');
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
}
class Knight {
 faces:Surface[]=[];
 constructor(public stage:Stage3D,public x:number,public z:number,public direction:number,public turn:number,public fall:number,public flash:number){}
 // Отражение позы по оси движения сохраняет читаемость оружия обеих армий.
 world([u,y,v]:V3):V3{
   const a=this.turn,c=Math.cos(a),s=Math.sin(a);
   const b=this.fall*1.48;
   const h=u*Math.cos(b)-y*Math.sin(b);
   return [this.x+this.direction*(c*h-s*v),.03+Math.max(0,y*Math.cos(b)+u*Math.sin(b)),this.z+s*h+c*v];
 }
 face(local:V3[],color:number,lit=true){
   const points=local.map(p=>this.world(p));
   const n=normV(crossV(vSub(points[1],points[0]),vSub(points[2],points[0])));
   // Двусторонние пластины. Нормаль ориентируем к камере.
   const dir=dotV(n,[-points[0][0]/20,.32,1])<0?-1:1;
   const key=dir*dotV(n,[-.48,.78,.39]);
   const rim=Math.max(0,dir*dotV(n,[.34,.88,-.3]));
   const shade=lit ? 0.46+.56*Math.max(0,key)+.46*rim:1;
   const spec=lit?Math.pow(Math.max(0,key),18)*48+rim**6*60+this.flash*80:0;
   const rgb=[16,8,0].map((shift,i)=>Math.min(255,Math.round(((color>>shift)&255)*shade+spec*[1,.82,.6][i]))).join(',');
   const ps=points.map(p=>this.stage.project(p));
   this.faces.push({points:ps,color:'rgb('+rgb+')',depth:ps.reduce((s,p)=>s+p[2],0)/ps.length});
 }
 // Усечённый конус между двумя суставами, с овальным сечением.
 limb(a:V3,b:V3,r:number,t:number,col:number,ratio=1,n=7){
   const axis=normV(vSub(b,a));
   const u=normV(crossV(axis,Math.abs(axis[2])<.9?[0,0,1]:[1,0,0]));
   const v=crossV(axis,u);
   const ring=(p:V3,q:number)=>Array.from({length:n},(_,i)=>{
     const f=(i+.5)*Math.PI*2/n;
     return vAdd(p,vAdd(scaleV(u,q*Math.cos(f)),scaleV(v,q*ratio*Math.sin(f))));
   });
   const lo=ring(a,r),hi=ring(b,t);
   for(let i=0;i<n;i++){const j=(i+1)%n;this.face([lo[i],lo[j],hi[j],hi[i]],col)}
   this.face(lo,col);this.face(hi,col);
 }
 draw(){
   const ctx=this.stage.ctx;
   ctx.lineWidth=.48;ctx.lineJoin='round';
   for(const f of this.faces.sort((a,b)=>a.depth-b.depth)){
     ctx.beginPath();
     for(const [x,y] of f.points)ctx.lineTo(x,y);
     ctx.closePath();ctx.fillStyle=ctx.strokeStyle=f.color;ctx.fill();ctx.stroke();
   }
 }
 build(side:number,time:number,run:number,stride:number,swing:number,hit:number,guard:number,heavy:number){
   const steel=side?0xcb5041:0x4496bf,trim=0xe6b762,iron=0xa7b7bf,dark=0x323445,leather=0x513b36;
   const cloth=side?0x912732:0x1b546e;
   const body=Math.sin(time*3)*.016+Math.abs(Math.sin(stride))*.066*run-.075*swing;
   const lean=run*.15+.23*swing-hit*.22;
   const hip:V3=[0,.91+body,0],neck:V3=[lean,1.52+body,0];
   const chest=vAdd(hip,scaleV(vSub(neck,hip),.78));
   // Два звена ноги. Стопа описывает дугу только на фазе переноса.
   for(const sign of [-1,1]){
     const joint=vAdd(hip,[0,0,.135*sign]);
     const phase=stride+(sign>0?0:Math.PI);
     const foot:V3=[sign*(.22+.12*swing)*(1-run)+Math.cos(phase)*.46*run,.11+Math.max(0,Math.sin(phase))*.28*run,sign*.205];
     const delta=vSub(foot,joint);
     const knee=vAdd(vAdd(joint,scaleV(delta,.52)),scaleV(normV(crossV([0,0,1],delta)),Math.sqrt(Math.max(.004,.46**2-dotV(delta,delta)/4))));
     this.limb(joint,knee,.142,.105,dark);
     this.limb(foot,knee,.087,.13,steel);
     this.limb(vAdd(knee,[0,-.045,0]),vAdd(knee,[0,.06,0]),.135,.121,iron);
     this.limb(vAdd(foot,[-.065,-.028,0]),vAdd(foot,[.18,-.045,0]),.1,.073,leather,1.16);
   }
   this.limb(vAdd(hip,[0,-.11,0]),vAdd(hip,[0,.15,0]),.24,.17,cloth,1.38);
   this.limb(hip,chest,.19,.24,steel,1.35,9);
   this.limb(chest,neck,.24,.135,iron,1.36);
   this.limb(vAdd(hip,[0,.038,0]),vAdd(hip,[0,.106,0]),.215,.218,leather,1.36);
   this.limb(vAdd(chest,[0,-.05,0]),chest,.249,.256,trim,1.35);
   // Плащ из нескольких продольных складок.
   for(let j=0;j<5;j++){
     const top=(i:number):V3=>[lean-.13,neck[1]-.02,(i-2.5)*.11];
     const hem=(i:number):V3=>[-.45-run*.41+Math.sin(i*3+time*5)*.06,.55+run*.26+body+Math.cos(i*2)*.05,(i-2.5)*.16];
     this.face([top(j),hem(j),hem(j+1),top(j+1)],j%2?cloth:steel);
   }
   const head=(h:number):V3=>[lean+.028,neck[1]+h,0];
   this.limb(head(.01),head(.26),.146,.193,steel,1,10);
   this.limb(head(.255),head(.37),.19,.088,steel,1,10);
   this.limb(head(.16),head(.225),.194,.197,dark,1,10);
   this.limb(head(.225),head(.25),.202,.20,trim,1,10);
   this.limb(vAdd(head(.066),[.158,0,0]),vAdd(head(.25),[.19,0,0]),.025,.036,trim);
   this.limb(head(.345),vAdd(head(.49),[-.08,0,0]),.065,.047,trim);
   this.limb(vAdd(head(.48),[-.08,0,0]),vAdd(head(.42),[-.34,0,0]),.075,.008,cloth);
   for(const sign of [-1,1]){
     const sword=sign===1, raise=sword?swing:guard;
     const shoulder=vAdd(chest,[0,.06,sign*.32]);
     const elbow=vAdd(shoulder,[-.11+.42*raise,-.294+.30*raise,sign*.05]);
     const hand=vAdd(elbow,[.34,.06+.09*raise,-sign*.05]);
     this.limb(shoulder,elbow,.116,.085,dark);
     this.limb(elbow,hand,.105,.07,iron);
     this.limb(vAdd(shoulder,[0,-.096,0]),vAdd(shoulder,[0,.10,0]),.17+heavy,.111,steel);
     this.limb(vAdd(shoulder,[0,-.108,0]),vAdd(shoulder,[0,-.07,0]),.176+heavy,.17+heavy,trim);
     this.limb(vAdd(hand,[-.07,0,0]),vAdd(hand,[.07,0,0]),.09,.076,leather);
     if(!sword){
       const shield=vAdd(hand,[.1,0,-.06]);
       this.limb(shield,vAdd(shield,[.08,0,0]),.315,.33,trim,1,10);
       this.limb(vAdd(shield,[.08,0,0]),vAdd(shield,[.155,0,0]),.296,.21,steel,1,10);
       this.limb(vAdd(shield,[.15,0,0]),vAdd(shield,[.225,0,0]),.094,.045,trim);
     }else{
       const angle=1.15-swing*1.41+.15*Math.sin(time*3)+.14*run;
       const blade=(r:number):V3=>vAdd(hand,[Math.cos(angle)*r,Math.sin(angle)*r,0]);
       const cross:V3=[-Math.sin(angle)*.152,Math.cos(angle)*.152,0];
       this.limb(blade(-.19),blade(.14),.034,.036,trim);
       this.limb(vSub(blade(.13),cross),vAdd(blade(.13),cross),.035,.035,trim);
       this.limb(blade(.135),blade(.94),.073,.046,0xd9e7f2,.45,4);
       this.limb(blade(.94),blade(1.1),.046,.003,0xffffff,.45,4);
       this.face([blade(.15),vAdd(blade(.94),scaleV(cross,.24)),blade(1.1)],0xe4f6ff,false);
     }
   }
 }
}
function battlefield(us:Beast[],them:Beast[]){
 const done=db.phase==='end',result=clash(us,them);
 const scout=db.phase==='scout'||db.phase==='pause';
 const title=done?(result.win?'Перевал удержан':'Оборона прорвана'):db.phase==='pause'?'Судьба моста':db.phase==='reform'?'Враг меняет строй':'Бой на перевале';
 return `<div class="theatre"><div class="battleTop"><div><label>Твой отряд · вес ${mass(us)}/10</label>
 <strong id="sum0">${done?fmt(result.ours):scout?strength(us):0}</strong></div>
 <div><label>Янтарный перевал · ${done?'Итог':scout?'Разведка':'Сила с учётом стихий'}</label><h1>${title}</h1></div>
 <div><label>Враг · вес ${mass(them)}/${db.limit}</label><strong id="sum1">${done?fmt(result.theirs):scout?strength(them):0}</strong></div></div>
 <div class="arena battlefield ${db.phase}"><canvas id="ground" aria-label="Сражение двух отрядов на перевале"></canvas>
 ${[us,them].map((group,side)=>group.map((p,j)=>`<div class="callSign side${side}" id="actor${side}-${j}">
 ${portrait(p)}<div><b>${nameOf(p)}</b><small>${gene(p.gene,true)} ${p.power}${done?' → '+fmt(p.power*(100+bonus(p,side?us:them))):' силы'}</small></div></div>`).join('')).join('')}
 </div></div>`;
}
function playScene(entranceMs=0){
 const canvas=$('ground') as HTMLCanvasElement;
 const stage=new Stage3D(canvas),ctx=stage.ctx;
 const groups=[team(),bellman(enemy,db.limit).team];
 const scouting=db.phase==='scout',breaking=db.phase==='reform',done=db.phase==='end',waiting=db.phase==='pause';
 const frozen=done||waiting||quiet(),won=clash(groups[0],groups[1]).win;
 const fighters=groups.flatMap((group,side)=>group.map((p,j)=>({
    side,p,j,s:side?-1:1,tag:$('actor'+side+'-'+j),
    z:(j-(group.length-1)/2)*1.75,
    order:2*j+side
 })));
 const blows=fighters.slice().sort((a,b)=>a.order-b.order);
 const first=breaking?2.45:1.88;
 const interval=scouting ? 0.66:.96;
 const last=first+(blows.length-1)*interval;
 const duration=last+(scouting?1.18:1.76);
 const events=blows.map((a,i)=>({
    a,b:fighters.filter(b=>b.side!==a.side)[a.j%groups[1-a.side].length],
    at:first+i*interval,
    points:a.p.power*(100+bonus(a.p,groups[1-a.side]))
 }));
 const caption=$('caption'),clock=$('clock');
 let elapsed=0,previous=performance.now(),next=0;
 const sums=[0,0];
 stopped=false;
 function glow(x:number,y:number,r:number,color:string){
   const g=ctx.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'#fffae8');g.addColorStop(.21,color);g.addColorStop(1,color+'00');
   ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function burst(x:number,y:number,t:number,c:string,s:number){
   ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp01(1-t*2);
   glow(x,y,stage.scale*(.78+t),c);
   ctx.translate(x,y);
   ctx.strokeStyle=c;ctx.shadowColor=c;ctx.shadowBlur=10;
   ctx.lineWidth=stage.scale*.064;
   ctx.beginPath();ctx.moveTo(-s*stage.scale,-stage.scale*.92);
   ctx.quadraticCurveTo(-s*stage.scale*.3,0,s*stage.scale*.48,stage.scale*.24);ctx.stroke();
   for(let i=0;i<32;i++){
     const a=i*2.39,r=stage.scale*t*(1.4+(i%7)*.51);
     ctx.globalAlpha=clamp01(1-t*1.72);
     ctx.lineWidth=1+i%3;ctx.strokeStyle=i%3?c:'#fff8ca';
     ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r+145*t*t);
     ctx.lineTo(Math.cos(a)*(r+9),Math.sin(a)*(r+9)+145*t*t);ctx.stroke();
   }
   ctx.restore();
 }
 function draw(t:number){
   if(stage.w!==canvas.clientWidth||stage.h!==canvas.clientHeight)stage.resize();
   ctx.clearRect(0,0,stage.w,stage.h);
   const moving=!frozen;
   const enter=curve((t-(breaking ? 0.48:0))/1.27);
   const leave=curve((t-last-.21)/.85);
   const now=moving?t:0;
   stage.zoom=moving?1+.065*enter+.014*Math.sin(t*1.3):1;
   const poses=fighters.map(f=>{
     const {s,j,p,tag,side}=f;
     const own=events.find(e=>e.a===f);
     const since=t-own.at;
     const wind=curve((since+.62)/.28)*(1-curve((since+.34)/.20));
     const swing=curve((since+.37)/.34)*(1-curve((since-.04)/.41));
     const threat=events.filter(e=>e.b===f);
     const hit=Math.max(0,...threat.map(e=>curve((t-e.at+.04)/.10)*(1-curve((t-e.at-.08)/.37))));
     const guard=Math.max(0,...threat.map(e=>curve((t-e.at+.52)/.38)*(1-curve((t-e.at-.05)/.31))));
     const win=side===0?won:!won;
     const fall=done?(win?0:1):!moving||scouting||win?0:leave;
     const advance=curve((since+.62)/.56)*(1-curve((since-.08)/.53));
     const d=moving?blend(5.5,1.42,enter)-advance*.49+hit*.34+wind*.18+leave*(scouting?1.7:win?0:.32):waiting?3.5:done?2.6:2.1;
     const lane=groups[side].length===3?(j-1)*1.46:f.z;
     const z=lane+(moving?advance*(own.b.z-lane)*.84:0);
     // В точке контакта острие доходит до щита цели независимо от ряда.
     const home=d-z*.78*(1-enter*.46)+Math.max(0,groups[side].length-2)*.29;
     const targetD=1.42-own.b.z*.42+Math.max(0,groups[1-side].length-2)*.29;
     const x=-s*blend(home,1.66-targetD,moving?advance:0);
     const run=moving?Math.sin(Math.PI*enter):0;
     const knight=new Knight(stage,x,z,s,.25+.08*Math.sin(now*1.8+j)-.24*swing,fall,hit);
     knight.build(side,now+j*2,run,now*13+j,swing-.61*wind,hit,guard,p.kind===1 ? 0.04:0);
     const pos=stage.project([x,2.25-fall*1.48,z]);
     const anchor=stage.project([x,1.2,z]);
     return {f,x,z,knight,tag,pos,anchor,fall};
   });
   for(const a of poses){
     stage.shadow(a.x,a.z,.94);
     const [x,y]=stage.project([a.x,0,a.z]);
     ctx.beginPath();ctx.ellipse(x,y,stage.scale*.58,stage.scale*.16,0,0,Math.PI*2);
     ctx.strokeStyle=a.f.side?'#ff8462ba':'#83d9ffcc';ctx.lineWidth=2;ctx.stroke();
   }
   const boxes:{x:number,y:number}[]=[];
   for(const a of poses.sort((a,b)=>a.z-b.z)){
     a.knight.draw();
     const {f}=a;
     const spread=(f.j-(groups[f.side].length-1)/2)*54;
     let x=Math.max(62,Math.min(stage.w-62,a.pos[0]+spread*f.s));
     let y=Math.max(61,a.pos[1]-4);
     // Если соседние подписи сблизились, отодвигаем заднюю в сторону края.
     for(const b of boxes)if(Math.abs(x-b.x)<124&&Math.abs(y-b.y)<46)y=b.y+47;
     boxes.push({x,y});
     a.tag.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
     a.tag.style.opacity=a.fall>.8?'.73':'1';
   }
   if(!moving)return;
   for(const e of events){
     const dt=t-e.at;
     if(dt<0||dt>1)continue;
     const a=poses.find(v=>v.f===e.a),b=poses.find(v=>v.f===e.b);
     if(dt<.61)burst(b.anchor[0]-e.a.s*stage.scale*.16,b.anchor[1],dt,colors[e.a.p.gene],e.a.s);
     ctx.save();ctx.globalAlpha=Math.min(1,(1-dt)*2);ctx.textAlign='center';ctx.lineWidth=4;
     ctx.font='bold 23px Segoe UI';ctx.strokeStyle='#161514';
     const label=scouting?elements[e.a.p.gene]:'+'+fmt(e.points);
     const x=a.anchor[0]-e.a.s*stage.scale*.8,y=a.anchor[1]-dt*stage.scale*.85;
     ctx.strokeText(label,x,y);ctx.fillStyle=colors[e.a.p.gene];ctx.fillText(label,x,y);ctx.restore();
   }
   if(breaking&&t<.62)burst(stage.w*.5,stage.h*.74,t,'#ffa340',1);
 }
 function frame(ms:number){
   if(!canvas.isConnected)return;
   const delta=Math.max(0,Math.min(110,ms-previous));previous=ms;
   if(!waiting&&!done&&!stopped&&!modal.open&&!document.hidden){
     if(entranceMs>0){
       entranceMs-=delta;
       sceneFrame=requestAnimationFrame(frame);
       return;
     }
     elapsed+=delta*.001*rate;
     clock.style.width=clamp01(elapsed/duration)*100+'%';
     if(breaking&&!next)caption.textContent='Диверсия · новый лимит врага 9';
     while(next<events.length&&elapsed>=events[next].at){
       const e=events[next++],side=e.a.side;
       sums[side]+=e.points;
       if(!scouting)$('sum'+side).textContent=fmt(sums[side]);
       caption.textContent=(side?'Враг':'Союзник')+' · '+nameOf(e.a.p)+' атакует · '+(scouting?elements[e.a.p.gene]:'+'+fmt(e.points)+' к силе отряда');
     }
     if(elapsed>=duration)return advance();
     if(!quiet())draw(elapsed);
   }else if(canvas.clientWidth!==stage.w||canvas.clientHeight!==stage.h)draw(elapsed);
   sceneFrame=requestAnimationFrame(frame);
 }
 draw(0);sceneFrame=requestAnimationFrame(frame);
}
