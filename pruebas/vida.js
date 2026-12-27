// Charlie reacciona solo, lee en voz alta, tarjetas, trucos, perfil, mensajes grabados y volante.   node vida.js [vivo|perfil|extras]
const {abre,corre}=require('./arnes');const P=process.argv[2];
corre(async()=>{
  const hoy=new Date(),R=await abre({guardado:{voz:{nombre:'Leo',voz:'robot'},perfil:P==='perfil'?{dia:hoy.getDate(),mes:hoy.getMonth()+1,color:'azul',dias:4,ultimo:'ayer',estrellas:2}:{dias:4,ultimo:'ayer',estrellas:2}}}),{pg,ok,hasta,hay,dijo}=R;
  const hace=ms=>pg.evaluate(ms=>{S.uso=Date.now()-ms;VIDA.pausa=0},ms),toca=t=>pg.click(`#jx button:has-text("${t}")`);
  await R.conecta();
  if(!P||P==='vivo'){
    ok('cuenta los días',await hasta(()=>dijo(/5 días/)));await pg.waitForTimeout(400);
    let o=R.ord.length,d=R.dicho.length;await hace(5000);ok('parpadea',await hasta(()=>hay(/ c 0000099099000009000909990$/,o),8000));
    await hace(10000);await pg.evaluate(()=>{VIDA.mira=0});ok('voltea y regresa',await hasta(()=>hay(/ p (30|40|60|70) 260/,o)&&hay(/ p 50 260/,o),8000));
    await pg.evaluate(()=>{VIDA.mira=0});R.dist=60;await hace(5000);ok('siente la mano',await hasta(()=>dijo(/Jugamos|Chócala|mano tan/,d),6000));R.dist=120;await pg.waitForTimeout(300);
    await hasta(()=>pg.evaluate(()=>!VIDA.ocupado));await hace(5000);R.sac=2;ok('se marea',await hasta(()=>dijo(/vueltas|mareo|terremoto/,d)));await hasta(()=>pg.evaluate(()=>!VIDA.ocupado));
    await hace(5000);R.btn='I';ok('cosquillas',await hasta(()=>dijo(/Cosquillas|Eso me gusta|Aquí estoy/,d)));await hasta(()=>pg.evaluate(()=>!VIDA.ocupado));
    await hace(5000);R.derecho=5;ok('avisa que se cayó',await hasta(()=>dijo(/me caí/,d)));await hasta(()=>pg.evaluate(()=>!VIDA.ocupado));await hace(5000);R.derecho=100;ok('agradece',await hasta(()=>dijo(/levantarme/,d)));await hasta(()=>pg.evaluate(()=>!VIDA.ocupado));
    o=R.ord.length;await hace(91000);ok('bosteza',await hasta(()=>hay(/ m 500 250 420/,o)));await hace(121000);ok('se duerme',await hasta(()=>hay(/ c 0000099099000000999000000$/,o)));
    o=R.ord.length;d=R.dicho.length;await pg.waitForTimeout(1500);ok('dormido no se mueve',!hay(/ [pwq] /,o),R.ord.slice(o).join('|'));R.dist=60;ok('despierta con la mano',await hasta(()=>dijo(/Buenos días/i,d)));R.dist=120;await hasta(()=>pg.evaluate(()=>!VIDA.ocupado));
    await R.tab('ajustes');o=R.ord.length;await pg.waitForTimeout(600);await pg.evaluate(()=>{S.uso=0;VIDA.pausa=0;VIDA.mira=0});await pg.waitForTimeout(1200);ok('quieto en Ajustes',!hay(/ [pcm] /,o));
    await R.tab('jugar');await pg.evaluate(()=>{V.vivo=false});await pg.waitForTimeout(400);o=R.ord.length;await pg.evaluate(()=>{S.uso=0;VIDA.pausa=0});await pg.waitForTimeout(1200);ok('se puede apagar',!hay(/ [pcm] /,o));await pg.evaluate(()=>{V.vivo=true});
    o=R.ord.length;d=R.dicho.length;await pg.waitForTimeout(300);await hace(5000);R.luz=8;R.color='rojo';ok('la palma saluda y no baila',await hasta(()=>dijo(/Jugamos|Chócala|mano tan/,d),6000)&&!hay(/ b /,o)&&!dijo(/Rojo/,d));R.color='nada';await hasta(()=>pg.evaluate(()=>!VIDA.ocupado));
    R.luz=45;await pg.waitForTimeout(300);await hace(5000);o=R.ord.length;d=R.dicho.length;R.color='rojo';ok('la mano pegada saluda y no baila',await hasta(()=>dijo(/Jugamos|Chócala|mano tan/,d),6000)&&!hay(/ b /,o));R.color='nada';await hasta(()=>pg.evaluate(()=>!VIDA.ocupado));
    await R.tab('juegos');await pg.click('[data-j=tarjetas]');await hasta(()=>dijo(/Enséñame un color/,d));o=R.ord.length;d=R.dicho.length;R.color='rojo';ok('tarjeta roja baila',await hasta(()=>hay(/ b /,o),6000)&&dijo(/¡Rojo!/,d));R.color='nada';ok('abre tarjetas',await pg.isVisible('#jx'));await R.foto('tarjetas');
  }
  if(!P||P==='vivo'){
    if(await pg.isVisible('#jfin'))await pg.click('#jfin');await R.tab('juegos');await pg.waitForTimeout(400);R.dist=2000;let d=R.dicho.length;R.tono=80;R.color='amarillo';await hace(5000);
    ok('verde claro explora',await hasta(()=>dijo(/¡Verde!/,d),6000)&&!dijo(/Amarillo/,d));await pg.click('#jfin');await pg.waitForTimeout(400);
    d=R.dicho.length;R.color='nada';await pg.waitForTimeout(300);R.tono=35;R.color='amarillo';await hace(5000);ok('amarillo sigue siendo amarillo',await hasta(()=>dijo(/¡Amarillo!/,d),6000));R.color='nada';await pg.click('#jfin');
  }
  if(!P||P==='perfil'){
    ok('canta en su cumpleaños',await hasta(()=>dijo(/Felicidades/),6000)&&hay(/ m 523 200 523 200 1047/));ok('luz de su color',hay(/ l 230 100 100/));
    await R.tab('juegos');ok('estrellas',/⭐ 2 · Falta 1/.test(await pg.textContent('#estrellas')),await pg.textContent('#estrellas'));await R.foto('perfil',true);
    let d=R.dicho.length;await pg.click('[data-j=chistes]');ok('dice cómo se llama el juego',await hasta(()=>dijo(/^Chistes\.$/,d)));ok('lee las opciones',await hasta(()=>dijo(/^Otro chiste$/,d)&&dijo(/^Ya$/,d),8000));
    d=R.dicho.length;await pg.click('#otravez');ok('repite',await hasta(()=>dijo(/^Ya$/,d)&&R.dicho.length>=d+3));await toca('Ya');ok('gana un truco',await hasta(()=>dijo(/truco nuevo: Súper fuerte/),6000));await hasta(()=>pg.isVisible('#menu'));
    await pg.evaluate(()=>{PERFIL.estrellas=20});await pg.click('[data-j=trucos]');await pg.waitForSelector('#jx .g button');await R.foto('trucos');
    for(const[t,re]of[['Remolino',/Fiuuu/],['Fantasma',/asusté/],['Súper fuerte',/muy fuerte/],['Cohete',/Despegamos/],['Robot loco',/ya estoy bien/i],['Canción',/muchos más/],['Gran maestro',/gran maestro/]]){d=R.dicho.length;await toca(t);ok('truco '+t,await hasta(()=>dijo(re,d),9000));await pg.waitForTimeout(150)}
    await pg.click('#jfin');await pg.evaluate(()=>{PERFIL.estrellas=0});await pg.click('[data-j=trucos]');await pg.waitForSelector('#jx .g button');ok('candados',await pg.locator('#jx .g button:disabled').count()===5);
  }
  if(!P||P==='extras'){
    await R.tab('jugar');R.dist=300;let z=R.ord.length;await pg.click('#lanza');ok('no lanza si hay alguien cerca',await hasta(()=>dijo(/muy cerca/))&&!hay(/ g B /,z));await hasta(()=>pg.evaluate(()=>!lanzando));
    R.dist=2000;for(let i=0;i<2;i++){z=R.ord.length;await pg.click('#lanza');ok('lanza bala '+(i+1),await hasta(()=>hay(i?/ g B -70 700/:/ g B 70 700/,z))&&hay(/ p 0 1000/,z));await hasta(()=>pg.evaluate(()=>!lanzando));await pg.waitForTimeout(200)}
    z=R.ord.length;await pg.click('#lanza');ok('pide balas',await hasta(()=>dijo(/Ponme dos/))&&!hay(/ g B /,z));await hasta(()=>pg.evaluate(()=>!lanzando));await R.foto('lanza');
    z=R.ord.length;await pg.click('#lanza');await pg.waitForTimeout(150);await pg.click('#alto');await pg.waitForTimeout(1500);ok('Detener cancela el lanzamiento',!hay(/ g B /,z));
    await R.tab('juegos');await pg.click('[data-j=blanco]');await pg.waitForSelector('#jx .ops');z=R.ord.length;await toca('Derecha');ok('apunta',await hasta(()=>hay(/ q 8 120/,z)));await toca('¡Lanza!');await toca('¡Sí, le dio!');ok('punto',await hasta(()=>dijo(/En el blanco/)));await toca('Terminar');ok('tiro al blanco termina',await hasta(()=>dijo(/1 punto/)));await hasta(()=>pg.isVisible('#menu'));
    await R.tab('juegos');await pg.click('[data-j=mensajes]');await pg.waitForSelector('[aria-label="Grabar Te quiero mucho"]');await pg.click('[aria-label="Grabar Te quiero mucho"]');ok('graba',await hasta(async()=>/Te escucho/.test(await pg.textContent('#dice'))));await pg.waitForTimeout(1200);await pg.click('[aria-label="Grabar Te quiero mucho"]');
    ok('guarda',await hasta(async()=>/Guardado/.test(await pg.textContent('#dice')))&&await hasta(()=>pg.isEnabled('#jx button:has-text("▶ Te quiero mucho")')),await pg.textContent('#dice'));await R.foto('mensajes');
    let o=R.ord.length;await toca('▶ Te quiero mucho');ok('mueve la boca con tu voz',await hasta(()=>R.ord.slice(o).filter(x=>/^0 c /.test(x)).length>=4),await pg.textContent('#dice'));await pg.click('#jfin');
    await pg.click('[data-j=mensajes]');await pg.waitForTimeout(500);ok('el mensaje se conserva',await hasta(()=>pg.isEnabled('#jx button:has-text("▶ Te quiero mucho")')));await pg.click('#jfin');
    await R.tab('jugar');await pg.click('#volante');const inc=(b,g)=>pg.evaluate(([b,g])=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:b,gamma:g})),[b,g]);await inc(40,0);
    const c=await pg.locator('#palanca').boundingBox();await pg.mouse.move(c.x+c.width/2,c.y+c.height/2);await pg.mouse.down();await inc(40,0);await pg.waitForTimeout(200);o=R.ord.length;await inc(15,0);ok('inclinar al frente avanza',await hasta(()=>hay(/ w 240 240 500/,o)));
    o=R.ord.length;await inc(40,25);ok('inclinar a la derecha gira',await hasta(()=>hay(/ w -168 168 500/,o)));await inc(65,0);o=R.ord.length;ok('inclinar atrás retrocede',await hasta(()=>hay(/ w -240 -240 500/,o)));
    await pg.mouse.up();await pg.waitForTimeout(250);o=R.ord.length;await inc(10,0);await pg.waitForTimeout(500);ok('al soltar se detiene',!hay(/ w /,o));await pg.click('#volante');await pg.click('#volante');ok('sin sensor avisa',await hasta(async()=>/no avisa/.test(await pg.textContent('#aviso'))));
  }
  await R.cierra();
});
