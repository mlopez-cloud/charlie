// Un niño que toca todo sin orden durante 40 s. Al final Charlie debe obedecer, quedarse quieto y poder jugar.   node changuito.js semilla
const {abre,corre}=require('./arnes');
let s=+process.argv[2]||1;const az=n=>(s=(s*1103515245+12345)&0x7fffffff,(s>>8)%n);
corre(async()=>{
  const R=await abre({guardado:{voz:{nombre:'Leo',voz:'robot'}}}),{pg,ok,hasta}=R;R.rapido=false;await R.conecta();
  const f=Date.now()+40000;let n=0,cortes=0;const avisos=new Set();
  while(Date.now()<f){
    R.dist=[60,150,400,900,2000][az(5)];R.color=['nada','nada','rojo','azul','verde'][az(5)];if(!az(9))R.sac=1;if(!az(9))R.btn='I';
    if(!az(150)){cortes++;await pg.evaluate(()=>window.__corta())}
    if(await pg.isVisible('#con')){await pg.click('#con').catch(()=>{});await hasta(()=>pg.isVisible('#alto'),6000)}
    const dedo=az(5);
    await pg.evaluate(([k,dedo])=>{
      const l=[...document.querySelectorAll('button,select,input[type=checkbox],#palanca')].filter(b=>b.offsetParent&&!b.disabled&&b.id!=='con'&&!/Compartir/.test(b.textContent)&&!/^a-(der|izq|bra)$/.test(b.id));
      const b=l[k%l.length],r=b.getBoundingClientRect(),e=t=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,clientX:r.x+r.width*.6,clientY:r.y+4}));
      if(b.tagName==='SELECT'){b.selectedIndex=k%b.options.length;b.dispatchEvent(new Event('change'));return}
      e('pointerdown');if(dedo)e('pointerup');else setTimeout(()=>e('pointerup'),60);b.click();
    },[az(100000),dedo]);n++;
    if(await pg.isVisible('#aviso'))avisos.add(await pg.textContent('#aviso'));
    await pg.waitForTimeout(az(4)?az(120):az(900));
  }
  console.log('toques',n,'| cortes',cortes,'| avisos:',[...avisos].join(' / '));
  if(await pg.isVisible('#con'))await R.conecta();
  await pg.evaluate(()=>{cierra();modoNino(false);paraCinta()});await pg.click('#alto');await pg.waitForTimeout(700);let o=R.ord.length;await pg.waitForTimeout(1500);
  const extra=R.ord.slice(o).filter(x=>!/^P$/.test(x));ok('Detener deja todo quieto',!extra.length,extra.slice(0,5).join(' | '));
  const q=await pg.evaluate(()=>pend.size);ok('sin órdenes colgadas',q===0,q);
  await R.tab('juegos');await pg.click('[data-j=habla]');o=R.dicho.length;await pg.click('text=Te quiero mucho');ok('después sigue jugando',await hasta(()=>R.dijo(/Te quiero mucho/,o)));
  await R.cierra();
});
