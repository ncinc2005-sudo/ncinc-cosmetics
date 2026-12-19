const http = require('http');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SITE = 'https://ncinccosmetics.com';
const NAME = 'NC COSMETICS';
const DEFAULT_DESC = 'Cosmetics, perfumes, jewelry and gifts. Good things, all in one place.';

// Load the catalogue (public/data.js) so pages can get their own title, description and share preview.
let NC = { categories: [], products: [] };
try {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public', 'data.js'), 'utf8'), ctx);
  NC = ctx.window.NC || NC;
} catch (e) {
  console.error('Could not read catalogue for SEO:', e.message);
}

const INFO = {
  'shopping-guide': 'Shopping guide',
  'delivery-returns': 'Delivery & returns',
  privacy: 'Privacy',
  cookies: 'Cookie settings',
};

// Old product URLs that Google (or someone's bookmark) still has indexed, mapped to the
// product's current id, so the link 301s to the live page instead of soft-404ing.
const PRODUCT_REDIRECTS = {
  'led-flameless-candle': 'led-flameless-candles-gift-box',
};

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = (u) => (u ? (/^https?:/.test(u) ? u : SITE + (u[0] === '/' ? '' : '/') + u) : SITE + '/images/logo.png');
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '.' : s; };
const money = (n) => (Number(n) > 0 ? '$' + Number(n).toFixed(2) : 'Price on request');

// Plain, crawlable HTML for the page's content, injected into the otherwise-empty server
// response so a crawler that doesn't run JS (or hasn't rendered it yet) still sees real
// text and links instead of a near-blank shell, which Google was flagging as a soft 404.
// The client still replaces this with the full interactive UI once app.js runs.
function ssrFor(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  const crumbs = (items) => '<nav>' + items.map((it, i) => (i < items.length - 1 ? '<a href="' + esc(it[1]) + '">' + esc(it[0]) + '</a> / ' : esc(it[0]))).join('') + '</nav>';
  const card = (pr) => {
    const cat = NC.categories.find((x) => x.slug === pr.category);
    return '<li><a href="/product/' + esc(pr.id) + '">' +
      (pr.image ? '<img src="' + esc(abs(pr.image)) + '" alt="' + esc(pr.name) + '" loading="lazy">' : '') +
      '<p>' + esc(pr.name) + '</p><p>' + money(pr.price) + '</p></a></li>';
  };

  if (p.startsWith('/product/')) {
    const id = p.slice(9);
    const prod = NC.products.find((x) => x.id === id);
    if (!prod) return '';
    const cat = NC.categories.find((x) => x.slug === prod.category);
    const sub = cat && cat.subs.find((x) => x[0] === prod.sub);
    const imgs = (prod.images && prod.images.length ? prod.images : [prod.image]).filter(Boolean);
    return '<main>' + crumbs([['Home', '/'], ...(cat ? [[cat.name, '/category/' + cat.slug]] : []), ...(sub ? [[sub[1], '/category/' + cat.slug + '/' + sub[0]]] : []), [prod.name, p]]) +
      '<h1>' + esc(prod.name) + '</h1>' +
      imgs.map((im) => '<img src="' + esc(abs(im)) + '" alt="' + esc(prod.name) + '" loading="lazy">').join('') +
      '<p>' + money(prod.price) + '</p>' +
      '<p>' + esc(prod.description || (prod.info && prod.info.purpose) || '') + '</p>' +
      '<p><a href="/product/' + esc(prod.id) + '">' + (prod.price > 0 ? 'Add to bag' : 'Enquire now') + '</a></p>' +
      '</main>';
  }

  if (p.startsWith('/category/')) {
    const [slug, subSlug] = p.slice(10).split('/');
    const cat = NC.categories.find((x) => x.slug === slug);
    if (!cat) return '';
    const sub = subSlug && cat.subs.find((x) => x[0] === subSlug);
    const items = NC.products.filter((x) => x.category === slug && (!subSlug || x.sub === subSlug));
    return '<main>' + crumbs([['Home', '/'], ['Shop', '/shop'], ...(sub ? [[cat.name, '/category/' + cat.slug], [sub[1], p]] : [[cat.name, p]])]) +
      '<h1>' + esc(sub ? sub[1] : cat.name) + '</h1><p>' + esc(cat.tagline || '') + '</p>' +
      '<ul>' + items.slice(0, 120).map(card).join('') + '</ul></main>';
  }

  if (p.startsWith('/brand/') || p.startsWith('/type/')) {
    const isBrand = p.startsWith('/brand/');
    const list = isBrand ? NC.brands : NC.types;
    const f = (list || []).find((x) => x.slug === p.split('/')[2]);
    if (!f) return '';
    const items = NC.products.filter((x) => x[isBrand ? 'brand' : 'type'] === f.slug);
    return '<main>' + crumbs([['Home', '/'], ['Shop', '/shop'], [f.name, p]]) +
      '<h1>' + esc(f.name) + '</h1><ul>' + items.slice(0, 120).map(card).join('') + '</ul></main>';
  }

  if (p === '/shop') {
    return '<main><h1>Shop all</h1><ul>' + NC.products.slice(0, 120).map(card).join('') + '</ul></main>';
  }

  return '';
}

