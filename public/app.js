(function () {
  const { categories, products } = window.NC;
  const $ = (s, r = document) => r.querySelector(s);
  const money = (n) => '$' + Number(n).toFixed(2);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const catBy = (slug) => categories.find((c) => c.slug === slug);
  const subName = (cat, sub) => (cat.subs.find((s) => s[0] === sub) || [])[1];

  /* ---------- cart (per-browser, localStorage) ---------- */
  const KEY = 'nc-bag';
  const readBag = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const writeBag = (b) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch {} updateCount(); };
  const bagCount = () => Object.values(readBag()).reduce((a, b) => a + b, 0);
  function add(id) { const b = readBag(); b[id] = (b[id] || 0) + 1; writeBag(b); }
  function updateCount() { const el = $('#bag-count'); if (el) el.textContent = bagCount(); }

  /* ---------- product artwork (placeholder illustrations) ---------- */
  const TINTS = {
    cosmetics: ['#F3D3D0', '#E9B9B8', '#F7E2DC'],
    perfumes: ['#EAD8E4', '#DCC3D6', '#F1E4EC'],
    jewelry: ['#F4E3CE', '#EBD2B2', '#F8EBDC'],
  };
  function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
  function art(p, label) {
    const t = TINTS[p.category];
    const bg = t[hash(p.id) % t.length];
    const a = '#8E4F5C', b = '#C08A6B', ink = '#3B2230';
    let shape = '';
    if (p.category === 'cosmetics') {
      shape = `<rect x="86" y="120" width="48" height="90" rx="6" fill="${ink}"/><rect x="92" y="78" width="36" height="46" rx="4" fill="${b}"/><path d="M96 78 L124 78 L118 40 Q110 30 102 40 Z" fill="${a}"/>`;
    } else if (p.category === 'perfumes') {
      shape = `<rect x="104" y="50" width="32" height="22" rx="4" fill="${ink}"/><rect x="112" y="40" width="16" height="14" rx="3" fill="${b}"/><rect x="72" y="72" width="96" height="140" rx="16" fill="${a}" opacity=".92"/><rect x="88" y="104" width="64" height="44" rx="4" fill="#fff" opacity=".7"/>`;
    } else {
      shape = `<circle cx="120" cy="140" r="52" fill="none" stroke="${b}" stroke-width="12"/><circle cx="120" cy="84" r="14" fill="${a}"/><circle cx="120" cy="84" r="6" fill="#fff" opacity=".7"/>`;
    }
    return `<svg viewBox="0 0 240 280" role="img" aria-label="${esc(label || p.name)}" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="280" fill="${bg}"/><ellipse cx="120" cy="236" rx="70" ry="9" fill="${ink}" opacity=".08"/>${shape}</svg>`;
  }

  /* ---------- shared header & footer ---------- */
  function header() {
    const menus = categories.map((c) => `
      <li class="has-menu">
        <a href="/category/${c.slug}">${c.name}</a>
        <div class="menu" role="group" aria-label="${c.name}">
          <ul>${c.subs.map((s) => `<li><a href="/category/${c.slug}/${s[0]}">${s[1]}</a></li>`).join('')}</ul>
          <div class="menu-feature"><p class="menu-tag">${c.tagline}</p><a class="btn btn-ghost" href="/category/${c.slug}">Shop all ${c.name.toLowerCase()}</a></div>
        </div>
      </li>`).join('');
    return `
    <a class="skip" href="#main">Skip to content</a>
    <div class="announce"><a href="/shop">New arrivals. Shop now</a></div>
    <header class="site-header">
      <div class="wrap bar">
        <button class="nav-toggle" aria-expanded="false" aria-controls="nav" aria-label="Menu"><span></span><span></span><span></span></button>
        <a class="brand" href="/" aria-label="NC INC. home"><span class="brand-name">NC INC.</span><span class="brand-tag">More than just shopping</span></a>
        <a class="bag" href="/cart">Bag <span id="bag-count">0</span></a>
      </div>
      <nav id="nav" class="nav" aria-label="Main">
        <ul class="wrap">${menus}<li><a href="/shop">Explore everything</a></li></ul>
      </nav>
    </header>`;
  }
  function footer() {
    return `
    <footer class="site-footer">
      <div class="wrap foot-grid">
        <div class="foot-brand"><p class="brand-name">NC INC.</p><p>Good things, thoughtfully gathered.</p><p class="muted">NC. More Than Just Shopping.</p></div>
        <div><h4>Discover</h4><ul>${categories.map((c) => `<li><a href="/category/${c.slug}">${c.name}</a></li>`).join('')}</ul></div>
        <div><h4>Here to help</h4><ul>
          <li><a href="/info/shopping-guide">Shopping guide</a></li>
          <li><a href="/info/delivery-returns">Delivery &amp; returns</a></li>
          <li><a href="/info/privacy">Privacy</a></li>
          <li><a href="/info/cookies">Cookie settings</a></li></ul></div>
      </div>
      <div class="wrap foot-base"><p>&copy; 2026 NC INC. All rights reserved.</p><p>A little of everything. Nothing ordinary.</p></div>
    </footer>`;
  }

  /* ---------- reusable pieces ---------- */
  function card(p) {
    return `<article class="card">
      <a class="card-img" href="/product/${p.id}" tabindex="-1" aria-hidden="true">${art(p)}</a>
      <h3><a href="/product/${p.id}">${esc(p.name)}</a></h3>
      <p class="price">${money(p.price)}</p>
      <button class="btn btn-solid add" data-id="${p.id}">Add to bag</button>
    </article>`;
  }
  const grid = (list) => `<div class="grid">${list.map(card).join('')}</div>`;

  /* ---------- pages ---------- */
  function home() {
    const pick = ['no-04-eau-de-parfum', 'sculpted-hoop-earrings', 'velvet-matte-lipstick', 'dew-drop-serum']
      .map((id) => products.find((p) => p.id === id));
    return `
    <section class="hero">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <p class="kicker">More than just shopping</p>
          <h1>Good things, all in one place.</h1>
          <p class="lede">Explore cosmetics, perfumes and jewelry.</p>
          <p>Find something for every day and everyone.</p>
          <a class="btn btn-solid" href="/shop">Shop the collection</a>
        </div>
        <div class="hero-art" role="img" aria-label="Perfume bottle, lipstick and jewelry on blush satin">
          <svg viewBox="0 0 520 560" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs><linearGradient id="sat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F8E6E3"/><stop offset=".5" stop-color="#EDC9C7"/><stop offset="1" stop-color="#F5DAD5"/></linearGradient>
            <linearGradient id="fold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
            <rect width="520" height="560" fill="url(#sat)"/>
            <path d="M-20 380 Q140 300 280 360 T560 330 L560 600 L-20 600Z" fill="url(#fold)"/>
            <path d="M-20 450 Q200 390 340 440 T560 420" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>
            <ellipse cx="260" cy="470" rx="200" ry="16" fill="#3B2230" opacity=".1"/>
            <rect x="214" y="120" width="92" height="70" rx="8" fill="#3B2230"/><rect x="238" y="96" width="44" height="30" rx="6" fill="#C08A6B"/>
            <rect x="168" y="180" width="184" height="270" rx="26" fill="#8E4F5C"/><rect x="198" y="246" width="124" height="86" rx="6" fill="#fff" opacity=".72"/>
            <rect x="92" y="330" width="52" height="120" rx="8" fill="#3B2230"/><rect x="98" y="270" width="40" height="64" rx="5" fill="#C08A6B"/><path d="M102 270 L134 270 L126 214 Q118 202 110 214Z" fill="#B3525F"/>
            <circle cx="410" cy="410" r="48" fill="none" stroke="#C08A6B" stroke-width="12"/><circle cx="410" cy="352" r="14" fill="#8E4F5C"/>
          </svg>
        </div>
      </div>
    </section>

    <section class="section"><div class="wrap">
      <div class="section-head"><div><p class="kicker">Discover the collection</p><h2>Find your favourites.</h2></div><a class="link" href="/shop">Explore the latest</a></div>
      ${grid(pick)}
    </div></section>

    <section class="section tint"><div class="wrap">
      <p class="kicker">Find your budget</p><h2>Shop by price.</h2>
      <div class="chips">
        <a href="/shop?max=25">Under $25</a><a href="/shop?min=25&max=50">$25 to $50</a>
        <a href="/shop?min=50&max=100">$50 to $100</a><a href="/shop?min=100">$100 and up</a>
      </div>
    </div></section>

    <section class="section"><div class="wrap">
      <div class="section-head"><div><p class="kicker">Follow your curiosity</p><h2>A world of good things.</h2></div><a class="link" href="/shop">Shop all categories</a></div>
      <div class="tiles">${categories.map((c) => {
        const p = products.find((x) => x.category === c.slug);
        return `<a class="tile" href="/category/${c.slug}"><div class="tile-img">${art(p, c.name)}</div><h3>${c.name}</h3><p>${c.tagline}</p></a>`;
      }).join('')}</div>
    </div></section>

    <section class="band"><div class="wrap band-grid">
      <div class="band-art">${art(products.find((p) => p.id === 'discovery-perfume-set'), 'Discovery Perfume Set')}</div>
      <div>
        <p class="kicker">Scents that linger</p>
        <h2>Find the one that feels like you.</h2>
        <p>From fresh citrus to deep oud, browse fragrances for every mood, plus gift sets ready to give.</p>
        <a class="btn btn-solid" href="/category/perfumes">Explore perfumes</a>
      </div>
    </div></section>

    <section class="section"><div class="wrap trio">
      <div><h3>Chosen with care</h3><p>Good design. Everyday delight.</p></div>
      <div><h3>Something for everyone</h3><p>Many categories, one destination.</p></div>
      <div><h3>Shop with confidence</h3><p>A simple, straightforward bag.</p></div>
    </div></section>`;
  }

  function shop() {
    const parts = location.pathname.split('/').filter(Boolean);
    const q = new URLSearchParams(location.search);
    let cat = null, sub = null;
    if (parts[0] === 'category') { cat = catBy(parts[1]); sub = parts[2] || null; }
    if (parts[0] === 'category' && !cat) return notFound();
    const min = parseFloat(q.get('min')) || 0, max = parseFloat(q.get('max')) || Infinity;
    let list = products.filter((p) => (!cat || p.category === cat.slug) && (!sub || p.sub === sub) && p.price >= min && p.price <= max);
    const title = sub ? subName(cat, sub) : cat ? cat.name : 'Everything';
    document.title = `${title} | NC INC.`;
    const crumbs = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/shop">Shop</a>${cat ? ` / <a href="/category/${cat.slug}">${cat.name}</a>` : ''}${sub ? ` / ${subName(cat, sub)}` : ''}</nav>`;
    const side = categories.map((c) => `<li><a ${cat && c.slug === cat.slug && !sub ? 'aria-current="page"' : ''} href="/category/${c.slug}">${c.name}</a>${cat && c.slug === cat.slug ? `<ul>${c.subs.map((s) => `<li><a ${sub === s[0] ? 'aria-current="page"' : ''} href="/category/${c.slug}/${s[0]}">${s[1]}</a></li>`).join('')}</ul>` : ''}</li>`).join('');
    const sort = q.get('sort');
    if (sort === 'low') list = list.slice().sort((a, b) => a.price - b.price);
    if (sort === 'high') list = list.slice().sort((a, b) => b.price - a.price);
    return `<div class="wrap page-head">${crumbs}<h1>${title}</h1>${cat && !sub ? `<p class="lede">${cat.tagline}</p>` : ''}</div>
    <div class="wrap shop-layout">
      <aside><h2 class="side-title">Categories</h2><ul class="side"><li><a ${!cat ? 'aria-current="page"' : ''} href="/shop">All products</a></li>${side}</ul>
        <h2 class="side-title">Price</h2><div class="chips stack">
          <a href="?max=25">Under $25</a><a href="?min=25&max=50">$25 to $50</a><a href="?min=50&max=100">$50 to $100</a><a href="?min=100">$100 and up</a><a href="${location.pathname}">Clear</a></div>
      </aside>
      <div>
        <div class="results-bar"><p>${list.length} ${list.length === 1 ? 'product' : 'products'}</p>
          <label>Sort <select id="sort"><option value="">Featured</option><option value="low" ${sort === 'low' ? 'selected' : ''}>Price, low to high</option><option value="high" ${sort === 'high' ? 'selected' : ''}>Price, high to low</option></select></label></div>
        ${list.length ? grid(list) : `<div class="empty"><h2>Nothing matches yet</h2><p>Try a different price range or <a href="${location.pathname}">clear the filters</a>.</p></div>`}
      </div>
    </div>`;
  }

  function product() {
    const id = location.pathname.split('/')[2];
    const p = products.find((x) => x.id === id);
    if (!p) return notFound();
    const cat = catBy(p.category);
    document.title = `${p.name} | NC INC.`;
    const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);
    return `<div class="wrap page-head"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/category/${cat.slug}">${cat.name}</a> / <a href="/category/${cat.slug}/${p.sub}">${subName(cat, p.sub)}</a></nav></div>
    <div class="wrap pdp">
      <div class="pdp-img">${art(p)}</div>
      <div class="pdp-info">
        <h1>${esc(p.name)}</h1>
        <p class="price big">${money(p.price)}</p>
        <p>${esc(p.description)}</p>
        <button class="btn btn-solid add" data-id="${p.id}">Add to bag</button>
        <p id="added" class="muted" role="status"></p>
      </div>
    </div>
    <section class="section"><div class="wrap"><h2>You may also like</h2>${grid(related)}</div></section>`;
  }

  function cart() {
    document.title = 'Your bag | NC INC.';
    const bag = readBag();
    const rows = Object.entries(bag).map(([id, qty]) => ({ p: products.find((x) => x.id === id), qty })).filter((r) => r.p);
    if (!rows.length) return `<div class="wrap page-head"><h1>Your bag</h1></div><div class="wrap"><div class="empty"><h2>Your bag is empty</h2><p>Add something you love to get started.</p><a class="btn btn-solid" href="/shop">Start shopping</a></div></div>`;
    const total = rows.reduce((a, r) => a + r.p.price * r.qty, 0);
    return `<div class="wrap page-head"><h1>Your bag</h1></div>
    <div class="wrap bag-layout">
      <ul class="lines">${rows.map((r) => `<li><div class="line-img">${art(r.p)}</div>
        <div><a href="/product/${r.p.id}">${esc(r.p.name)}</a><p class="muted">${money(r.p.price)}</p></div>
        <div class="qty"><button data-dec="${r.p.id}" aria-label="Decrease quantity of ${esc(r.p.name)}">&minus;</button><span>${r.qty}</span><button data-inc="${r.p.id}" aria-label="Increase quantity of ${esc(r.p.name)}">+</button></div>
        <p class="line-total">${money(r.p.price * r.qty)}</p><button class="remove" data-rm="${r.p.id}">Remove</button></li>`).join('')}</ul>
      <aside class="summary"><h2>Summary</h2><p class="sum-row"><span>Subtotal</span><strong>${money(total)}</strong></p>
        <button class="btn btn-solid" disabled>Checkout coming soon</button>
        <p class="muted">Online checkout isn't switched on yet. Your bag is saved on this device.</p></aside>
    </div>`;
  }

  const INFO = {
    'shopping-guide': ['Shopping guide', 'Our shopping guide is being prepared.'],
    'delivery-returns': ['Delivery & returns', 'Delivery and returns details are being prepared.'],
    privacy: ['Privacy', 'Our privacy information is being prepared.'],
    cookies: ['Cookie settings', 'Cookie settings are being prepared.'],
  };
  function info() {
    const slug = location.pathname.split('/')[2];
    const d = INFO[slug];
    if (!d) return notFound();
    document.title = `${d[0]} | NC INC.`;
    return `<div class="wrap page-head narrow"><h1>${d[0]}</h1><p class="lede">${d[1]}</p><p><a class="btn btn-ghost" href="/shop">Back to shopping</a></p></div>`;
  }
  function notFound() {
    document.title = 'Page not found | NC INC.';
    return `<div class="wrap page-head narrow"><h1>We couldn't find that page</h1><p class="lede">It may have moved. Try the shop instead.</p><p><a class="btn btn-solid" href="/shop">Go to the shop</a></p></div>`;
  }

  /* ---------- mount ---------- */
  const page = document.body.dataset.page;
  const views = { home, shop, product, cart, info, notfound: notFound };
  document.body.innerHTML = header() + `<main id="main">${(views[page] || notFound)()}</main>` + footer();
  updateCount();

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.classList.contains('add')) {
      add(t.dataset.id);
      const n = $('#added'); if (n) n.textContent = 'Added to your bag.';
      t.textContent = 'Added'; setTimeout(() => (t.textContent = 'Add to bag'), 1200);
    } else if (t.dataset.inc || t.dataset.dec || t.dataset.rm) {
      const b = readBag(), id = t.dataset.inc || t.dataset.dec || t.dataset.rm;
      if (t.dataset.inc) b[id] = (b[id] || 0) + 1;
      if (t.dataset.dec) b[id] = Math.max(0, (b[id] || 0) - 1);
      if (t.dataset.rm || b[id] === 0) delete b[id];
      writeBag(b); $('#main').innerHTML = cart();
    } else if (t.classList.contains('nav-toggle')) {
      const open = document.body.classList.toggle('nav-open');
      t.setAttribute('aria-expanded', open);
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'sort') {
      const q = new URLSearchParams(location.search);
      e.target.value ? q.set('sort', e.target.value) : q.delete('sort');
      location.search = q.toString();
    }
  });
})();
