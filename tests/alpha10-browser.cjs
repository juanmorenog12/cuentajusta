// Real Chromium test of the app shell, review actions and failed-import guard.
// No photo inference: evidence is simulated intentionally. Run with installed Playwright.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1'),name=url.pathname==='/'?'index.html':url.pathname.slice(1);
 const file=path.resolve(root,name);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 const types={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
(async()=>{
 let b;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
  b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  const page=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});let external=[],errors=[];
  page.on('dialog',d=>d.accept());page.on('pageerror',e=>errors.push(String(e)));await page.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))r.continue();else{external.push(r.request().url());r.abort();}});
  await page.goto(origin);await page.evaluate(()=>document.addEventListener('securitypolicyviolation',e=>(window.violations??=[]).push(e.violatedDirective)));
  const result=await page.evaluate(()=>{
   const check=(v,msg)=>{if(!v)throw Error(msg);};
   const scan=raw=>{BillocateEvidence.save({text:raw,map:Array.from(raw,c=>/\s/.test(c)?null:{photoIndex:0,x0:1,y0:1,x1:10,y1:10,conf:.99,minConf:.99}),photos:[]});BillocateReview.markScan();$('raw').value=raw;};
   const field=k=>$('smart-'+k);
   const click=(box,label)=>{const b=[...box.querySelectorAll('button')].find(x=>x.textContent===label);check(b&&!b.disabled,'Button missing '+label);b.click();};
   scan('1 Tea 5.00\nSubtotal 5.00\nTax 0.50\nTotal 5.50');importText();
   // Simulated high confidence leaves the price clear; request review before combining.
   click(field('g1-price'),'Marcar para revisar');click(field('g1-qty'),'Marcar para revisar');click(field('g1-price'),'Confirmar importe y 1 unidad(es)');
   check(field('g1-price').dataset.state==='confirmed'&&field('g1-qty').dataset.state==='confirmed','combined confirmation');
   scan('Guest 2 12.00\nTaco 0.00\nSubtotal 12.00\nTax 1.00\nTotal 13.00');importText();
   check(field('receipt-layout').dataset.state==='pending'&&field('g1-price').dataset.state==='pending','structural risk');
   click(field('receipt-layout'),'Revisé toda la factura');items[0].price='12.00';render();check(field('receipt-layout').dataset.state==='pending','layout reopened');
   scan('Guest 3 12.00\nSubtotal 12.00\nTax 1.00\nTotal 13.00');importText();$('reviewed').checked=true;render();
   check($('reviewed').disabled&&$('copy').disabled,'failed import gate');
   check($('parseStatus').querySelector('button'),'explicit previous-bill path');
   return {violations:window.violations||[]};
  });
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(result.violations,[]);
  // Beta 1.2: adding the same file twice is refused with a message; distinct parts are kept.
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
  await page.evaluate(()=>{photos=[];drawPhotos();});
  const tmp=require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'dup-')),file=require('node:path').join(tmp,'a.png');require('node:fs').writeFileSync(file,png);
  await page.setInputFiles('#photo',file);await page.setInputFiles('#photo',file);
  if(await page.evaluate(()=>photos.length)!==1||!(await page.textContent('#scanStatus')).includes('ya estaba añadida'))throw Error('duplicate photo guard');
  await page.setInputFiles('#photo',[{name:'b.png',mimeType:'image/png',buffer:png}]);
  if(await page.evaluate(()=>photos.length)!==2)throw Error('distinct photo rejected');
  console.log('Alpha 10 Chromium: structural and failed-import gates, grouped verification, CSP and no external requests passed.');
 }finally{await b?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
