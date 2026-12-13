/* ══════════════════════════════════════════════════
   Shrimp Enthusiast — Shared JS
   Analytics, nav toggle, search, cart, scroll reveal
   ══════════════════════════════════════════════════ */

// ── Google Analytics (GA4) ──
(function() {
  var GA_ID = 'G-CEREVQLZDG';
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', GA_ID);
})();

// ── Stock Data ──
// Source of truth: data/stock/<slug>.json per product (edited via /admin/ CMS).
// scripts/sync-stock.mjs aggregates them into data/stock.json at build time.
// Fetched fresh (no-store) so stock changes never hide behind the JS cache.
// Fail-closed: while loading or on error, nothing counts as available —
// better to block a sale briefly than sell shrimp that may not exist.
var STOCK_DATA = null;
var stockState = 'loading'; // 'loading' | 'loaded' | 'failed'
var stockReady = fetch(
  (window.location.pathname.indexOf('/varieties/') !== -1 ? '../' : '') + 'data/stock.json',
  { cache: 'no-store' }
).then(function(resp) {
  if (!resp.ok) throw new Error('stock.json HTTP ' + resp.status);
  return resp.json();
}).then(function(data) {
  STOCK_DATA = data;
  stockState = 'loaded';
  return data;
}).catch(function(err) {
  console.error('Stock data failed to load; purchasing disabled until it does.', err);
  STOCK_DATA = null;
  stockState = 'failed';
  return null;
});
window.__stockReady = stockReady;
window.__isProductAvailable = function(slug) {
  return stockState === 'loaded' && !!STOCK_DATA && STOCK_DATA[slug] === true;
};

// ── Scroll Reveal ──
(function() {
  var reveals = document.querySelectorAll('.reveal');
  if (!reveals.length) return;
  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  reveals.forEach(function(el) { observer.observe(el); });
})();

