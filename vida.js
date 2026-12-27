
/* ================= Perfil: lo que Charlie recuerda (solo en este teléfono) ================= */
const PERFIL=Object.assign({dia:'',mes:'',color:'',dias:0,ultimo:'',estrellas:0},lee('perfil',{}));
const guardaPerfil=()=>{guarda('perfil',PERFIL);pintaEstrellas()};
const CUMPLE=['m 523 200 523 200 587 400 523 400 698 400 659 700','m 523 200 523 200 587 400 523 400 784 400 698 700','m 523 200 523 200 1047 400 880 400 698 400 659 400 587 600','m 932 200 932 200 880 400 698 400 784 400 698 800'];
const esCumple=(f=new Date())=>+PERFIL.dia===f.getDate()&&+PERFIL.mes===f.getMonth()+1;
async function saludo(){
  const hoy=new Date().toDateString(),nuevo=PERFIL.ultimo!==hoy;if(nuevo){PERFIL.ultimo=hoy;PERFIL.dias++;guardaPerfil()}
  if(PERFIL.color)haz('l '+TINTE[PERFIL.color]);
  if(!V.nombre)return;
  const libre=()=>!corriendo&&!!pulso;
  if(esCumple()){await habla(`¡Hola, ${V.nombre}! ¡Hoy es tu cumpleaños!`,libre);for(const l of CUMPLE)if(libre())await haz(l);if(libre())await habla('¡Felicidades! Te quiero mucho.',libre);return}
  await habla(`¡Hola, ${V.nombre}!`+(nuevo&&PERFIL.dias>1?` Ya llevamos ${PERFIL.dias} días jugando juntos.`:''),libre);
}

/* ================= Trucos que se ganan con estrellas ================= */
const TRUCOS=[
  {n:'Remolino',e:'🌪️',f:async J=>{J.cara('Sorpresa');J.ya('m 400 90 500 90 600 90 700 90 800 90 900 90 1000 200');await J.haz(giro(360,260),20000);await J.di('¡Fiuuu!')}},
  {n:'Fantasma',e:'👻',f:async J=>{J.cara('Sorpresa');J.ya('m 220 300 247 300 220 300 196 600');for(const o of['100 0 0 0','0 100 0 0','0 0 100 0','0 0 0 100','100 100 100 100']){J.ya('o '+o);await J.duerme(260)}await J.di('¡Buuu! ¿Te asusté?');J.ya('o 0 0 0 0')}},
  {n:'Súper fuerte',e:'💪',min:3,f:async J=>{J.cara('Enojado');for(const p of[100,0,100,0]){J.ya('n 196 200');await J.haz(pct(p,1000))}await J.haz(pct(50));await J.di('¡Soy muy fuerte!')}},
  {n:'Cohete',e:'🚀',min:6,f:async J=>{for(const n of['3','2','1']){J.ya('t '+n);await J.di(n,false);await J.duerme(300)}J.cara('Estrella');J.ya('m 200 90 300 90 400 90 500 90 600 90 800 90 1000 90 1200 300');await J.haz(giro(360,320),20000);await J.di('¡Despegamos!')}},
  {n:'Robot loco',e:'🤪',min:10,f:async J=>{for(let i=0;i<8;i++){J.cara(azar(Object.keys(CARAS)));J.ya('l '+azar(Object.values(TINTE)));J.ya(trino(3));await J.haz(pct(azar([15,40,65,90]),1000))}await J.haz(pct(50));J.cara('Feliz');await J.di('¡Bip, bup, bap! Ya estoy bien.')}},
  {n:'Canción de cumpleaños',e:'🎂',min:15,f:async J=>{J.cara('Corazón');for(const[i,l]of CUMPLE.entries()){J.ya(pct(i%2?75:25,500));await J.haz(l)}await J.haz(pct(50));await J.di('¡Que cumplas muchos más!')}},
  {n:'Gran maestro',e:'🏆',min:20,f:async J=>{J.cara('Estrella');J.ya(FIESTA);await J.haz(giro(720,320),35000);await J.haz('b '+azar(Object.keys(BAILES)),90000);await J.di('¡Soy el gran maestro de los robots!')}}
];
const tengo=t=>PERFIL.estrellas>=(t.min||0),siguienteTruco=()=>TRUCOS.find(t=>!tengo(t));
// Regresa el truco nuevo, si con estas estrellas se ganó uno.
function gana(n=1){const antes=siguienteTruco();PERFIL.estrellas+=n;guardaPerfil();return antes&&tengo(antes)?antes:null}
function pintaEstrellas(){const s=siguienteTruco(),f=s?s.min-PERFIL.estrellas:0;$('#estrellas').textContent=`⭐ ${PERFIL.estrellas}`+(s?` · ${f===1?'Falta 1':'Faltan '+f} para un truco nuevo`:' · ¡Ya tienes todos los trucos!')}

