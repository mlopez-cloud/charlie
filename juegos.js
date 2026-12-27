
/* ================= Voz ================= */
// La bocina del robot solo toca notas: la voz sale del teléfono y Charlie mueve la boca al mismo tiempo.
const V=Object.assign({nombre:'',voz:'robot'},lee('voz',{}));
const TONOS={robot:[1.6,1.05],normal:[1.1,1],grave:[.5,.9]};
const BOCAS=['0000009090000000999000000','0000009090000000999009990','0000009090009000909000900'];
const azar=l=>l[Math.random()*l.length|0];
const amigo=()=>V.nombre||'amigo';
const callate=()=>{try{speechSynthesis.cancel()}catch(_){}};
const mejorVoz=()=>{const l=speechSynthesis.getVoices();return l.find(v=>/^es[-_]MX/i.test(v.lang))||l.find(v=>/^es[-_](US|419)/i.test(v.lang))||l.find(v=>/^es/i.test(v.lang))};
// iPhone solo deja hablar si la primera vez fue por un toque de la persona.
function despiertaVoz(){try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(_){}}
addEventListener('pointerup',despiertaVoz,{once:true});
const trino=(n=6)=>'m '+Array.from({length:n},()=>(500+Math.random()*1300|0)+' '+(50+Math.random()*80|0)).join(' ');
// Dice algo. Termina cuando acaba de hablar, o antes si se detiene el juego.
let hablando=null,sinVoz=0;                            // sinVoz: veces seguidas que el teléfono no habló
async function habla(t,sigue=()=>true,boca=true){
  $('#dice').textContent=t;
  let acabo=false,empezo=false,u=null;
  if(V.voz!=='pitidos'&&sinVoz<2&&'speechSynthesis'in window){
    try{
      // Si se cancela y se habla de inmediato, algunos teléfonos se quedan mudos.
      if(speechSynthesis.speaking||speechSynthesis.pending){callate();await espera(80);if(!sigue())return}
      hablando=u=new SpeechSynthesisUtterance(t.replace(/[^\p{L}\p{N}\p{P}\s]/gu,''));u.lang='es-MX';
      const v=mejorVoz();if(v)u.voice=v;
      [u.pitch,u.rate]=TONOS[V.voz]||TONOS.robot;u.onstart=()=>{empezo=true};u.onend=()=>{empezo=acabo=true};speechSynthesis.speak(u);
    }catch(_){u=null}
  }
  const ini=Date.now();let tope=ini+(u?2500+t.length*110:Math.min(3500,400+t.length*45));
  if(!u&&pulso)haz(trino(Math.min(12,3+t.length/6|0)));
  let k=0;
  while(!acabo&&Date.now()<tope&&sigue()){
    if(u&&!empezo&&Date.now()-ini>1800){u=null;sinVoz++;callate();tope=Date.now()+Math.min(3000,t.length*45);if(pulso)haz(trino(8))}
    if(boca&&pulso)linea('0 c '+BOCAS[++k%3]).catch(()=>{});await espera(170)}
  if(empezo)sinVoz=0;
  if(!sigue()){if(u&&hablando===u)callate()}else if(boca&&pulso)linea('0 c '+CARAS.Feliz).catch(()=>{});
}

/* ================= Motor de juegos ================= */
const reciente=k=>{if(Date.now()-(S[k]||0)<500){S[k]=0;return true}return false};
const ve=()=>S.dist>=0&&S.dist<2000?S.dist/10:999;    // centímetros
const pct=(p,v=900)=>`p ${p} ${v}`;
const giro=(g,v=200)=>`q ${Math.round(g)} ${v} ${A.gir?-1:1}`;
async function juega(k){
  if(!pulso)return aviso('Primero toca Conectar.');
  despiertaVoz();corta();aviso('');
  const yo=++turno;corriendo=true;
  const caja=$('#jx');caja.replaceChildren();$('#dice').textContent='…';rostro(CARAS.Feliz);
  $('#menu').hidden=true;$('#jugando').hidden=false;$('#jnom').textContent=JUEGOS[k].n;scrollTo(0,0);
  const vivo=()=>{if(yo!==turno)throw new Error('detenido')};
  const J={caja,vivo,sigue:()=>yo===turno,
    duerme:async ms=>{const f=Date.now()+ms;while(Date.now()<f){vivo();await espera(Math.min(40,Math.max(1,f-Date.now())))}vivo()},
    di:async(t,boca=true)=>{vivo();await habla(t,()=>yo===turno,boca);vivo()},
    haz:async(o,ms)=>{vivo();await pide(o,ms);vivo()},
    ya:o=>{if(yo===turno)pide(o).catch(()=>{})},
    cara:n=>{if(yo===turno)linea('0 c '+(CARAS[n]||n)).catch(()=>{})},
    // Muestra botones y espera a que toquen uno. Con ms, regresa null si se acaba el tiempo.
    elige:async(ops,ms=0)=>{
      let r;const c=el('div',{class:'g g2 ops'},...ops.map(([v,t,col])=>el('button',{style:col?`background:${col}`:false,onclick:()=>r=v},t)));
      caja.append(c);const f=Date.now()+ms;
      try{while(r===undefined){vivo();if(ms&&Date.now()>f)return null;await espera(30)}return r}finally{c.remove()}
    },
    marcador:t=>{let m=caja.querySelector('.marca');if(!m)caja.prepend(m=el('p',{class:'marca'}));m.textContent=t}};
  try{await JUEGOS[k].f(J);if(yo===turno){hechos[k]=1;guarda('hechos',hechos);marcaHechos();cierraJuego()}}
  catch(e){if(yo===turno){cierraJuego();if(pulso)haz('s');aviso('El juego se detuvo: '+e.message+'.')}}
}
function cierraJuego(){detenProg()}
function finJuego(){callate();$('#menu').hidden=false;$('#jugando').hidden=true}
$('#jfin').onclick=()=>{const p=pulso;detenProg();if(p)haz('s').then(()=>pulso&&haz(pct(50)))};
const FIESTA='m 523 90 659 90 784 90 1047 250',ERROR='m 330 180 262 320',BIEN='m 784 90 1047 160';
async function festeja(J){J.ya(FIESTA);J.cara('Estrella');J.ya('o 100 100 100 100');await J.haz(pct(100));await J.haz(pct(0));await J.haz(pct(50));J.ya('o 0 0 0 0')}

