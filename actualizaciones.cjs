'use strict';
// Estas funciones solo manejan versiones y nombres de repositorio.
const archivo = 'CalificadorDocente.exe';
function numeros(v) {
  const m = /^v?([0-9]{1,5})\.([0-9]{1,5})(?:\.([0-9]{1,5}))?$/.exec(v);
  if (!m) throw new Error('Usa una versión como 26.2 o 26.2.1.');
  const partes = [Number(m[1]), Number(m[2]), Number(m[3] || 0)];
  if (partes.some(x => x>65535)) throw new Error('El máximo por parte es 65535.');
  return partes;
}
function comparar(a,b) {
  const x=numeros(a), y=numeros(b);
  return x[0]-y[0] || x[1]-y[1] || x[2]-y[2];
}
function validarRepo(repo) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[a-zA-Z0-9_.-]{1,100}$/.test(repo) ||
      ['.','..'].includes(repo.split('/')[1])) throw new Error('Revisa el repositorio.');
  return repo;
}
async function consultar(cfg, solicitar = fetch) {
  const repo = validarRepo(cfg.repo);
  const res = await solicitar('https://api.github.com/repos/'+repo+'/releases/latest', {
    method: 'GET', redirect: 'error', signal: AbortSignal.timeout(12000),
    headers: {Accept:'application/vnd.github+json','User-Agent':'Calificador-Docente/'+cfg.version}
  });
  if (res.status===404) return {estado:'sin-publicar'};
  if (res.status===403 || res.status===429) return {estado:'limite'};
  if (!res.ok) throw new Error('GitHub respondió '+res.status);
  const datos=await res.json();
  if (datos.draft!==false || datos.prerelease!==false) return {estado:'sin-publicar'};
  const tag=datos.tag_name;
  if (typeof tag!=='string' || !/^v\d{1,5}\.\d{1,5}(?:\.\d{1,5})?$/.test(tag)) return {estado:'etiqueta'};
  if (comparar(tag,cfg.version)<=0) return {estado:'actual'};
  if (!Array.isArray(datos.assets) || !datos.assets.some(a=>a.name===archivo && a.state==='uploaded' && a.size>0)) {
    return {estado:'pendiente'};
  }
  // La dirección de destino se construye con el repositorio de compilación.
  // No se ejecuta ningún archivo ni se siguen enlaces del texto de la publicación.
  return {estado:'nueva', tag, url:'https://github.com/'+repo+'/releases/tag/'+tag};
}
module.exports={consultar,comparar,numeros,validarRepo,archivo};
