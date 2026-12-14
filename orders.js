// Orders, stock ledger, admin dashboard and email notifications for NC COSMETICS.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

let mysql, nodemailer;
try { mysql = require('mysql2/promise'); } catch (e) { console.error('mysql2 missing:', e.message); }
try { nodemailer = require('nodemailer'); } catch (e) { console.error('nodemailer missing:', e.message); }

const LOW_STOCK = Number(process.env.LOW_STOCK || 5);
const STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];
let pool = null;
let ready = null;
let CAT = { products: [], pay: { methods: [] } };

function db() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER, password: process.env.DB_PASS, database: process.env.DB_NAME,
      waitForConnections: true, connectionLimit: 5, charset: 'utf8mb4',
    });
  }
  return pool;
}

function init(catalogue) {
  CAT = catalogue || CAT;
  if (!mysql || !process.env.DB_NAME) { console.error('Orders disabled: database not configured'); return; }
  ready = (async () => {
    const q = db();
    await q.query(`CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY, ref VARCHAR(20) NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, name VARCHAR(200), phone VARCHAR(80), country VARCHAR(60),
      addr TEXT, pay VARCHAR(40), note TEXT, total DECIMAL(10,2) DEFAULT 0, status VARCHAR(20) DEFAULT 'new',
      deducted TINYINT DEFAULT 0, mail_status VARCHAR(255) DEFAULT '', items JSON) CHARACTER SET utf8mb4`);
    await q.query(`CREATE TABLE IF NOT EXISTS stock_moves (
      id INT AUTO_INCREMENT PRIMARY KEY, ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP, product_id VARCHAR(190) NOT NULL,
      qty INT NOT NULL, type VARCHAR(20) NOT NULL, ref VARCHAR(40) DEFAULT '', note VARCHAR(255) DEFAULT '',
      INDEX (product_id)) CHARACTER SET utf8mb4`);
  })().catch((e) => { console.error('DB init failed:', e.message); ready = null; throw e; });
}

const money = (n) => '$' + Number(n || 0).toFixed(2);
const prod = (id) => CAT.products.find((p) => p.id === id);

// ---------- email ----------
let transporter = null;
async function pushNtfy(order) {
  const topic = process.env.NTFY_TOPIC; if (!topic) return null;
  const lines = order.items.map((i) => `${i.qty} x ${i.name}`);
  const body = [`${order.name} - ${order.phone}`, ...lines, `Total ${money(order.total)}`, `Pay: ${order.pay}`, `${order.country}, ${order.addr}`].join('\n');
  const r = await fetch('https://ntfy.sh/' + encodeURIComponent(topic), {
    method: 'POST', body,
    headers: { Title: `New order ${order.ref} ${money(order.total)}`, Tags: 'shopping_cart', Priority: 'high', Click: 'https://ncinccosmetics.com/admin' },
  });
  if (!r.ok) throw new Error('ntfy ' + r.status);
  return 'phone alert sent';
}
async function notify(order) {
  const out = [];
  try { const a = await pushNtfy(order); if (a) out.push(a); } catch (e) { out.push('phone alert failed: ' + e.message); }
  try { out.push(await notifyEmail(order)); } catch (e) { out.push('email failed: ' + e.message.slice(0, 120)); }
  return out.join('; ').slice(0, 250);
}
async function notifyEmail(order) {
  const to = process.env.MAIL_TO;
  if (!nodemailer || !process.env.SMTP_HOST || !to) return 'email not configured';
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  const lines = order.items.map((i) => `${i.qty} x ${i.name}` + (i.price ? ` - ${money(i.price * i.qty)}` : ' - price on request'));
  const text = [`New order ${order.ref}`, '', ...lines, '', `Total: ${money(order.total)}`, '',
    `Name: ${order.name}`, `Phone/WhatsApp: ${order.phone}`, `Country: ${order.country}`, `Address: ${order.addr}`,
    `Payment: ${order.pay}`, order.note ? `Notes: ${order.note}` : '', '', 'Manage it in your admin page: https://ncinccosmetics.com/admin'].filter((l) => l !== undefined).join('\n');
  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER, to,
    subject: `New order ${order.ref} - ${money(order.total)} - ${order.name}`, text,
  });
  return 'sent';
}