// ── Hamburger Nav Toggle ──
(function() {
  var t = document.getElementById('navToggle');
  var l = document.getElementById('navLinks');
  if (!t || !l) return;
  t.addEventListener('click', function() {
    var open = l.classList.toggle('open');
    t.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('click', function(e) {
    if (!t.contains(e.target) && !l.contains(e.target)) {
      l.classList.remove('open');
      t.setAttribute('aria-expanded', 'false');
    }
  });
})();

// ── Search Overlay ──
(function() {
  // Detect if we're in a subdirectory (e.g. varieties/)
  var path = window.location.pathname;
  var basePath = (path.indexOf('/varieties/') !== -1) ? '' : 'varieties/';
  var varieties = [
    { name: 'Red Cherry', slug: 'red-cherry', color: '#C83232' },
    { name: 'Blue Cherry', slug: 'blue-cherry', color: '#6BA8D8' },
    { name: 'Orange Sunkist', slug: 'orange-sunkist', color: '#E08A10' },
    { name: 'Yellow Goldenback', slug: 'yellow-goldenback', color: '#F0C030' },
    { name: 'Bloody Mary', slug: 'bloody-mary', color: '#7A1A1A' },
    { name: 'Cull Shrimp', slug: 'cull-shrimp', color: '#999' },
    { name: 'Ramshorn Snail', slug: 'ramshorn-snail', color: '#C84040' }
  ];
  var overlay = document.getElementById('searchOverlay');
  var input = document.getElementById('searchInput');
  var results = document.getElementById('searchResults');
  var btn = document.getElementById('searchBtn');
  if (!overlay || !input || !results || !btn) return;

  function isAvailable(v) {
    return window.__isProductAvailable(v.slug);
  }

  function render(items) {
    if (stockState === 'loading') {
      results.innerHTML = '<div class="search-no-results">Checking availability…</div>';
      return;
    }
    if (items.length === 0) {
      results.innerHTML = '<div class="search-no-results">No varieties found</div>';
      return;
    }
    results.innerHTML = items.map(function(v) {
      return '<a href="' + basePath + v.slug + '.html" class="search-result">' +
        '<span class="search-result-dot" style="background:' + v.color + '"></span>' +
        '<span class="search-result-name">' + v.name + '</span></a>';
    }).join('');
  }

  function refreshSearch() {
    var q = input.value.toLowerCase().trim();
    render(varieties.filter(function(v) {
      return isAvailable(v) && (!q || v.name.toLowerCase().indexOf(q) !== -1);
    }));
  }

  btn.addEventListener('click', function() {
    overlay.classList.add('open');
    input.value = '';
    refreshSearch();
    stockReady.then(function() {
      if (overlay.classList.contains('open')) refreshSearch();
    });
    setTimeout(function() { input.focus(); }, 50);
  });

  overlay.addEventListener('click', function(e) {
    if (e.target === overlay) overlay.classList.remove('open');
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') overlay.classList.remove('open');
  });

  input.addEventListener('input', refreshSearch);
})();

// ── Cart System ──
var Cart = (function() {
  var STORAGE_KEY = 'shrimpCart';
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function getCart() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch(e) { return []; }
  }
  function saveCart(cart) { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); }
  function addItem(name, slug, price, qty, color) {
    if (!window.__isProductAvailable(slug)) return false;
    var cart = getCart();
    var existing = null;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].slug === slug) { existing = cart[i]; break; }
    }
    if (existing) { existing.qty += qty; }
    else { cart.push({ name: name, slug: slug, price: price, qty: qty, color: color }); }
    saveCart(cart);
    updateBadge();
  }
  function removeItem(slug) {
    var cart = getCart().filter(function(item) { return item.slug !== slug; });
    saveCart(cart);
    updateBadge();
  }
  function updateBadge() {
    var badge = document.getElementById('cartBadge');
    if (!badge) return;
    var cart = getCart();
    var count = 0;
    cart.forEach(function(item) { count += item.qty; });
    badge.textContent = count > 0 ? count : '';
  }
  function getTotal() {
    var cart = getCart();
    var total = 0;
    cart.forEach(function(item) { total += item.price * item.qty; });
    return total;
  }
  function renderCart() {
    var cart = getCart();
    var itemsEl = document.getElementById('cartItems');
    var footerEl = document.getElementById('cartFooter');
    var totalEl = document.getElementById('cartTotalValue');
    var checkoutBtn = document.getElementById('cartCheckoutBtn');
    if (!itemsEl) return;

    if (cart.length === 0) {
      itemsEl.innerHTML = '<div class="cart-empty">Your cart is empty</div>';
      footerEl.style.display = 'none';
      return;
    }

    var unavailable = {};
    var hasUnavailable = false;
    cart.forEach(function(item) {
      if (!window.__isProductAvailable(item.slug)) {
        unavailable[item.slug] = true;
        hasUnavailable = true;
      }
    });

    var html = '';
    if (hasUnavailable) {
      html += '<div class="cart-unavailable-note">' +
        (stockState === 'loaded'
          ? 'One or more items are no longer available. Please remove them to check out.'
          : 'Checking availability… please wait a moment.') +
        '</div>';
    }
    cart.forEach(function(item) {
      var subtotal = (item.price * item.qty).toFixed(2);
      var itemUnavailable = !!unavailable[item.slug];
      var btnDisabled = itemUnavailable ? ' disabled' : '';
      html += '<div class="cart-item' + (itemUnavailable ? ' unavailable' : '') + '">' +
        '<span class="cart-item-dot" style="background:' + esc(item.color) + '"></span>' +
        '<div class="cart-item-info">' +
          '<div class="cart-item-name">' + esc(item.name) + '</div>' +
          '<div class="cart-item-detail">BND $' + item.price.toFixed(2) + ' each</div>' +
          (itemUnavailable ? '<div class="cart-item-unavailable-note">No longer available</div>' : '') +
        '</div>' +
        '<div class="cart-item-qty">' +
          '<button class="cart-item-qty-btn" data-slug="' + esc(item.slug) + '" data-delta="-1"' + btnDisabled + '>&#8722;</button>' +
          '<span>' + item.qty + '</span>' +
          '<button class="cart-item-qty-btn" data-slug="' + esc(item.slug) + '" data-delta="1"' + btnDisabled + '>&#43;</button>' +
        '</div>' +
        '<span class="cart-item-price">$' + subtotal + '</span>' +
        '<button class="cart-item-remove" data-slug="' + esc(item.slug) + '" aria-label="Remove">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '</button></div>';
    });
    itemsEl.innerHTML = html;
    footerEl.style.display = 'block';
    totalEl.textContent = 'BND $' + getTotal().toFixed(2);

    // WhatsApp checkout message
    var msg = 'Hi! I would like to order the following from Shrimp Enthusiast:\n\n';
    cart.forEach(function(item) {
      msg += '- ' + item.qty + ' x ' + item.name + ' (BND $' + (item.price * item.qty).toFixed(2) + ')\n';
    });
    msg += '\nTotal: BND $' + getTotal().toFixed(2);
    msg += '\n\nCould you confirm availability? Thank you!';
    msg += '\n\n(Ordered from shrimpenthusiast.com)';
    checkoutBtn.href = 'https://wa.me/6738740667?text=' + encodeURIComponent(msg);
    if (hasUnavailable) {
      checkoutBtn.removeAttribute('href');
      checkoutBtn.classList.add('is-disabled');
      checkoutBtn.setAttribute('aria-disabled', 'true');
    } else {
      checkoutBtn.classList.remove('is-disabled');
      checkoutBtn.removeAttribute('aria-disabled');
    }

    // Qty +/- buttons
    itemsEl.querySelectorAll('.cart-item-qty-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var slug = btn.dataset.slug;
        var delta = parseInt(btn.dataset.delta);
        var c = getCart();
        for (var i = 0; i < c.length; i++) {
          if (c[i].slug === slug) {
            c[i].qty += delta;
            if (c[i].qty <= 0) { c.splice(i, 1); }
            break;
          }
        }
        saveCart(c);
        updateBadge();
        renderCart();
      });
    });

    // Remove buttons
    itemsEl.querySelectorAll('.cart-item-remove').forEach(function(btn) {
      btn.addEventListener('click', function() {
        removeItem(btn.dataset.slug);
        renderCart();
      });
    });
  }
  return { getCart: getCart, addItem: addItem, removeItem: removeItem, updateBadge: updateBadge, renderCart: renderCart };
})();

