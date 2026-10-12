# King Store V4 — local review delivery

Implemented on `feature/king-store-v4` in `/Users/mac/Desktop/king-store-development`.
Repository: `elkingstores26-cloud/elking-store`. Production baseline and rollback reference: `104419bcf02176c76f4b91f1e49b3cd71a2f0578`.

No V4 push, merge or deployment. Production remains V3. Fetching production found no newer changes. Both real catalog files match production Git and the live website byte-for-byte; see `data-integrity.json`.

## Working previews

Open http://127.0.0.1:8765/docs/v4-verification/preview.html for all six previews and screenshots.

1. Dashboard: http://127.0.0.1:8769/admin.html#overview
2. Product creation: http://127.0.0.1:8769/admin.html?new=1
3. Variant manager: http://127.0.0.1:8769/admin.html?product=2&step=1
4. Smart View: http://127.0.0.1:8769/smart-list/?view=smart
5. Classic View: http://127.0.0.1:8769/smart-list/?view=classic
6. Actual catalog review, locally: http://127.0.0.1:8765/admin.html#review

Port 8769 is the isolated Contents API simulator. Its CSP blocks external fetches; writes are accepted only for the dummy `test/king` target. All QA products and prices shown there are test data. Port 8765 serves the real local catalog and normal application, so its genuine publishing controls should only be used intentionally.

Restart previews from the repository if needed:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
python3 tests/fixture-server.py --port 8769 --seed docs/v4-verification/fixture-publication.json
```

Run these in separate terminals. Ports already running do not need restarting.

## Implemented

- White/neutral, black/gold RTL dashboard with working Overview, Products, Collections, Brands & Models, Inventory, Dealer List, Catalog Review, Publishing History and Settings sections. Add Product is available globally and from Overview.
- Guided identity, variants/pricing, images and review steps. Existing save, upload, GitHub token storage and conflict checks are retained.
- Keyboard-searchable editable brand/model comboboxes. Broad brand library, recents, custom brand validation, editable library labels and manual model definitions. Existing catalog values are not rewritten by library edits. Model suggestions come from existing products and explicit manual definitions; no external specifications or inventory are invented.
- Storage/color combinations with optional RAM, duplicate-combination prevention, an editable price/stock/SKU matrix, individual overrides, variant duplication, enable/disable, and confirmation for removal. Existing IDs persist; legacy ID-less variant URL keys become stable IDs on explicit editing. Disabled variants are excluded from shopping options while remaining in saved data.
- Multi-image upload with existing compression, type/size validation, previews, main-image selection, reorder controls, color gallery drag ordering, replacement and explicit reuse across variants. Async replacement rejects stale image state. Failed files preserve existing images.
- Product duplication creates a new hidden draft, fresh variant IDs, blank SKUs/quantities and unavailable stock state; useful prices/images are retained for review.
- Quick entry now includes condition, visibility and collection assignment alongside price, discount and stock. Bulk changes have a review screen before applying to local drafts, preserve independent variant prices, and reject stale previews.
- Catalog Review derives the actual six validation errors and opens their specific field in the editor. Product IDs: 587, 586, 544 (two errors), 529 and 499. No owner decisions were guessed.
- Smart List uses compact expandable rows, sticky search, brand chips, storage/condition/availability filters, Smart/Classic switching, remembered view, brand navigation, copy/WhatsApp/print, update time, and empty states. Both presentations use the same filtered independent dataset.
- Independent Smart List admin supports searchable brand/model entry, multi-storage/color creation, bulk preview/editing, duplication, archive/restore, ordering, saved drafts, preview and its original isolated publishing flow.
- Publishing History reads real GitHub history for the two data files and links to commits. It does not equate a Git commit with completed Pages deployment.
- Shared SVG icons and cache-versioned assets. Optional RAM appears in product variant labels and WhatsApp inquiries; existing products without RAM render as before.

## Verification

- **50 automated tests passed**, including all prior regressions plus brands/models, custom brands, combination generation, image mappings, disabled variant keys, duplication, bulk immutability, collection rollback, exact catalog review, image validation, RAM search, and retail/Smart List separation.
- Build check passed: **24 JavaScript blocks and 158 local asset/link references**.
- **96 responsive checks passed** across 320, 360, 375, 390, 430, 768, 1024 and 1440 CSS pixels: six dashboard sections, four editor steps, and both Smart List views. No document or modal horizontal overflow. Wide editable tables scroll within their own containers.
- Browser exercises: keyboard brand selection; four-way variant generation; independent variant price/stock edits; save/reload; product duplication; bulk preview/apply; Smart List generation, bulk pricing, saved draft restoration and view preference; search/storage filtering; exact-field catalog navigation; real read-only GitHub history.
- Both retail and independent list publication succeeded on the local simulator. The fixture retail price remained 60,000 while independent items remained 12,345. See `fixture-publication.json`. No production publishing was performed.
- No captured browser console errors in final responsive checks.

## Files changed

New application files: `admin-core.js`, `admin-ui.js`, `admin-v4.js`, `admin-v4.css`, `smart-list-v4.css`.

Updated application files: `admin.html`, `admin.js`, `catalog.js`, `icons.svg`, `smart-list-admin.js`, `smart-list-core.js`, `smart-list-page.js`, `smart-list/index.html`, `product-page.js`, `discovery-core.js`.

Storefront HTML changes only update script cache versions: `index.html`, `shop.html`, `new.html`, `used.html`, `accessories.html`, `product.html`, `collections.html`. The storefront design was not rebuilt.

Tests: `tests/admin-v4.test.js`, `tests/publish.test.js`, `tests/quick-entry.test.js`, `tests/fixture-server.py`. Evidence and preview board: `docs/v4-verification/`.

Unchanged real datasets: `products.js`, `smart-list-data.json`.

## Limits and readiness

- Awaiting your UI review and approval before pushing or deploying V4.
- The six existing merchant-data errors still block retail catalog publication until corrected. The dashboard now guides corrections; prices/names/stock were not guessed. See `docs/CATALOG-REVIEW.md` for the owner questions and two additional suspicious price comparisons.
- The real independent Smart List is still empty. Preview prices are QA fixtures, not dealer inventory.
- Brand/model library customization is local to this browser. It is not shared across staff devices. No verified external model/specification service was introduced.
- Physical iPhone Safari/Android testing, large-inventory performance benchmarking and real image uploads to production were not performed. Image compression retains the existing 700px JPEG behavior.
- GitHub history is read from the public repository API and may hit unauthenticated rate limits; failures are shown explicitly. Drafts use the existing browser storage limits.
- Existing Tailwind CDN dependency is retained. No backend or paid storage was introduced.

Recoverable V3 backup: `.git/release-backups/v4-baseline/production-v3.bundle` (verified full history), plus copies of both production catalog files in the same directory. Fetch again and reconcile any newer catalog changes before an approved release; never force-push.