// Los ojos están en la mano izquierda y solo miran al frente con ese brazo arriba.
async function ojosAlFrente(J){J.ya('o 100 100 100 100');await J.haz(pct(100))}

/* ================= Juegos ================= */
const COMIDA={rojo:['una manzana','🍎'],amarillo:['un plátano','🍌'],verde:['brócoli','🥦'],azul:['agua fresca','💧'],blanco:['leche','🥛']};
const TINTE={rojo:'0 100 100',amarillo:'50 100 100',verde:'120 100 100',azul:'230 100 100',blanco:'0 0 100'};
const CHISTES=[['¿Por qué el robot fue al doctor?','¡Porque tenía un virus!'],['¿Qué hace una abeja en el gimnasio?','¡Zumba!'],
  ['¿Qué le dijo un pez a otro pez?','¡Nada!'],['¿Qué le dice un semáforo a otro?','¡No me mires, que me estoy cambiando!'],
  ['¿Qué le dijo un techo a otro techo?','¡Techo de menos!'],['¿Cuál es el baile favorito de un robot?','¡El heavy metal!'],
  ['¿Qué hace un perro con un taladro?','¡Taladrando!'],['¿Cuál es el animal más antiguo?','¡La cebra, porque está en blanco y negro!'],
  ['¿Qué le dijo el cero al ocho?','¡Qué bonito cinturón!'],['¿Por qué el libro de matemáticas está triste?','¡Porque tiene muchos problemas!'],
  ['¿Qué le dijo un calcetín a otro calcetín?','¡Hasta la vista, me voy de pata!'],['¿Qué come un robot en el recreo?','¡Papitas con chips!'],
  ['¿Cómo se despiden los químicos?','¡Ácido un placer!'],['¿Qué hace un pollito en el espacio?','¡Pío, pío, planetas!']];
const ADIVINA=[['Oro parece, plata no es. ¿Qué es?','Plátano',['Manzana','Anillo']],['Tengo agujas y no sé coser, tengo números y no sé leer. ¿Qué soy?','Reloj',['Libro','Calculadora']],
  ['Tengo dientes y no muerdo, y te arreglo el cabello. ¿Qué soy?','Peine',['Cocodrilo','Tijeras']],['Vuelo de noche, duermo de día y no tengo plumas. ¿Qué soy?','Murciélago',['Búho','Avión']],
  ['Cae de las nubes, te moja la ropa y hace crecer las flores. ¿Qué es?','Lluvia',['Nieve','Hojas']],['Tengo cuatro patas y respaldo, pero no camino. ¿Qué soy?','Silla',['Perro','Mesa']],
  ['Llevo mi casa a cuestas y camino muy despacio. ¿Quién soy?','Caracol',['Conejo','Cartero']],['Salgo de noche, soy redonda y a veces parezco una uña. ¿Qué soy?','Luna',['Estrella','Pelota']],
  ['Soy blanca y fría, y con zanahoria me hacen nariz. ¿Qué soy?','Nieve',['Leche','Nube']],['Tengo melena, soy muy fuerte y me dicen el rey de la selva. ¿Quién soy?','León',['Caballo','Elefante']],
  ['Tengo ruedas y pedales, y me mueves con tus pies. ¿Qué soy?','Bicicleta',['Coche','Patines']],['Me abres cuando llueve y me cierras cuando sale el sol. ¿Qué soy?','Paraguas',['Ventana','Libro']],
  ['Tengo una trompa muy larga y no soy instrumento. ¿Quién soy?','Elefante',['Trompeta','Jirafa']],['Doy leche, digo mu y como pasto. ¿Quién soy?','Vaca',['Cabra','Gato']]];
