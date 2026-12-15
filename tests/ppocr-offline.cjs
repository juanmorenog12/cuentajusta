// Deterministic integration checks for the two-stage preparation controller, no browser/network.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../vendor/ppocr/client.js'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
async function mock({advanced='ok',backup='ok',controlled=true,cancel=false}={}){
 const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{onclick:()=>{},hidden:true,value:0});return nodes.get(id);};
 const state={},log=[],calls=[];
 class MockWorker{
  constructor(){this.events={};}
  addEventListener(k,f){this.events[k]=f;}
  removeEventListener(k){delete this.events[k];}
  postMessage(m){
   calls.push('advanced');
   if(cancel){state.activeScan.cancelled=true;state.activeScan.controller.abort();return;}
   this.events.message({data:advanced==='fail'?{id:m.id,kind:'error',message:'asset integrity'}:{id:m.id,kind:'result',value:{cached:advanced==='ok'}}});
  }
  terminate(){calls.push('terminate');}
 }
 const verify=signal=>{if(signal.aborted)throw Error('cancelled');};
 // Capture the run for simulated cancellation. All preparation logic is the actual adapter.
 const instrumented=source.replace('activeScan=run;busy=true;','activeScan=run;state.activeScan=run;busy=true;');
 assert.notEqual(instrumented,source);
 const create=new Function('$','document','Worker','URL','AbortController','drawPhotos','setMessage','appendMessage','waitOCR','downloadOCRAssets','navigator','MessageChannel','verifyOCRAbort','stopOCR','consentOCR','state','setTimeout','clearTimeout', 'let activeScan=null,busy=false,cropSession=null;'+instrumented+';return {get busy(){return busy;}};');
 class Channel{
  constructor(){this.port1={close(){}};this.port2={reply:data=>this.port1.onmessage({data})};}
 }
 const navigator={serviceWorker:{controller:{postMessage(m,ports){assert.equal(m.type,'BILLOCATE_OFFLINE_VERSION');ports[0].reply(controlled?'billocate-offline-v0.20-alpha11':'legacy-version');}}}};
 const app=create($,{documentElement:{lang:'es'},baseURI:'https://example.test/'},MockWorker,URL,AbortController,()=>{},(id,m)=>log.push(m),(id,m)=>log.push(m),p=>p,async run=>{calls.push('backup');if(backup==='fail')throw Error('failure');run.cached=backup==='ok';},navigator,Channel,verify,run=>{run.controller.abort();if(run.nativeWorker)run.nativeWorker.terminate();},()=>true,state,setTimeout,clearTimeout);
 await $('prepareOCR').onclick();
 assert.equal(app.busy,false);
 assert.equal(calls.filter(x=>x==='terminate').length,1);
 assert.equal($('progress').hidden,true);
 assert.deepEqual(calls,cancel?['advanced','terminate']:['advanced','terminate','backup']);
 return log.join(' ');
}
(async()=>{
 assert.match(await mock(),/preparado: motor avanzado y respaldo/);
 assert.match(await mock({advanced:'fail'}),/Solo el motor de respaldo/);
 assert.match(await mock({backup:'fail'}),/respaldo sin conexión no está disponible/);
 assert.match(await mock({advanced:'uncached',backup:'uncached'}),/No se pudo preparar/);
 assert.match(await mock({controlled:false}),/Abre la app de nuevo con internet/);
 assert.match(await mock({cancel:true}),/Preparación cancelada/);
 assert.ok(sw.includes("event.data?.type==='BILLOCATE_OFFLINE_VERSION'")&&sw.includes("postMessage('billocate-offline-v0.20-alpha11')"));
 console.log('Six dual-engine preparation scenarios and service worker version gate passed (mock environment).');
})().catch(e=>{console.error(e);process.exitCode=1;});
