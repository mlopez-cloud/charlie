'use strict';
const SERV='c5f50001-8280-46da-89f4-6d8051e4aeef',CANAL='c5f50002-8280-46da-89f4-6d8051e4aeef';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const espera=ms=>new Promise(f=>setTimeout(f,ms));
function el(tag,at={},...hijos){
  const e=document.createElement(tag);
  for(const k in at){
    if(k==='class')e.className=at[k];
    else if(k.startsWith('on'))e[k]=at[k];
    else if(k.startsWith('aria-'))e.setAttribute(k,at[k]);
    else if(at[k]!==false)e.setAttribute(k,at[k]===true?'':at[k]);
  }
  e.append(...hijos.filter(x=>x!=null));
  return e;
}
const lee=(k,d)=>{try{return JSON.parse(localStorage.getItem('charlie.'+k))??d}catch(_){return d}};
const guarda=(k,v)=>{try{localStorage.setItem('charlie.'+k,JSON.stringify(v));return true}catch(_){return false}};

/* ---------- Bluetooth ---------- */
let canal=null,aparato=null,pulso=null,resto='',num=0,dec=null,listo=null,fila=Promise.resolve();
const pend=new Map(),S={dist:2000,color:'nada',derecho:100,motores:{}};
function estado(t){$('#estado').textContent=t}
function aviso(t){$('#aviso').textContent=t;$('#aviso').hidden=!t;if(t)scrollTo({top:0,behavior:'smooth'})}
// Una escritura a la vez: Bluetooth no acepta dos al mismo tiempo.
function manda(b){
  const u=new Uint8Array(b),x=fila.then(()=>{
    if(!canal)throw new Error('sin conexión');
    return canal.writeValueWithResponse?canal.writeValueWithResponse(u):canal.writeValue(u);
  });
  fila=x.catch(()=>{});
  return x;
}
const linea=t=>{const c=/ c (\d{25})$/.exec(t);if(c)rostro(c[1]);if(!S.solo&&t!=='P'){S.uso=Date.now();if(c)S.cara=c[1]}return manda([6,...new TextEncoder().encode(t+'\n')])};
const rostro=c=>{const r=$('#rostro');if(!r.children.length)r.append(...[...c].map(()=>el('i')));[...c].forEach((x,i)=>r.children[i].className=x>'0'?'x':'')};   // copia en pantalla la cara del robot
const u32=n=>[n&255,n>>8&255,n>>16&255,n>>>24&255];
// Manda una orden y espera a que Charlie avise que la terminó.
function pide(orden,ms=15000){
  if(!canal||!pulso){aviso('Primero toca Conectar.');return Promise.reject(new Error('sin conexión'))}
  graba(orden);
  const n=++num;
  return new Promise((si,no)=>{
    const r=setTimeout(()=>{pend.delete(n);no(new Error('Charlie no respondió'))},ms);
    const fin=f=>x=>{clearTimeout(r);pend.delete(n);f(x)};
    pend.set(n,{si:fin(si),no:fin(no)});
    linea(n+' '+orden).catch(fin(no));
  });
}
const haz=(o,ms)=>pide(o,ms).catch(()=>{});
function llega(e){
  const v=e.target.value,b=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);
  if(b[0]===1&&dec){
    resto+=dec.decode(b.slice(1),{stream:true});
    let i;while((i=resto.indexOf('\n'))>=0){recibe(resto.slice(0,i).trim());resto=resto.slice(i+1)}
  }else if(b[0]===0&&pulso&&!(b[1]&64))perdido();      // el programa del robot terminó
}
function recibe(l){
  const p=l.split(' ');
  if(p[0]==='f'){const x=pend.get(+p[1]);if(x)x.si()}
  else if(p[0]==='T')sensores(p);
  else if(p[0]==='listo'){if(listo)listo(p)}
  else if(p[0]==='ladeado'){detenProg();if(pulso)haz('s');aviso('Charlie se detuvo porque está ladeado. Ponlo derecho. Si ya lo está, apaga y prende a Charlie, y vuelve a conectarlo.')}
  else if(p[0]==='error'){
    if(l.includes('cable')){perdido();aviso('Se soltó un cable de Charlie. Conéctalo y vuelve a tocar Conectar.')}
    else aviso('Charlie no entendió una orden.');
  }
  else if(l.includes('Error'))aviso('Falla en Charlie: '+l);
}
const ocupa=si=>document.body.classList.toggle('ocupado',si);   // mientras se conecta, nada más responde
function limpia(){
  ocupa(false);
  paraCinta();
  clearInterval(pulso);pulso=null;canal=null;S.pila='';$('#pila').textContent='';detenProg();
  for(const x of [...pend.values()])x.no(new Error('sin conexión'));
  $('#con').hidden=false;$('#con').disabled=false;$('#alto').hidden=true;$('#guia').hidden=false;
}
function perdido(){
  if(!canal)return;
  limpia();estado('Se perdió la conexión');aviso('Charlie se desconectó. Toca Conectar para volver a jugar.');
  try{aparato.gatt.disconnect()}catch(_){}
}
$('#con').onclick=async()=>{
  despiertaVoz();
  aviso('');
  if(!navigator.bluetooth)return aviso('Este navegador no permite Bluetooth. Abre esta página en la app Bluefy.');
  $('#con').disabled=true;
  if(aparato)try{aparato.gatt.disconnect()}catch(_){}
  let d,conocido=aparato;
  try{d=conocido||await navigator.bluetooth.requestDevice({filters:[{services:[SERV]}]})}
  catch(_){$('#con').disabled=false;return aviso('No elegiste a Charlie. Si no aparece, presiona una vez su botón del centro y toca Conectar otra vez.')}
  try{
    if(aparato!==d)d.addEventListener('gattserverdisconnected',()=>{if(aparato===d)perdido()});
    aparato=d;ocupa(true);estado('Conectando…');
    const g=await Promise.race([d.gatt.connect(),espera(conocido?7000:20000).then(()=>{throw new Error('no lo encontré cerca')})]);
    canal=await(await g.getPrimaryService(SERV)).getCharacteristic(CANAL);
    canal.addEventListener('characteristicvaluechanged',llega);
    await canal.startNotifications();
    const p=Uint8Array.from(atob(PROGRAMA),c=>c.charCodeAt(0));
    dec=new TextDecoder();
    const arranca=ms=>new Promise((si,no)=>{resto='';listo=si;setTimeout(()=>no(new Error('Charlie no respondió')),ms);manda([1,0]).catch(no)});
    await manda([0]);await espera(400);
    // Si Charlie ya guarda esta misma versión, empieza de una vez.
    let h=await arranca(2500).catch(()=>null);
    if(!h||h[4]!==VERSION){
    await manda([0]).catch(()=>{});await espera(500);
    await manda([3,...u32(0)]);
    for(let i=0;i<p.length;i+=150){
      estado('Preparando… '+Math.round(100*i/p.length)+'%');
      await manda([4,...u32(i),...p.slice(i,i+150)]);
    }
    await manda([3,...u32(p.length)]);
    h=await arranca(8000);
    }
    S.t=Date.now();
    pulso=setInterval(()=>Date.now()-S.t>4500?perdido():linea('P').catch(()=>{}),1000);
    await linea('P');await configura();await pide('v '+$('#vol').value);
    estado('Acomodando los brazos…');await topes();
    ocupa(false);$('#guia').hidden=true;$('#con').hidden=true;$('#con').disabled=false;$('#alto').hidden=false;estado('Conectado');
    despierta();
    S.uso=Date.now();S.cara=CARAS.Feliz;saludo().catch(()=>{});
    const f=[];
    if(h[2]==='0')f.push('los ojos');
    if(h[3]==='0')f.push('el sensor de color');
    for(const k of['der','izq','bra'])if(!h[1].includes(A[k]))f.push('el motor '+A[k]);
    if(f.length)aviso('Charlie no encuentra '+f.join(', ')+'. Revisa los cables.');
  }catch(e){
    const m=e&&e.message||String(e);
    limpia();try{d.gatt.disconnect()}catch(_){}
    aparato=null;estado('Sin conexión');aviso('No se pudo conectar: '+m+'. Revisa que Charlie esté prendido y toca Conectar otra vez.');
  }
};
$('#alto').onclick=()=>{detenProg();haz('s')};
$('#aviso').onclick=()=>aviso('');

