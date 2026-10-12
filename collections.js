(function(){
  const C=KingCatalog,e=C.escape,collections=C.publishedCollections(window.ELKING_COLLECTIONS),products=window.ELKING_PRODUCTS || [];
  function tile(c){return `<a class="collection-tile" href="collections.html?slug=${encodeURIComponent(c.slug)}">${c.image?`<img loading="lazy" src="${e(C.safeImage(c.image))}" alt="${e(c.title)}"/>`:''}<h3>${e(c.title)}</h3><p>${C.collectionProducts(c,products).length} منتج</p></a>`;}
  const featured=document.getElementById('featuredCollections');
  if(featured){const list=collections.filter(c=>c.featured);featured.innerHTML=list.map(tile).join('');featured.closest('section').hidden=!list.length;}
  const host=document.getElementById('collectionsContent');if(!host)return;
  const slug=new URLSearchParams(location.search).get('slug');
  if(!slug){host.className='collection-grid';host.innerHTML=collections.map(tile).join('') || '<p>لا توجد مجموعات منشورة حالياً.</p>';return;}
  const c=collections.find(c=>c.slug===slug);
  if(!c){document.getElementById('collectionsTitle').textContent='المجموعة غير موجودة أو غير منشورة';host.innerHTML='<a href="collections.html">تصفح المجموعات <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-left"></use></svg></a>';return;}
  document.title=c.title+' — الكينج ستور';document.getElementById('collectionsTitle').textContent=c.title;
  const list=C.collectionProducts(c,products);host.className='grid grid-cols-2 lg:grid-cols-4 gap-4';host.innerHTML=list.map(window.renderProductCard).join('') || '<p>لا توجد منتجات منشورة في هذه المجموعة بعد.</p>';
})();
