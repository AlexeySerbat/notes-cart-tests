// Локальный учебный стенд. Состояние изолировано по cookie браузерного контекста.
const http = require('node:http');
const { randomUUID } = require('node:crypto');
const sessions = new Map();
const products = [
  { name: 'Блокнот в точку', price: 25000 },
  { name: 'Творческий беспорядок', price: 18000, oldPrice: 22000 },
  { name: 'Линии', price: 21000 },
  { name: 'Клетка', price: 19000 },
  { name: 'Скетчбук', price: 34000 },
  { name: 'Планер', price: 42000 },
  { name: 'Дневник', price: 27000 },
  { name: 'Точка отсчёта', price: 31000 },
  { name: 'Идеи', price: 23000 },
  { name: 'Записки', price: 16000, oldPrice: 20000 },
];
const price = n => String(n / 100) + ' ₽';
const escape = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
const shell = (body, script = '') => `<!doctype html><html lang="ru"><meta charset="utf-8">
<title>Магазин блокнотов — стенд</title>
<style>
body{font:16px system-ui;max-width:1050px;margin:32px auto;padding:0 20px;color:#20242a}
button,a{cursor:pointer}button,input{font:inherit;padding:8px}header{display:flex;align-items:center;gap:20px;position:relative}
.product-card{border:1px solid #ccc;border-radius:8px;padding:14px;display:grid;gap:10px}
#catalog{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:24px}
[aria-labelledby="dropdownBasket"]{position:absolute;top:45px;right:0;background:white;border:1px solid #aaa;padding:18px;min-width:290px;z-index:2;box-shadow:0 4px 16px #0002}
.basket-item{display:flex;gap:10px;justify-content:space-between;margin:8px 0}
</style><body>${body}<script>${script}</script></body></html>`;
function catalog(session) {
  const cards = products.map((p, id) => `<article class="product-card">
    <div>${escape(p.name)}</div>
    <div><span class="product_price ml-1">${price(p.price)}${p.oldPrice ? ` <s>${price(p.oldPrice)}</s>` : ''}</span></div>
    <button data-add="${id}">Купить</button></article>`).join('');
  return shell(`<header><span id="dropdownUser">test</span>
    <div id="basketContainer"><button id="dropdownBasket" aria-label="Корзина">🛒 <span class="basket-count-items">0</span></button></div>
    <div aria-labelledby="dropdownBasket" hidden><div id="preview"></div>
    <a href="/basket">Перейти в корзину</a></div></header>
    <h1>Магазин блокнотов</h1><main id="catalog">${cards}</main>`, `
    const products = ${JSON.stringify(products).replace(/</g, '\\u003c')};
    let cart = ${JSON.stringify(session.cart)};
    const popup = document.querySelector('[aria-labelledby="dropdownBasket"]');
    function render() {
      document.querySelector('.basket-count-items').textContent = Object.values(cart).reduce((a,b)=>a+b,0);
      const preview = document.querySelector('#preview');
      preview.replaceChildren();
      let total = 0;
      for (const [id, quantity] of Object.entries(cart)) {
        const p = products[id]; total += p.price * quantity;
        const row = document.createElement('div'); row.className = 'basket-item';
        const name = document.createElement('span'); name.className = 'basket-item-name'; name.textContent = p.name;
        const cost = document.createElement('span'); cost.className = 'basket-item-price'; cost.textContent = p.price / 100 + ' ₽';
        const qty = document.createElement('span'); qty.textContent = '× ' + quantity;
        row.append(name, cost, qty); preview.append(row);
      }
      const totalEl = document.createElement('p'); totalEl.className = 'basket-total';
      totalEl.textContent = total / 100 + ' ₽'; preview.append(totalEl);
    }
    document.querySelector('#dropdownBasket').onclick = () => { popup.hidden = !popup.hidden; render(); };
    document.querySelectorAll('[data-add]').forEach(button => button.onclick = async () => {
      const response = await fetch('/basket/add', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({id:Number(button.dataset.add)})});
      if (!response.ok) throw new Error('Cannot add product');
      cart = await response.json(); render();
    });
    render();
  `);
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const sid = /(?:^|; )sid=([^;]+)/.exec(req.headers.cookie || '')?.[1];
  const session = sessions.get(sid);
  const send = (status, body, type = 'text/html; charset=utf-8') => {
    res.writeHead(status, {'Content-Type': type}); res.end(body);
  };
  const redirect = location => { res.writeHead(303, {Location:location}); res.end(); };
  let body = '';
  for await (const chunk of req) body += chunk;
  if (url.pathname === '/health') return send(200, 'ok', 'text/plain');
  if (url.pathname === '/login' && req.method === 'GET') return send(200, shell(`
    <h1>Вход на сайт</h1><form action="/login" method="post">
    <label>Логин <input id="loginform-username" name="username" required></label>
    <label>Пароль <input id="loginform-password" name="password" type="password" required></label>
    <button name="login-button" type="submit">Войти</button></form>`));
  if (url.pathname === '/login' && req.method === 'POST') {
    const form = new URLSearchParams(body);
    if (form.get('username') !== 'test' || form.get('password') !== 'test') return send(401, 'Неверные данные');
    const id = randomUUID(); sessions.set(id, {cart:{}});
    res.setHeader('Set-Cookie', `sid=${id}; HttpOnly; SameSite=Lax; Path=/`);
    return redirect('/');
  }
  if (!session) return redirect('/login');
  if (url.pathname === '/' && req.method === 'GET') return send(200, catalog(session));
  if (url.pathname === '/basket/clear' && req.method === 'POST') {
    session.cart = {}; return send(200, '{}', 'application/json');
  }
  if (url.pathname === '/basket/add' && req.method === 'POST') {
    let id;
    try { id = JSON.parse(body).id; } catch { return send(400, 'Bad JSON'); }
    if (!Number.isInteger(id) || !products[id]) return send(400, 'Unknown product');
    session.cart[id] = (session.cart[id] || 0) + 1;
    return send(200, JSON.stringify(session.cart), 'application/json');
  }
  if (url.pathname === '/basket' && req.method === 'GET') {
    const rows = Object.entries(session.cart).map(([id, q]) => `<li>${escape(products[id].name)} × ${q}</li>`).join('');
    return send(200, shell(`<h1>Корзина</h1><ul>${rows}</ul><a href="/">В магазин</a>`));
  }
  return send(404, 'Страница не найдена');
});
server.listen(4173, '127.0.0.1', () => console.log('Стенд http://127.0.0.1:4173'));
