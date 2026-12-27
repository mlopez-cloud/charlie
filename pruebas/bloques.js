// Bloques nuevos, enlaces compartidos, modo niño, versión vieja en el robot y teléfono sin voz.
const {abre,corre}=require('./arnes');
const N=(t,v={},h=[],e=[])=>({t,v,h,e}),enlace=x=>'#p='+encodeURIComponent(Buffer.from(JSON.stringify(x)).toString('base64'));
corre(async()=>{
  const prog=[N('habla',{x:'Hola ñandú'}),N('exacto',{gr:-90,vel:25}),N('camhasta',{si:'cerca',cm:30,vel:30}),N('si',{si:'boton'},[N('cara',{x:'Estrella'})],[N('cara',{x:'Triste'})]),N('hasta',{si:'sacude'}),
    N('dibujo',{x:'9\n0 s'}),N('camina',{dir:'a',vel:9999}),N('inventado')];
  const R=await abre({hash:enlace(['De mi tía',prog]),mudo:true,guardado:{actual:[N('espera',{seg:7})],nombre:'Mío'}}),{pg,ok,hasta,hay,dijo}=R;R.version='vieja';
  ok('abre enlace',/De mi tía/.test(await pg.textContent('#aviso'))&&await pg.isVisible('#p-programa'));
  ok('guarda el anterior',await pg.evaluate(()=>!!JSON.parse(localStorage['charlie.programas'])['Anterior: Mío']));
  const g=await pg.evaluate(()=>JSON.parse(localStorage['charlie.actual']));ok('limpia valores malos',g.length===7&&/^\d{25}$/.test(g[5].v.x)&&g[6].v.vel===30);
  await R.conecta();ok('versión vieja se actualiza',R.cargas>10,R.cargas+' partes');ok('muestra batería',await hasta(async()=>/Llena/.test(await pg.textContent('#pila'))));
  let o=R.ord.length;await pg.click('#corre');
  ok('sin voz usa pitidos',await hasta(()=>hay(/ m /,o),4000));ok('giro exacto izquierda',await hasta(()=>hay(/ q -90 200 1/,o),6000));
  ok('camina hasta',await hasta(()=>hay(/^0 w 240 240 400/,o)));ok('sube la mano para ver',hay(/ p 100 900/,o));R.dist=200;ok('se detiene al ver algo',await hasta(()=>hay(/ w 0 0 0/,o)));
  ok('si no',await hasta(()=>hay(/ c 0000009090000000999090009/,o)));await pg.waitForTimeout(200);R.sac=1;ok('al sacudir termina',await hasta(async()=>/Ejecutar/.test(await pg.textContent('#corre')),6000));
  ok('sin saltos de línea',!R.ord.some(x=>/\n/.test(x)));
  await R.tab('ajustes');await pg.selectOption('#a-fre','200');ok('freno',await hasta(()=>hay(/ e 200/)));
  await pg.check('#a-nin');ok('modo niño',await pg.isVisible('#p-jugar')&&!await pg.isVisible('nav [data-p=ajustes]'));await R.foto('nino');
  await pg.reload();ok('modo niño se conserva',!await pg.isVisible('nav [data-p=ajustes]'));
  const b=await pg.locator('header h1').boundingBox();await pg.mouse.move(b.x+20,b.y+8);await pg.mouse.down();await pg.waitForTimeout(3200);await pg.mouse.up();ok('sale del modo niño',await pg.isVisible('#p-ajustes'));
  await R.cierra();
});