/* ---------- Ajustes ---------- */
const A=Object.assign({der:'A',izq:'C',bra:'D',inv:false,gir:false,pan:'1',fre:'0',lan:'B'},lee('ajustes',{}));
async function configura(){const s=A.inv?-1:1;await pide(`k ${A.der} ${s} ${A.izq} ${-s} ${A.bra}`);await pide('r '+A.pan);await pide('e '+A.fre)}
const topes=()=>pide('h',20000);               // Charlie busca hasta dónde llegan sus brazos
for(const k of['der','izq','bra'])for(const p of'ABCDEF')$('#a-'+k).append(el('option',{value:p},'Conector '+p));
for(const k of['der','izq','bra','pan','fre','inv','gir']){
  const x=$('#a-'+k),c=x.type==='checkbox';
  if(c)x.checked=A[k];else x.value=A[k];
  x.onchange=()=>{A[k]=c?x.checked:x.value;guarda('ajustes',A);if(pulso)configura().then(()=>k==='bra'&&topes()).catch(()=>{})};
}
for(const p of'ABCDEF')$('#a-prueba').append(el('button',{onclick:()=>haz(`g ${p} 40 200`).then(()=>pulso&&haz(`g ${p} -40 200`))},'Motor '+p));

/* ---------- Control ---------- */
const CARAS={Feliz:'0000009090000009000909990',Corazón:'0909099999999990999000900',Triste:'0000009090000000999090009',Sorpresa:'0909000000009000909000900',
  Guiño:'0000099090000009000909990',Enojado:'9000909090000000999090009',Dormido:'0000099099000000999000000',Estrella:'0090009990999990999009090'};
