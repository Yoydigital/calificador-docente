'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {comparar,consultar,validarRepo,archivo}=require('./actualizaciones.cjs');
const cfg={repo:'prueba-local/calificador',version:'26.2'};
const publicada={tag_name:'v26.10',draft:false,prerelease:false,assets:[{state:'uploaded',name:archivo,size:20}]};
const simular=(cambios={},status=200)=> consultCon(cambios,status);
async function consultCon(cambios,status) {
  return consultar(cfg,async(url,opciones)=>{
    assert.equal(url,'https://api.github.com/repos/prueba-local/calificador/releases/latest');
    assert.equal(opciones.method,'GET');
    assert.equal(opciones.body,undefined);
    return {ok:status===200,status,json:async()=>({...publicada,...cambios})};
  });
}
test('La versión se compara por números',()=>{
 assert.ok(comparar('v26.10','26.2')>0);
 assert.ok(comparar('26.2.1','26.2')>0);
 assert.equal(comparar('26.2.0','v26.2'),0);
 assert.ok(comparar('25.10.9','26.1')<0);
 assert.throws(()=>validarRepo('https://example.org/'));
});
test('Solo se abre la página de esta versión en el repositorio previsto',async()=>{
 const r=await simular({html_url:'https://example.org/'});
 assert.equal(r.url,'https://github.com/prueba-local/calificador/releases/tag/v26.10');
 assert.equal(r.estado,'nueva');
});
test('Sin conexión, con límite o con una publicación incompleta',async()=>{
 assert.equal((await simular({},404)).estado,'sin-publicar');
 assert.equal((await simular({},429)).estado,'limite');
 assert.equal((await simular({assets:[]})).estado,'pendiente');
 assert.equal((await simular({draft:true})).estado,'sin-publicar');
 assert.equal((await simular({prerelease:true})).estado,'sin-publicar');
 assert.equal((await simular({tag_name:'v26.2'})).estado,'actual');
 assert.equal((await simular({tag_name:'v26.4/beta'})).estado,'etiqueta');
 await assert.rejects(consultar(cfg,async()=>{throw new Error('Sin conexión')}));
});
test('El HTML incluye el pie para actualizaciones y el icono',()=>{
 const html=fs.readFileSync('Calificador.html','utf8');
 assert.ok(html.includes('id="switch"'));
 assert.ok(html.includes('data:image/png;base64,'));
 assert.ok(fs.readFileSync('icono.ico').length>1000);
});
