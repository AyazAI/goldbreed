// Films the page for the README and X: the real evolution of the opening machine, its run, then a repair.
// node tools/film.js outdir shard shards     (needs playwright, and tools/story.json from tools/story.js)
const { chromium } = require(process.env.PW || 'playwright'), fs = require('fs'), [dir, shard, shards] = process.argv.slice(2), FPS = 30;
const story = JSON.parse(fs.readFileSync(__dirname + '/story.json', 'utf8'));
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 540, height: 604 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => { console.log(e.message); process.exit(1); });
  await p.addInitScript(() => { window.FILM = true; }); await p.goto('file://' + __dirname + '/../index.html'); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(story => {
    const heard = window.HEARD = []; let k = 0; Sound.play = n => heard.push([k / 30, n]);
    const css = document.createElement('style'); css.textContent = 'canvas{width:540px!important;height:540px}#stage{border:0!important}#say{height:64px!important;font-size:21px!important}'; document.head.append(css); document.getElementById('c').width = document.getElementById('c').height = 1080;
    const plan = [], hold = (n, f) => { for (let i = 0; i < n; i++) plan.push([f, i / n]); }, big = n => n.toLocaleString('en'), steps = n => n + (n === 1 ? ' step' : ' steps');
    const flick = (list, intro) => { let best = 0; for (const s of list) { const was = best; if (s.chain) best = s.chain.length; const now = best; hold(s.chain ? 13 : s.hold || 3, (_, i) => { if (i === 0) { film.show(s.parts, s.chain); if (s.chain) Sound.play('ball'); film.say(now ? `${big(s.tries)} tries. Best so far: ${steps(now)}.` : intro); } }); } };
    const go = speed => (_, i) => { if (i === 0) film.start(); film.tick(speed / 30); };
    hold(60, (_, i) => { if (i === 0) { film.move(story.first.button); film.show([], []); film.say('This button needs pressing.'); } });
    flick(story.first.show, 'Evolution, please make it complicated.');
    hold(8, () => { }); hold(Math.round((story.first.time / 1.2 + 2) * 30), (_, i) => { if (i === 0) film.set(story.first.parts, story.first.button); go(1.2)(_, i); });
    const A = story.first.button, B = story.second.button; hold(48, (f, i) => { if (i === 0) { film.set(story.first.parts, A); film.say('Now move the button.'); } const e = Math.max(0, Math.min(1, f * 1.5 - .25)), s = e * e * (3 - 2 * e); if (i) film.move({ x: A.x + (B.x - A.x) * s, y: A.y + (B.y - A.y) * s }); });
    flick(story.second.show, 'It works out a new way.');
    hold(Math.round((story.second.time / 1.8 + 2) * 30), (_, i) => { if (i === 0) film.set(story.second.parts, B); go(1.8)(_, i); });
    window.frames_ = plan.length; let from = 0; window.next = () => { const [f, u] = plan[k]; from = k && plan[k - 1][0] === f ? from + 1 : 0; film.at(k / 30); f(u, from); k++; };
  }, story);
  const n = await p.evaluate(() => frames_); if (shard === '0') console.log(n / FPS, 'seconds');
  for (let k = 0; k < n; k++) { const mine = Math.floor(k / 20) % shards === +shard; await p.evaluate(d => { next(); if (d) film.draw(); }, mine); if (mine) await p.screenshot({ path: `${dir}/${String(k).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 94, clip: { x: 0, y: 0, width: 540, height: 604 } }); }
  if (shard === '0') {
    const wav = await p.evaluate(async s => { const x = new OfflineAudioContext(1, 44100 * s, 44100); for (const [t, n] of HEARD) Sound.into(x, n, t); const d = (await x.startRendering()).getChannelData(0); let o = ''; for (const v of d) { const q = Math.max(-1, Math.min(1, v * .8)) * 32767 & 65535; o += String.fromCharCode(q & 255, q >> 8); } return btoa(o); }, n / FPS);
    fs.writeFileSync(dir + '/sound.raw', Buffer.from(wav, 'base64'));
  }
  await b.close();
})();