const NOTAS={Do:523,Re:587,Mi:659,Fa:698,Sol:784,La:880,Si:988,'Do agudo':1047};
const COLORES=['rojo','amarillo','verde','azul','blanco'],BAILES={cucaracha:'La cucaracha',estrellita:'Estrellita',navidad:'Navidad'};
function camina(d,i,vel,seg){                          // d, i: 1 adelante, -1 atrás
  const g=A.gir&&d!==i?-8:8;
  return`w ${Math.round(d*vel*g)} ${Math.round(i*vel*g)} ${Math.round(seg*1000)}`;
}
for(const b of $$('[data-w]')){
  const[d,i]=b.dataset.w.split(',').map(Number);let r=null;
  const paso=()=>haz(camina(d,i,+$('#vel').value,.6));
  const suelta=()=>{if(r){clearInterval(r);r=null;if(pulso)haz('w 0 0 0')}};
  b.onpointerdown=e=>{
    e.preventDefault();if(r)return;
    if(!pulso)return aviso('Primero toca Conectar.');
    corta();try{b.setPointerCapture(e.pointerId)}catch(_){}
    paso();r=setInterval(()=>pulso?paso():suelta(),250);
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=suelta;
  b.oncontextmenu=e=>e.preventDefault();
}
/* ---------- Jugar ---------- */
// Mientras se sostiene, repite la orden. Cada una dura poco: si algo falla, Charlie se detiene solo.
function sostiene(arranca,orden,alto){
  let activo=0,vez=0;                                  // cada toque lleva su número: un toque nuevo termina el ciclo anterior
  return{si:async()=>{
    if(activo)return;
    if(!pulso){aviso('Primero toca Conectar.');return}
    const yo=activo=++vez;arranca&&arranca();
    try{while(activo===yo&&pulso){const o=orden();graba(o);await linea('0 '+o);await espera(90)}}catch(_){}
    if(activo&&activo!==yo)return;
    activo=0;graba(alto);if(pulso)linea('0 '+alto).catch(()=>{});
  },no:()=>{activo=0}};
}
let jv=30,jx=0,jy=0,bailando=false,ojosOn=false,jb=0,js=0;
for(const b of $$('#jvel button'))b.onclick=()=>{jv=+b.dataset.v;$$('#jvel button').forEach(x=>x.setAttribute('aria-pressed',x===b))};
{
  const caja=$('#palanca'),bola=$('#bola');let dedo=null;
  const lim=x=>Math.max(-1,Math.min(1,x));
  const m=sostiene(corta,()=>{if(VOLANTE.on){[jx,jy]=volante();const R=caja.clientWidth*.36;bola.style.transform=`translate(${jx*R}px,${-jy*R}px)`}const g=A.gir?-1:1;return`w ${Math.round(lim(jy-jx*g*.7)*jv*8)} ${Math.round(lim(jy+jx*g*.7)*jv*8)} 500`},'w 0 0 0');
  const lleva=e=>{
    if(VOLANTE.on)return;
    const r=caja.getBoundingClientRect(),R=r.width*.36;
    let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const h=Math.hypot(x,y);
    if(h>R){x*=R/h;y*=R/h}
    bola.style.transform=`translate(${x}px,${y}px)`;
    jx=Math.abs(x/R)<.18?0:x/R;jy=Math.abs(y/R)<.18?0:-y/R;
  };
  const suelta=e=>{if(e.pointerId!==dedo)return;dedo=null;VOLANTE.cero=null;jx=jy=0;bola.style.transform='';m.no()};
  caja.onpointerdown=e=>{e.preventDefault();if(dedo!==null)return;dedo=e.pointerId;try{caja.setPointerCapture(dedo)}catch(_){}lleva(e);m.si()};
  caja.onpointermove=e=>{if(e.pointerId===dedo)lleva(e)};
  caja.onpointerup=caja.onpointercancel=caja.onlostpointercapture=suelta;
}
for(const b of $$('[data-a]')){
  const m=sostiene(corta,()=>`a ${b.dataset.a*(jv>30?700:400)} 500`,'a 0 0');
  b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}m.si()};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=m.no;
}
$('#p-jugar').oncontextmenu=e=>e.preventDefault();
// Los botones responden al tocar, aunque otro dedo esté en la palanca.
const toca=(id,f)=>{const b=$(id);b.onpointerdown=e=>{e.preventDefault();b.dataset.ya=1;f()};b.onclick=()=>{if(b.dataset.ya)delete b.dataset.ya;else f()}};
toca('#jbaila',async()=>{
  if(bailando){detenProg();return haz('s')}
  corta();
  bailando=true;await haz('b '+Object.keys(BAILES)[jb++%3],90000);bailando=false;
});
toca('#jsaluda',async()=>{corta();haz('c '+CARAS.Feliz);haz('n 784 250');const yo=turno;for(const g of[100,65,100,65,50]){if(yo!==turno)return;try{await pide(`p ${g} 900`)}catch(_){return}}});
toca('#jluz',()=>{ojosOn=!ojosOn;haz('o '+(ojosOn?'100 100 100 100':'0 0 0 0'));haz(`l ${Math.random()*360|0} 100 100`)});
toca('#jsuena',async()=>{for(const n of[[523,659,784],[784,523],[1047,880,1047],[330,262]][js++%4])await haz(`n ${n} 130`)});

