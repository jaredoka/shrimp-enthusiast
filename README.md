# Shrimp Enthusiast

A static e-commerce website for a neocaridina shrimp breeding business based in Brunei Darussalam. Built with plain HTML, CSS, and JavaScript — no frameworks, no build tools, no dependencies.

> I built this project while learning web development through The Odin Project, using AI-assisted development tools (Claude Code CLI) for scaffolding, debugging, and implementation guidance.

## Live Demo

**[shrimpenthusiast.com](https://shrimpenthusiast.com/)**

## Features

- **Hero slideshow** with auto-rotation, touch swipe gestures, and variety-bar navigation
- **Shop page** with product cards, sort-by-price controls, and stock availability badges
- **6 product pages** with detailed care info, water parameters, quantity steppers, and per-item ordering
- **Cart system** — localStorage-backed, with quantity controls, subtotals, and WhatsApp checkout
- **Search overlay** — real-time variety filtering with colour-coded results and keyboard support
- **Stock toggle** — centralized config file that syncs availability across shop and product pages
- **Responsive design** — mobile hamburger nav with full-width touch targets, tablet and desktop layouts
- **SEO** — Open Graph tags, canonical URLs, JSON-LD structured data, geo-targeting, XML sitemap
- **Security headers** — X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy

## Built With

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare%20Pages-F38020?style=flat&logo=cloudflare&logoColor=white)
![Google Analytics](https://img.shields.io/badge/Google%20Analytics-E37400?style=flat&logo=googleanalytics&logoColor=white)

## What I Learned

### HTML & Semantic Markup

- Structuring a multi-page site (13 pages) with consistent navigation, footers, and shared scripts
- Writing semantic HTML (`<nav>`, `<section>`, `<footer>`, `<button>`) for accessibility and SEO
- Adding ARIA attributes (`aria-label`, `aria-expanded`, `aria-hidden`) to make interactive elements screen-reader friendly
- Implementing JSON-LD structured data (Product, LocalBusiness, ItemList schemas) for rich search results
- Using Open Graph and geo-targeting meta tags so pages display correctly when shared on social media

### CSS & Responsive Design

- Building layouts with CSS Grid (shop card grid, info card sections) and Flexbox (navigation, cart items)
- Using CSS custom properties (`--text`, `--bg-card`, `--blue-deep`) for a consistent design system
- Creating responsive breakpoints (860px for tablet, 640px for mobile) that restructure navigation, grids, and typography
- Implementing a mobile hamburger menu with `backdrop-filter: blur()` and slide-down animation
- Designing touch-friendly mobile UI — full-width nav buttons with text labels instead of small icon-only targets
- Using `object-fit: cover` with `aspect-ratio` for consistent image cropping across different photo dimensions
- Building scroll-reveal animations with CSS transitions triggered by JavaScript

### JavaScript & DOM Manipulation

- Building a shopping cart from scratch using `localStorage` for persistence across page visits and browser sessions
- Implementing a hero slideshow with CSS `transform: translateX()`, touch swipe detection, auto-rotation with user-pause awareness, and dot/variety-bar navigation
- Creating a real-time search overlay that filters results dynamically, handles keyboard shortcuts (Escape to close), and resolves relative paths from subdirectories
- Writing a product sorting system that reorders DOM elements by price using `data-*` attributes
- Building a stock availability system edited through a browser CMS (`/admin/`, Sveltia CMS + Preview Workflow): per-product availability files are validated and aggregated at deploy time, badges and add-to-cart state sync across pages, and SEO structured data is regenerated to match — no code editing required to toggle stock
- Escaping HTML entities in user-facing cart output to prevent XSS injection from manipulated localStorage data

### Deployment & DevOps

- Deploying a static site on Cloudflare Pages with auto-deploy from a GitHub `main` branch
- Configuring a custom domain (`shrimpenthusiast.com`) with Cloudflare DNS
- Setting up security headers via Cloudflare's `_headers` file (MIME sniffing prevention, clickjacking protection, referrer policy, permissions policy)
- Creating an XML sitemap with priority weighting for search engine crawling
- Integrating Google Analytics 4 for visitor tracking

### AI-Assisted Development Workflow

- Using **Claude Code CLI** on Windows to scaffold pages, debug CSS layout issues, and implement features iteratively
- Installing and using **custom skills** (e.g. the `/handoff` skill) to create structured context documents for passing work between agent sessions
- Writing **handoff documents** that summarize completed work, pending tasks, architecture decisions, and file-level changes — enabling seamless continuity across multiple sessions
- Learning to describe problems clearly and review AI-generated code critically, treating AI as a pair-programming tool rather than a black box

## Project Structure

```
Website/
├── index.html                # Homepage with hero slideshow
├── shop.html                 # Product grid with sorting and stock badges
├── about.html                # Business story
├── shipping.html             # Shipping & DOA policy
├── faq.html                  # FAQ (15 questions, 5 categories)
├── privacy.html              # Privacy policy
├── terms.html                # Terms of service
├── sitemap.xml               # XML sitemap for search engines
├── _headers                  # Cloudflare Pages security headers
├── css/
│   └── style.css             # Shared stylesheet (~780 lines)
├── js/
│   ├── shared.js             # Analytics, nav, search, cart, stock rendering
│   ├── main.js               # Homepage slideshow logic
│   ├── shop.js               # Shop sorting controls
│   └── (stock data lives in data/, fetched by shared.js)
├── data/
│   ├── stock.json            # Generated aggregate availability (do not hand-edit)
│   └── stock/<slug>.json     # Per-product availability — CMS source of truth
├── admin/                    # Sveltia CMS (/admin/) for editing stock in the browser
├── scripts/
│   └── sync-stock.mjs        # Validates stock data, aggregates it, syncs JSON-LD
├── varieties/
│   ├── red-cherry.html
│   ├── blue-cherry.html
│   ├── orange-sunkist.html
│   ├── yellow-goldenback.html
│   ├── bloody-mary.html
│   └── cull-shrimp.html
└── images/                   # Product photos (WebP format)
```

## Run Locally

No build step required for local development — just HTML, CSS, and JS (stock data is committed in `data/stock.json`). In production, Cloudflare Pages runs `node scripts/sync-stock.mjs` as its build command to regenerate stock data and SEO availability from the per-product files.

```bash
git clone https://github.com/jaredoka/shrimp-enthusiast.git
cd shrimp-enthusiast

# Serve with Python
python -m http.server 8000

# Or with Node.js
npx serve .
```

Then open `http://localhost:8000`.

## Development Workflow

The `main` branch is always production — Cloudflare Pages auto-deploys it to [shrimpenthusiast.com](https://shrimpenthusiast.com/).

### Rules

- **Commit directly to `main`** for day-to-day changes (stock toggles, price updates, small fixes) — simple and fast.
- For larger changes (new pages, redesigns, risky refactors), use a **feature branch + Pull Request** for a review checkpoint before merging.
- Cloudflare Pages creates a preview deployment for every PR automatically.

### Everyday updates (prices, quick fixes)

**Stock availability is edited in the browser at `/admin/`** — see `docs/STOCK-CMS.md` for the editor guide and one-time setup checklist (Cloudflare build command, sign-in Worker). Developers editing `data/stock/*.json` by hand must run `node scripts/sync-stock.mjs` and commit the generated `data/stock.json` + JSON-LD changes.

```bash
git checkout main && git pull origin main
# ... make changes, commit ...
git add <files>
git commit -m "fix(shop): mark Blue Cherry as out of stock"
git push origin main
```

The site updates automatically on Cloudflare Pages.

#### Cache versioning (important for JS/CSS changes)

Cloudflare Pages serves `.js` and `.css` with `Cache-Control: max-age=14400` and **ignores `Cache-Control` set in `_headers`**, so a returning visitor can run stale code for up to 4 hours.

Because of that, asset URLs carry a version string, e.g. `js/shared.js?v=20261024`.

**If you edit `css/style.css` or anything in `js/`, bump that date in every HTML page before pushing.** Stock data (`data/stock.json`) is exempt: `shared.js` fetches it with `cache: 'no-store'`, so CMS stock toggles take effect without any version bump. A simple find-and-replace of the `?v=` date across the repo is enough for CSS/JS.

### Larger changes (feature branch + PR)

| Prefix | Use for | Example |
|--------|---------|---------|
| `feature/` | New functionality | `feature/email-notifications` |
| `fix/` | Bug fixes | `fix/cart-quantity-not-updating` |
| `chore/` | Config, docs, cleanup | `chore/update-readme` |

```bash
git checkout main && git pull origin main
git checkout -b feature/<task-name>
# ... make changes, commit ...
git push -u origin feature/<task-name>
# Open PR on GitHub → review → merge → delete branch
```
