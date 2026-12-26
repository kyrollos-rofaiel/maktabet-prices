(function () {
  var API = window.API, YEAR = window.YEAR || '2026';
  var YEARS = ['2026', '2025', '2024', '2023'];
  var PINKEY = 'mp_tok_v2';
  var DATA = null, LIST = [], shown = 0, PAGE = 40, VIEW = 'todo';
  var BATCH = window.BATCH || '';
  var OWNER_PQ_ONLY = (who() === 'owner');
  var MISSING = window.MISSING ? 1 : 0;
  var BATCH_NAMES = {
    '1': 'دفعة 1 — الكتب والمنتجات الدينية',
    '2': 'دفعة 2 — زينة الكريسماس والعيد',
    '3': 'دفعة 3 — الأدوات المدرسية والأواني',
    '4': 'دفعة 4 — غير المصنّف'
  };
  var REL = ['كتاب','كتب','مزامير','مزمور','انجيل','إنجيل','صليب','ايقون','أيقون','شمعة','شمعه','شموع','بخور',
    'اجبي','أجبية','قطمارس','تسبح','سنكسار','قداس','البابا','بطريرك','مسيح','كنيس','العذراء','كيرلس','مريم',
    'مقدس','وردية','مردات','الحان','ألحان','طقس','انبا','أبونا','شماس','اكليروس','ايقونه'];
function mkCleaner() {
  var ADDR=['العنوان','بعد البنزينه','بعد البنزينة','أمام الطاحونه','امام الطاحونه','مكتب دور أرضي','شارع ','عزبة','قرية '];
  var HOURS=['المواعيد','مواعيد العمل','من الساعة','مفتوح من','بنفتح'];
  var GREET=['شكرا','شكرًا','كل سنة','كل عام','عيد سعيد','مبارك','ربنا يبارك','صباح الخير','مساء الخير','انتم بخير','كل صوم','كل عيد','مساء الخيرات'];
  var ADVERT=['تابعونا','للطلب','كلمنا','قناة الواتساب','قناة واتساب','جروب','ابعتلنا','خصم','لفترة محدودة','الكمية محدودة','اطلب دلوقتي','الشحن مجانا','الشحن مجاني','هدايا وألعاب مجانية','على فاتورتك','سياسة','الاستبدال','الاسترجاع'];
  var QUESTION=['كام؟','بكام','متاح؟','متوفر؟','ممكن','ازاي','إزاي'];
  var EMOJI=/[\u{1F000}-\u{1FAFF}\u2190-\u21FF\u2300-\u27BF\u2B00-\u2BFF\uFE0F\u200d]/gu;
  var PHONE=/(?:\+?20)?0?1[0125]\d{8}/;
  var PRICE=/\d+\s*(?:ج|جنيه|جنية|جنيها|EGP|egp)\b/;
  function has(s,arr){ for(var i=0;i<arr.length;i++) if(s.indexOf(arr[i])>=0) return true; return false; }
  function norm(s){
    s=String(s||'').replace(/\u200f|\u200e|\u0640/g,'').replace(EMOJI,' ');
    return s.replace(/\s+/g,' ').trim();
  }
  function stripExtra(s){
    var t=s.replace(new RegExp(PHONE.source,'g'),' ').replace(new RegExp(PRICE.source,'g'),' ');
    t=t.replace(/(واتساب|تلجرام|تليجرام|للطلب|كلمنا)\s*[:\-]?\s*/g,' ');
    t=t.replace(/(رقم|تليفون)\s*[:\-]?\s*(?=\d)/g,' ');
    t=t.replace(/#\S+/g,' ');
    t=t.replace(/\s+/g,' ').replace(/^[\s\-.,،+*•]+|[\s\-.,،+*•]+$/g,'');
    return t;
  }
  return function(name){
    var n=norm(name);
    if(has(n,ADDR)) return {k:'drop',v:'عنوان/مكان مش منتج'};
    if(has(n,HOURS)) return {k:'drop',v:'مواعيد عمل'};
    if(has(n,GREET) && n.length<70) return {k:'drop',v:'تحية/شكر'};
    if(has(n,ADVERT)) return {k:'drop',v:'إعلان/عرض للمحل'};
    if(has(n,QUESTION) && (n.indexOf('؟')>=0 || n.indexOf('?')>=0)) return {k:'drop',v:'سؤال'};
    if((n.endsWith('?')||n.endsWith('؟')) && n.length<60) return {k:'drop',v:'سؤال'};
    if(n.length>60){
      var m=n.match(/لعبة\s+([A-Za-z0-9][A-Za-z0-9\-\s\.]{1,28})/);
      if(m && m[1].indexOf('+')<0) return {k:'rename',v:('لعبة '+m[1].replace(/^[\s\-.]+|[\s\-.]+$/g,'')+' (استُخرج من الوصف)')};
      var m2=n.match(/كتاب\s+([\u0600-\u06FFA-Za-z0-9][^,.،!؟\n]{2,35})/);
      if(m2 && m2[1].indexOf('+')<0) return {k:'rename',v:('كتاب '+m2[1].replace(/^[\s\-.]+|[\s\-.]+$/g,'')+' (استُخرج من الوصف)')};
      return {k:'review',v:'وصف طويل بدون اسم واضح'};
    }
    var t=stripExtra(n);
    if(t!==n && t.length>=6) return {k:'rename',v:t};
    if(t!==n && t.length<6) return {k:'review',v:'الاسم اتقصّر بعد التنظيف'};
    if(t.length<3) return {k:'review',v:'اسم قصير/غير واضح'};
    return {k:'ok',v:''};
  };
}


  function toLatin(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/[\u066B\u060C\u066C]/g, '.')
  }
  function isReligious(n) {
    var t = String(n || '').replace(/مكتب[هة]?/g, ' ');
    for (var i = 0; i < REL.length; i++) { if (t.indexOf(REL[i]) >= 0) return true; }
    return false;
  }
  function inBatch(p) {
    var s = p.s || '';
    if (BATCH === '1') return s === 'كتب' || isReligious(p.n);
    if (BATCH === '2') return s === 'زينة كريسماس وعيد';
    if (BATCH === '3') return s === 'أدوات مدرسية ومكتبية' || s === 'أواني ومنزل';
    if (BATCH === '4') return s === 'غير مصنّف';
    return true;
  }
  var root = document.getElementById('app');

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }
  function pin() { try { return localStorage.getItem(PINKEY) || ''; } catch (e) { return ''; } }
  function setPin(v) { try { localStorage.setItem(PINKEY, v); } catch (e) {} }
  function clearPin() { try { localStorage.removeItem(PINKEY); localStorage.removeItem('mp_who_v1'); } catch (e) {} }
  function who() { try { return localStorage.getItem('mp_who_v1') || ''; } catch (e) { return ''; } }
  function setWho(v) { try { localStorage.setItem('mp_who_v1', v || ''); } catch (e) {} }

  function apiGet(params) {
    var q = new URLSearchParams();
    for (var k in params) q.set(k, params[k]);
    q.set('t', pin());
    return fetch(API + '?' + q.toString(), { credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.json(); });
  }
  function apiPost(body) {
    body.t = pin();
    return fetch(API, {
      method: 'POST', credentials: 'omit', cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (r) {
      if (r && r.code === 401) { clearPin(); pinScreen('انتهت الجلسة، أدخل الكود تاني.'); }
      return r;
    });
  }

  var DRAFTS = {};
  function key(p) { return p.y + '|' + p.c; }
  function savedOf(p) { return (DATA && DATA.saved && DATA.saved[key(p)]) || {}; }
  function filled(v) { return !(v === '' || v === null || v === undefined || String(v).trim() === ''); }
  function hasAnyValue(s) {
    if (!s) return false;
    if (filled(s.st)) return true;
    var f = ['bp', 'sp', 'dp', 'cp', 'q', 'm'];
    for (var i = 0; i < f.length; i++) { if (filled(s[f[i]])) return true; }
    return false;
  }
  function needsPrice(p) { return false; }
  function isDone(p) { var s = savedOf(p); return hasAnyValue(s) && s.st !== 'r'; }

  function pinScreen(msg) {
    root.innerHTML = '';
    var box = el('div', 'pin');
    box.appendChild(el('h1', '', 'رمز الدخول'));
    box.appendChild(el('p', '', 'أدخل كود الدخول (16 حرف/رقم) لعرض أسعار وكميات المنتجات.'));
    var inp = el('input');
    inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.placeholder = '••••••';
    inp.autocomplete = 'off';
    var btn = el('button', '', 'دخول');
    var err = el('div', 'err', msg || '');
    box.appendChild(inp); box.appendChild(btn); box.appendChild(err);
    root.appendChild(box);
    inp.focus();
    function go() {
      var v = (inp.value || '').trim();
      if (v.length < 6) { err.textContent = 'اكتب كود الدخول كامل (16 حرف/رقم).'; return; }
      btn.disabled = true; err.textContent = 'جاري التحقق…';
      fetch(API, {
        method: 'POST', credentials: 'omit', cache: 'no-store',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'login', p: v })
      }).then(function (r) { return r.json(); }).then(function (j) {
        btn.disabled = false;
        if (j && j.ok && j.t) {
          setPin(j.t); setWho(j.who || '');
          if (j.needsCode) setCodeScreen(true); else load();
        }
        else { err.textContent = 'الكود غير صحيح — الكود 16 حرف/رقم (حروف كبيرة وصغيرة وأرقام). راجع الكود من الرسالة اللي وصلك.'; inp.value = ''; }
      }).catch(function () { btn.disabled = false; err.textContent = 'مشكلة في الاتصال، جرّب تاني.'; });
    }
    btn.addEventListener('click', go);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }

  function setCodeScreen(firstTime) {
    root.innerHTML = '';
    var box = el('div', 'pin');
    box.appendChild(el('h1', '', firstTime ? 'اختار كود الدخول بتاعك' : 'تغيير كود الدخول'));
    box.appendChild(el('p', '', 'اكتب كود من 8 حروف/أرقام على الأقل، وهيبقى ده كودك بعد كده.'));
    var a = el('input'); a.type = 'text'; a.autocomplete = 'off'; a.spellcheck = false; a.placeholder = 'الكود الجديد';
    var b = el('input'); b.type = 'text'; b.autocomplete = 'off'; b.spellcheck = false; b.placeholder = 'تأكيد الكود';
    var btn = el('button', '', 'حفظ الكود');
    var err = el('div', 'err', '');
    box.appendChild(a); box.appendChild(b); box.appendChild(btn); box.appendChild(err);
    root.appendChild(box);
    a.focus();
    btn.addEventListener('click', function () {
      var v1 = (a.value || '').trim(), v2 = (b.value || '').trim();
      if (v1.length < 8) { err.textContent = 'الكود لازم 8 حروف/أرقام على الأقل.'; return; }
      if (v1 !== v2) { err.textContent = 'الكودين مش زي بعض.'; return; }
      btn.disabled = true; err.textContent = '…';
      apiPost({ action: 'setcode', new: v1 }).then(function (r) {
        btn.disabled = false;
        if (r && r.ok) { err.textContent = ''; load(); }
        else { err.textContent = 'لم يتم الحفظ، جرّب تاني.'; }
      }).catch(function () { btn.disabled = false; err.textContent = 'مشكلة في الاتصال.'; });
    });
  }

  function counts() {
    if (MISSING) {
      var md = 0;
      LIST.forEach(function (p) { if (missingDone(p)) md++; });
      return { yDone: md, yTotal: LIST.length, allDone: 0, allTotal: 0, need: 0, missing: 1 };
    }
    var yDone = 0, allDone = 0, allTotal = 0, need = 0;
    (DATA.products || []).forEach(function (p) {
      if (p.drop) return;
      allTotal++;
      if (isDone(p)) { allDone++; if (BATCH ? inBatch(p) : (p.y === YEAR)) yDone++; }
      else if (needsPrice(p) && (BATCH ? inBatch(p) : (p.y === YEAR))) need++;
    });
    return { yDone: yDone, yTotal: LIST.length, allDone: allDone, allTotal: allTotal, need: need };
  }

  function updateCounters() {
    var c = counts();
    var a = document.getElementById('cnt-year');
    var b = document.getElementById('cnt-all');
    var nd = document.getElementById('cnt-need');
    if (nd) nd.textContent = c.need ? ('محتاج سعر: ' + c.need) : '';
    if (c.missing) {
      if (a) a.textContent = 'خلصت ' + c.yDone + ' من ' + c.yTotal + ' — أسعار الدستة والكرتونة';
      if (b) b.textContent = '';
      if (nd) nd.textContent = '';
      var lu2 = document.getElementById('last-upd');
      if (lu2 && DATA && DATA.at) { var d2 = new Date(DATA.at); if (!isNaN(d2.getTime())) lu2.textContent = 'آخر تحديث للبيانات: ' + d2.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); }
      return;
    }
    if (a) a.textContent = BATCH ? ('خلصت ' + c.yDone + ' من ' + c.yTotal + ' في ' + (BATCH_NAMES[BATCH] || '')) : ('خلصت ' + c.yDone + ' من ' + c.yTotal + ' في ' + YEAR);
    if (b) b.textContent = 'كل السنوات: ' + c.allDone + ' من ' + c.allTotal;
    var t = document.getElementById('tab-done');
    if (t) t.textContent = 'خلصت (' + c.yDone + ')';
    var u = document.getElementById('tab-todo');
    if (u) u.textContent = 'الباقي (' + (c.yTotal - c.yDone) + ')';
    var lu = document.getElementById('last-upd');
    if (lu && DATA && DATA.at) {
      var d = new Date(DATA.at);
      if (!isNaN(d.getTime())) {
        var today = new Date();
        var sameDay = d.toDateString() === today.toDateString();
        var when = sameDay
          ? d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
          : d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'numeric' }) + ' ' + d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        lu.textContent = 'آخر تحديث للبيانات: ' + when;
      }
    }
  }

  function header() {
    var h = el('header', 'top');
    var row = el('div', 'hrow');
    row.appendChild(el('h1', '', MISSING ? 'أسعار الدستة والكرتونة الناقصة' : (BATCH ? (BATCH_NAMES[BATCH] || 'مراجعة') : 'أسعار وكميات المنتجات')));
    if (!BATCH && !MISSING) {
      var nav = el('div', 'years');
      YEARS.forEach(function (y) {
        var a = el('a', y === YEAR ? 'on' : '', y);
        a.href = '../' + y + '/';
        nav.appendChild(a);
      });
      row.appendChild(nav);
    }
    h.appendChild(row);

    var rule = el('div', 'rule', MISSING ? 'الصفحة دي لسعر الدستة والكرتونة بس. سعر القطعة والاسم والقسم والصورة مش قابلين للتعديل من هنا.' : 'القاعدة: أي منتج ليه رد محفوظ (أي قيمة) بيتحسب خلص ويختفي من القايمة — عشان متكررش نفس المنتج.');
    h.appendChild(rule);
    var cnt = el('div', 'counter');
    var y = el('b', '', '');
    y.id = 'cnt-year';
    var all = el('span', '', '');
    all.id = 'cnt-all';
    cnt.appendChild(y); cnt.appendChild(all);
    var needEl = el('span', 'need', '');
    needEl.id = 'cnt-need';
    cnt.appendChild(needEl);
    var upd = el('span', 'upd', '');
    upd.id = 'last-upd';
    cnt.appendChild(upd);
    h.appendChild(cnt);

    var bar = el('div', 'bar');
    if (who() === 'owner') {
      var chg = el('button', 'b4', 'تغيير الكود');
      chg.addEventListener('click', function () { setCodeScreen(false); });
      bar.appendChild(chg);
    }
    var expB = el('button', 'b4', 'تصدير CSV');
    expB.addEventListener('click', doExport);
    var clrB = el('button', 'b5', 'مسح كل الردود');
    clrB.addEventListener('click', doClearAll);
    var undoB = el('button', 'b4', 'تراجع');
    undoB.id = 'undo-btn';
    undoB.style.display = 'none';
    undoB.addEventListener('click', toggleUndoPanel);
    if (!MISSING) { bar.appendChild(undoB); }
    bar.appendChild(expB);
    if (!MISSING) { bar.appendChild(clrB); }
    h.appendChild(bar);
    return h;
  }

  function doExport() {
    var url = API + '?action=export&t=' + encodeURIComponent(pin());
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

  function thumbImg(id, th) {
    var im = el('img');
    im.loading = 'lazy'; im.decoding = 'async'; im.alt = '';
    var tries = 0;
    var full = String(id).indexOf('http') === 0;
    im.addEventListener('error', function () {
      tries++;
      if (!full && tries === 1) {
        setTimeout(function () {
          im.src = 'https://drive.google.com/thumbnail?id=' + id + '&sz=w200&r=' + Date.now();
        }, 1000);
        return;
      }
      im.remove();
      th.textContent = 'بلا صورة';
    });
    im.src = full ? String(id) : ('https://drive.google.com/thumbnail?id=' + id + '&sz=w200');
    th.appendChild(im);
  }

  var SESSION = [];
  var snackTimer = null;

  function showSnack(p, label) {
    var old = document.getElementById('snack');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var bar = el('div', 'snack');
    bar.id = 'snack';
    bar.appendChild(el('span', '', label + ' • ' + (p.c || '')));
    var b = el('button', 'undo', 'تراجع');
    b.addEventListener('click', function () { undoProduct(p, bar); });
    bar.appendChild(b);
    document.body.appendChild(bar);
    if (snackTimer) clearTimeout(snackTimer);
    snackTimer = setTimeout(function () { if (bar.parentNode) bar.parentNode.removeChild(bar); }, 12000);
  }

  function undoProduct(p, bar) {
    saveRow(p, 'r', null, null, null).then(function (r) {
      if (!r || !r.ok) { alert('لم يتم التراجع'); return; }
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      SESSION = SESSION.filter(function (x) { return !(x.c === p.c && x.y === p.y); });
      updateUndoBtn();
      var y = window.scrollY;
      render();
      window.scrollTo(0, y);
      updateCounters();
    }).catch(function () { alert('مشكلة في الاتصال'); });
  }

  function pushSession(p) {
    SESSION = SESSION.filter(function (x) { return !(x.c === p.c && x.y === p.y); });
    SESSION.unshift({ y: p.y, c: p.c, n: p.n, i: p.i });
    if (SESSION.length > 5) SESSION = SESSION.slice(0, 5);
    updateUndoBtn();
  }

  function updateUndoBtn() {
    var b = document.getElementById('undo-btn');
    if (!b) return;
    b.style.display = SESSION.length ? '' : 'none';
    b.textContent = 'تراجع (' + SESSION.length + ')';
  }

  function toggleUndoPanel() {
    var ex = document.getElementById('undo-panel');
    if (ex) { ex.parentNode.removeChild(ex); return; }
    if (!SESSION.length) return;
    var panel = el('div', 'upanel');
    panel.id = 'undo-panel';
    SESSION.forEach(function (it) {
      var row = el('div', 'urow');
      row.appendChild(el('span', '', (it.c || '') + ' — ' + (it.n || '')));
      var b = el('button', 'undo', 'تراجع');
      b.addEventListener('click', function () { undoProduct(it, null); });
      row.appendChild(b);
      panel.appendChild(row);
    });
    var host = document.getElementById('app');
    host.insertBefore(panel, host.children[1] || null);
  }

  function num(v) { return (v === '' || v === null || v === undefined) ? '' : v; }

  function saveRow(p, status, inputs, note, done) {
    var row = { y: p.y, c: p.c, n: p.n, s: p.s, st: status, m: note ? note.value.trim() : num(savedOf(p).m) };
    ['bp', 'sp', 'dp', 'cp', 'q'].forEach(function (f) {
      row[f] = inputs ? inputs[f].value.trim() : num(savedOf(p)[f]);
    });
    return apiPost({ action: 'save', rows: [row] }).then(function (r) {
      if (r && r.ok) {
        DATA.saved[key(p)] = { bp: row.bp, sp: row.sp, dp: row.dp, cp: row.cp, q: row.q, m: row.m, st: row.st };
        if (done) done(row);
      }
      return r;
    });
  }

  function card(p) {
    var s = savedOf(p);
    var c = el('div', 'card');
    c.setAttribute('data-code', p.c);
    var th = el('div', 'thumb');
    if (p.i) { thumbImg(p.i, th); } else { th.textContent = 'بلا صورة'; }
    c.appendChild(th);

    var body = el('div');
    body.appendChild(el('div', 'name', p.n || '—'));
    body.appendChild(el('div', 'meta', (p.c || '') + (p.s ? ' • ' + p.s : '')));

    if (p.pp !== '' || p.pt) {
      var tg = el('div', 'tg');
      var tglab = (p.src === 'cat') ? 'سعر المتجر: ' : 'سعر التليجرام: ';
      if (p.pp !== '' && p.pp !== null) tg.appendChild(el('b', '', tglab + p.pp + ' ج'));
      if (p.pt) tg.appendChild(el('div', '', p.pt));
      body.appendChild(tg);
    }

    var grid = el('div', 'grid');
    var fields = [
      ['bp', 'سعر الشراء (جملة)', 'السعر اللي بتشتري بيه القطعة'],
      ['sp', 'سعر البيع (جملة)', 'السعر اللي هتبيعه للعميل'],
      ['dp', 'سعر الدستة', 'سعر الدستة كاملة'],
      ['cp', 'سعر الكرتونة', 'سعر الكرتونة كاملة'],
      ['q', 'الكمية في المخزن', 'عدد القطع المتاحة']
    ];
    var inputs = {};
    var dr = DRAFTS[key(p)] || {};
    fields.forEach(function (f) {
      var box = el('div', 'f');
      var lab = el('label', '', f[1]);
      var inp = el('input');
      inp.type = 'text'; inp.inputMode = 'decimal'; inp.autocomplete = 'off';
      inp.value = (dr[f[0]] !== undefined) ? dr[f[0]] : num(s[f[0]]);
      inp.placeholder = '—';
      inp.addEventListener('input', function () {
        var v = toLatin(inp.value).replace(/[^0-9.]/g, '');
        var parts = v.split('.');
        if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
        if (v !== inp.value) inp.value = v;
        var d = DRAFTS[key(p)] || (DRAFTS[key(p)] = {});
        d[f[0]] = v;
      });
      inputs[f[0]] = inp;
      box.appendChild(lab); box.appendChild(inp); box.appendChild(el('small', '', f[2]));
      grid.appendChild(box);
    });
    var noteBox = el('div', 'f wide');
    noteBox.appendChild(el('label', '', 'ملاحظة'));
    var note = el('input');
    note.type = 'text'; note.value = (dr.m !== undefined) ? dr.m : num(s.m); note.placeholder = 'اختياري';
    note.addEventListener('input', function () {
      var d = DRAFTS[key(p)] || (DRAFTS[key(p)] = {});
      d.m = note.value;
    });
    if (OWNER_PQ_ONLY) { note.readOnly = true; note.title = 'للعرض فقط'; note.classList.add('ro'); }
    noteBox.appendChild(note);
    noteBox.appendChild(el('small', '', OWNER_PQ_ONLY ? 'للعرض فقط' : 'أي تفاصيل تحب تسجلها عن المنتج'));
    grid.appendChild(noteBox);
    body.appendChild(grid);

    if (needsPrice(p)) body.appendChild(el('span', 'badge no', 'محتاج سعر'));
    var act = el('div', 'actions');
    var okB = el('button', 'b2', 'مؤكد');
    var noB = el('button', 'b3', 'غير موجود');
    var saveB = el('button', 'b1', 'حفظ');
    var delB = el('button', 'b6', 'مسح الرد');
    var msg = el('span', 'saved', '');
    var hasSaved = !!(s.st || s.bp || s.sp || s.dp || s.cp || s.q || s.m);
    delB.style.display = hasSaved ? '' : 'none';
    if (OWNER_PQ_ONLY) {
      noB.style.display = 'none';
      act.appendChild(el('span', 'hint', 'تقدر تعدّل السعر والكمية وتأكد'));
    }

    function finish(status) {
      saveRow(p, status, inputs, note, function () {
        delete DRAFTS[key(p)];
        pushSession(p);
        showSnack(p, status === 'c' ? 'تم تسجيل «مؤكد»' : 'تم تسجيل «غير موجود»');
        msg.textContent = 'تم ✓';
        okB.disabled = true; noB.disabled = true;
        c.classList.add('gone');
        setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); updateCounters(); }, 350);
        updateCounters();
      }).then(function (r) {
        if (!r || !r.ok) { msg.textContent = 'لم يتم الحفظ'; okB.disabled = false; noB.disabled = false; }
      }).catch(function () { msg.textContent = 'مشكلة في الاتصال'; okB.disabled = false; noB.disabled = false; });
    }

    okB.addEventListener('click', function () {
      if (!filled(inputs.sp.value)) {
        var tg = (p.pp === '' || p.pp === null || p.pp === undefined) ? '' : String(p.pp).trim();
        if (tg) {
          inputs.sp.value = tg;
          DRAFTS[key(p)] = DRAFTS[key(p)] || {};
          DRAFTS[key(p)].sp = tg;
          var cur = (note.value || '').trim();
          if (cur.indexOf('السعر من التليجرام') < 0) {
            note.value = cur ? (cur + ' | السعر من التليجرام') : 'السعر من التليجرام';
            DRAFTS[key(p)].m = note.value;
          }
          msg.style.color = '#1f7a45';
          msg.textContent = 'اتحفظ بسعر التليجرام ' + tg + ' ج';
        } else {
          msg.style.color = '#c62828';
          msg.textContent = 'مفيش سعر تليجرام لهذا المنتج — اكتب سعر البيع';
          inputs.sp.focus();
          return;
        }
      } else {
        msg.style.color = '';
      }
      finish('c');
    });
    noB.addEventListener('click', function () { finish('x'); });

    saveB.addEventListener('click', function () {
      saveB.disabled = true; msg.textContent = 'جاري الحفظ…';
      saveRow(p, s.st || '', inputs, note, null).then(function (r) {
        saveB.disabled = false;
        msg.textContent = (r && r.ok) ? 'تم الحفظ ✓' : 'لم يتم الحفظ';
        if (r && r.ok) { delete DRAFTS[key(p)]; delB.style.display = ''; setTimeout(function () { msg.textContent = ''; }, 3500); }
      }).catch(function () { saveB.disabled = false; msg.textContent = 'مشكلة في الاتصال'; });
    });

    delB.addEventListener('click', function () {
      if (!confirm('مسح الرد المسجل لهذا المنتج؟')) return;
      apiPost({ action: 'delete', rows: [{ y: p.y, c: p.c }] }).then(function (r) {
        if (r && r.ok) {
          ['bp', 'sp', 'dp', 'cp', 'q'].forEach(function (f) { inputs[f].value = ''; });
          note.value = '';
          if (DATA.saved) delete DATA.saved[key(p)];
          delete DRAFTS[key(p)];
          msg.textContent = 'اتمسح ✓';
          delB.style.display = 'none';
          updateCounters();
          setTimeout(function () { msg.textContent = ''; }, 3500);
        } else { msg.textContent = 'لم يتم المسح'; }
      }).catch(function () { msg.textContent = 'مشكلة في الاتصال'; });
    });

    act.appendChild(okB); act.appendChild(noB); act.appendChild(saveB); act.appendChild(delB); act.appendChild(msg);
    body.appendChild(act);
    c.appendChild(body);
    return c;
  }

  function missingDone(p) { var s = savedOf(p); return filled(s.dp) && filled(s.cp); }

  function missingSave(p, vals) {
    var full = { dp: { value: String(vals.dp === undefined ? '' : vals.dp) },
                 cp: { value: String(vals.cp === undefined ? '' : vals.cp) },
                 q: { value: String(vals.q === undefined ? '' : vals.q) },
                 bp: { value: String(num(savedOf(p).bp) === '' ? '' : num(savedOf(p).bp)) },
                 sp: { value: String(num(savedOf(p).sp) === '' ? '' : num(savedOf(p).sp)) } };
    return saveRow(p, savedOf(p).st || '', full, null, null);
  }

  function missingSnack(p, prev) {
    var old = document.getElementById('snack');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var bar = el('div', 'snack');
    bar.id = 'snack';
    bar.appendChild(el('span', '', 'تم الحفظ • ' + (p.c || '')));
    var b = el('button', 'undo', 'تراجع');
    b.addEventListener('click', function () {
      b.disabled = true;
      missingSave(p, prev).then(function (r) {
        if (!r || !r.ok) { alert('لم يتم التراجع'); b.disabled = false; return; }
        if (bar.parentNode) bar.parentNode.removeChild(bar);
        render();
      }).catch(function () { alert('مشكلة في الاتصال'); b.disabled = false; });
    });
    bar.appendChild(b);
    document.body.appendChild(bar);
    setTimeout(function () { if (bar.parentNode) bar.parentNode.removeChild(bar); }, 15000);
  }

  function missingCard(p) {
    var s = savedOf(p);
    var prevVals = { dp: num(s.dp), cp: num(s.cp), q: num(s.q) };
    var c = el('div', 'card');
    c.setAttribute('data-code', p.c);
    var th = el('div', 'thumb');
    if (p.i) { thumbImg(p.i, th); } else { th.textContent = 'بلا صورة'; }
    c.appendChild(th);
    var body = el('div');
    body.appendChild(el('div', 'name', p.n || '—'));
    body.appendChild(el('div', 'meta', (p.c || '') + (p.s ? ' • ' + p.s : '')));
    var price = el('div', 'tg');
    var up = filled(s.sp) ? s.sp : (filled(p.sp0) ? p.sp0 : '');
    price.appendChild(el('b', '', 'سعر القطعة: ' + (up !== '' ? up + ' ج' : '—')));
    body.appendChild(price);

    var grid = el('div', 'grid');
    var inputs = {};
    var fields = [
      ['dp', 'سعر الدستة', 'سعر الدستة كاملة'],
      ['cp', 'سعر الكرتونة', 'سعر الكرتونة كاملة'],
      ['q', 'الكمية في المخزن', 'عدد القطع المتاحة']
    ];
    var dr = DRAFTS[key(p)] || {};
    fields.forEach(function (f) {
      var box = el('div', 'f');
      box.appendChild(el('label', '', f[1]));
      var inp = el('input');
      inp.type = 'text'; inp.inputMode = 'decimal'; inp.autocomplete = 'off';
      inp.value = (dr[f[0]] !== undefined) ? dr[f[0]] : num(s[f[0]]);
      inp.placeholder = '—';
      inp.addEventListener('input', function () {
        var v = toLatin(inp.value).replace(/[^0-9.]/g, '');
        var parts = v.split('.');
        if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
        if (v !== inp.value) inp.value = v;
        var d = DRAFTS[key(p)] || (DRAFTS[key(p)] = {});
        d[f[0]] = v;
      });
      inputs[f[0]] = inp;
      box.appendChild(inp); box.appendChild(el('small', '', f[2]));
      grid.appendChild(box);
    });
    body.appendChild(grid);

    var act = el('div', 'actions');
    var saveB = el('button', 'b1', 'حفظ');
    var delB = el('button', 'b6', 'حذف');
    var msg = el('span', 'saved', '');
    delB.addEventListener('click', function () {
      if (!confirm('هيمسح سعر الدستة والكرتونة والكمية للمنتج ده بس. متأكد؟')) return;
      delB.disabled = true; msg.style.color = ''; msg.textContent = '…';
      apiPost({ action: 'clearunits', y: p.y, c: p.c }).then(function (r) {
        delB.disabled = false;
        if (!r || !r.ok || !r.result || !r.result.ok) { msg.textContent = 'لم يتم المسح'; return; }
        var a = r.result.after || {};
        if (DATA && DATA.saved) {
          var k = key(p);
          DATA.saved[k] = DATA.saved[k] || {};
          DATA.saved[k].dp = a.dp; DATA.saved[k].cp = a.cp; DATA.saved[k].q = a.q;
        }
        inputs.dp.value = ''; inputs.cp.value = ''; inputs.q.value = '';
        delete DRAFTS[key(p)];
        msg.textContent = 'اتمسح ✓';
        var y0 = window.scrollY; render(); window.scrollTo(0, y0);
      }).catch(function () { delB.disabled = false; msg.textContent = 'مشكلة في الاتصال'; });
    });
    saveB.addEventListener('click', function () {
      saveB.disabled = true; msg.style.color = ''; msg.textContent = 'جاري الحفظ…';
      var full = { dp: inputs.dp, cp: inputs.cp, q: inputs.q,
                   bp: { value: String(num(savedOf(p).bp) === '' ? '' : num(savedOf(p).bp)) },
                   sp: { value: String(num(savedOf(p).sp) === '' ? '' : num(savedOf(p).sp)) } };
      saveRow(p, s.st || '', full, null, null).then(function (r) {
        saveB.disabled = false;
        if (r && r.ok) {
          delete DRAFTS[key(p)];
          msg.textContent = 'تم الحفظ ✓';
          missingSnack(p, prevVals);
          c.classList.add('gone');
          setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); updateCounters(); }, 300);
          updateCounters();
        } else { msg.textContent = 'لم يتم الحفظ'; }
      }).catch(function () { saveB.disabled = false; msg.textContent = 'مشكلة في الاتصال'; });
    });
    act.appendChild(saveB); act.appendChild(delB); act.appendChild(msg);
    body.appendChild(act);
    c.appendChild(body);
    return c;
  }

  function doneCard(p) {
    var s = savedOf(p);
    var c = el('div', 'card done');
    var th = el('div', 'thumb');
    if (p.i) { thumbImg(p.i, th); } else { th.textContent = 'بلا صورة'; }
    c.appendChild(th);
    var body = el('div');
    body.appendChild(el('div', 'name', p.n || '—'));
    body.appendChild(el('div', 'meta', (p.c || '') + (p.s ? ' • ' + p.s : '')));
    var badge = el('span', 'badge ' + (s.st === 'c' ? 'ok' : (s.st === 'x' ? 'no' : 'raw')), s.st === 'c' ? 'مؤكد' : (s.st === 'x' ? 'غير موجود' : 'بأسعار'));
    body.appendChild(badge);
    var bits = [];
    if (s.bp) bits.push('شراء ' + s.bp);
    if (s.sp) bits.push('بيع ' + s.sp);
    if (s.dp) bits.push('دستة ' + s.dp);
    if (s.cp) bits.push('كرتونة ' + s.cp);
    if (s.q) bits.push('كمية ' + s.q);
    if (bits.length) body.appendChild(el('div', 'meta', bits.join(' • ')));
    if (s.m) body.appendChild(el('div', 'meta', 'ملاحظة: ' + s.m));
    var act = el('div', 'actions');
    var backB = el('button', 'b1', 'رجّع للقايمة');
    var msg = el('span', 'saved', '');
    var hasVals = ['bp', 'sp', 'dp', 'cp', 'q', 'm'].some(function (f) { return filled(s[f]); });
    backB.addEventListener('click', function () {
      var q = hasVals
        ? 'رجّع المنتج للقايمة؟ هتتشال القيم المحفوظة (أسعار/كمية/ملاحظة) وهترجع تكتبها من جديد.'
        : 'رجّع المنتج للقايمة؟';
      if (!confirm(q)) return;
      backB.disabled = true; msg.textContent = '…';
      apiPost({ action: 'delete', rows: [{ y: p.y, c: p.c }] }).then(function (r) {
        if (!r || !r.ok) { backB.disabled = false; msg.textContent = 'لم يتم'; return; }
        if (DATA.saved) delete DATA.saved[key(p)];
        msg.textContent = 'رجع ✓';
        c.classList.add('gone');
        setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); updateCounters(); }, 300);
        updateCounters();
      }).catch(function () { backB.disabled = false; msg.textContent = 'مشكلة في الاتصال'; });
    });
    act.appendChild(backB); act.appendChild(msg);
    body.appendChild(act);
    c.appendChild(body);
    return c;
  }

  var sentinel = null, pool = [];
  function more() {
    var n = Math.min(shown + PAGE, pool.length);
    var frag = document.createDocumentFragment();
    for (var i = shown; i < n; i++) frag.appendChild(MISSING ? missingCard(pool[i]) : card(pool[i]));
    if (sentinel && sentinel.parentNode) sentinel.parentNode.insertBefore(frag, sentinel);
    shown = n;
    if (sentinel) sentinel.textContent = shown < pool.length ? 'تحميل المزيد… (' + shown + ' من ' + pool.length + ')' : 'خلصت القايمة (' + pool.length + ' منتج)';
  }

  function render() {
    root.innerHTML = '';
    root.appendChild(header());
    var w = el('div', 'wrap');
    root.appendChild(w);

    pool = LIST.filter(function (p) { return MISSING ? !missingDone(p) : !isDone(p); });
    shown = 0;
    sentinel = el('div', 'more', '');
    sentinel.style.cursor = 'pointer';
    sentinel.addEventListener('click', function () { if (shown < pool.length) more(); });
    w.appendChild(sentinel);
    if (!pool.length) { sentinel.textContent = 'خلصت كل منتجات ' + YEAR + ' ✓'; }
    else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && shown < pool.length) more(); });
      }, { rootMargin: '600px' });
      io.observe(sentinel);
      more();
    }
    updateCounters();
  }

  function errorBox(msg) {
    root.innerHTML = '';
    var d = el('div', 'pin');
    d.appendChild(el('p', '', msg));
    var b = el('button', '', 'إعادة المحاولة');
    b.addEventListener('click', load);
    d.appendChild(b);
    root.appendChild(d);
  }

  function load() {
    root.innerHTML = '';
    var w = el('div', 'wrap');
    w.appendChild(el('div', 'more', 'جاري تحميل المنتجات…'));
    root.appendChild(w);
    apiGet({ action: 'data' }).then(function (d) {
      if (!d || d.ok !== true) {
        if (d && d.code === 401) { clearPin(); pinScreen('انتهت الجلسة، أدخل الكود تاني.'); }
        else { errorBox('مشكلة في تحميل البيانات.'); }
        return;
      }
      DATA = d;
      var CL = mkCleaner();
      (DATA.products || []).forEach(function (p) {
        var r = CL(p.n);
        if (r.k === 'drop') p.drop = 1;
        else if (r.k === 'rename') p.n = r.v.replace(/ \(استُخرج من الوصف\)$/, '');
      });
      if (MISSING) {
        return fetch('../../missing.json?t=' + Date.now(), { cache: 'no-store' })
          .then(function (r) { return r.json(); })
          .then(function (items) {
            LIST = (items || []).map(function (it) {
              return { c: it.c, y: it.y, n: it.n, s: it.s, i: it.i, pp: '', pt: '', sp0: it.sp };
            });
            render();
          });
      }
      LIST = (DATA.products || []).filter(function (p) {
        if (p.drop) return false;
        return BATCH ? inBatch(p) : p.y === YEAR;
      });
      render();
    }).catch(function () { errorBox('مشكلة في الاتصال بالبيانات.'); });
  }

  var LT = '';
  try { LT = new URLSearchParams(location.search).get('lt') || ''; } catch (e) {}
  function exchangeLink(tok) {
    root.innerHTML = '';
    var w = el('div', 'wrap');
    w.appendChild(el('div', 'more', 'جاري الدخول…'));
    root.appendChild(w);
    fetch(API, {
      method: 'POST', credentials: 'omit', cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'login', lt: tok })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok && j.t) {
        setPin(j.t); setWho(j.who || '');
        try { history.replaceState(null, '', location.pathname); } catch (e) {}
        if (j.needsCode) setCodeScreen(true); else load();
      } else { pinScreen('اللينك ده انتهى أو استُخدم قبل كده. اكتب كود الدخول.'); }
    }).catch(function () { pinScreen('مشكلة في الاتصال. جرّب تاني.'); });
  }
  if (LT && !pin()) exchangeLink(LT);
  else if (!pin()) pinScreen(''); else load();
})();
