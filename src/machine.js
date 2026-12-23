// The parts, the physics, and the rule for what counts as a step.
// A machine is a list of parts {t: type, x, y, d: 1 or -1 (faces right or left), a, b: two dials from 0 to 1}.
var Machine = (pl => {
  const W = 12, H = 12, V = (x, y) => new pl.Vec2(x, y), DT = 1 / 60, { sin, cos } = DM;
  const START = { x: 1.1, y: H - .3 };
  const between = (lo, hi, k) => lo + (hi - lo) * k;

  // size: the room a part needs [left, bottom, right, top] when it faces right.
  // hit: where something should land to set it off. max: how many a machine may have.
  // build(m, p): makes the bodies. act(m, p, part): what it does, `wait` seconds after its first touch.
  const TYPES = {
    ramp: {
      max: 6, len: p => between(1.2, 2.8, p.a), tilt: p => between(.15, .7, p.b),
      size(p) { const l = this.len(p) / 2, s = this.tilt(p); return [-l * cos(s), -l * sin(s) - .08, l * cos(s), l * sin(s) + .1]; },
      hit: () => [-.4, .3],
      build(m, p) { m.fixed(p, 0, 0, -this.tilt(p), [[pl.Box(this.len(p) / 2, .06), .25]]); },
    },
    marble: {
      max: 3, size: () => [-.5, -.1, .5, .55], hit: () => [-.1, .3],
      build(m, p) { m.shelf(p, -.45, .45); m.thing(p, 0, .29, 0, pl.Circle(.23), 1.6, 'ball'); },
    },
    dominoes: {
      max: 3, n: p => 3 + Math.min(4, Math.floor(p.a * 5)),
      size(p) { return [-.25, -.1, (this.n(p) - 1) * .34 + .1, 1]; }, hit: () => [-.05, .8],
      build(m, p) { const n = this.n(p); m.shelf(p, -.25, (n - 1) * .34 + .07); for (let i = 0; i < n; i++) m.thing(p, i * .34, .5, 0, pl.Box(.06, .44), 1.2, 'domino'); },
    },
    seesaw: {
      max: 2, size: () => [-1.2, -.55, 1.2, .7], hit: () => [.95, .5],
      build(m, p) {
        const g = m.fixed(p, 0, 0, 0, [], 'post'), s = .3, c = cos(s), n = sin(s), k = -.92;
        const plank = m.thing(p, 0, 0, s, pl.Box(1.15, .05), .5, 'plank');
        m.world.createJoint(new pl.RevoluteJoint({ enableLimit: true, lowerAngle: p.d > 0 ? -2 * s : 0, upperAngle: p.d > 0 ? 0 : 2 * s }, g, plank, V(p.x, p.y)));
        m.thing(p, k * c - .22 * n, k * n + .22 * c, s, pl.Box(.17, .17), .35, 'cheese');
      },
    },
    hammer: {
      max: 2, len: p => between(.9, 1.7, p.a),
      size(p) { return [-.35, -.2, .4, this.len(p) + .25]; }, hit(p) { return [-.2, this.len(p)]; },
      build(m, p) {
        const l = this.len(p), g = m.fixed(p, 0, 0, 0, [], 'nail'), h = m.thing(p, .04, l, 0, pl.Box(.34, .2), 2.2, 'hammer');
        h.setAngularDamping(.25); m.world.createJoint(new pl.RevoluteJoint({}, g, h, V(p.x, p.y)));
      },
    },
    toaster: {
      max: 2, size: () => [-.5, 0, .5, 1.2], hit: () => [-.35, .8],
      build(m, p) { m.fixed(p, 0, .36, 0, [[pl.Box(.46, .36), .4]], 'toaster', true); m.thing(p, 0, .95, 0, pl.Box(.2, .22), .8, 'toast'); },
      wait: .25, act(m, p, part) { const b = part.get('toast'); b.setLinearVelocity(V(p.d * between(.3, 3.6, p.b), between(6, 11.5, p.a))); b.setAngularVelocity(p.d * -3); },
    },
    glove: {
      max: 2, reach: p => between(.9, 2, p.a), size: () => [-.45, -.32, .75, .32], hit: () => [-.1, .4],
      build(m, p) { m.fixed(p, -.12, 0, 0, [[pl.Box(.3, .3), .3]], 'gbox', true); m.driven(p, .45, 0, pl.Circle(.24), 'glove'); },
      wait: .12, act(m, p, part) { part.drive(part.get('glove'), 9 * p.d, this.reach(p)); },
    },
    cat: {
      max: 2, end: p => between(1.55, 2.95, p.a), size(p) { return [-.55, -.1, this.end(p) + .05, .95]; }, hit: () => [-.1, .8],
      build(m, p) { const e = this.end(p); m.shelf(p, -.5, e); m.driven(p, 0, .33, pl.Box(.42, .25), 'cat'); m.thing(p, e - .28, .38, 0, pl.Box(.15, .3), 1.1, 'vase'); },
      wait: .5, act(m, p, part) { part.drive(part.get('cat'), 1.9 * p.d, this.end(p) - .42); },
    },
    balloon: {
      max: 2, size: () => [-.36, -.75, .36, .4], hit: () => [0, .3],
      build(m, p) { const b = m.thing(p, 0, 0, 0, pl.Circle(between(.3, .36, p.a)), .5, 'balloon'); b.setGravityScale(-between(.25, .6, p.b)); b.setLinearDamping(.8); },
    },
    bottle: {
      max: 2, tilt: p => between(.1, 1.45, p.a), hit: () => [-.1, .35],
      size(p) { const c = cos(this.tilt(p)), s = sin(this.tilt(p)); return [-.55 * c - .18 * s, -.55 * s - .18 * c, .78 * c + .18 * s, .78 * s + .18 * c]; },
      build(m, p) { const t = this.tilt(p); m.fixed(p, 0, 0, t, [[pl.Box(.5, .17), .3]], 'bottle', true); m.thing(p, .66 * cos(t), .66 * sin(t), t, pl.Box(.12, .09), 1.6, 'cork'); },
      wait: .2, act(m, p, part) { const t = this.tilt(p), v = between(6, 12, p.b); part.get('cork').setLinearVelocity(V(p.d * v * cos(t), v * sin(t))); },
    },
  };

  const boxOf = p => { const [l, b, r, t] = TYPES[p.t].size(p); return p.d > 0 ? [p.x + l, p.y + b, p.x + r, p.y + t] : [p.x - r, p.y + b, p.x - l, p.y + t]; };
  const buttonBox = b => [b.x - .6, b.y - .75, b.x + .6, b.y + .35];
  const apart = (a, b) => a[0] >= b[2] || b[0] >= a[2] || a[1] >= b[3] || b[1] >= a[3];
  // Parts may not overlap each other, the button, the pipe or the walls.
  function fits(parts, button) {
    const boxes = [buttonBox(button), [START.x - .4, H - 1, START.x + .4, H]], count = {};
    for (const p of parts) {
      if ((count[p.t] = (count[p.t] || 0) + 1) > TYPES[p.t].max) return false;
      const q = boxOf(p); if (q[0] < .05 || q[2] > W - .05 || q[1] < .1 || q[3] > H - .1) return false;
      for (const o of boxes) if (!apart(q, o)) return false;
      boxes.push(q);
    }
    return true;
  }

  class Part {
    constructor(i, p) { this.i = i; this.p = p; this.bodies = []; this.by = null; this.at = null; this.depth = 0; this.used = false; this.moving = null; }
    get(kind) { return this.bodies.find(b => b.kind === kind); }
    // Motor-driven things (the cat, the glove) go a set distance and stop.
    drive(b, v, far) { this.moving = { b, v, far, x: b.getPosition().x }; b.setLinearVelocity(V(v, 0)); }
    steer() { const m = this.moving; if (m && Math.abs(m.b.getPosition().x - m.x) >= m.far) { m.b.setLinearVelocity(V(0, 0)); this.moving = null; } }
  }

  class Run {
    constructor(parts, button, skip = -1) {
      this.button = button; this.t = 0; this.steps = 0; this.pressed = null; this.last = 0; this.events = [];
      const w = this.world = new pl.World({ gravity: V(0, -10), allowSleep: true });
      const room = w.createBody(); for (const [a, b] of [[V(0, 0), V(W, 0)], [V(0, 0), V(0, H + 6)], [V(W, 0), V(W, H + 6)]]) room.createFixture(new pl.Edge(a, b), { friction: .5 });
      const at = V(button.x, button.y);
      w.createBody(at).createFixture(pl.Box(.56, .3, V(0, -.35)), { friction: .5 });
      const cap = w.createBody(at); cap.createFixture(pl.Box(.45, .1, V(0, .05)), { friction: .5 }); cap.isButton = true;
      this.first = new Part(-1, null); this.first.at = 0; this.first.used = true; this.now = this.first;
      this.thing({ ...START, d: 1 }, 0, 0, 0, pl.Circle(.23), 1.6, 'start').setAwake(true);
      this.parts = parts.map((p, i) => new Part(i, p));
      for (const part of this.parts) if (part.i !== skip) { this.now = part; TYPES[part.p.t].build(this, part.p); }
      w.on('begin-contact', c => this.touch(c));
    }
    body(p, x, y, angle, type, kind) { const b = this.world.createBody({ type, position: V(p.x + p.d * x, p.y + y), angle: p.d * angle, awake: type !== 'dynamic', angularDamping: .8 }); b.kind = kind; b.part = this.now; this.now.bodies.push(b); return b; }
    // Fixed furniture. Touching it only sets the part off when trigger is true.
    fixed(p, x, y, angle, shapes, kind = p.t, trigger = false) { const b = this.body(p, x, y, angle, 'static', kind); b.trigger = trigger; for (const [s, friction] of shapes) b.createFixture(s, { friction, restitution: .1 }); return b; }
    shelf(p, l, r) { const b = this.fixed(p, (l + r) / 2, 0, 0, [[pl.Box((r - l) / 2, .06), .45]], 'shelf'); b.half = (r - l) / 2; return b; }
    // Loose things sleep exactly where they stand until something touches them.
    thing(p, x, y, angle, shape, density, kind) { const b = this.body(p, x, y, angle, 'dynamic', kind); b.trigger = true; b.createFixture(shape, { density, friction: .35, restitution: .15 }); return b; }
    driven(p, x, y, shape, kind) { const b = this.body(p, x, y, 0, 'kinematic', kind); b.trigger = true; b.createFixture(shape, { friction: .1, restitution: .1 }); return b; }

    touch(c) {
      const A = c.getFixtureA().getBody(), B = c.getFixtureB().getBody();
      for (const [a, b] of [[A, B], [B, A]]) {
        const from = a.part; if (!from || from.at === null || a.isStatic()) continue;
        if (b.isButton) {
          if (!this.pressed && a.getPosition().y > this.button.y + .1 && Math.abs(c.getWorldManifold(null).normal.y) > .7) { this.pressed = { by: from, at: this.t }; this.events.push(['press', b, a]); }
        } else if (b.part && b.part !== from) {
          b.part.used = true;
          if (b.trigger && b.part.at === null) { b.part.by = from; b.part.at = this.last = this.t; b.part.depth = from.depth + 1; this.events.push(['on', b, a]); }
          else this.events.push(['tap', b, a]);
        }
      }
    }
    step() {
      for (const q of this.parts) if (q.at !== null) {
        const T = TYPES[q.p.t];
        if (T.act && !q.done && this.t - q.at >= T.wait) { q.done = true; T.act(this, q.p, q); this.events.push(['act', q.bodies[0]]); }
        q.steer(); if (q.moving || T.act && !q.done) this.last = this.t;
      }
      this.world.step(DT, 6, 3); this.t = ++this.steps * DT;
    }
    // The steps: from whatever pressed the button, back through whatever touched it first, to the first marble.
    chain() { const out = []; for (let q = this.pressed && this.pressed.by; q && q.i >= 0; q = q.by) out.unshift(q.i); return out; }
    get over() { return this.t - this.last > 2.6 || this.t > 60; }
  }
  return { W, H, START, TYPES, Run, fits, boxOf, buttonBox, between, NAMES: Object.keys(TYPES) };
})(planck);
