// Toma capturas en tamaños chicos y acostado, y avisa si algo se sale o queda muy pequeño para un dedo.
const {abre,corre}=require('./arnes');
corre(async()=>{
  const R=await abre({guardado:{voz:{nombre:'Leo',voz:'robot'}}}),{pg,ok}=R;await R.conecta();
  for(const[n,width,height]of[['chico',320,568],['acostado',750,340],['tableta',820,1100]]){
    await pg.setViewportSize({width,height});
    for(const p of['jugar','juegos','programa','ajustes']){await pg.evaluate(p=>pestana(p),p);await R.foto(n+'-'+p);
      const x=await pg.evaluate(()=>[...document.querySelectorAll('button,input,select')].filter(b=>b.offsetParent).map(b=>[b.getBoundingClientRect(),b]).filter(([r,b])=>b.type!=='checkbox'&&(r.height<40||r.width<30||r.right>innerWidth+1||r.left<-1)).map(([r,b])=>(b.id||b.textContent||b.ariaLabel).slice(0,20)+` ${r.width|0}x${r.height|0}`));
      if(x.length)ok(`${n} ${p}`,false,x.slice(0,5).join(', '))}
  }
  await R.cierra();
});
