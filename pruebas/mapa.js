// Charlie explora una habitación simulada, con ruedas que patinan y medidas con error.   node mapa.js [semilla]
const {abre,corre}=require('./arnes');
let s=+process.argv[2]||1;const al=()=>(s=(s*16807)%2147483647)/2147483647-.5;
// Paredes: cuarto de 3 x 2.4 m, con una caja adentro
const P=[[-1000,-800,2000,-800],[2000,-800,2000,1600],[2000,1600,-1000,1600],[-1000,1600,-1000,-800],[900,300,1400,300],[1400,300,1400,800],[1400,800,900,800],[900,800,900,300]];
const rayo=(x,y,dx,dy)=>{let m=9e9;for(const[a,b,c,d]of P){const ex=c-a,ey=d-b,q=dx*ey-dy*ex;if(Math.abs(q)<1e-9)continue;const t=((a-x)*ey-(b-y)*ex)/q,u=((a-x)*dy-(b-y)*dx)/q;if(t>0&&u>=0&&u<=1)m=Math.min(m,t)}return m};
const cerca=(x,y)=>Math.min(...P.map(([a,b,c,d])=>{const L=(c-a)**2+(d-b)**2,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/L));return Math.hypot(x-a-t*(c-a),y-b-t*(d-b))}));
const PRESO=process.argv[3]==='preso';     // atorado desde el principio: debe pedir ayuda pronto
const COSA=[250,650];                       // algo bajito que sus ojos no ven: ahí se atora
const F={x:0,y:0,h:0,a:0,c:0,v:0,fin:0,cb:null,q:null,t:Date.now(),min:9e9,choque:0,traba:0,veces:0,vi:0,
  mueve(){const n=Date.now();while(F.t<n){const dt=Math.min(5,n-F.t)/1000;F.t+=dt*1000;
    if(PRESO&&F.suelto!==true){if(F.q){F.a-=F.q.s*F.q.v*dt;F.c-=F.q.s*F.q.v*dt}else if(F.v){if(F.t>=F.fin){F.v=0;F.cb&&F.cb();F.cb=null}else{F.a+=F.v*dt;F.c-=F.vi*dt}}}
    else if(F.q&&F.traba>0){F.a-=F.q.s*F.q.v*dt;F.c-=F.q.s*F.q.v*dt}
    else if(F.q){const w=F.q.v*.52*dt,r=Math.min(w,F.q.g);F.h+=F.q.s*r*Math.PI/180;F.a-=F.q.s*r*2;F.c-=F.q.s*r*2;F.q.g-=r;if(F.q.g<=0){const c=F.q.cb;F.q=null;c()}}
    else if(F.v){if(F.t>=F.fin){F.v=0;F.cb&&F.cb();F.cb=null}else{const d=F.v*dt,mm=d*.355*(.96+al()*.06),x=F.x+mm*Math.sin(F.h),y=F.y+mm*Math.cos(F.h);F.a+=d;F.c-=(F.vi||F.v)*dt;F.h+=((F.vi||F.v)-F.v)*dt/2*.52*Math.PI/180;F.h+=mm*.002;const cosa=Math.hypot(x-COSA[0],y-COSA[1]);if(F.traba>0&&mm<0)F.traba+=mm;if(mm>0&&cosa<150&&(F.traba>0||cosa<Math.hypot(F.x-COSA[0],F.y-COSA[1]))){if(!(F.traba>0)){F.traba=60;F.veces++}}else if(cerca(x,y)<70)F.choque++;else{F.x=x;F.y=y}F.min=Math.min(F.min,cerca(F.x,F.y))}}}},
  orden(o,d,cb){F.mueve();if(o==='w'){F.cb&&F.cb();F.v=+d[0];F.vi=+d[1];F.fin=Date.now()+ +d[2];F.cb=cb;if(!F.v){F.cb=null;cb()}return true}
    if(o==='q'){F.v=0;F.q={g:Math.abs(d[0]),s:Math.sign(d[0]),v:+d[1],cb};return true}if(o==='s'){F.v=0;F.q=null}return false},
  lee(){F.mueve();const sn=Math.sin(F.h),cs=Math.cos(F.h),x=F.x+60*sn-90*cs,y=F.y+60*cs+90*sn;let m=9e9;for(const g of[-.15,-.07,0,.07,.15])m=Math.min(m,rayo(x,y,Math.sin(F.h+g),Math.cos(F.h+g)));
    return{dist:Math.round(m>1900||Math.random()<.03?2000:m+al()*20),mot:`A${Math.round(F.a)},B0,C${Math.round(F.c)},D500`,rumbo:Math.round(-F.h*180/Math.PI*1.003)}}};
