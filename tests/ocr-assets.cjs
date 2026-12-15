// Independent build-time validation of the exact pinned upstream bytes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),folder=path.join(root,'vendor','ocr');
const manifest=JSON.parse(fs.readFileSync(path.join(folder,'manifest.json'),'utf8'));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const main=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
const pinned=JSON.parse(main.slice(main.indexOf('const OCR_ASSETS=')+'const OCR_ASSETS='.length,main.indexOf(';\nconst OCR_VERSION=')));
assert.equal(Object.keys(manifest.files).length,6);
assert.deepEqual(pinned,Object.fromEntries(Object.entries(manifest.files).map(([name,v])=>[name,{bytes:v.bytes,integrity:v.integrity,parts:v.parts}])));
for(const [name,v] of Object.entries(manifest.files)){
 assert.ok(v.parts.length>0&&v.parts.every(p=>p===path.basename(p)),name+' safe parts');
 const bytes=Buffer.concat(v.parts.map(p=>fs.readFileSync(path.join(folder,p))));
 assert.equal(bytes.length,v.bytes,name+' exact length');
 assert.equal('sha256-'+crypto.createHash('sha256').update(bytes).digest('base64'),v.integrity,name+' exact SHA-256');
 console.log(name+' '+bytes.length+' bytes verified');
}
console.log('6/6 pinned OCR assets verified.');
