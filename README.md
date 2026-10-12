# King Store

Existing Arabic/RTL static storefront, preserved from the verified production repository. HTML + vanilla JavaScript + the existing Tailwind CDN theme. There is no application server, SQL database, TypeScript compiler, checkout, order system or customer-account system in this baseline.

## Production provenance

- Repository: https://github.com/elkingstores26-cloud/elking-store
- Live domain: https://elking-store.com/
- Hosting: GitHub Pages; repository root on `main`.
- Verified deployed commit: `76053f16c2657bbc6fe56718a9238e5df86859df`.
- Pages build and deployment `6983101132` both reported success for that commit.
- Local development branch: `fix/king-store-v2`.
- See [audit and release report](docs/REPORT.md) for evidence, verification and remaining data issues.

## Run and check

With Node.js 18+ and Python 3:

```sh
npm test
npm run lint
npm run build
python3 -m http.server 8765 --bind 127.0.0.1
```

No package installation is needed. `lint` and `build` validate JavaScript syntax, inline scripts and local asset links; this static site requires no compilation. There was no previous test/build toolchain. No TypeScript check applies.

Open `http://127.0.0.1:8765/`. Admin saves drafts in that browser origin. Do not configure real publishing credentials in a test session.

For an entirely isolated publishing test:

```sh
python3 tests/fixture-server.py
```

Open `http://127.0.0.1:8766/admin.html`. Use repository `test/king`, branch `qa`, and any dummy token. This server substitutes the GitHub URL in the served admin script and keeps uploaded files/catalog in memory. It cannot publish to GitHub. Stopping it discards its simulated deployment. Browser drafts remain scoped to this test origin.

## Data and editing

`products.js` remains the production catalog; it was not modified by this upgrade. Products, variants and the optional `window.ELKING_COLLECTIONS` array are exported/published together. This is a backwards-compatible file-format extension, not a database migration.

- Legacy price convention: `price` is current price; `originalPrice` is optional before-discount price. The shared model also understands `salePrice` when supplied, but the existing editor continues using current/before-discount fields.
- Base product and each color support `stock`, `sku`, `storage`, `inStock`, price and an ordered `imgs` gallery. New color entries receive stable UUIDs; old entries have an index-based URL fallback until edited.
- Product `status`: `published` (legacy default), `draft`, `archived`. Unnamed products are retained in admin but excluded from public lists.
- Collections: stable `id`, title, unique English `slug`, image, ordered `productIds`, `active`, `visible`, `featured`. Only active/visible collections appear publicly. Archive via the active switch; no destructive collection deletion is required.
- Save an edited collection before publishing. Product membership is also editable inside the product modal.
- Prices/discounts, availability and visibility are shared across the storefront and admin through `catalog.js`.
- Local Save is a draft. Publish commits via GitHub's Contents API; GitHub Pages must then finish its deployment before visitors see changes. The site can cache assets for up to its configured cache lifetime. There is no promise of instantaneous cross-device synchronization.
- New tokens are session-scoped; old stored credentials remain readable for compatibility until settings are saved again. Authentication/authorization is enforced by GitHub, not by an admin login screen. Never commit credentials.
- Old local drafts are preserved, but cannot safely publish without an established baseline. Export them, load the current published catalog, then reapply/reconcile changes.
- Concurrent catalog changes stop publication. No automatic overwrite/retry after a 409. Keep/export your draft and reconcile with the newer catalog.

## Release

Do not copy an older local `products.js` over production. Rebase or merge this development branch onto the then-current production branch after review, preserving intervening catalog edits. Deploy all related HTML, JS and CSS together. Do not run the Sanity import from the unrelated `elking-final` package.