setInterval(F.mueve,20);
corre(async()=>{
  const R=await abre({fisica:F,guardado:{voz:{nombre:'Leo',voz:'robot'}}}),{pg,ok,hasta,dijo}=R;await R.conecta();
  await pg.evaluate(()=>{const f=mapaNuevo;window.__m=null;mapaNuevo=()=>window.__m=f()});
  await R.tab('juegos');await pg.click('[data-j=explora]');await pg.click('#jx button:has-text("¡Explora!")');
  if(PRESO){const a=Date.now();ok('pide ayuda pronto',await hasta(()=>dijo(/me atoré/),50000),((Date.now()-a)/1000).toFixed(0)+' s');F.suelto=true;const y=await pg.evaluate(()=>Math.hypot(__m.x,__m.y));ok('no inventa camino',y<250,y);
    await pg.click('#jx button:has-text("Ya te moví")');const n=R.ord.length;ok('sigue explorando',await hasta(()=>Math.hypot(F.x,F.y)>300,30000));return R.cierra()}
  let ayudas=0,B={x:0,y:0,h:0};const real=(x,y)=>[B.x+x*Math.cos(B.h)+y*Math.sin(B.h),B.y-x*Math.sin(B.h)+y*Math.cos(B.h)];const T=+process.env.SEG||60,fin=await hasta(async()=>{
    // Si pide ayuda, alguien lo mueve y le avisa.
    const b=pg.locator('#jx button:has-text("Ya te moví")');if(await b.count()){F.traba=0;F.x-=200*Math.sin(F.h);F.y-=200*Math.cos(F.h);ayudas++;B={x:F.x,y:F.y,h:F.h};await b.click().catch(()=>{});await pg.waitForTimeout(500)}
    return dijo(/Terminé|No encuentro/)},T*1000);
  const r=await pg.evaluate(()=>({p:[...__m.g].flatMap((v,k)=>v>.8?[[(k%121-60)*100,((k/121|0)-60)*100]]:[]),l:[...__m.g].filter(v=>v<-.3).length,x:__m.x,y:__m.y,ruta:__m.ruta.length}));
  const e=r.p.map(([x,y])=>cerca(...real(x,y))),bien=e.filter(d=>d<=160).length/e.length;
  console.log('terminó solo',fin,'| paredes',e.length,'| a menos de 16 cm de una pared real',(100*bien).toFixed(0)+'%','| libre',r.l,'de ~690 celdas | error de posición',Math.hypot(real(r.x,r.y)[0]-F.x,real(r.x,r.y)[1]-F.y).toFixed(0),'mm | recorrido',(r.ruta*.06).toFixed(1),'m | lo más cerca de una pared',F.min.toFixed(0),'mm | choques',F.choque,'| atorones',F.veces,'| ayudas',ayudas);
  ok('paredes bien puestas',e.length>(ayudas?15:40)&&(bien>.7||F.veces>0));if(bien<=.7)console.log('AVISO: el mapa salió corrido tras un atorón; sin nada enfrente no puede saber que patina');ok("no se queda empujando",F.choque<150,F.choque);ok('conoce el cuarto',r.l>(ayudas?80:250));
  await R.foto('mapa'+(process.argv[2]||''));const o=R.ord.length;await pg.click('#jfin');await pg.waitForTimeout(1500);
  ok('al terminar se detiene y apaga el freno',R.hay(/ s$/,o)&&R.hay(/ e 0/,o)&&!R.hay(/ [wq] /,o+1),R.ord.slice(o).filter(x=>x!=='P').join(' | '));
  await R.cierra();
});
