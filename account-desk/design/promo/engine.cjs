// 逐帧录制：给页面装虚拟时钟，走一帧、截一帧。画面是真的游戏页面，只在送出文件时补几处接口。
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const ROOT=path.join(__dirname,'../../');
const SHELL=process.env.CHROME; // 不填就用 Playwright 自带的
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const swap=(s,a,b)=>{if(s.split(a).length!==2)throw new Error('补丁对不上：'+a);return s.replace(a,()=>b)};
function serve(cases){return new Promise(ok=>{const s=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1)||'index.html';try{let b=fs.readFileSync(path.join(ROOT,f));
 if(f==='overtime.js')b=b+'\n'+cases;
 if(f==='game.js'){b=String(b);
  b=swap(b,"  'use strict';\n","  'use strict';\n  window.__g={say:(...a)=>say(...a),act:f=>act(f),setPanel:p=>setPanel(p),imageOf:i=>imageOf(i),setFace:(n,m)=>setFace(n,m),show:i=>show(i),paintHud:()=>paintHud(),get S(){return S},get run(){return run},sfx:n=>sfx[n]()};\n");
  b=swap(b,"{type = 'sine', gain = .12, at = 0, to = freq} = {}) {","{type = 'sine', gain = .12, at = 0, to = freq} = {}) {\n    window.__log.push(['tone', window.__now(), freq, length, type, gain, at, to]);");
  b=swap(b,"gain = .2, at = 0, pass = 'lowpass') {","gain = .2, at = 0, pass = 'lowpass') {\n    window.__log.push(['hiss', window.__now(), length, cutoff, gain, at, pass]);");
  b=swap(b,"sfx.stamp(); duck();","sfx.stamp(); window.__log.push(['duck', window.__now()]); duck();");
  b=swap(b,"murmur('doubt', COMMON.noBasis);",";");}
 if(f==='index.html')b=String(b).replace(/<script src="https:[^\n]*\n/,'');
 r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});r.end(b)}catch(e){if(e.message.startsWith('补丁'))console.log(e.message);r.writeHead(404);r.end()}});
 s.listen(0,'127.0.0.1',()=>ok({url:`http://127.0.0.1:${s.address().port}/index.html`,stop:()=>s.close()}))})}
const clock=()=>{let now=0,id=1;const T=new Map(),F=new Map();window.__log=[];window.__now=()=>now;window.AudioContext=window.webkitAudioContext=undefined;
 performance.now=()=>now;Date.now=()=>1.798e12+now;
 window.setTimeout=(f,ms=0,...a)=>{T.set(id,{f,at:now+Math.max(0,+ms||0),a});return id++};window.setInterval=(f,ms=0,...a)=>{T.set(id,{f,at:now+(+ms||1),a,every:+ms||1});return id++};
 window.clearTimeout=window.clearInterval=i=>{T.delete(i)};window.requestAnimationFrame=f=>{F.set(id,f);return id++};window.cancelAnimationFrame=i=>F.delete(i);
 const breathe=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();r()};c.port2.postMessage(0)});
 const live=new Map();
 window.__step=async dt=>{document.body.style.transform='none';const to=now+dt;for(;;){let n=null;for(const [k,t] of T)if(t.at<=to&&(!n||t.at<n[1].at))n=[k,t];if(!n)break;const [k,t]=n;now=Math.max(now,t.at);if(t.every)t.at+=t.every;else T.delete(k);t.f(...t.a);await breathe()}
  now=to;const fs=[...F.values()];F.clear();for(const f of fs)f(now);await breathe();
  for(const a of document.getAnimations()){const s=live.get(a);if(s===undefined){a.pause();a.currentTime=0;live.set(a,0)}else if(s!=='done'){const t=s+dt,end=a.effect.getComputedTiming().endTime;if(t>=end){a.finish();live.set(a,'done')}else{a.currentTime=t;live.set(a,t)}}}
  await breathe()};
 window.__run=async ms=>{for(let t=0;t<ms;t+=1000/60)await window.__step(1000/60)};
 // 片子自己的一层：字幕、点按的涟漪、镜头
 window.__film=()=>{const st=document.createElement('style');st.textContent=`html{background:#2a1a14;overflow:hidden}body{will-change:transform}
 #film{position:fixed;inset:0;z-index:99;pointer-events:none;overflow:hidden;font-family:"Resource Han Rounded CN Heavy","Resource Han Rounded CN";font-weight:900}
 #film .cap{position:absolute;width:max-content;white-space:pre;text-align:center;line-height:1.2;color:#fffaf0;-webkit-text-stroke:9px #3b1d12;paint-order:stroke fill;letter-spacing:.01em}
 #film .cap b{color:#ffcf4a;font-weight:900}#film .cap i{color:#ff6a55;font-style:normal}
 #film .cap small{display:block;font-size:.56em;-webkit-text-stroke-width:7px;margin-top:.35em}
 body>.tap{position:fixed;z-index:50;pointer-events:none;width:46px;height:46px;margin:-23px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 2px #3b1d1299,inset 0 0 0 2px #3b1d1255}`;document.head.append(st);
  const box=document.createElement('div');box.id='film';document.documentElement.append(box);const caps=new Map(),taps=[];const ease=x=>x<0?0:x>1?1:1-(1-x)**3,io=x=>x<=0?0:x>=1?1:x<.5?4*x*x*x:1-(-2*x+2)**3/2;
  window.__tap=(sel,quiet,only)=>{const n=typeof sel==='string'?document.querySelector(sel):sel;if(!n)throw new Error('没有 '+sel);if(!quiet){const r=n.getBoundingClientRect();const d=document.createElement('div');d.className='tap';d.style.left=r.left+r.width/2+'px';d.style.top=r.top+r.height/2+'px';document.body.append(d);taps.push([d,now])}if(!only)n.click()};
  window.__next=()=>{const n=document.getElementById('tap');if(n.hidden)throw new Error('没有台词可翻');n.click()};
  window.__draw=(t,list,cam)=>{list.forEach((c,i)=>{const on=t>=c.at-1e-6&&t<c.to-1e-6;let n=caps.get(i);if(!on){if(n){n.remove();caps.delete(i)}return}if(!n){n=document.createElement('div');n.className='cap';n.innerHTML=c.text;box.append(n);caps.set(i,n)}
    const p=ease((t-c.at)/.16),q=c.hold?0:Math.max(0,(t-c.to+.1)/.1);n.style.top=c.y+'px';n.style.left=(c.x||180)+'px';n.style.fontSize=(c.size||34)+'px';n.style.opacity=Math.min(1,p*2)*(1-q);n.style.transform=`translate(-50%,-50%) rotate(${c.tilt||0}deg) scale(${1.35-.35*p})`});
   for(const s of taps){const a=(now-s[1])/380;s[0].style.opacity=a>1?0:1-a;s[0].style.transform=`scale(${.45+a*.9})`}
   if(cam){let a=cam[0],b=cam[0];for(const k of cam){if(k.t<=t){a=b=k}else{b=k;break}}const f=a===b?0:(b.flat?(t-a.t)/(b.t-a.t):io((t-a.t)/(b.t-a.t)));const m=n=>a[n]+(b[n]-a[n])*f,s=m('s'),x=m('x'),y=m('y');document.body.style.transformOrigin='0 0';document.body.style.transform=`translate(${180-x*s}px,${320-y*s}px) scale(${s})`}}}};
