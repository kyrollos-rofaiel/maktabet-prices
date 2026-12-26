(function () {
 var API = 'https://script.google.com/macros/s/AKfycbzYPrQWcDwBdnO8y0lenQd5HeLZB5la4k1RTDwetc53lF3lK3SMy9jQeSYO2LN3sBdupg/exec';
 var PINKEY = 'mp_tok_v2';
 var DATA = null, ALL = [], PUB = {}, VIEW = 'missing', Q = '', shown = 0, PAGE = 30, pool = [];
 var root = document.getElementById('app');

 function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
 function pin() { try { return localStorage.getItem(PINKEY) || ''; } catch (e) { return ''; } }
 function setPin(v) { try { localStorage.setItem(PINKEY, v); } catch (e) {} }
 function key(p) { return p.y + '|' + p.c; }
 function filled(v) { return !(v === '' || v === null || v === undefined || String(v).trim() === ''); }
 function savedOf(p) { return (DATA && DATA.saved && DATA.saved[key(p)]) || {}; }
 function confOf(p) { return (DATA && DATA.conf && DATA.conf[key(p)]) || null; }
 function isConfirmed(p) { return String(savedOf(p).st || '').trim() === 'c'; }
 function hasPrice(p) {
 var s = savedOf(p);
 return filled(s.sp) || filled(s.bp) || filled(s.dp) || filled(s.cp) || filled(p.pp);
 }
 function isPub(p) { return !!(PUB[p.c] && PUB[p.c].published); }
 function missingFields(p) {
 var s = savedOf(p), pub = PUB[p.c] || {}, out = [];
 if (!filled(s.sp) && !(pub.price !== null && pub.price !== undefined && Number(pub.price) > 0)) out.push('sp');
 if (!filled(s.q)) out.push('q');
 if (!filled(s.dp)) out.push('dp');
 if (!filled(s.cp)) out.push('cp');
 return out;
 }

 function apiGet(qs) {
 return fetch(API + '?' + qs, { credentials: 'omit', cache: 'no-store' }).then(function (r) { return r.json(); });
 }
 function apiPost(body) {
 body.t = pin();
 return fetch(API, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
 }

 function thumb(p, box) {
 if (!p.i) { box.textContent = 'بلا صورة'; return; }
 var im = el('img'); im.loading = 'lazy'; im.alt = '';
 im.onerror = function () { im.remove(); box.textContent = 'بلا صورة'; };
 im.src = (String(p.i).indexOf('http') === 0) ? p.i : ('https://drive.google.com/thumbnail?id=' + p.i + '&sz=w200');
 box.appendChild(im);
 }

 function card(p) {
 var s = savedOf(p), c = el('div', 'card');
 var th = el('div', 'thumb'); thumb(p, th); c.appendChild(th);
 var b = el('div');
 b.appendChild(el('div', 'name', p.n));
 b.appendChild(el('div', 'meta', (p.c || 'بدون كود') + ' • ' + (p.s || 'غير مصنّف') + ' • ' + p.y));
 var tg = (p.pp === '' || p.pp === null || p.pp === undefined) ? '' : String(p.pp);
 var tgl = (p.src === 'cat') ? 'سعر المتجر: ' : 'سعر التليجرام: ';
 if (tg) b.appendChild(el('div', 'tg', tgl + tg + ' ج'));
 var cf = confOf(p);
 if (isConfirmed(p) && cf) b.appendChild(el('div', 'conf', 'مؤكد — ' + cf.at + ' — ' + cf.by + ' — ' + (cf.changed || '')));

 var miss = isPub(p) ? missingFields(p) : null;
 if (miss) {
 var lbl = { sp: 'سعر البيع', q: 'الكمية', dp: 'سعر الدستة', cp: 'سعر الكرتونة' };
 b.appendChild(el('div', 'tg', 'ناقص: ' + miss.map(function (k) { return lbl[k]; }).join(' · ')));
 }
 var grid = el('div', 'grid');
 var inputs = {};
 [['bp', 'سعر الشراء'], ['sp', 'سعر البيع'], ['dp', 'سعر الدستة'], ['cp', 'سعر الكرتونة'], ['q', 'الكمية']].forEach(function (f) {
 var w = el('div', 'f');
 w.appendChild(el('label', '', f[1]));
 var i = el('input'); i.type = 'number'; i.inputMode = 'decimal'; i.min = '0';
 i.value = filled(s[f[0]]) ? s[f[0]] : '';
 if (f[0] === 'sp' && !i.value && tg) i.placeholder = tg;
 if (miss && miss.indexOf(f[0]) < 0) { i.disabled = true; i.style.background = '#f0f2f4'; }
 inputs[f[0]] = i; w.appendChild(i);
 grid.appendChild(w);
 });
 b.appendChild(grid);

 var act = el('div', 'actions');
 var saveB = el('button', 'primary', 'حفظ');
 var okB = el('button', 'ok', 'مؤكد');
 var msg = el('span', 'msg', '');
 if (isPub(p)) { okB.style.display = 'none'; }
 act.appendChild(saveB); act.appendChild(okB); act.appendChild(msg);
 b.appendChild(act);
 c.appendChild(b);

 function collect() {
 var row = { y: p.y, c: p.c, n: p.n, s: p.s, m: '', st: 'c' };
 ['bp', 'sp', 'dp', 'cp', 'q'].forEach(function (f) { row[f] = (inputs[f].value || '').trim(); });
 return row;
 }
 function verifySaved(row) {
 return apiGet('action=data&t=' + encodeURIComponent(pin())).then(function (d) {
 if (!d || !d.saved) return null;
 var s = d.saved[key(p)];
 if (!s) return null;
 var same = ['bp', 'sp', 'dp', 'cp', 'q'].every(function (f) {
 var a = (s[f] === null || s[f] === undefined) ? '' : String(s[f]).trim();
 var b = (row[f] === null || row[f] === undefined) ? '' : String(row[f]).trim();
 return a === b;
 });
 if (!same) return null;
 DATA.saved = d.saved;
 if (d.conf) DATA.conf = d.conf;
 return s;
 });
 }
 function refreshCard() {
 if (VIEW === 'missing' && isPub(p) && missingFields(p).length === 0) {
 if (c.parentNode) c.parentNode.removeChild(c);
 counters();
 return;
 }
 var nc = card(p);
 if (c.parentNode) c.parentNode.replaceChild(nc, c);
 counters();
 }
 function send(confirmIt) {
 var row = collect();
 row.st = confirmIt ? 'c' : (String(savedOf(p).st || ''));
 function done() {
 msg.textContent = 'تم ✓';
 if (confirmIt) {
 DATA.conf = DATA.conf || {};
 DATA.conf[key(p)] = { at: 'الآن', by: 'المالك', changed: '' };
 c.style.opacity = '.5';
 setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); counters(); }, 300);
 } else { refreshCard(); }
 }
 apiPost({ action: 'save', rows: [row] }).then(function (r) {
 if (r && r.ok) {
 DATA.saved[key(p)] = { bp: row.bp, sp: row.sp, dp: row.dp, cp: row.cp, q: row.q, m: '', st: row.st };
 done();
 return;
 }
 return verifySaved(row).then(function (s) {
 if (s) { done(); return; }
 saveB.disabled = false; okB.disabled = false; msg.textContent = 'لم يتم الحفظ' + (r && r.error ? ' — ' + r.error : ''); console.error('save failed', r);
 });
 }).catch(function () { saveB.disabled = false; okB.disabled = false; msg.textContent = 'مشكلة في الاتصال'; });
 }
 saveB.addEventListener('click', function () { saveB.disabled = true; msg.textContent = 'جاري الحفظ…'; send(false); });
 okB.addEventListener('click', function () {
 okB.disabled = true; msg.textContent = 'جاري الحفظ…';
 var want = collect();
 apiPost({ action: 'save', rows: [want] }).then(function (r) {
 return apiGet('action=data&t=' + encodeURIComponent(pin())).then(function (d) {
 var row = (d && d.saved && d.saved[key(p)]) || null;
 if (row && String(row.st || '') === 'c') { DATA.saved = d.saved; DATA.conf = d.conf || DATA.conf; return { ok: true }; }
 return r;
 });
 }).then(function (r) {
 if (r && r.ok) {
 var row = collect();
 DATA.saved[key(p)] = { bp: row.bp, sp: row.sp, dp: row.dp, cp: row.cp, q: row.q, m: '', st: 'c' };
 DATA.conf = DATA.conf || {};
 DATA.conf[key(p)] = { at: 'الآن', by: 'المالك', changed: '' };
 msg.textContent = 'تم ✓';
 c.style.opacity = '.5';
 setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); counters(); }, 300);
 } else { okB.disabled = false; msg.textContent = 'لم يتم الحفظ' + (r && r.error ? ' — ' + r.error : ''); }
 }).catch(function () { okB.disabled = false; msg.textContent = 'مشكلة في الاتصال'; });
 });
 return c;
 }

 function scope() {
 return ALL.filter(function (p) {
 if (VIEW === 'done') return isConfirmed(p);
 if (VIEW === 'missing') return isPub(p) && missingFields(p).length > 0;
 return !isConfirmed(p) && !isPub(p);
 }).filter(function (p) {
 if (!Q) return true;
 var q = Q.toLowerCase();
 return (String(p.c || '').toLowerCase().indexOf(q) >= 0) || (String(p.n || '').toLowerCase().indexOf(q) >= 0);
 }).sort(function (a, b) {
 if (VIEW === 'done') return 0;
 if (VIEW === 'missing') {
 var ma = missingFields(a).length, mb = missingFields(b).length;
 if (ma !== mb) return ma - mb;
 }
 var ha = hasPrice(a) ? 0 : 1, hb = hasPrice(b) ? 0 : 1;
 if (ha !== hb) return ha - hb;
 if (a.y !== b.y) return b.y.localeCompare(a.y);
 return String(a.c).localeCompare(String(b.c));
 });
 }

 function counters() {
 var todo = ALL.filter(function (p) { return !isConfirmed(p) && !isPub(p); });
 var done = ALL.filter(isConfirmed).length;
 var miss = ALL.filter(function (p) { return isPub(p) && missingFields(p).length > 0; });
 var total = ALL.length;
 var c = document.getElementById('cnt');
 if (c) c.textContent = 'أكدت ' + done + ' من ' + (done + todo.length) + ' في قايمة المراجعة — نواقص المتجر: ' + miss.length;
 var bar = document.getElementById('bar');
 if (bar) bar.style.width = ((done + todo.length) ? (done * 100 / (done + todo.length)) : 0) + '%';
 var t0 = document.getElementById('tab-miss'), t1 = document.getElementById('tab-todo'), t2 = document.getElementById('tab-done');
 if (t0) t0.textContent = 'النواقص (' + miss.length + ')';
 if (t1) t1.textContent = 'لسه (' + todo.length + ')';
 if (t2) t2.textContent = 'مؤكد (' + done + ')';
 }

 function more() {
 var frag = document.createDocumentFragment();
 var n = Math.min(shown + PAGE, pool.length);
 for (var i = shown; i < n; i++) frag.appendChild(card(pool[i]));
 var sen = document.getElementById('sen');
 sen.parentNode.insertBefore(frag, sen);
 shown = n;
 sen.textContent = shown < pool.length ? 'تحميل المزيد… (' + shown + ' من ' + pool.length + ')' : 'خلصت القايمة (' + pool.length + ')';
 }

 function render() {
 root.innerHTML = '';
 var h = el('header');
 h.appendChild(el('h1', '', 'مراجعة المنتجات — المكتبة'));
 var c = el('div', 'count', ''); c.id = 'cnt'; h.appendChild(c);
 var b = el('div', 'bar'); var bi = el('i'); bi.id = 'bar'; b.appendChild(bi); h.appendChild(b);
 var tools = el('div', 'tools');
 var t0 = el('button', 'tab', 'النواقص'); t0.id = 'tab-miss';
 var t1 = el('button', 'tab', 'لسه'); t1.id = 'tab-todo';
 var t2 = el('button', 'tab', 'مؤكد'); t2.id = 'tab-done';
 t0.className = 'tab' + (VIEW === 'missing' ? ' on' : '');
 t1.className = 'tab' + (VIEW === 'todo' ? ' on' : '');
 t2.className = 'tab' + (VIEW === 'done' ? ' on' : '');
 t0.onclick = function () { VIEW = 'missing'; render(); };
 t1.onclick = function () { VIEW = 'todo'; render(); };
 t2.onclick = function () { VIEW = 'done'; render(); };
 tools.appendChild(t0); tools.appendChild(t1); tools.appendChild(t2);
 var exp = el('button', '', 'تصدير المؤكدين CSV');
 exp.onclick = exportDone;
 tools.appendChild(exp);
 h.appendChild(tools);
 var s = el('div', 'tools');
 var inp = el('input'); inp.type = 'text'; inp.placeholder = 'ابحث بالكود أو الاسم'; inp.value = Q;
 inp.oninput = function () { Q = inp.value.trim(); draw(); };
 s.appendChild(inp);
 h.appendChild(s);
 root.appendChild(h);
 var w = el('div', 'wrap'); w.id = 'wrap'; root.appendChild(w);
 draw();
 counters();
 }

 function draw() {
 var w = document.getElementById('wrap');
 w.innerHTML = '';
 pool = scope(); shown = 0;
 var sen = el('div', 'more', ''); sen.id = 'sen'; sen.style.cursor = 'pointer';
 sen.onclick = function () { if (shown < pool.length) more(); };
 w.appendChild(sen);
 if (!pool.length) sen.textContent = VIEW === 'done' ? 'مفيش مؤكد لسه' : 'خلصت ✓';
 else more();
 }

 function exportDone() {
 var rows = [['السنة', 'الكود', 'الاسم', 'سعر البيع', 'سعر الشراء', 'الدستة', 'الكرتونة', 'الكمية', 'وقت التأكيد', 'مين أكد', 'السعر اتغير؟']];
 ALL.filter(isConfirmed).forEach(function (p) {
 var s = savedOf(p), cf = confOf(p) || {};
 rows.push([p.y, p.c, p.n, s.sp || '', s.bp || '', s.dp || '', s.cp || '', s.q || '', cf.at || '', cf.by || '', cf.changed || '']);
 });
 var csv = rows.map(function (r) { return r.map(function (x) { var v = String(x === null || x === undefined ? '' : x); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n');
 var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
 var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'المؤكدين.csv';
 document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 3000);
 }

 function pinScreen(msg) {
 root.innerHTML = '';
 var box = el('div', 'pin');
 box.appendChild(el('h1', '', 'كود الدخول'));
 var i = el('input'); i.type = 'text'; i.placeholder = 'الكود'; box.appendChild(i);
 var b = el('button', 'primary', 'دخول'); box.appendChild(b);
 var e = el('div', '', msg || ''); box.appendChild(e);
 b.onclick = function () {
 b.disabled = true; e.textContent = '…';
 fetch(API, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'login', p: (i.value || '').trim() }) })
 .then(function (r) { return r.json(); }).then(function (j) {
 b.disabled = false;
 if (j && j.ok && j.t) { setPin(j.t); load(); } else { e.textContent = 'الكود غير صحيح'; }
 }).catch(function () { b.disabled = false; e.textContent = 'مشكلة في الاتصال'; });
 };
 root.appendChild(box);
 }

 function load() {
 root.innerHTML = '';
 var w = el('div', 'wrap'); w.appendChild(el('div', 'more', 'جاري التحميل…')); root.appendChild(w);
 fetch('./published.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return { products: [] }; }).then(function (pub) {
 PUB = {};
 (pub.products || []).forEach(function (x) { PUB[x.code] = { published: true, price: x.price, has_image: x.has_image }; });
 }).then(function () { return apiGet('action=data&t=' + encodeURIComponent(pin())); }).then(function (d) {
 if (!d || d.ok !== true) { if (d && d.code === 401) { localStorage.removeItem(PINKEY); pinScreen('انتهت الجلسة'); } else { w.textContent = 'مشكلة في تحميل البيانات'; } return; }
 DATA = d;
 ALL = (d.products || []).filter(function (p) { return !p.drop; });
 render();
 }).catch(function () { w.textContent = 'مشكلة في الاتصال'; });
 }

 var LT = '';
 try { LT = new URLSearchParams(location.search).get('lt') || ''; } catch (e) {}
 if (LT && !pin()) {
 fetch(API, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'login', lt: LT }) })
 .then(function (r) { return r.json(); }).then(function (j) {
 if (j && j.ok && j.t) { setPin(j.t); try { history.replaceState(null, '', location.pathname); } catch (e) {} load(); }
 else pinScreen('اللينك انتهى — اكتب الكود');
 }).catch(function () { pinScreen(''); });
 } else if (!pin()) pinScreen(''); else load();
})();

