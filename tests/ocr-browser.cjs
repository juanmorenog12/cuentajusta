// Real Chromium smoke test: no external npm packages or CDN traffic.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const root=path.join(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'cj-ocr-'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.wasm':'application/wasm','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 if(u.pathname==='/slow-test'){res.writeHead(200,{'Content-Type':'application/octet-stream'});let count=0;const timer=setInterval(()=>{res.write('a');if(++count===6){clearInterval(timer);res.end();}},100);res.on('close',()=>clearInterval(timer));return;}
 if(u.pathname==='/stall-test'){res.writeHead(200);res.write('a');const timer=setTimeout(()=>res.end('b'),2000);res.on('close',()=>clearTimeout(timer));return;}
 if(!u.pathname.startsWith('/cuentajusta/')){res.writeHead(404);res.end();return;}
 const rel=decodeURIComponent(u.pathname.slice('/cuentajusta/'.length))||'index.html',file=path.resolve(root,rel);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache','Content-Length':fs.statSync(file).size});fs.createReadStream(file).pipe(res);
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function eventually(fn,label,ms=60000){const end=Date.now()+ms;let last;while(Date.now()<end){try{last=await fn();if(last)return last;}catch(e){last=e.message;}await sleep(200);}throw Error(label+' timed out: '+JSON.stringify(last));}
async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/cuentajusta/';
 const chrome=process.env.CHROME_BIN||'google-chrome';
 const proc=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
 let ws;const fail=new Promise((_,reject)=>proc.once('error',reject));
 try{
  const endpoint=await Promise.race([new Promise((resolve,reject)=>{let buf='';proc.stderr.on('data',d=>{buf+=d;const m=buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(m)resolve(m[1]);});proc.once('exit',code=>reject(Error('Chrome exited '+code)));setTimeout(()=>reject(Error('Chrome startup timeout')),15000).unref();}),fail]);
  ws=new WebSocket(endpoint);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
  let id=0,session;const pending=new Map(),requests=[],errors=[];
  function send(method,params={},sessionId=session){return new Promise((resolve,reject)=>{const i=++id;const timer=setTimeout(()=>{pending.delete(i);reject(Error(method+' timeout'));},60000);pending.set(i,{resolve,reject,timer});ws.send(JSON.stringify({id:i,method,params,...(sessionId?{sessionId}:{})}));});}
  ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}return;}if(m.method==='Page.javascriptDialogOpening')send('Page.handleJavaScriptDialog',{accept:true}).catch(e=>errors.push(e.message));if(m.method==='Network.requestWillBeSent')requests.push(m.params.request.url);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''));if(m.method==='Log.entryAdded'&&/content security policy/i.test(m.params.entry.text))errors.push(m.params.entry.text);});
  const target=await send('Target.createTarget',{url:'about:blank'},null);session=(await send('Target.attachToTarget',{targetId:target.targetId,flatten:true},null)).sessionId;
  for(const method of ['Page.enable','Runtime.enable','Network.enable','Log.enable'])await send(method);
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"window.__cjViolations=[];document.addEventListener('securitypolicyviolation',e=>window.__cjViolations.push(e.violatedDirective+' '+e.blockedURI));"});
  const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const status=()=>evaluate("document.getElementById('scanStatus')?.textContent||''");
  const idle=()=>evaluate("document.getElementById('progress')?.hidden===true");
  await send('Page.navigate',{url});
  await eventually(()=>evaluate("document.readyState==='complete'&&!!navigator.serviceWorker?.controller&&typeof streamOCRPart==='function'"),'service worker control',25000);
  // Verify the inactivity timer using real streamed HTTP; total duration > idle limit.
  const stream=await evaluate("(async()=>{let n=0;await streamOCRPart('/slow-test',new AbortController().signal,b=>n+=b.length,300);let stalled=false;try{await streamOCRPart('/stall-test',new AbortController().signal,()=>{},300);}catch(e){stalled=e.message.includes('no se recibieron datos');}return {n,stalled};})()");
  assert.deepEqual(stream,{n:6,stalled:true});console.log('Streaming inactivity and slow active transfer OK');
  await evaluate("document.getElementById('prepareOCR').click();true");
  await eventually(async()=>await idle()&&(await status()).includes('Escaneo sin conexión preparado: motor avanzado y respaldo'),'verified offline preparation',420000);
  console.log('All selected OCR resources verified and cached');
  const keys=await evaluate("(async()=>{const c=await caches.open(ocrCacheName());return (await c.keys()).map(r=>r.url);})()");
  assert.equal(keys.length,5);assert.ok(keys.every(k=>k.startsWith(url+'vendor/ocr/')));
  const advancedCache='billocate-ppocr-assets:1:'+url+'vendor/ppocr/';
  const advancedKeys=await evaluate("(async()=>{const c=await caches.open("+JSON.stringify(advancedCache)+");return (await c.keys()).map(r=>r.url);})()");
  assert.equal(advancedKeys.length,6);assert.ok(advancedKeys.every(k=>k.startsWith(url+'vendor/ppocr/assets/')));
  // Stop the origin server entirely, reload, and scan a newly created PNG.
  await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
  await send('Page.reload');
  await eventually(()=>evaluate("document.readyState==='complete'&&(document.title.includes('0.19')||document.title.includes('0.20'))&&!!navigator.serviceWorker?.controller&&typeof parseReceipt==='function'"),'offline reload',25000);
  await evaluate("(async()=>{const c=document.createElement('canvas');c.width=1000;c.height=550;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.fillStyle='black';x.font='42px monospace';['CAFE PRUEBA','Cafe       4.00','Pan        6.00','Subtotal  10.00','Total     10.00'].forEach((s,i)=>x.fillText(s,55,75+i*84));const b=await new Promise(r=>c.toBlob(r,'image/png'));const d=new DataTransfer();d.items.add(new File([b],'synthetic.png',{type:'image/png'}));const input=document.getElementById('photo');input.files=d.files;input.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('scan').click();return true;})()");
  await eventually(async()=>await idle()&&(await status()).includes('Escaneo avanzado experimental completado'),'offline PP-OCR',120000);
  const result=await evaluate("({raw:document.getElementById('raw').value,parsed:parseReceipt(document.getElementById('raw').value),violations:window.__cjViolations})");
  assert.equal(result.parsed.sub,1000,JSON.stringify(result));assert.equal(result.parsed.total,1000,JSON.stringify(result));assert.equal(result.parsed.items.reduce((s,x)=>s+x.price,0),1000,JSON.stringify(result));assert.deepEqual(result.violations,[]);
  console.log('Real OCR after offline reload: synthetic receipt subtotal and total 10.00');
  // Verify fallback after a fresh dual-engine preparation, without network.
  // Corrupt one advanced executable each time so the real adapter selects Tesseract.
  const advancedURL=url+'vendor/ppocr/assets/ort/ort.wasm.min.js';
  const corruptAdvanced=()=>evaluate("(async()=>{const c=await caches.open("+JSON.stringify(advancedCache)+"),u="+JSON.stringify(advancedURL)+",r=await c.match(u);if(!window.__advancedOriginal)window.__advancedOriginal=new Uint8Array(await r.arrayBuffer());const b=window.__advancedOriginal.slice();b[0]^=1;await c.put(u,new Response(b));return true;})()");
  await corruptAdvanced();
  await evaluate("document.getElementById('scan').click();true");
  await eventually(async()=>await idle()&&(await status()).includes('Falló la integridad del motor avanzado'),'offline Tesseract fallback',120000);
  const backup=await evaluate("({raw:document.getElementById('raw').value,parsed:parseReceipt(document.getElementById('raw').value)})");
  assert.ok((await status()).includes('procesadas'),'backup must actually complete');
  assert.equal(backup.parsed.total,1000);assert.equal(backup.parsed.sub,1000);assert.equal(backup.parsed.items.reduce((s,x)=>s+x.price,0),1000);
  console.log('Offline Tesseract fallback works after a clean dual-engine preparation');
  const raw=backup.raw;
  // Tamper each already verified cached Tesseract resource with the advanced engine forced unavailable. Runtime must fail closed.
  for(const name of ['tesseract.min.js','worker.min.js','CORE','eng.traineddata.gz','spa.traineddata.gz']){
   await corruptAdvanced();
   await evaluate("(async()=>{const name="+JSON.stringify(name)+"==='CORE'?selectedOCRCore():"+JSON.stringify(name)+";const c=await caches.open(ocrCacheName()),u=ocrAssetURL(name),r=await c.match(u),bytes=new Uint8Array(await r.arrayBuffer());window.__cjRestore={u,bytes:bytes.slice()};bytes[0]^=1;await c.put(u,new Response(bytes));document.getElementById('scan').click();return true;})()");
   await eventually(async()=>await idle()&&(await status()).includes('No se pudo verificar el motor OCR'),'tampered '+name,15000);
   assert.equal(await evaluate("document.getElementById('raw').value"),raw,'tamper cannot alter receipt');
   await evaluate("(async()=>{const c=await caches.open(ocrCacheName()),r=window.__cjRestore;await c.put(r.u,new Response(r.bytes,{headers:{'Content-Type':r.u.endsWith('.js')?'text/javascript':'application/octet-stream'}}));delete window.__cjRestore;return true;})()");
   console.log('Rejected modified '+name);
  }
  await evaluate("(async()=>{const c=await caches.open("+JSON.stringify(advancedCache)+");await c.put("+JSON.stringify(advancedURL)+",new Response(window.__advancedOriginal));delete window.__advancedOriginal;return true;})()");
  assert.deepEqual(await evaluate('window.__cjViolations'),[]);
  assert.ok(requests.filter(u=>/^https?:\/\//.test(u)).every(u=>u.startsWith(origin+'/')),'external request '+JSON.stringify(requests.filter(u=>/^https?:\/\//.test(u)&&!u.startsWith(origin+'/'))));
  assert.deepEqual(errors,[]);console.log('Real Chromium smoke: offline OCR, integrity, slow download and CSP passed.');
 }finally{if(ws)ws.close();proc.kill('SIGTERM');if(server.listening){server.closeAllConnections();server.close();}await sleep(300);fs.rmSync(profile,{recursive:true,force:true});}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