// Returns { title, desc, canonical, image, jsonLd, noindex } for a request path.
function metaFor(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  const base = { title: NAME + ' | Cosmetics, perfumes, jewelry and gifts', desc: DEFAULT_DESC, canonical: SITE + (p === '/' ? '/' : p), image: '/images/hero.jpg' };
  if (p === '/') return base;
  if (p === '/shop') return { ...base, title: 'Shop all | ' + NAME, desc: 'Browse every cosmetic, perfume, jewelry piece and gift we have, with clear prices.' };
  if (p === '/cart') return { ...base, title: 'Your bag | ' + NAME, noindex: true };
  if (p.startsWith('/info/')) {
    const name = INFO[p.slice(6)];
    return name ? { ...base, title: name + ' | ' + NAME, desc: name + ' for ' + NAME + '.' } : base;
  }
  if (p === '/brand' || p === '/type') {
    const b = p === '/brand';
    return { ...base, title: (b ? 'Shop by brand' : 'Shop by product type') + ' | ' + NAME, desc: b ? 'Browse every brand we carry at ' + NAME + ', each with its own page.' : 'Shop creams, sunscreen, serums, cleansers and more at ' + NAME + '.' };
  }
  if (p.startsWith('/brand/') || p.startsWith('/type/')) {
    const b = p.startsWith('/brand/');
    const f = (b ? NC.brands : NC.types || []).find((x) => x.slug === p.split('/')[2]);
    if (!f) return base;
    const first = NC.products.find((x) => x[b ? 'brand' : 'type'] === f.slug);
    return { ...base, title: f.name + (b ? '' : ' skincare') + ' | ' + NAME, desc: 'Shop ' + f.name + (b ? ' products' : '') + ' at ' + NAME + '. ' + f.count + ' ' + (f.count === 1 ? 'item' : 'items') + ' with clear prices.', image: first && first.image };
  }
  if (p.startsWith('/category/')) {
    const [slug, sub] = p.slice(10).split('/');
    const c = NC.categories.find((x) => x.slug === slug);
    if (!c) return base;
    const s = sub && c.subs.find((x) => x[0] === sub);
    const label = s ? s[1] : c.name;
    return {
      ...base,
      title: label + (s ? ' | ' + c.name : '') + ' | ' + NAME,
      desc: 'Shop ' + label.toLowerCase() + ' at ' + NAME + '. ' + (c.tagline || '') + '.',
      image: c.image,
    };
  }
  if (p.startsWith('/product/')) {
    const id = p.slice(9);
    const prod = NC.products.find((x) => x.id === id);
    if (!prod) return base;
    const cat = NC.categories.find((x) => x.slug === prod.category);
    const price = prod.price > 0 ? prod.price : 0;
    const desc = clip((price ? 'Only $' + price.toFixed(2) + '. ' : '') + (prod.description || (prod.info && prod.info.purpose) || ''), 300);
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: prod.name,
      description: clip(prod.description || (prod.info && prod.info.purpose) || prod.name, 500),
      image: (prod.images && prod.images.length ? prod.images : [prod.image]).filter(Boolean).slice(0, 6).map(abs),
      category: cat ? cat.name : undefined,
      sku: prod.id,
      url: SITE + p,
      offers: price
        ? {
            '@type': 'Offer',
            price: price.toFixed(2),
            priceCurrency: 'USD',
            availability: 'https://schema.org/InStock',
            itemCondition: 'https://schema.org/NewCondition',
            url: SITE + p,
          }
        : undefined,
    };
    return { title: prod.name + ' | ' + NAME, desc, canonical: SITE + p, image: prod.image, jsonLd: ld, ogType: 'product' };
  }
  return base;
}