/* ================= Mensajes con tu voz (se guardan solo en este teléfono) ================= */
const caja=(modo,f)=>new Promise((si,no)=>{
  const a=indexedDB.open('charlie',1);a.onupgradeneeded=()=>a.result.createObjectStore('voces');a.onerror=()=>no(a.error);
  a.onsuccess=()=>{const t=a.result.transaction('voces',modo),r=f(t.objectStore('voces'));t.oncomplete=()=>{a.result.close();si(r.result)};t.onerror=t.onabort=()=>{a.result.close();no(t.error||new Error('sin espacio'))}};
});
async function mensajes(J){
  $('#dice').textContent='Graba tu voz y yo la digo.';
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder||!window.indexedDB){
    await J.di('Este navegador no me deja grabar voces. Puedes usar Haz que hable.');await J.elige([['ok','Entendido']]);return}
  const SUG=['¡Feliz cumpleaños!','Te quiero mucho','¡A comer!','¡A dormir!','¡Muy bien hecho!','Sorpresa'],lista=el('div',{class:'g'});J.caja.append(lista,el('p',{class:'nota'},'Cada mensaje dura hasta 10 segundos y se queda solo en este teléfono.'));
  let suena=null,graba=null,pista=null;
  const apaga=()=>{if(graba&&graba.state!=='inactive')graba.stop();if(pista)pista.getTracks().forEach(x=>x.stop());pista=null;if(suena)suena.pause();suena=null};
  const pinta=async()=>{
    const hay=[];for(let i=0;i<SUG.length;i++)hay.push(await caja('readonly',s=>s.get(i)).catch(()=>null));
    lista.replaceChildren(...SUG.map((n,i)=>{
      const g=el('button',{'aria-label':'Grabar '+n},hay[i]?'● Cambiar':'● Grabar');
      g.onclick=async()=>{
        if(graba){if(graba.state!=='inactive')graba.stop();return}
        apaga();callate();
        try{
          pista=await navigator.mediaDevices.getUserMedia({audio:true});if(!J.sigue())return apaga();
          const p=[],r=graba=new MediaRecorder(pista);g.textContent='■ Listo';g.style.background='#ffb3b3';$('#dice').textContent='Te escucho… habla ahora.';J.cara('Sorpresa');
          r.ondataavailable=e=>{if(e.data.size)p.push(e.data)};
          r.onstop=async()=>{graba=null;if(pista)pista.getTracks().forEach(x=>x.stop());pista=null;
            try{const b=new Blob(p,{type:r.mimeType||'audio/mp4'}),d=await b.arrayBuffer();if(d.byteLength)await caja('readwrite',s=>s.put({d,tipo:b.type},i));if(J.sigue())$('#dice').textContent='¡Guardado! Toca ▶ para que yo lo diga.'}catch(_){$('#dice').textContent='No pude guardarlo en este teléfono.'}
            if(J.sigue())pinta()};
          r.start();setTimeout(()=>{if(r.state!=='inactive')r.stop()},10000);
        }catch(_){graba=null;apaga();$('#dice').textContent='No tengo permiso para usar el micrófono.';pinta()}
      };
      return el('div',{class:'fila'},el('button',{style:'flex:1;text-align:left',disabled:!hay[i],onclick:()=>{
        if(graba)return;if(suena)suena.pause();callate();
        const u=URL.createObjectURL(new Blob([hay[i].d],{type:hay[i].tipo})),a=suena=new Audio(u);a.onended=a.onerror=()=>{URL.revokeObjectURL(u);if(suena===a)suena=null};
        a.play().catch(()=>{if(suena===a)suena=null;$('#dice').textContent='No pude reproducirlo.'});$('#dice').textContent=n;
      }},'▶ '+n),g);
    }));
  };
  try{await pinta();for(let k=0;;){if(suena){J.cara(BOCAS[++k%3]);await J.duerme(150);if(!suena)J.cara('Feliz')}else await J.duerme(60)}}finally{apaga()}
}

