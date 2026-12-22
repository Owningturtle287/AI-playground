// Draw the landscape once per viewport. All positions outside the drawing code
// use CSS pixels, even on a high density display.
const Landscape = (() => {
  const TAU = Math.PI * 2;
  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const rng = random(912);
  const field = Float32Array.from({length: 65536}, () => rng() - .5);
  function noise(x, y) {
    const a = Math.floor(x), b = Math.floor(y);
    let u = x - a, v = y - b;
    u *= u * (3 - 2*u);
    v *= v * (3 - 2*v);
    const i = a + b * 256;
    return (field[i & 65535]*(1-u) + field[(i+1) & 65535]*u) * (1-v) +
      (field[(i+256) & 65535]*(1-u) + field[(i+257) & 65535]*u) * v;
  }
  function fbm(x,y) {
    let n = 0;
    for (let i = 1; i <= 32; i *= 2) n += noise(x*i, y*i)/i;
    return n;
  }
  function gradient(c, y1, y2, ...colors) {
    const g = c.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1), color));
    return g;
  }
  function glow(c,x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle = g;
    c.fillRect(x-r,y-r,r*2,r*2);
  }
  function dot(c,x,y,r,color) {
    c.fillStyle=color;
    c.beginPath(); c.arc(x,y,r,0,TAU); c.fill();
  }
  function sparkle(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x,y-r);
    c.quadraticCurveTo(x+.09*r,y-.09*r,x+.75*r,y);
    c.quadraticCurveTo(x+.09*r,y+.09*r,x,y+r);
    c.quadraticCurveTo(x-.09*r,y+.09*r,x-.75*r,y);
    c.quadraticCurveTo(x-.09*r,y-.09*r,x,y-r);
    c.fill();
  }
  function meadow(u) {
    return .846 - .25 * Math.pow(Math.abs(u-.52)*1.94,1.62) + .012*Math.sin(u*17+1);
  }
  function paint(w,h,dpr) {
    const image = document.createElement('canvas');
    image.width=w*dpr; image.height=h*dpr;
    const c = image.getContext('2d', {alpha:false});
    c.scale(dpr,dpr);
    const rand = random(508);
    const narrow = w/h < .87;
    
    const scale = Math.min(w/640,h/820,1.6);
    const shore = .60*h;
    const moon = {
      x: w*(narrow ? .823 : .764), y:h*(narrow ? .34 : .206),
      r: Math.min(w*(narrow ? .053 : .029), h*.045)
    };
    const stars = [];
    function polygon(color, points) {
      c.fillStyle=color;
      c.beginPath();
      for(const [x,y] of points) c.lineTo(x,y);
      c.closePath(); c.fill();
    }

    // A band of stardust, high cirrus clouds and a warm horizon.
    c.fillStyle=gradient(c,0,shore,'#050d25','#0c1b40','#1b3465','#444982','#966ea1','#f49e97','#ffd297');
    c.fillRect(0,0,w,h);
    glow(c,w*.46,h*.62,h*.4,'#ffad7e61');
    const mist = document.createElement('canvas');
    mist.width = Math.min(1120,Math.ceil(w));
    mist.height = Math.floor(shore*mist.width/w);
    const m = mist.getContext('2d');
    const pixels = m.createImageData(mist.width,mist.height);
    const density = (x,y) => Math.exp(-Math.pow((x-.16-y*.86)*w/h*5,2));
    for(let j=0;j<mist.height;j++) {
      const y=j/mist.height*.6;
      for(let i=0;i<mist.width;i++) {
        const x=i/mist.width, z=x*w/h;
        const at=(j*mist.width+i)*4;
        const n=fbm(z*6,y*6+10);
        const dust=density(x+n*.1,y)*Math.max(0,.30+fbm(z*12,y*12))*Math.max(0,1-y*2.8);
        const cloud=Math.max(0,fbm(z*4+5,(y+.018*n)*43)-.085)*Math.max(0,1-Math.abs(y-.435)*7);
        pixels.data[at]=y>.34?255:120;
        pixels.data[at+1]=y>.34?190:160;
        pixels.data[at+2]=y>.34?198:255;
        pixels.data[at+3]=dust*70+cloud*110+13*n;
      }
    }
    m.putImageData(pixels,0,0); c.drawImage(mist,0,0,w,shore);

    for(let i=0;i<Math.min(4500,w*h*.0029);i++){
      const x=rand()*w, y=rand()*h*.49;
      const k=Math.pow(rand(),7);
      const alpha=(.12+.78*rand())*Math.min(1,(.47-y/h)*7);
      if(alpha<=0 || Math.hypot(x-moon.x,y-moon.y)<moon.r*1.1) continue;
      c.globalAlpha=alpha;
      const color=rand()<.33?'#ffe5ae':'#dae8ff';
      dot(c,x,y,.22+k*.78,color);
      if(k>.91) {
        glow(c,x,y,6,color+'65');
        if(rand()>.5) stars.push({x,y,r:rand()*4+2,t:rand()*20});
      }
    }
    c.globalAlpha=1;
    function constellation(points) {
      const path = points.map(([x,y])=>[x*w,y*h]);
      c.beginPath();
      for(const [x,y] of path) c.lineTo(x,y);
      c.strokeStyle='#bbd8ff3d'; c.lineWidth=.8; c.stroke();
      path.forEach(([x,y],i)=>{
        glow(c,x,y,12,'#c5ddff55');
        sparkle(c,x,y,i%3 ? 3.6:7,'#fff7d8');
        stars.push({x,y,r:i%3 ? 4:8,t:i*.75});
      });
    }
    if(!narrow) {
      constellation([[.109,.218],[.15,.19],[.185,.206],[.203,.164],[.249,.146],[.261,.093],[.219,.084],[.203,.164]]);
      constellation([[.825,.332],[.87,.296],[.891,.314],[.912,.257],[.949,.246]]);
    } else {
      constellation([[.045,.36],[.098,.345],[.138,.352],[.154,.319],[.222,.309]]);
    }

    // Crescent with a soft halo and a crisp inner edge.
    c.save();
    c.translate(moon.x,moon.y);
    const r=moon.r;
    glow(c,0,0,r*4.7,'#f9d68d26');
    glow(c,0,0,r*2.5,'#ffe2a538');
    c.rotate(-.58);
    c.fillStyle='#fff0c5'; c.shadowBlur=r*.52*dpr; c.shadowColor='#ffda8d';
    c.beginPath();
    c.arc(0,0,r,-1.30,1.30,true);
    c.arc(.535*r,0,r,Math.PI-1.30,Math.PI+1.30);
    c.fill();
    c.restore();
    sparkle(c,moon.x+r*.97,moon.y-r*.2,r*.22,'#fff5cf');
    sparkle(c,moon.x+r*.39,moon.y-r*.57,r*.10,'#fffceb');

    // Irregular alpine ridges, getting darker and more detailed toward the shore.
    function pine(x,y,height,color) {
      const radius=height*(.115+.096*rand());
      c.fillStyle=color;
      c.fillRect(x-radius*.07,y-height*.92,radius*.14,height*.93);
      c.beginPath();
      for (let side of [-1,1]) {
        c.moveTo(x,y-height);
        const steps=height>50?32:12;
        for(let j=1;j<=steps;j++) {
          const u=j/steps, v=radius*side*(.04+.96*u)*(.55+rand()*.6);
          const line=y-height*(1-u*.95);
          c.lineTo(x+v,line+Math.abs(v)*(-.04+rand()*.45));
          c.lineTo(x+v*.36,line);
        }
        c.lineTo(x,y-height*.1);
      }
      c.fill();
    }
    function ridge(id,base,steep,rough,light,dark,trees) {
      const color=gradient(c,(base-steep-.06)*h,shore,light,dark);
      const edge=[];
      const peaks=Math.min(1,.55+w/h*.38);
      for(let x=0;x<=w+2;x+=1.5){
        const u=x/w;
        const d=Math.pow(Math.abs(u-.5)*2,1.24);
        const y=h*(base-steep*d+rough*peaks*fbm(3.2*x/h,32*id+.2)+noise(x*.21,id)*.0025);
        edge.push([x,y]);
        if(trees && rand()<.75) pine(x,y+1,1+trees*(.35+rand()*.8)*scale*(.44+d), color);
      }
      polygon(color,[...edge,[w,shore+3],[0,shore+3]]);
    }
    ridge(14,.526,.13,.092,'#675994','#dc8e9a',0);
    ridge(5,.521,.092,.076,'#424e8b','#b47694',0);
    ridge(20,.548,.11,.047,'#283e76','#805e8c',0);
    ridge(6,.568,.084,.043,'#262f66','#685283',5);
    ridge(11,.587,.057,.025,'#132552','#484273',14);
    ridge(1,.599,.05,.01,'#0e2145','#282c56',22);

    // Broken reflections. Longer and coarser ripples appear in the foreground.
    const reflection = document.createElement('canvas');
    reflection.width=image.width; reflection.height=Math.ceil((h-shore)*dpr);
    const offset=shore*dpr-reflection.height;
    reflection.getContext('2d').drawImage(image,0,-offset);
    c.save();
    c.translate(0,shore*2); c.scale(1,-1);
    for(let row=0;row<h-shore;row+=1) {
      const shift=rand()*Math.min(row*.57,24);
      c.drawImage(reflection,0,reflection.height-(row+1)*dpr,w*dpr,dpr,-shift,shore-row-1,w+shift*2,1.2);
    }
    c.restore();
    c.fillStyle=gradient(c,shore,h*.89,'#8665a188','#344789bd','#1a315ad4','#08162a');
    c.fillRect(0,shore,w,h-shore);
    c.save(); c.translate(w*.485,shore); c.scale(1,.56);
    glow(c,0,0,w*.35,'#ffae80ad'); c.restore();
    for(let i=0;i<Math.min(18000,w*10);i++){
      const u=rand(), x=rand()*w, y=shore+h*.28*u*u;
      const warm = Math.abs(x/w-.48)<(.08+.08*rand());
      const color = warm ? '#ffc8aa' : '#b0cbff';
      const size = (.4+rand()*rand()*30)*(u+.23);
      c.globalAlpha = (.03+rand()*.23)*(1-.65*u);
      c.fillStyle = rand()>.56 ? color : '#1b2350';
      c.fillRect(x,y,size,.35+u*1.15);
    }
    c.globalAlpha=1;
    for(let i=0;i<195;i++) {
      const u=rand(), x=.48*w+(rand()+rand()-1)*(.045+u*.08)*w;
      c.fillStyle='#ffe2b872'; c.fillRect(x,shore+u*u*.139*h,rand()*10+1,.65);
    }

    // Near slopes frame a small cabin and its lights.
    function headland(side,reach,depth,tall,color,seed) {
      c.save();
      if(side===1){ c.translate(w,0); c.scale(-1,1) }
      const end=w*reach, y0=shore+depth*h;
      const path=[[0,y0]];
      for(let x=0;x<=end;x+=2){
        const k=1-x/end;
        const y=y0-Math.pow(k,.85)*h*(.115+.06*noise(x/h*5,seed))-.003*h*rand();
        path.push([x,y-2]);
        if(rand()>.23) pine(x,y+2,(.14+.97*k)*tall*h*(.22+.78*rand()),color);
      }
      path.push([end,y0]); polygon(color,path);
      c.fillStyle=color;
      for(let i=0;i<400;i++) {
        const q=rand()**2;
        const x=rand()*end*(1.02-.32*q);
        c.globalAlpha=.68-.5*q;
        c.fillRect(x,y0+q*h*.079,rand()*end*.105,rand()*1.3+.3);
      }
      c.restore();
    }
    headland(-1,.34,.014,.116,'#18264d',4);
    headland(1,.40,.035,.145,'#172549',3);
    headland(-1,.26,.055,.21,'#0c1d39',11);
    const cabinX=.708*w, cabinY=shore+.006*h;
    c.save();
    c.translate(cabinX,cabinY); c.scale(scale,scale);
    glow(c,0,-4,45,'#ff98604d');
    c.fillStyle='#24213a'; c.fillRect(-20,-11,38,12);
    polygon('#492d43',[[-20,0],[-20,-11],[-12,-20],[-3,-11],[-3,0]]);
    c.fillStyle='#211e34'; c.fillRect(8,-24,4,15);
    polygon('#11172e',[[-24,-9],[-12,-23],[11,-23],[22,-9],[-4,-9],[-12,-19],[-20,-9]]);
    c.fillStyle='#fbc58a'; c.fillRect(-12,-23,23,.7);
    for (let x of [-16,-10,1,7,13]){
      glow(c,x,-5,11,'#ff853789');
      c.fillStyle='#ffda85'; c.fillRect(x,-8,2.5,4);
    }
    c.restore();
    for (let i=0;i<75;i++) {
      const v=rand();
      c.fillStyle='#ffa76588';
      c.fillRect(cabinX+(rand()+rand()-1)*w*.023,shore+h*(.035+.085*v*v),rand()*6,.7);
    }
    headland(1,.19,.078,.20,'#0b1933',8);
    for (let i=0;i<24;i++){
      const u=rand()*.062;
      pine((i%2?u:1-u)*w,h*(.74+.08*rand()),h*(.17+rand()*.32), '#08172d');
    }

    // Many layers of blades, bent leaves and wild seed heads.
    c.fillStyle=gradient(c,.65*h,h,'#102743','#081a2d','#050e21');
    c.beginPath(); c.moveTo(0,h);
    for(let x=0;x<=w;x+=2) c.lineTo(x,meadow(x/w)*h);
    c.lineTo(w,h); c.fill();
    const size = Math.max(.58, Math.min(h/820,w/850,1.6));
    for(let i=0;i<Math.min(11000,6*w);i++) {
      const x=rand()*w, u=x/w;
      const depth=i/(Math.min(11000,6*w));
      const y=h*(meadow(u)+.024+depth*.31);
      const length=(8+rand()**2*64)*size*(1+.45*depth);
      const bend=(rand()-.5)*length;
      const width=(.4+rand()**4*6)*size;
      const color=['#102d42','#0b2038','#07172c','#123446','#0c1830','#15404c','#09172b','#18314e'][Math.floor(rand()*8)];
      c.fillStyle=color;
      c.beginPath();
      c.moveTo(x,y); c.quadraticCurveTo(x+width+bend*.12,y-length*.64,x+bend,y-length);
      c.quadraticCurveTo(x-width+bend*.24,y-length*.46,x-width,y); c.fill();
      if(rand()<.045) {
        const d=rand()*1.5+.6;
        c.fillStyle=['#7665ad','#698bc8','#236678','#357184','#c9838a'][i%5];
        for(let j=0;j<6;j++){
          const t=rand()*.24;
          c.beginPath();
          c.ellipse(x+bend*(1-t*2)+(j%2?1:-1)*2,y-length*(1-t),d*size,d*size*1.65,j%2?.6:-.6,0,TAU);
          c.fill();
        }
      }
    }
    c.fillStyle=gradient(c,h*.84,h,'#040b2100','#04091cbe'); c.fillRect(0,h*.84,w,h*.16);
    return {image,stars,moon,shore};
  }
  return {random,glow,dot,sparkle,meadow,paint};
})();
