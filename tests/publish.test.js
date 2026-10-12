// Execute the actual dashboard publishing functions against an in-memory Contents API.
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const C=require('../catalog');
const source=fs.readFileSync('admin.js','utf8');
const functions=source.slice(source.indexOf('  async function remoteCatalog'),source.indexOf("  document.getElementById('publishBtn').addEventListener"));
const initial={products:[{id:1,name:'Phone',price:100}],collections:[]};
function harness({stale=false,conflict=false,readFails=false,verifyMismatch=false,unsavedCollection=false,unsavedQuick=false,editorOpen=false}={}) {
 const alerts=[],requests=[],button={innerHTML:'Publish',textContent:'',disabled:false};
 const context={window:{},KingCatalog:C,TextDecoder,Uint8Array,JSON,Date,encodeURIComponent,atob:s=>Buffer.from(s,'base64').toString('binary'),alerts,requests,
 document:{querySelectorAll:()=>[],getElementById:()=>button},alert:s=>alerts.push(s),confirm:()=>true,
 fetch:async(url,options={})=>{requests.push(options.method || 'GET');
  if(options.method==='PUT')return {ok:!conflict,status:conflict?409:200};
  if(readFails)return {ok:false,status:403};
  const catalog=JSON.parse(JSON.stringify(initial));if(stale || (verifyMismatch && requests.includes('PUT')))catalog.products[0].price=999;
  return {ok:true,json:async()=>({sha:'sha-1',content:Buffer.from('window.ELKING_PRODUCTS = '+JSON.stringify(catalog.products)+';\nwindow.ELKING_COLLECTIONS = [];\n').toString('base64')})};
 }};
 vm.createContext(context);
 vm.runInContext(`const C=KingCatalog;const collectionDrafts=new Map(${unsavedCollection?'[["c",{}]]':'[]'}),quickEdits=new Map(${unsavedQuick?'[["price",100]]':'[]'});let rows=${JSON.stringify(initial.products)},collections=[],baseCatalog=${JSON.stringify(initial)},publishing=false,uploadsPending=0,editing=${editorOpen?'{}':'null'};const clone=x=>JSON.parse(JSON.stringify(x)),snapshot=()=>({products:rows,collections}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const getSettings=()=>({repo:'test/king',branch:'test',token:'fake'}),openSettings=()=>{},persist=()=>true,toast=()=>{},renderTable=()=>{},renderCollections=()=>{},uploadInlineImages=async()=>{},isDataURL=()=>false,buildProductsJs=()=>'',utf8ToBase64=()=>'';${functions}\nthis.run=publishNow;`,context);
 return {run:context.run,requests,alerts};
}
test('Verified publish reads baseline, commits once, and reads back',async()=>{const h=harness();await h.run();assert.deepEqual(h.requests,['GET','PUT','GET']);assert.deepEqual(h.alerts,[]);});
test('Remote catalog changes block publication before PUT',async()=>{const h=harness({stale:true});await h.run();assert.deepEqual(h.requests,['GET']);assert.equal(h.alerts.length,1);});
test('409 conflicts are not retried with a newer SHA',async()=>{const h=harness({conflict:true});await h.run();assert.deepEqual(h.requests,['GET','PUT']);assert.match(h.alerts[0],/متزامن/);});
test('Authentication/read failures cannot overwrite catalog',async()=>{const h=harness({readFails:true});await h.run();assert.deepEqual(h.requests,['GET']);assert.match(h.alerts[0],/403/);});
test('Verification mismatch is reported, not presented as success',async()=>{const h=harness({verifyMismatch:true});await h.run();assert.match(h.alerts[0],/تعذّر التحقق/);});
test('Double-click produces only one publication',async()=>{const h=harness();await Promise.all([h.run(),h.run()]);assert.equal(h.requests.filter(x=>x==='PUT').length,1);});

test('Unsaved collection or quick-entry changes block publication before any API call',async()=>{
 for(const flags of [{unsavedCollection:true},{unsavedQuick:true}]){const h=harness(flags);await h.run();assert.deepEqual(h.requests,[]);assert.match(h.alerts[0],/احفظ/);}
});

test("An open product editor blocks publishing before API writes",async()=>{const h=harness({editorOpen:true});await h.run();assert.deepEqual(h.requests,[]);});
