(function () {
  const { categories, products } = window.NC;
  const $ = (s, r = document) => r.querySelector(s);
  const money = (n) => (Number(n) > 0 ? '$' + Number(n).toFixed(2) : 'Price on request');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const catBy = (slug) => categories.find((c) => c.slug === slug);
  const subName = (cat, sub) => (cat.subs.find((s) => s[0] === sub) || [])[1];
  const ARROW = '<svg class="arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12L12 4M5 4h7v7"/></svg>';
  const CHEV = '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg>';

  /* ---------- homepage "Discover the collection" rotators ---------- */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const ROTATOR_SETS = [
    { cat: 'jewelry', anchor: 'gold-necklace-earring-bracelet-and-ring-set' },
    { cat: 'perfumes', anchor: 'dior-sauvage-eau-de-parfum' },
    { cat: 'cosmetics', anchor: 'vintage-body-lotion' },
  ].map(({ cat, anchor }) => {
    const all = products.filter((p) => p.category === cat && p.image);
    const first = all.find((p) => p.id === anchor);
    const rest = shuffle(all.filter((p) => p.id !== anchor));
    return first ? [first, ...rest] : rest;
  });

  /* ---------- bag (per browser, localStorage) ---------- */
  const KEY = 'nc-bag';
  const readBag = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const writeBag = (b) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch {} updateCount(); };
  const bagCount = () => Object.values(readBag()).reduce((a, b) => a + b, 0);
  function add(id) { const b = readBag(); b[id] = (b[id] || 0) + 1; writeBag(b); }
  function updateCount() {
    const n = bagCount();
    const el = $('#bag-count'); if (el) { el.textContent = n; el.hidden = !n; }
    const co = $('#checkout-link'); if (co) co.hidden = !n;
  }

  /* ---------- product images ---------- */
  const TINTS = { cosmetics: ['#F0E2E4', '#E8D3D8'], perfumes: ['#EDE3E8', '#E2D2DB'], jewelry: ['#F1E8DC', '#E8DAC6'], gifts: ['#F2E4E2', '#EAD6D2'] };
  function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
  function placeholder(p) {
    const t = TINTS[p.category], bg = t[hash(p.id) % t.length];
    const a = '#A8323A', b = '#C9A36A', ink = '#1F1D1D';
    let shape;
    if (p.category === 'cosmetics') shape = `<rect x="86" y="120" width="48" height="90" rx="3" fill="${ink}"/><rect x="92" y="78" width="36" height="46" rx="3" fill="${b}"/><path d="M96 78 L124 78 L118 40 Q110 30 102 40 Z" fill="${a}"/>`;
    else if (p.category === 'perfumes') shape = `<rect x="104" y="50" width="32" height="22" rx="2" fill="${ink}"/><rect x="72" y="72" width="96" height="140" rx="4" fill="${b}" opacity=".85"/><rect x="88" y="104" width="64" height="44" fill="#fff" opacity=".8"/>`;
    else if (p.category === 'gifts') shape = `<rect x="64" y="112" width="112" height="100" rx="4" fill="${a}"/><rect x="56" y="92" width="128" height="28" rx="4" fill="${b}"/><rect x="110" y="92" width="20" height="120" fill="#fff" opacity=".85"/><path d="M120 92 C96 60 70 70 90 88 Z M120 92 C144 60 170 70 150 88 Z" fill="${b}"/>`;
    else shape = `<circle cx="120" cy="140" r="52" fill="none" stroke="${b}" stroke-width="12"/><circle cx="120" cy="84" r="14" fill="${a}"/>`;
    return `<svg viewBox="0 0 240 240" role="img" aria-label="${esc(p.name)}" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="240" fill="${bg}"/><ellipse cx="120" cy="222" rx="70" ry="7" fill="${ink}" opacity=".08"/>${shape}</svg>`;
  }
  const media = (p) => (p.image ? `<img src="${p.image}" alt="${esc(p.name)}" loading="lazy">` : placeholder(p));

  /* ---------- header & footer ---------- */
  const FLAGS = ["ae", "ca", "dk", "gb", "in", "kr", "no", "pt", "tr", "at", "cl", "eg", "gr", "it", "ma", "pe", "ru", "us", "bd", "co", "et", "id", "jo", "my", "pk", "se", "za", "br", "de", "fr", "il", "ke", "nl", "pr", "th", "ar", "ch", "do", "gh", "iq", "lb", "nz", "qa", "ua", "au", "cn", "es", "ht", "jm", "mx", "ph", "sa", "vn", "be", "cu", "fi", "ie", "jp", "ng", "pl", "sg"];
  function header() {
    const items = categories.map((c) => `
      <li class="has-menu">
        <a href="/category/${c.slug}">${c.name}${CHEV}</a>
        <div class="menu" role="group" aria-label="${c.name}">
          <ul>${c.subs.map((s) => `<li><a href="/category/${c.slug}/${s[0]}">${s[1]}</a></li>`).join('')}</ul>
          <div class="menu-feature"><p class="menu-tag">${c.tagline}</p><a class="btn btn-solid" href="/category/${c.slug}">Shop all ${c.name.toLowerCase()}</a></div>
        </div>
      </li>`).join('');
    const bmenu = (window.NC.brands || []).filter((b) => b.count > 1);
    const facets = `
      <li class="has-menu"><a href="/brand">Brands${CHEV}</a>
        <div class="menu menu-wide" role="group" aria-label="Brands"><ul class="cols">${bmenu.map((b) => `<li><a href="/brand/${b.slug}">${esc(b.name)}</a></li>`).join('')}</ul>
        <div class="menu-feature"><p class="menu-tag">Every maker, one page each</p><a class="btn btn-solid" href="/brand">All brands</a></div></div></li>
      <li class="has-menu"><a href="/type">Shop by type${CHEV}</a>
        <div class="menu" role="group" aria-label="Product types"><ul>${(window.NC.types || []).map((t) => `<li><a href="/type/${t.slug}">${esc(t.name)}</a></li>`).join('')}</ul>
        <div class="menu-feature"><p class="menu-tag">Creams, sunscreen, serums and more</p><a class="btn btn-solid" href="/type">All product types</a></div></div></li>`;
    return `
    <a class="skip" href="#main">Skip to content</a>
    <div class="announce">
      <div class="flag-track" aria-hidden="true">${[0, 1].map(() => `<div class="flag-set">${FLAGS.map((f) => `<img src="/images/flags/${f}.png" alt="" width="40" height="30" loading="lazy">`).join('')}</div>`).join('')}</div>
    </div>
    <header class="site-header">
      <div class="wrap bar">
        <button class="nav-toggle" aria-expanded="false" aria-controls="nav" aria-label="Menu"><span></span><span></span><span></span></button>
        <a class="brand-mark" href="/" aria-label="NC INC. home"><img src="/images/logo-nc.png" alt="NC INC. logo" width="760" height="657"></a>
        <a class="brand" href="/" aria-label="NC COSMETICS home"><img src="/images/logo-nc-cosmetics.png" alt="NC COSMETICS" width="1200" height="118"></a>
        <div class="tools">
          
          <a class="checkout-link" id="checkout-link" href="/cart?order=1" hidden>Checkout</a>
          <a href="/cart" aria-label="Bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg><span class="bag-count" id="bag-count" hidden>0</span></a>
          <button class="search-toggle" aria-label="Search" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg></button>
        </div>
      </div>
      <div class="hline"></div>
      <div class="search-row"><div class="wrap"><form action="/shop" role="search"><input type="search" name="q" placeholder="Search cosmetics, perfumes, jewelry and gifts" aria-label="Search products"><button class="btn btn-solid" type="submit">Search</button></form></div></div>
      <nav id="nav" class="nav" aria-label="Main">
        <ul class="wrap">${items}${facets}<li class="all"><a href="/shop">Explore everything ${ARROW}</a></li></ul>
      </nav>
    </header>`;
  }
  function footer() {
    return `
    <footer class="site-footer">
      <div class="wrap foot-grid">
        <div class="foot-brand"><img src="/images/logo-nc-inc.png" alt="NC INC. logo" loading="lazy"><p>Quality has no compromise.</p></div>
        <div><h4>Shop</h4><ul class="pairs">${categories.map((c) => `<li><a href="/category/${c.slug}">${c.name}</a></li>`).join('')}<li><a href="/brand">Shop by brand</a></li><li><a href="/type">Shop by type</a></li><li><a href="/shop">All products</a></li></ul></div>
        <div><h4>Help</h4><ul class="pairs">
          <li><a href="/info/shopping-guide">Shopping guide</a></li>
          <li><a href="/info/delivery-returns">Delivery &amp; returns</a></li>
          <li><a href="/info/privacy">Privacy</a></li>
          <li><a href="/info/cookies">Cookie settings</a></li></ul></div>
        <div><h4>Our other store</h4><ul class="pairs"><li><a href="https://ncdime.com/" rel="noopener">NC ELECTRONICS: used iPhone, Samsung, MacBook &amp; iPad</a></li></ul></div>
      </div>
      <div class="foot-base"><div class="wrap"><p>&copy; 2026 NC COSMETICS. All rights reserved.</p><p>Secure checkout</p></div></div>
    </footer>`;
  }

  /* ---------- shared pieces ---------- */
  function detail(p) {
    const i = p.info; if (!i) return '';
    const list = (arr) => `<ul class="tick">${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    return `<div class="info-blocks">
      <section><h3>What it does</h3><p>${esc(i.purpose)}</p>${list(i.benefits)}</section>
      <section><h3>How to use</h3><p>${esc(i.use)}</p></section>
      <section><h3>Ingredients</h3><p>${esc(i.ingredients)}</p></section>
      <section><h3>Care and caution</h3><p>${esc(i.caution)}</p></section>
    </div>`;
  }
  function gallery(p) {
    const imgs = p.images && p.images.length ? p.images : (p.image ? [p.image] : []);
    if (!imgs.length) return `<div class="g-main">${media(p)}</div>`;
    return `<div class="g-main"><img src="${imgs[0]}" alt="${esc(p.name)}" data-gmain></div>${imgs.length > 1 ? `<div class="g-thumbs">${imgs.map((s, k) => `<button type="button" class="g-thumb${k ? '' : ' on'}" data-gsrc="${s}" aria-label="Show picture ${k + 1} of ${imgs.length}"><img src="${s}" alt=""></button>`).join('')}</div>` : ''}`;
  }
  let qvReturn = null;
  function closeQuick() {
    const el = document.querySelector('.qv'); if (!el) return;
    el.remove(); document.body.classList.remove('qv-open');
    if (qvReturn && document.contains(qvReturn)) qvReturn.focus(); qvReturn = null;
  }
  function openQuick(p, trigger) {
    closeQuick(); qvReturn = trigger || null;
    const el = document.createElement('div'); el.className = 'qv';
    const price = p.price > 0 ? `<p class="price big">${money(p.price)}</p>` : '';
    el.innerHTML = `<div class="qv-backdrop" data-qvclose></div>
      <div class="qv-box" role="dialog" aria-modal="true" aria-label="${esc(p.name)}">
        <button type="button" class="qv-close" data-qvclose aria-label="Close">&times;</button>
        <div class="qv-gallery">${gallery(p)}</div>
        <div class="qv-info">
          <p class="meta"><span class="cat">${esc(catBy(p.category).name)}</span> <span class="size-chip">${esc(p.info.size)}</span></p>
          <h2>${esc(p.name)}</h2>
          ${price}
          ${detail(p)}
          <div class="qv-actions">${p.price > 0 ? `<button class="btn btn-solid add" data-id="${p.id}">Add to bag</button><button class="btn btn-ghost buy-now" data-id="${p.id}">Checkout now</button>` : `<a class="btn btn-solid btn-lux" href="/info/shopping-guide"><span class="lux-label">Enquire now ${ARROW}</span></a>`}<a class="qv-full" href="/product/${p.id}">View full page</a></div>
        </div>
      </div>`;
    document.body.appendChild(el); document.body.classList.add('qv-open');
    el.querySelector('.qv-close').focus();
  }
  function cardInner(p) {
    const c = catBy(p.category);
    return `<a class="card-img" href="/product/${p.id}" tabindex="-1" aria-hidden="true">${p.best ? '<span class="badge-best">&#9733; Best seller</span>' : ''}${media(p)}${p.image && p.images && p.images.length > 1 && !p.noHoverAlt ? `<img class="alt" src="${p.images[1]}" alt="" loading="lazy">` : ''}<span class="go">${ARROW}</span></a>
      <p class="meta"><span class="cat">${c.name}</span></p>
      <h3><a href="/product/${p.id}">${esc(p.name)}</a></h3>
      ${p.info ? `<p class="blurb">${esc(p.info.purpose)}</p><p class="size">${esc(p.info.size)}</p>` : ''}
      <a class="btn btn-solid btn-block btn-lux" href="/product/${p.id}" aria-label="${p.price > 0 ? `Buy now, ${esc(p.name)}, ${money(p.price)}` : `Enquire about ${esc(p.name)}, price on request`}"><span class="lux-label">${p.price > 0 ? 'Buy now' : 'Enquire now'} ${ARROW}</span>${p.price > 0 ? `<span class="lux-rule" aria-hidden="true"></span>${p.was ? `<s class="lux-was">${money(p.was)}</s>` : (p.category === 'perfumes' ? '<span class="lux-special">Clearance price</span>' : '')}<span class="lux-price">${money(p.price)}</span>` : ''}</a>`;
  }
  function card(p) { return `<article class="card">${cardInner(p)}</article>`; }
  const grid = (list) => `<div class="grid">${list.map(card).join('')}</div>`;

  /* ---------- pages ---------- */
  function home() {
    return `
    <section class="hero">
      <div class="hero-img">
        <img src="/images/hero-luxe.jpg" alt="Cosmetics, perfumes, jewelry and gifts from NC Cosmetics" width="1400" height="1400">
        <a class="hero-quad" style="left:0;top:0" href="/category/cosmetics" aria-label="Shop cosmetics"></a>
        <a class="hero-quad" style="left:50%;top:0" href="/category/perfumes" aria-label="Shop perfumes"></a>
        <a class="hero-quad" style="left:0;top:50%" href="/category/jewelry" aria-label="Shop jewelry"></a>
        <a class="hero-quad" style="left:50%;top:50%" href="/category/gifts" aria-label="Shop gifts"></a>
      </div>
      <div class="hero-copy">
        <p class="kicker">More than just shopping</p>
        <h1>Good things,<br>all in one place.</h1>
        <p>Explore cosmetics, perfumes, jewelry and gifts.</p>
        <p>Find something for every day and everyone.</p>
        <a class="btn btn-solid" href="/shop">Shop the collection</a>
      </div>
    </section>

    <section class="section"><div class="wrap">
      <div class="section-head"><p class="kicker">Discover the collection</p><h2>Find your favourites.</h2><a class="link" href="/shop">Explore the latest ${ARROW}</a></div>
      <div class="feat-grid">${ROTATOR_SETS.map((list, i) => `<article class="card rotator" data-rot="${i}">${list[0] ? cardInner(list[0]) : ''}</article>`).join('')}</div>
    </div></section>

    <section class="section tint"><div class="wrap center">
      <p class="kicker">Find your budget</p><h2>Shop by price.</h2>
      <div class="chips">
        <a href="/shop?max=25">Under $25</a><a href="/shop?min=25&max=50">$25 to $50</a>
        <a href="/shop?min=50&max=100">$50 to $100</a><a href="/shop?min=100">$100 and up</a>
      </div>
    </div></section>

    <section class="section"><div class="wrap">
      <div class="section-head"><p class="kicker">Follow your curiosity</p><h2>A world of good things.</h2><a class="link" href="/shop">Shop all categories ${ARROW}</a></div>
      <div class="tiles">${categories.map((c, i) => `
        <a class="tile" href="/category/${c.slug}">
          <div class="tile-img"><img src="${c.image}" alt="${c.name}" loading="lazy"><span class="tile-num">0${i + 1}</span><span class="go">${ARROW}</span></div>
          <h3>${c.name}</h3><p>${c.tagline}</p>
        </a>`).join('')}</div>
    </div></section>
`;
  }

  /* ---------- brand and product-type pages ---------- */
  const brandBy = (slug) => (window.NC.brands || []).find((b) => b.slug === slug);
  const typeBy = (slug) => (window.NC.types || []).find((t) => t.slug === slug);
  function facet(kind, slug) {
    const isBrand = kind === 'brand';
    const all = (isBrand ? window.NC.brands : window.NC.types) || [];
    const noun = isBrand ? 'brand' : 'type';
    const crumbBase = `<a href="/">Home</a> / <a href="/shop">Shop</a> / <a href="/${kind}">${isBrand ? 'Brands' : 'Shop by type'}</a>`;
    if (!slug) {
      document.title = (isBrand ? 'Shop by brand' : 'Shop by product type') + ' | NC COSMETICS';
      const body = isBrand
        ? [...new Set(all.map((b) => b.name[0].toUpperCase().replace(/[^A-Z]/, '#')))].sort().map((L) => `<h2 class="facet-letter">${L}</h2><div class="chips stack">${all.filter((b) => b.name[0].toUpperCase().replace(/[^A-Z]/, '#') === L).map((b) => `<a href="/brand/${b.slug}">${esc(b.name)} <span class="muted">(${b.count})</span></a>`).join('')}</div>`).join('')
        : `<div class="chips stack">${all.map((t) => `<a href="/type/${t.slug}">${esc(t.name)} <span class="muted">(${t.count})</span></a>`).join('')}</div>`;
      return `<div class="wrap page-head shop-head"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/shop">Shop</a> / ${isBrand ? 'Brands' : 'Shop by type'}</nav><h1>${isBrand ? 'Shop by brand' : 'Shop by product type'}</h1><p class="lede">${isBrand ? 'Every maker we carry, each with its own page.' : 'Creams, sunscreen, serums and more, each on its own page.'}</p></div><div class="wrap facet-index" style="padding-bottom:72px">${body}</div>`;
    }
    const f = all.find((x) => x.slug === slug); if (!f) return notFound();
    const list = products.filter((p) => p[isBrand ? 'brand' : 'type'] === slug);
    document.title = (isBrand ? f.name : f.name) + ' | NC COSMETICS';
    const other = isBrand
      ? [...new Set(list.map((p) => p.type).filter(Boolean))].map(typeBy).filter(Boolean).map((t) => `<a href="/type/${t.slug}">${esc(t.name)}</a>`)
      : [...new Set(list.map((p) => p.brand).filter(Boolean))].map(brandBy).filter(Boolean).map((b) => `<a href="/brand/${b.slug}">${esc(b.name)}</a>`);
    return `<div class="wrap page-head shop-head"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/shop">Shop</a> / <a href="/${kind}">${isBrand ? 'Brands' : 'Shop by type'}</a> / ${esc(f.name)}</nav><h1>${esc(f.name)}</h1><p class="lede">${list.length} ${list.length === 1 ? 'product' : 'products'}${isBrand ? '' : ' in this type'}</p>${other.length > 1 ? `<div class="chips stack" style="margin-top:14px"><span class="muted" style="align-self:center">${isBrand ? 'Browse by type:' : 'Browse by brand:'}</span>${other.join('')}</div>` : ''}</div>
    <div class="wrap shop-layout"><div>${grid(list)}</div></div>`;
  }

  function shop() {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts[0] === 'brand' || parts[0] === 'type') return facet(parts[0], parts[1] || null);
    const q = new URLSearchParams(location.search);
    let cat = null, sub = null;
    if (parts[0] === 'category') { cat = catBy(parts[1]); sub = parts[2] || null; if (!cat) return notFound(); }
    const min = parseFloat(q.get('min')) || 0, max = parseFloat(q.get('max')) || Infinity;
    const term = (q.get('q') || '').trim().toLowerCase();
    let list = products.filter((p) => (!cat || p.category === cat.slug) && (!sub || p.sub === sub) && (p.price > 0 ? (p.price >= min && p.price <= max) : (min === 0 && max === Infinity)) &&
      (!term || (p.name + ' ' + p.description).toLowerCase().includes(term)));
    const title = term ? `Results for "${esc(q.get('q'))}"` : sub ? subName(cat, sub) : cat ? cat.name : 'Everything';
    document.title = `${term ? 'Search' : title} | NC COSMETICS`;
    const sort = q.get('sort');
    if (sort === 'low') list = list.slice().sort((a, b) => a.price - b.price);
    if (sort === 'high') list = list.slice().sort((a, b) => b.price - a.price);
    const crumbs = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/shop">Shop</a>${cat ? ` / <a href="/category/${cat.slug}">${cat.name}</a>` : ''}${sub ? ` / ${subName(cat, sub)}` : ''}</nav>`;
    return `<div class="wrap page-head shop-head">${crumbs}<h1>${title}</h1>${cat && !sub ? `<p class="lede">${cat.tagline}</p>` : ''}</div>
    <div class="wrap shop-layout">
      <div>
        ${list.length ? grid(list) : `<div class="empty"><h2>Nothing matches yet</h2><p>Try a different search or price range, or <a href="${location.pathname}">clear the filters</a>.</p></div>`}
      </div>
    </div>`;
  }

  function product() {
    const id = location.pathname.split('/')[2];
    const p = products.find((x) => x.id === id);
    if (!p) return notFound();
    const cat = catBy(p.category);
    document.title = `${p.name} | NC COSMETICS`;
    const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3);
    return `<div class="wrap page-head"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/category/${cat.slug}">${cat.name}</a> / <a href="/category/${cat.slug}/${p.sub}">${subName(cat, p.sub)}</a>${p.brand ? ` / <a href="/brand/${p.brand}">${esc((brandBy(p.brand) || {}).name || '')}</a>` : ''}</nav></div>
    <div class="wrap pdp">
      <div class="pdp-img">${p.best ? '<span class="badge-best">&#9733; Best seller</span>' : ''}${(p.info || (p.images && p.images.length > 1)) ? gallery(p) : media(p)}</div>
      <div class="pdp-info">
        <h1>${esc(p.name)}</h1>
        <p class="price big">${p.was ? `<s class="was">${money(p.was)}</s> ` : ''}${money(p.price)}${p.was ? ` <span class="save">${p.category === 'perfumes' ? (p.wasMarket ? 'Marketplace price: ' : 'Coupon applied: ') + Math.round((1 - p.price / p.was) * 100) + '% off · ' : ''}Save ${money(p.was - p.price)}</span>` : ''}${!p.was && p.category === 'perfumes' ? ' <span class="save">Clearance price</span>' : ''}</p>
        ${p.brand || p.type ? `<p class="facet-links muted">${p.brand ? `By <a href="/brand/${p.brand}">${esc((brandBy(p.brand) || {}).name || '')}</a>` : ''}${p.brand && p.type ? ' · ' : ''}${p.type ? `<a href="/type/${p.type}">${esc((typeBy(p.type) || {}).name || '')}</a>` : ''}</p>` : ''}
        <p>${esc(p.description)}</p>
        ${p.info ? `<p class="size-chip">${esc(p.info.size)}</p>` : ''}
        ${p.price > 0 ? `<div class="pdp-actions"><button class="btn btn-solid add" data-id="${p.id}">Add to bag</button><button class="btn btn-ghost buy-now" data-id="${p.id}">Checkout now</button></div>` : `<a class="btn btn-solid" href="/info/shopping-guide">Ask about this item</a>`}
        <p id="added" class="muted" role="status"></p>
        ${detail(p)}
      </div>
    </div>
    <section class="section"><div class="wrap"><div class="section-head"><h2>You may also like</h2></div>${grid(related)}</div></section>`;
  }

  const PAY = () => (window.NC && window.NC.pay) || { whatsapp: '', methods: [] };
  function orderForm(rows, total) {
    const pm = PAY().methods;
    return `<div class="wrap page-head"><h1>Place your order</h1></div>
    <div class="wrap bag-layout"><form class="orderform" id="orderform" novalidate>
      <label>Full name<input name="name" required autocomplete="name"></label>
      <label>Phone / WhatsApp number<input name="phone" required inputmode="tel" autocomplete="tel" placeholder="+252 … or +251 …"></label>
      <label>Country<select name="country"><option>Somaliland</option><option>Ethiopia</option><option>Other</option></select></label>
      <label>City and delivery address<textarea name="addr" rows="3" required></textarea></label>
      <fieldset><legend>How will you pay?</legend>${pm.map((m, i) => `<label class="radio"><input type="radio" name="pay" value="${m.id}" ${i ? '' : 'checked'}> ${esc(m.label)} <span class="muted">· ${esc(m.where)}</span></label>`).join('')}</fieldset>
      <label>Notes (optional)<textarea name="note" rows="2"></textarea></label>
      <p class="orderr" id="orderr" role="alert"></p>
      <button class="btn btn-solid" type="submit">Submit order</button>
    </form>
    <aside class="summary"><h2>Your order</h2>${rows.map((r) => `<p class="sum-row"><span>${r.qty} × ${esc(r.p.name)}</span><strong>${money(r.p.price * r.qty)}</strong></p>`).join('')}
      <p class="sum-row"><span>Subtotal</span><strong>${money(total)}</strong></p>
      <p class="muted" style="margin-top:12px">Delivery cost is confirmed with you on WhatsApp before you pay.</p></aside></div>`;
  }
  function orderDone(o) {
    const m = PAY().methods.find((x) => x.id === o.pay) || {};
    const wa = PAY().whatsapp;
    const link = wa ? 'https://wa.me/' + wa.replace(/\D/g, '') + '?text=' + encodeURIComponent(o.text) : '';
    return `<div class="wrap page-head"><h1>Order received</h1></div><div class="wrap" style="padding-bottom:88px;max-width:640px">
      <p>Thank you, ${esc(o.name)}. Your order <strong>${esc(o.ref)}</strong> total is <strong>${money(o.total)}</strong>.</p>
      <h2 style="margin-top:24px">To pay: ${esc(m.label || '')}</h2>
      ${m.merchant ? `<p>Pay <strong>${money(o.total)}</strong> to merchant number <strong>${esc(m.merchant)}</strong> (${esc(m.merchantName || '')}). Use <strong>${esc(o.ref)}</strong> as the reference.</p>` : ''}${m.number ? `<p>${m.merchant ? 'Or send to the personal number' : 'Send <strong>' + money(o.total) + '</strong> to'} <strong>${esc(m.number)}</strong>${m.holder ? ' (' + esc(m.holder) + ')' : ''}. Use <strong>${esc(o.ref)}</strong> as the reference.</p>` : `<p>We will send you the ${esc(m.label || 'payment')} number on WhatsApp. Please send your order below so we can reply.</p>`}
      <p>After you pay, send the screenshot or transaction ID on WhatsApp. We ship once the payment is confirmed.</p>
      ${link ? `<p class="muted">Opening WhatsApp in a few seconds so you can send your order to us. Tap <strong>Send</strong> in WhatsApp to finish.</p><p><a class="btn btn-solid" href="${link}" target="_blank" rel="noopener">Send order on WhatsApp</a></p>` : ''}
      <p><button class="btn" type="button" data-copyorder>Copy order details</button></p>
      <pre class="ordertext">${esc(o.text)}</pre></div>`;
  }
  let LASTORDER = null;
  function cart() {
    document.title = 'Your bag | NC COSMETICS';
    if (LASTORDER) { const o = LASTORDER; return orderDone(o); }
    const bag = readBag();
    const rows = Object.entries(bag).map(([id, qty]) => ({ p: products.find((x) => x.id === id), qty })).filter((r) => r.p);
    if (!rows.length) return `<div class="wrap page-head"><h1>Your bag</h1></div><div class="wrap" style="padding-bottom:88px"><div class="empty"><h2>Your bag is empty</h2><p>Add something you love to get started.</p><a class="btn btn-solid" href="/shop">Start shopping</a></div></div>`;
    const total = rows.reduce((a, r) => a + r.p.price * r.qty, 0);
    if (/[?&]order=1/.test(location.search)) return orderForm(rows, total);
    return `<div class="wrap page-head"><h1>Your bag</h1></div>
    <div class="wrap bag-layout">
      <ul class="lines">${rows.map((r) => `<li><div class="line-img">${media(r.p)}</div>
        <div><a href="/product/${r.p.id}">${esc(r.p.name)}</a><p class="muted">${money(r.p.price)}</p></div>
        <div class="qty"><button data-dec="${r.p.id}" aria-label="Decrease quantity of ${esc(r.p.name)}">&minus;</button><span>${r.qty}</span><button data-inc="${r.p.id}" aria-label="Increase quantity of ${esc(r.p.name)}">+</button></div>
        <p class="line-total">${money(r.p.price * r.qty)}</p><button class="remove" data-rm="${r.p.id}">Remove</button></li>`).join('')}</ul>
      <aside class="summary"><h2>Summary</h2><p class="sum-row"><span>Subtotal</span><strong>${money(total)}</strong></p>
        <a class="btn btn-solid" href="/cart?order=1" data-order>Place order</a>
        <p class="muted" style="margin-top:14px">Pay by mobile money (Zaad, eDahab, Telebirr) or bank transfer. We confirm your order on WhatsApp.</p></aside>
    </div>`;
  }

  const INFO = {
    'shopping-guide': ['Shopping guide', 'Our shopping guide is being prepared.'],
    'delivery-returns': ['Delivery & returns', 'Delivery and returns details are being prepared.'],
    privacy: ['Privacy', 'Our privacy information is being prepared.'],
    cookies: ['Cookie settings', 'Cookie settings are being prepared.'],
  };
  function info() {
    const d = INFO[location.pathname.split('/')[2]];
    if (!d) return notFound();
    document.title = `${d[0]} | NC COSMETICS`;
    return `<div class="wrap page-head narrow"><h1>${d[0]}</h1><p class="lede">${d[1]}</p><p><a class="btn btn-ghost" href="/shop">Back to shopping</a></p></div>`;
  }
  function notFound() {
    document.title = 'Page not found | NC COSMETICS';
    return `<div class="wrap page-head narrow"><h1>We couldn't find that page</h1><p class="lede">It may have moved. Try the shop instead.</p><p><a class="btn btn-solid" href="/shop">Go to the shop</a></p></div>`;
  }

  /* ---------- mount ---------- */
  const page = document.body.dataset.page;
  const views = { home, shop, product, cart, info, notfound: notFound };
  document.body.innerHTML = header() + `<main id="main">${(views[page] || notFound)()}</main>` + footer();
  updateCount();

  if (page === 'home' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.feat-grid .rotator').forEach((el) => {
      const list = ROTATOR_SETS[Number(el.dataset.rot)];
      if (!list || list.length < 2) return;
      let idx = 0;
      setInterval(() => {
        idx = (idx + 1) % list.length;
        el.classList.add('is-fading');
        setTimeout(() => {
          el.innerHTML = cardInner(list[idx]);
          el.classList.remove('is-fading');
          el.classList.add('is-entering', 'is-shining');
          requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('is-entering')));
          setTimeout(() => el.classList.remove('is-shining'), 1050);
        }, 420);
      }, 4200 + Number(el.dataset.rot) * 900);
    });
  }

  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'orderform') return;
    e.preventDefault();
    const f = new FormData(e.target), g = (k) => String(f.get(k) || '').trim();
    const err = $('#orderr');
    if (!g('name') || !g('phone') || !g('addr')) { err.textContent = 'Please fill in your name, phone number and address.'; return; }
    const bag = readBag();
    const rows = Object.entries(bag).map(([id, qty]) => ({ p: products.find((x) => x.id === id), qty })).filter((r) => r.p);
    if (!rows.length) return;
    const total = rows.reduce((a, r) => a + r.p.price * r.qty, 0);
    const m = PAY().methods.find((x) => x.id === g('pay')) || {};
    const ref = 'NC' + String(Date.now()).slice(-6);
    const text = ['NC COSMETICS order ' + ref, ...rows.map((r) => r.qty + ' x ' + r.p.name + ' - ' + money(r.p.price * r.qty)), 'Subtotal: ' + money(total),
      'Name: ' + g('name'), 'Phone: ' + g('phone'), 'Country: ' + g('country'), 'Address: ' + g('addr'), 'Payment: ' + (m.label || ''), g('note') ? 'Notes: ' + g('note') : ''].filter(Boolean).join('\n');
    const btn = e.target.querySelector('button[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    const done = (r, saved) => {
      const fref = r || ref;
      const t = saved ? text.replace(ref, fref) : text;
      LASTORDER = { name: g('name'), ref: fref, total, pay: g('pay'), text: t };
      writeBag({}); history.replaceState(null, '', '/cart'); $('#main').innerHTML = cart(); window.scrollTo(0, 0);
      const wa = PAY().whatsapp;
      if (wa) {
        const mine = LASTORDER;
        setTimeout(() => {
          if (LASTORDER === mine && location.pathname === '/cart') location.href = 'https://wa.me/' + wa.replace(/\D/g, '') + '?text=' + encodeURIComponent(mine.text);
        }, 3500);
      }
    };
    fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      name: g('name'), phone: g('phone'), country: g('country'), addr: g('addr'), pay: g('pay'), note: g('note'),
      items: rows.map((r) => ({ id: r.p.id, qty: r.qty })) }) })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => done(j.ref, true))
      .catch(() => done(null, false));
  });
  document.addEventListener('click', (e) => {
    const co = e.target.closest('[data-copyorder]');
    if (co && LASTORDER) { try { navigator.clipboard.writeText(LASTORDER.text); co.textContent = 'Copied'; } catch { co.textContent = 'Select the text below to copy'; } return; }
    const oa = e.target.closest('a[data-order]');
    if (oa) { e.preventDefault(); history.pushState(null, '', '/cart?order=1'); $('#main').innerHTML = cart(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-qvclose]')) { closeQuick(); return; }
    const gt = e.target.closest('.g-thumb');
    if (gt) {
      const root = gt.closest('.qv-gallery, .pdp-img'), m = root && root.querySelector('[data-gmain]');
      if (m) { m.src = gt.dataset.gsrc; root.querySelectorAll('.g-thumb').forEach((b) => b.classList.toggle('on', b === gt)); }
      return;
    }
    const pa = e.target.closest('.card a[href^="/product/"]');
    if (pa && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      const pp = products.find((x) => x.id === pa.getAttribute('href').split('/')[2]);
      if (pp && pp.info) { e.preventDefault(); openQuick(pp, pa); return; }
    }
    const t = e.target.closest('button');
    if (!t) return;
    if (t.classList.contains('add')) {
      add(t.dataset.id);
      const n = $('#added'); if (n) n.textContent = 'Added to your bag. Checkout is next to the bag icon above.';
      t.textContent = 'Added'; setTimeout(() => (t.textContent = 'Add to bag'), 1200);
    } else if (t.classList.contains('buy-now')) {
      add(t.dataset.id);
      closeQuick();
      history.pushState(null, '', '/cart?order=1');
      $('#main').innerHTML = cart();
      window.scrollTo(0, 0);
    } else if (t.dataset.inc || t.dataset.dec || t.dataset.rm) {
      const b = readBag(), id = t.dataset.inc || t.dataset.dec || t.dataset.rm;
      if (t.dataset.inc) b[id] = (b[id] || 0) + 1;
      if (t.dataset.dec) b[id] = Math.max(0, (b[id] || 0) - 1);
      if (t.dataset.rm || b[id] === 0) delete b[id];
      writeBag(b); $('#main').innerHTML = cart();
    } else if (t.classList.contains('nav-toggle')) {
      t.setAttribute('aria-expanded', document.body.classList.toggle('nav-open'));
    } else if (t.classList.contains('search-toggle')) {
      const open = document.body.classList.toggle('search-open');
      t.setAttribute('aria-expanded', open);
      if (open) $('.search-row input').focus();
    }
  });
  document.addEventListener('keydown', (e) => {
    const q = document.querySelector('.qv'); if (!q) return;
    if (e.key === 'Escape') { closeQuick(); return; }
    if (e.key === 'Tab') {
      const f = [...q.querySelectorAll('button, a[href]')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'sort') {
      const q = new URLSearchParams(location.search);
      e.target.value ? q.set('sort', e.target.value) : q.delete('sort');
      location.search = q.toString();
    }
  });

  /* ---------- picture zoom: hover-zoom + full-screen lightbox ---------- */
  const ZSEL = '.pdp-img > img, .g-main img';
  document.addEventListener('mousemove', (e) => {
    const im = e.target.closest && e.target.closest(ZSEL);
    if (!im || !window.matchMedia('(hover:hover)').matches) return;
    const r = im.getBoundingClientRect();
    im.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
    im.classList.add('zooming');
  });
  document.addEventListener('mouseout', (e) => { const im = e.target.closest && e.target.closest(ZSEL); if (im) im.classList.remove('zooming'); });
  let lb = null, lbFrom = null;
  function closeLightbox() { if (lb) { lb.remove(); lb = null; document.body.classList.remove('lb-open'); if (lbFrom && lbFrom.focus) lbFrom.focus(); } }
  function openLightbox(im) {
    closeLightbox(); lbFrom = document.activeElement;
    lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Zoomed picture');
    lb.innerHTML = '<button type="button" class="lb-back" aria-label="Back to images">&larr; Back to images</button><button type="button" class="lb-close" aria-label="Close zoomed picture">&times;</button><div class="lb-scroll"><img class="lb-img" alt="' + esc(im.alt || '') + '" src="' + (im.currentSrc || im.src) + '"></div><p class="lb-hint">Tap or click to zoom &middot; drag to move</p>';
    document.body.appendChild(lb); document.body.classList.add('lb-open');
    lb.querySelector('.lb-close').focus();
    const sc = lb.querySelector('.lb-scroll'), img = lb.querySelector('.lb-img');
    let drag = null, moved = false;
    img.addEventListener('dragstart', (ev) => ev.preventDefault());
    sc.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse') { drag = { x: ev.clientX, y: ev.clientY, l: sc.scrollLeft, t: sc.scrollTop }; moved = false; } });
    window.addEventListener('pointermove', lbMove); window.addEventListener('pointerup', lbUp);
    function lbMove(ev) { if (!drag) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; sc.scrollLeft = drag.l - dx; sc.scrollTop = drag.t - dy; }
    function lbUp() { drag = null; }
    lb._cleanup = () => { window.removeEventListener('pointermove', lbMove); window.removeEventListener('pointerup', lbUp); };
    img.addEventListener('click', (ev) => {
      if (moved) { moved = false; return; }
      const r = img.getBoundingClientRect(), fx = (ev.clientX - r.left) / r.width, fy = (ev.clientY - r.top) / r.height;
      const z = sc.classList.toggle('zoomed');
      if (z) { sc.scrollLeft = fx * img.scrollWidth - sc.clientWidth / 2; sc.scrollTop = fy * img.scrollHeight - sc.clientHeight / 2; }
    });
    lb.addEventListener('click', (ev) => { if (ev.target === lb || ev.target === sc || ev.target.closest('.lb-close') || ev.target.closest('.lb-back')) { lb._cleanup(); closeLightbox(); } });
  }
  document.addEventListener('click', (e) => {
    const im = e.target.closest && e.target.closest(ZSEL);
    if (im) { e.preventDefault(); e.stopPropagation(); openLightbox(im); }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!lb) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); lb._cleanup(); closeLightbox(); }
    else if (e.key === 'Tab') {
      e.preventDefault(); e.stopImmediatePropagation();
      const back = lb.querySelector('.lb-back'), close = lb.querySelector('.lb-close');
      (document.activeElement === close ? back : close).focus();
    }
  }, true);
})();
