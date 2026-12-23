// Evolves a machine in Node, to make an opening machine for the page. The same numbers always give the same machine.
// node tools/breed.js buttonX buttonY seed tries [machine to start from]
const { Evolve } = require('./engine.js'), [x, y, seed, tries, from] = process.argv.slice(2);
const old = from && Evolve.read(from), evo = new Evolve.Evolution({ x: +x, y: +y }, { seed: +seed, from: old ? [old.parts] : [] });
while (evo.tries < +tries) evo.next();
const { parts, result } = evo.best || { parts: [], result: { chain: [] } };
console.log(result.chain.length, seed, result.chain.map(i => parts[i].t).join(' > '), result.time && result.time.toFixed(1) + 's', Evolve.write(parts, evo.button));