function withMeta(html, m) {
  const head = [
    '<title>' + esc(m.title) + '</title>',
    '<meta name="description" content="' + esc(m.desc) + '">',
    m.noindex ? '<meta name="robots" content="noindex,follow">' : '<link rel="canonical" href="' + esc(m.canonical) + '">',
    '<meta property="og:site_name" content="' + NAME + '">',
    '<meta property="og:type" content="' + (m.ogType || 'website') + '">',
    '<meta property="og:title" content="' + esc(m.title) + '">',
    '<meta property="og:description" content="' + esc(m.desc) + '">',
    '<meta property="og:url" content="' + esc(m.canonical) + '">',
    m.image ? '<meta property="og:image" content="' + esc(abs(m.image)) + '">' : '',
    '<meta name="twitter:card" content="' + (m.image ? 'summary_large_image' : 'summary') + '">',
    '<meta name="twitter:title" content="' + esc(m.title) + '">',
    '<meta name="twitter:description" content="' + esc(m.desc) + '">',
    m.image ? '<meta name="twitter:image" content="' + esc(abs(m.image)) + '">' : '',
    m.jsonLd ? '<script type="application/ld+json">' + JSON.stringify(m.jsonLd).replace(/</g, '\\u003c') + '</script>' : '',
  ].filter(Boolean).join('\n');
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace('</head>', head + '\n</head>');
}

function sitemapXml() {
  const urls = ['/', '/shop'];
  NC.categories.forEach((c) => {
    urls.push('/category/' + c.slug);
    c.subs.forEach((s) => urls.push('/category/' + c.slug + '/' + s[0]));
  });
  urls.push('/brand', '/type');
  (NC.brands || []).forEach((b) => urls.push('/brand/' + b.slug));
  (NC.types || []).forEach((t) => urls.push('/type/' + t.slug));
  Object.keys(INFO).filter((k) => k !== 'cookies').forEach((k) => urls.push('/info/' + k));
  NC.products.forEach((p) => urls.push('/product/' + p.id));
  const today = new Date().toISOString().slice(0, 10);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url><loc>' + esc(SITE + u) + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') + '\n</urlset>\n';
}

const ROBOTS = 'User-agent: *\nAllow: /\nDisallow: /cart\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ' + SITE + '/sitemap.xml\n';

const orders = require('./orders');
orders.init(NC);

const PUBLIC = path.join(__dirname, 'public');
const PORT = process.env.PORT || 3000;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function pageFor(pathname) {
  if (pathname === '/' || pathname === '') return 'index.html';
  if (pathname === '/shop' || pathname.startsWith('/category/') || pathname === '/brand' || pathname.startsWith('/brand/') || pathname === '/type' || pathname.startsWith('/type/')) return 'shop.html';
  if (pathname.startsWith('/product/')) return 'product.html';
  if (pathname === '/cart') return 'cart.html';
  if (pathname.startsWith('/info/')) return 'info.html';
  return null;
}

function send(res, status, type, body) {
  res.writeHead(status, {
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': /^(text\/html|text\/css|(application|text)\/javascript)/.test(type) ? 'no-cache' : 'public, max-age=3600',
  });
  res.end(body);
}

process.on('uncaughtException', (e) => console.error('uncaught:', e.message));
process.on('unhandledRejection', (e) => console.error('unhandled:', e && e.message));

http
  .createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      return send(res, 400, 'text/plain; charset=utf-8', 'Bad request');
    }

    // Any unexpected throw below used to leave the request hanging with no response at all
    // (Node logs it via the process-level handler but never answers the socket), which looks
    // like a 5xx/timeout to a crawler. Guarantee every request gets a real response instead.
    try {
      return handle(req, res, pathname);
    } catch (e) {
      console.error('request failed:', e.message);
      if (!res.headersSent) send(res, 500, 'text/plain; charset=utf-8', 'Server error');
    }
  })
  .listen(PORT, () => console.log('NC INC. storefront listening on ' + PORT));