const botones=(sel,f)=>$$(sel).forEach(b=>b.onclick=()=>{corta();f(b)});
botones('[data-pz]',b=>haz(`p ${b.dataset.pz} 700`));
botones('[data-b]',b=>haz('b '+b.dataset.b,90000));
botones('[data-o]',b=>haz('o '+b.dataset.o));
$('#saluda').onclick=()=>ejecuta(EJEMPLOS.Saludar);
$('#vel').oninput=()=>$('#velt').value=$('#vel').value+'%';
$('#vol').oninput=()=>$('#volt').value=$('#vol').value+'%';
$('#vol').onchange=()=>{if(pulso)haz('v '+$('#vol').value)};
const mini=c=>el('span',{class:'mini','aria-hidden':'true'},...[...c].map(x=>el('i',{class:x>'0'?'x':''})));
for(const n in CARAS)$('#caras').append(el('button',{class:'cara',onclick:()=>haz('c '+CARAS[n])},mini(CARAS[n]),n));
for(const n of['Feliz','Sorpresa','Corazón','Enojado'])$('#jcaras').append(el('button',{'aria-label':'Cara '+n,onclick:()=>haz('c '+CARAS[n])},mini(CARAS[n])));
for(const n in NOTAS)$('#piano').append(el('button',{class:'exp',onclick:()=>haz(`n ${NOTAS[n]} 300`)},n));
function rejilla(caja,ini,cambia){
  let v=[...ini];
  const pinta=()=>[...caja.children].forEach((b,i)=>b.setAttribute('aria-pressed',v[i]>'0'));
  for(let i=0;i<25;i++)caja.append(el('button',{type:'button','aria-label':`Punto fila ${1+(i/5|0)}, columna ${1+i%5}`,
    onclick:()=>{v[i]=v[i]>'0'?'0':'9';pinta();cambia(v.join(''))}}));
  pinta();
  return x=>{v=[...x];pinta();cambia(x)};
}
const ponDib=rejilla($('#dib'),'0'.repeat(25),x=>haz('c '+x));
$('#dibb').onclick=()=>ponDib('0'.repeat(25));
$('#dibt').onclick=()=>ponDib('9'.repeat(25));
const llano=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^\x21-\x7e]+/g,' ').trim().slice(0,30);
const texto=t=>{const x=llano(t);return x?pide('t '+x,30000):Promise.resolve()};
$('#txtb').onclick=()=>texto($('#txt').value||'HOLA').catch(()=>{});
function luz(h){
  const[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),M=Math.max(r,g,b),d=M-Math.min(r,g,b);
  const t=!d?0:M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;
  return`l ${Math.round(t*60)%360} ${M?Math.round(100*d/M):0} ${Math.round(100*M)}`;
}
$('#luz').onchange=()=>haz(luz($('#luz').value));

/* ---------- Sensores ---------- */
const MUESTRA={rojo:'#d92525',amarillo:'#ffd21f',verde:'#1c9a4b',azul:'#1d5fd1',blanco:'#fff',nada:'#94a3b8'};
function sensores(p){
  S.t=Date.now();S.dist=+p[1];
  // La piel también se ve roja, pero refleja poca luz: medido, palma 4 a 30 y objeto rojo unos 40.
  // El verde claro lo llama amarillo: medido, amarillo con tono 35 y verde con tono 80.
  S.color=p[2]==='rojo'&&+p[5]<33?'piel':p[2]==='amarillo'&&+p[3]>57?'verde':p[2];S.derecho=+p[6];S.mv=+p[7];S.motores={};
  if(p[8]&&p[8]!=='-')for(const x of p[8].split(','))S.motores[x[0]]=+x.slice(1);
  if(+p[9])S.sacT=Date.now();
  if(p[10]&&p[10]!=='-')S.btnT=Date.now();
  S.rumbo=+p[11]||0;
  const pila=S.mv>7700?'Llena':S.mv>7200?'Bien':S.mv>6800?'Baja':'Cárgalo';
  if(pila!==S.pila){S.pila=pila;$('#pila').textContent='🔋 '+pila}
  if($('#p-sensores').hidden)return;
  const ve=S.dist>=0&&S.dist<2000;
  $('#d-dist').textContent=S.dist<0?'Sin sensor':ve?Math.round(S.dist/10)+' cm':'Nada cerca';
  $('#dbar').style.width=(ve?Math.max(3,100-S.dist/20):0)+'%';
  $('#d-color').textContent=S.color==='-'?'Sin sensor':S.color[0].toUpperCase()+S.color.slice(1);
  $('#muestra').style.background=MUESTRA[S.color]||'#94a3b8';
  $('#d-incl').textContent=S.derecho<82?'Ladeado':'Derecho';
  $('#d-bat').textContent=pila;
  $('#d-mv').textContent=(S.mv/1000).toFixed(1)+' voltios';
  $('#d-mot').replaceChildren(...Object.entries(S.motores).map(([k,v])=>el('div',{class:'dato'},
    el('div',{},'Motor '+k,el('small',{},{[A.der]:'Pierna derecha',[A.izq]:'Pierna izquierda',[A.bra]:'Brazos y cabeza'}[k]||'Sin asignar')),el('b',{},v+'°'))));
}

