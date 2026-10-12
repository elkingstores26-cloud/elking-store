// One card and one price policy for homepage, related products and collections.
window.elkingPriceNum = value => KingCatalog.number(value) || 0;
window.elkingDiscountPct = (price, originalPrice) => KingCatalog.price({price,originalPrice}).discount;
window.renderProductCard = function(p) {
  const C=KingCatalog, e=C.escape, info=C.summary(p);
  const image=C.images(info.view)[0] || 'elking-logo.png';
  const label={new:'جديد',used:'مستعمل',acc:'إكسسوار'}[p.cat] || '';
  return `<a href="product.html?id=${encodeURIComponent(p.id)}" class="product-card bg-white rounded-3xl border border-black/5 overflow-hidden flex flex-col group">
    <div class="card-image relative aspect-[4/3] bg-white overflow-hidden">
      <img class="product-img w-full h-full object-contain" src="${e(image)}" alt="${e(p.name)}" loading="lazy" decoding="async" />
      <span class="card-tag absolute top-3 right-3 bg-gold text-ink text-[11px] font-bold px-3 py-1 rounded-full">${label}</span>
    </div><div class="flex flex-col flex-1 p-4">
      <span class="text-[11px] text-gold-dark font-bold">${e(p.brand)}</span>
      <h3 class="font-extrabold my-2">${e(p.name)}</h3>
      <p class="text-[12px] text-black/55">${e(p.storage || '')}</p>
      <div class="card-colors" aria-label="الألوان">${C.options(p).filter(o=>o.view.color).slice(0,6).map(o=>`<span title="${e(o.view.color)}" style="background:${C.hex(o.view.colorHex)}"></span>`).join('')}</div>
      <p class="card-status">${info.inStock ? 'متوفر' : 'غير متوفر حالياً'}</p>
      <div class="mt-auto pt-3">${C.priceHtml(info)}</div>
      <span class="text-[12px] font-bold text-gold-dark mt-3">اختر اللون والتفاصيل ←</span>
    </div></a>`;
};
