// Prueba con el Charlie de verdad, en el piso: REAL=1 PYTHON=... node real.js show | juegos | freno
const {abre,corre}=require('./arnes');
corre(async()=>{
  const R=await abre({guardado:{voz:{nombre:'Leo',voz:'robot'}}}),{pg,ok,hasta,dijo}=R;let t=Date.now();const seg=()=>((Date.now()-t)/1000).toFixed(1)+' s';
  if(!await R.conecta())return R.cierra();console.log('conectar',seg());await R.tab('juegos');
  const pide=(o,ms=15000)=>pg.evaluate(([o,ms])=>{const a=Date.now();return pide(o,ms).then(()=>Date.now()-a,e=>e.message)},[o,ms]);
  if(process.argv[2]==='show'){await pg.click('[data-j=show]');t=Date.now();ok('gran show',await hasta(()=>dijo(/aplauso/),75000),seg())}
  if(process.argv[2]==='juegos'){
    // notas encima de melodías y bailes: todas deben contestar
    const r=await pg.evaluate(async()=>{const q=(o,m=9000)=>pide(o,m).then(()=>'si',e=>e.message),a=q('m 523 300 0 200 659 300 784 300');await espera(400);const b=await q('n 880 200'),c=q('b cucaracha',20000);await espera(1200);const d=await q('n 880 200');await q('s');const e=q('t HOLA');await espera(300);return[await a,b,d,await c,await q('c '+CARAS.Feliz),await e]});
    ok('todas las órdenes contestan',r.every(x=>x==='si'),r.join());
    await pg.click('[data-j=formas]');t=Date.now();const r0=await pg.evaluate(()=>S.rumbo);await pg.waitForSelector('#jx .ops');await pg.click('#jx button:has-text("Cuadrado")');
    ok('cuadrado',await hasta(()=>dijo(/Quedó bien/),40000),seg()+' giró '+Math.abs(await pg.evaluate(()=>S.rumbo)-r0)+'°');await hasta(()=>pg.isVisible('#menu'),6000);
    await pg.click('[data-j=dado]');ok('dado',await hasta(()=>dijo(/Sacúdeme/)));await pg.waitForSelector('#jx .grande');await pg.waitForTimeout(3500);ok('no se tira solo',!dijo(/Salió/));await pg.click('#jx .grande');ok('dado tira',await hasta(()=>dijo(/Salió/),6000));await pg.click('#jfin');await pg.waitForTimeout(3000);
  }
  if(process.argv[2]==='baile'){
    await pg.click('[data-j=estatuas]');ok('estatua',await hasta(()=>dijo(/^¡Estatua!/),25000));await pg.waitForTimeout(700);const a=await pg.evaluate(()=>JSON.stringify(S.motores));await pg.waitForTimeout(1200);const b=await pg.evaluate(()=>JSON.stringify(S.motores));const x=JSON.parse(a),y=JSON.parse(b);ok('queda inmóvil',Object.keys(x).every(k=>Math.abs(x[k]-y[k])<6),a+' '+b);await pg.click('#jfin');await pg.waitForTimeout(2500);
    t=Date.now();await pg.click('[data-j=hola]');ok('conóceme',await hasta(()=>pg.isVisible('#jx .ops'),60000),seg());await pg.click('#jx .ops button');ok('conóceme termina',await hasta(()=>dijo(/Elige un juego/),15000));
  }
  if(process.argv[2]==='explora'){
    await pg.evaluate(()=>{const f=mapaNuevo;mapaNuevo=()=>window.__m=f()});await pg.click('[data-j=explora]');await pg.click('#jx button:has-text("¡Explora!")',{timeout:20000});
    const fin=await hasta(()=>dijo(/Terminé|No encuentro/),(+process.env.SEG||65)*1000);await R.foto('mapa-real');
    console.log('terminó solo',fin,JSON.stringify(await pg.evaluate(()=>({x:__m.x|0,y:__m.y|0,h:Math.round(__m.h*57.3),ruta:(__m.ruta.length*.06).toFixed(1),caja:__m.caja()}))),'\n'+R.dicho.join(' / '));
    if(await pg.isVisible('#jfin'))await pg.click('#jfin');await pg.waitForTimeout(2500);
    require('fs').writeFileSync(require('path').join(process.env.FOTOS||__dirname,'lecturas.txt'),R.robot.join('\n'));ok('exploró',R.hay(/ w 240/));
  }
  if(process.argv[2]==='colores'){
    // Medición guiada: en su cara sale un número y la persona le pega el color que toca.
    await pg.evaluate(()=>{V.vivo=false});await pide('p 50 700');await pide('l 0 0 100');
    const orden=(process.env.ORDEN||'azul,amarillo,blanco,rojo,verde,palma,nada').split(','),todo=[];
    for(const[i,c]of orden.entries()){
      await pide('m 784 150 0 80 1047 250');const f=Date.now()+8500;const n=(R.robot||[]).length;
      while(Date.now()<f)await pide('t '+(i+1));
      const l=(R.robot||[]).slice(n).filter(x=>x.startsWith('T ')).map(x=>x.split(' ')).slice(8).map(x=>[x[2],+x[3],+x[4],+x[5],+x[1]]);todo.push([c,l]);
      console.log(i+1,c,l.map(x=>x.slice(1,4).join('/')+(x[0]==='nada'?'':'='+x[0])).join('  '));
    }
    await pide('m 1047 150 784 150 523 300');require('fs').writeFileSync(require('path').join(process.env.FOTOS||__dirname,'colores.json'),JSON.stringify(todo));
  }
  if(process.argv[2]==='vida'){
    // Nadie toca la app: Charlie descansa mientras una persona le acerca la mano y objetos de colores.
    const f=Date.now()+(+process.env.SEG||75)*1000;let u='';const n0=R.ord.length;
    while(Date.now()<f){const x=await pg.evaluate(()=>`${S.color} ${S.dist>300?'lejos':Math.round(S.dist/15)*15} ${VIDA.dormido?'dormido':''}${corriendo?' jugando':''}`);if(x!==u){console.log(((Date.now()-t)/1000).toFixed(1),x);u=x}await pg.waitForTimeout(100)}
    const cuenta={};for(const l of R.robot)if(l.startsWith('T ')){const c=l.split(' '),k=c.slice(2,3)+' h'+Math.round(c[3]/20)*20+' s'+Math.round(c[4]/20)*20+' v'+Math.round(c[5]/20)*20;cuenta[k]=(cuenta[k]||0)+1}
    console.log('colores vistos',JSON.stringify(cuenta));console.log('dijo',R.dicho.join(' / '));console.log('solo',R.ord.slice(n0).filter(o=>/ [pm] /.test(o)).length,'movimientos y sonidos');
  }
  if(process.argv[2]==='lanza'){
    await R.tab('jugar');
    for(let i=0;i<2;i++){const n=R.robot.length;await pg.click('#lanza');await pg.waitForTimeout(300);await hasta(()=>pg.evaluate(()=>!lanzando),20000);await pg.waitForTimeout(1500);
      console.log('bala',i+1,'| quedan',await pg.evaluate(()=>balas),'| motor B',[...new Set(R.robot.slice(n).filter(l=>l.startsWith('T ')).map(l=>l.match(/B(-?\d+)/)[1]))].join(' '),'|',R.dicho.slice(-1)[0])}
  }
  if(process.argv[2]==='sigue'){
    await pg.click('[data-j=sigue]');await hasta(()=>dijo(/sigo/),15000);const l=[];
    for(let i=0;i<14;i++){await pg.waitForTimeout(500);l.push(await pg.evaluate(()=>S.dist+':'+S.motores.A))}
    console.log('distancia:pierna',l.join(' '));const d=await pg.evaluate(()=>S.dist);ok('sigue se detiene a distancia segura',d>140,d);await pg.click('#jfin');await pg.waitForTimeout(2500);
  }
  if(['juegos','freno'].includes(process.argv[2])){
    await pide('p 100 900');await pg.waitForTimeout(400);const d=await pg.evaluate(()=>S.dist);console.log('ve al frente',d);
    if(d<1900){await pide('e '+(d+100));const m=await pg.evaluate(()=>S.motores.A);await pide('w 150 150 300');await pg.waitForTimeout(300);const n=await pg.evaluate(()=>S.motores.A);ok('freno',Math.abs(n-m)<8,`${m} -> ${n}`);await pide('e 0')}
    await pide('p 50 900');
  }
  const x=R.robot,T=x.filter(l=>l.startsWith('T '));
  console.log('postura minima',Math.min(...T.map(l=>+l.split(' ')[6])),'| ultima',T[T.length-1]);
  console.log('avisos del robot',x.filter(l=>!/^(T|f) /.test(l)).join(' / '),'| sacudidas',T.reduce((a,l)=>a+ +l.split(' ')[9],0));
  ok('sin errores del robot',!x.some(l=>/^(error|ladeado)|Error/.test(l)));
  await R.cierra();
});
