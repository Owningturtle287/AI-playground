// Each sprite is painted just once. The palette and meadow use the same petals.
const Flowers = (() => {
  const {glow, dot, meadow} = Landscape;
  const TAU = Math.PI * 2;
  const types = [
    {name:'Sundrop', voice:'Harp', color:'#ffb233', light:'#fff4a4', dark:'#e66316'},
    {name:'Blushwing', voice:'Music box', color:'#ff659d', light:'#ffd3dc', dark:'#bc296f'},
    {name:'Starwake', voice:'Glass bell', color:'#459fff', light:'#c4faff', dark:'#3456cb'},
    {name:'Duskbell', voice:'Celesta', color:'#ad76ff', light:'#f5cdff', dark:'#8036bf'},
    {name:'Moonfloat', voice:'Flute', color:'#39e8c7', light:'#d2ffdf', dark:'#139b9f'}
  ];
  // The initial melody, expressed as fractions of the viewport and an instrument.
  const initial = [
    [.044,.724,3],[.092,.598,1],[.133,.794,2],[.178,.674,0],[.225,.814,4],
    [.265,.717,3],[.345,.808,1],[.416,.743,2],[.558,.794,4],
    [.635,.751,0],[.722,.808,1],[.787,.652,2],[.824,.793,0],
    [.864,.728,3],[.922,.586,4],[.962,.777,1]
  ];

  function sprite(k) {
    const {color,light,dark}=types[k];
    const image=document.createElement('canvas');
    image.width=image.height=360;
    const c=image.getContext('2d');
    c.translate(180,180); c.scale(70,70);
    glow(c,0,0,2.55,color+'50');
    glow(c,0,0,1.63,color+'80');
    function petal(angle,length,width,shape,opacity=1) {
      c.save(); c.rotate(angle); c.scale(width,length);
      c.globalAlpha=opacity;
      c.beginPath(); c.moveTo(0,0);
      if(shape==='round') {
        c.bezierCurveTo(-.57,-.23,-1.27,-.81,-.63,-.97);
        c.quadraticCurveTo(-.31,-1.07,0,-.95);
        c.bezierCurveTo(.59,-1.18,1.03,-.84,.79,-.51);
        c.quadraticCurveTo(.65,-.24,0,0);
      } else if(shape==='needle') {
        c.bezierCurveTo(-1.48,-.68,-.61,-.78,0,-1.09);
        c.bezierCurveTo(.37,-.74,1.58,-.53,0,0);
      } else {
        c.bezierCurveTo(-.94,-.32,-1.18,-.98,-.06,-1);
        c.bezierCurveTo(1.16,-1,.85,-.32,0,0);
      }
      const g=c.createLinearGradient(-.1,0,.15,-1);
      g.addColorStop(0,light); g.addColorStop(.32,dark); g.addColorStop(.62,color); g.addColorStop(1,light);
      c.fillStyle=g; c.fill();
      c.strokeStyle=light+'b0'; c.lineWidth=.023; c.stroke();
      c.strokeStyle='#fffafa69';
      for(let t of [-1,0,1]) {
        c.beginPath(); c.moveTo(0,-.09); c.quadraticCurveTo(t*.26,-.53,t*.41,-.78); c.stroke();
      }
      c.restore();
    }
    const ring=(count,turn,length,width,shape,alpha)=>{
      for (let i=0;i<count;i++) petal(turn+TAU*i/count, length*(1+.037*Math.sin(i*11)),width,shape,alpha);
    };
    if(k===0) {
      ring(13,.21,.91,.21,'long',.78);
      ring(13,0,1,.205,'long',1);
    } else if(k===1) {
      ring(7,.43,.95,.46,'round',.8);
      ring(7,0,.96,.485,'round',.96);
    } else if(k===2) {
      ring(5,.62,.74,.27,'needle',.95);
      ring(5,0,1.04,.47,'needle',1);
      ring(5,0,.55,.17,'needle',.82);
    } else if(k===3) {
      // A nodding bell with a scalloped edge and dangling pollen.
      c.rotate(-.27);
      c.translate(0,.39);
      const bell=c.createLinearGradient(-.62,-1.12,.45,.53);
      bell.addColorStop(0,light); bell.addColorStop(.34,color);
      bell.addColorStop(.68,dark); bell.addColorStop(1,light);
      c.fillStyle=bell;
      c.beginPath(); c.moveTo(-.9,.04);
      c.bezierCurveTo(-.52,-.38,-.74,-1.23,0,-1.23);
      c.bezierCurveTo(.71,-1.23,.58,-.39,.9,.04);
      c.quadraticCurveTo(0,.61,-.9,.04); c.fill();
      c.fillStyle=dark;
      c.beginPath(); c.ellipse(0,.05,.79,.23,0,0,TAU); c.fill();
      c.strokeStyle='#fff3bb'; c.lineWidth=.035;
      for(let i=-1;i<=1;i++) {
        c.beginPath(); c.moveTo(i*.14,-.16); c.lineTo(i*.24,.49-.13*i*i); c.stroke();
        dot(c,i*.24,.49-.13*i*i,.074,'#fff5bd');
      }
      for(let i of [-2,2,-1,1,0]){
        c.save(); c.translate(0,-1.21);
        petal(Math.PI-i*.324,1.5-Math.abs(i)*.022,.34,'long',.88);
        c.restore();
      }
    } else {
      c.translate(0,.31);
      for(let i=-3;i<=3;i++) petal(i*.52,1.18-.028*Math.abs(i),.42,'needle',.91);
      for(let i=-2;i<=2;i++) petal(Math.PI+i*.67,.35+i*i*.16,.38,'needle',.92);
      for(let i=-2;i<=2;i++) petal(i*.7,.69,.32,'needle',1);
    }
    const size = k===0 ? .265 : .19;
    glow(c,0,0,.75,'#fff7b0cf');
    if(k===3) return image;
    dot(c,0,0,size,'#ffb647');
    for(let i=0;i<18;i++) {
      const a=i*TAU/18;
      const r=size*(1.18+.28*Math.cos(a*9));
      dot(c,Math.cos(a)*r,Math.sin(a)*r,.028,'#fff6aa');
    }
    glow(c,0,0,.51,'#fffbd7ee');
    dot(c,0,0,size*.62,'#fffdd9');
    return image;
  }
  const sprites=types.map((_,i)=>sprite(i));
  function stamp(c,k,r) {
    const s=r*180/70;
    c.drawImage(sprites[k],-s,-s,2*s,2*s);
  }
  function layout(seed,w,h,ceiling=h) {
    const {u,v,k}=seed;
    const phase=(u*353+v*112+k*1.67)%TAU;
    const ground=meadow(u)*h;
    const scale=Math.min(1.6, Math.max(.58,w/1050), Math.max(.54,h/780));
    const radius=(22+6*Math.sin(phase*17)+4*(v>.67))*scale;
    const x=Math.max(radius,Math.min(w-radius,u*w));
    const sky=v<.46;
    // Keep the original height differences on short displays, where the
    // control tray would otherwise flatten several rows into a single line.
    const base=ceiling-radius-3;
    const top=h*.46;
    const span=Math.max(0,Math.min(.37*h,base-top));
    const placed=span<.37*h ? top+(v-.46)*span/.37 : v*h;
    const y=Math.min(base,sky ? ground-h*(.155-v*.25) : placed);
    const rootY=Math.max(ground+65*scale,y+radius*4.7);
    const bend=Math.cos(phase*4)*radius*1.71;
    return {seed,x,y,k,phase,radius,rootY,bend,sky};
  }
  function stem(c,f,growth,wind) {
    const {x,y,k,rootY,bend,radius:r,phase}=f;
    const top=rootY+(y-rootY)*growth;
    const size=r/24;
    const bottom=x+bend;
    const mid=x-bend*.89+wind;
    const height=rootY-top;
    const tone=types[k].color;
    const g=c.createLinearGradient(x,top,x,rootY);
    g.addColorStop(0,types[k].light);
    g.addColorStop(.21,tone+'c2');
    g.addColorStop(.52,'#40b59e');
    g.addColorStop(1,'#1c516800');
    c.lineWidth=2.1*size; c.strokeStyle=g;
    c.beginPath(); c.moveTo(bottom,rootY);
    c.quadraticCurveTo(mid,top+height*.5,x+wind,top); c.stroke();
    // Leaves grow on alternating sides of the curved stem.
    for(let i=0;i<4;i++){
      const t=.295+i*.168+.045*Math.sin(phase*6+i*3);
      const length=r*(1.19+.4*Math.cos(i*3.9+phase))*growth;
      const px=bottom*t*t + 2*mid*t*(1-t)+(x+wind)*(1-t)**2;
      c.save(); c.translate(px,top+height*t);
      c.scale((i%2===0 ? 1 : -1)*(phase>3 ? -1 : 1), 1+.23*Math.sin(phase+i));
      c.globalAlpha=.96-i*.14;
      c.rotate(Math.sin(phase+i)*.42);
      const leaf=c.createLinearGradient(0,0,length,-length);
      leaf.addColorStop(0,'#115260'); leaf.addColorStop(.65,'#258e84'); leaf.addColorStop(1,types[k].light+'ce');
      c.fillStyle=leaf;
      c.beginPath(); c.moveTo(0,0);
      c.bezierCurveTo(length*.25,-length*.84,length*.75,-length*.61,length,-length*.86);
      c.quadraticCurveTo(length*.80,-length*.04,0,0); c.fill();
      c.strokeStyle='#c0ffbe65'; c.lineWidth=.68*size;
      c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(length*.34,-length*.36,length*.80,-length*.64); c.stroke();
      c.restore();
    }
  }
  function bloom(c,f,growth,wind,pulse) {
    const {x,y,k,phase,rootY,radius:r}=f;
    c.save();
    c.translate(x+wind, rootY+(y-rootY)*growth);
    c.rotate(.34*Math.sin(phase)+wind*.02);
    c.scale(1,.85+.10*Math.sin(phase*2));
    if(pulse>0){
      c.globalAlpha=pulse;
      glow(c,0,0,r*3,types[k].color+'b0');
      c.globalAlpha=1;
    }
    stamp(c,k,r*growth*(1+.2*pulse));
    c.restore();
  }
  return {types,initial,layout,stem,bloom,stamp};
})();
