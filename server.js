const http = require('http');
const fs = require('fs');
const path = require('path');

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
  if (pathname === '/shop' || pathname.startsWith('/category/')) return 'shop.html';
  if (pathname.startsWith('/product/')) return 'product.html';
  if (pathname === '/cart') return 'cart.html';
  if (pathname.startsWith('/info/')) return 'info.html';
  return null;
}

function send(res, status, type, body) {
  res.writeHead(status, {
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': type.startsWith('text/html') ? 'no-cache' : 'public, max-age=3600',
  });
  res.end(body);
}

http
  .createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      return send(res, 400, 'text/plain; charset=utf-8', 'Bad request');
    }

    const page = pageFor(pathname.replace(/\/+$/, '') || '/');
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
      send(res, 200, TYPES[path.extname(file)] || 'application/octet-stream', data);
    });
  })
  .listen(PORT, () => console.log('NC INC. storefront listening on ' + PORT));
