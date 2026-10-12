(function(){const C=KingCatalog,e=C.escape,all=(window.ELKING_PRODUCTS||[]).filter(C.visible);
 const hero=all.find(p=>p.cat==='new'&&p.brand==='Apple'&&C.images(p).length)||all.find(p=>C.images(p).length);
 if(hero)document.getElementById('heroProduct').innerHTML=`<img src="${e(C.images(hero)[0])}" alt="" width="440" height="440" fetchpriority="high">`;
 document.getElementById('homeBrands').innerHTML=[...new Set(all.map(p=>p.brand).filter(Boolean))].map(b=>`<a href="shop.html?brand=${encodeURIComponent(b)}">${e(b)}</a>`).join('');
 const sections=[['اختيارات المتجر',all.slice(0,6),'shop.html'],['عروض مختارة',all.filter(p=>C.summary(p).discount>0).slice(0,4),'shop.html'],['موبايلات جديدة',all.filter(p=>p.cat==='new').slice(0,4),'new.html'],['موبايلات مستعملة',all.filter(p=>p.cat==='used').slice(0,4),'used.html'],['كمّل تجربتك',all.filter(p=>p.cat==='acc').slice(0,4),'accessories.html']];
 document.getElementById('homeSections').innerHTML=sections.filter(([,items])=>items.length).map(([title,items,link])=>`<section class="home-section"><div class="section-heading"><h2>${title}</h2><a href="${link}">عرض الكل ←</a></div><div class="product-grid">${items.map(window.renderProductCard).join('')}</div></section>`).join('');
})();
