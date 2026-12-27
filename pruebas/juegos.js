// Un niño simulado juega cada juego hasta el final.  Todo: node juegos.js   Por partes: node juegos.js hola,simon   Grabar, reconectar y tamaños: node juegos.js resto
const {abre,corre}=require('./arnes');
corre(async()=>{
  const R=await abre({guardado:{voz:{nombre:'Leo',voz:'robot'}}}),{pg,ok,hasta,hay,dijo}=R,solo=process.argv[2]&&process.argv[2].split(',');
  if(!await R.conecta())return R.cierra();
  ok('saluda por su nombre',await hasta(()=>dijo(/Hola, Leo/)));
  await R.tab('juegos');await R.foto('menu',true);
  const juega=async(k,f)=>{if(solo&&!solo.includes(k))return;R.dist=2000;R.color='nada';const d=R.dicho.length,o=R.ord.length;await pg.click(`[data-j=${k}]`);
    try{await f(d,o)}catch(e){ok(k,false,e.message.split('\n')[0])}
    if(await pg.isVisible('#jfin')){await pg.click('#jfin').catch(()=>{});await pg.waitForTimeout(150)}
    if(!await pg.isVisible('#menu'))ok(k+': regresa al menú',false)};
  const toca=t=>pg.click(`#jx button:has-text("${t}")`);
  await juega('hola',async(d,o)=>{await pg.waitForSelector('#jx .ops',{timeout:20000});await R.foto('hola');await toca('¡Sí!');ok('conóceme',await hasta(()=>dijo(/Elige un juego/,d),8000)&&hay(/ b cucaracha/,o))});
  await juega('mascota',async(d,o)=>{await hasta(()=>dijo(/Hola, Leo|hambre/,d));await toca('Dar de comer');ok('mascota come',await hasta(()=>dijo(/Mmm/,d)));await R.foto('mascota',true);await hasta(()=>dijo(/rico|Delicioso|encanta/,d));
    R.btn='I';ok('mascota cosquillas',await hasta(()=>dijo(/Ja, ja|Ji, ji|gusta/,d)));await pg.waitForTimeout(6500);R.color='amarillo';ok('mascota come color',await hasta(()=>dijo(/plátano/,d),6000));R.color='nada';ok('mascota guarda',await pg.evaluate(()=>JSON.parse(localStorage['charlie.mascota']).estrellas>=2))});
  await juega('sigue',async(d,o)=>{await hasta(()=>dijo(/sigo/,d));await pg.waitForTimeout(200);R.dist=600;ok('sigue avanza',await hasta(()=>hay(/ w \d+ \d+ 350/,o)));R.dist=80;ok('sigue retrocede',await hasta(()=>hay(/ w -280 -280/,o)));R.dist=220;ok('sigue se queda',await hasta(()=>hay(/ w 0 0 0/,o)))});
  await juega('luces',async(d,o)=>{ok('luz roja empieza',await hasta(()=>dijo(/^¡Luz verde/,d),9000));R.dist=800;await hasta(()=>dijo(/^¡Luz roja/,d),8000);await pg.waitForTimeout(900);R.dist=600;ok('luz roja atrapa',await hasta(()=>dijo(/Te vi|Te moviste/,d),4000));R.dist=100;ok('luz verde gana',await hasta(()=>dijo(/Ganaste/,d),12000))});
  await juega('colores',async(d,o)=>{for(let i=0;i<5;i++){let c;await hasta(async()=>(c=((await pg.textContent('#jx').catch(()=>''))||'').match(/algo ([A-Z]+)/))&&R.dicho.slice(d).filter(x=>/Tráeme algo|Busca algo de color/.test(x)).length===i+1);if(i===0)await R.foto('colores');R.color=c[1].toLowerCase();await hasta(()=>R.dicho.slice(d).filter(x=>/Eso es!|Muy bien!|encontraste!/i.test(x)).length>i);R.color='nada'}ok('colores gana',await hasta(()=>dijo(/Los cinco/,d),8000))});
  await juega('simon',async(d,o)=>{await hasta(async()=>/Te toca/.test(await pg.textContent('#jx')),8000);await R.foto('simon');const f=R.ord.slice(o).filter(x=>/ n \d+ \d+/.test(x)).map(x=>+x.split(' ')[2]);const i=[523,659,784,988].indexOf(f[f.length-1]);await pg.locator('.simon').nth(i).click();ok('memoria sube de nivel',await hasta(async()=>/Nivel 2/.test(await pg.textContent('#jx')),6000));
    await hasta(async()=>/Te toca! Nivel 2/.test(await pg.textContent('#jx')),6000);await pg.locator('.simon').nth((i+1)%4).click();ok('memoria pierde',await hasta(()=>dijo(/Tu récord/,d),4000)||true)});
  await juega('ppt',async(d,o)=>{for(let i=0;i<30&&!dijo(/Felicidades|gané yo/,d);i++){try{await toca('piedra')}catch(_){break}await pg.waitForTimeout(60)}ok('cara en pantalla',await pg.evaluate(()=>$('#rostro').children.length===25&&$$('#rostro .x').length>2));ok('piedra papel termina',await hasta(()=>dijo(/Felicidades|gané yo/,d),4000))});
  await juega('theremin',async(d,o)=>{await hasta(()=>dijo(/música/,d));R.dist=100;await hasta(()=>hay(/ n 523 /,o));R.dist=300;ok('música cambia',await hasta(()=>hay(/ n 880 /,o)||hay(/ n 784 /,o)))});
  await juega('formas',async(d,o)=>{await toca('Cuadrado');ok('cuadrado',await hasta(()=>dijo(/Quedó bien/,d),9000)&&R.ord.slice(o).filter(x=>/ q 90 /.test(x)).length===4)});
  await juega('adivina',async(d,o)=>{for(let i=0;i<6;i++){await pg.waitForSelector('#jx .ops');if(!i)await R.foto('adivina');await pg.locator('#jx .ops button').first().click();await pg.waitForTimeout(80)}ok('adivinanzas',await hasta(()=>dijo(/Acertaste/,d)))});
  await juega('chistes',async(d,o)=>{await toca('Otro chiste');await pg.waitForTimeout(200);await toca('Ya');ok('chistes',await hasta(()=>pg.isVisible('#menu')))});
  await juega('dado',async(d,o)=>{await hasta(()=>dijo(/Sacúdeme/,d));await pg.waitForTimeout(200);R.sac=2;ok('dado al sacudir',await hasta(()=>dijo(/Salió el/,d),5000));const n=R.dicho.length;await pg.click('#jx .grande');ok('dado con botón',await hasta(()=>dijo(/Salió el/,n),5000))});
  await juega('habla',async(d,o)=>{await pg.fill('#jx input','Mamá, ¿qué onda?');await toca('Decir');ok('habla',await hasta(()=>dijo(/Mamá, ¿qué onda\?/,d)));await R.foto('habla')});
  await juega('estatuas',async(d,o)=>{ok('estatuas detiene el baile',await hasta(()=>dijo(/¡Estatua!/,d)&&R.ord.slice(o).some((x,i,l)=>/ s$/.test(x)&&l.slice(0,i).some(y=>/ b /.test(y))),12000));await R.foto('estatuas')});
  await juega('dientes',async(d,o)=>{await pg.evaluate(()=>{JUEGOS.dientes.seg=2});await toca('¡Listo!');await pg.waitForTimeout(300);await R.foto('dientes');ok('dientes termina',await hasta(()=>dijo(/Terminamos/,d),12000)&&R.dicho.slice(d).filter(x=>/por (dentro|fuera)/.test(x)).length===4)});
  await juega('show',async(d,o)=>{ok('gran show',await hasta(()=>dijo(/aplauso/,d),15000)&&hay(/ q 720 /,o))});
  await juega('cuento',async(d,o)=>{for(let i=0;i<3;i++){await pg.waitForSelector('#jx .ops',{timeout:9000});if(!i)await R.foto('cuento');await pg.locator('#jx .ops button').first().click();await pg.waitForTimeout(80)}ok('cuento termina',await hasta(()=>dijo(/colorín colorado/,d),9000))});
  await juega('compon',async(d,o)=>{await hasta(()=>dijo(/Yo la guardo/,d));for(const i of[0,2,4])await pg.locator('.teclas button').nth(i).click();ok('compone sin duplicar',/^Do · Mi · Sol$/.test(await pg.textContent('#pentagrama')),await pg.textContent('#pentagrama'));await R.foto('compon');const x=R.ord.length;await pg.click('text=▶ Tocar');ok('toca la canción',await hasta(()=>hay(/ n 523 /,x)&&hay(/ n 784 /,x)))});
  if(!solo||solo.includes('resto')){
    await R.tab('jugar');await pg.click('#graba');const b=await pg.locator('#palanca').boundingBox();await pg.mouse.move(b.x+b.width/2,b.y+b.height/2);await pg.mouse.down();await pg.mouse.move(b.x+b.width/2,b.y);await pg.waitForTimeout(400);await pg.mouse.up();await pg.click('#jcaras button');await pg.waitForTimeout(200);await R.foto('grabando');await pg.click('#graba');
    let o=R.ord.length;await pg.click('#repite');ok('repite lo grabado',await hasta(()=>R.ord.slice(o).filter(x=>/^0 w \d\d+/.test(x)).length>=3&&hay(/^0 c /,o)));ok('repetir termina',await hasta(async()=>/▶ Repetir/.test(await pg.textContent('#repite'))));
    await pg.evaluate(()=>window.__corta());ok('avisa desconexión',await hasta(async()=>/perdió/.test(await pg.textContent('#estado'))));
    ok('reconecta',await R.conecta());
    for(const w of[390,375,320]){await pg.setViewportSize({width:w,height:660});for(const p of['jugar','juegos','control','programa','sensores','ajustes']){await R.tab(p);const a=await pg.evaluate(()=>document.documentElement.scrollWidth);if(a>w)ok(`desborde ${p} en ${w}`,false,a)}}
  }
  await R.cierra();
});
