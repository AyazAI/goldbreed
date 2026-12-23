// Makes vendor/planck.js from the planck 1.5.1 npm package.
// Browsers may round Math.sin, cos and atan2 differently, and one different bit is enough to break a
// long chain reaction. So the physics gets its own versions, made only of + - * / which are exact everywhere.
// node tools/vendor.js path/to/node_modules/planck
const fs = require('fs'), dir = process.argv[2];
const src = fs.readFileSync(dir + '/dist/planck.min.js', 'utf8').replace(/\/\/# sourceMappingURL.*/, '');
const DM = `/* planck 1.5.1, MIT, see planck-LICENSE.txt. Changed: Math.sin, cos and atan2 replaced by DM below (tools/vendor.js). */
var DM=(()=>{const P=3.141592653589793,T=2*P;
const sin=x=>{x-=T*Math.round(x/T);if(x>P/2)x=P-x;else if(x<-P/2)x=-P-x;const z=x*x;return x*(1+z*(-1/6+z*(1/120+z*(-1/5040+z*(1/362880+z*(-1/39916800+z/6227020800))))))};
const at=x=>{let k=0;if(x>.4142135623730951){k=P/4;x=(x-1)/(x+1)}const z=x*x;let s=0;for(let n=25;n>0;n-=2)s=(n%4===1?1:-1)/n+z*s;return k+x*s};
const atan=x=>x<0?-atan(-x):x>1?P/2-at(1/x):at(x);
return{sin,cos:x=>sin(x+P/2),atan2:(y,x)=>x>0?atan(y/x):x<0?atan(y/x)+(y<0?-P:P):y>0?P/2:y<0?-P/2:0}})();
`;
fs.writeFileSync(__dirname + '/../vendor/planck.js', DM + src.replace(/Math\.(sin|cos|atan2)\b/g, 'DM.$1'));
fs.copyFileSync(dir + '/LICENSE.txt', __dirname + '/../vendor/planck-LICENSE.txt');
