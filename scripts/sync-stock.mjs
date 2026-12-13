#!/usr/bin/env node
/*
 * Stock sync — Shrimp Enthusiast
 *
 * Single source of truth: data/stock/<slug>.json (one file per product,
 * edited via the CMS at /admin/, or by hand by a developer).
 *
 * This script (zero dependencies):
 *   1. Validates data/stock/*.json against the product pages in varieties/
 *      (exact slug set, product name, boolean in_stock). Fails loudly.
 *   2. Writes the aggregated runtime file data/stock.json consumed by
 *      js/shared.js.
 *   3. Rewrites the schema.org availability strings in the JSON-LD blocks
 *      of shop.html and varieties/<slug>.html to match.
 *
 * Usage:
 *   node scripts/sync-stock.mjs           apply changes (Cloudflare build)
 *   node scripts/sync-stock.mjs --check   verify only, change nothing
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');

const EXPECTED_PRODUCTS = {
  'bloody-mary': 'Bloody Mary',
  'blue-cherry': 'Blue Cherry',
  'cull-shrimp': 'Cull Shrimp',
  'orange-sunkist': 'Orange Sunkist',
  'ramshorn-snail': 'Ramshorn Snail',
  'red-cherry': 'Red Cherry',
  'yellow-goldenback': 'Yellow Goldenback'
};

const fail = (msg) => {
  console.error(`sync-stock: ERROR: ${msg}`);
  process.exitCode = 1;
};
const availability = (inStock) =>
  `https://schema.org/${inStock ? 'InStock' : 'OutOfStock'}`;

// ── 1. Validate per-product files against the variety pages ──
const pageSlugs = readdirSync(join(root, 'varieties'))
  .filter((f) => f.endsWith('.html'))
  .map((f) => f.replace(/\.html$/, ''))
  .sort();

const stockFiles = readdirSync(join(root, 'data', 'stock'))
  .filter((f) => f.endsWith('.json'))
  .sort();
const fileSlugs = stockFiles.map((f) => f.replace(/\.json$/, ''));

if (!process.exitCode) {
  if (JSON.stringify(fileSlugs) !== JSON.stringify(pageSlugs)) {
    fail(
      `data/stock/ slugs [${fileSlugs.join(', ')}] do not match ` +
      `varieties/ pages [${pageSlugs.join(', ')}]. ` +
      'Every product page needs exactly one data/stock/<slug>.json file.'
    );
  }
}

const stock = {};
for (const slug of pageSlugs) {
  let data;
  try {
    data = JSON.parse(readFileSync(join(root, 'data', 'stock', `${slug}.json`), 'utf8'));
  } catch (e) {
    fail(`data/stock/${slug}.json is not valid JSON: ${e.message}`);
    continue;
  }
  if (typeof data.in_stock !== 'boolean') {
    fail(`data/stock/${slug}.json: "in_stock" must be true or false, got ${JSON.stringify(data.in_stock)}`);
    continue;
  }
  const expectedName = EXPECTED_PRODUCTS[slug];
  if (expectedName && data.product !== expectedName) {
    fail(`data/stock/${slug}.json: "product" must be "${expectedName}", got ${JSON.stringify(data.product)}`);
    continue;
  }
  stock[slug] = data.in_stock;
}
if (process.exitCode) process.exit(1);

// ── 2. Aggregate runtime file ──
const aggregate = {};
for (const slug of Object.keys(stock).sort()) aggregate[slug] = stock[slug];
const aggregateText = JSON.stringify(aggregate, null, 2) + '\n';
const aggregatePath = join(root, 'data', 'stock.json');

const currentAggregate = (() => {
  try { return readFileSync(aggregatePath, 'utf8'); } catch { return null; }
})();

if (checkOnly) {
  if (currentAggregate !== aggregateText) {
    fail('data/stock.json is out of sync with data/stock/*.json (run: node scripts/sync-stock.mjs)');
  }
} else if (currentAggregate !== aggregateText) {
  writeFileSync(aggregatePath, aggregateText);
  console.log('sync-stock: wrote data/stock.json');
}

// ── 3. JSON-LD availability strings ──
function syncShopJsonLd(html) {
  const seen = new Set();
  const out = html.replace(
    /("url":\s*"https:\/\/shrimpenthusiast\.com\/varieties\/)([a-z0-9-]+)(\.html",[\s\S]{0,300}?"availability":\s*"https:\/\/schema\.org\/)(InStock|OutOfStock)/g,
    (m, pre, slug, mid) => {
      seen.add(slug);
      if (!(slug in stock)) return m;
      return pre + slug + mid + (stock[slug] ? 'InStock' : 'OutOfStock');
    }
  );
  return { html: out, seen };
}

function syncVarietyJsonLd(html, slug) {
  let count = 0;
  const out = html.replace(
    /"availability":\s*"https:\/\/schema\.org\/(InStock|OutOfStock)"/g,
    (m) => { count++; return `"availability": "${availability(stock[slug])}"`; }
  );
  return { html: out, count };
}

let shopHtml = readFileSync(join(root, 'shop.html'), 'utf8');
const shopResult = syncShopJsonLd(shopHtml);
const shopMissing = pageSlugs.filter((s) => !shopResult.seen.has(s));
if (shopMissing.length) {
  fail(`shop.html JSON-LD is missing/invalid availability for: ${shopMissing.join(', ')}`);
}
if (!checkOnly && shopResult.html !== shopHtml) {
  writeFileSync(join(root, 'shop.html'), shopResult.html);
  console.log('sync-stock: updated shop.html JSON-LD availability');
}
shopHtml = shopResult.html;

for (const slug of pageSlugs) {
  const path = join(root, 'varieties', `${slug}.html`);
  const html = readFileSync(path, 'utf8');
  const result = syncVarietyJsonLd(html, slug);
  if (result.count !== 1) {
    fail(`varieties/${slug}.html: expected exactly 1 JSON-LD availability string, found ${result.count}`);
    continue;
  }
  if (checkOnly) {
    if (result.html !== html) {
      fail(`varieties/${slug}.html JSON-LD availability is out of sync (run: node scripts/sync-stock.mjs)`);
    }
  } else if (result.html !== html) {
    writeFileSync(path, result.html);
    console.log(`sync-stock: updated varieties/${slug}.html JSON-LD availability`);
  }
}

if (!process.exitCode) {
  console.log(
    checkOnly
      ? 'sync-stock: all stock data and JSON-LD availability are in sync.'
      : 'sync-stock: done.'
  );
}
