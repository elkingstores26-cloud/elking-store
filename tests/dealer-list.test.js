const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const C=require('../catalog');
function setup(){
 const elements=Object.fromEntries(['dealerSearch','onlyAvailable','dealerContent','listStatus','copyList','printList','dealerWa','dealerPhone'].map(id=>[id,{value:'',checked:false,innerHTML:'',textContent:''}]));
 const buttons=['new','used','acc'].map(cat=>({dataset:{cat},setAttribute(k,v){this[k]=v;}}));
 let copied='';
 const products=[{id:1,cat:'new',name:'Phone <1>',brand:'King',price:100,originalPrice:120,color:'Black',inStock:false,variants:[{id:'orange',color:'Orange',price:110,inStock:true,stock:2}]},{id:2,cat:'used',name:'Used Phone',price:80,battery:90,condition:'جيد'},{id:3,cat:'new',name:'Draft',status:'draft'}];
 vm.runInNewContext(fs.readFileSync('dealer-list.js','utf8'),{KingCatalog:C,window:{ELKING_PRODUCTS:products,ELKING_BRAND:{}},document:{getElementById:id=>elements[id],querySelectorAll:()=>buttons},navigator:{clipboard:{writeText:async text=>{copied=text;}}},URLSearchParams});
 return {elements,buttons,getCopied:()=>copied};
}
test('Dealer list displays separate color prices and availability from one catalog',()=>{
 const {elements:e}=setup();assert.match(e.dealerContent.innerHTML,/Phone &lt;1&gt;/);assert.match(e.dealerContent.innerHTML,/Orange.*110 ج.م.*متوفر/);assert.match(e.dealerContent.innerHTML,/Black.*غير متوفر/);assert.doesNotMatch(e.dealerContent.innerHTML,/Draft/);assert.match(e.dealerContent.innerHTML,/variant=orange/);
 e.onlyAvailable.checked=true;e.onlyAvailable.onchange();assert.doesNotMatch(e.dealerContent.innerHTML,/Black/);assert.match(e.dealerContent.innerHTML,/Orange/);
});
test('Dealer new/used tabs, search and copy use the visible selection',async()=>{
 const {elements:e,buttons,getCopied}=setup();buttons[1].onclick();assert.match(e.dealerContent.innerHTML,/بطارية 90٪/);assert.doesNotMatch(e.dealerContent.innerHTML,/Orange/);
 await e.copyList.onclick();assert.match(getCopied(),/مستعمل/);assert.match(getCopied(),/Used Phone/);
 e.dealerSearch.value='missing';e.dealerSearch.oninput();assert.match(e.dealerContent.innerHTML,/لا توجد منتجات/);
});
