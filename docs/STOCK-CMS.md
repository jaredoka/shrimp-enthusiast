# Stock CMS — setup, editor guide, and developer notes

Product availability is edited in the browser at **`/admin/`** (Sveltia CMS).
Nobody needs to touch code, Git, or a terminal to mark a product out of stock.

## How it works

```
Editor flips a toggle at /admin/ and presses Save
  → one file changes: data/stock/<slug>.json   (committed to a draft branch by the CMS)
  → a pull request opens; Cloudflare Pages builds a PREVIEW of the whole site
  → editor checks the preview ("View Preview" in the CMS)
  → editor presses Publish → pull request merges to main
  → production deploys (~1–2 minutes)
```

At deploy time, `scripts/sync-stock.mjs` runs (Cloudflare build command):
validates every `data/stock/<slug>.json` against the product pages, builds
`data/stock.json` for the site's JavaScript, and rewrites the
`InStock`/`OutOfStock` values in the SEO (JSON-LD) blocks of `shop.html`
and each `varieties/<slug>.html`. If anything doesn't match, the build
**fails** and nothing goes live — the preview goes red instead.

Out of stock means: product stays visible on the shop page (dimmed, with an
"Out of Stock" badge), its product page disables Add to Cart and the
quantity steppers, it disappears from site search, and anything already in
a customer's cart is flagged and blocks checkout.

## One-time go-live checklist (account holder only)

Code is complete, but these steps need GitHub/Cloudflare account access:

1. **Spike check:** push a test branch or make one CMS draft edit and confirm
   a Cloudflare preview deployment is built for the pull request and linked
   from the CMS ("View Preview"). Preview deployments only appear for PRs
   from this repository itself.
2. **Cloudflare Pages build command:** Settings → Build → Build command =
   `node scripts/sync-stock.mjs`, build output directory unchanged (`/`).
   Verify a production deployment still succeeds and that a preview build
   shows updated stock + JSON-LD. (Until this is set, the site works, but
   JSON-LD availability is only as fresh as the last manual sync — run
   `node scripts/sync-stock.mjs` locally and commit the result.)
3. **Sign-in:** editors currently sign in with a personal GitHub token
   (fine-grained, this repository only, Contents + Pull requests read/write,
   an expiry date, stored in a password manager — never shared by chat/email).
   For the intended one-click "Sign in with GitHub", deploy the official
   [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth)
   (Cloudflare Worker + GitHub App) following its README, then set
   `base_url` in `admin/config.yml` to the Worker URL and re-test editor
   sign-in from scratch. Restrict to the OAuth method per the Sveltia
   GitHub-backend docs once it works.
4. **Editor invites:** every person who edits stock needs their own GitHub
   account with 2FA and Write access to this repository. Never share one
   login or one token between people.
5. **Handover (when the client takes over):** transfer this repository to a
   client-owned GitHub account/org, reconnect Cloudflare Pages under the
   client's Cloudflare account, confirm `shrimpenthusiast.com` still
   resolves, re-create the sign-in Worker/app under the client's ownership,
   rotate every secret/token made under the developer's accounts, and have
   the client complete one full toggle → preview → publish cycle themselves
   before the developer's access is reduced to collaborator (if any).

## Editor guide: marking a product in / out of stock

1. Go to **shrimpenthusiast.com/admin/** and sign in.
2. Open **Product Availability** and click the product.
3. Turn **Available** ON (in stock) or OFF (out of stock). Leave the product
   name alone.
4. Press **Save**. This creates a draft — the live site has **not** changed.
5. Press **View Preview** and check the shop page (and the product page):
   flag the preview build while it's running; a red/failed preview means
   something is wrong — **do not publish**, and tell the developer.
6. When the preview looks right, press **Publish**.
7. Wait ~2 minutes, then open the live shop page and confirm the badge.
   Use a private/incognito window if you still see the old state.

Notes for editors:
- Finish publishing (or discarding) one change to a product before editing
  that same product again. Different products can be edited independently.
- To undo a draft before publishing, use **Discard** in the CMS — nothing
  reaches the live site from a discarded draft.
- If a publish seems to fail, check the preview first, and ask the
  developer — don't keep re-saving.

## Developer notes

- **Source of truth:** `data/stock/<slug>.json` (`product`, `in_stock`).
  `data/stock.json` and the JSON-LD blocks are generated — never hand-edit.
- **After manual edits:** run `node scripts/sync-stock.mjs` and commit the
  generated changes. `node scripts/sync-stock.mjs --check` verifies sync
  without changing anything (use in CI / before pushing).
- **Adding a product:** create `varieties/<slug>.html` (copy an existing
  page incl. its JSON-LD), add `data/stock/<slug>.json`, add the slug/name
  to `EXPECTED_PRODUCTS` in `scripts/sync-stock.mjs`, add shop card + search
  list entries, bump asset `?v=` versions, run the sync script.
- **Cache:** stock data is fetched with `cache: 'no-store'`, so stock edits
  no longer need the `?v=` bump ritual. CSS/JS edits still do — see README.
- **Failure behaviour:** if stock data fails to load, the site fails closed
  (buying disabled, badges show "Unavailable"). Check the browser console
  and `data/stock.json` availability first.
- **Rollback:** revert the merge commit on GitHub (history shows exactly
  which file/values changed), or ask the developer to `git revert`.
