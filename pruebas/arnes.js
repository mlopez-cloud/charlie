// Abre index.html en Edge con tamaño de iPhone y le pone un Charlie simulado, o el real por Bluetooth (REAL=1).
// Necesita: npm i playwright-core; y para REAL=1, PYTHON=ruta a un Python con pybricksdev.
const {chromium}=require('playwright-core'),cp=require('child_process'),path=require('path');
exports.abre=async({fisica=null,guardado={},hash='',mudo=false,vista={width:390,height:780}}={})=>{
  const real=!!process.env.REAL,R={real,fisica,dist:2000,color:'nada',sac:0,btn:'-',derecho:100,ord:[],dicho:[],errs:[],mal:0,rapido:!real};
  const nav=await chromium.launch({channel:'msedge',args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']}),pg=R.pg=await nav.newPage({viewport:vista,hasTouch:true});pg.setDefaultTimeout(6000);
  pg.on('crash',()=>console.log('PAGINA CAIDA tras',R.ord.length,'ordenes; ultima frase:',R.dicho[R.dicho.length-1]));pg.on('pageerror',e=>R.errs.push(e.message));pg.on('console',m=>m.type()==='error'&&R.errs.push(m.text()));
  const avisa=b=>pg.evaluate(b=>{window.__ev&&window.__ev(b)},b).catch(()=>{});let manda,suelta=()=>{},reloj;
  const await_v=require('fs').readFileSync(path.resolve(__dirname,'../index.html'),'utf8').match(/VERSION='(\w+)'/)[1];
  const di=R.robotDice=s=>avisa([1,...Buffer.from(s+'\r\n')]);
  if(real){
    const p=cp.spawn(process.env.PYTHON,[path.join(__dirname,'puente.py')]),cola=[],pide=()=>new Promise((a,b)=>cola.push([a,b])),listo=pide();listo.catch(()=>{});
    let resto='';R.robot=[];
    require('readline').createInterface({input:p.stdout}).on('line',l=>{const o=JSON.parse(l);
      if(o.n){if(o.n[0]===1){resto+=Buffer.from(o.n.slice(1)).toString();let i;while((i=resto.indexOf('\n'))>=0){R.robot.push(resto.slice(0,i).trim());resto=resto.slice(i+1)}}if(o.n[0]<2)avisa(o.n)}
      else{const q=cola.shift();if(q)o.e?q[1](new Error(o.e)):q[0]()}});
    manda=async b=>{if(b==='con')return listo;if(b[0]===6)R.ord.push(Buffer.from(b.slice(1)).toString().trim());const x=pide();p.stdin.write(JSON.stringify(b)+'\n');return x};suelta=()=>p.stdin.end();
  }else manda=async b=>{
    if(b==='con')return;
    if(b[0]===4){R.cargas=(R.cargas||0)+1;R.version=null}
    if(b[0]===1){setTimeout(()=>di(R.listo||'listo ABCD 1 1 '+(R.version||await_v)),40);clearInterval(reloj);reloj=setInterval(()=>{{const f=R.fisica&&R.fisica.lee();di(`T ${f?f.dist:R.dist} ${R.color} ${R.tono||0} 70 ${R.luz??45} ${R.derecho} 7900 ${f?f.mot:'A1,B2,C3,D4'} ${R.sac} ${R.btn} ${f?f.rumbo:0}`)};R.sac=0;R.btn='-'},R.fisica?200:60)}
    if(b[0]===6)for(const l of Buffer.from(b.slice(1)).toString().trim().split('\n')){
      R.ord.push(l);const[n,o,...d]=l.split(' ');if(R.fisica&&o&&R.fisica.orden(o,d,()=>di('f '+n)))continue;if(!o||n==='0')continue;
      const ms={w:+d[2],n:+d[1],g:60,p:60,q:60,b:200,h:60,t:100,m:d.filter((_,i)=>i%2).reduce((a,x)=>a+ +x,0)}[o]??5;setTimeout(()=>di('f '+n),R.rapido?Math.min(ms,120):ms)}
  };
  await pg.exposeFunction('__manda',manda);await pg.exposeFunction('__dicho',t=>{if(t.trim())R.dicho.push(t)});
  await pg.addInitScript(([g,real,mudo])=>{
    if(!sessionStorage.ya){sessionStorage.ya=1;for(const k in g)localStorage.setItem('charlie.'+k,JSON.stringify(g[k]))}
    const ch={addEventListener:(_,f)=>window.__ev=b=>f({target:{value:new DataView(Uint8Array.from(b).buffer)}}),startNotifications:()=>window.__manda('con'),writeValueWithResponse:u=>window.__manda([...u])};
    const cae=[];window.__corta=()=>cae.forEach(f=>f());
    Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>({addEventListener:(_,f)=>cae.push(f),gatt:{connect:async()=>({getPrimaryService:async()=>({getCharacteristic:async()=>ch})}),disconnect(){}}})}});
    // Voz simulada: dura parecido a la real cuando se prueba con el robot.
    let r;Object.defineProperty(window,'speechSynthesis',{value:{speak:u=>{window.__dicho(u.text);if(mudo)return;setTimeout(()=>u.onstart&&u.onstart(),5);r=setTimeout(()=>u.onend&&u.onend(),real?600+u.text.length*65:25)},cancel(){clearTimeout(r)},getVoices:()=>[]}});
  },[guardado,real,mudo]);
  await pg.goto('file:///'+path.resolve(__dirname,'../index.html').replace(/\\/g,'/')+hash);
  R.ok=(n,c,x='')=>{if(!c)R.mal++;console.log(c?'ok   ':'FALLA',n,x)};
  R.hay=(re,d=0)=>R.ord.slice(d).some(o=>re.test(o));R.dijo=(re,d=0)=>R.dicho.slice(d).some(o=>re.test(o));
  R.hasta=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await pg.waitForTimeout(25)}return false};
  R.foto=(n,todo=false)=>pg.screenshot({path:path.join(process.env.FOTOS||__dirname,n+'.png'),fullPage:todo});
  R.tab=p=>pg.click(`nav [data-p=${p}]`);
  R.conecta=async()=>{await pg.click('#con');const b=await R.hasta(async()=>/Conectado/.test(await pg.textContent('#estado')),40000);R.ok('conecta',b,b?'':await pg.textContent('#aviso'));return b};
  R.cierra=async()=>{R.ok('sin errores',!R.errs.length,R.errs.join(' | '));console.log(R.mal?'FALLAS '+R.mal:'TODO BIEN');clearInterval(reloj);suelta();await nav.close();setTimeout(()=>process.exit(R.mal?1:0),real?1200:50)};
  return R;
};
exports.corre=f=>f().catch(e=>{console.error('ROTO',e.message.slice(0,500));process.exit(2)});