function handle(req, res, pathname) {
    if (pathname === '/admin' || pathname.startsWith('/admin/') || pathname === '/api/order') {
      return orders.handle(req, res, pathname);
    }
    if (pathname === '/robots.txt') return send(res, 200, 'text/plain; charset=utf-8', ROBOTS);
    if (pathname === '/sitemap.xml') {
      try {
        return send(res, 200, 'application/xml; charset=utf-8', sitemapXml());
      } catch (e) {
        console.error('sitemap failed:', e.message);
        return send(res, 500, 'text/plain; charset=utf-8', 'Server error');
      }
    }

    // Duplicate URLs: send raw page files and trailing-slash variants to the one clean address.
    const clean = pathname.replace(/\/+$/, '') || '/';
    const alias = { '/index.html': '/', '/shop.html': '/shop', '/cart.html': '/cart', '/product.html': '/shop', '/info.html': '/info/shopping-guide', '/404.html': '/' };
    const target = alias[clean] || (pathname !== clean && pathname.length > 1 ? clean : null);
    if (target) {
      res.writeHead(301, { Location: target, 'Cache-Control': 'public, max-age=3600' });
      return res.end();
    }

    const page = pageFor(clean);
    // Unknown categories, sub-categories and info pages are real 404s (not a 200 page that looks empty).
    const parts = clean.split('/');
    if (clean.startsWith('/category/')) {
      const c = NC.categories.find((x) => x.slug === parts[2]);
      const ok = c && parts.length <= 4 && (!parts[3] || c.subs.some((x) => x[0] === parts[3]));
      if (!ok) return fs.readFile(path.join(PUBLIC, '404.html'), (e, d) => send(res, 404, 'text/html; charset=utf-8', e ? 'Not found' : d));
    }
    if (clean.startsWith('/brand/') || clean.startsWith('/type/')) {
      const list = clean.startsWith('/brand/') ? NC.brands : NC.types;
      if (parts.length > 3 || !(list || []).some((x) => x.slug === parts[2])) return fs.readFile(path.join(PUBLIC, '404.html'), (e, d) => send(res, 404, 'text/html; charset=utf-8', e ? 'Not found' : d));
    }
    if (clean.startsWith('/info/') && !INFO[parts[2]]) {
      return fs.readFile(path.join(PUBLIC, '404.html'), (e, d) => send(res, 404, 'text/html; charset=utf-8', e ? 'Not found' : d));
    }
    if (page === 'product.html') {
      const id = pathname.replace(/\/+$/, '').slice(9);
      if (PRODUCT_REDIRECTS[id]) {
        res.writeHead(301, { Location: '/product/' + PRODUCT_REDIRECTS[id], 'Cache-Control': 'public, max-age=3600' });
        return res.end();
      }
      if (!NC.products.some((x) => x.id === id)) {
        return fs.readFile(path.join(PUBLIC, '404.html'), (e, d) => send(res, 404, 'text/html; charset=utf-8', e ? 'Not found' : d));
      }
    }
    const rel = page || pathname.replace(/^\/+/, '');
    const file = path.normalize(path.join(PUBLIC, rel));

    if (!file.startsWith(PUBLIC + path.sep)) {
      return send(res, 403, 'text/plain; charset=utf-8', 'Forbidden');
    }

    fs.readFile(file, (err, data) => {
      if (err) {
        return fs.readFile(path.join(PUBLIC, '404.html'), (e2, d2) =>
          send(res, 404, 'text/html; charset=utf-8', e2 ? 'Not found' : d2)
        );
      }
      if (page) {
        let html = data.toString('utf8');
        try { html = withMeta(html, metaFor(pathname)); } catch (e) { console.error('meta failed:', e.message); }
        try {
          const ssr = ssrFor(pathname);
          if (ssr) html = html.replace('<script src="/data.js">', ssr + '\n<script src="/data.js">');
        } catch (e) { console.error('ssr failed:', e.message); }
        return send(res, 200, 'text/html; charset=utf-8', html);
      }
      send(res, 200, TYPES[path.extname(file)] || 'application/octet-stream', data);
    });
}