const PPT={piedra:['✊','0000009990099900999000000'],papel:['✋','9999990009900099000999999'],tijera:['✌️','9000909090009009909099099']};
const DADOS=['0000000000009000000000000','9000000000000000000000009','9000000000009000000000009','9000900000000000000090009','9000900000009000000090009','9000900000900090000090009'];
const JUEGOS={
  hola:{e:'🤖',n:'Conóceme',f:async J=>{
    J.cara('Dormido');await J.duerme(900);J.ya(trino(8));J.cara('Sorpresa');await J.haz(pct(100));
    await J.di(`¡Hola, ${amigo()}! Soy Charlie, tu amigo robot.`);
    J.ya('p 0 700');await J.di('Mira, puedo mover mis brazos y mi cabeza.');
    J.ya('o 100 100 100 100');J.ya(pct(100));await J.di('En esta mano tengo unos ojos que brillan y ven qué tan cerca estás.');
    J.ya('l 300 100 100');await J.haz(pct(50));await J.di('Y con esta luz reconozco los colores.');await J.di('También sé bailar. ¡Fíjate!');
    await J.haz('b cucaracha',90000);J.ya('o 0 0 0 0');
    await J.di(`${amigo()}, ¿quieres jugar conmigo?`);
    const r=await J.elige([['si','¡Sí!','#6fdc9a'],['claro','¡Claro que sí!','#ffc800']]);
    if(r)await festeja(J);await J.di('¡Qué emoción! Elige un juego.')}},
  show:{e:'🎪',n:'Gran show',f:async J=>{
    const luces=['rojo','amarillo','verde','azul'];let i=0;const color=()=>J.ya('l '+TINTE[luces[i++%4]]);
    J.ya(pct(50));await J.di('¡Damas y caballeros, niñas y niños!');J.ya('m 392 120 392 120 392 120 523 500');await J.duerme(900);
    J.ya('o 100 100 100 100');J.ya(pct(100));await J.di('Con ustedes, el fantástico, el increíble, ¡Charlie!');
    J.cara('Estrella');J.ya('m 523 120 659 120 784 120 1047 240 784 120 1047 500');await J.haz(giro(360,260),20000);
    for(let k=0;k<4;k++){color();J.cara(k%2?'Feliz':'Guiño');J.ya('m 659 140 784 140');J.ya(pct(k%2?85:15,1000));await J.haz(camina(k%2?-1:1,k%2?1:-1,28,.35));await J.duerme(350)}
    await J.haz(pct(50));await J.di('¡Y ahora, a bailar!');color();await J.haz('b cucaracha',90000);
    J.cara('Sorpresa');await J.di('Y para terminar… ¡el gran giro doble!');J.ya('m 262 150 294 150 330 150 349 150 392 150 440 150 494 150 523 300');J.ya('o 100 0 100 0');
    await J.haz(giro(720,320),35000);J.cara('Corazón');J.ya(FIESTA);await J.haz(pct(100,1000));await J.haz(pct(50));
    J.ya('o 0 0 0 0');await J.di('¡Gracias, gracias! ¡Un aplauso para mí!')}},
  mascota:{e:'🐣',n:'Cuídame',f:mascota},
  cuento:{e:'📖',n:'Aventura espacial',f:cuento},
  sigue:{e:'🐾',n:'Sígueme',f:async J=>{
    await ojosAlFrente(J);await J.di('Pon tu mano frente a mi mano que brilla y camina despacio. ¡Yo te sigo!');let perdido=Date.now(),antes='';
    for(;;){
      const d=ve();let v=0;
      if(d<15)v=-35;else if(d>28&&d<110)v=Math.min(50,20+d/3);
      if(d<110)perdido=Date.now();
      if(v)J.ya(`w ${v*8|0} ${v*8|0} 350`);else if(antes)J.ya('w 0 0 0');
      const c=d<110?(v<0?'Sorpresa':'Feliz'):'Triste';if(c!==antes+'')J.cara(c);antes=v?c:'';
      if(Date.now()-perdido>7000){J.ya('w 0 0 0');await J.di(azar(['¿Dónde estás?','No te veo. ¡Ven frente a mi mano!','¿Te escondiste?']));perdido=Date.now()}
      await J.duerme(130)}}},
  luces:{e:'🚦',n:'Luz roja, luz verde',f:async J=>{
    await ojosAlFrente(J);await J.di('Aléjate un metro. Avanza cuando diga luz verde. En luz roja, ¡no te muevas! Ganas si llegas a mi mano que brilla.');
    J.marcador('Aléjate un metro');await J.duerme(5000);
    for(let i=0;i<20;i++){
      J.ya('l '+TINTE.verde);J.marcador('🟢 ¡Avanza!');J.cara('Dormido');await J.di('¡Luz verde!');
      const f=Date.now()+1500+Math.random()*3000;
      while(Date.now()<f){if(ve()<18){await J.di(`¡Me alcanzaste, ${amigo()}! ¡Ganaste!`);return festeja(J)}await J.duerme(60)}
      J.ya('l '+TINTE.rojo);J.marcador('🔴 ¡Quieto!');J.cara('Enojado');J.ya('n 330 250');await J.di('¡Luz roja!');
      await J.duerme(500);const b=ve(),g=Date.now()+2500;let movio=0;
      while(Date.now()<g){const d=ve();movio=d<150&&Math.abs(d-b)>7?movio+1:0;if(movio>3)break;await J.duerme(100)}
      if(movio>3){J.cara('Sorpresa');J.ya(ERROR);await J.di(azar(['¡Te vi! Regresa al inicio.','¡Te moviste! Vuelve a empezar.']));await J.duerme(4000)}
      else if(b<150)await J.di('Muy bien, no te moviste.')}
    await J.di('¡Fin del juego! Juegas muy bien.')}},
  estatuas:{e:'🗿',n:'Estatuas',f:async J=>{
    await J.di('Baila conmigo. Cuando pare la música, ¡quédate como estatua!');const canciones=Object.keys(BAILES);
    for(let i=1;i<=5;i++){
      J.marcador(`🎵 ¡A bailar! Ronda ${i} de 5`);J.ya('b '+canciones[i%3]);await J.duerme(3500+Math.random()*4500);
      await J.haz('s');J.cara('Sorpresa');J.ya('l '+TINTE.rojo);J.marcador('🗿 ¡Estatua!');await J.di('¡Estatua!');J.cara('Sorpresa');
      for(let n=3;n;n--){J.marcador('🗿 No te muevas… '+n);await J.duerme(1000)}
      J.ya('l '+TINTE.verde);J.ya(BIEN);J.cara('Feliz');await J.di(azar(['¡Muy bien! Parecías de piedra.','¡Qué estatua tan chistosa!','¡Nadie se movió! ¿O sí?']))}
    await J.di(`¡Ganaste, ${amigo()}! Eres la mejor estatua del mundo.`);await festeja(J)}},
  dientes:{e:'🪥',n:'Lávate los dientes',seg:30,f:async J=>{
    await J.di('¡Hora de lavarnos los dientes! Toma tu cepillo. Son dos minutos y yo te acompaño.');
    if(await J.elige([['si','🪥 ¡Listo!','#6fdc9a'],['no','Ahora no']])==='no')return;
    const zonas=['los dientes de arriba, por fuera','los dientes de abajo, por fuera','los dientes de arriba, por dentro','los dientes de abajo, por dentro'],seg=JUEGOS.dientes.seg;
    for(let z=0;z<4;z++){
      J.ya('l '+TINTE[COLORES[z]]);const f=Date.now()+seg*1000;await J.di(`${z?'Ahora':'Empezamos con'} ${zonas[z]}.`);let k=0;
      while(Date.now()<f){
        const falta=Math.ceil((f-Date.now())/1000)+seg*(3-z);J.marcador(`🪥 Parte ${z+1} de 4 · Faltan ${falta/60|0}:${String(falta%60).padStart(2,'0')}`);
        J.cara(BOCAS[k%2?1:2]);if(k%4===0)J.ya(pct(k%8?62:38,500));if(k%2===0)J.ya(`m ${[523,587,659,587][k/2%4]} 90 0 60 784 70`);k++;await J.duerme(500)}
      if(z<3)J.ya(BIEN)}
    J.ya(pct(50));await J.di('¡Terminamos! Enjuágate. ¡Tus dientes brillan como estrellas!');await festeja(J)}},
  colores:{e:'🎨',n:'Busca colores',f:async J=>{
    let p=0;await J.haz(pct(50));await J.di('Voy a pedirte colores. Busca algo de ese color y pégalo a la luz blanca de mi mano.');
    for(const c of[...COLORES].sort(()=>Math.random()-.5)){
      J.ya('l '+TINTE[c]);J.marcador(`${COMIDA[c][1]} Busca algo ${c.toUpperCase()} · Puntos: ${p}`);
      await J.di(azar([`¡Tráeme algo ${c}!`,`Busca algo de color ${c}.`]));
      const f=Date.now()+40000;let r=0,malo=Date.now()+4000;
      while(Date.now()<f&&r<3){r=S.color===c?r+1:0;
        if(S.color!=='nada'&&S.color!=='-'&&S.color!==c&&Date.now()>malo){malo=Date.now()+5000;await J.di(`Eso es ${S.color}. Busca algo ${c}.`)}
        await J.duerme(150)}
      if(r>=3){p++;J.ya(BIEN);await J.di(azar(['¡Sí! ¡Eso es!','¡Muy bien!','¡Lo encontraste!']));await J.haz(pct(azar([0,100])));await J.haz(pct(50))}
      else await J.di('Se acabó el tiempo. ¡Vamos con otro!')}
    J.marcador(`Puntos: ${p} de 5`);await J.di(p===5?`¡Los cinco! ${amigo()}, ¡eres un genio de los colores!`:`Encontraste ${p}. ¡Bien jugado!`);await festeja(J)}},
  simon:{e:'🧠',n:'Memoria',f:async J=>{
    const C=[['rojo','#ff7d7d',523],['azul','#7fb0ff',659],['amarillo','#ffd84d',784],['verde','#74dd9d',988]],s=[];
    await J.di('Mira los colores y repítelos en el mismo orden.');
    const bs=C.map(([n,c],i)=>el('button',{class:'simon',style:`background:${c}`,'aria-label':n}));let toque=null;
    bs.forEach((b,i)=>b.onpointerdown=()=>{toque=i});bs.forEach((b,i)=>b.onclick=e=>{if(e.detail===0)toque=i});
    J.caja.append(el('div',{class:'g g2'},...bs));
    const pinta=async(i,ms)=>{bs[i].classList.add('on');J.ya('l '+TINTE[C[i][0]]);J.ya(`n ${C[i][2]} ${ms}`);await J.duerme(ms);bs[i].classList.remove('on');await J.duerme(120)};
    for(;;){
      s.push(Math.random()*4|0);J.marcador('Mira… Nivel '+s.length);J.cara('Sorpresa');await J.duerme(500);
      for(const i of s)await pinta(i,Math.max(230,480-s.length*20));
      J.marcador('¡Te toca! Nivel '+s.length);J.cara('Feliz');toque=null;
      for(const i of s){
        const f=Date.now()+10000;while(toque===null&&Date.now()<f)await J.duerme(20);
        const t=toque;toque=null;if(t!==null)await pinta(t,200);
        if(t!==i){J.ya(ERROR);J.cara('Triste');const m=Math.max(lee('simon',0),s.length-1);guarda('simon',m);
          J.marcador(`Llegaste a ${s.length-1} · Tu récord: ${m}`);await J.di(`¡Uy! Llegaste hasta ${s.length-1}. Tu récord es ${m}.`);
          if(await J.elige([['si','Otra vez','#6fdc9a'],['no','Terminar']])==='no')return;s.length=0;break}}
      if(s.length){J.ya(BIEN);if(s.length%4===0)await J.di(azar(['¡Qué memoria!','¡Eres muy listo!']))}
      await J.duerme(300)}}},
  ppt:{e:'✊',n:'Piedra, papel o tijera',f:async J=>{
    let yo=0,tu=0;const gana={piedra:'tijera',papel:'piedra',tijera:'papel'};await J.di('Juguemos piedra, papel o tijera. Gana quien llegue a tres.');
    while(yo<3&&tu<3){
      J.marcador(`${amigo()}: ${tu} · Charlie: ${yo}`);const r=await J.elige(Object.keys(PPT).map(k=>[k,PPT[k][0]+' '+k]));
      J.ya('p 100 1000');J.ya('m 523 200 0 100 523 200 0 100 784 300');await J.duerme(900);
      const m=azar(Object.keys(PPT));J.cara(PPT[m][1]);J.ya('p 50 1000');$('#dice').textContent=PPT[m][0]+' '+m;await J.duerme(1100);
      if(m===r)await J.di(`Los dos sacamos ${m}. ¡Empate!`);
      else if(gana[r]===m){tu++;await J.di(`Saqué ${m}. ¡Ganaste esta!`)}else{yo++;await J.di(`Saqué ${m}. ¡Punto para mí!`)}}
    if(tu>yo){await J.di(`¡Ganaste, ${amigo()}! ¡Felicidades!`);await festeja(J)}else{J.cara('Feliz');await J.di('¡Esta vez gané yo! ¿Jugamos otra?')}}},
  compon:{e:'🎹',n:'Compón una canción',f:async J=>{
    const N=Object.entries(NOTAS),C=['#ff8f8f','#ffb36b','#ffd84d','#a8e06c','#6fdc9a','#7fd3ff','#9db4ff','#d3a6ff'],t=lee('cancion',[]).filter(x=>Number.isInteger(x)&&N[x]);let pide=null;
    const hoja=el('p',{id:'pentagrama'}),pinta=()=>{hoja.textContent=t.length?t.map(i=>N[i][0]).join(' · '):'Toca las teclas para escribir tu canción';guarda('cancion',t)};
    J.caja.append(hoja,el('div',{class:'teclas'},...N.map(([n,f],i)=>{const b=el('button',{style:'background:'+C[i]},n),d=()=>{J.ya(`n ${f} 260`);J.cara(BOCAS[i%3]);if(t.length<60){t.push(i);pinta()}};b.onpointerdown=d;b.onclick=e=>{if(e.detail===0)d()};return b})),
      el('div',{class:'g g3',style:'margin-top:12px'},...[['toca','▶ Tocar'],['borra','⌫ Borrar una'],['nueva','Empezar otra']].map(([k,n])=>el('button',{onclick:()=>pide=k},n))));
    pinta();await J.di('Toca las teclas y escribe tu canción. Yo la guardo y la bailo.');
    for(;;){while(!pide)await J.duerme(40);const p=pide;pide=null;
      if(p==='borra'){t.pop();pinta()}else if(p==='nueva'){t.length=0;pinta()}
      else if(!t.length)await J.di('Primero escribe unas notas.');
      else{for(let i=0;i<t.length;i++){J.cara(BOCAS[t[i]%3]);if(i%4===0)J.ya(pct(i%8?78:22,900));J.ya(`l ${t[i]*45} 100 100`);await J.haz(`n ${N[t[i]][1]} 260`)}J.ya(pct(50));await J.di(azar(['¡Qué bonita canción!','¡Eres un gran músico!','¡Bravo! ¡Otra, otra!']))}}}},
  theremin:{e:'🎶',n:'Música con la mano',f:async J=>{
    const N=[523,587,659,784,880,1047,1175,1319];await ojosAlFrente(J);await J.di('Acerca y aleja tu mano de mi mano que brilla para hacer música.');
    for(let u=-1;;){const d=ve();if(d<48){const i=Math.min(7,Math.max(0,(d-6)/5|0));J.ya(`n ${N[i]} 220`);J.marcador('🎵 '.repeat(i+1));if(i!==u)J.cara(BOCAS[i%3]);u=i}else J.marcador('Pon tu mano frente a la mano que brilla');await J.duerme(140)}}},
  formas:{e:'📐',n:'Dibujar figuras',f:async J=>{
    J.ya(pct(50));await J.di('Ponme en el piso con espacio. ¿Qué figura hago al caminar?');
    const r=await J.elige([['4,90,Cuadrado','⬛ Cuadrado'],['3,120,Triángulo','🔺 Triángulo'],['5,144,Estrella','⭐ Estrella'],['6,60,Hexágono','⬡ Hexágono']]);
    const[n,g,t]=r.split(',');await J.di(`¡Voy a hacer un ${t.toLowerCase()}!`.replace('un estrella','una estrella'));
    for(let i=0;i<+n;i++){J.marcador(`Lado ${i+1} de ${n}`);await J.haz(camina(1,1,35,1));await J.duerme(250);await J.haz(giro(+g));await J.duerme(250)}
    J.ya(BIEN);await J.di('¡Listo! ¿Quedó bien?')}},
  adivina:{e:'❓',n:'Adivinanzas',f:async J=>{
    let p=0;for(const[q,a,m]of[...ADIVINA].sort(()=>Math.random()-.5).slice(0,6)){
      J.marcador('Aciertos: '+p);J.ya(pct(azar([20,80]),500));await J.di(q);
      const r=await J.elige([a,...m].sort(()=>Math.random()-.5).map(x=>[x,x]));
      if(r===a){p++;J.ya(BIEN);await J.di(azar(['¡Correcto!','¡Muy bien!','¡Eso es!']))}else{J.ya(ERROR);await J.di(`Era ${a.toLowerCase()}. ¡Casi!`)}}
    J.marcador(`Aciertos: ${p} de 6`);await J.di(`Acertaste ${p}. ¡Bravo!`);await festeja(J)}},
  chistes:{e:'😂',n:'Chistes',f:async J=>{
    for(const[a,b]of[...CHISTES].sort(()=>Math.random()-.5)){
      J.ya(pct(70,500));await J.di(a);J.cara('Guiño');await J.duerme(900);await J.di(b);
      J.cara('Feliz');J.ya('m 784 80 880 80 784 80 880 80 784 80 880 160');await J.haz(pct(30,1000));await J.haz(pct(70,1000));await J.haz(pct(50,1000));
      if(await J.elige([['mas','Otro chiste','#6fdc9a'],['no','Ya']])==='no')return}
    await J.di('Se me acabaron los chistes. ¡Cuéntame uno tú!')}},
  dado:{e:'🎲',n:'Dado mágico',f:async J=>{
    await J.di('Sacúdeme con cuidado, o toca el botón, y te doy un número.');
    for(;;){
      let t=false;const b=el('button',{class:'grande',onclick:()=>t=true},'🎲 Tirar');J.caja.append(b);S.sacT=0;
      while(!t&&!reciente('sacT')&&!reciente('btnT'))await J.duerme(40);b.remove();
      let n=0;for(let i=0;i<9;i++){n=Math.random()*6|0;J.cara(DADOS[n]);J.ya(`n ${600+i*60} 60`);await J.duerme(110+i*12)}
      J.marcador('Salió el '+(n+1));const f=habla(`¡Salió el ${n+1}!`,J.sigue);await f;J.vivo();J.cara(DADOS[n]);await J.duerme(500)}}},
  habla:{e:'💬',n:'Haz que hable',f:async J=>{
    let t=null;const i=el('input',{class:'txt',maxlength:120,placeholder:'Escribe algo…','aria-label':'Texto para que lo diga Charlie'});
    const dilo=x=>el('button',{onclick:()=>t=x},x);
    J.caja.append(el('div',{class:'fila'},i,el('button',{class:'sen',onclick:()=>t=i.value.trim()},'Decir')),
      el('div',{class:'g g2',style:'margin-top:12px'},...[`¡Hola, ${amigo()}!`,'Te quiero mucho','¡A comer!','Es hora de dormir','¡Vamos a jugar!','Lávate los dientes','¡Eres increíble!','Bip bup, soy un robot'].map(dilo)));
    $('#dice').textContent='¿Qué digo?';
    for(;;){while(!t)await J.duerme(40);const x=t;t=null;J.ya(pct(azar([25,75]),600));await J.di(x);J.ya(pct(50,600))}}}
};

