const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const C=require('../catalog');
const base={id:1,name:'Phone',cat:'new',price:'60,000',originalPrice:'65,000',color:'Black',sku:'BLACK',stock:3,imgs:['images/black.jpg']};
test('Arabic prices, decimals, missing and malformed values',()=>{
  assert.equal(C.number('٥٩٬٩٩٩٫٥٠'),59999.5);assert.equal(C.number('۶۰٬۰۰۰'),60000);assert.equal(C.number('12oops34'),null);assert.equal(C.number('-10'),null);assert.equal(C.number(''),null);assert.equal(C.number(0),0);assert.equal(C.format('59999'),'59,999');
});
test('Discount belongs to selected color, never sibling or parent with independent price',()=>{
  const v=C.resolve(base,{color:'Blue',price:'62000',imgs:['images/blue.jpg']});
  assert.deepEqual(C.images(v),['images/blue.jpg']);assert.equal(C.price(v).original,null);assert.equal(C.price(v).current,62000);
  assert.equal(C.price(C.resolve(base,{color:'Red',price:'',originalPrice:''})).original,null);
});
test('Stock, zero stock, SKU and storage use selected variant',()=>{
  const v=C.resolve(base,{color:'Blue',stock:0,sku:'BLUE',storage:'512GB'});
  assert.equal(C.available(v),false);assert.equal(v.sku,'BLUE');assert.equal(v.storage,'512GB');assert.equal(C.available(C.resolve({...base,inStock:false},{inStock:true})),true);
});
test('Missing variant images revert to base gallery, and empty gallery remains empty',()=>{
  assert.deepEqual(C.images(C.resolve(base,{color:'Red',imgs:[]})),base.imgs);
  assert.deepEqual(C.images(C.resolve({...base,imgs:[]},{color:'Red',imgs:[]})),[]);
});
test('Independent salePrice is supported and invalid discounts never render',()=>{
  assert.equal(C.price({price:100,salePrice:80}).savings,20);
  assert.equal(C.price({price:100,originalPrice:70}).discount,0);
  assert.equal(C.price({price:'',originalPrice:70}).current,null);
});
test('Starting price is calculated from available options',()=>{
  const p={...base,variants:[{color:'Blue',price:50000,stock:0},{color:'Silver',price:55000,stock:2}]};
  assert.equal(C.summary(p).current,55000);assert.equal(C.summary(p).from,true);
});
test('Collection relation preserves order and excludes drafts, missing ids and duplicates',()=>{
  const c={productIds:[2,1,2,3,999]};
  assert.deepEqual(C.collectionProducts(c,[base,{...base,id:2},{...base,id:3,status:'draft'}]).map(p=>p.id),[2,1]);
  assert.equal(C.publishedCollections([{id:1},{id:2,visible:false},{id:3,active:false}]).length,1);
});
test('Validation catches duplicate slugs and broken relationships',()=>{
  const errors=C.validate([base],[{id:'a',title:'A',slug:'phones',productIds:[999]},{id:'b',title:'B',slug:'phones'}]);
  assert.equal(errors.length,2);
});
test('Serialization round trip includes variants, stock, images and collections',()=>{
  const products=[{...base,variants:[{id:'blue',color:'Blue',stock:0,imgs:['images/blue.jpg']}]}];
  const collections=[{id:'c',title:'هواتف',slug:'phones',productIds:[1]}];
  assert.deepEqual(C.parseCatalog(`window.ELKING_PRODUCTS = ${JSON.stringify(products)};\nwindow.ELKING_COLLECTIONS = ${JSON.stringify(collections)};\nwindow.ELKING_BRAND = {};\n`),{products,collections});
});
test('Production catalog remains readable without schema migration',()=>{
  const catalog=C.parseCatalog(fs.readFileSync('products.js','utf8'));assert.equal(catalog.products.length,94);assert.deepEqual(catalog.collections,[]);
});
test('Output escaping and unsafe image URLs',()=>{
  assert.equal(C.safeImage('javascript:alert(1)'), '');assert.equal(C.hex('red;position:fixed'),'#dddddd');assert.equal(C.escape('<img "x">'), '&lt;img &quot;x&quot;&gt;');
});
test('Unknown price is a contact quote, never a zero offer',()=>{
  assert.match(C.priceHtml(C.summary({...base,price:'',originalPrice:''})),/السعر بالاتصال/);
});

test('New color gallery must not silently borrow a different color',()=>{
  assert.deepEqual(C.images(C.resolve(base,{color:'Orange',imgs:[],useBaseImages:false})),[]);
  assert.deepEqual(C.images(C.resolve(base,{color:'Orange',imgs:[],useBaseImages:true})),base.imgs);
});
test('Independent availability and stock preserve unavailable base color',()=>{
  const p={...base,inStock:false,stock:0,variants:[{color:'Orange',inStock:true,stock:2,price:62000}]};
  assert.equal(C.available(C.options(p)[0].view),false);
  assert.equal(C.available(C.options(p)[1].view),true);
  assert.equal(C.summary(p).current,62000);
});

test('Price sorting keeps quote-only products last in both directions',()=>{
 const products=[{name:'Quote'},{name:'Low',price:10},{name:'High',price:20},{name:'Variant',price:30,variants:[{color:'Blue',price:15}]}];
 assert.deepEqual([...products].sort((a,b)=>C.comparePrice(a,b,'low')).map(p=>p.name),['Low','Variant','High','Quote']);
 assert.deepEqual([...products].sort((a,b)=>C.comparePrice(a,b,'high')).map(p=>p.name),['High','Variant','Low','Quote']);
});
