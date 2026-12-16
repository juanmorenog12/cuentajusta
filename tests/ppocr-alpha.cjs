// No browser or model inference: smoke tests for alpha source, evidence alignment and original integration.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const worker=read('vendor/ppocr/worker.js'),client=read('vendor/ppocr/client.js'),html=read('index.html');
new Function(client);
const api=new Function('self','URL',worker+'\nreturn {toRows,components,SPECS,buildAlphabet};')({location:{href:'https://example.test/vendor/ppocr/worker.js'}},URL);
assert.equal(Object.keys(api.SPECS).length,6);
const dict=Array(18709).fill('x');dict[18708]=' ';const alphabet=api.buildAlphabet(dict);assert.equal(alphabet.length,18710);assert.equal(alphabet[0],'');assert.equal(alphabet[18709],' ');
const box=(text,x,y)=>({text,x0:x,x1:x+text.length*10,y0:y,y1:y+12,chars:[...text].map((ch,i)=>({ch,conf:.95,minConf:.91,x0:x+i*10,x1:x+(i+1)*10,y0:y,y1:y+12}))});
let o=api.toRows([box('3.49',150,10),box('SODA',0,10),box('3.49',150,30),box('JUICE',0,30)]);
assert.equal(o.text.length,o.map.length);assert.equal(o.text.trim().split('\n').length,2);
const positions=[...o.text.matchAll(/3\.49/g)].map(m=>o.map[m.index].y0);
assert.deepEqual(positions,[10,30]);assert.deepEqual(api.toRows([]),{text:'',map:[]});
assert.equal(api.components(Float32Array.from([0,.8,0,.9,.9,0,0,0,0]),3,3,.3).length,1);
assert.ok(/src="vendor\/ppocr\/client\.js(?:\?v=[\w.-]+)?"/.test(html));
assert.ok(worker.includes('await verify(name,await response.arrayBuffer())')&&worker.includes('wasmPaths={mjs:mjsURL}')&&worker.includes('numThreads=1'));
assert.ok(client.includes("await legacyScan()")&&client.includes("verifyOCRAbort(signal)")&&client.includes('if(autoImport&&$(\'raw\').value.trim())importText();')&&client.split('importText()').length===2);
console.log('PP-OCR alpha source, pins, layout, evidence alignment and integration smoke checks passed; browser inference not tested.');
// A slight slope across a long gap changes the price's row partner.
const inclined=[{...box('COFFEE',0,10),rw:60,rh:12,ang:Math.atan(.05)},box('3.49',200,20)];
const tilted=api.toRows(inclined);
assert.equal(tilted.associationRisk,true);
assert.equal(tilted.text.trim().split('\n').length,1);
assert.equal(tilted.map.length,tilted.text.length);
assert.equal(o.associationRisk,false);
// S-01 marks only the rows that hold the ambiguous amount or one of its candidate partners.
const marked=tilted.map.filter(c=>c&&c.risk).length;
assert.ok(marked>0&&tilted.map.every(c=>!c||c.risk===true));
assert.ok(o.map.every(c=>!c||!c.risk));
const mixed=api.toRows([...inclined,box('TAX',0,300),box('0.50',40,300)]);
const mixedLines=mixed.text.split('\n');let pos=0;const riskyLines=mixedLines.map(l=>{const r=mixed.map.slice(pos,pos+l.length).some(c=>c&&c.risk);pos+=l.length+1;return [l.trim(),r];});
assert.deepEqual(riskyLines.filter(x=>x[0]),[['COFFEE              3.49',true],['TAX 0.50',false]]);
console.log('S-01 row-level association markers passed.');