/* ---------- Cuento con decisiones ---------- */
// Cada parte: lo que dice, lo que hace Charlie y a dónde lleva cada decisión.
const CUENTO={
  inicio:['Imagina que somos astronautas. Nuestra nave está lista para despegar. ¿A dónde vamos?',async J=>{J.ya('l '+TINTE.azul);await J.haz(pct(100));await J.haz(pct(50))},[['luna','🌙 A la Luna'],['rojo','🪐 Al planeta rojo']],1],
  luna:['¡Llegamos a la Luna! Todo está muy callado. Oigo un ruidito detrás de una roca. ¿Qué hacemos?',async J=>{J.cara('Sorpresa');J.ya('m 880 80 0 200 880 80');await J.haz(giro(50))},[['conejo','🐇 Asomarnos despacito'],['eco','📣 Gritar ¡hola!']]],
  rojo:['¡Aterrizamos en el planeta rojo! Hay dos caminos: una cueva que brilla y una montaña muy alta. ¿Por dónde vamos?',async J=>{J.ya('l '+TINTE.rojo);await J.haz(giro(-45));await J.haz(giro(45))},[['cueva','✨ A la cueva'],['monte','⛰️ A la montaña']]],
  conejo:['¡Es un conejito lunar! Perdió su zanahoria. ¿Le ayudamos a buscarla?',async J=>{J.cara('Feliz');await J.haz(pct(90));await J.haz(pct(50))},[['zana','🥕 ¡Sí, a buscarla!'],['baile','🎵 Mejor lo alegramos bailando']]],
  eco:['¡Hooola! ¡Hola! Hola. ¡Es el eco! Despertamos a un conejito lunar que quiere jugar.',async J=>{J.ya('m 784 200 0 150 659 200 0 150 523 200');await J.duerme(900)},[['baile','🎵 Bailar con él'],['zana','🥕 Darle una zanahoria']]],
  cueva:['¡La cueva está llena de cristales de colores! Uno está cantando. ¿Lo tocamos?',async J=>{for(const c of COLORES){J.ya('l '+TINTE[c]);await J.haz('n '+azar([523,659,784,1047])+' 180')}},[['cristal','💎 Tocarlo con cuidado'],['canta','🎶 Cantar con él']]],
  monte:['Subimos, subimos y subimos. ¡Uf! Desde arriba vemos a un robot pequeñito que se quedó sin pila. ¿Qué hacemos?',async J=>{await J.haz(camina(1,1,25,.7));J.cara('Triste')},[['pila','🔋 Compartirle energía'],['abrazo','🤗 Darle un abrazo']]],
  zana:['¡La encontramos dentro de un cráter! El conejito está tan feliz que te nombra Amigo de la Luna.',festeja],
  baile:['¡Fiesta en la Luna! El conejito salta tan alto que casi toca una estrella.',J=>J.haz('b estrellita',90000)],
  cristal:['¡El cristal se encendió y dibujó tu nombre en el cielo! Ahora hay una estrella que se llama como tú.',festeja],
  canta:['¡Qué bonito cantan! Todos los cristales se unieron y la cueva brilló como un arcoíris.',J=>J.haz('b navidad',90000)],
  pila:['¡El robotito despertó! Dice bip bup, que significa: gracias, mejor amigo.',async J=>{await J.haz(trino(10));await festeja(J)}],
  abrazo:['Con tu abrazo se encendió su corazón. ¡Funciona con cariño!',async J=>{J.cara('Corazón');await J.haz(pct(100,500));await J.haz(pct(0,500));await J.haz(pct(50,500))}]
};
async function cuento(J){
  await J.di(`${amigo()}, hoy tú decides la aventura.`);
  for(let k='inicio';k;){
    const[t,actua,ops,cuenta]=CUENTO[k];await J.di(t);if(actua)await actua(J);
    if(!ops)break;
    k=await J.elige(ops);
    if(cuenta){for(const n of['3','2','1']){J.ya('t '+n);J.ya('n 440 150');await J.di(n,false);await J.duerme(350)}J.cara('Estrella');J.ya('m 200 100 300 100 400 100 600 100 800 100 1100 400');await J.haz(giro(360,300),20000)}
  }
  J.ya('l '+TINTE.amarillo);await J.di('Y colorín colorado, esta aventura se ha acabado. ¿Me cuentas tú otra?');
}

