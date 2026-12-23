// Evolution. No neural network and no plan: copy a machine, change it, run the physics, keep it if it's better.
var Evolve = (M => {
  // A small random generator, so that a seed always gives the same evolution.
  const random = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const grid = v => Math.round(v * 50) / 50, dial = v => Math.round(Math.max(0, Math.min(1, v)) * 63) / 63;
  const tidy = p => ({ t: p.t, x: grid(p.x), y: grid(p.y), d: p.d, a: dial(p.a), b: dial(p.b) });

  // Runs a machine and reports what happened. path: where each moving thing went, as [part, x, y].
  // near: how close the newest link of the chain got to the button. last: that link.
  function test(parts, button, skip) {
    const run = new M.Run(parts, button, skip), path = []; let near = 12, last = run.first;
    while (!run.pressed && !run.over) {
      run.step();
      for (const q of run.parts) if (q.depth > last.depth) { last = q; near = 12; }
      if (run.steps % 6 === 0) for (const q of [run.first, ...run.parts]) if (q.at !== null) for (const b of q.bodies) if (!b.isStatic() && b.isAwake()) {
        const { x, y } = b.getPosition(); path.push([q.i, x, y]); if (q === last && y > button.y) near = Math.min(near, Math.sqrt((x - button.x) ** 2 + (y - button.y) ** 2));
      }
    }
    const chain = run.chain(), pressed = !!run.pressed;
    return { pressed, chain, last: pressed ? run.pressed.by.i : last.i, steps: pressed ? chain.length : last.depth, near: pressed ? 0 : near, path, time: run.t, used: run.parts.map(q => q.used), deep: run.parts.map(q => q.depth) };
  }

  class Evolution {
    constructor(button, { seed = 1, from = [] } = {}) {
      this.button = button; this.rnd = random(seed); this.tries = 0; this.shelves = new Map(); this.best = null; this.latest = [];
      this.consider([]); for (const parts of from) this.adopt(parts);
    }
    // Starts from an existing machine, and from each shorter machine you get by cutting off its end.
    adopt(parts) {
      parts = parts.filter(p => M.fits([p], this.button)); if (!M.fits(parts, this.button)) return;
      const { deep } = test(parts, this.button);
      for (let n = Math.max(...deep, 0); n > 0; n--) this.consider(parts.filter((_, i) => deep[i] <= n));
    }
    pick(list) { return list[Math.floor(this.rnd() * list.length)]; }
    part(t, x, y) { return { t, x, y, d: this.rnd() < .5 ? 1 : -1, a: this.rnd(), b: this.rnd() }; }

    // One change. New parts go where something already passes, because that's where they can be hit.
    mutate({ parts, result }) {
      const out = parts.map(p => ({ ...p })), k = this.rnd(), rnd = this.rnd;
      if (!out.length || k < .5) {
        const deep = s => s[0] < 0 ? 0 : result.deep[s[0]], most = Math.max(...result.path.map(deep));
        const [, x, y] = this.pick(rnd() < .7 ? result.path.filter(s => deep(s) === most) : result.path);
        const p = this.part(this.pick(M.NAMES), 0, 0), [hx, hy] = M.TYPES[p.t].hit(p);
        p.x = x - p.d * hx + (rnd() - .5) * .5; p.y = y - hy - rnd() * .5; out.push(p);
      } else {
        const i = Math.floor(rnd() * out.length), p = out[i], big = rnd() < .3 ? 1 : .2;
        if (k < .7) { p.x += (rnd() - .5) * 2 * big; p.y += (rnd() - .5) * 2 * big; }
        else if (k < .85) { p.a += (rnd() - .5) * big * 1.5; p.b += (rnd() - .5) * big * 1.5; }
        else if (k < .88) p.d *= -1;
        else if (k < .93) out[i] = this.part(this.pick(M.NAMES), p.x, p.y);
        else out.splice(i, 1);
      }
      return out.map(tidy);
    }

    // Among machines with the same number of steps: more kinds of part, closer to the button, more
    // spread out over the wall, fewer spare parts.
    score(parts, r) { return new Set(r.chain.map(i => parts[i].t)).size * .5 + new Set(parts.map(p => Math.floor(p.x / 3) * 4 + Math.floor(p.y / 3))).size * .3 - r.near - parts.length * .1 + (r.pressed ? 5 : 0); }
    beats(a, b) { return !b || a.result.steps > b.result.steps || a.result.steps === b.result.steps && a.score > b.score; }

    consider(parts) {
      this.tries++; let result = test(parts, this.button);
      // Parts that nothing ever touched did nothing, so they go.
      if (result.used.includes(false)) { parts = parts.filter((_, i) => result.used[i]); result = test(parts, this.button); }
      const one = { parts, result, score: this.score(parts, result) }, p = parts[result.last];
      // There's a shelf for every number of steps. On it is the best machine of every sort: one per kind of last
      // part and where that part is. So a machine that doesn't reach the button yet still gets to have children.
      const shelf = this.shelves.get(result.steps) || new Map(), sort = result.pressed ? 'pressed' + (p ? p.t : '') : p ? p.t + Math.floor(p.x / 3) + Math.floor(p.y / 3) : '';
      if (shelf.has(sort) && one.score <= shelf.get(sort).score || result.pressed && !this.everyPartNeeded(one)) return null;
      shelf.set(sort, one); this.shelves.set(result.steps, shelf);
      return result.pressed && result.steps && this.beats(one, this.best) ? this.best = this.withoutSpares(one) : null;
    }
    // Pressing the button only counts if taking away any one step stops the button from being pressed.
    everyPartNeeded({ parts, result }) { return result.chain.every(i => { this.tries++; return !test(parts, this.button, i).pressed; }); }

    // Clears away parts that get hit but aren't one of the steps, if the machine works just as well without them.
    withoutSpares(one) {
      for (let i = one.parts.length - 1; i >= 0; i--) if (!one.result.chain.includes(i)) {
        const parts = one.parts.filter((_, j) => j !== i), result = test(parts, this.button); this.tries++;
        if (result.pressed && result.steps === one.result.steps && this.everyPartNeeded({ parts, result })) one = { parts, result, score: Math.max(one.score, this.score(parts, result)) };
      }
      return one;
    }

    // One round: pick a shelf, pick a machine from it, try a changed copy. Half the time the shelf is one
    // of the longest, and half the time it's a little longer than the best machine so far.
    next() {
      const keys = [...this.shelves.keys()].sort((a, b) => b - a), far = Math.floor(-Math.log(1 - this.rnd()) * 2);
      const k = this.rnd() < .5 ? Math.min(keys.length - 1, far) : Math.max(0, keys.indexOf(this.best ? this.best.result.steps : 0) - Math.floor(this.rnd() * 4));
      const shelf = [...this.shelves.get(keys[k]).values()], close = [this.pick(shelf), this.pick(shelf), this.pick(shelf)];
      const parent = this.rnd() < .15 && this.best || close.reduce((a, b) => b.score > a.score ? b : a);
      for (let i = 0; i < 20; i++) { const parts = this.mutate(parent); if (M.fits(parts, this.button)) { this.latest = parts; return this.consider(parts); } }
      return null;
    }
  }

  // A machine as text for a link: the button, then seven characters for each part.
  const C = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', two = v => { v = Math.round(v * 50); return C[v >> 6] + C[v & 63]; };
  const write = (parts, b) => two(b.x) + two(b.y) + parts.map(p => C[M.NAMES.indexOf(p.t) * 2 + (p.d > 0 ? 1 : 0)] + two(p.x) + two(p.y) + C[Math.round(p.a * 63)] + C[Math.round(p.b * 63)]).join('');
  function read(s) {
    const n = [...s].map(c => C.indexOf(c)), at = i => (n[i] * 64 + n[i + 1]) / 50; if (n.includes(-1) || n.length < 4 || n.length > 300 || (n.length - 4) % 7) return null;
    const button = { x: at(0), y: at(2) }, parts = []; for (let i = 4; i < n.length; i += 7) { const t = M.NAMES[n[i] >> 1]; if (!t) return null; parts.push({ t, x: at(i + 1), y: at(i + 3), d: n[i] & 1 ? 1 : -1, a: n[i + 5] / 63, b: n[i + 6] / 63 }); }
    return M.fits(parts, button) ? { button, parts } : null;
  }
  return { Evolution, test, write, read, grid };
})(Machine);
