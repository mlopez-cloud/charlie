// Prueba con el Charlie de verdad: REAL=1 PYTHON=... node real.js   (gira en su lugar; déjalo en el piso)
const {abre,corre}=require('./arnes');
corre(async()=>{
  const R=await abre({guardado:{voz:{nombre:'Leo',voz:'robot'}}}),{pg,ok,hasta,dijo}=R;let t=Date.now();const seg=()=>((Date.now()-t)/1000).toFixed(1)+' s';
  if(!await R.conecta())return R.cierra();console.log('conectar',seg());
  await R.tab('juegos');await pg.click('[data-j=show]');t=Date.now();
  ok('gran show',await hasta(()=>dijo(/aplauso/),75000),seg());
  const x=R.robot,T=x.filter(l=>l.startsWith('T '));
  console.log('postura minima',Math.min(...T.map(l=>+l.split(' ')[6])),'| lecturas',T.length,'| ultima',T[T.length-1]);
  console.log('avisos del robot',x.filter(l=>!/^(T|f) /.test(l)).join(' / '));
  ok('sin errores del robot',!x.some(l=>/^(error|ladeado)/.test(l)));
  await R.cierra();
});
