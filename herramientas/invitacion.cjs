// Cambia el código de invitación. Uso: node herramientas/invitacion.cjs "el-codigo-nuevo"
// En puerta.js solo se guarda la huella. No escribir el código en ningún archivo ni mensaje de commit. Después, subir CACHE en sw.js.
const c = require('crypto'), fs = require('fs'), f = require('path').join(__dirname, '../puerta.js');
const codigo = (process.argv[2] || '').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
if (codigo.length < 10) { console.error('Pon un código de al menos 10 letras o números.'); process.exit(1); }
const sal = c.randomBytes(16), huella = c.pbkdf2Sync(codigo, sal, 600000, 32, 'sha256').toString('hex');
fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/const SAL = .*/, `const SAL = '${sal.toString('hex')}', HUELLA = '${huella}';`));
console.log('Hecho. Sube el número de CACHE en sw.js y publica.');