/* ---------- Bloques ---------- */
const sel=o=>({k:'sel',o}),nu=(min,max,paso,u)=>({k:'num',min,max,paso,u});
const iguales=l=>Object.fromEntries(l.map(c=>[c,c]));
const cond={si:sel({cerca:'ve algo a menos de',lejos:'no ve nada a menos de',color:'ve el color',sacude:'lo sacuden',boton:'aprietan su botón',ladeado:'está ladeado',derecho:'está derecho',suerte:'cae águila (al azar)'}),
  cm:{...nu(3,150,1,'cm'),ver:v=>v.si==='cerca'||v.si==='lejos'},col:{...sel(iguales(COLORES)),ver:v=>v.si==='color'}};
const cd={si:'cerca',cm:15,col:'verde'};
const T={                                             // c: categoría, n: nombre, f: campos, d: valores, h/e: listas de adentro
  camina:{c:'mov',n:'Caminar',f:{dir:sel({a:'adelante',b:'atrás'}),seg:nu(.2,10,.1,'s'),vel:nu(10,80,5,'%')},d:{dir:'a',seg:1,vel:30}},
  gira:{c:'mov',n:'Girar',f:{dir:sel({i:'a la izquierda',d:'a la derecha'}),seg:nu(.2,10,.1,'s'),vel:nu(10,80,5,'%')},d:{dir:'d',seg:1,vel:30}},
  exacto:{c:'mov',n:'Giro exacto',f:{gr:nu(-720,720,5,'°'),vel:nu(10,60,5,'%')},d:{gr:90,vel:25}},
  camhasta:{c:'mov',n:'Caminar hasta que',f:{...cond,vel:nu(10,60,5,'%')},d:{...cd,vel:30}},
  brazos:{c:'mov',n:'Mover brazos',f:{pos:sel({izq:'sube el izquierdo',der:'sube el derecho',medio:'los dos en medio'}),vel:nu(10,100,10,'%')},d:{pos:'izq',vel:70}},
  motor:{c:'mov',n:'Mover motor',f:{p:sel(iguales([...'ABCDEF'])),gr:nu(-720,720,5,'°'),vel:nu(10,100,10,'%')},d:{p:'B',gr:90,vel:40}},
  baile:{c:'mov',n:'Bailar',f:{b:sel(BAILES)},d:{b:'cucaracha'}},
  habla:{c:'exp',n:'Decir',f:{x:{k:'txt'}},d:{x:'¡Hola!'}},
  cara:{c:'exp',n:'Poner cara',f:{x:sel(iguales(Object.keys(CARAS)))},d:{x:'Feliz'}},
  dibujo:{c:'exp',n:'Mostrar dibujo',f:{x:{k:'dib'}},d:{x:CARAS.Feliz}},
  texto:{c:'exp',n:'Escribir',f:{x:{k:'txt'}},d:{x:'HOLA'}},
  nota:{c:'exp',n:'Tocar nota',f:{x:sel(iguales(Object.keys(NOTAS))),seg:nu(.1,4,.1,'s')},d:{x:'Do',seg:.3}},
  luz:{c:'exp',n:'Luz del botón',f:{x:{k:'col'}},d:{x:'#00a0ff'}},
  ojos:{c:'exp',n:'Luz de los ojos',f:{x:sel({'100 100 100 100':'prendida','100 0 100 0':'guiño','0 0 0 0':'apagada'})},d:{x:'100 100 100 100'}},
  espera:{c:'con',n:'Esperar',f:{seg:nu(.1,60,.1,'s')},d:{seg:1}},
  repite:{c:'con',n:'Repetir',f:{n:nu(1,100,1,'veces')},d:{n:3},h:1},
  siempre:{c:'con',n:'Repetir siempre',f:{},d:{},h:1},
  si:{c:'sen',n:'Si',f:cond,d:cd,h:1,e:1},
  hasta:{c:'sen',n:'Esperar hasta que',f:cond,d:cd}
};
const CATS={mov:'Movimiento',exp:'Caras, sonidos y luces',con:'Control',sen:'Sensores'};
const nuevo=(t,v={},h=[],e=[])=>{const b={t,v:{...T[t].d,...v}};if(T[t].h)b.h=h;if(T[t].e)b.e=e;return b};
const EJEMPLOS={
  Saludar:[nuevo('cara'),nuevo('nota',{x:'Do',seg:.2}),nuevo('nota',{x:'Mi',seg:.2}),nuevo('nota',{x:'Sol',seg:.3}),
    nuevo('brazos'),nuevo('brazos',{pos:'der'}),nuevo('brazos'),nuevo('brazos',{pos:'medio'})],
  'Semáforo de colores':[nuevo('siempre',{},[
    nuevo('si',{si:'color',col:'verde'},[nuevo('cara'),nuevo('camina',{seg:.6})]),
    nuevo('si',{si:'color',col:'rojo'},[nuevo('cara',{x:'Enojado'}),nuevo('nota',{x:'Do',seg:.4})]),
    nuevo('si',{si:'color',col:'azul'},[nuevo('baile')])])],
  Explorador:[nuevo('habla',{x:'¡Voy a explorar!'}),nuevo('siempre',{},[nuevo('camhasta',{si:'cerca',cm:30}),nuevo('cara',{x:'Sorpresa'}),nuevo('camina',{dir:'b',seg:.5}),nuevo('exacto',{gr:120}),nuevo('cara')])],
  Guardián:[nuevo('siempre',{},[nuevo('cara',{x:'Dormido'}),nuevo('hasta',{si:'cerca',cm:20}),nuevo('cara',{x:'Sorpresa'}),
    nuevo('nota',{x:'Do agudo',seg:.3}),nuevo('camina',{dir:'b',seg:.7}),nuevo('hasta',{si:'lejos',cm:30})])]
};
const copia=x=>JSON.parse(JSON.stringify(x));
// Un valor que no corresponde al campo se cambia por el normal.
const sano=(t,v)=>Object.fromEntries(Object.entries(t.f).map(([k,f])=>{
  const x=v[k],ok=f.k==='sel'?typeof x==='string'&&Object.hasOwn(f.o,x):f.k==='num'?typeof x==='number'&&x>=f.min&&x<=f.max:
    typeof x==='string'&&(f.k==='dib'?/^\d{25}$/.test(x):f.k==='col'?/^#[0-9a-f]{6}$/i.test(x):x.length<=30);
  return[k,ok?x:t.d[k]];
}));
// Descarta lo que no reconozca, para que un programa dañado no trabe la página.
const revisa=l=>(Array.isArray(l)?l:[]).filter(b=>b&&Object.hasOwn(T,b.t)).map(b=>nuevo(b.t,sano(T[b.t],b.v||{}),revisa(b.h),revisa(b.e)));
let prog=revisa(lee('actual',EJEMPLOS.Saludar)),nombre=String(lee('nombre','Saludar')),abierto=null;
const vistas=new Map();
function cambia(){guarda('actual',prog);guarda('nombre',nombre)}
function campo(b,k,f){
  const v=b.v,pon=x=>{v[k]=x;cambia()},et={'aria-label':T[b.t].n+': '+({seg:'segundos',vel:'velocidad',dir:'dirección',gr:'grados',si:'condición',cm:'centímetros',col:'color'}[k]||'valor')};
  if(f.k==='sel'){
    const s=el('select',{...et,onchange:()=>{pon(s.value);if(k==='si')pinta()}},...Object.entries(f.o).map(([a,n])=>el('option',{value:a},n)));
    s.value=v[k];return s;
  }
  if(f.k==='num'){
    const i=el('input',{...et,type:'number',min:f.min,max:f.max,step:f.paso,value:v[k],inputmode:f.min<0?'text':'decimal',onchange:()=>{
      const x=parseFloat(i.value);i.value=Math.min(f.max,Math.max(f.min,isNaN(x)?T[b.t].d[k]:x));pon(+i.value)}});
    return el('label',{},i,' '+f.u);
  }
  if(f.k==='txt'){const i=el('input',{...et,type:'text',maxlength:30,value:v[k],oninput:()=>pon(i.value)});return i}
  if(f.k==='col'){const i=el('input',{...et,type:'color',value:v[k],oninput:()=>pon(i.value)});return i}
  const c=el('div',{class:'punto'});rejilla(c,v[k],pon);return c;
}
function bloque(b,l){
  const t=T[b.t],i=l.indexOf(b),d=el('div',{class:'bl '+t.c}),listoya=()=>{corta();cambia();pinta()};
  vistas.set(b,d);
  const mueve=n=>{l.splice(i,1);l.splice(i+n,0,b);listoya()};
  d.append(el('div',{class:'cab'},el('strong',{},t.n),
    ...Object.entries(t.f).filter(([,f])=>!f.ver||f.ver(b.v)).map(([k,f])=>campo(b,k,f)),
    el('button',{class:'mas','aria-label':'Opciones de '+t.n,'aria-expanded':abierto===b,onclick:()=>{abierto=abierto===b?null:b;pinta()}},'⋯')));
  if(abierto===b)d.append(el('div',{class:'acc'},
    el('button',{disabled:i===0,onclick:()=>mueve(-1)},'Subir'),el('button',{disabled:i===l.length-1,onclick:()=>mueve(1)},'Bajar'),
    el('button',{onclick:()=>{l.splice(i+1,0,...revisa([copia(b)]));listoya()}},'Copiar'),el('button',{onclick:()=>{l.splice(i,1);listoya()}},'Quitar')));
  if(t.h)d.append(lista(b.h,'Agregar adentro'));
  if(t.e)d.append(el('p',{},'Si no:'),lista(b.e,'Agregar aquí'));
  return d;
}
function lista(l,txt){return el('div',{class:'lista'},...l.map(b=>bloque(b,l)),el('button',{class:'agrega',onclick:()=>elige(l)},'+ '+txt))}
function pinta(){vistas.clear();$('#prog').replaceChildren(...lista(prog,'Agregar bloque').childNodes);$('#pnom').textContent=nombre||'Programa nuevo'}
function hoja(...x){$('#hoja>div').replaceChildren(...x,el('button',{style:'width:100%;margin-top:16px',onclick:cierra},'Cerrar'));$('#hoja').hidden=false;$('#hoja>div').scrollTop=0}
function cierra(){$('#hoja').hidden=true}
$('#hoja').onclick=e=>{if(e.target===$('#hoja'))cierra()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')cierra()});
function elige(l){
  hoja(...Object.entries(CATS).flatMap(([c,n])=>[el('h2',{},n),el('div',{class:'g g2'},
    ...Object.entries(T).filter(([,t])=>t.c===c).map(([k,t])=>el('button',{class:c,onclick:()=>{corta();l.push(nuevo(k));cambia();cierra();pinta()}},k==='si'?'Si… (condición)':t.n)))]));
}
function programas(nota=''){
  const g=lee('programas',{}),nombres=Object.keys(g);
  const i=el('input',{class:'txt',maxlength:40,value:nombre,placeholder:'Nombre del programa','aria-label':'Nombre del programa'});
  const m=el('p',{class:'nota',role:'status'},nota);
  const carga=(n,p)=>{corta();prog=revisa(copia(p));nombre=n;abierto=null;cambia();pinta();cierra()};
  const salva=()=>{
    const n=i.value.trim();if(!n){m.textContent='Escribe un nombre.';return}
    g[n]=prog;if(!guarda('programas',g)){m.textContent='Este teléfono no permitió guardarlo.';return}
    nombre=n;cambia();pinta();programas('Guardado en este teléfono.');
  };
  const renglon=n=>{
    let seguro=false;
    const q=el('button',{'aria-label':'Borrar '+n,onclick:()=>{if(!seguro){seguro=true;q.textContent='¿Borrar?';return}delete g[n];guarda('programas',g);programas('Borrado.')}},'Borrar');
    return el('div',{class:'fila'},el('button',{style:'flex:1;text-align:left',onclick:()=>carga(n,g[n])},n),q);
  };
  hoja(el('h2',{},'Guardar este programa'),el('div',{class:'fila'},i,el('button',{class:'sen',onclick:salva},'Guardar')),m,
    el('button',{style:'width:100%',onclick:async()=>{
      const u=location.origin+location.pathname+'#p='+encodeURIComponent(btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([nombre||'Programa',prog]))))),c=el('input',{class:'txt',readonly:true,value:u,'aria-label':'Enlace del programa'});
      m.replaceChildren('Copia este enlace y mándalo. Se abre en Bluefy.',c);
      try{if(navigator.share)await navigator.share({title:'Programa para Charlie',url:u});else{await navigator.clipboard.writeText(u);m.replaceChildren('Enlace copiado. Mándalo a quien quieras.',c)}}catch(_){c.select()}
    }},'Compartir este programa'),
    el('h2',{},'Mis programas'),nombres.length?el('div',{class:'g'},...nombres.map(renglon)):el('p',{class:'nota'},'Todavía no guardas ninguno.'),
    el('h2',{},'Empezar con'),el('div',{class:'g g2'},el('button',{onclick:()=>carga('',[])},'En blanco'),...Object.entries(EJEMPLOS).map(([n,p])=>el('button',{onclick:()=>carga(n,p)},n))));
}
$('#progs').onclick=()=>programas();

