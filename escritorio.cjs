'use strict';
const {app,BrowserWindow,Menu,dialog,shell,ipcMain}=require('electron');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {consultar,archivo}=require('./actualizaciones.cjs');
const config=require('./configuracion.json');
const local=path.join(__dirname,'inicio.html');
const titulo='Calificador Docente v.'+config.version;
let ventana;
let ocupado=false;
async function buscar(){
  if(ocupado)return;
  ocupado=true;
  try{
    const resultado=await consultar(config);
    if(!ventana || ventana.isDestroyed())return;
    if(resultado.estado==='nueva'){
      const decision=await dialog.showMessageBox(ventana,{
        type:'info',title:titulo,message:'Está disponible la versión '+resultado.tag+'.',
        detail:'Usas la versión '+config.version+'. Abre GitHub y descarga '+archivo+' desde Assets. Exporta tus notas a Excel antes de cerrar y sustituir la copia anterior.',
        buttons:['Abrir en GitHub','Más tarde'],defaultId:0,cancelId:1
      });
      if(decision.response===0)await shell.openExternal(resultado.url);
      return;
    }
    const mensajes={
      'actual':'No hay una versión estable más reciente.',
      'sin-publicar':'No se encontró una publicación estable y pública del calificador.',
      'limite':'GitHub ha limitado temporalmente las consultas. Intenta más tarde.',
      'etiqueta':'La última publicación tiene un número de versión que no se puede comparar.',
      'pendiente':'La nueva publicación aún no tiene el archivo portable disponible.'
    };
    await dialog.showMessageBox(ventana,{type:'info',title:titulo,message:mensajes[resultado.estado], detail:'Versión en uso: '+config.version+'\nRepositorio: '+config.repo});
  }catch{
    if(ventana && !ventana.isDestroyed())await dialog.showMessageBox(ventana,{
      type:'warning',title:titulo,message:'No se pudo consultar GitHub.',
      detail:'Revisa tu conexión e intenta más tarde. Puedes seguir calificando sin Internet.'
    });
  }finally{ocupado=false;}
}
app.whenReady().then(async()=>{
  Menu.setApplicationMenu(null);
  ventana=new BrowserWindow({title:titulo,width:1320,height:850,minWidth:760,minHeight:540,
    show:false,backgroundColor:'#f4f6fb',icon:path.join(__dirname,'icono.ico'),
    webPreferences:{preload:path.join(__dirname,'boton.cjs'),contextIsolation:true,
      sandbox:true,nodeIntegration:false,webSecurity:true,webviewTag:false,devTools:false}});
  const wc=ventana.webContents;
  wc.setWindowOpenHandler(()=>({action:'deny'}));
  wc.on('will-navigate',(event,url)=>{
    event.preventDefault();
    if(url==='mailto:vinculodigital.gt@gmail.com')shell.openExternal(url).catch(()=>{});
  });
  wc.session.setPermissionRequestHandler((_web,perm,cb)=>cb(perm==='clipboard-sanitized-write'));
  wc.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},
    (_details,cb)=>cb({cancel:true}));
  ipcMain.handle('cd:buscar',async event=>{
    if(event.sender!==wc || event.senderFrame!==wc.mainFrame || event.senderFrame.url!==pathToFileURL(local).href)return;
    return buscar();
  });
  wc.on('will-prevent-unload',e=>{
    const r=dialog.showMessageBoxSync(ventana,{type:'warning',title:titulo,
      message:'¿Cerrar la evaluación?',detail:'Si aún no has descargado tus notas en Excel, vuelve a la evaluación y descárgalas antes de salir.',
      buttons:['Volver','Cerrar'],defaultId:0,cancelId:0});
    if(r===1)e.preventDefault();
  });
  wc.session.on('will-download',(event,item,origen)=>{
    if(origen!==wc||!item.getURL().startsWith('blob:')||item.getFilename()!=='notas.xlsx'){
      event.preventDefault();return;
    }
    item.setSaveDialogOptions({title:'Guardar notas de los estudiantes',defaultPath:path.join(app.getPath('downloads'),'notas.xlsx'),filters:[{name:'Hoja de cálculo de Excel',extensions:['xlsx']}]});
    item.once('done',(_event,state)=>{
      if(state==='interrupted'&&ventana&&!ventana.isDestroyed())dialog.showErrorBox(titulo,'No se pudo guardar el Excel. Intenta de nuevo antes de cerrar la evaluación.');
    });
  });
  ventana.once('ready-to-show',()=>{ventana.maximize();ventana.show()});
  await ventana.loadFile(local);
}).catch(err=>{dialog.showErrorBox(titulo,'No se pudo iniciar la aplicación. '+err.message);app.quit()});
app.on('window-all-closed',()=>app.quit());
