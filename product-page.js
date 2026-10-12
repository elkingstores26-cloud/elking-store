(function () {
  'use strict';
  const C=KingCatalog, e=C.escape, $=id=>document.getElementById(id);
  const params=new URLSearchParams(location.search);
  const p=(window.ELKING_PRODUCTS || []).find(p=>String(p.id)===params.get('id') && C.visible(p));
  if (!p) {
    document.title='المنتج غير موجود — الكينج ستور';
    document.querySelector('main').innerHTML='<h1 class="text-3xl font-bold">المنتج غير موجود أو غير منشور</h1><a href="new.html" class="block mt-6">تصفح المنتجات <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-left"></use></svg></a>';
    return;
  }
  const labels={new:'جديد',used:'مستعمل',acc:'إكسسوارات'}, links={new:'new.html',used:'used.html',acc:'accessories.html'};
  document.body.dataset.active=p.cat;
  document.title=p.name+' — الكينج ستور';
  for (const id of ['name','nameCrumb']) $(id).textContent=p.name;
  $('brand').textContent=p.brand || '';
  $('catBadge').textContent=labels[p.cat] || '';
  $('catCrumb').textContent=labels[p.cat] || '';
  $('catCrumb').href=$('moreLink').href=links[p.cat] || 'new.html';
  if (p.description) {$('descBox').classList.remove('hidden');$('description').textContent=p.description;}
  if(p.cat==='used') {$('usedSpecs').classList.remove('hidden');$('batteryV').textContent=p.battery || '—';$('conditionV').textContent=p.condition || '—';}
  const hero=$('hero'), thumbs=$('thumbs'), options=C.options(p);
  let selected=options.find(o=>o.key===params.get('variant')) || options[0], gallery=[], active=0;
  const counter=document.createElement('span');counter.className='gallery-counter';counter.dir='ltr';counter.setAttribute('aria-live','polite');hero.parentElement.append(counter);
  const zoom=document.createElement('dialog');zoom.id='imageZoom';zoom.innerHTML='<button type="button" aria-label="إغلاق الصورة">إغلاق <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#x"></use></svg></button><img alt=""/>';document.body.append(zoom);
  zoom.querySelector('button').onclick=()=>zoom.close();
  zoom.addEventListener('click',ev=>{if(ev.target===zoom)zoom.close();});
  hero.tabIndex=0;hero.setAttribute('role','button');hero.setAttribute('aria-label','تكبير صورة المنتج');
  function enlarge(){if(gallery.length){zoom.querySelector('img').src=gallery[active];zoom.querySelector('img').alt=hero.alt;zoom.showModal();}}
  let swipeUntil=0;
  hero.onclick=()=>{if(Date.now()>swipeUntil)enlarge();};hero.onkeydown=ev=>{if(ev.key==='Enter' || ev.key===' '){ev.preventDefault();enlarge();}};
  hero.onerror=()=>{hero.onerror=null;hero.src='elking-logo.png';counter.textContent='تعذّر تحميل الصورة';};
  function setImage(index) {
    active=gallery.length ? (index+gallery.length)%gallery.length : 0;
    hero.src=gallery[active] || 'elking-logo.png';hero.alt=[p.name,selected.view.color,selected.view.storage].filter(Boolean).join(' · ');
    counter.textContent=gallery.length ? `${active+1} / ${gallery.length}` : 'الصور قريباً';
    thumbs.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',i===active);b.setAttribute('aria-pressed',String(i===active));});
    if(zoom.open) zoom.querySelector('img').src=hero.src;
  }
  function rebuildGallery() {
    gallery=C.images(selected.view);
    thumbs.innerHTML=gallery.map((src,i)=>`<button type="button" aria-label="الصورة ${i+1}" class="thumb-btn bg-white rounded-xl border border-black/10 overflow-hidden" data-image="${i}"><img src="${e(src)}" alt="" class="w-full h-full" loading="lazy"/></button>`).join('');
    thumbs.querySelectorAll('button').forEach(b=>b.onclick=()=>setImage(Number(b.dataset.image)));
    for(const id of ['prevImg','nextImg']) {$(id).classList.toggle('hidden',gallery.length<2);$(id).classList.toggle('flex',gallery.length>1);}
    setImage(0);
  }
  $('prevImg').onclick=()=>setImage(active-1);$('nextImg').onclick=()=>setImage(active+1);
  $('prevImg').setAttribute('aria-label','الصورة السابقة');$('nextImg').setAttribute('aria-label','الصورة التالية');
  let touch=null;
  hero.addEventListener('touchstart',ev=>{touch={x:ev.touches[0].clientX,y:ev.touches[0].clientY};},{passive:true});
  hero.addEventListener('touchend',ev=>{if(!touch)return;const dx=ev.changedTouches[0].clientX-touch.x,dy=ev.changedTouches[0].clientY-touch.y;if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)){swipeUntil=Date.now()+400;setImage(active+(dx>0?1:-1));}touch=null;},{passive:true});
  hero.addEventListener('touchcancel',()=>{touch=null;});
  document.addEventListener('keydown',ev=>{if(/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName))return;if(ev.key==='ArrowLeft')setImage(active+1);if(ev.key==='ArrowRight')setImage(active-1);});
  const sku=document.createElement('p');sku.id='skuLine';$('storage').after(sku);
  const ld=document.createElement('script');ld.type='application/ld+json';document.head.append(ld);
  const sticky=document.createElement('div');sticky.className='product-contact-bar';sticky.innerHTML='<div><small>الاختيار الحالي</small><b id=stickyPrice></b></div><a id=stickyWa>استفسر واطلب <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-up-left"></use></svg></a>';document.body.append(sticky);
  function apply() {
    const v=selected.view, info=C.price(v), available=C.available(v);
    $('storage').textContent=[v.storage,v.ram ? v.ram+' RAM' : '',v.color].filter(Boolean).join(' · ');
    sku.textContent=v.sku ? `SKU: ${v.sku}` : '';
    $('price').textContent=C.format(info.current);$('price').nextElementSibling.textContent=info.current===null?'':'ج.م';
    $('originalPrice').textContent=info.original===null?'':C.format(info.original);
    $('originalPriceRow').classList.toggle('hidden',info.original===null);
    $('discountBadge').classList.toggle('hidden',!info.discount);$('discountBadge').textContent=`خصم ${info.discount}٪`;
    $('savings').classList.toggle('hidden',!info.savings);$('savings').textContent=`وفّرت ${C.format(info.savings)} ج.م`;
    $('stockBanner').classList.remove('hidden');$('stockBanner').textContent=available ? `متوفر${C.number(v.stock)!==null?' · '+v.stock+' قطعة':''}` : 'غير متوفر حالياً — تواصل معنا لمعرفة موعد التوفر';
    const url=new URL(location.href);if(selected.key==='base')url.searchParams.delete('variant');else url.searchParams.set('variant',selected.key);history.replaceState(null,'',url);
    if(p.cat==='used'){$('batteryV').textContent=v.battery||'—';$('conditionV').textContent=v.condition||'—';}
    const wa=$('waBtn');wa.textContent=available?'اطلب هذا الاختيار على واتساب':'بلّغني لما يتوفر';
    wa.href='https://wa.me/'+(window.ELKING_BRAND?.whatsapp || '201017955559')+'?text='+encodeURIComponent([available?'السلام عليكم، عايز':'بلغني عند توفر',p.name,v.color,v.storage,v.ram?v.ram+' RAM':'',v.sku,info.current!==null?C.format(info.current)+' ج.م':'',url.href].filter(Boolean).join(' · '));
    $('variantList').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===selected.key)));
    rebuildGallery();
    $('stickyPrice').textContent=C.format(info.current)+(info.current!==null?' ج.م':'');$('stickyWa').href=wa.href;$('stickyWa').innerHTML=available?'استفسر واطلب <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-up-left"></use></svg>':'اسأل عن التوفر <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-up-left"></use></svg>';

    const schema={'@context':'https://schema.org','@type':'Product',name:p.name,description:p.description || p.name,image:gallery.map(s=>new URL(s,location.href).href),sku:v.sku || String(p.id),brand:{'@type':'Brand',name:p.brand || ''}};
    if(info.current!==null) schema.offers={'@type':'Offer',url:url.href,priceCurrency:'EGP',price:info.current,availability:'https://schema.org/'+(available?'InStock':'OutOfStock')};
    ld.textContent=JSON.stringify(schema);
    document.querySelector('meta[name="description"]').content=[p.name,v.color,v.storage,C.format(info.current)].filter(Boolean).join(' · ');
    document.querySelector('meta[property="og:title"]').content=document.title;
    document.querySelector('meta[property="og:image"]').content=new URL(gallery[0] || 'elking-logo.png',location.href).href;
  }
  if(options.length>1){
    $('variantsBox').classList.remove('hidden');
    $('variantList').innerHTML=options.map(o=>`<button type="button" data-key="${e(o.key)}" aria-pressed="false" class="p-3 rounded-xl border-2 text-right"><span class="inline-block w-4 h-4 rounded-full border" style="background:${C.hex(o.view.colorHex)}"></span> <span>${e(o.view.color || 'الاختيار الأساسي')} ${e(o.view.storage || '')} ${e(o.view.ram?o.view.ram+' RAM':'')}</span><small class="block">${C.format(C.price(o.view).current)}${C.price(o.view).current!==null?' ج.م':''}${C.available(o.view)?'':' · غير متوفر'}</small></button>`).join('');
    $('variantList').querySelectorAll('button').forEach(b=>b.onclick=()=>{selected=options.find(o=>o.key===b.dataset.key);apply();});
  }
  apply();
  $('related').innerHTML=(window.ELKING_PRODUCTS || []).filter(x=>C.visible(x)&&x.cat===p.cat&&x.id!==p.id).slice(0,4).map(window.renderProductCard).join('');
})();
