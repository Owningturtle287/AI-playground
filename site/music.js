// Single audio context, five additive voices, one quiet echo across the lake.
const Music = (() => {
  let audio, mixer, master;
  const voices=[
    // attack (seconds), decay, octave shift, frequency ratios and levels
    [.009,2.25, 0, [[1,1],[2,.34],[3,.18],[4,.08],[5,.025]]],
    [.013,2.40, 0, [[1,1],[2,.24],[3.01,.12],[5.99,.065]]],
    [.026,2.70, 1, [[1,.71],[2.005,.12],[2.99,.055],[4.12,.023]]],
    [.022,2.05, 0, [[1,.88],[1.003,.20],[3,.08],[5.42,.06]]],
    [.143,2.95,-1, [[1,1],[.996,.3],[2,.16],[3,.04]]]
  ];
  function start() {
    if (!audio) {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      audio=new Audio();
      master=audio.createGain();
      master.gain.value=.54;
      master.connect(audio.destination);
      const limiter=audio.createDynamicsCompressor();
      limiter.threshold.value=-18;
      limiter.ratio.value=6;
      limiter.connect(master);
      mixer=audio.createGain();
      mixer.connect(limiter);
      const delay=audio.createDelay();
      delay.delayTime.value=.39;
      const trail=audio.createGain();
      trail.gain.value=.19;
      mixer.connect(delay).connect(trail);
      trail.connect(delay); trail.connect(limiter);
    }
    if(audio.state!=='running') audio.resume().catch(()=>{});
    return true;
  }
  function volume(on) {
    if(audio) master.gain.setTargetAtTime(on ? .54 : 0, audio.currentTime, .018);
  }
  function pitch({v,k}) {
    // D major pentatonic. More steps are within reach in the meadow itself.
    const step=Math.max(0,Math.round(v>.46 ? (.925-v)*18 : 8+(.46-v)*10));
    return 50 + 12*(Math.floor(step/5)+voices[k][2]) + [0,2,4,7,9][step%5];
  }
  function note(seed,strength=1) {
    if(!audio || document.hidden) return;
    const [attack,decay,,partials]=voices[seed.k];
    const hz=440*2**((pitch(seed)-69)/12);
    const start=audio.currentTime+.006;
    const pan=audio.createStereoPanner ? audio.createStereoPanner() : audio.createGain();
    if(pan.pan) pan.pan.value=(seed.u-.5)*1.24;
    pan.connect(mixer);
    for(const [i,[ratio,level]] of partials.entries()) {
      const wave=audio.createOscillator();
      wave.frequency.value=hz*ratio;
      const g=audio.createGain();
      const end=start+attack+decay/Math.sqrt(ratio);
      const peak=.235*strength*level*Math.min(1.15,(420/hz)**.48);
      g.gain.setValueAtTime(0,start);
      g.gain.linearRampToValueAtTime(peak,start+attack);
      g.gain.exponentialRampToValueAtTime(.0001,end);
      wave.connect(g).connect(pan);
      wave.start(start); wave.stop(end+.01);
      if(i===0) wave.onended=()=>pan.disconnect();
    }
  }
  return {start,note,volume,pitch};
})();