/* ---------- Ejecutar ---------- */
let turno=0,corriendo=false;
function apagaMarca(){$$('.activo').forEach(x=>x.classList.remove('activo'))}
function detenProg(){turno++;if(!corriendo)return;corriendo=false;$('#corre').textContent='▶ Ejecutar';apagaMarca();finJuego()}
// Lo mismo, y además Charlie suelta lo que estaba haciendo.
function corta(){const c=corriendo;detenProg();if(c&&pulso)haz('s')}
const cumple=v=>({cerca:S.dist>=0&&S.dist<v.cm*10,lejos:S.dist>=v.cm*10,color:S.color===v.col,ladeado:S.derecho<82,derecho:S.derecho>=82,sacude:v.si==='sacude'&&reciente('sacT'),boton:v.si==='boton'&&reciente('btnT'),suerte:Math.random()<.5})[v.si];
async function ejecuta(p){
  if(!pulso)return aviso('Primero toca Conectar.');
  corta();aviso('');
  const yo=++turno;corriendo=true;$('#corre').textContent='■ Detener programa';
  const vivo=()=>{if(yo!==turno)throw new Error('detenido')};
  const duerme=async ms=>{const f=Date.now()+ms;while(Date.now()<f){vivo();await espera(Math.min(50,f-Date.now()))}vivo()};
  const corre=async l=>{for(const b of l){vivo();apagaMarca();const c=vistas.get(b);if(c)c.classList.add('activo');await acc[b.t](b.v,b);vivo()}};
  const acc={
    camina:v=>{const x=v.dir==='a'?1:-1;return pide(camina(x,x,v.vel,v.seg))},
    gira:v=>{const x=v.dir==='i'?1:-1;return pide(camina(x,-x,v.vel,v.seg))},
    exacto:v=>v.gr?pide(giro(v.gr,v.vel*8),35000):null,
    camhasta:async v=>{
      if(['cerca','lejos'].includes(v.si))await pide('p 100 900');
      while(!cumple(v)){await linea('0 '+camina(1,1,v.vel,.4));await duerme(90)}
      await pide('w 0 0 0');
    },
    habla:async v=>{await habla(v.x,()=>yo===turno)},
    brazos:v=>pide(`p ${{izq:100,medio:50,der:0}[v.pos]??50} ${v.vel*10}`,40000),
    motor:v=>pide(`g ${v.p} ${Math.round(v.gr)} ${v.vel*10}`,25000),
    baile:v=>pide('b '+v.b,90000),
    cara:v=>pide('c '+CARAS[v.x]),
    dibujo:v=>pide('c '+v.x),
    texto:v=>texto(v.x),
    nota:v=>pide(`n ${NOTAS[v.x]} ${Math.round(v.seg*1000)}`),
    luz:v=>pide(luz(v.x)),
    ojos:v=>pide('o '+v.x),
    lanza:async()=>{await lanza(t=>habla(t,()=>yo===turno),()=>yo===turno)},
    espera:v=>duerme(v.seg*1000),
    repite:async(v,b)=>{for(let i=0;i<v.n;i++){await corre(b.h);await duerme(10)}},
    siempre:async(v,b)=>{for(;;){await corre(b.h);await duerme(50)}},
    si:(v,b)=>corre(cumple(v)?b.h:b.e),
    hasta:async v=>{while(!cumple(v))await duerme(50)}
  };
  try{await corre(p);if(yo===turno)detenProg()}
  catch(e){if(yo===turno){detenProg();if(pulso)haz('s');aviso('El programa se detuvo: '+e.message+'.')}}
}
$('#corre').onclick=()=>{
  if(corriendo){detenProg();haz('s')}
  else if(!prog.length)aviso('Agrega un bloque primero.');
  else{abierto=null;pinta();ejecuta(prog)}
};

