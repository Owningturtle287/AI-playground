(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const canvas = el('garden'), c = canvas.getContext('2d',{alpha:false});
  const {glow, dot, sparkle} = Landscape;
  const {types}=Flowers;
  const clamp = (x,lo=0,hi=1) => Math.max(lo,Math.min(hi,x));
  const clock=()=>performance.now()/1000;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  const storageKey='echo-garden-v1', maxSeeds=64;
  const historyStack=[];
  let w,h,land,dock,flowers=[],motes=[],selected=0,hover,aim;
  let sound=true,playing=false,active=false,nextBeat=0,beat=0,travels=[];
  let fly,flash=0,lastVisit;
  let toastTimer;

  // The five-character records contain only a flower id and two coordinates.
  const coord=n=>Math.round(n*1000).toString(36).padStart(2,'0');
  const pack=seeds=>seeds.map(s=>s.k+coord(s.u)+coord(s.v)).join('');
  function unpack(data) {
    if(typeof data!=='string' || data.length>maxSeeds*5 || data.length%5 || /[^0-9a-z]/.test(data)) return null;
    const seeds=[];
    for(let i=0;i<data.length;i+=5) {
      const k=Number(data[i]), u=parseInt(data.slice(i+1,i+3),36)/1000, v=parseInt(data.slice(i+3,i+5),36)/1000;
      if(!types[k] || u>1 || v>1) return null;
      seeds.push({k,u,v});
    }
    return seeds;
  }
  function readLocal() {
    try { return unpack(localStorage.getItem(storageKey)); }
    catch { return null; }
  }
  const original=()=>Flowers.initial.map(([u,v,k])=>({u,v,k}));
  const fromLink=()=>location.hash.startsWith('#g1.') ? unpack(location.hash.slice(4)) : null;
  let shared=fromLink();
  let seeds=shared ?? readLocal() ?? original();
  function snapshot() {
    return location.href.split('#')[0]+'#g1.'+pack(seeds);
  }
  function save() {
    try {
      if(shared) history.replaceState(null,'',snapshot());
      else localStorage.setItem(storageKey,pack(seeds));
    } catch { message('Use Share to keep a copy of this garden'); }
  }
  function remember() {
    historyStack.push(seeds.slice());
    if(historyStack.length>maxSeeds) historyStack.shift();
  }
  function buttons() {
    el('undo').disabled=!historyStack.length;
    el('clear').disabled=el('play').disabled=!seeds.length;
    canvas.setAttribute('aria-label','Garden with '+seeds.length+' flowers. Use arrows and Enter to plant. Space plays the garden.');
  }
  function message(text, poem=false) {
    clearTimeout(toastTimer);
    el('message').textContent=text;
    el('message').className=poem ? 'shown poem' : 'shown';
    toastTimer=setTimeout(()=>el('message').classList.remove('shown'),poem?4600:2100);
  }

  function place(seed) {
    const x=seed.u*w;
    const underDock=x>dock.left-24 && x<dock.right+24;
    return {...Flowers.layout(seed,w,h,underDock ? dock.top-6 : h), born:-9, rang:-9};
  }
  function layout() {
    hover=null; aim=null;
    flowers=seeds.map(place);
    travels=[];
    fly={x:w*.39,y:h*.55,leave:clock()+2};
    buttons();
  }
  function resize() {
    w=canvas.clientWidth; h=canvas.clientHeight;
    if(!w || !h) { w=innerWidth || 1; h=innerHeight || 1; }
    const ratio=Math.min(devicePixelRatio,2,Math.sqrt(5200000/(w*h)));
    canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
    land=Landscape.paint(w,h,ratio);
    dock=document.querySelector('.dock').getBoundingClientRect();
    const rand=Landscape.random(84);
    motes=Array.from({length:Math.min(176,Math.ceil(w/7.7))},()=>({
      x:rand()*w,y:(.51+rand()*.48)*h,t:rand()*50,size:.4+rand()**3*1.9
    }));
    layout();
  }

  function wake() {
    active=true;
    if(!sound) return;
    try {
      if(!Music.start()) throw new Error('Audio unavailable');
      Music.volume(true);
    } catch {
      sound=false;
      soundLabel();
      message('Audio unavailable. The flowers still light up.');
    }
  }
  function sing(f,level=1) {
    f.rang=clock();
    if(active && sound) Music.note(f.seed,level);
  }
  function pass(a,b,start,length,level) {
    travels.push({a,b,start,length,level});
    if(travels.length>24) travels.shift();
  }
  function answer(f) {
    sing(f);
    lastVisit=f.seed;
    const distance=other=>Math.hypot(other.x-f.x,other.y-f.y);
    const nearby=flowers.filter(other=>other!==f).sort((a,b)=>distance(a)-distance(b));
    let prior=f;
    for(const [i,b] of nearby.slice(0,2).entries()) {
      if(distance(b)>Math.max(175,w*.29)) break;
      pass(prior,b,clock()+i*.38,.38,i===0 ? .49 : .30);
      prior=b;
    }
  }
  function stop() {
    playing=false; active=false;
    travels=[]; Music.volume(false);
    el('play').querySelector('use').setAttribute('href','#start');
    el('play').querySelector('span').textContent='Play garden';
  }
  function play() {
    if(playing) return stop();
    if(!flowers.length) return;
    wake();
    playing=true; beat=0; nextBeat=0;
    el('play').querySelector('use').setAttribute('href','#stop');
    el('play').querySelector('span').textContent='Stop garden';
    if(!sound) message('Sound is off');
    sequence(clock());
  }
  function sequence(now) {
    if(!playing || now<nextBeat) return;
    const order=flowers.slice().sort((a,b)=>a.x-b.x);
    beat%=order.length;
    const f=order[beat];
    sing(f,.88);
    const next=order[++beat];
    const length=next ? .35+.96*(next.x-f.x)/w : 1.55;
    if(next) pass(f,next,now,length,0);
    nextBeat=now+length;
  }
  function soundLabel() {
    const button=el('sound');
    button.querySelector('use').setAttribute('href', sound ? '#speaker' : '#silent');
    button.querySelector('span').textContent=sound ? 'Sound on':'Sound off';
    button.setAttribute('aria-pressed',sound);
  }
  el('sound').onclick=()=>{
    sound=!sound;
    if(sound) {
      wake();
      if(sound && !playing) Music.note({k:selected,u:.5,v:.708},.52);
    } else Music.volume(false);
    soundLabel();
  };
  el('play').onclick=play;
  el('undo').onclick=()=>{
    if(!historyStack.length) return;
    stop(); seeds=historyStack.pop(); layout(); save(); message('Last change undone');
  };
  el('clear').onclick=()=>{
    remember(); stop(); seeds=[]; layout(); save(); message('Garden cleared · Undo to restore');
  };
  function choose(i,preview=true) {
    selected=i;
    Array.from(el('palette').children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    if(!preview) return;
    wake();
    if(sound) Music.note({u:.5,v:.69,k:i},.51);
    if(touch.matches) message(types[i].name+' · '+types[i].voice);
  }
  types.forEach(({name,voice,color},k)=>{
    const button=document.createElement('button');
    const icon=document.createElement('canvas');
    icon.width=icon.height=144;
    const ctx=icon.getContext('2d');
    ctx.translate(72,72);
    Flowers.stamp(ctx,k,45);
    button.style.setProperty('--tint',color+'5a');
    button.dataset.tip=name+' · '+voice;
    button.setAttribute('aria-label',button.dataset.tip);
    button.onclick=()=>choose(k);
    button.append(icon);
    el('palette').append(button);
  });
  choose(0,false);
  if(touch.matches) el('gesture').textContent='Tap';

  function visit(now,called=false) {
    if(!flowers.length) return;
    const memory=flowers.find(f=>f.seed===lastVisit);
    const target=called && memory ? memory : flowers[Math.floor(Math.random()*flowers.length)];
    fly={x:fly.x,y:fly.y,start:now,ax:fly.x,ay:fly.y,target,called,
      duration:reduced.matches ? .06 : called ? 1.13 : 3.8,leave:now+6+Math.random()*4};
  }
  function callFirefly() {
    wake();
    if(!flowers.length) plant(w*.52,h*.71);
    flash=clock();
    message('Even the smallest light remembers a song.',true);
    visit(flash,true);
  }
  function plant(x,y) {
    if(seeds.length===maxSeeds) return message('All 64 flowers are planted · Undo or clear to replant');
    remember();
    const seed={u:Math.round(clamp(x/w)*1000)/1000,v:Math.round(clamp(y/h)*1000)/1000,k:selected};
    const f=place(seed);
    f.born=clock(); seeds.push(seed); flowers.push(f);
    buttons(); save(); answer(f);
  }
  function pick(x,y) {
    let closest, distance=Infinity;
    for(const f of flowers) {
      const d=Math.hypot(f.x+(f.wind||0)-x,f.y-y);
      if(d<=Math.max(17,f.radius*1.12) && d<=distance){distance=d; closest=f}
    }
    return closest;
  }
  const onMoon=(x,y)=>Math.hypot(land.moon.x-x,land.moon.y-y)<Math.max(23,land.moon.r*1.28);
  function tap(x,y) {
    if(onMoon(x,y)) return callFirefly();
    wake();
    const f=pick(x,y);
    if(f) answer(f); else plant(x,y);
  }
  canvas.addEventListener('click',e=>{
    aim=null;
    tap(e.clientX,e.clientY);
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch') return;
    aim=null;
    hover=pick(e.clientX,e.clientY);
    canvas.style.cursor=hover || onMoon(e.clientX,e.clientY) ? 'pointer':'crosshair';
  });
  canvas.addEventListener('pointerleave',()=>hover=null);
  window.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey) return;
    if(e.key.startsWith('Arrow')){
      e.preventDefault();
      aim??={x:w*.5,y:h*.6};
      const step=e.shiftKey?5:24;
      aim.x=clamp(aim.x+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),12,w-12);
      aim.y=clamp(aim.y+step*((e.key==='ArrowDown')-(e.key==='ArrowUp')),12,h-12);
      canvas.focus();
    } else if(!e.repeat) {
      if(e.key==='.') callFirefly();
      if(/^[1-5]$/.test(e.key)) choose(Number(e.key)-1);
      if(e.target.tagName==='BUTTON') return;
      if(e.key==='Enter') {e.preventDefault();tap(aim?.x??w*.5,aim?.y??h*.65)}
      if(e.code==='Space') {e.preventDefault();play()}
      if(e.key==='Escape') {aim=null; stop()}
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop()});
  window.addEventListener('hashchange',()=>{
    stop(); historyStack.length=0; shared=fromLink(); seeds=shared??readLocal()??original(); layout();
  });
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.querySelector('.dismiss').onclick=()=>dialog.close();
    dialog.onclick=e=>{
      if(e.target!==dialog) return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();
    };
  });
  el('help').onclick=()=>el('guide').showModal();
  const link=el('shareDialog').querySelector('input');
  el('shareGarden').onclick=()=>{
    link.value=snapshot();
    el('copyLink').textContent='Copy link';
    el('shareDialog').showModal();
    link.select();
  };
  el('copyLink').onclick=async()=>{
    try {
      await navigator.clipboard.writeText(link.value);
      el('copyLink').textContent='Copied!';
    } catch {
      link.select(); el('copyLink').textContent='Select and copy the link';
    }
  };

  // Connecting trails carry notes between flowers. Animation is kept separate
  // from their arrival so reduced motion still has the same musical timing.
  function trail(a,b,u,color,lift) {
    const at=t=>[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t-lift*4*t*(1-t)];
    for(let i=0;i<16;i++) {
      const t=u-i*.021;
      if(t<0) break;
      const [x,y]=at(t);
      c.globalAlpha=(1-i/16)**2;
      dot(c,x,y,2.5-i*.14,color);
      if(!i) glow(c,x,y,14,color+'cf');
    }
    c.globalAlpha=1;
  }
  function connect(now) {
    travels=travels.filter(({a,b,start,length,level})=>{
      const t=(now-start)/length;
      if(t>=1) {
        if(level) sing(b,level);
        return false;
      }
      if(t>0 && !reduced.matches) trail(a,b,t,types[b.k].light,Math.min(96,Math.abs(a.x-b.x)*.22+17));
      return true;
    });
  }
  function sky(now,time) {
    const heat=clamp((flowers.length-12)/26);
    if(heat>0) {
      c.globalAlpha=heat*.53;
      glow(c,w*.24,h*.29,h*.41,'#52eeed5f');
      glow(c,w*.75,h*.36,h*.4,'#da53ec67');
    }
    for(const s of land.stars) {
      c.globalAlpha=.52+.46*Math.sin(time*1.3+s.t);
      sparkle(c,s.x,s.y,s.r,'#fffde4');
    }
    c.globalAlpha=1;
    for (const f of flowers) {
      if(!f.sky) continue;
      const x=f.seed.u*w, y=f.seed.v*h;
      const lit=clamp(1-(now-f.rang));
      glow(c,x,y,16+lit*32,types[f.k].color+'99');
      sparkle(c,x,y,6+lit*8,types[f.k].light);
      if(!reduced.matches && now-f.born<.58) {
        trail({x,y},f,clamp((now-f.born)/.58),types[f.k].light,0);
      }
    }
    if(flash && now-flash<3) {
      const t=(now-flash)/3;
      c.globalAlpha=Math.sin(t*Math.PI)*.54;
      glow(c,land.moon.x,land.moon.y,h*.3,'#ffe19983');
      c.globalAlpha=1;
      if(!reduced.matches) {
        for(let i=0;i<5;i++) {
          const u=(t-i*.094)*1.67;
          if(u>0 && u<1) trail(land.moon,{x:w*(.08+i*.15),y:h*(.44+.026*i)},u,types[i].light,.1*h);
        }
      }
    }
    for(let i=0;i<40;i++) {
      const n=Math.sin(i*17)*.19;
      const x=w*(.485+n*.5*(1+Math.sin(i*7)));
      const y=land.shore+h*(.012+.058*(1+Math.sin(i*1.2)));
      c.globalAlpha=.24+.24*Math.sin(i*47+time*1.56);
      c.fillStyle='#ffeab2'; c.fillRect(x,y,Math.abs(n)*47+1,.95);
    }
    c.globalAlpha=1;
  }
  function meadow(now,time) {
    for(const f of flowers) {
      const since=now-f.born;
      f.growth=reduced.matches?1:1-(1-clamp(since/.53))**3;
      f.wind=.106*f.radius*Math.sin(time*1.2+f.x*.012+Math.cos(f.phase));
      if(f.growth>0) Flowers.stem(c,f,f.growth,f.wind);
    }
    for(const f of flowers) {
      const age=now-f.rang;
      const strength=Math.max(hover===f ? .32 : 0,clamp(1-age/.95));
      if(f.growth>0) Flowers.bloom(c,f,f.growth,f.wind,strength);
      if(age>=0 && age<1 && !reduced.matches) {
        const radius=f.radius*(1+age*2);
        c.globalAlpha=(1-age)**2;
        c.lineWidth=1.25; c.strokeStyle=types[f.k].light;
        c.beginPath(); c.arc(f.x+f.wind,f.y,radius,0,Math.PI*2); c.stroke();
        for(let i=0;i<12;i++){
          const t=i*2.4+f.phase;
          const dist=radius*(.85+i*.045);
          sparkle(c,f.x+Math.cos(t)*dist,f.y+Math.sin(t)*dist-28*age,3.3,types[f.k].light);
        }
        c.globalAlpha=1;
      }
    }
    for(const m of motes) {
      const x=m.x+13*Math.cos(time*.46+m.t);
      const y=m.y+11*Math.sin(time*.65+m.t*3.5);
      c.globalAlpha=.09+.84*(.5+.5*Math.sin(m.t+time*.97))**2;
      glow(c,x,y,m.size*6,'#ffaf3666');
      dot(c,x,y,m.size*.74,'#fff68b');
    }
    c.globalAlpha=1;
  }
  function firefly(now,time) {
    if(now>=fly.leave && flowers.length && !reduced.matches) visit(now);
    if(fly.target) {
      const t=clamp((now-fly.start)/fly.duration);
      const u=t*t*(3-2*t);
      const drift=Math.sin(Math.PI*u);
      fly.x=fly.ax+(fly.target.x+fly.target.wind-fly.ax)*u+drift*16*Math.sin(u*10);
      fly.y=fly.ay+(fly.target.y-5-fly.ay)*u-h*.19*drift;
      if(t===1 && !fly.landed) {
        fly.landed=true;
        if(fly.called || (active && !playing)) sing(fly.target,fly.called ? .83 : .32);
      }
    }
    const x=fly.x, y=fly.y+2*Math.sin(time*2.1);
    glow(c,x,y,18+4*Math.sin(time*3),'#ffe24477');
    glow(c,x,y,8,'#ffed46f0');
    dot(c,x,y,2.55,'#fffdd6');
    for(let sign of [-1,1]){
      c.fillStyle='#fffacaad'; c.beginPath();
      c.ellipse(x+sign*3.1,y-3,2,3.6,sign*(.65+.45*Math.sin(27*time)),0,Math.PI*2); c.fill();
    }
  }
  let previous=-1;
  function draw(ms) {
    requestAnimationFrame(draw);
    if(!land || document.hidden || ms-previous<(reduced.matches?65:25)) return;
    previous=ms;
    const now=ms*.001, time=reduced.matches ? 0 : now;
    sequence(now);
    c.drawImage(land.image,0,0,w,h);
    sky(now,time);
    meadow(now,time);
    connect(now);
    firefly(now,time);
    if(aim && document.activeElement===canvas) {
      c.strokeStyle='#fff5c1'; c.lineWidth=2; c.beginPath();
      c.arc(aim.x,aim.y,16,0,Math.PI*2); c.stroke();
      dot(c,aim.x,aim.y,3,types[selected].color);
    }
  }

  let resizeTimer;
  window.addEventListener('resize',()=>{
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(resize,110);
  });
  resize();
  if(shared) message('Shared garden · Your own garden is saved separately');
  requestAnimationFrame(draw);
})();
