// Packs everything into one file, index.html. node build.js
const fs = require('fs'), read = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), b64 = f => fs.readFileSync(__dirname + '/font/' + f).toString('base64');
const fonts = [['Londrina', 900, 'LondrinaSolid-Black'], ['Balsamiq', 400, 'BalsamiqSans-Regular'], ['Balsamiq', 700, 'BalsamiqSans-Bold']].map(([n, w, f]) => `@font-face{font-family:${n};font-weight:${w};src:url(data:font/woff2;base64,${b64(f + '.woff2')})}`).join('\n');
const put = { FONTS: fonts, ENGINE: read('vendor/planck.js') + '\nvar planck = globalThis.planck;\n' + read('src/machine.js') + read('src/evolve.js'), PAGE: read('src/draw.js') + read('src/sound.js') + `const FIRST = '${read('src/first.txt').trim()}';\n` + read('src/page.js') };
fs.writeFileSync(__dirname + '/index.html', read('src/index.src.html').replace(/\/\*(FONTS|ENGINE|PAGE)\*\//g, (_, k) => put[k].replace(/<\/script/gi, '<\\/script')));
console.log((fs.statSync(__dirname + '/index.html').size / 1024).toFixed(0) + ' KB');