/* ---------- Pestañas ---------- */
function pestana(p){
  for(const s of $$('main>section'))s.hidden=s.id!=='p-'+p;
  for(const b of $$('nav button'))b.setAttribute('aria-selected',b.dataset.p===p);
  document.body.classList.toggle('juega',p==='jugar');scrollTo(0,0);
}
$$('nav button').forEach(b=>b.onclick=()=>pestana(b.dataset.p));
pestana('jugar');pinta();
// Programa que llegó en un enlace compartido
if(location.hash.startsWith('#p=')){
  try{
    const[n,p]=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(decodeURIComponent(location.hash.slice(3))),c=>c.charCodeAt(0))));
    const nuevoProg=revisa(p),g=lee('programas',{});
    // El programa que estaba en pantalla no se pierde.
    if(prog.length&&![...Object.values(g),...Object.values(EJEMPLOS)].some(x=>JSON.stringify(revisa(x))===JSON.stringify(prog))){g['Anterior: '+(nombre||'sin nombre')]=prog;guarda('programas',g)}
    prog=nuevoProg;nombre=String(n).slice(0,40);cambia();pinta();pestana('programa');aviso('Abriste un programa compartido: '+nombre+'.');
  }catch(_){aviso('Ese enlace de programa está incompleto.')}
  history.replaceState(null,'',location.pathname+location.search);
}
// Modo niño
function modoNino(si){document.body.classList.toggle('nino',si);$('#a-nin').checked=si;guarda('nino',si);if(si)pestana('jugar')}
$('#a-nin').onchange=()=>modoNino($('#a-nin').checked);
{let r;const t=$('header h1');t.onpointerdown=()=>{r=setTimeout(()=>{if(document.body.classList.contains('nino')){modoNino(false);pestana('ajustes')}},3000)};t.onpointerup=t.onpointercancel=t.onpointerleave=()=>clearTimeout(r);t.oncontextmenu=e=>e.preventDefault()}
if(lee('nino',false))modoNino(true);
// La pantalla no se apaga mientras Charlie está conectado, si el navegador lo permite.
const despierta=async()=>{try{if(pulso&&document.visibilityState==='visible')await navigator.wakeLock.request('screen')}catch(_){}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(pulso){detenProg();linea('0 s').catch(()=>{})}}else{despierta();if(pulso)setTimeout(()=>{if(pulso&&Date.now()-S.t>2500)perdido()},2500)}});
setTimeout(()=>{if(!navigator.bluetooth)aviso('Para mover a Charlie, abre esta página en la app Bluefy.')},1500);
