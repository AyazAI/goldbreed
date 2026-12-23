// Evolves the opening machine again, writing down what to show in the film, then moves the button and repairs it.
// node tools/story.js x y seed tries x2 y2 seed2 tries2
const { Evolve } = require('./engine.js'), fs = require('fs'), [x, y, seed, tries, x2, y2, seed2, tries2] = process.argv.slice(2).map(Number);
function breed(button, seed, tries, from, picks) {
  const evo = new Evolve.Evolution(button, { seed, from }), show = []; let steps = 0, due = 0, n = 0;
  const record = () => { if (evo.best && evo.best.result.steps > steps) { steps = evo.best.result.steps; show.push({ parts: evo.best.parts, chain: evo.best.result.chain, tries: evo.tries }); } };
  record(); while (evo.tries < tries) { evo.next(); if (evo.tries >= due) { show.push({ parts: evo.latest, tries: evo.tries }); due = tries * (++n / picks) ** 2; } record(); }
  return { button, show, parts: evo.best.parts, time: evo.best.result.time, steps, code: Evolve.write(evo.best.parts, button) };
}
const first = breed({ x, y }, seed, tries, [], 45), second = breed({ x: x2, y: y2 }, seed2, tries2, [first.parts], 14);
console.log(first.steps, first.time, first.code, '\n', second.steps, second.time, second.code, second.show.length);
fs.writeFileSync(__dirname + '/story.json', JSON.stringify({ first, second })); fs.writeFileSync(__dirname + '/../src/first.txt', first.code + '\n');
