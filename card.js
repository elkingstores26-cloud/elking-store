window.elkingPriceNum=value=>KingCatalog.number(value)||0;
window.elkingDiscountPct=(price,originalPrice)=>KingCatalog.price({price,originalPrice}).discount;
window.renderProductCard=function(p){
 const C=KingCatalog,e=C.escape,info=C.summary(p),view=info.view;
 const option=C.options(p).find(o=>o.view.color===view.color&&o.view.storage===view.storage&&C.price(o.view).current===info.current);
 const href='product.html?id='+encodeURIComponent(p.id)+(option&&option.key!=='base'?'&variant='+encodeURIComponent(option.key):'');
 const colors=[...new Map(C.options(p).filter(o=>o.view.color).map(o=>[o.view.color,o.view])).values()];
 return `<a href="${href}" class="product-card"><div class="card-image"><img class="product-img" src="${e(C.images(view)[0]||'elking-logo.png')}" alt="${e(p.name)}" width="280" height="280" loading="lazy" decoding="async"><span class="card-tag">${{new:'جديد',used:'مستعمل',acc:'إكسسوار'}[p.cat]||''}</span>${info.discount?`<span class="card-discount">−${info.discount}٪</span>`:''}</div><div class="card-body"><span class="eyebrow">${e(p.brand)}</span><h3>${e(p.name)}</h3><p class="card-spec">${e([view.storage,p.cat==='used'?view.condition:''].filter(Boolean).join(' · '))||'شاهد التفاصيل'}</p><div class="card-colors" aria-label="الألوان">${colors.slice(0,5).map(v=>`<span title="${e(v.color)}" style="background:${C.hex(v.colorHex)}"></span>`).join('')}</div><div class="card-price">${C.priceHtml(info)}</div><span class="card-action">${info.inStock?'التفاصيل والألوان':'اسأل عن التوفر'} <span aria-hidden="true">←</span></span></div></a>`;
};