/* ---------- Mascota ---------- */
async function mascota(J){
  // Los niveles bajan con el tiempo real, aunque la app esté cerrada, pero nunca llegan a cero: no hay forma de perder.
  const m=Object.assign({panza:70,sueno:70,animo:70,t:Date.now(),estrellas:0},lee('mascota',{}));
  const baja=()=>{const h=Math.max(0,(Date.now()-m.t)/3600000);m.t=Date.now();m.panza-=h*12;m.sueno-=h*8;m.animo-=h*10;for(const k of['panza','sueno','animo'])m[k]=Math.max(10,Math.min(100,m[k]))};
  const barras=el('div',{});let pedido=null;
  const pinta=()=>{baja();guarda('mascota',m);barras.replaceChildren(...[['panza','🍎 Comida'],['sueno','🌙 Descanso'],['animo','❤️ Alegría']].map(([k,n])=>
    el('div',{class:'dato'},el('div',{style:'flex:1'},n,el('div',{class:'barra'},el('i',{style:`width:${Math.round(m[k])}%`}))),el('b',{},Math.round(m[k])))),el('p',{class:'marca'},'⭐ '+m.estrellas))};
  const sube=(k,n)=>{baja();m[k]+=n;m.estrellas++;pinta()};
  J.caja.append(barras,el('div',{class:'g g2'},...[['comer','🍎 Dar de comer'],['mimo','🤗 Hacer cosquillas'],['dormir','🌙 Dormir'],['bailar','🎵 Bailar']].map(([k,n])=>el('button',{onclick:()=>pedido=k},n))),
    el('p',{class:'nota'},'También puedes acercar algo de color a la luz blanca de su mano para darle de comer, o apretar los botones de su cabeza.'));
  pinta();await J.di(m.panza<35?`¡${amigo()}, qué bueno que llegaste! Tengo mucha hambre.`:`¡Hola, ${amigo()}! Te extrañé.`);
  J.ya(pct(50));let siguiente=Date.now()+9000,comio=0,visto=['nada',0];
  for(;;){
    let c=null;
    if(S.color!==visto[0])visto=[S.color,Date.now()];
    if(Date.now()-comio>6000&&COMIDA[S.color]&&Date.now()-visto[1]>700){c=S.color;pedido='comer'}
    if(reciente('btnT')||reciente('sacT'))pedido='mimo';
    const p=pedido;pedido=null;
    if(p==='comer'){
      c=c||azar(COLORES);J.ya('l '+TINTE[c]);
      if(m.panza>95)await J.di('¡Ya estoy lleno! Gracias.');
      else{await J.di(`¡Mmm, ${COMIDA[c][0]}!`);for(let i=0;i<4;i++){J.cara(BOCAS[i%2*2]);J.ya('n 300 60');await J.duerme(200)}sube('panza',20);J.ya(BIEN);await J.di(azar(['¡Qué rico!','¡Delicioso! Gracias.','¡Me encanta!']))}
      comio=Date.now();siguiente=Date.now()+9000}
    else if(p==='mimo'){J.ya('m 880 70 988 70 880 70 988 70 1175 150');J.cara('Feliz');J.ya(pct(80,1000));await J.di(azar(['¡Ja, ja, ja! ¡Me haces cosquillas!','¡Ji, ji, ji! ¡Otra vez!','¡Eso me gusta!']));await J.haz(pct(50,1000));sube('animo',15);S.btnT=S.sacT=0;siguiente=Date.now()+9000}
    else if(p==='dormir'){await J.di('Tengo sueño. Buenas noches.');J.cara('Dormido');J.ya('l 230 100 15');for(let i=0;i<4;i++){J.ya('m 262 500 0 100 220 600');await J.duerme(1700)}sube('sueno',35);J.ya('l 50 100 100');J.cara('Sorpresa');await J.di('¡Buenos días! Dormí muy bien.');siguiente=Date.now()+9000}
    else if(p==='bailar'){await J.di('¡A bailar!');await J.haz('b '+azar(Object.keys(BAILES)),90000);sube('animo',20);baja();m.sueno-=5;pinta();siguiente=Date.now()+9000}
    else if(Date.now()>siguiente){
      pinta();const k=['panza','sueno','animo'].sort((a,b)=>m[a]-m[b])[0];
      if(m[k]<45){J.cara('Triste');await J.di({panza:'Tengo hambre. ¿Me das algo de comer?',sueno:'Tengo sueño. ¿Me duermes un ratito?',animo:'Estoy aburrido. ¿Jugamos?'}[k])}
      else await azar([()=>J.di(azar(['¿Qué hacemos hoy?',`${amigo()}, eres mi mejor amigo.`,'Bip bup. Me gusta estar contigo.'])),async()=>{J.ya(trino(6));await J.haz(pct(azar([15,85]),500));await J.haz(pct(50,500))},async()=>{J.cara('Guiño');await J.duerme(700);J.cara('Feliz')}])();
      siguiente=Date.now()+11000+Math.random()*7000}
    await J.duerme(80)}
}

