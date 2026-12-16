(function () {
  var ITEMS = window.__ITEMS__ || [];
  var WA = window.__WA__ || '';
  var KEY = 'patsha-cart-v1';
  var cart = [];

  try { cart = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { cart = []; }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {}
    render();
  }

  function fmt(n) { return String(n); }

  function count() { return cart.reduce(function (a, c) { return a + c.q; }, 0); }
  function total() { return cart.reduce(function (a, c) { return a + c.q * c.p; }, 0); }

  /* ---------- add to cart ---------- */
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('.add');
    if (!btn) return;
    var id = parseInt(btn.getAttribute('data-item'), 10);
    var item = ITEMS[id];
    if (!item) return;
    var priced = item.opts.filter(function (o) { return o.val !== null && o.val !== undefined; });
    if (priced.length === 1) { push(item, priced[0]); return; }

    var host = btn.closest('.item').querySelector('.it-chooser');
    if (!host.hidden) { host.hidden = true; host.innerHTML = ''; return; }
    host.innerHTML = priced.map(function (o, i) {
      return '<button data-opt="' + i + '">' + (o.label ? o.label + ' — ' : '') + fmt(o.val) + ' ج.م</button>';
    }).join('');
    host.hidden = false;
    $$('button', host).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = priced[parseInt(b.getAttribute('data-opt'), 10)];
        push(item, o);
        host.hidden = true; host.innerHTML = '';
      });
    });
  });

  function push(item, opt) {
    var key = item.id + '|' + (opt.label || '');
    var found = cart.filter(function (c) { return c.k === key; })[0];
    if (found) found.q++;
    else cart.push({ k: key, n: item.name, s: opt.label || '', p: opt.val, q: 1 });
    save();
    flash();
  }

  function flash() {
    var fab = $('#fab');
    fab.style.transform = 'translateX(-50%) scale(1.06)';
    setTimeout(function () { fab.style.transform = 'translateX(-50%) scale(1)'; }, 130);
  }

  /* ---------- render cart ---------- */
  var sheet = $('#sheet'), bg = $('#sheetBg');

  function render() {
    var c = count(), t = total();
    $('#cnt').textContent = c;
    var fab = $('#fab');
    fab.hidden = c === 0;
    $('#fabSum').textContent = fmt(t) + ' ج.م';
    $('#total').textContent = fmt(t);

    var body = $('#sheetBody');
    if (!cart.length) {
      body.innerHTML = '<p class="cart-empty">لسه مضفتش حاجة. دوس على + جنب أي صنف.</p>';
    } else {
      body.innerHTML = cart.map(function (c, i) {
        return '<div class="crow">' +
          '<div class="cn">' + esc(c.n) + (c.s ? '<small>' + esc(c.s) + '</small>' : '') + '</div>' +
          '<div class="qty"><button data-m="' + i + '" aria-label="أقل">−</button><span>' + c.q + '</span><button data-p="' + i + '" aria-label="أكتر">+</button></div>' +
          '<div class="cp">' + fmt(c.p * c.q) + '</div>' +
          '</div>';
      }).join('');
    }
    updateSend();
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function updateSend() {
    var link = $('#send');
    if (!cart.length) { link.href = 'https://wa.me/' + WA; return; }
    var lines = ['طلب من منيو باتشا (الموقع)', 'الفرع: ' + ($('#branch').value || '')];
    cart.forEach(function (c) {
      lines.push(c.q + ' × ' + c.n + (c.s ? ' (' + c.s + ')' : '') + ' — ' + (c.p * c.q) + ' ج.م');
    });
    lines.push('الإجمالي: ' + total() + ' ج.م');
    link.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  document.addEventListener('click', function (ev) {
    var m = ev.target.closest('[data-m]'), p = ev.target.closest('[data-p]');
    if (m) {
      var i = +m.getAttribute('data-m');
      cart[i].q--; if (cart[i].q <= 0) cart.splice(i, 1);
      save();
    } else if (p) {
      cart[+p.getAttribute('data-p')].q++;
      save();
    }
  });

  function openSheet() {
    sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); bg.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeSheet() {
    sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); bg.hidden = true;
    document.body.style.overflow = '';
  }

  $('#cartOpen').addEventListener('click', openSheet);
  $('#fab').addEventListener('click', openSheet);
  $('#closeSheet').addEventListener('click', closeSheet);
  bg.addEventListener('click', closeSheet);
  $('#branch').addEventListener('change', updateSend);
  $('#clear').addEventListener('click', function () { cart = []; save(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  /* ---------- search ---------- */
  var q = $('#q');
  q.addEventListener('input', function () {
    var term = q.value.trim().toLowerCase();
    var shown = 0;
    $$('.group').forEach(function (g) {
      var gShown = 0;
      $$('.sec', g).forEach(function (s) {
        var sShown = 0;
        $$('.item', s).forEach(function (it) {
          var hit = !term || (it.getAttribute('data-name') || '').indexOf(term) > -1;
          it.hidden = !hit;
          if (hit) sShown++;
        });
        s.hidden = sShown === 0;
        if (sShown) gShown++;
      });
      g.hidden = gShown === 0;
      shown += gShown;
    });
    $('#empty').hidden = shown > 0;
  });

  /* ---------- chips active ---------- */
  var chips = $$('.chip');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        chips.forEach(function (c) { c.classList.toggle('on', c.getAttribute('href') === '#' + id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('.group').forEach(function (g) { io.observe(g); });
  }

  render();
})();
