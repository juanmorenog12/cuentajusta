// Deterministic unit/integration checks. Does not launch a browser or contact a CDN.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
let count=0;
const check=(ok,name)=>{assert.ok(ok,name);count++;};
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const main=scripts[1],csp=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
for(const script of scripts)check(csp.includes("'sha256-"+crypto.createHash('sha256').update(script,'utf8').digest('base64')+"'"),'inline CSP hash');
check(csp.includes("object-src 'none'")&&csp.includes("worker-src 'self' blob:")&&!csp.match(/script-src[^;]*'unsafe-inline'/)&&!csp.match(/script-src[^;]*'unsafe-eval'/),'restricted CSP');
check(main.includes("OCR_SCRIPT_INTEGRITY=OCR_ASSETS['tesseract.min.js'].integrity")&&main.includes('script.integrity=OCR_SCRIPT_INTEGRITY'),'bootstrap SRI wired');
check(main.includes("crypto.subtle.digest('SHA-256',bytes)")&&main.includes('await verifyOCRBytes(bytes,spec)')&&main.includes('verifiedWorkerURL(run,bundle)'),'verified worker/core/models wired');
check(csp.includes("connect-src 'self';")&&!/https?:\/\//.test(csp),'same-origin-only CSP');
check(main.includes('OCR_LIMITS.recognize')&&main.includes('OCR_LIMITS.initialize')&&main.includes('OCR_LIMITS.batch')&&main.includes('stage(prepare('),'deadlines wired');
function controller(){
 let listeners=new Set();const signal={aborted:false,addEventListener:(name,f)=>listeners.add(f),removeEventListener:(name,f)=>listeners.delete(f)};
 return {signal,abort(){if(signal.aborted)return;signal.aborted=true;for(const f of [...listeners])f();},listeners};
}
function clock(){
 let tasks=new Map(),id=0;return {schedule(f){tasks.set(++id,f);return id;},unschedule(i){tasks.delete(i);},fire(){const all=[...tasks.values()];tasks.clear();all.forEach(f=>f());},get size(){return tasks.size;}};
}
const deferred=()=>{let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j});return {promise,resolve,reject};};
function FakeWorker(url){this.url=url;this.terminated=false;this.terminate=()=>this.terminated=true;this.sent=[];this.postMessage=(message,transfers)=>this.sent.push({message,transfers});}
let pending=deferred(),revoked=[];
const win={Worker:FakeWorker,Tesseract:{createWorker(langs,oem,options){new win.Worker(options.workerPath);return pending.promise;}}};
const URLMock={revokeObjectURL:url=>revoked.push(url)};
const api=new Function('window','URL',main.slice(main.indexOf('function waitOCR('),main.indexOf('function cancelOCR('))+'\nreturn {waitOCR,startTrackedOCR,stopOCR};')(win,URLMock);
const flush=async()=>{await Promise.resolve();await Promise.resolve();};
module.exports=(async()=>{
 let c=controller(),t=clock(),d=deferred(),disposed=[];
 let p=api.waitOCR(d.promise,c.signal,30,x=>disposed.push(x),t.schedule,t.unschedule);d.resolve('ok');
 check(await p==='ok'&&t.size===0&&c.listeners.size===0,'successful stage cleanup');
 c=controller();t=clock();d=deferred();disposed=[];p=api.waitOCR(d.promise,c.signal,30,x=>disposed.push(x),t.schedule,t.unschedule).catch(e=>e.message);t.fire();
 check((await p).includes('tiempo')&&c.listeners.size===0,'stage timeout');d.resolve('late');await flush();check(disposed[0]==='late','late value disposed after timeout');
 c=controller();t=clock();d=deferred();disposed=[];p=api.waitOCR(d.promise,c.signal,30,x=>disposed.push(x),t.schedule,t.unschedule).catch(e=>e.message);c.abort();
 check((await p).includes('cancelado')&&t.size===0,'abort stage');d.resolve('late');await flush();check(disposed.length===1,'late value disposed after cancel');
 c=controller();c.abort();t=clock();d=deferred();disposed=[];p=api.waitOCR(d.promise,c.signal,30,x=>disposed.push(x),t.schedule,t.unschedule).catch(e=>e.message);d.resolve('late');
 check((await p).includes('cancelado')&&t.size===0,'already aborted');await flush();check(disposed.length===1,'already aborted disposes late value');
 c=controller();t=clock();d=deferred();p=api.waitOCR(d.promise,c.signal,30,()=>{},t.schedule,t.unschedule).catch(e=>e.message);d.reject(Error('failed'));check(await p==='failed'&&t.size===0,'failure cleanup');
 const run={controller:controller(),worker:null,nativeWorker:null,workerURL:'blob:verified',langBuffers:{eng:new ArrayBuffer(1),spa:new ArrayBuffer(2)}};
 const initializing=api.startTrackedOCR(run,{workerPath:run.workerURL});
 const native=run.nativeWorker;check(native instanceof FakeWorker&&win.Worker===FakeWorker,'capture and immediately restore native Worker');
 check(native.sent.length===1&&native.sent[0].message.__cjVerifiedLanguages===true&&native.sent[0].transfers.length===2&&run.langBuffers===null,'transfer verified models before initialization');
 api.stopOCR(run);check(native.terminated&&run.controller.signal.aborted&&revoked.includes('blob:verified'),'cancel during unresolved initialization terminates native worker');
 pending.resolve({terminate:()=>{}});await initializing;
 let terminated=0;const run2={controller:controller(),worker:{terminate(){terminated++;return Promise.resolve();}},nativeWorker:null,workerURL:'blob:second'};api.stopOCR(run2);check(terminated===1&&revoked.includes('blob:second'),'initialized worker terminated and URL revoked');
 const listeners={},scope='https://example.test/cuentajusta/',shell=scope+'index.html',cacheData=new Map();
 const cache={addAll:async()=>{},put:async(k,v)=>cacheData.set(k,v),match:async k=>cacheData.get(typeof k==='string'?k:k.url)};
 const caches={open:async()=>cache,keys:async()=>[],delete:async()=>true},self={registration:{scope},clients:{claim:async()=>{}},addEventListener:(name,f)=>listeners[name]=f};
 let online=true,network=[];
 function response(id){return {id,ok:true,redirected:false,clone(){return response(id);}};}
 const fetch=async req=>{network.push(typeof req==='string'?req:req.url);if(!online)throw Error('offline');return response('online');};
 const w=new Function('self','caches','fetch','URL','Response',sw+'\nreturn {appNavigation};')(self,caches,fetch,URL,{error:()=>({id:'error'})});
 const nav=url=>({method:'GET',mode:'navigate',url});
 check(w.appNavigation(nav(scope+'?source=pwa'))===scope&&w.appNavigation(nav(shell+'?v=0.16'))===shell,'canonical query navigation');
 check(w.appNavigation(nav(scope+'not-the-app?x=1'))===null&&w.appNavigation({method:'POST',mode:'navigate',url:scope})===null,'ignore other routes and POST');
 const dispatch=req=>{let out=null;listeners.fetch({request:req,respondWith:p=>out=p});return out;};
 check((await dispatch(nav(scope+'?source=pwa'))).id==='online'&&network[0]===scope&&!cacheData.has(scope+'?source=pwa'),'network canonical and no query cache');
 online=false;check((await dispatch(nav(shell+'?v=0.16'))).id==='online','offline query on index');
 check((await dispatch(nav(scope+'?source=pwa'))).id==='online','offline query on root');
 check(dispatch(nav(scope+'other'))===null,'no unrelated navigation interception');
 const scriptURL=scope+'vendor/ocr/tesseract.min.js';cacheData.set(scriptURL,response('verified-script'));
 check((await dispatch({method:'GET',mode:'no-cors',url:scriptURL})).id==='verified-script','offline bootstrap cache');
 check(dispatch({method:'GET',mode:'cors',url:scope+'vendor/ocr/eng.traineddata.gz'})===null,'SW does not intercept arbitrary model or receipt data');
 console.log(count+' OCR lifecycle, CSP and offline checks passed (simulated browser).');
})();
