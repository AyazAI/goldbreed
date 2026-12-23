// Loads the same code the page uses, for Node.
const fs = require('fs'), path = require('path'), at = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
module.exports = new Function('exports', 'module', 'define', at('vendor/planck.js') + '\nvar planck = globalThis.planck;\n' + at('src/machine.js') + at('src/evolve.js') + '\nreturn { Machine, Evolve, DM };')();
