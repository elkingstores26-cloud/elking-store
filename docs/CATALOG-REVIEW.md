# Catalog review — 12 October 2026

Read-only review of the unchanged production catalog in `products.js` at production commit `76053f16c2657bbc6fe56718a9238e5df86859df`. Six validation errors affect five product records. No real names, prices, stock, statuses, variant labels, or catalog contents were changed.

| Error | Product ID | Exact stored product name | Field and current value | Recommended owner action |
|---|---|---|---|---|
| 1 | 587 | `iphone17promax256 apm 1` | First variant (`variants[0]`): `color=""`; storage missing; `colorHex="#cb3434"`; image `images/products/p587_v0_0_3coftm.jpg` | Verify the actual option with the merchant and supply its accurate color or storage label. Do not infer the name from its hex code/image. If not a real sellable option, reconcile it with owner approval. |
| 2 | 586 | Empty string | `name=""`; category `used`; current/original prices empty | Identify the intended inventory item and enter its verified name; alternatively, owner may approve marking this incomplete record as draft. No invented model or price. |
| 3 | 544 | Empty string | `name=""`; category `new`; current/original prices empty | Verify the item or approve keeping it as a draft pending identification. Do not delete it blindly. |
| 4 | 544 | Empty string | First variant (`variants[0]`): `color=""`; storage missing; `colorHex="#c46464"`; images empty | Verify whether this option is intentional. Supply a confirmed label when ready to publish, or keep the whole incomplete product in draft with owner approval. |
| 5 | 529 | `Redmi Note 15 4g` | `price="16400"`, `originalPrice="15500"` | Ask which amount is the current selling price and whether a discount actually exists. A before-discount price must exceed the current price; remove the comparison price only if the merchant confirms no discount. Do not automatically swap the values. |
| 6 | 499 | `samsung s26 ultra` | First variant (`variants[0]`): `color=""`; storage missing; `colorHex="#0A0A0A"`; images empty | Obtain the exact color/storage label from the merchant. Do not assume “Black” from the swatch. If an accidental empty option, reconcile only with approval. |

These are publication validation failures, not evidence of six code defects. Public lists already exclude unnamed products, but the publisher validates the whole catalog. The merchant must resolve them before using V2 to publish production inventory. Marking a product draft exempts its missing name/variant label, but does not excuse invalid numeric price fields.

## Additional review items (not extra validation failures)

- ID 587 stores current price **5,122** and before-discount price **988,492** EGP (about 99% discount). Both parse correctly but need explicit merchant confirmation.
- ID 548 stores **8,100** and **85,000** EGP (about 90% discount); verify both amounts. No correction was guessed.
- All 94 records have `inStock=true`. This is a catalog fact, not verification of physical inventory. Confirm product/color quantities and availability from the shop.
- There are no published collections in the real catalog. The merchant needs to choose names, membership, cover images, and visibility. Audit collections are isolated test data only.
- The preserved historical names may contain typos or inconsistent casing. None were normalized without authorization.

See `audit-2026-10-12/catalog-integrity.json` for the SHA-256 verification that the catalog remains unchanged.
