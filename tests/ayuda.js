// Ayuda para las pruebas del motor: junta los archivos puros (sin pantalla) y los devuelve como texto.
// Así las pruebas ya no dependen de buscar líneas con expresiones regulares.
const fs = require('fs'), path = require('path');
const RAIZ = process.env.RAIZ || path.join(__dirname, '..');
const leer = p => fs.readFileSync(path.join(RAIZ, 'js', p), 'utf8');
const fuente = () => ['nucleo/utilidades.js', 'motor/catorcenas.js', 'motor/intereses.js'].map(leer).join('\n');
module.exports = { fuente };