/* ================= Tarjetas de colores ================= */
const TARJETAS={rojo:['🔴','Baila'],azul:['🔵','Cuenta un chiste'],amarillo:['🟡','Hace un truco'],verde:['🟢','Sale a explorar'],blanco:['⚪','Sorpresa']};
let tarjetaVista=null;                                  // color con el que empieza, si lo vio mientras descansaba
async function tarjetas(J){
  let c=tarjetaVista;tarjetaVista=null;await J.haz(pct(50));
  J.caja.append(el('div',{class:'g'},...Object.entries(TARJETAS).map(([k,[e,n]])=>el('button',{style:'text-align:left',onclick:()=>c=k},`${e} ${k[0].toUpperCase()+k.slice(1)}: ${n}`))),
    el('p',{class:'nota'},'Acerca algo de ese color a la luz blanca de su mano, o toca la tarjeta.'));
  if(!c)await J.di('Enséñame un color. Pégalo a la luz blanca de mi mano y mira lo que hago.');
  for(let visto=['nada',0];;){
    if(S.color!==visto[0])visto=[S.color,Date.now()];
    if(!c&&TARJETAS[S.color]&&Date.now()-visto[1]>500)c=S.color;
    if(!c){await J.duerme(60);continue}
    const k=c;c=null;J.ya('l '+TINTE[k]);J.ya(BIEN);await J.di(`¡${k[0].toUpperCase()+k.slice(1)}!`);
    if(k==='rojo')await J.haz('b '+azar(Object.keys(BAILES)),90000);
    else if(k==='azul'){const[a,b]=azar(CHISTES);await J.di(a);J.cara('Guiño');await J.duerme(800);await J.di(b);J.ya('m 784 80 880 80 784 80 880 160')}
    else if(k==='amarillo')await azar(TRUCOS.filter(tengo)).f(J);
    else if(k==='verde')await explora(J);
    else{J.ya(FIESTA);await J.di(azar([`¡${amigo()}, eres increíble!`,'¡Abrazo de robot!','¡Sorpresa! Te quiero mucho.']));await festeja(J)}
    c=null;visto=['nada',Date.now()];await J.haz(pct(50));J.cara('Feliz');$('#dice').textContent='¿Otro color?';await J.duerme(1500);
  }
}

Object.assign(JUEGOS,{
  tarjetas:{e:'🌈',n:'Tarjetas de colores',f:tarjetas},
  trucos:{e:'🏅',n:'Mis trucos',f:async J=>{
    await J.di(siguienteTruco()?'Estos son mis trucos. Juega conmigo para ganar más.':'¡Ya sé todos los trucos! ¿Cuál quieres ver?');let t=null;
    J.caja.append(el('div',{class:'g g2'},...TRUCOS.map(x=>el('button',{disabled:!tengo(x),onclick:()=>t=x},tengo(x)?`${x.e} ${x.n}`:`🔒 ${x.min} estrellas`))));
    for(;;){while(!t)await J.duerme(40);const x=t;t=null;await x.f(J);t=null;J.cara('Feliz')}}},
  mensajes:{e:'🎙️',n:'Mensajes con tu voz',f:mensajes}
});
agregaCartas(['tarjetas','trucos','mensajes']);

