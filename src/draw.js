// The drawing. World units, y up; everything has a flat colour and an ink outline.
var Draw = (M => {
  const INK = '#1b1410', WALL = '#ffc91f', SHADE = '#eba400', RED = '#e8311f', BLUE = '#2348c7', WHITE = '#fffaf0', PINK = '#ff86ad', TEAL = '#0f9d8c', WOOD = '#c56a24', STEEL = '#b9c9e6', LINE = .055;
  let c, S;
  const shape = (fill, f, w = LINE) => { c.beginPath(); f(); if (fill) { c.fillStyle = fill; c.fill(); } if (w) { c.lineWidth = w; c.strokeStyle = INK; c.stroke(); } };
  const box = (fill, x, y, w, h, r = 0, line) => shape(fill, () => c.roundRect(x, y, w, h, r), line), disc = (fill, x, y, r, line) => shape(fill, () => c.arc(x, y, r, 0, 7), line);
  const path = (fill, pts, close = true, w) => shape(fill, () => { pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); }, w);
  const stroke = (color, w, f) => { c.beginPath(); f(); c.lineWidth = w; c.strokeStyle = color; c.stroke(); };
  function text(s, x, y, size, color = INK, font = 'Londrina', max = 99) {
    c.save(); c.translate(x, y); c.scale(1 / S, -1 / S); c.font = `900 ${size * S}px ${font}, sans-serif`; const w = c.measureText(s).width; if (w > max * S) c.scale(max * S / w, max * S / w);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, 0, size * S * .04); c.restore();
  }
  const marble = (r, a, b) => { disc(a, 0, 0, r); stroke(b, r * .42, () => c.arc(r * .1, -r * .1, r * .45, .3, 2.6)); disc(WHITE, -r * .35, r * .4, r * .16, 0); };

  // One drawing for each kind of body. t: seconds, on: when its part was set off (or null).
  const LOOK = {
    start: () => marble(.23, RED, PINK), ball: () => marble(.23, BLUE, '#7fb0ff'),
    shelf(b) { const h = b.half; for (const x of h > .8 ? [-h * .6, h * .6] : [0]) path(STEEL, [[x - .06, -.05], [x + .06, -.05], [x + .06, -.3], [x - .06, -.3]]); box(WOOD, -h, -.07, h * 2, .13, .03); },
    ramp(b, p) { const h = M.TYPES.ramp.len(p) / 2; box(WOOD, -h, -.07, h * 2, .13, .03); for (const x of [-h + .18, h - .18]) disc(STEEL, x, 0, .035, .03); },
    domino() { box(WHITE, -.075, -.44, .15, .88, .04); stroke(INK, .04, () => { c.moveTo(-.07, 0); c.lineTo(.07, 0); }); for (const y of [-.28, -.16, .22]) disc(INK, 0, y, .032, 0); },
    post() { path(BLUE, [[0, .06], [.34, -.5], [-.34, -.5]]); disc(WHITE, 0, -.02, .07); },
    plank() { box(RED, -1.15, -.055, 2.3, .11, .04); },
    cheese() { box('#ff8a1c', -.18, -.18, .36, .36, .05); for (const [x, y, r] of [[-.07, .06, .06], [.08, -.06, .045], [.09, .1, .03], [-.08, -.1, .03]]) disc('#c94f00', x, y, r, 0); },
    nail() { disc(STEEL, 0, 0, .1); },
    hammer(b, p) { const l = M.TYPES.hammer.len(p); box(WOOD, -.055, -l, .11, l, .03); box(STEEL, -.36, -.21, .72, .42, .06); box(BLUE, -.36, -.21, .17, .42, .05); },
    toaster(b, p, on) { box(STEEL, -.47, -.36, .94, .72, .16); box(INK, -.27, .29, .54, .08, .03, 0); stroke(WHITE, .05, () => { c.moveTo(-.32, -.12); c.lineTo(-.32, .14); }); disc(on === null ? RED : TEAL, .27, on === null ? .1 : -.12, .07); box(INK, -.36, -.42, .14, .08, .02, 0); box(INK, .22, -.42, .14, .08, .02, 0); },
    toast() { shape('#d98a3d', () => { c.moveTo(-.18, -.22); c.lineTo(.18, -.22); c.lineTo(.18, .06); c.arc(.11, .11, .11, -.3, 1.7); c.lineTo(-.11, .22); c.arc(-.11, .11, .11, 1.4, 3.5); c.closePath(); }); box('#ffdf9e', -.11, -.15, .22, .24, .05, 0); },
    gbox() { box(BLUE, -.31, -.31, .62, .62, .06); path(WHITE, [[.02, .2], [-.13, -.03], [0, -.03], [-.05, -.2], [.12, .05], [-.01, .05]], true, .03); },
    glove() { shape(RED, () => c.ellipse(0, 0, .27, .25, 0, 0, 7)); shape(RED, () => c.ellipse(-.05, .15, .15, .09, .3, 0, 7)); box(WHITE, -.34, -.15, .12, .3, .04); },
    cat(b, p, on, t) {
      const awake = on !== null && t - on > .3, walk = b.getLinearVelocity().x ? Math.sin(t * 16) * .1 : 0, y = awake ? .06 : -.03;
      stroke(INK, .1, () => { c.moveTo(-.34, y); if (awake) c.quadraticCurveTo(-.62, .1, -.5, .52 + walk); else c.quadraticCurveTo(-.6, -.24, -.1, -.22); });
      if (awake) for (const [x, k] of [[-.28, 1], [-.14, -1], [.12, 1], [.26, -1]]) stroke(INK, .1, () => { c.moveTo(x, -.05); c.lineTo(x + walk * k, -.21); });
      disc(INK, -.12, y - (awake ? 0 : .02), awake ? .2 : .23, 0); box(INK, -.34, y - .15, .62, awake ? .28 : .3, .14, 0);
      const hx = awake ? .3 : .22, hy = awake ? .2 : .02; disc(INK, hx, hy, .19, 0); path(INK, [[hx - .18, hy + .06], [hx - .13, hy + .3], [hx - .01, hy + .16]], true, 0); path(INK, [[hx + .18, hy + .06], [hx + .13, hy + .3], [hx + .01, hy + .16]], true, 0);
      if (awake) { for (const x of [-.06, .08]) { disc(WHITE, hx + x, hy + .02, .055, 0); disc(INK, hx + x + .02, hy + .02, .025, 0); } } else for (const x of [-.07, .07]) stroke(WHITE, .025, () => c.arc(hx + x, hy + .03, .04, 3.3, 6.1));
      disc(PINK, hx + .01, hy - .06, .025, 0);
      if (!awake) { c.save(); c.scale(Math.sign(c.flip), 1); for (const k of [0, 1]) { const f = (t * .5 + k * .5) % 1; text('z', (.3 + f * .25) * c.flip, .3 + f * .35, .2 + f * .08); } c.restore(); }
    },
    vase() { stroke(TEAL, .05, () => { c.moveTo(0, .25); c.lineTo(.02, .42); }); for (let i = 0; i < 5; i++) disc(PINK, .02 + Math.cos(i * 1.257) * .08, .46 + Math.sin(i * 1.257) * .08, .055, .03); disc(WHITE, .02, .46, .05, 0); shape(TEAL, () => { c.moveTo(-.07, .3); c.lineTo(.07, .3); c.quadraticCurveTo(.05, .16, .16, .02); c.quadraticCurveTo(.18, -.2, .1, -.3); c.lineTo(-.1, -.3); c.quadraticCurveTo(-.18, -.2, -.16, .02); c.quadraticCurveTo(-.05, .16, -.07, .3); }); stroke(WHITE, .05, () => { c.moveTo(-.13, -.06); c.lineTo(.13, -.06); }); },
    balloon(b, p, on) { stroke(INK, .03, () => { c.moveTo(0, -.36); c.bezierCurveTo(.12, -.5, -.1, -.6, 0, -.75); }); if (on === null) disc(STEEL, 0, -.75, .05); shape(PINK, () => c.ellipse(0, .01, .31, .36, 0, 0, 7)); path(PINK, [[0, -.34], [.07, -.43], [-.07, -.43]]); stroke(WHITE, .05, () => c.arc(-.02, .05, .2, 2, 2.9)); },
    bottle(b, p, on, t) { shape(TEAL, () => { c.moveTo(-.48, .17); c.lineTo(.08, .17); c.quadraticCurveTo(.22, .15, .28, .08); c.lineTo(.54, .08); c.lineTo(.54, -.08); c.lineTo(.28, -.08); c.quadraticCurveTo(.22, -.15, .08, -.17); c.lineTo(-.48, -.17); c.closePath(); }); box(WHITE, -.32, -.17, .3, .34, .02); disc(RED, -.17, 0, .08, 0); if (on !== null && t - on > .2) for (let i = 0; i < 9; i++) { const f = (t - on - .2) * 2.2 - i * .09; if (f > 0 && f < 1) disc(WHITE, .6 + f * .7, Math.sin(i * 5) * .3 * f - f * f * .2, .09 * (1 - f) + .02, .025); } },
    cork() { box('#e0b070', -.13, -.095, .26, .19, .04); },
  };

  let wall;
  function backdrop(w, h) { // printed dots, bigger towards the bottom right, like cheap comic paper
    if (wall && wall.width === w && wall.height === h) return wall; wall = document.createElement('canvas'); wall.width = w; wall.height = h; const g = wall.getContext('2d'), s = w / 12, d = s * .3;
    g.fillStyle = WALL; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb20f'; g.beginPath(); for (let j = 0, y = 0; y < h + d; j++, y += d * .87) for (let x = j % 2 * d / 2; x < w + d; x += d) { const r = d * .5 * Math.max(0, (x / w + y / h) / 2 - .32) * 1.15; if (r > .3) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } }
    g.fill(); return wall;
  }
  let layer;
  // Draws a run. o.label: the button's text, o.order: which step each part is, o.bits: small bursts, o.sketch: only a pale layout.
  function scene(ctx, run, o) {
    const w = ctx.canvas.width, h = ctx.canvas.height; S = w / M.W; if (!layer) layer = document.createElement('canvas'); if (layer.width !== w || layer.height !== h) { layer.width = w; layer.height = h; }
    c = layer.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(S, 0, 0, -S, 0, h); c.lineJoin = c.lineCap = 'round';
    const t = o.t ?? run.t, bn = run.button, down = run.pressed ? .1 : 0;
    const each = (b, part) => { const q = b.getPosition(); c.save(); c.translate(q.x, q.y); c.rotate(b.getAngle()); c.flip = part.p ? part.p.d : 1; c.scale(c.flip, 1); (LOOK[b.kind] || (() => {}))(b, part.p || {}, part.at, t); c.restore(); };
    const all = [run.first, ...run.parts];
    for (const q of all) for (const b of q.bodies) if (b.isStatic()) each(b, q);
    for (const q of run.parts) if (q.p.t === 'glove' && q.bodies.length) { const x0 = q.p.x + q.p.d * .18, x1 = q.get('glove').getPosition().x - q.p.d * .3; if (Math.abs(x1 - x0) > .05) for (const s of [1, -1]) stroke(INK, .05, () => { for (let i = 0; i <= 6; i++) c.lineTo(x0 + (x1 - x0) * i / 6, q.p.y + (i % 2 ? .14 : -.14) * s); }); }
    // the button
    shape('#ff5a3c', () => { c.moveTo(bn.x - .43, bn.y - .08); c.lineTo(bn.x - .43, bn.y - down); c.quadraticCurveTo(bn.x - .4, bn.y + .2 - down, bn.x, bn.y + .2 - down); c.quadraticCurveTo(bn.x + .4, bn.y + .2 - down, bn.x + .43, bn.y - down); c.lineTo(bn.x + .43, bn.y - .08); }); stroke(WHITE, .05, () => { c.moveTo(bn.x - .26, bn.y + .08 - down); c.lineTo(bn.x - .05, bn.y + .12 - down); });
    box(WHITE, bn.x - .59, bn.y - .68, 1.18, .62, .1); text(o.label || 'Press', bn.x, bn.y - .37, .4, INK, 'Londrina', 1.04);
    for (const q of all) for (const b of q.bodies) if (!b.isStatic()) each(b, q);
    // the pipe, in front of the first marble
    const P = M.START; box(STEEL, P.x - .33, P.y - .02, .66, .7, 0); box(STEEL, P.x - .41, P.y - .16, .82, .2, .05); stroke(WHITE, .06, () => { c.moveTo(P.x - .2, P.y + .12); c.lineTo(P.x - .2, M.H); });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(backdrop(w, h), 0, 0);
    // shadow: the same picture in one flat colour, shifted
    c.setTransform(1, 0, 0, 1, 0, 0); if (o.sketch) ctx.globalAlpha = o.sketch;
    if (!shadow) shadow = document.createElement('canvas'); if (shadow.width !== w >> 1 || shadow.height !== h >> 1) { shadow.width = w >> 1; shadow.height = h >> 1; }
    const g = shadow.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(layer, 0, 0, w >> 1, h >> 1); g.globalCompositeOperation = 'source-in'; g.fillStyle = SHADE; g.fillRect(0, 0, w, h);
    ctx.drawImage(shadow, S * .11, S * .13, w, h); ctx.drawImage(layer, 0, 0); ctx.globalAlpha = 1;
    c = ctx; c.setTransform(S, 0, 0, -S, 0, h); c.lineJoin = c.lineCap = 'round';
    if (o.trail) for (const [x, y] of o.trail) disc(INK, x, y, .035, 0);
    if (o.order) run.parts.forEach((q, i) => { const n = o.order[i]; if (!n || !q.bodies.length) return; const [l, b, r, up] = M.boxOf(q.p), lit = q.at !== null, k = lit ? 1 + .7 * Math.max(0, 1 - (t - q.at) * 3) : 1, x = q.p.d > 0 ? l + .02 : r - .02, y = q.p.t === 'balloon' ? b + .1 : b + (q.p.t === 'seesaw' ? .12 : -.02); disc(lit ? RED : WHITE, x, y, .22 * k, .045); text(n, x, y, .32 * k, lit ? WHITE : INK); });
    for (const e of o.bits || []) { const f = (t - e.t) / .35; if (f < 0 || f > 1) continue; for (let i = 0; i < 8; i++) { const a = i * .785 + .3, r0 = .2 + f * .3, r1 = r0 + .22 * (1 - f); stroke(INK, .06, () => { c.moveTo(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0); c.lineTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1); }); } }
    if (o.shout) { // the big burst when the button goes down
      const { s, sub, age } = o.shout, k = Math.min(1, age * 5) * (1 + .15 * Math.max(0, 1 - Math.abs(age - .2) * 8)), x = Math.max(3, Math.min(9, bn.x)), y = bn.y > 6 ? bn.y - 3 : bn.y + 2.9;
      c.save(); c.translate(x, y); c.scale(k, k); c.rotate(.06); const star = (r, fill) => path(fill, Array.from({ length: 28 }, (_, i) => { const a = i * Math.PI / 14, q = i % 2 ? r * .8 : r * (1 + .1 * Math.sin(i * 7)); return [Math.cos(a) * q * 1.35, Math.sin(a) * q]; }), true, .08); star(2, RED); text(s, 0, .28, 1.25, WHITE, 'Londrina', 3.9); text(sub, 0, -.65, .5, WHITE, 'Londrina', 3.4); c.restore();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  let shadow;
  return { scene };
})(Machine);
