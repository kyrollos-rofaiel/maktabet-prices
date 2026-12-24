(function () {
  var API = window.API, YEAR = window.YEAR || '2026';
  var YEARS = ['2026', '2025', '2024', '2023'];
  var PINKEY = 'mp_pin_v1';
  var DATA = null, LIST = [], shown = 0, PAGE = 40;
  var root = document.getElementById('app');

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }
  function pin() { try { return sessionStorage.getItem(PINKEY) || ''; } catch (e) { return ''; } }
  function setPin(v) { try { sessionStorage.setItem(PINKEY, v); } catch (e) {} }

  function apiGet(params) {
    var q = new URLSearchParams();
    for (var k in params) q.set(k, params[k]);
    q.set('k', pin());
    return fetch(API + '?' + q.toString(), { credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.json(); });
  }
  function apiPost(body) {
    body.k = pin();
    return fetch(API, {
      method: 'POST', credentials: 'omit', cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }

  function pinScreen(msg) {
    root.innerHTML = '';
    var box = el('div', 'pin');
    box.appendChild(el('h1', '', 'رمز الدخول'));
    box.appendChild(el('p', '', 'أدخل رمز مكوّن من 6 أرقام لعرض أسعار وكميات المنتجات.'));
    var inp = el('input');
    inp.type = 'tel'; inp.inputMode = 'numeric'; inp.maxLength = 6; inp.placeholder = '••••••';
    inp.autocomplete = 'off';
    var btn = el('button', '', 'دخول');
    var err = el('div', 'err', msg || '');
    box.appendChild(inp); box.appendChild(btn); box.appendChild(err);
    root.appendChild(box);
    inp.focus();
    function go() {
      var v = (inp.value || '').replace(/\D/g, '');
      if (v.length !== 6) { err.textContent = 'الرمز 6 أرقام.'; return; }
      btn.disabled = true; err.textContent = 'جاري التحقق…';
      var old = pin(); setPin(v);
      apiGet({ action: 'ping' }).then(function (r) {
        btn.disabled = false;
        if (r && r.ok) { setPin(v); load(); }
        else { setPin(old); err.textContent = 'الرمز غير صحيح.'; }
      }).catch(function () { btn.disabled = false; setPin(old); err.textContent = 'مشكلة في الاتصال، جرّب تاني.'; });
    }
    btn.addEventListener('click', go);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }

  function header() {
    var h = el('header', 'top');
    h.appendChild(el('h1', '', 'أسعار وكميات المنتجات'));
    var nav = el('div', 'years');
    YEARS.forEach(function (y) {
      var a = el('a', y === YEAR ? 'on' : '', y);
      a.href = '../' + y + '/';
      nav.appendChild(a);
    });
    h.appendChild(nav);
    var bar = el('div', 'bar');
    var expB = el('button', 'b4', 'تصدير CSV');
    expB.addEventListener('click', doExport);
    var clrB = el('button', 'b5', 'مسح كل الردود');
    clrB.addEventListener('click', doClearAll);
    bar.appendChild(expB); bar.appendChild(clrB);
    h.appendChild(bar);
    return h;
  }

  function doExport() {
    var url = API + '?action=export&k=' + encodeURIComponent(pin());
    fetch(url, { credentials: 'omit', cache: 'no-store' }).then(function (r) {
      var ct = (r.headers.get('content-type') || '').toLowerCase();
      if (ct.indexOf('json') >= 0) throw new Error('unauth');
      return r.blob();
    }).then(function (b) {
      var a = document.createElement('a');
      var u = URL.createObjectURL(b);
      a.href = u;
      a.download = 'ردود-الأسعار-' + new Date().toISOString().slice(0, 10) + '.csv';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 4000);
    }).catch(function () { alert('مشكلة في التصدير — جرّب تحديث الصفحة وإدخال الرمز تاني.'); });
  }

  function doClearAll() {
    if (!confirm('هتمسح كل الردود المسجلة في تاب «ردود الأسعار» نهائيًا. متأكد؟')) return;
    if (!confirm('تأكيد أخير: مسح كل الردود دلوقتي؟ مفيش رجوع بعد كده.')) return;
    apiPost({ action: 'clear' }).then(function (r) {
      if (r && r.ok) {
        alert('اتمسح ' + ((r.result && r.result.deleted) || 0) + ' صف.');
        load();
      } else { alert('لم يتم المسح.'); }
    }).catch(function () { alert('مشكلة في الاتصال.'); });
  }

  function num(v) { return (v === '' || v === null || v === undefined) ? '' : v; }

  function card(p) {
    var key = p.y + '|' + p.c;
    var s = (DATA.saved && DATA.saved[key]) || {};
    var c = el('div', 'card');
    var th = el('div', 'thumb');
    if (p.i) {
      var im = el('img');
      im.loading = 'lazy'; im.decoding = 'async'; im.alt = '';
      im.src = 'https://drive.google.com/thumbnail?id=' + p.i + '&sz=w200';
      im.addEventListener('error', function () { im.remove(); th.textContent = 'بلا صورة'; });
      th.appendChild(im);
    } else { th.textContent = 'بلا صورة'; }
    c.appendChild(th);

    var body = el('div');
    body.appendChild(el('div', 'name', p.n || '—'));
    body.appendChild(el('div', 'meta', (p.c || '') + (p.s ? ' • ' + p.s : '')));

    if (p.pp !== '' || p.pt) {
      var tg = el('div', 'tg');
      if (p.pp !== '' && p.pp !== null) tg.appendChild(el('b', '', 'سعر التليجرام: ' + p.pp + ' ج'));
      if (p.pt) tg.appendChild(el('div', '', p.pt));
      body.appendChild(tg);
    }

    var grid = el('div', 'grid');
    var fields = [
      ['bp', 'سعر الشراء (جملة)', 'السعر اللي بتشتري بيه القطعة', 'number'],
      ['sp', 'سعر البيع (جملة)', 'السعر اللي هتبيعه للعميل', 'number'],
      ['dp', 'سعر الدستة', 'سعر الدستة كاملة', 'number'],
      ['cp', 'سعر الكرتونة', 'سعر الكرتونة كاملة', 'number'],
      ['q', 'الكمية في المخزن', 'عدد القطع المتاحة', 'number']
    ];
    var inputs = {};
    fields.forEach(function (f) {
      var box = el('div', 'f');
      var lab = el('label', '', f[1]);
      var inp = el('input');
      inp.type = f[3]; inp.inputMode = 'numeric'; inp.step = 'any'; inp.min = '0';
      inp.value = num(s[f[0]]);
      inp.placeholder = '—';
      inputs[f[0]] = inp;
      box.appendChild(lab); box.appendChild(inp); box.appendChild(el('small', '', f[2]));
      grid.appendChild(box);
    });
    var noteBox = el('div', 'f wide');
    var noteLab = el('label', '', 'ملاحظة');
    var note = el('input');
    note.type = 'text'; note.value = num(s.m); note.placeholder = 'اختياري';
    noteBox.appendChild(noteLab); noteBox.appendChild(note);
    noteBox.appendChild(el('small', '', 'أي تفاصيل تحب تسجلها عن المنتج'));
    grid.appendChild(noteBox);
    body.appendChild(grid);

    var act = el('div', 'actions');
    var okB = el('button', 'b2' + (s.st === 'c' ? ' on' : ''), 'مؤكد');
    var noB = el('button', 'b3' + (s.st === 'x' ? ' on' : ''), 'غير موجود');
    var saveB = el('button', 'b1', 'حفظ');
    var delB = el('button', 'b6', 'مسح الرد');
    var msg = el('span', 'saved', '');
    var hasSaved = !!(s.st || s.bp || s.sp || s.dp || s.cp || s.q || s.m);
    delB.style.display = hasSaved ? '' : 'none';
    delB.addEventListener('click', function () {
      if (!confirm('مسح الرد المسجل لهذا المنتج؟')) return;
      apiPost({ action: 'delete', rows: [{ y: p.y, c: p.c }] }).then(function (r) {
        if (r && r.ok) {
          ['bp', 'sp', 'dp', 'cp', 'q'].forEach(function (f) { inputs[f].value = ''; });
          note.value = ''; status = '';
          okB.className = 'b2'; noB.className = 'b3';
          if (DATA.saved) delete DATA.saved[key];
          msg.textContent = 'اتمسح ✓';
          delB.style.display = 'none';
          setTimeout(function () { msg.textContent = ''; }, 3500);
        } else { msg.textContent = 'لم يتم المسح'; }
      }).catch(function () { msg.textContent = 'مشكلة في الاتصال'; });
    });
    var status = s.st || '';

    okB.addEventListener('click', function () {
      status = (status === 'c') ? '' : 'c';
      okB.className = 'b2' + (status === 'c' ? ' on' : '');
      noB.className = 'b3' + (status === 'x' ? ' on' : '');
    });
    noB.addEventListener('click', function () {
      status = (status === 'x') ? '' : 'x';
      okB.className = 'b2' + (status === 'c' ? ' on' : '');
      noB.className = 'b3' + (status === 'x' ? ' on' : '');
    });

    saveB.addEventListener('click', function () {
      var row = { y: p.y, c: p.c, n: p.n, s: p.s, st: status, m: note.value.trim() };
      ['bp', 'sp', 'dp', 'cp', 'q'].forEach(function (f) { row[f] = inputs[f].value.trim(); });
      saveB.disabled = true; msg.textContent = 'جاري الحفظ…';
      apiPost({ action: 'save', rows: [row] }).then(function (r) {
        saveB.disabled = false;
        if (r && r.ok) {
          msg.textContent = 'تم الحفظ ✓';
          delB.style.display = '';
          DATA.saved[key] = { bp: row.bp, sp: row.sp, dp: row.dp, cp: row.cp, q: row.q, m: row.m, st: row.st };
          setTimeout(function () { msg.textContent = ''; }, 4000);
        } else { msg.textContent = r && r.code === 401 ? 'الرمز غير صحيح' : 'لم يتم الحفظ'; }
      }).catch(function () { saveB.disabled = false; msg.textContent = 'مشكلة في الاتصال'; });
    });

    act.appendChild(okB); act.appendChild(noB); act.appendChild(saveB); act.appendChild(delB); act.appendChild(msg);
    body.appendChild(act);
    c.appendChild(body);
    return c;
  }

  function more() {
    var n = Math.min(shown + PAGE, LIST.length);
    var frag = document.createDocumentFragment();
    for (var i = shown; i < n; i++) frag.appendChild(card(LIST[i]));
    sentinel.parentNode.insertBefore(frag, sentinel);
    shown = n;
    sentinel.textContent = shown < LIST.length ? 'تحميل المزيد… (' + shown + ' من ' + LIST.length + ')' : 'خلصت القائمة (' + LIST.length + ' منتج)';
  }

  var sentinel = null;
  function render() {
    root.innerHTML = '';
    root.appendChild(header());
    var w = el('div', 'wrap');
    root.appendChild(w);
    sentinel = el('div', 'more', '');
    w.appendChild(sentinel);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && shown < LIST.length) more(); });
    }, { rootMargin: '600px' });
    io.observe(sentinel);
    more();
  }

  function load() {
    root.innerHTML = '';
    var w = el('div', 'wrap');
    w.appendChild(el('div', 'more', 'جاري تحميل المنتجات…'));
    root.appendChild(w);
    apiGet({ action: 'data' }).then(function (d) {
      if (!d || d.ok !== true) { if (d && d.code === 401) { setPin(''); pinScreen('انتهت الجلسة، أدخل الرمز تاني.'); } else { root.innerHTML = ''; root.appendChild(el('div', 'pin', 'مشكلة في تحميل البيانات.')); } return; }
      DATA = d;
      LIST = (d.products || []).filter(function (p) { return p.y === YEAR; });
      render();
    }).catch(function () { root.innerHTML = ''; root.appendChild(el('div', 'pin', 'مشكلة في الاتصال.')); });
  }

  if (!pin()) pinScreen(''); else load();
})();
