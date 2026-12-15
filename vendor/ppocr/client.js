// Experimental adapter. Runs only on the development branch. Existing financial engine is untouched.
(function(){
 'use strict';
 const legacyScan=$('scan').onclick,legacyPrepare=$('prepareOCR').onclick;
 const en=()=>document.documentElement.lang==='en';
 const msg=(es,eng)=>setMessage('scanStatus',en()?eng:es);
 let id=0, evidence=null;
 const clearEvidence=()=>{evidence=null;};
 $('raw').addEventListener('input',clearEvidence);
 function rpc(worker,run,type,data={},transfer=[],onProgress=()=>{}){
  const req=++id,signal=run.controller.signal;
  return new Promise((resolve,reject)=>{
   const clean=()=>{worker.removeEventListener('message',receive);worker.removeEventListener('error',fail);worker.removeEventListener('messageerror',fail);signal.removeEventListener('abort',abort);};
   const finish=(fn,value)=>{clean();fn(value);};
   const receive=e=>{if(e.data?.id!==req)return;const m=e.data;if(m.kind==='progress'){onProgress(m.fraction);return;}if(m.kind==='result')finish(resolve,m.value);else if(m.kind==='error')finish(reject,Error(m.message));};
   const fail=()=>finish(reject,Error('PP-OCR worker unavailable'));
   const abort=()=>finish(reject,Error('Scan cancelled'));
   if(signal.aborted){abort();return;}
   worker.addEventListener('message',receive);worker.addEventListener('error',fail);worker.addEventListener('messageerror',fail);signal.addEventListener('abort',abort,{once:true});
   try{worker.postMessage({id:req,type,...data},transfer);}catch(e){finish(reject,e);}
  });
 }
 function start(){
  const run={controller:new AbortController(),worker:null,nativeWorker:null,workerURL:null,cancelled:false};
  activeScan=run;busy=true;drawPhotos();$('progress').hidden=false;$('progress').value=0;
  return run;
 }
 function workerFor(run){const w=new Worker(new URL('vendor/ppocr/worker.js',document.baseURI));run.nativeWorker=w;return w;}
 function finish(run){stopOCR(run);if(activeScan===run)activeScan=null;busy=false;drawPhotos();$('progress').hidden=true;$('ocrDownloadProgress').hidden=true;}
 $('prepareOCR').onclick=async()=>{
  if(busy||cropSession||!consentOCR())return;
  const run=start();let fallback=false;
  try{
   msg('Descargando y verificando escaneo avanzado…','Downloading and verifying advanced scanning…');
   const w=workerFor(run);
   const result=await waitOCR(rpc(w,run,'prepare',{},[],p=>{$('progress').value=p;}),run.controller.signal,300000);
   if(!result.cached)msg('Motor verificado, pero no se pudo guardar sin conexión.','Engine verified, but offline storage failed.');
   else msg('Recursos del escaneo avanzado guardados. La disponibilidad sin conexión depende también de la caché de la aplicación.','Advanced scanning resources saved. Offline availability also depends on the app cache.');
  }catch(e){if(run.cancelled)msg('Preparación cancelada.','Preparation cancelled.');else fallback=true;}
  finally{finish(run);}
  if(fallback){await legacyPrepare();appendMessage('scanStatus',en()?' Advanced scanning unavailable; legacy engine used.':' Escaneo avanzado no disponible; se usó el motor de respaldo.');}
 };
 $('scan').onclick=async()=>{
  if(!photos.length||busy||cropSession||!consentOCR())return;
  clearEvidence();const batch=photos.slice(),run=start(),signal=run.controller.signal,completed=[];
  let fallback=false,deadline=Date.now()+OCR_LIMITS.batch;
  const stage=(promise,ms,dispose)=>waitOCR(promise,signal,Math.max(1,Math.min(ms,deadline-Date.now())),dispose);
  $('mergeAudit').hidden=true;
  try{
   msg('Preparando escaneo avanzado…','Preparing advanced scanning…');
   const w=workerFor(run);
   await stage(rpc(w,run,'init',{},[],p=>{$('progress').value=p*.15;}),300000);
   for(let i=0;i<batch.length;i++){
    msg('Procesando foto '+(i+1)+' de '+batch.length+'…','Scanning photo '+(i+1)+' of '+batch.length+'…');
    const canvas=await stage(prepare(batch[i].file,batch[i].rotation,batch[i].crop),OCR_LIMITS.prepare,c=>{c.width=c.height=1;});
    try{
     const {width,height}=canvas,pixels=canvas.getContext('2d').getImageData(0,0,width,height).data.buffer;
     const result=await stage(rpc(w,run,'scan',{width,height,pixels},[pixels]),OCR_LIMITS.recognize);
     if(typeof result.text!=='string'||!Array.isArray(result.map)||result.map.length!==result.text.length)throw Error('Invalid OCR evidence');
     completed.push(result);$('progress').value=.15+.85*(i+1)/batch.length;
    }finally{canvas.width=canvas.height=1;}
   }
   verifyOCRAbort(signal);
   const joined=mergeReceiptPages(completed.map(x=>x.text));mergeOriginal=joined.original;
   $('raw').value=joined.text;$('rawDetails').open=true;
   $('mergeNotes').replaceChildren();
   if(batch.length>1){
    $('mergeAudit').hidden=false;$('mergeAudit').open=!!(joined.warnings.length||joined.removed.length);
    $('mergeNotes').append(localMessageNode('p',{},'Revisa que las partes estén en orden y no falten ni se repitan productos. Las coincidencias exactas de 2 o más líneas distintas en los bordes se unen provisionalmente.'));
    joined.warnings.forEach(w=>$('mergeNotes').append(localMessageNode('p',{class:'warn'},w)));
    joined.removed.forEach(r=>{const d=el('details');d.append(localMessageNode('summary',{},'Foto '+r.page+': '+r.lines.length+' línea(s) coincidentes omitidas'));r.lines.forEach(l=>d.append(el('div',{},l)));$('mergeNotes').append(d);});
   }
   // Keep page-level evidence only in volatile memory; never reuse it for edited/merged text.
   // No Smart Review yet: no field-level association or confidence-based confirmation.
   // Requiring explicit import avoids silently replacing an existing bill during this alpha.
   evidence={text:joined.text,pages:completed.map((x,photoIndex)=>({photoIndex,text:x.text,map:x.map,width:x.width,height:x.height}))};
   if(completed.some(x=>!x.text.trim()))msg('Al menos una foto no produjo texto. Corrige o vuelve a escanear antes de importar.','At least one photo produced no text. Correct it or scan again before importing.');
   else msg('Escaneo avanzado experimental completado. Revisa todos los datos del texto y pulsa Importar; todavía no hay revisión inteligente.','Experimental advanced scan complete. Review all text and press Import; smart review is not available yet.');
  }catch(e){
   clearEvidence();
   if(run.cancelled||signal.aborted)msg('Escaneo cancelado. No se modificó la cuenta.','Scan cancelled. The bill was not changed.');
   else fallback=true;
  }finally{finish(run);}
  // Backup is used only on a technical error, never because recognized totals fail to reconcile.
  if(fallback){await legacyScan();appendMessage('scanStatus',en()?' Advanced scanning unavailable; legacy engine used.':' Escaneo avanzado no disponible; se usó el motor de respaldo.');}
 };
 // The future field-level Smart Review must bind sources to a verified text revision, not this raw map.
 $('parse').addEventListener('click',clearEvidence);
 $('example').addEventListener('click',clearEvidence);
 document.addEventListener('cuenta-language-change',()=>{if(evidence&&$('raw').value!==evidence.text)clearEvidence();});
})();