exports.film=async(scene,{frames,from=0,out,stills,step=1})=>{const s=await serve(scene.cases||'');const b=await chromium.launch({executablePath:SHELL,args:['--force-color-profile=srgb','--font-render-hinting=none']});
 const c=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:3,hasTouch:true,isMobile:true,reducedMotion:'no-preference'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.addInitScript(clock);await p.addInitScript(st=>{for(const [k,v] of Object.entries(st))localStorage.setItem('xiaoke-'+k,v)},scene.store||{});
 await p.goto(s.url);await p.evaluate(async()=>{const want=new Set(['desk','folder','stamp-ban','stamp-pass','faces','cover','wall','book','printer']);for(const n of [...want])await new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>i.decode().then(r,r);i.src='assets/'+n+'.webp'});window.__film()});
 for(const a of scene.art||[])await p.evaluate(a=>new Promise(r=>{const i=new Image();i.onload=()=>i.decode().then(r,r);i.onerror=r;i.src='assets/'+a+'.webp';(window.__keep=window.__keep||[]).push(i)}),a);
 await p.evaluate(()=>Promise.all([document.fonts.load('900 20px Yuan','封'),document.fonts.load('500 20px Yuan','封'),document.fonts.load('900 30px "Resource Han Rounded CN Heavy"','封')]).then(()=>document.fonts.ready));
 const cdp=await c.newCDPSession(p);
 try{for(const step of scene.pre)typeof step==='number'?await p.evaluate(ms=>__run(ms),step):await p.evaluate(step)}catch(e){await p.screenshot({path:`${__dirname}/${process.env.STILLS||"stills"}/fail-${scene.id}.png`});throw new Error(e.message.split('\n')[0]+' | '+errs.join(' ; '))}
 const t0=await p.evaluate(()=>{__log.length=0;return __now()});
 const acts=(scene.acts||[]).map(a=>[...a]).sort((a,b)=>a[0]-b[0]);let ff,done;if(out){ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-r',String(60/step),'-i','-','-c:v','libx264','-preset','veryfast','-crf','10','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out],{stdio:['pipe','inherit','inherit']});done=new Promise(r=>ff.on('close',r))}
 for(let i=0;i<frames;i++){const t=i/60;if(acts.length&&acts[0][0]<=t+1e-6)await p.evaluate(()=>{document.body.style.transform='none'});while(acts.length&&acts[0][0]<=t+1e-6)await p.evaluate(acts.shift()[1]).catch(e=>errs.push(`${t.toFixed(2)} 秒：${e.message.split('\n')[0]}`));
  await p.evaluate(([t,l,cam])=>__draw(t,l,cam),[t,(scene.caps||[]).map(c=>({...c,hold:c.hold||c.to>=scene.dur-.02})),scene.cam]);
  const shoot=out?i%step===0:stills.some(x=>Math.round(x*60)===i);
  if(shoot){const r=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:out?96:80,optimizeForSpeed:true,clip:{x:0,y:0,width:360,height:640,scale:3}});const buf=Buffer.from(r.data,'base64');if(out){if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}else fs.writeFileSync(`${__dirname}/${process.env.STILLS||"stills"}/${scene.id}-${t.toFixed(2)}.jpg`,buf)}
  if(!(t+1/60>=scene.freeze))await p.evaluate(()=>__step(1000/60))}
 if(out){ff.stdin.end();await done}
 const log=await p.evaluate(()=>__log);fs.writeFileSync(`${__dirname}/clips/${scene.id}.json`,JSON.stringify(log.map(e=>[e[0],from+(e[1]-t0)/1000,...e.slice(2)])));
 await b.close();s.stop();return errs};
