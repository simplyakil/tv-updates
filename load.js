// The Chromebook app. This page is public, so it holds nothing about the game: only a locked door.
// The private link ends in #key. The key never leaves this browser. With it, the page fetches the signed
// game, unscrambles it here and keeps it. After that the app opens and plays without a connection.
(()=>{
 const BASE='https://raw.githubusercontent.com/simplyakil/tv-updates/main/',OWNER='MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAuQelwDG9ExwHCH/UUM3Lxa5U/24E4wcLMUEu++BZzvOd2CS4Vge6mdjK0VNUmkes6qxoXYktc+NWjaR9/6aMkPhDlVGAtmvO45//gjj09SoMiUkWIZphcvcphtL2mPuMcZkXBbXnVGgd34TJrJIhBnFP5HMt9LsGZ2DtP97jzh4JYMtsQLssSyNdHNGrUStmm4mYOif01xus+LCM5YK2Lqyl8JTpuna0tj9fUcD9M5cOUnKI43u9u2jFtLeNSukWlnDK2zA721TsD8BF//eKMlMZ30plnh4Qr11KnDd24dJgwYHX8fzBybNJO10C+12nD17fbQ2f/J1yK34PLF3n8JQZr9/lTnr+dlR+QKFBZUI5HM/VI3D9jwcpQa+WqkFNkVvtGYgstBzRkdnqxtcJ6R/Y9R57j9OslSK/9J47UbfbLfako6V8Q3FB8jGTrD/brxjBpo5nI3/QvXj0fxajpE6mVI2vljW2xZ6NSGcgoxzPA1uZ80l631JC2eXsU6/dAgMBAAE=',STORE='tv',at=id=>document.getElementById(id);
 const bytes=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
 const say=(title,text)=>{if(title)at('title').textContent=title;at('say').textContent=text||''};
 const get=name=>fetch(BASE+name+'?'+Date.now(),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>{if(!r.ok)throw Error('offline');return r},()=>{throw Error('offline')});
 const installed=()=>matchMedia('(display-mode: standalone)').matches;
 let key='',offer=null;
 // The link was opened in a tab that already shows this page.
 addEventListener('hashchange',()=>{if(location.hash.length>40)location.reload()});
 try{key=localStorage.getItem('tv.key')||''}catch{}
 const given=location.hash.slice(1);
 if(/^[\w-]{43}$/.test(given)){key=given.replace(/-/g,'+').replace(/_/g,'/')+'=';history.replaceState(null,'',location.pathname)}
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();offer=e;if(!at('play').hidden)at('add').hidden=false});
 addEventListener('appinstalled',()=>{at('add').hidden=true;say(null,'The app is added. Look for its icon in the app list, then right-click it and choose Pin to shelf.')});
 at('add').onclick=async()=>{if(!offer)return;const o=offer;offer=null;at('add').hidden=true;o.prompt();if((await o.userChoice).outcome!=='accepted'){say(null,'You can add it later from the menu at the top right of Chrome.')}};
 at('play').onclick=()=>{location.href='./play'};
 async function run(){
  if(!key)return;
  if(!navigator.serviceWorker||!window.DecompressionStream||!crypto.subtle){say('This browser is too old','Update it and open the link again.');return}
  say('One moment','Opening the lock');
  const aes=await crypto.subtle.importKey('raw',bytes(key),'AES-CTR',false,['decrypt']),open=(iv,data)=>crypto.subtle.decrypt({name:'AES-CTR',counter:iv,length:128},aes,data);
  const owner=await crypto.subtle.importKey('spki',bytes(OWNER),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  const letter=async name=>{
   const [sig,body]=(await (await get(name)).text()).trim().split('.');
   if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',owner,bytes(sig),new TextEncoder().encode(body)))throw Error('unsigned');
   const raw=bytes(body);
   try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await open(raw.slice(0,16),raw.slice(16))))}catch{throw Error('locked')}
  };
  const store=await caches.open(STORE),kept=await store.match('play'),have=kept?+kept.headers.get('x-version'):0;
  let info;
  try{info=await letter('latest')}catch(e){if(!have||e.message==='locked')throw e}
  if(info&&info.v>have){
   const app=await letter('app');
   try{localStorage.setItem('tv.key',key)}catch{}
   say(app.name,'Getting the game. Keep this page open.');at('bar').hidden=false;
   const reply=await get(info.file),size=+reply.headers.get('content-length')||info.size*.75,parts=[];let done=0;
   for(const from=reply.body.getReader();;){const {done:end,value}=await from.read().catch(()=>{throw Error('offline')});if(end)break;parts.push(value);done+=value.length;at('bar').value=Math.min(1,done/size)}
   say(null,'Unpacking the game');
   const packed=await open(bytes(info.iv),await new Blob(parts).arrayBuffer());
   const game=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().catch(()=>{throw Error('damaged')});
   if(hex(await crypto.subtle.digest('SHA-256',game))!==info.sha256)throw Error('damaged');
   let html=new TextDecoder().decode(game);
   const swap=(from,to)=>{if(!html.includes(from))throw Error('damaged');html=html.replace(from,()=>to)};
   swap('<meta name="studio-link" content="">','<meta name="studio-link" content="'+btoa(JSON.stringify({u:BASE,k:key,p:OWNER}))+'">');swap("connect-src 'none'",'connect-src '+new URL(BASE).origin);
   const put=(name,body,type,more={})=>store.put(name,new Response(body,{headers:{'content-type':type,...more}}));
   const icons=Object.keys(app.icons);
   for(const n of icons)await put('icon-'+n+'.png',bytes(app.icons[n]),'image/png');
   await put('app.webmanifest',JSON.stringify({id:'./play',name:app.name,short_name:app.name,start_url:'./play',scope:'./',display:'standalone',background_color:'#c1c4ff',theme_color:'#c1c4ff',icons:icons.flatMap(n=>['any','maskable'].map(purpose=>({src:'icon-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose})))}),'application/manifest+json');
   await put('play',html,'text/html; charset=utf-8',{'x-version':String(info.v),'x-name':encodeURIComponent(app.name)});
   at('bar').hidden=true
  }
  await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;
  if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));
  navigator.storage?.persist?.().catch(()=>{});
  if(installed()){location.replace('./play');return}
  const name=decodeURIComponent((await store.match('play')).headers.get('x-name'));
  document.title=name;at('icon').src='icon-192.png';at('icon').hidden=false;
  const l=document.createElement('link');l.rel='manifest';l.href='app.webmanifest';document.head.append(l);
  say(name,'Ready. It plays without Wi-Fi now.');at('play').hidden=false;at('add').hidden=!offer
 }
 run().catch(e=>{at('bar').hidden=true;
  if(e.message==='locked'){try{localStorage.removeItem('tv.key')}catch{}say('This link does not fit','Ask for the link again.')}
  else if(e.message==='offline')say('No connection','Check the Wi-Fi, then open this page again.');
  else if(e.name==='QuotaExceededError')say('Not enough room','Free some space on this device, then open this page again.');
  else say('That did not work','Open this page again.')})
})();
