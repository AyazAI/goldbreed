// Every sound is made here from a few tones and a burst of noise.
var Sound = (() => {
  let ac, noise;
  const tone = (x, t, f0, f1, len, vol, type = 'triangle') => { const o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(x.destination); o.start(t); o.stop(t + len); };
  const hiss = (x, t, freq, len, vol) => { if (!noise || noise.rate !== x) { noise = x.createBuffer(1, x.sampleRate / 2, x.sampleRate); noise.rate = x; const d = noise.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = s * 48271 % 2147483647; d[i] = s / 1073741823 - 1; } } const n = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); n.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(f).connect(g).connect(x.destination); n.start(t); n.stop(t + len); };
  const KIT = {
    tap: (x, t) => tone(x, t, 420, 260, .05, .1), ball: (x, t) => { tone(x, t, 900, 700, .09, .25); tone(x, t, 1500, 1300, .05, .1); },
    domino: (x, t) => { for (let i = 0; i < 4; i++) tone(x, t + i * .09, 640 + i * 60, 420, .05, .22, 'square'); }, plank: (x, t) => { tone(x, t, 180, 420, .22, .35); hiss(x, t, 500, .08, .3); },
    hammer: (x, t) => tone(x, t, 300, 120, .3, .25), toaster: (x, t) => { tone(x, t, 1400, 1380, .05, .15, 'square'); }, toast: (x, t) => { tone(x, t, 300, 900, .14, .35); tone(x, t, 2100, 2080, .5, .15, 'sine'); },
    gbox: (x, t) => { tone(x, t, 160, 600, .12, .35, 'sawtooth'); hiss(x, t + .1, 300, .1, .6); }, cat: (x, t) => { tone(x, t + .1, 520, 900, .14, .2, 'sawtooth'); tone(x, t + .24, 900, 420, .3, .2, 'sawtooth'); },
    balloon: (x, t) => tone(x, t, 300, 1100, .5, .15, 'sine'), bottle: (x, t) => tone(x, t, 700, 500, .05, .2), pop: (x, t) => { tone(x, t, 900, 90, .09, .7); hiss(x, t, 2500, .4, .25); },
    press: (x, t) => { hiss(x, t, 200, .12, .8); tone(x, t, 160, 60, .2, .7); [523, 659, 784, 1047].forEach((f, i) => tone(x, t + .12 + i * .09, f, f, .35, .22)); },
  };
  return { on: true, unlock() { if (!ac) ac = new AudioContext(); ac.resume(); }, play(name) { if (this.on && ac && KIT[name]) KIT[name](ac, ac.currentTime + .005); }, into: (x, name, t) => KIT[name] && KIT[name](x, t) };
})();
