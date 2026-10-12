(function(){
  const C=KingCatalog,e=C.escape,$=id=>document.getElementById(id);
  let cat='new',plain='';
  const products=window.ELKING_PRODUCTS||[];
  function render(){
    const q=$('dealerSearch').value.trim().toLowerCase(),groups=new Map();
    for(const p of products.filter(p=>C.visible(p)&&p.cat===cat)){
      for(const option of C.options(p)){
        const v=option.view;
        if($('onlyAvailable').checked&&!C.available(v))continue;
        if(![p.name,p.brand,v.color,v.storage,p.dealerNote].join(' ').toLowerCase().includes(q))continue;
        const group=p.brand||'منتجات أخرى';if(!groups.has(group))groups.set(group,[]);
        const info=C.price(v),line=[p.name,v.storage,v.color,`(${C.format(info.current)}${info.current!==null?' ج.م':''})`,C.available(v)?'متوفر':'غير متوفر',cat==='used'&&v.battery?'بطارية '+v.battery+'٪':'',cat==='used'?v.condition:'',v.dealerNote].filter(Boolean).join(' · ');
        groups.get(group).push({p,option,v,line,info});
      }
    }
    plain=[cat==='new'?'جديد':cat==='used'?'مستعمل':'إكسسوارات',...Array.from(groups,([title,items])=>title+'\n'+items.map(i=>i.line).join('\n'))].join('\n\n');
    $('dealerContent').innerHTML=Array.from(groups,([title,items])=>`<section class="dealer-group"><h2>${e(title)}</h2>${items.map(({p,option,v,line,info})=>`<p class="dealer-line ${C.available(v)?'':'unavailable'}"><a href="product.html?id=${encodeURIComponent(p.id)}${option.key==='base'?'':'&variant='+encodeURIComponent(option.key)}"><span class="dealer-dot" style="background:${C.hex(v.colorHex)}"></span>${e(line)}</a>${info.original!==null?`<small>قبل الخصم <del>${C.format(info.original)} ج.م</del></small>`:''}</p>`).join('')}</section>`).join('')||'<p>لا توجد منتجات مطابقة.</p>';
    $('listStatus').textContent=[...groups.values()].reduce((n,list)=>n+list.length,0)+' اختيار';
    document.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===cat)));
  }
  document.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{cat=b.dataset.cat;render();});
  $('dealerSearch').oninput=render;$('onlyAvailable').onchange=render;
  $('copyList').onclick=async()=>{try{await navigator.clipboard.writeText(plain);$('listStatus').textContent='تم نسخ الليستة';}catch(error){$('listStatus').textContent='تعذّر النسخ — يمكنك تحديد النص ونسخه يدوياً';}};
  $('printList').onclick=()=>window.print();
  const brand=window.ELKING_BRAND||{};
  $('dealerWa').href='https://wa.me/'+String(brand.whatsapp||'201017955559').replace(/\D/g,'');
  $('dealerPhone').href='tel:'+String(brand.phones?.[0]||'01017955559').replace(/[^\d+]/g,'');render();
})();
