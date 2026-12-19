'use strict';
const fs=require('node:fs');
const {numeros,validarRepo}=require('./actualizaciones.cjs');
const repo=validarRepo(process.env.GITHUB_REPOSITORY || '');
const version=(process.env.VERSION_CD || '').trim();
if(!/^(?:0|[1-9]\d{0,4})\.(?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4}))?$/.test(version)) {
  throw Error('Indica solo los números de la versión, por ejemplo 26.2 o 26.2.1.');
}
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
pkg.version=numeros(version).join('.');
let pagina=fs.readFileSync('Calificador.html','utf8');
const previa=/<title>Calificador Docente v\.(\d+\.\d+(?:\.\d+)?)<\/title>/.exec(pagina);
if(!previa || !pagina.includes('id="switch"')) throw Error('Revisa la página de Calificador Docente. Faltan el título con la versión o el pie de la app.');
pagina=pagina.replaceAll('v.'+previa[1], 'v.'+version);
fs.writeFileSync('inicio.html',pagina);
fs.writeFileSync('configuracion.json',JSON.stringify({repo,version}));
fs.writeFileSync('package.json',JSON.stringify(pkg,null,2)+'\n');
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT,'tag=v'+version+'\n');
console.log('Calificador Docente v.'+version+' · '+repo);