// ── Cart Overlay Toggle ──
(function() {
  var overlay = document.getElementById('cartOverlay');
  var openBtn = document.getElementById('cartBtn');
  var closeBtn = document.getElementById('cartClose');
  if (!overlay || !openBtn || !closeBtn) return;
  openBtn.addEventListener('click', function() {
    Cart.renderCart();
    overlay.classList.add('open');
  });
  closeBtn.addEventListener('click', function() { overlay.classList.remove('open'); });
  overlay.addEventListener('click', function(e) {
    if (e.target === overlay) overlay.classList.remove('open');
  });
})();

Cart.updateBadge();

// ── GA4: checkout click (WhatsApp handoff) ──
document.addEventListener('click', function(e) {
  var btn = e.target.closest && e.target.closest('#cartCheckoutBtn');
  if (!btn || btn.classList.contains('is-disabled') || typeof window.gtag !== 'function') return;
  var cart = Cart.getCart();
  var total = cart.reduce(function(sum, item) { return sum + item.price * item.qty; }, 0);
  window.gtag('event', 'begin_checkout', {
    currency: 'BND',
    value: Number(total.toFixed(2)),
    items: cart.map(function(item) {
      return { item_id: item.slug, item_name: item.name, price: item.price, quantity: item.qty };
    })
  });
});

// ── Stock Status ──
// Availability comes from data/stock.json (see Stock Data above). Anything
// not explicitly in stock — unknown slug, out of stock, or data failed to
// load — renders as unavailable and cannot be purchased.
document.addEventListener('DOMContentLoaded', function() {
  stockReady.then(function() {
    function badgeFor(inStock) {
      var badge = document.createElement('span');
      badge.className = 'stock-badge ' + (inStock ? 'in-stock' : 'out-of-stock');
      badge.textContent = inStock ? 'Available' : (stockState === 'loaded' ? 'Out of Stock' : 'Unavailable');
      return badge;
    }

    // Shop page: inject badge into each product card
    document.querySelectorAll('.shop-card').forEach(function(card) {
      var href = card.getAttribute('href');
      if (!href) return;
      var slug = href.replace('varieties/', '').replace('.html', '');
      var inStock = window.__isProductAvailable(slug);
      var badge = badgeFor(inStock);
      var body = card.querySelector('.shop-card-body');
      if (body) body.insertBefore(badge, body.firstChild);
      if (!inStock) card.classList.add('out-of-stock');
    });

    // Variety page: inject badge into order card, disable add-to-cart if unavailable
    var orderCard = document.querySelector('.order-card');
    if (orderCard) {
      var slug = window.location.pathname.split('/').pop().replace('.html', '');
      var inStock = window.__isProductAvailable(slug);
      var badge = badgeFor(inStock);
      badge.style.marginBottom = '16px';
      orderCard.insertBefore(badge, orderCard.firstChild);
      if (!inStock) {
        orderCard.classList.add('out-of-stock');
        var addBtn = document.getElementById('addCartBtn');
        if (addBtn) {
          addBtn.disabled = true;
          addBtn.textContent = 'Out of Stock';
        }
        var qtyMinus = document.getElementById('qtyMinus');
        var qtyPlus = document.getElementById('qtyPlus');
        if (qtyMinus) qtyMinus.disabled = true;
        if (qtyPlus) qtyPlus.disabled = true;
      }
    }

    // Re-render the cart now that availability is known (stale items, checkout state)
    Cart.renderCart();
  });
});
