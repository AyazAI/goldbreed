{
  const $ = id => document.getElementById(id), M = Machine, E = Evolve, cv = $('c'), ctx = cv.getContext('2d');
  // What the parts are called when they do something, and what happens when they're set off.
  const NAME = { start: 'marble', ball: 'marble', domino: 'domino', plank: 'seesaw', cheese: 'cheese', hammer: 'hammer', toast: 'toast', glove: 'boxing glove', cat: 'cat', vase: 'vase', balloon: 'balloon', cork: 'cork' };
  const TELL = { marble: x => `The ${x} knocks ${x === 'marble' ? 'another' : 'a'} marble off its shelf.`, dominoes: x => `The ${x} tips the dominoes.`, seesaw: x => `The ${x} hits the seesaw, which throws its cheese.`, hammer: x => `The ${x} tips the hammer, and down it swings.`, toaster: x => `The ${x} sets off ${x === 'toast' ? 'another' : 'the'} toaster.`, glove: x => `The ${x} sets off ${x === 'boxing glove' ? 'another' : 'the'} boxing glove.`, cat: x => `The ${x} wakes the cat, who goes for the vase.`, balloon: x => `The ${x} frees ${x === 'balloon' ? 'another' : 'the'} balloon.`, bottle: x => `The ${x} pops ${x === 'cork' ? 'another' : 'the'} bottle.` };

  let parts = [], button = { x: 10, y: 1.5 }, label = 'Send', run, order = [], lines = [], steps = 0, mode = 'still', clock = 0, bits = [], shout = null, last = 0;
  let team = [], tries = 0, best = null, before = [], began = 0, sketch = null, stopAt = 0, improved = 0, fresh = false;
  const say = s => { if ($('say').textContent !== s) $('say').textContent = s; };
  const count = n => n + (n === 1 ? ' step' : ' steps');

  // Runs the machine once out of sight, to write down its steps.
  function set(p, b) {
    parts = p; button = b; order = []; lines = []; steps = 0;
    const r = new M.Run(parts, button); while (!r.pressed && !r.over) r.step();
    if (r.pressed) { const chain = r.chain(), how = new Map(r.events.filter(e => e[0] === 'on').map(e => [e[1].part.i, e[2].kind])); steps = chain.length; chain.forEach((i, n) => { order[i] = n + 1; lines[n] = TELL[parts[i].t](NAME[how.get(i)] || 'marble'); }); lines.push(`The ${NAME[r.events.find(e => e[0] === 'press')[2].kind]} presses the button.`); }
    $('list').replaceChildren(...lines.map(s => { const li = document.createElement('li'), t = document.createElement('span'); t.textContent = s; li.append(t); return li; }));
    $('count').textContent = steps ? `How it gets pressed, in ${count(steps)}` : ''; reset();
  }
  const reset = () => { run = new M.Run(parts, button); bits = []; shout = null; mode = 'still'; };
  const idle = () => { reset(); say(steps ? `Ready. ${count(steps)[0].toUpperCase() + count(steps).slice(1)} between you and your button.` : 'Nothing here yet.'); $('go').textContent = 'Press to press the button'; };
  function start() { halt(); if (!steps) return evolve([], 40); reset(); mode = 'run'; clock = 0; say('Here it goes.'); $('go').textContent = 'Start again'; }

  function hear() {
    for (const [what, b, by] of run.events.splice(0)) {
      const { x, y } = (what === 'act' ? b : by).getPosition();
      if (what === 'press') { bits.push({ x: button.x, y: button.y + .2, t: run.t }); shout = { s: 'PRESSED!', sub: `in ${count(steps)}`, from: run.t }; Sound.play('press'); [...$('list').children].at(-1)?.classList.add('on'); say(lines.at(-1)); $('go').textContent = 'Again'; }
      else if (what === 'on') { bits.push({ x, y, t: run.t }); Sound.play({ shelf: 'ball' }[b.kind] || b.kind); const n = order[b.part.i]; if (n && !run.pressed) { say(`${n}. ${lines[n - 1]}`); [...$('list').children].forEach((li, i) => { if (i < n) li.classList.add('on'); }); } }
      else if (what === 'act') Sound.play({ toaster: 'toast', bottle: 'pop' }[b.kind]);
      else if (run.t - last > .08) { last = run.t; Sound.play('tap'); }
    }
  }
  function tick(dt) {
    if (mode === 'run') { clock += dt; while (run.t + 1 / 60 <= clock + 1e-9) { run.step(); hear(); } if (run.pressed ? run.t > run.pressed.at + 6 : run.over) { if (!run.pressed) say('It stopped. Something is in the way.'); mode = 'done'; } }
    if (mode === 'evolve') tend(dt);
  }
  let spare = 0;
  function draw() {
    const now = performance.now() / 1e3;
    if (mode === 'evolve' && sketch) Draw.scene(ctx, sketch.run, { label, sketch: sketch.good ? 1 : .55, trail: sketch.good ? null : sketch.trail, order: sketch.order, t: 0 });
    else Draw.scene(ctx, run, { label, order, bits, t: mode === 'still' ? window.FILM ? spare : now : run.t, shout: shout && run.t > shout.from ? { ...shout, age: run.t - shout.from } : null });
  }

  // Evolution runs in workers, one island each. When one finds a better machine, the others get a copy.
  const source = document.getElementById('engine').textContent + `
    let evo = null, id = 0; const spin = () => { if (!evo) return; const t = Date.now(); let found = null; while (Date.now() - t < 90) { const r = evo.next(); if (r) found = r; } postMessage({ id, tries: evo.tries, latest: evo.latest, found: found && { parts: found.parts, chain: found.result.chain, score: found.score } }); evo.tries = 0; setTimeout(spin); };
    onmessage = ({ data: m }) => { if (m.stop) evo = null; else if (m.adopt) { if (evo && m.id === id) evo.adopt(m.adopt); } else { const idle = !evo; id = m.id; evo = new Evolve.Evolution(m.button, m); if (evo.best) postMessage({ id, tries: evo.tries, latest: evo.latest, found: { parts: evo.best.parts, chain: evo.best.result.chain, score: evo.best.score } }); if (idle) spin(); } };`;
  let round = 0;
  function evolve(from, seconds) {
    if (!team.length && !window.FILM) { const url = URL.createObjectURL(new Blob([source])); team = Array.from({ length: Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1)) }, () => { const w = new Worker(url); w.onmessage = hearFrom; return w; }); }
    round++; before = { parts, button }; tries = 0; best = null; mode = 'evolve'; began = 0; improved = 0; stopAt = seconds; spare = 0; fresh = !from.length; sketch = { run: new M.Run(from.filter(p => M.fits([p], button)), button) };
    team.forEach((w, i) => w.postMessage({ id: round, button, from: from.length ? [from] : [], seed: window.FILM ? i + 1 : Math.random() * 2 ** 31 | 0 }));
    $('go').textContent = 'Stop here'; $('count').textContent = ''; $('list').replaceChildren(); say(from.length ? 'Looking for a new way to reach the button…' : 'Starting with one falling marble and nothing else…');
  }
  // A machine at rest, with dots where its moving things are going to go.
  function attempt(p) {
    const r = new M.Run(p, button), trail = [];
    for (let i = 0; i < 260 && !r.pressed; i++) { r.step(); if (i % 5 === 0) for (const z of [r.first, ...r.parts]) if (z.at !== null) for (const b of z.bodies) if (!b.isStatic() && b.isAwake()) { const { x, y } = b.getPosition(); trail.push([x, y]); } }
    return { run: new M.Run(p, button), trail };
  }
  function hearFrom({ data: m, target }) {
    if (m.id !== round || mode !== 'evolve') return; tries += m.tries; const f = m.found;
    if (f && (!best || f.chain.length > best.chain.length || f.chain.length === best.chain.length && f.score > best.score)) {
      const longer = !best || f.chain.length > best.chain.length; best = f; const o = []; f.chain.forEach((i, n) => o[i] = n + 1);
      if (longer) { improved = began; sketch = { run: new M.Run(f.parts, button), order: o, good: began + .7 }; Sound.play('ball'); }
      for (const w of team) if (w !== target) w.postMessage({ id: round, adopt: f.parts });
    } else if (!(sketch && sketch.good > began) && (!sketch || sketch.good || began - sketch.at > .11)) {
      sketch = { ...attempt(m.latest), at: began };
    }
  }
  // Stops when time is up, or when nothing has improved for a while. If nothing works yet, it keeps going.
  function tend(dt) {
    began += dt; say(best ? `${tries.toLocaleString('en')} tries. Best so far: ${count(best.chain.length)}.` : `${tries.toLocaleString('en')} tries. Nothing has pressed it yet.`);
    if (best && (began > stopAt || began - improved > stopAt / 2.5 && best.chain.length > 4)) finish(); else if (!best && began > 75) { halt(); say('No luck there. Try moving the button.'); set(before.parts, before.button); mode = 'still'; }
  }
  const halt = () => { round++; team.forEach(w => w.postMessage({ stop: true })); if (mode === 'evolve') mode = 'still'; };
  function finish() { const n = tries; halt(); set(best.parts, button); start(); say(`${n.toLocaleString('en')} tries later: ${count(steps)}. Here it goes.`); }

  $('go').onclick = () => { Sound.unlock(); if (mode === 'evolve') { if (best) finish(); else { halt(); set(before.parts, before.button); idle(); } } else start(); };
  $('zero').onclick = () => { Sound.unlock(); halt(); evolve([], 40); }; $('more').onclick = () => { Sound.unlock(); const p = mode === 'evolve' && best ? best.parts : parts; halt(); evolve(p, 30); };
  $('mute').onclick = () => { Sound.on = !Sound.on; $('mute').textContent = Sound.on ? 'Sound on' : 'Sound off'; $('mute').setAttribute('aria-pressed', !Sound.on); };
  $('label').oninput = () => { label = $('label').value.trim() || 'Press'; };
  $('share').onclick = async () => { const url = location.href.split('#')[0] + '#' + E.write(parts, button) + '.' + encodeURIComponent(label); history.replaceState(null, '', url); try { await navigator.clipboard.writeText(url); $('share').textContent = 'Copied'; } catch { $('share').textContent = 'It’s in the address bar'; } setTimeout(() => $('share').textContent = 'Copy link', 2500); };

  // Dragging: the red button, or any part.
  let held = null;
  const where = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * M.W, (1 - (e.clientY - r.top) / r.height) * M.H]; };
  const under = (x, y) => { const inside = ([l, b, r, t], m) => x > l - m && x < r + m && y > b - m && y < t + m; if (inside(M.buttonBox(button), .15)) return -1; let i = parts.findIndex(p => inside(M.boxOf(p), 0)); if (i < 0) i = parts.findIndex(p => inside(M.boxOf(p), .2)); return i < 0 ? null : i; };
  cv.addEventListener('touchstart', e => { const [x, y] = where(e.touches[0]); if (mode !== 'evolve' && under(x, y) !== null) e.preventDefault(); }, { passive: false });
  cv.onpointerdown = e => { Sound.unlock(); if (mode === 'evolve') return; const [x, y] = where(e), i = under(x, y); if (i === null) return; cv.setPointerCapture(e.pointerId); held = { i, x, y, moved: false, from: i < 0 ? { ...button } : { ...parts[i] } }; };
  cv.onpointermove = e => {
    const [x, y] = where(e); if (!held) { cv.style.cursor = mode !== 'evolve' && under(x, y) !== null ? 'grab' : 'default'; return; }
    if (!held.moved && Math.hypot(x - held.x, y - held.y) < .15) return; held.moved = true; cv.style.cursor = 'grabbing';
    const nx = E.grid(held.from.x + x - held.x), ny = E.grid(held.from.y + y - held.y);
    if (held.i < 0) button = { x: Math.max(.7, Math.min(M.W - .7, nx)), y: Math.max(.85, Math.min(M.H - 1.6, ny)) }; else parts = parts.map((p, j) => j === held.i ? { ...p, x: nx, y: ny } : p);
    order = []; reset(); say(held.i < 0 ? 'Drop the button anywhere.' : 'Drop it anywhere it fits.');
  };
  cv.onpointerup = cv.onpointercancel = () => {
    if (!held) return; const h = held; held = null;
    if (!h.moved) { if (h.i < 0 && mode !== 'run') { reset(); run.pressed = { at: 0 }; shout = { s: 'PRESSED!', sub: 'by you, in 1 step', from: -.6 }; Sound.play('press'); say('You pressed it yourself. The machine feels a bit useless now.'); setTimeout(() => { if (mode === 'still') idle(); }, 2600); } return; }
    if (h.i < 0 && button.x < 2.2 && button.y > 9.6) button.y = 9.6;
    if (h.i >= 0 && !M.fits(parts, button)) { set(parts.map((p, j) => j === h.i ? h.from : p), button); return say('It doesn’t fit there.'); }
    const old = parts, b = button; if (M.fits(old, b)) { set(old, b); if (steps) return start(); }
    evolve(old, 12);
  };

  const size = () => { cv.width = cv.height = Math.round(Math.min(1600, cv.clientWidth * (window.FILM ? 1 : Math.min(2, devicePixelRatio)))); };
  addEventListener('resize', size); size();
  const [code, name] = location.hash.slice(1).split('.'), shared = code && E.read(code);
  if (shared && name) { try { label = decodeURIComponent(name).slice(0, 14) || label; } catch { } }
  $('label').value = label; const first = shared || E.read(FIRST); set(first.parts, first.button); idle();
  document.fonts.load('900 20px Londrina').then(() => { if (!window.FILM) { let then = performance.now(); const loop = now => { tick(Math.min(.05, (now - then) / 1e3)); then = now; draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); } });
  // tools/film.js drives the page through this.
  if (window.FILM) window.film = { set, start, tick, draw, say, get done() { return mode === 'done'; }, move(b) { button = b; order = []; reset(); }, at(t) { spare = t; }, show(p, chain) { mode = 'evolve'; const o = []; (chain || []).forEach((i, n) => o[i] = n + 1); sketch = chain ? { run: new M.Run(p, button), order: o, good: 1 } : attempt(p); }, label(s) { label = s; } };
}