/* ================= Charlie parece vivo cuando nadie juega ================= */
const VIDA={dormido:false,ocupado:false,cerca:0,color:['nada',0],parpadeo:0,mira:0,pausa:0,caido:0,bostezo:false};
const quieta=o=>{S.solo=true;try{linea('0 '+o).catch(()=>{})}finally{S.solo=false}};     // no cuenta como que alguien juega
const OJOS=['Feliz','Sorpresa','Triste','Enojado','Guiño'].map(n=>CARAS[n]);
const libreVida=()=>V.vivo!==false&&!grabando&&pulso&&!corriendo&&!document.body.classList.contains('ocupado')&&$('#hoja').hidden&&(!$('#p-jugar').hidden||!$('#p-juegos').hidden)&&document.visibilityState==='visible';
async function reacciona(f){
  if(VIDA.ocupado)return;VIDA.ocupado=true;const sigue=()=>libreVida();
  if(VIDA.dormido){VIDA.dormido=false;VIDA.bostezo=false;quieta('l '+TINTE[PERFIL.color||'amarillo'])}
  try{await f(t=>habla(t,sigue),o=>sigue()?haz(o):null)}catch(_){}
  VIDA.ocupado=false;S.uso=Date.now();VIDA.pausa=Date.now()+6000;S.sacT=S.btnT=0;VIDA.cerca=0;VIDA.color=['nada',0];
}
setInterval(()=>{
  if(!libreVida()){VIDA.dormido=VIDA.bostezo=false;S.uso=Date.now();VIDA.pausa=Date.now()+3000;return}
  if(VIDA.ocupado)return;
  const a=Date.now(),solo=a-(S.uso||0);if(solo<4000||a<VIDA.pausa)return;
  // Lo que siente
  if(S.derecho<50){if(++VIDA.caido===5)reacciona(async di=>{quieta('c '+CARAS.Triste);await di('¡Ay, me caí! ¿Me levantas?')});return}
  if(VIDA.caido>=5&&S.derecho>85){VIDA.caido=0;return reacciona(async(di)=>{quieta('c '+CARAS.Feliz);await di('¡Gracias por levantarme!')})}
  if(VIDA.caido<5)VIDA.caido=0;
  if(reciente('sacT'))return reacciona(async(di,h)=>{quieta('c '+CARAS.Sorpresa);await h('m 900 80 700 80 500 80 350 200');await di(azar(['¡Uy, todo me da vueltas!','¡Me mareo! Je, je.','¡Qué terremoto!']));await h('p 50 500')});
  if(reciente('btnT'))return reacciona(async(di,h)=>{h('m 880 70 988 70 880 70 988 70 1175 150');await di(azar(['¡Ji, ji, ji! ¡Cosquillas!','¡Eso me gusta!','¡Hola! Aquí estoy.']))});
  // Pegada al sensor, la mano se ve igual que algo rojo: aquí los dos cuentan como mano y Charlie saluda.
  const veo=S.color==='rojo'?'piel':S.color;
  if(veo!==VIDA.color[0])VIDA.color=[veo,a];
  if(TARJETAS[veo]&&veo!=='blanco'&&a-VIDA.color[1]>700){tarjetaVista=S.color;return void juega('tarjetas')}
  const palma=veo==='piel'&&a-VIDA.color[1]>900;
  VIDA.cerca=S.dist>0&&S.dist<85&&a-VIDA.mira>1800?VIDA.cerca+1:0;
  if(palma||VIDA.cerca>=4){const d=VIDA.dormido;return reacciona(async(di,h)=>{quieta('c '+CARAS[d?'Sorpresa':'Feliz']);h(trino(4));await di(d?`¡Oh! ¡Buenos días, ${amigo()}!`:azar([`¡Hola, ${amigo()}! ¿Jugamos?`,'¡Chócala!','¡Qué mano tan bonita!']));await h('p 75 800');await h('p 50 800')})}
  // Lo que hace solo
  if(VIDA.dormido)return;
  if(solo>120000){VIDA.dormido=true;quieta('c '+CARAS.Dormido);quieta('l 230 100 15');quieta('m 262 500 0 200 220 600');return}
  if(solo>90000&&!VIDA.bostezo){VIDA.bostezo=true;quieta('c '+CARAS.Sorpresa);quieta('m 500 250 420 250 330 500');setTimeout(()=>{if(libreVida()&&!VIDA.dormido)quieta('c '+CARAS.Feliz)},1300);return}
  if(a>VIDA.parpadeo&&OJOS.includes(S.cara)){VIDA.parpadeo=a+2500+Math.random()*4000;const c=S.cara;quieta('c 0000099099'+c.slice(10));setTimeout(()=>{if(libreVida()&&S.cara===c)quieta('c '+c)},170)}
  if(solo>9000&&a>VIDA.mira+12000+Math.random()*9000){VIDA.mira=a;quieta(pct(azar([30,40,60,70]),260));setTimeout(()=>{if(libreVida()&&!VIDA.ocupado&&Date.now()-S.uso>4000){VIDA.mira=Date.now();quieta(pct(50,260))}},1700)}
},250);
addEventListener('pointerdown',()=>{S.uso=Date.now();if(VIDA.dormido&&pulso){VIDA.dormido=VIDA.bostezo=false;quieta('c '+CARAS.Feliz);quieta('l '+TINTE[PERFIL.color||'amarillo'])}},true);

