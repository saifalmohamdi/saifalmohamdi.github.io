/* قفل الدعوة + تطبيق الجوال. لا يغيّر كود الموقع */
(function () {
  var d = document, root = d.documentElement, LS = localStorage;
  d.querySelectorAll('[data-fg]').forEach(function (e) { e.remove(); });
  function el(tag, attrs, parent) {
    var e = d.createElement(tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    e.setAttribute('data-fg', '');
    (parent || d.head || root).appendChild(e);
    return e;
  }
  el('style', {}).textContent = 'html.fg-locked{background:#000}html.fg-locked body{visibility:hidden!important}';
  root.classList.add('fg-locked');

  var host = el('div', {}, root), ui = host.attachShadow({ mode: 'open' });
  var css = '<style>*{box-sizing:border-box;font-family:Tahoma,sans-serif}' +
    '.s{position:fixed;inset:0;z-index:2147483647;background:#000;color:#d4af37;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;overflow:auto}' +
    'input,button{width:min(320px,100%);padding:12px;border-radius:10px;border:1px solid #d4af37;font-size:16px;text-align:center;background:#000;color:#f5e6b3}' +
    'button{background:#d4af37;color:#000;font-weight:bold}' +
    '.i{position:fixed;bottom:calc(12px + env(safe-area-inset-bottom));left:12px;width:auto;z-index:2147483646}</style>';

  function screen(html) { ui.innerHTML = css + '<div class="s" dir="rtl">' + html + '</div>'; }
  function $(id) { return ui.getElementById(id); }

  async function sha(t) {
    var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return Array.from(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join('');
  }
  async function check(code) {
    var r = await fetch('key.json', { cache: 'no-store' });
    return !!code && (await sha(code)) === (await r.json()).hash;
  }

  var installEvent;
  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); installEvent = e; showInstall();
  });
  var dismissed = false;
  function showInstall() {
    var installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (installed || dismissed || location.hash === '#admin' || root.classList.contains('fg-locked')) return;
    var ua = navigator.userAgent;
    var ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1);
    var inApp = /WhatsApp|Instagram|FBAN|FBAV|Snapchat|; wv\)/.test(ua);
    var steps = inApp ? 'اضغط ⋮ أو زر المشاركة، ثم اختر «فتح في المتصفح»'
      : ios ? '١. اضغط زر المشاركة ⬆️ (قد يكون داخل ⋯)<br><br>٢. اختر «إضافة إلى الشاشة الرئيسية»<br><br>٣. اضغط «إضافة»'
      : 'اضغط ⋮ أعلى الشاشة، ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»';
    screen('<img src="icon-192.png" width="96" alt=""><h2>تطبيق شجرة العائلة</h2>' +
      (installEvent ? '<button id="inst" style="font-size:24px;padding:20px">⬇️ تحميل التطبيق</button>'
        : '<p style="font-size:22px;line-height:1.7">' + steps + '</p>') +
      '<button id="later" style="background:#000;color:#d4af37">الدخول بدون تحميل</button>');
    $('later').onclick = function () { dismissed = true; ui.innerHTML = ''; };
    if (installEvent) $('inst').onclick = function () {
      installEvent.prompt(); installEvent = null; dismissed = true; ui.innerHTML = '';
    };
  }

  function unlock(code) {
    LS.setItem('fg_code', code);
    ui.innerHTML = '';
    root.classList.remove('fg-locked');
    el('link', { rel: 'manifest', href: 'manifest.json' });
    el('link', { rel: 'apple-touch-icon', href: 'icon-180.png' });
    el('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
    el('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black' });
    el('meta', { name: 'theme-color', content: '#000000' });
    showInstall();
  }

  function lock(msg) {
    screen('<div style="font-size:56px">🔒</div><h2>شجرة العائلة خاصة</h2>' +
      '<p>الدخول برابط الدعوة من صاحب الموقع فقط</p>' +
      '<input id="c" placeholder="رمز الدعوة" autocomplete="off"><button id="go">دخول</button><p>' + (msg || '') + '</p>');
    $('go').onclick = async function () {
      var c = $('c').value.trim();
      try { if (await check(c)) unlock(c); else lock('الرمز غير صحيح'); }
      catch (e) { lock('تعذر التحقق، تأكد من الإنترنت'); }
    };
  }

  /* لوحة رابط الدعوة (للمالك) */
  window.familyGate = { openSettings: function () {
    var base = location.origin + location.pathname;
    screen('<h3>رابط الدعوة السري</h3><button id="copy">نسخ رابط الدعوة</button>' +
      '<input id="n" placeholder="الرمز الجديد (8 خانات أو أكثر)">' +
      '<input id="repo" placeholder="username/repository">' +
      '<input id="path" value="key.json">' +
      '<input id="t" type="password" placeholder="GitHub Token">' +
      '<button id="save">تغيير الرمز</button><p id="m"></p><button id="x">إغلاق</button>');
    var user = location.hostname.split('.')[0], name = location.pathname.split('/')[1] || location.hostname;
    $('repo').value = LS.getItem('fg_repo') || (location.hostname.endsWith('github.io') ? user + '/' + name : '');
    $('t').value = LS.getItem('abj_tok') || '';
    $('x').onclick = function () { ui.innerHTML = ''; };
    $('copy').onclick = function () {
      var link = base + '?key=' + encodeURIComponent(LS.getItem('fg_code'));
      navigator.clipboard.writeText(link).then(function () { $('m').textContent = 'تم النسخ'; },
        function () { $('m').textContent = link; });
    };
    $('save').onclick = async function () {
      var code = $('n').value.trim(), repo = $('repo').value.trim(), m = $('m');
      if (code.length < 8) { m.textContent = 'الرمز قصير'; return; }
      m.textContent = 'جاري الحفظ...';
      try {
        var url = 'https://api.github.com/repos/' + repo + '/contents/' + $('path').value.trim();
        var h = { Authorization: 'Bearer ' + $('t').value.trim(), Accept: 'application/vnd.github+json' };
        var old = await fetch(url, { headers: h, cache: 'no-store' });
        if (!old.ok) throw old.status;
        var res = await fetch(url, { method: 'PUT', headers: h, body: JSON.stringify({
          message: 'update invite key', sha: (await old.json()).sha,
          content: btoa(JSON.stringify({ hash: await sha(code) })) }) });
        if (!res.ok) throw res.status;
        LS.setItem('fg_code', code); LS.setItem('fg_repo', repo);
        m.textContent = 'تم. انتظر دقيقتين ثم انسخ الرابط وأرسله';
      } catch (e) { m.textContent = 'فشل الحفظ (' + e + '). تأكد من التوكن واسم المستودع'; }
    };
  } };

  (async function () {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js');
      addEventListener('load', async function () {
        var reg = await navigator.serviceWorker.ready;
        reg.active.postMessage([location.href].concat(performance.getEntriesByType('resource').map(function (r) { return r.name; })));
      });
    }
    var fromUrl = new URLSearchParams(location.search).get('key');
    var saved = LS.getItem('fg_code');
    try {
      if (await check(fromUrl)) unlock(fromUrl);
      else if (await check(saved)) unlock(saved);
      else lock();
    } catch (e) { lock('افتح الموقع مرة واحدة وأنت متصل بالإنترنت'); }
  })();
})();
