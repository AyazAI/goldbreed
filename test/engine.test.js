// node --test test/engine.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const { Machine: M, Evolve: E, DM } = require('../tools/engine.js');
const first = E.read(fs.readFileSync(__dirname + '/../src/first.txt', 'utf8').trim());

test('the opening machine presses the button', () => { const r = E.test(first.parts, first.button); assert(r.pressed); assert.equal(r.steps, new Set(r.chain).size); });
test('every step of it is needed', () => { for (const i of E.test(first.parts, first.button).chain) assert(!E.test(first.parts, first.button, i).pressed, first.parts[i].t); });
test('the same machine always does exactly the same thing', () => assert.deepEqual(E.test(first.parts, first.button), E.test(first.parts, first.button)));
test('a link brings back the same machine', () => { assert.deepEqual(E.read(E.write(first.parts, first.button)), first); for (const bad of ['', 'x', '<b>', 'AAAA' + 'z'.repeat(7), 'A'.repeat(999)]) assert.equal(E.read(bad), null); });
test('our sin, cos and atan2 are right', () => { for (let x = -30; x < 30; x += .37) for (const y of [-2, .1, 3]) { assert(Math.abs(DM.sin(x) - Math.sin(x)) < 1e-9); assert(Math.abs(DM.cos(x) - Math.cos(x)) < 1e-9); assert(Math.abs(DM.atan2(y, x) - Math.atan2(y, x)) < 1e-9); } });
test('starting from nothing, evolution gets the button pressed', () => { for (const [x, y, seed] of [[10, 1.5, 1], [6, 6, 2], [2.5, 2, 3]]) { const e = new E.Evolution({ x, y }, { seed }); while (!e.best && e.tries < 4000) e.next(); assert(e.best, `button at ${x}, ${y}`); assert(e.best.result.steps > 0); } });
test('move the button and it finds a new way', () => { const e = new E.Evolution({ x: 7, y: 5 }, { seed: 1, from: [first.parts] }); while (!e.best && e.tries < 4000) e.next(); assert(e.best); assert(M.fits(e.best.parts, e.button)); });