/* ================= Pantalla de juegos ================= */
$('#menu .cartas').append(...Object.entries(JUEGOS).map(([k,j])=>el('button',{class:'carta','data-j':k,onclick:()=>juega(k)},el('span',{'aria-hidden':'true'},j.e),j.n)));
const hechos=Object.assign({},lee('hechos',{}));
function marcaHechos(){for(const b of $$('.carta'))b.classList.toggle('hecha',!!hechos[b.dataset.j])}
marcaHechos();
$('#v-nombre').value=V.nombre;$('#v-nombre').oninput=()=>{V.nombre=$('#v-nombre').value.trim();guarda('voz',V)};
$('#v-voz').value=V.voz;$('#v-voz').onchange=()=>{V.voz=$('#v-voz').value;sinVoz=0;guarda('voz',V);habla('¡Hola! Así suena mi voz.')};

/* ================= Grabar y repetir ================= */
let cinta=lee('cinta',[]),desde=0,grabando=false;
if(!Array.isArray(cinta))cinta=[];
function graba(o){
  if(!grabando||!/^(s$|[wapgcnmobltq] )/.test(o))return;
  const t=Date.now()-desde;if(t>90000||cinta.length>3000)return paraCinta();
  cinta.push([t,o]);
}
function paraCinta(){if(!grabando)return;grabando=false;guarda('cinta',cinta);pintaCinta()}
function pintaCinta(){$('#graba').textContent=grabando?'■ Parar':'● Grabar';$('#graba').setAttribute('aria-pressed',grabando);$('#repite').disabled=grabando||!cinta.length}
$('#graba').onclick=()=>{if(grabando)return paraCinta();if(!pulso)return aviso('Primero toca Conectar.');detenProg();cinta=[];desde=Date.now();grabando=true;pintaCinta()};
$('#repite').onclick=async()=>{
  if(!pulso)return aviso('Primero toca Conectar.');
  corta();const yo=++turno;corriendo=true;const ini=Date.now(),salto=cinta.length?cinta[0][0]:0;$('#repite').textContent='Repitiendo…';
  try{for(const[t,o]of cinta){while(Date.now()-ini<t-salto&&yo===turno&&pulso)await espera(Math.min(30,Math.max(1,t-salto-Date.now()+ini)));if(yo!==turno||!pulso)break;await linea('0 '+o)}}catch(_){}
  if(yo===turno)detenProg();$('#repite').textContent='▶ Repetir';
};
pintaCinta();
