// Real WASM inference in Node, after installing verified assets. This is not a browser or photo benchmark.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const root=path.join(__dirname,'..','vendor','ppocr'),worker=fs.readFileSync(path.join(root,'worker.js'),'utf8');
const api=new Function('self','URL',worker+'\nreturn {SPECS,buildAlphabet};')({location:{href:'https://example.test/vendor/ppocr/worker.js'}},URL);
const checked={};
for(const [name,[size,sha]] of Object.entries(api.SPECS)){
 const file=path.join(root,'assets',name),data=fs.readFileSync(file);
 assert.equal(data.length,size,name);assert.equal(crypto.createHash('sha256').update(data).digest('hex'),sha,name);checked[name]=data;
}
const ort=require(path.join(root,'assets','ort','ort.wasm.min.js'));
const alphabet=api.buildAlphabet(JSON.parse(checked['models/ppocrv6-small/dict.json'].toString('utf8')));
(async()=>{
 ort.env.wasm.numThreads=1;ort.env.wasm.simd=true;ort.env.wasm.proxy=false;
 ort.env.wasm.wasmPaths={mjs:pathToFileURL(path.join(root,'assets','ort','ort-wasm-simd-threaded.mjs')).href};
 ort.env.wasm.wasmBinary=checked['ort/ort-wasm-simd-threaded.wasm'];
 for(const [name,shape] of [['det',[1,3,64,128]],['rec',[1,3,48,320]]]){
  const session=await ort.InferenceSession.create(new Uint8Array(checked['models/ppocrv6-small/'+name+'.onnx']),{executionProviders:['wasm'],graphOptimizationLevel:'all'});
  const x=new ort.Tensor('float32',new Float32Array(shape.reduce((a,b)=>a*b)),shape);
  let outputs;
  try{
   outputs=await session.run({[session.inputNames[0]]:x});const y=outputs[session.outputNames[0]];
   assert.deepEqual(y.dims,name==='det'?[1,1,64,128]:[1,40,alphabet.length]);
   assert.ok(Array.from(y.data.slice(0,100)).every(Number.isFinite));
   console.log(name+' ONNX/WASM inference passed: '+y.dims.join(' x '));
  }finally{x.dispose();if(outputs)Object.values(outputs).forEach(t=>t.dispose());await session.release();}
 }
 console.log('All six asset pins and both real model inference checks passed. Browser inference remains untested.');
})().catch(e=>{console.error(e);process.exitCode=1;});