/* ================= Manejar inclinando el teléfono ================= */
// El dedo en la palanca es el freno de seguridad: al soltarla, Charlie se detiene.
const VOLANTE={on:false,b:null,g:null,cero:null};
function inclinado(e){if(e.beta==null)return;VOLANTE.b=e.beta;VOLANTE.g=e.gamma}
function volante(){                                    // regresa [x, y] entre -1 y 1, según cuánto cambió desde que puso el dedo
  if(VOLANTE.b==null)return[0,0];
  VOLANTE.cero=VOLANTE.cero||[VOLANTE.b,VOLANTE.g];
  const b=VOLANTE.b-VOLANTE.cero[0],g=VOLANTE.g-VOLANTE.cero[1],r=((screen.orientation&&screen.orientation.angle)??window.orientation??0);
  const[x,y]=r===90?[b,g]:r===270||r===-90?[-b,-g]:[g,-b],z=n=>{n=Math.max(-1,Math.min(1,n/25));return Math.abs(n)<.2?0:n};
  return[z(x),z(y)];
}
function ponVolante(si){VOLANTE.on=si;VOLANTE.b=VOLANTE.cero=null;$('#volante').setAttribute('aria-pressed',si);removeEventListener('deviceorientation',inclinado);if(si)addEventListener('deviceorientation',inclinado)}
$('#volante').onclick=async()=>{
  if(VOLANTE.on)return ponVolante(false);
  try{if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')return aviso('Para usar el volante, permite el acceso al movimiento del teléfono.')}
  catch(_){return aviso('Este navegador no deja usar el movimiento del teléfono.')}
  ponVolante(true);setTimeout(()=>{if(VOLANTE.on)aviso('')},7000);aviso('Deja el dedo en la palanca amarilla e inclina el teléfono para manejar. Al soltar, Charlie se detiene.');
  setTimeout(()=>{if(VOLANTE.on&&VOLANTE.b==null){ponVolante(false);aviso('Este teléfono no avisa cuando lo inclinas. Usa la palanca con el dedo.')}},1500);
};

/* ================= Lanzador del brazo derecho ================= */
let balas=2,lanzando=false;
const pintaBalas=()=>{$('#lanza').textContent=balas?'🎯'+balas:'🎯↻';$('#lanza').hidden=A.lan==='0'};
// El motor va y viene entre dos topes (124° y 236°, con el centro en 180°). Cada tope suelta una bala.
async function gatillo(lado){
  const donde=()=>{const a=((S.motores[A.lan]??180)%360+360)%360;return a>90&&a<270?a:180};
  pide(`g ${A.lan} ${Math.round(180+lado*70-donde())} 700`).catch(()=>{});
  await espera(650);                                   // ya topó: regresa al centro en vez de seguir empujando
  const g=Math.round(180-donde());await pide(`g ${A.lan} ${g||1} 400`);
}
// Antes de lanzar, Charlie levanta la mano que ve y revisa que no haya nadie enfrente. Regresa false si no lanzó.
async function lanza(di,sigue=()=>true){
  if(A.lan==='0'){await di('El lanzador está apagado en Ajustes.');return false}
  if(lanzando)return false;lanzando=true;
  try{
    if(!balas){balas=2;pintaBalas();await di('Ya no tengo balas. Ponme dos y vuelve a tocar el botón.');return false}
    await pide('p 100 1000');let cerca=2000;for(let i=0;i<5&&sigue();i++){await espera(130);if(S.dist>=0)cerca=Math.min(cerca,S.dist)}
    if(!sigue())return false;
    if(cerca<600){haz(ERROR);await di('¡Alto! Hay alguien o algo muy cerca. Hazte a un lado.');if(sigue())await pide('p 50 900');return false}
    await pide('p 0 1000');if(!sigue())return false;
    await pide('m 660 120 0 120 660 120 0 120 988 250');if(!sigue())return false;
    const lado=balas===2?1:-1;balas--;pintaBalas();await gatillo(lado);return true;
  }finally{lanzando=false}
}
$('#lanza').onclick=async()=>{
  if(!pulso)return aviso('Primero toca Conectar.');
  corta();const yo=turno,va=()=>yo===turno&&!!pulso;
  try{if(await lanza(t=>habla(t,va),va)&&va()){haz('c '+CARAS.Guiño);await pide('p 50 900')}}catch(_){}
};
Object.assign(T,{lanza:{c:'mov',n:'Lanzar una bala',f:{},d:{}}});
Object.assign(JUEGOS,{blanco:{e:'🎯',n:'Tiro al blanco',f:async J=>{
  let p=0;await J.di('Pon un vaso de papel a un metro, y todos detrás de mí. Yo apunto y tú me dices cuándo.');
  for(;;){
    J.marcador(`Puntos: ${p} · Balas: ${balas}`);
    const r=await J.elige([['i','◀ Izquierda'],['d','Derecha ▶'],['l',balas?'🎯 ¡Lanza!':'↻ Ya puse balas','#ffc800'],['f','Terminar']],0,false);
    if(r==='f')break;
    if(r!=='l'){await J.haz(giro(r==='i'?-8:8,120));continue}
    if(!balas){balas=2;pintaBalas();await J.di('¡Listo para lanzar!');continue}
    if(!await lanza(J.di,J.sigue)){J.vivo();continue}
    J.vivo();J.marcador('¿Le dio?');const si=await J.elige([['s','¡Sí, le dio!','#6fdc9a'],['n','No le dio']]);
    if(si==='s'){p++;await J.di('¡En el blanco!');await festeja(J)}else await J.di(azar(['¡Casi! Otra vez.','Muéveme un poquito y lo intento de nuevo.']));
  }
  await J.haz(pct(50));await J.di(p?`¡Hicimos ${p} ${p===1?'punto':'puntos'}! Buen equipo.`:'¡Buen intento! La próxima le damos.')}}});
agregaCartas(['blanco']);
$('#a-lan').value=A.lan;$('#a-lan').onchange=()=>{A.lan=$('#a-lan').value;guarda('ajustes',A);pintaBalas()};
pintaBalas();

/* ================= Datos del niño ================= */
$('#v-mes').append(...['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'].map((m,i)=>el('option',{value:i+1},m)));
$('#v-dia').append(...Array.from({length:31},(_,i)=>el('option',{value:i+1},String(i+1))));
$('#v-color').append(...COLORES.map(c=>el('option',{value:c},c[0].toUpperCase()+c.slice(1))));
for(const[k,i]of[['dia','#v-dia'],['mes','#v-mes'],['color','#v-color']]){$(i).value=PERFIL[k];$(i).onchange=()=>{PERFIL[k]=$(i).value;guardaPerfil();if(k==='color'&&pulso&&PERFIL.color)haz('l '+TINTE[PERFIL.color])}}
for(const[k,i]of[['lee','#v-lee'],['vivo','#v-vivo']]){$(i).checked=V[k]!==false;$(i).onchange=()=>{V[k]=$(i).checked;guarda('voz',V)}}
pintaEstrellas();