// ---------- helpers ----------
function readJson(req, limit = 100000) {
  return new Promise((resolve, reject) => {
    let b = ''; req.on('data', (c) => { b += c; if (b.length > limit) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(b || '{}')); } catch { reject(new Error('bad json')); } });
    req.on('error', reject);
  });
}
function json(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
  res.end(JSON.stringify(obj));
}
const hits = new Map();
function limited(ip) {
  const now = Date.now(); const arr = (hits.get(ip) || []).filter((t) => now - t < 600000);
  arr.push(now); hits.set(ip, arr); return arr.length > 12;
}
function authed(req) {
  const pass = process.env.ADMIN_PASS; if (!pass) return false;
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const [u, ...p] = Buffer.from(h.slice(6), 'base64').toString().split(':');
  const a = Buffer.from(p.join(':')), b = Buffer.from(pass);
  const userOk = u === (process.env.ADMIN_USER || 'owner');
  return userOk && a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- stock ----------
async function moveStock(conn, productId, qty, type, ref, note) {
  await conn.query('INSERT INTO stock_moves (product_id, qty, type, ref, note) VALUES (?,?,?,?,?)', [productId, qty, type, ref || '', note || '']);
}
async function inventory() {
  const [rows] = await db().query(`SELECT product_id, SUM(CASE WHEN qty>0 THEN qty ELSE 0 END) incoming, SUM(CASE WHEN qty<0 THEN -qty ELSE 0 END) outgoing, SUM(qty) onhand, COUNT(*) moves, MAX(ts) last_move FROM stock_moves GROUP BY product_id`);
  const m = new Map(rows.map((r) => [r.product_id, r]));
  const [pend] = await db().query("SELECT items FROM orders WHERE status='new'");
  const pending = {};
  pend.forEach((o) => (typeof o.items === 'string' ? JSON.parse(o.items) : o.items).forEach((i) => { pending[i.id] = (pending[i.id] || 0) + i.qty; }));
  return CAT.products.map((p) => {
    const r = m.get(p.id);
    const onhand = r ? Number(r.onhand) : 0;
    const status = !r ? 'untracked' : onhand <= 0 ? 'out' : onhand <= LOW_STOCK ? 'low' : 'ok';
    return { id: p.id, name: p.name, category: p.category, price: p.price, incoming: r ? Number(r.incoming) : 0, outgoing: r ? Number(r.outgoing) : 0, onhand, pending: pending[p.id] || 0, status, last_move: r ? r.last_move : null };
  });
}

async function setStatus(ref, status) {
  if (!STATUSES.includes(status)) throw new Error('bad status');
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const [[o]] = await conn.query('SELECT * FROM orders WHERE ref=? FOR UPDATE', [ref]);
    if (!o) throw new Error('order not found');
    const items = typeof o.items === 'string' ? JSON.parse(o.items) : o.items;
    if (status !== 'new' && status !== 'cancelled' && !o.deducted) {
      for (const i of items) await moveStock(conn, i.id, -i.qty, 'out', ref, 'Sold - order ' + ref);
      await conn.query('UPDATE orders SET deducted=1 WHERE ref=?', [ref]);
    }
    if ((status === 'cancelled' || status === 'new') && o.deducted) {
      for (const i of items) await moveStock(conn, i.id, i.qty, 'return', ref, 'Returned to stock - order ' + ref);
      await conn.query('UPDATE orders SET deducted=0 WHERE ref=?', [ref]);
    }
    await conn.query('UPDATE orders SET status=? WHERE ref=?', [status, ref]);
    await conn.commit();
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}

// ---------- routes ----------
async function handle(req, res, pathname) {
  const isApi = pathname === '/api/order';
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  if (!isApi && !isAdmin) return false;

  try {
    if (isApi) {
      if (req.method !== 'POST') { json(res, 405, { error: 'POST only' }); return true; }
      if (!ready) { json(res, 503, { error: 'Orders are temporarily unavailable' }); return true; }
      const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
      if (limited(ip)) { json(res, 429, { error: 'Too many orders, try again later' }); return true; }
      await ready;
      const b = await readJson(req);
      const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
      const name = clip(b.name, 120), phone = clip(b.phone, 40), addr = clip(b.addr, 500);
      if (!name || !phone || !addr) { json(res, 400, { error: 'Missing name, phone or address' }); return true; }
      const items = [];
      for (const it of (Array.isArray(b.items) ? b.items : []).slice(0, 40)) {
        const p = prod(String(it.id)); const qty = Math.floor(Number(it.qty));
        if (p && qty >= 1 && qty <= 99) items.push({ id: p.id, name: p.name, qty, price: Number(p.price) > 0 ? Number(p.price) : 0 });
      }
      if (!items.length) { json(res, 400, { error: 'Your bag is empty' }); return true; }
      const total = items.reduce((a, i) => a + i.price * i.qty, 0);
      const ref = 'NC' + String(Date.now()).slice(-6) + crypto.randomInt(10, 99);
      const order = { ref, name, phone, country: clip(b.country, 60), addr, pay: clip(b.pay, 40), note: clip(b.note, 500), total, items };
      await db().query('INSERT INTO orders (ref,name,phone,country,addr,pay,note,total,items) VALUES (?,?,?,?,?,?,?,?,?)',
        [ref, name, phone, order.country, addr, order.pay, order.note, total, JSON.stringify(items)]);
      json(res, 200, { ref, total });
      notify(order).then((s) => db().query('UPDATE orders SET mail_status=? WHERE ref=?', [s, ref]))
        .catch((e) => { console.error('mail failed:', e.message); db().query('UPDATE orders SET mail_status=? WHERE ref=?', ['failed: ' + e.message.slice(0, 200), ref]).catch(() => {}); });
      return true;
    }

    // admin
    if (!authed(req)) {
      res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="NC COSMETICS admin"', 'Content-Type': 'text/plain', 'X-Robots-Tag': 'noindex' });
      res.end('Sign in required'); return true;
    }
    if (pathname === '/admin' || pathname === '/admin/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
      res.end(fs.readFileSync(path.join(__dirname, 'admin.html'))); return true;
    }
    if (!ready) { json(res, 503, { error: 'Database not configured' }); return true; }
    await ready;
    if (pathname === '/admin/api/summary' && req.method === 'GET') {
      const [orders] = await db().query('SELECT * FROM orders ORDER BY id DESC LIMIT 500');
      orders.forEach((o) => { if (typeof o.items === 'string') o.items = JSON.parse(o.items); });
      const [[t]] = await db().query("SELECT COUNT(*) n, COALESCE(SUM(CASE WHEN status<>'cancelled' THEN total END),0) rev, SUM(status='new') fresh, SUM(DATE(created_at)=CURDATE()) today FROM orders");
      const [moves] = await db().query('SELECT * FROM stock_moves ORDER BY id DESC LIMIT 100');
      json(res, 200, { orders, totals: t, inventory: await inventory(), moves, low: LOW_STOCK, mail: !!(process.env.SMTP_HOST && process.env.MAIL_TO), pay: CAT.pay }); return true;
    }
    if (pathname === '/admin/api/test-email' && req.method === 'POST') {
      const fake = { ref: 'TEST', name: 'Test customer', phone: '+000', country: 'Test', addr: 'This is only a test', pay: 'test', note: '', total: 0, items: [{ id: 'x', name: 'Test notification', qty: 1, price: 0 }] };
      const r = [];
      try { const a = await pushNtfy(fake); if (a) r.push(a); } catch (e) { r.push('phone alert failed: ' + e.message); }
      try { r.push('email ' + await notifyEmail(fake)); } catch (e) { r.push('email failed: ' + e.message.slice(0, 200)); }
      json(res, 200, { result: r.join('; ') }); return true;
    }
    if (pathname === '/admin/api/status' && req.method === 'POST') {
      const b = await readJson(req); await setStatus(String(b.ref), String(b.status)); json(res, 200, { ok: true }); return true;
    }
    if (pathname === '/admin/api/stock' && req.method === 'POST') {
      const b = await readJson(req); const p = prod(String(b.product_id)); const n = Math.floor(Number(b.qty));
      if (!p || !Number.isFinite(n)) { json(res, 400, { error: 'bad input' }); return true; }
      const note = String(b.note || '').slice(0, 200);
      if (b.mode === 'set') {
        const [[r]] = await db().query('SELECT COALESCE(SUM(qty),0) s FROM stock_moves WHERE product_id=?', [p.id]);
        const delta = n - Number(r.s);
        if (delta !== 0 || Number(r.s) === 0) await moveStock(db(), p.id, delta, delta >= 0 ? 'in' : 'adjust', '', note || 'Stock count set to ' + n);
      } else {
        if (n === 0) { json(res, 400, { error: 'quantity must not be 0' }); return true; }
        await moveStock(db(), p.id, n, n > 0 ? 'in' : 'adjust', '', note || (n > 0 ? 'Stock received' : 'Stock adjustment'));
      }
      json(res, 200, { ok: true }); return true;
    }
    json(res, 404, { error: 'not found' }); return true;
  } catch (e) {
    console.error('orders error:', e.message);
    if (!res.headersSent) json(res, 500, { error: 'Something went wrong' });
    return true;
  }
}

module.exports = { init, handle };
